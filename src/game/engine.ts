import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RaceAudioEngine } from './audio';
import { buildSportsCoupe, SportsCoupeHandles } from './carModel';
import { buildTrackObstacles, ObstaclesBundle } from './obstacles';
import {
  createProceduralTextures,
  disposeProceduralTextures,
  ProceduralTextures,
} from './textures';
import {
  AlpineTrack,
  buildAlpineWorld,
  createTerrainHeightSampler,
  HALF_ROAD,
  SHOULDER_WIDTH,
  WorldCleanupHandles,
} from './track';
import {
  CameraMode,
  CAR_FINISHES,
  ControlInputState,
  GamePhase,
  HudSnapshot,
  RacerStanding,
  SUPERCAR_MODELS,
  SupercarModelId,
} from './types';

export const TOTAL_LAPS = 3;

interface InternalRacer {
  id: string;
  name: string;
  isPlayer: boolean;
  isSarika: boolean;
  colorCss: string;
  model: SportsCoupeHandles;

  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 = +Z, yaw around Y
  vx: number;
  vz: number;
  forwardSpeed: number; // signed m/s along heading
  steerAngle: number;
  wheelSpin: number;
  bodyRoll: number;
  bodyPitch: number;

  isDrifting: boolean;
  driftCharge: number; // 0..100
  boostTimer: number;
  hitCooldown: number;
  offRoad: boolean;

  sampleIndex: number;
  t: number;
  prevT: number;
  lap: number;
  totalProgress: number;
  finishTimeMs: number | null;

  // AI parameters
  aiBaseMaxSpeed: number;
  aiPreferredLane: number;
  aiCurrentLane: number;
  aiLaneTimer: number;
}

interface SmokeParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  active: boolean;
}

// Module-level reusable math helpers (Zero GC in render loop)
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _currentLook = new THREE.Vector3();
const _fwd = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function detectMobileGpu(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const win = window as { AndroidAdMob?: unknown; AndroidPlatform?: unknown };
  if (win.AndroidAdMob !== undefined || win.AndroidPlatform !== undefined) return true;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class RaceEngine {
  private container: HTMLElement;
  private resizeObserver: ResizeObserver | null = null;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onRaceFinish: (standings: RacerStanding[], playerBestLapMs: number | null, totalRaceMs: number) => void;
  private onContextLostChange: (lost: boolean) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private maxAniso = 4;
  private elapsedSec = 0;

  private textures: ProceduralTextures;
  private track: AlpineTrack;
  private heightAt: (x: number, z: number) => number;
  private worldHandles: WorldCleanupHandles;
  private obstacles: ObstaclesBundle;
  private audio: RaceAudioEngine;

  private racers: InternalRacer[] = [];
  private playerRacer!: InternalRacer;
  private sarikaRacer!: InternalRacer;

  private smokePool: SmokeParticle[] = [];
  private smokeGeo: THREE.PlaneGeometry;
  private smokeMat: THREE.MeshBasicMaterial;
  private smokeSpawnAccum = 0;

  private input: ControlInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    drift: false,
    analogSteer: 0,
  };
  private throttleSmooth = 0;
  private brakeSmooth = 0;
  private steerSmooth = 0;
  private brakeHoldAtStop = 0;

  private phase: GamePhase = 'menu';
  private cameraMode: CameraMode = 'chase';
  private countdownElapsed = 0;
  private lastCountdownShown = 4;
  private raceTimeMs = 0;
  private lapStartMs = 0;
  private bestLapMs: number | null = null;
  private hitFlash = 0;
  private cameraShake = 0;
  private menuOrbitAngle = 0.55;

  private alertMessage: string | null = null;
  private alertTimer = 0;
  private wasBehindSarika = true;

  private hudSyncAccum = 0;
  private lastTime = performance.now();
  private frameId = 0;
  private disposed = false;

  private playerModelId: SupercarModelId = 'apex-v12';
  private playerColorId = 'amber';

  constructor(options: {
    container: HTMLElement;
    initialColorId: string;
    initialModelId: SupercarModelId;
    onHudUpdate: (snapshot: HudSnapshot) => void;
    onRaceFinish: (
      standings: RacerStanding[],
      playerBestLapMs: number | null,
      totalRaceMs: number
    ) => void;
    onContextLostChange: (lost: boolean) => void;
  }) {
    this.container = options.container;
    this.onHudUpdate = options.onHudUpdate;
    this.onRaceFinish = options.onRaceFinish;
    this.onContextLostChange = options.onContextLostChange;

    this.isSoftwareGl = detectSoftwareWebGL();
    const isMobileGpu = detectMobileGpu();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: isMobileGpu ? 'default' : 'high-performance',
        stencil: false,
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
        stencil: false,
        failIfMajorPerformanceCaveat: false,
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : isMobileGpu
        ? Math.min(window.devicePixelRatio || 1, 1.75)
        : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.3, 1250);

    // Outdoor Alpine Sky + Sun + Valley PMREM reflections (safe fallback if HalfFloat FBO is unsupported)
    if (!this.isSoftwareGl) {
      try {
        this.envRT = this.buildAlpineEnvironmentMap();
        if (this.envRT) {
          this.scene.environment = this.envRT.texture;
        }
      } catch {
        this.envRT = null;
      }
    }

    // Crisp Sunny Alpine 3-Point Rig (Warm Golden Key Sun + Cool Sky/Green Valley Fill + Back Rim)
    const hemi = new THREE.HemisphereLight(0x8cd0ff, 0x365e30, 0.88);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0d1, 2.35);
    sun.position.set(85, 130, 65);
    sun.castShadow = !this.isSoftwareGl;
    const mobileShadowSize =
      typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 4) >= 6
        ? 2048
        : 1024;
    sun.shadow.mapSize.width = isMobileGpu ? mobileShadowSize : 2048;
    sun.shadow.mapSize.height = isMobileGpu ? mobileShadowSize : 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 310;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.022;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    const rim = new THREE.DirectionalLight(0xb2dcff, 0.65);
    rim.position.set(-90, 48, -80);
    this.scene.add(rim);

    // Desktop GPU subtle HDR Bloom & ACES OutputPass (skipped on mobile WebView / software GL for 60 FPS stability)
    if (!this.isSoftwareGl && !isMobileGpu) {
      const composer = new EffectComposer(this.renderer);
      composer.setSize(width, height);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.22, // Subtle photographic glow on LEDs, flames, beacons & sun clearcoat glints
        0.38,
        0.94  // High threshold preserves crisp daylight sky & snow peaks
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
    }

    // Build Procedural Textures, Track, Alpine Terrain, Forest & Obstacles
    const maxAniso = isMobileGpu
      ? Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
      : this.renderer.capabilities.getMaxAnisotropy();
    this.maxAniso = maxAniso;
    this.textures = createProceduralTextures(maxAniso, false);
    this.track = new AlpineTrack();
    this.heightAt = createTerrainHeightSampler(this.track);
    this.worldHandles = buildAlpineWorld(
      this.scene,
      this.track,
      this.textures,
      this.heightAt
    );
    this.obstacles = buildTrackObstacles(this.scene, this.track, this.textures);
    this.audio = new RaceAudioEngine();

    // Particle pool for drift tire smoke & off-road dust
    this.smokeGeo = new THREE.PlaneGeometry(1.15, 1.15);
    this.smokeMat = new THREE.MeshBasicMaterial({
      map: this.textures.smoke,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 64; i++) {
      const mat = this.smokeMat.clone();
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.smokePool.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.6,
        active: false,
      });
    }

    // Spawn 4 Distinct High-Quality 3D Supercars (Player + Sarika + Rohan + Maya)
    this.playerColorId = options.initialColorId;
    this.playerModelId = options.initialModelId;
    this.createRacers(options.initialColorId, options.initialModelId);
    this.resetGridPositions();

    if (!this.isSoftwareGl && !isMobileGpu) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.emitHud();
    this.lastTime = performance.now();
    this.tick();
  }

  private buildAlpineEnvironmentMap(): THREE.WebGLRenderTarget {
    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 32, 20);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(85, 130, 65).normalize() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col;
          if (d.y >= 0.0) {
            vec3 hor = vec3(0.92, 0.96, 1.0);
            vec3 mid = vec3(0.45, 0.75, 0.98);
            vec3 zen = vec3(0.18, 0.48, 0.85);
            col = mix(hor, mid, smoothstep(0.0, 0.3, d.y));
            col = mix(col, zen, smoothstep(0.25, 0.9, d.y));
          } else {
            // Crisp green valley & darker asphalt bounce below horizon
            col = mix(vec3(0.26, 0.42, 0.25), vec3(0.12, 0.14, 0.16), smoothstep(0.0, -0.55, d.y));
          }
          // Bright crisp sky reflection softbox strip near horizon + golden sun lobe
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          col += vec3(3.2, 2.9, 2.2) * pow(sunDot, 28.0);
          col += vec3(0.55, 0.62, 0.70) * smoothstep(-0.02, 0.04, d.y) * smoothstep(0.22, 0.04, d.y);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromScene(envScene, 0.028);
    pmrem.dispose();
    domeGeo.dispose();
    domeMat.dispose();
    return rt;
  }

  private getSignatureRimCaliper(modelId: SupercarModelId): {
    rimColor: number;
    caliperColor: number;
  } {
    if (modelId === 'solaris-gt') {
      // Photo 1: Alpine Sage + Satin Gold Forged Wheels
      return { rimColor: 0xc9a354, caliperColor: 0x92703a };
    }
    if (modelId === 'stradale-spider') {
      // Photo 3: Sunset Orange + Dark Gunmetal Wheels + Huge Orange Calipers
      return { rimColor: 0x22262e, caliperColor: 0xf95b0c };
    }
    if (modelId === 'phantom-lm') {
      // Photo 4: Stealth Graphite + Glowing Orange Turbine Wheels
      return { rimColor: 0x171b22, caliperColor: 0xff4d00 };
    }
    // Photo 2: Electric Sky-Blue + Orange STO + Dark Bronze/Black Wheels
    return { rimColor: 0x2b2824, caliperColor: 0xff5500 };
  }

  private createRacers(initialColorId: string, initialModelId: SupercarModelId): void {
    const playerFinish =
      CAR_FINISHES.find((f) => f.id === initialColorId) ?? CAR_FINISHES[0];
    const playerWheelColors = this.getSignatureRimCaliper(initialModelId);

    const playerModel = buildSportsCoupe({
      modelId: initialModelId,
      bodyColor: playerFinish.hex,
      stripeColor: playerFinish.stripeHex,
      rimColor: playerWheelColors.rimColor,
      caliperColor: playerWheelColors.caliperColor,
      contactShadowTexture: this.textures.contactShadow,
      maxAnisotropy: this.maxAniso,
    });
    this.scene.add(playerModel.root);

    const sarikaModel = buildSportsCoupe({
      modelId: 'stradale-spider', // Photo 3: Sunset Orange Open-Top Hypercar
      bodyColor: 0xf95b0c,
      stripeColor: 0x11161e,
      rimColor: 0x22262e,
      caliperColor: 0xf95b0c,
      contactShadowTexture: this.textures.contactShadow,
      maxAnisotropy: this.maxAniso,
      racerTag: { label: 'SARIKA', accentCss: '#F97316' },
    });
    this.scene.add(sarikaModel.root);

    const rohanModel = buildSportsCoupe({
      modelId: 'phantom-lm', // Photo 4: Stealth Charcoal + Glowing Orange Wheels
      bodyColor: 0x262b33,
      stripeColor: 0xff4d00,
      rimColor: 0x171b22,
      caliperColor: 0xff4d00,
      contactShadowTexture: this.textures.contactShadow,
      maxAnisotropy: this.maxAniso,
      racerTag: { label: 'ROHAN', accentCss: '#FF5500' },
    });
    this.scene.add(rohanModel.root);

    const mayaModel = buildSportsCoupe({
      modelId: 'solaris-gt', // Photo 1: Alpine Sage Green + Satin Gold Wheels
      bodyColor: 0x6f9478,
      stripeColor: 0x14181f,
      rimColor: 0xc9a354,
      caliperColor: 0x92703a,
      contactShadowTexture: this.textures.contactShadow,
      maxAnisotropy: this.maxAniso,
      racerTag: { label: 'MAYA', accentCss: '#86B891' },
    });
    this.scene.add(mayaModel.root);

    this.playerRacer = this.makeRacerState({
      id: 'player',
      name: 'You',
      isPlayer: true,
      isSarika: false,
      colorCss: playerFinish.css,
      model: playerModel,
      aiBaseMaxSpeed: 54.2,
      aiPreferredLane: 3.0,
    });

    this.sarikaRacer = this.makeRacerState({
      id: 'sarika',
      name: 'Sarika',
      isPlayer: false,
      isSarika: true,
      colorCss: '#EF4444',
      model: sarikaModel,
      aiBaseMaxSpeed: 51.8,
      aiPreferredLane: -3.0,
    });

    const rohan = this.makeRacerState({
      id: 'rohan',
      name: 'Rohan',
      isPlayer: false,
      isSarika: false,
      colorCss: '#38BDF8',
      model: rohanModel,
      aiBaseMaxSpeed: 49.0,
      aiPreferredLane: 3.0,
    });

    const maya = this.makeRacerState({
      id: 'maya',
      name: 'Maya',
      isPlayer: false,
      isSarika: false,
      colorCss: '#A78BFA',
      model: mayaModel,
      aiBaseMaxSpeed: 46.5,
      aiPreferredLane: -3.2,
    });

    this.racers = [this.sarikaRacer, rohan, maya, this.playerRacer];
  }

  private makeRacerState(cfg: {
    id: string;
    name: string;
    isPlayer: boolean;
    isSarika: boolean;
    colorCss: string;
    model: SportsCoupeHandles;
    aiBaseMaxSpeed: number;
    aiPreferredLane: number;
  }): InternalRacer {
    return {
      ...cfg,
      x: 0,
      y: 2,
      z: 0,
      heading: Math.PI / 2,
      vx: 0,
      vz: 0,
      forwardSpeed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      isDrifting: false,
      driftCharge: 0,
      boostTimer: 0,
      hitCooldown: 0,
      offRoad: false,
      sampleIndex: 0,
      t: 0,
      prevT: 0,
      lap: 1,
      totalProgress: 0,
      finishTimeMs: null,
      aiCurrentLane: cfg.aiPreferredLane,
      aiLaneTimer: 0,
    };
  }

  public resetGridPositions(): void {
    const gridSlots: Array<{ racer: InternalRacer; t: number; lateral: number }> = [
      { racer: this.sarikaRacer, t: 0.991, lateral: -3.1 },
      { racer: this.racers[1], t: 0.986, lateral: 3.1 },
      { racer: this.racers[2], t: 0.981, lateral: -3.1 },
      { racer: this.playerRacer, t: 0.976, lateral: 3.1 },
    ];

    for (const slot of gridSlots) {
      const sample = this.track.sampleAt(slot.t);
      const r = slot.racer;
      r.x = sample.point.x + sample.right.x * slot.lateral;
      r.z = sample.point.z + sample.right.z * slot.lateral;
      r.y = sample.point.y;
      r.heading = Math.atan2(sample.tangent.x, sample.tangent.z);
      r.vx = 0;
      r.vz = 0;
      r.forwardSpeed = 0;
      r.steerAngle = 0;
      r.bodyRoll = 0;
      r.bodyPitch = 0;
      r.isDrifting = false;
      r.driftCharge = 0;
      r.boostTimer = 0;
      r.hitCooldown = 0;
      r.offRoad = false;

      const proj = this.track.project(r.x, r.z);
      r.sampleIndex = proj.sampleIndex;
      r.t = proj.t;
      r.prevT = proj.t;
      r.lap = 0;
      r.totalProgress = proj.t - 1;
      r.finishTimeMs = null;
      r.aiCurrentLane = slot.lateral;

      r.model.root.position.set(r.x, r.y, r.z);
      r.model.root.rotation.set(0, r.heading, 0);
      r.model.chassis.rotation.set(0, 0, 0);
      r.model.boostFlames.forEach((f) => {
        f.visible = false;
      });
    }

    this.throttleSmooth = 0;
    this.brakeSmooth = 0;
    this.steerSmooth = 0;
    this.brakeHoldAtStop = 0;

    for (const p of this.smokePool) {
      p.active = false;
      p.mesh.visible = false;
    }

    const pr = this.playerRacer;
    _fwd.set(Math.sin(pr.heading), 0, Math.cos(pr.heading));
    this.camera.position.set(
      pr.x - _fwd.x * 9.5,
      pr.y + 4.1,
      pr.z - _fwd.z * 9.5
    );
    _currentLook.set(pr.x + _fwd.x * 8, pr.y + 1.3, pr.z + _fwd.z * 8);
    this.camera.lookAt(_currentLook);
  }

  public setPlayerPaint(colorId: string): void {
    const finish = CAR_FINISHES.find((f) => f.id === colorId);
    if (!finish) return;
    this.playerColorId = colorId;
    this.playerRacer.colorCss = finish.css;
    this.playerRacer.model.bodyMaterial.color.setHex(finish.hex);
    this.playerRacer.model.stripeMaterial.color.setHex(finish.stripeHex);
    this.emitHud();
  }

  public setPlayerModel(modelId: SupercarModelId): void {
    if (this.playerModelId === modelId) return;
    this.playerModelId = modelId;

    const finish =
      CAR_FINISHES.find((f) => f.id === this.playerColorId) ?? CAR_FINISHES[0];
    const oldModel = this.playerRacer.model;
    this.scene.remove(oldModel.root);
    oldModel.dispose();

    const wheelColors = this.getSignatureRimCaliper(modelId);
    const nextModel = buildSportsCoupe({
      modelId,
      bodyColor: finish.hex,
      stripeColor: finish.stripeHex,
      rimColor: wheelColors.rimColor,
      caliperColor: wheelColors.caliperColor,
      contactShadowTexture: this.textures.contactShadow,
      maxAnisotropy: this.maxAniso,
    });
    nextModel.root.position.set(
      this.playerRacer.x,
      this.playerRacer.y,
      this.playerRacer.z
    );
    nextModel.root.rotation.set(0, this.playerRacer.heading, 0);
    this.scene.add(nextModel.root);
    this.playerRacer.model = nextModel;
    this.emitHud();
  }

  public setInput(next: Partial<ControlInputState>): void {
    Object.assign(this.input, next);
  }

  public setAudioMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public isAudioMuted(): boolean {
    return this.audio.isMuted();
  }

  public suspendAudio(): void {
    this.audio.suspend();
  }

  public resumeAudio(): void {
    this.audio.resume();
  }

  public pauseIfRacing(): void {
    if (this.phase === 'racing') {
      this.phase = 'paused';
      this.clearInputs();
      this.audio.updateDriving(false, 0, 0, 0, false);
      this.emitHud();
    } else {
      this.clearInputs();
      this.audio.updateDriving(false, 0, 0, 0, false);
    }
  }

  public grantFullNitroStart(): void {
    if (this.playerRacer) {
      this.playerRacer.driftCharge = 100;
      this.showAlert('Bonus Nitro Ready!', 2.2);
      this.emitHud();
    }
  }

  public notifyResize(): void {
    this.handleResize();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['chase', 'hood', 'bumper'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    this.showAlert(
      this.cameraMode === 'chase'
        ? 'Camera: Chase View'
        : this.cameraMode === 'hood'
        ? 'Camera: Hood View'
        : 'Camera: Bumper View',
      1.3
    );
    this.emitHud();
  }

  public startRace(): void {
    this.audio.unlock();
    this.resetGridPositions();
    this.phase = 'countdown';
    this.countdownElapsed = 0;
    this.lastCountdownShown = 4;
    this.raceTimeMs = 0;
    this.lapStartMs = 0;
    this.bestLapMs = null;
    this.hitFlash = 0;
    this.cameraShake = 0;
    this.wasBehindSarika = true;
    this.alertMessage = null;
    this.emitHud();
  }

  private clearInputs(): void {
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.drift = false;
    this.input.analogSteer = 0;
    this.throttleSmooth = 0;
    this.brakeSmooth = 0;
    this.steerSmooth = 0;
  }

  public togglePause(): void {
    if (this.phase === 'racing') {
      this.phase = 'paused';
      this.clearInputs();
      this.audio.updateDriving(false, 0, 0, 0, false);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'racing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.clearInputs();
    this.audio.updateDriving(false, 0, 0, 0, false);
    this.resetGridPositions();
    this.emitHud();
  }

  public recoverPlayerToTrack(): void {
    if (this.phase !== 'racing') return;
    const pr = this.playerRacer;
    const proj = this.track.project(pr.x, pr.z, pr.sampleIndex);
    pr.x = proj.center.x;
    pr.z = proj.center.z;
    pr.y = proj.center.y;
    pr.heading = Math.atan2(proj.tangent.x, proj.tangent.z);
    pr.vx = 0;
    pr.vz = 0;
    pr.forwardSpeed = 10;
    pr.isDrifting = false;
    pr.driftCharge = 0;
    this.showAlert('Recovered to Track', 1.4);
  }

  private showAlert(msg: string, durationSec: number): void {
    this.alertMessage = msg;
    this.alertTimer = durationSec;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextLostChange(true);
  };

  private handleContextRestored = (): void => {
    this.onContextLostChange(false);
  };

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.step(dt);
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private step(dt: number): void {
    this.elapsedSec += dt;
    this.worldHandles.update(this.elapsedSec);
    this.obstacles.update(this.elapsedSec);

    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) {
        this.alertMessage = null;
      }
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 2.8);
    }
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 3.5);
    }

    if (this.phase === 'menu') {
      this.menuOrbitAngle += dt * 0.28;
      const pr = this.playerRacer;
      const focusX = pr.x;
      const focusY = pr.y + 0.68;
      const focusZ = pr.z;
      const radius = 7.4;
      const cosA = Math.cos(this.menuOrbitAngle);
      const sinA = Math.sin(this.menuOrbitAngle);
      this.camera.position.set(
        focusX + cosA * radius,
        focusY + 1.65,
        focusZ + sinA * radius
      );
      const leftOffset = 1.25;
      this.camera.lookAt(
        focusX - sinA * leftOffset,
        focusY + 0.05,
        focusZ + cosA * leftOffset
      );
      this.updateSunShadowTarget(focusX, focusY, focusZ);
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.15) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    if (this.phase === 'countdown') {
      this.countdownElapsed += dt;
      const secLeft = Math.ceil(3.0 - this.countdownElapsed);
      if (secLeft < this.lastCountdownShown && secLeft >= 1) {
        this.lastCountdownShown = secLeft;
        this.audio.playCountdownBeep(false);
      }
      if (this.countdownElapsed >= 3.0) {
        this.phase = 'racing';
        this.audio.playCountdownBeep(true);
        this.showAlert('RACE ON! CATCH SARIKA!', 1.8);
      }
      this.updateCamera(dt, false);
      this.updateSunShadowTarget(this.playerRacer.x, this.playerRacer.y, this.playerRacer.z);
      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.05) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'racing') {
      this.raceTimeMs += dt * 1000;
      this.stepPlayerPhysics(dt);
      this.stepAiRacers(dt);
      this.resolveCarToCarCollisions();
      this.resolveObstacleCollisions();
      this.updateProgressAndStandings();
      this.updateSmokeParticles(dt);
      this.updateCamera(dt, true);
      this.updateSunShadowTarget(this.playerRacer.x, this.playerRacer.y, this.playerRacer.z);

      const pr = this.playerRacer;
      const speedAbs = Math.abs(pr.forwardSpeed);
      const speedNorm = THREE.MathUtils.clamp(speedAbs / 55.6, 0, 1);
      const gearRatio = ((speedNorm * 5) % 1) * 0.65 + speedNorm * 0.35;
      const slipAngle = this.computeSlipRatio(pr);
      this.audio.updateDriving(true, gearRatio, speedNorm, slipAngle, pr.boostTimer > 0);

      this.hudSyncAccum += dt;
      if (this.hudSyncAccum >= 0.05) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'finished') {
      this.menuOrbitAngle += dt * 0.32;
      const pr = this.playerRacer;
      this.camera.position.set(
        pr.x + Math.cos(this.menuOrbitAngle) * 10.5,
        pr.y + 3.6,
        pr.z + Math.sin(this.menuOrbitAngle) * 10.5
      );
      this.camera.lookAt(pr.x, pr.y + 0.9, pr.z);
      this.updateSmokeParticles(dt);
      this.updateSunShadowTarget(pr.x, pr.y, pr.z);
    }
  }

  private computeSlipRatio(r: InternalRacer): number {
    const speed = Math.hypot(r.vx, r.vz);
    if (speed < 4) return 0;
    const fx = Math.sin(r.heading);
    const fz = Math.cos(r.heading);
    const rx = fz;
    const rz = -fx;
    const lat = Math.abs(r.vx * rx + r.vz * rz);
    return THREE.MathUtils.clamp(lat / speed, 0, 1);
  }

  private stepPlayerPhysics(dt: number): void {
    const r = this.playerRacer;
    if (r.hitCooldown > 0) r.hitCooldown -= dt;
    if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);

    const throttle = this.input.forward ? 1 : 0;
    const brake = this.input.backward ? 1 : 0;
    const buttonSteer = (this.input.left ? 1 : 0) - (this.input.right ? 1 : 0);
    const rawAnalog = THREE.MathUtils.clamp(this.input.analogSteer ?? 0, -1, 1);
    const usingAnalog = buttonSteer === 0 && Math.abs(rawAnalog) > 0.001;
    const targetSteer = buttonSteer !== 0 ? buttonSteer : rawAnalog;

    // Very gentle progressive throttle, crisp smooth brake, and ultra-soft steering
    this.throttleSmooth = THREE.MathUtils.damp(
      this.throttleSmooth,
      throttle,
      throttle > 0 ? 1.25 : 4.2,
      dt
    );
    this.brakeSmooth = THREE.MathUtils.damp(
      this.brakeSmooth,
      brake,
      brake > 0 ? 8.5 : 9.5,
      dt
    );
    const steerDampRate = usingAnalog
      ? Math.abs(targetSteer) > Math.abs(this.steerSmooth)
        ? 5.4
        : 7.8
      : Math.abs(targetSteer) > Math.abs(this.steerSmooth)
      ? 5.0
      : 7.5;
    this.steerSmooth = THREE.MathUtils.damp(this.steerSmooth, targetSteer, steerDampRate, dt);
    const steerInput = this.steerSmooth;

    const proj = this.track.project(r.x, r.z, r.sampleIndex);
    r.sampleIndex = proj.sampleIndex;
    r.offRoad = Math.abs(proj.lateralOffset) > HALF_ROAD + 0.3;

    const spec =
      SUPERCAR_MODELS.find((m) => m.id === this.playerModelId) ?? SUPERCAR_MODELS[0];
    const isBoosting = r.boostTimer > 0;

    // Smooth top speed up to 200 KM/H (55.56 m/s) with a controlled drift boost burst
    const maxSpeed =
      (r.offRoad ? 28 : 54.2 + spec.maxSpeedBonus * 0.62) + (isBoosting ? 5.5 : 0);

    const fx = Math.sin(r.heading);
    const fz = Math.cos(r.heading);
    const rx = fz;
    const rz = -fx;

    let fwdVel = r.vx * fx + r.vz * fz;
    let latVel = r.vx * rx + r.vz * rz;

    if (throttle > 0 && brake === 0) {
      this.brakeHoldAtStop = 0;
      // Smooth, gradual progressive climb all the way to 200 KM/H
      const speedFrac = THREE.MathUtils.clamp(Math.max(0, fwdVel) / Math.max(1, maxSpeed), 0, 1);
      const baseTorque =
        speedFrac < 0.35
          ? THREE.MathUtils.lerp(5.4, 8.2, speedFrac / 0.35)
          : THREE.MathUtils.lerp(8.2, 2.8, (speedFrac - 0.35) / 0.65);
      const accel =
        (baseTorque * spec.accelMultiplier + (isBoosting ? 7.2 : 0)) *
        this.throttleSmooth *
        (r.offRoad ? 0.68 : 1);
      fwdVel += accel * dt;
    } else if (brake > 0) {
      if (fwdVel > 0.6) {
        // Crisp, smooth ABS-style progressive braking
        const brakeDecel = (22 + fwdVel * 0.3) * this.brakeSmooth;
        fwdVel = Math.max(0, fwdVel - brakeDecel * dt);
        this.brakeHoldAtStop = 0.28;
      } else if (this.brakeHoldAtStop > 0) {
        // Brief clean stop deadzone before shifting smoothly into reverse
        fwdVel = 0;
        this.brakeHoldAtStop = Math.max(0, this.brakeHoldAtStop - dt);
      } else {
        // Gentle controlled reverse
        const revFrac = THREE.MathUtils.clamp(Math.abs(fwdVel) / 10, 0, 1);
        const revAccel = THREE.MathUtils.lerp(6.0, 2.0, revFrac) * this.brakeSmooth;
        fwdVel -= revAccel * dt;
      }
    } else {
      this.brakeHoldAtStop = 0;
      fwdVel *= Math.exp(-(r.offRoad ? 1.85 : 0.68) * dt);
    }

    fwdVel -= proj.slope * 5.2 * dt;
    fwdVel = THREE.MathUtils.clamp(fwdVel, -10, maxSpeed);

    const speedMag = Math.abs(fwdVel);
    const canDrift = this.input.drift && speedMag > 9 && Math.abs(steerInput) > 0.14;

    if (r.isDrifting && !canDrift && r.driftCharge >= 35) {
      r.boostTimer = 1.45;
      r.driftCharge = 0;
      this.audio.playBoost();
      this.showAlert('DRIFT BOOST!', 1.2);
    }
    r.isDrifting = canDrift;

    if (r.isDrifting) {
      r.driftCharge = Math.min(100, r.driftCharge + dt * 42);
    } else if (r.boostTimer <= 0) {
      r.driftCharge = Math.max(0, r.driftCharge - dt * 28);
    }

    // Soft, gentle power-steering feel scaled smoothly with speed
    const steerRate = (r.isDrifting ? 1.56 : 1.15) * spec.steerMultiplier;
    const speedSteerFactor = THREE.MathUtils.clamp(speedMag / 9, 0.2, 1.0);
    const highSpeedStability = 1 - THREE.MathUtils.clamp((speedMag - 18) / 55, 0, 0.32);
    const reverseSign = fwdVel >= -0.2 ? 1 : -1;

    r.heading = normalizeAngle(
      r.heading + steerInput * steerRate * speedSteerFactor * highSpeedStability * reverseSign * dt
    );

    // Stronger planted grip during normal driving & braking so car tracks smoothly
    const brakingGripBonus = brake > 0 && fwdVel > 1 ? 1.15 : 1.0;
    const latGrip =
      (r.isDrifting ? 3.2 : r.offRoad ? 5.8 : 10.2) * spec.driftGripMultiplier * brakingGripBonus;
    latVel *= Math.exp(-latGrip * dt);

    const nfx = Math.sin(r.heading);
    const nfz = Math.cos(r.heading);
    const nrx = nfz;
    const nrz = -nfx;

    r.vx = nfx * fwdVel + nrx * latVel;
    r.vz = nfz * fwdVel + nrz * latVel;
    r.forwardSpeed = fwdVel;

    r.x += r.vx * dt;
    r.z += r.vz * dt;

    const postProj = this.track.project(r.x, r.z, r.sampleIndex);
    r.sampleIndex = postProj.sampleIndex;
    const maxLateral = HALF_ROAD + SHOULDER_WIDTH - 1.15;
    if (Math.abs(postProj.lateralOffset) > maxLateral) {
      const sign = Math.sign(postProj.lateralOffset);
      const excess = Math.abs(postProj.lateralOffset) - maxLateral;
      r.x -= postProj.right.x * sign * excess;
      r.z -= postProj.right.z * sign * excess;

      const vDotT = r.vx * postProj.tangent.x + r.vz * postProj.tangent.z;
      r.vx = postProj.tangent.x * vDotT * 0.9;
      r.vz = postProj.tangent.z * vDotT * 0.9;
      r.forwardSpeed *= 0.9;
    }

    const targetY =
      Math.abs(postProj.lateralOffset) <= HALF_ROAD + SHOULDER_WIDTH
        ? postProj.roadY
        : this.heightAt(r.x, r.z);
    r.y = THREE.MathUtils.damp(r.y, targetY, 18, dt);

    r.steerAngle = THREE.MathUtils.damp(r.steerAngle, steerInput * 0.36, 9, dt);
    r.wheelSpin += (r.forwardSpeed / 0.36) * dt;

    const targetRoll = THREE.MathUtils.clamp(
      -steerInput * (speedMag / 33) * (r.isDrifting ? 0.08 : 0.045),
      -0.095,
      0.095
    );
    const targetPitch = brake > 0 && fwdVel > 1.5 ? 0.036 * this.brakeSmooth : throttle > 0 ? -0.018 * this.throttleSmooth : 0;
    r.bodyRoll = THREE.MathUtils.damp(r.bodyRoll, targetRoll, 6.5, dt);
    r.bodyPitch = THREE.MathUtils.damp(r.bodyPitch, targetPitch, 7.5, dt);

    r.model.root.position.set(r.x, r.y, r.z);
    r.model.root.rotation.set(-postProj.slope * 0.7, r.heading, 0);
    r.model.chassis.rotation.set(r.bodyPitch, 0, r.bodyRoll);

    r.model.frontSteerPivots[0].rotation.y = r.steerAngle;
    r.model.frontSteerPivots[1].rotation.y = r.steerAngle;
    for (const w of r.model.wheelSpinGroups) {
      w.rotation.x = r.wheelSpin;
    }

    r.model.brakeMaterial.emissiveIntensity = brake > 0 || r.isDrifting ? 2.4 : 0.45;
    const flameVisible = r.boostTimer > 0;
    for (const f of r.model.boostFlames) {
      f.visible = flameVisible;
      if (flameVisible) {
        f.scale.set(1, 1, 0.8 + Math.random() * 0.55);
      }
    }

    if ((r.isDrifting || r.offRoad) && speedMag > 8) {
      this.smokeSpawnAccum += dt;
      if (this.smokeSpawnAccum >= 0.035) {
        this.smokeSpawnAccum = 0;
        const rearX = r.x - nfx * 1.45;
        const rearZ = r.z - nfz * 1.45;
        this.spawnSmoke(rearX - nrx * 0.85, r.y + 0.25, rearZ - nrz * 0.85, r.offRoad);
        this.spawnSmoke(rearX + nrx * 0.85, r.y + 0.25, rearZ + nrz * 0.85, r.offRoad);
      }
    }
  }

  private stepAiRacers(dt: number): void {
    const playerProg = this.playerRacer.totalProgress;

    for (const r of this.racers) {
      if (r.isPlayer) continue;
      if (r.hitCooldown > 0) r.hitCooldown -= dt;

      const proj = this.track.project(r.x, r.z, r.sampleIndex);
      r.sampleIndex = proj.sampleIndex;

      r.aiLaneTimer -= dt;
      let targetLane = r.aiPreferredLane;
      for (const obs of this.obstacles.items) {
        let dtForward = obs.t - proj.t;
        if (dtForward < 0) dtForward += 1;
        if (dtForward > 0.002 && dtForward < 0.045) {
          if (Math.abs(obs.lateralOffset - r.aiCurrentLane) < 3.4) {
            targetLane = obs.lateralOffset > 0 ? -4.2 : 4.2;
            break;
          }
        }
      }
      r.aiCurrentLane = THREE.MathUtils.damp(r.aiCurrentLane, targetLane, 3.2, dt);

      const lookT = (proj.t + 0.019) % 1;
      const lookSample = this.track.sampleAt(lookT);
      const tx = lookSample.point.x + lookSample.right.x * r.aiCurrentLane;
      const tz = lookSample.point.z + lookSample.right.z * r.aiCurrentLane;

      const desiredYaw = Math.atan2(tx - r.x, tz - r.z);
      const yawErr = normalizeAngle(desiredYaw - r.heading);
      const steerCmd = THREE.MathUtils.clamp(yawErr * 1.9, -1, 1);

      let rubberBand = 1.0;
      if (r.isSarika) {
        const diff = playerProg - r.totalProgress;
        rubberBand = THREE.MathUtils.clamp(1.0 + diff * 0.4, 0.9, 1.07);
      }

      const cornerSlowdown = 1 - THREE.MathUtils.clamp(Math.abs(lookSample.curvature) * 3.5, 0, 0.26);
      const desiredSpeed = r.aiBaseMaxSpeed * rubberBand * cornerSlowdown;

      r.forwardSpeed = THREE.MathUtils.damp(
        r.forwardSpeed,
        r.hitCooldown > 0 ? desiredSpeed * 0.55 : desiredSpeed,
        0.42,
        dt
      );
      r.heading = normalizeAngle(r.heading + steerCmd * 2.2 * dt);

      const fx = Math.sin(r.heading);
      const fz = Math.cos(r.heading);
      r.vx = fx * r.forwardSpeed;
      r.vz = fz * r.forwardSpeed;

      r.x += r.vx * dt;
      r.z += r.vz * dt;

      const postProj = this.track.project(r.x, r.z, r.sampleIndex);
      r.sampleIndex = postProj.sampleIndex;
      r.y = THREE.MathUtils.damp(r.y, postProj.roadY, 18, dt);

      r.steerAngle = THREE.MathUtils.damp(r.steerAngle, steerCmd * 0.35, 12, dt);
      r.wheelSpin += (r.forwardSpeed / 0.36) * dt;
      r.bodyRoll = THREE.MathUtils.damp(r.bodyRoll, -steerCmd * 0.055, 8, dt);

      r.model.root.position.set(r.x, r.y, r.z);
      r.model.root.rotation.set(-postProj.slope * 0.7, r.heading, 0);
      r.model.chassis.rotation.set(0, 0, r.bodyRoll);
      r.model.frontSteerPivots[0].rotation.y = r.steerAngle;
      r.model.frontSteerPivots[1].rotation.y = r.steerAngle;
      for (const w of r.model.wheelSpinGroups) {
        w.rotation.x = r.wheelSpin;
      }
      r.model.brakeMaterial.emissiveIntensity = cornerSlowdown < 0.85 ? 1.8 : 0.45;
    }
  }

  private resolveCarToCarCollisions(): void {
    const minSep = 2.45;
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distSq = dx * dx + dz * dz;
        if (distSq > 0.0001 && distSq < minSep * minSep) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minSep - dist) * 0.5;

          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          a.vx -= nx * 3.5;
          a.vz -= nz * 3.5;
          b.vx += nx * 3.5;
          b.vz += nz * 3.5;

          if ((a.isPlayer || b.isPlayer) && a.hitCooldown <= 0 && b.hitCooldown <= 0) {
            this.cameraShake = Math.max(this.cameraShake, 0.25);
            this.audio.playImpact();
            a.hitCooldown = 0.35;
            b.hitCooldown = 0.35;
          }
        }
      }
    }
  }

  private resolveObstacleCollisions(): void {
    const carRadius = 1.25;
    for (const r of this.racers) {
      if (r.hitCooldown > 0) continue;
      for (const obs of this.obstacles.items) {
        const dx = r.x - obs.x;
        const dz = r.z - obs.z;
        const minR = carRadius + obs.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minR * minR) {
          const dist = Math.max(0.1, Math.sqrt(distSq));
          const nx = dx / dist;
          const nz = dz / dist;
          const push = minR - dist + 0.35;

          r.x += nx * push;
          r.z += nz * push;
          r.vx = r.vx * 0.35 + nx * 8.5;
          r.vz = r.vz * 0.35 + nz * 8.5;
          r.forwardSpeed *= 0.42;
          r.isDrifting = false;
          r.hitCooldown = 0.65;

          if (r.isPlayer) {
            this.hitFlash = 1.0;
            this.cameraShake = 0.65;
            this.audio.playImpact();
            const label =
              obs.kind === 'rock'
                ? 'BOULDER HIT!'
                : obs.kind === 'roadblock'
                ? 'BARRIER IMPACT!'
                : 'FALLEN LOG HIT!';
            this.showAlert(label, 1.3);
            for (let k = 0; k < 6; k++) {
              this.spawnSmoke(obs.x, obs.y + 0.6, obs.z, true);
            }
          }
          break;
        }
      }
    }
  }

  private updateProgressAndStandings(): void {
    for (const r of this.racers) {
      const proj = this.track.project(r.x, r.z, r.sampleIndex);
      r.prevT = r.t;
      r.t = proj.t;

      if (r.prevT > 0.85 && r.t < 0.15) {
        r.lap += 1;
        if (r.isPlayer) {
          if (r.lap > 1 && r.lap <= TOTAL_LAPS) {
            const lapTime = this.raceTimeMs - this.lapStartMs;
            if (this.bestLapMs === null || lapTime < this.bestLapMs) {
              this.bestLapMs = lapTime;
            }
            this.lapStartMs = this.raceTimeMs;
            if (r.lap === TOTAL_LAPS) {
              this.showAlert('FINAL LAP!', 2.0);
            } else {
              this.showAlert(`LAP ${r.lap} / ${TOTAL_LAPS}`, 1.6);
            }
          } else if (r.lap === 1) {
            this.lapStartMs = this.raceTimeMs;
          }
        }
      } else if (r.prevT < 0.15 && r.t > 0.85) {
        r.lap -= 1;
      }

      r.totalProgress = r.lap - 1 + r.t;

      if (r.lap > TOTAL_LAPS && r.finishTimeMs === null) {
        r.finishTimeMs = this.raceTimeMs;
        if (r.isPlayer) {
          const lapTime = this.raceTimeMs - this.lapStartMs;
          if (this.bestLapMs === null || lapTime < this.bestLapMs) {
            this.bestLapMs = lapTime;
          }
        }
      }
    }

    const playerAhead = this.playerRacer.totalProgress > this.sarikaRacer.totalProgress;
    if (this.wasBehindSarika && playerAhead && this.playerRacer.lap >= 1) {
      this.showAlert('OVERTOOK SARIKA!', 1.8);
    }
    this.wasBehindSarika = !playerAhead;

    if (this.playerRacer.finishTimeMs !== null && this.phase === 'racing') {
      this.phase = 'finished';
      this.clearInputs();
      this.audio.updateDriving(false, 0, 0, 0, false);

      const standings = this.computeStandings();
      for (const st of standings) {
        if (st.finishTimeMs === null) {
          const remaining = Math.max(0.02, TOTAL_LAPS - st.totalProgress);
          st.finishTimeMs = Math.round(
            this.raceTimeMs + (remaining * this.track.totalLength / 46) * 1000
          );
        }
      }
      standings.sort((a, b) => (a.finishTimeMs ?? 0) - (b.finishTimeMs ?? 0));
      standings.forEach((s, idx) => {
        s.position = idx + 1;
      });

      const playerPos = standings.find((s) => s.isPlayer)?.position ?? 4;
      const sarikaPos = standings.find((s) => s.isSarika)?.position ?? 1;
      this.audio.playFinishFanfare(playerPos < sarikaPos);
      this.emitHud();
      this.onRaceFinish(standings, this.bestLapMs, this.raceTimeMs);
    }
  }

  private computeStandings(): RacerStanding[] {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finishTimeMs !== null && b.finishTimeMs !== null) {
        return a.finishTimeMs - b.finishTimeMs;
      }
      if (a.finishTimeMs !== null) return -1;
      if (b.finishTimeMs !== null) return 1;
      return b.totalProgress - a.totalProgress;
    });

    return sorted.map((r, idx) => {
      const mapPt = this.track.normalizeToMap(r.x, r.z);
      return {
        id: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        isSarika: r.isSarika,
        position: idx + 1,
        lap: Math.min(TOTAL_LAPS, Math.max(1, r.lap)),
        progress: r.t,
        totalProgress: r.totalProgress,
        finishTimeMs: r.finishTimeMs,
        mapX: mapPt.x,
        mapZ: mapPt.z,
        colorCss: r.colorCss,
      };
    });
  }

  private spawnSmoke(x: number, y: number, z: number, dusty: boolean): void {
    for (const p of this.smokePool) {
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.life = 0.48 + Math.random() * 0.25;
        p.vx = (Math.random() - 0.5) * 2.4;
        p.vy = 1.2 + Math.random() * 1.4;
        p.vz = (Math.random() - 0.5) * 2.4;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(0.55);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(dusty ? 0xb8a384 : 0xf1f5f9);
        mat.opacity = dusty ? 0.5 : 0.45;
        p.mesh.visible = true;
        break;
      }
    }
  }

  private updateSmokeParticles(dt: number): void {
    for (const p of this.smokePool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const prog = p.age / p.life;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(0.55 + prog * 1.85);
      p.mesh.quaternion.copy(this.camera.quaternion);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.45;
    }
  }

  private updateCamera(dt: number, smooth: boolean): void {
    const pr = this.playerRacer;
    _fwd.set(Math.sin(pr.heading), 0, Math.cos(pr.heading));
    const speedRatio = THREE.MathUtils.clamp(Math.abs(pr.forwardSpeed) / 56, 0, 1);

    if (this.cameraMode === 'chase') {
      const dist = 7.6 + speedRatio * 1.3 + (pr.boostTimer > 0 ? 0.75 : 0);
      const height = 2.85 + speedRatio * 0.35;
      _camGoal.set(
        pr.x - _fwd.x * dist,
        pr.y + height,
        pr.z - _fwd.z * dist
      );
      _lookGoal.set(
        pr.x + _fwd.x * 11,
        pr.y + 1.05,
        pr.z + _fwd.z * 11
      );
    } else if (this.cameraMode === 'hood') {
      _camGoal.set(
        pr.x + _fwd.x * 0.55,
        pr.y + 1.48,
        pr.z + _fwd.z * 0.55
      );
      _lookGoal.set(
        pr.x + _fwd.x * 18,
        pr.y + 1.2,
        pr.z + _fwd.z * 18
      );
    } else {
      _camGoal.set(
        pr.x + _fwd.x * 2.25,
        pr.y + 0.72,
        pr.z + _fwd.z * 2.25
      );
      _lookGoal.set(
        pr.x + _fwd.x * 22,
        pr.y + 0.72,
        pr.z + _fwd.z * 22
      );
    }

    if (this.cameraShake > 0) {
      _camGoal.x += (Math.random() - 0.5) * this.cameraShake * 0.9;
      _camGoal.y += (Math.random() - 0.5) * this.cameraShake * 0.6;
    }

    if (smooth) {
      const posLambda = this.cameraMode === 'chase' ? 11.5 : 32;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoal.x, posLambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoal.y, posLambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoal.z, posLambda, dt);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _lookGoal.x, 15, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _lookGoal.y, 15, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _lookGoal.z, 15, dt);
    } else {
      this.camera.position.copy(_camGoal);
      _currentLook.copy(_lookGoal);
    }

    const portraitFovBonus =
      this.camera.aspect < 1.0 ? Math.min(18, (1.0 - this.camera.aspect) * 32) : 0;
    const targetFov = 62 + portraitFovBonus + speedRatio * 12 + (pr.boostTimer > 0 ? 5 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(_currentLook);
  }

  private updateSunShadowTarget(x: number, y: number, z: number): void {
    this.sunLight.target.position.set(x, y, z);
    this.sunLight.position.set(x + 85, y + 130, z + 65);
    this.sunLight.target.updateMatrixWorld();
  }

  private emitHud(): void {
    const standings = this.computeStandings();
    const playerStanding = standings.find((s) => s.isPlayer)!;
    const pr = this.playerRacer;

    const speedKmh = Math.round(Math.abs(pr.forwardSpeed) * 3.6);
    const speedNorm = THREE.MathUtils.clamp(Math.abs(pr.forwardSpeed) / 55.6, 0, 1);
    const gear = speedKmh < 5 ? 1 : Math.min(6, 1 + Math.floor(speedNorm * 5));
    const rpmRatio = THREE.MathUtils.clamp(
      ((speedNorm * 5) % 1) * 0.68 + speedNorm * 0.32,
      0.12,
      1
    );

    const deltaMeters = Math.round(
      (pr.totalProgress - this.sarikaRacer.totalProgress) * this.track.totalLength
    );

    this.onHudUpdate({
      phase: this.phase,
      speedKmh,
      rpmRatio,
      gear,
      driftCharge: Math.round(pr.driftCharge),
      isDrifting: pr.isDrifting,
      isBoosting: pr.boostTimer > 0,
      lap: playerStanding.lap,
      totalLaps: TOTAL_LAPS,
      position: playerStanding.position,
      totalRacers: standings.length,
      raceTimeMs: this.raceTimeMs,
      currentLapMs: Math.max(0, this.raceTimeMs - this.lapStartMs),
      bestLapMs: this.bestLapMs,
      countdownValue: Math.max(1, Math.ceil(3.0 - this.countdownElapsed)),
      hitFlash: this.hitFlash,
      racers: standings,
      cameraMode: this.cameraMode,
      minimapPath: this.track.minimapPath,
      alertMessage: this.alertMessage,
      sarikaDeltaMeters: deltaMeters,
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.audio.dispose();
    this.racers.forEach((r) => r.model.dispose());
    this.obstacles.dispose();
    this.worldHandles.dispose();
    disposeProceduralTextures(this.textures);
    this.envRT?.dispose();

    this.smokeGeo.dispose();
    this.smokeMat.dispose();
    this.smokePool.forEach((p) => (p.mesh.material as THREE.Material).dispose());
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
