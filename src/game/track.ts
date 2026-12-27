import * as THREE from 'three';
import { build3DFinishGantry, build3DRoadMeshes } from './roadBuilder';
import { ProceduralTextures } from './textures';
import { buildDiverseAlpineForest } from './treesBuilder';

export const ROAD_WIDTH = 17.5;
export const SHOULDER_WIDTH = 3.2;
export const HALF_ROAD = ROAD_WIDTH * 0.5;
export const SAMPLE_COUNT = 720;

export interface TrackSample {
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  curvature: number;
  arcLength: number;
  t: number;
}

export interface TrackProjection {
  sampleIndex: number;
  t: number;
  center: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  lateralOffset: number;
  roadY: number;
  slope: number;
  curvature: number;
}

export class AlpineTrack {
  public readonly curve: THREE.CatmullRomCurve3;
  public readonly samples: TrackSample[] = [];
  public readonly totalLength: number;
  public readonly minimapPath: Array<{ x: number; z: number }> = [];
  public readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };

  constructor() {
    // Sweeping closed-loop Alpine valley pass with hills, hairpins, S-curves, and straightaway
    const controlPoints = [
      new THREE.Vector3(0, 2.0, 190),      // Start/Finish straight heading +X
      new THREE.Vector3(120, 2.4, 190),    // Fast straight approach
      new THREE.Vector3(230, 5.5, 160),    // Sweeping right-hand climb
      new THREE.Vector3(295, 11.0, 75),    // Upper valley crest
      new THREE.Vector3(270, 14.2, -35),   // Pine ridge bend
      new THREE.Vector3(185, 11.8, -110),  // Technical S-entry
      new THREE.Vector3(95, 7.0, -70),     // Mid-valley dip
      new THREE.Vector3(15, 10.5, -145),   // North mountain switchback
      new THREE.Vector3(-105, 14.8, -175), // High alpine overlook
      new THREE.Vector3(-230, 11.2, -130), // West descent curve
      new THREE.Vector3(-290, 5.2, -30),   // Lakeside sweep
      new THREE.Vector3(-255, 2.8, 95),    // Final hairpin entry
      new THREE.Vector3(-155, 2.0, 175),   // Exit onto main straight
    ];

    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);
    this.totalLength = this.curve.getLength();

    const up = new THREE.Vector3(0, 1, 0);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const t = i / SAMPLE_COUNT;
      const point = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z);
      maxZ = Math.max(maxZ, point.z);

      this.samples.push({
        point,
        tangent,
        right,
        curvature: 0,
        arcLength: t * this.totalLength,
        t,
      });
    }

    // Compute signed curvature at each sample for AI braking & corner curbs
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const prev = this.samples[(i - 2 + SAMPLE_COUNT) % SAMPLE_COUNT];
      const next = this.samples[(i + 2) % SAMPLE_COUNT];
      const dYaw = Math.atan2(
        prev.tangent.x * next.tangent.z - prev.tangent.z * next.tangent.x,
        prev.tangent.x * next.tangent.x + prev.tangent.z * next.tangent.z
      );
      this.samples[i].curvature = dYaw;
    }

    const pad = 40;
    this.bounds = {
      minX: minX - pad,
      maxX: maxX + pad,
      minZ: minZ - pad,
      maxZ: maxZ + pad,
    };

    const spanX = this.bounds.maxX - this.bounds.minX;
    const spanZ = this.bounds.maxZ - this.bounds.minZ;
    const span = Math.max(spanX, spanZ);
    const cx = (this.bounds.minX + this.bounds.maxX) * 0.5;
    const cz = (this.bounds.minZ + this.bounds.maxZ) * 0.5;

    for (let i = 0; i < SAMPLE_COUNT; i += 6) {
      const p = this.samples[i].point;
      this.minimapPath.push({
        x: 0.5 + (p.x - cx) / span,
        z: 0.5 + (p.z - cz) / span,
      });
    }
  }

  public normalizeToMap(x: number, z: number): { x: number; z: number } {
    const span = Math.max(
      this.bounds.maxX - this.bounds.minX,
      this.bounds.maxZ - this.bounds.minZ
    );
    const cx = (this.bounds.minX + this.bounds.maxX) * 0.5;
    const cz = (this.bounds.minZ + this.bounds.maxZ) * 0.5;
    return {
      x: 0.5 + (x - cx) / span,
      z: 0.5 + (z - cz) / span,
    };
  }

  public sampleAt(t: number): TrackSample {
    const wrapped = ((t % 1) + 1) % 1;
    const idx = Math.floor(wrapped * SAMPLE_COUNT) % SAMPLE_COUNT;
    return this.samples[idx];
  }

  public project(x: number, z: number, hintIdx?: number): TrackProjection {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIdx !== undefined) {
      const windowRadius = 45;
      for (let offset = -windowRadius; offset <= windowRadius; offset++) {
        const idx = (hintIdx + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
        const p = this.samples[idx].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
    }

    // Fallback global search if car jumped or no hint
    if (bestDistSq > 900 || hintIdx === undefined) {
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const p = this.samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    const s = this.samples[bestIdx];
    const dx = x - s.point.x;
    const dz = z - s.point.z;
    const lateralOffset = dx * s.right.x + dz * s.right.z;

    // Interpolate along tangent for smooth Y & progress
    const along = dx * s.tangent.x + dz * s.tangent.z;
    const segLen = this.totalLength / SAMPLE_COUNT;
    const frac = THREE.MathUtils.clamp(along / segLen, -1, 1);
    const t = (((bestIdx + frac) / SAMPLE_COUNT) % 1 + 1) % 1;
    const roadY = s.point.y + s.tangent.y * along;

    return {
      sampleIndex: bestIdx,
      t,
      center: s.point,
      tangent: s.tangent,
      right: s.right,
      lateralOffset,
      roadY,
      slope: s.tangent.y,
      curvature: s.curvature,
    };
  }

  public nearestRoadDistance(x: number, z: number): { dist: number; roadY: number } {
    let bestDistSq = Infinity;
    let bestY = 0;
    for (let i = 0; i < SAMPLE_COUNT; i += 2) {
      const p = this.samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestY = p.y;
      }
    }
    return { dist: Math.sqrt(bestDistSq), roadY: bestY };
  }
}

// Deterministic pseudo-noise for lush Alpine mountain terrain
function hash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    value += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.05;
    amp *= 0.48;
  }
  return value;
}

export function createTerrainHeightSampler(track: AlpineTrack): (x: number, z: number) => number {
  return (x: number, z: number): number => {
    const { dist, roadY } = track.nearestRoadDistance(x, z);
    const roadClearance = HALF_ROAD + SHOULDER_WIDTH;

    // Gentle valley meadows + majestic outer Alpine mountain ring + central green peak
    const radial = Math.sqrt(x * x + z * z);
    const outerPeakFactor = THREE.MathUtils.smoothstep(radial, 270, 620);
    const ridgeNoise = fbm(x * 0.0065 + 4.2, z * 0.0065 - 2.1);
    const meadowNoise = fbm(x * 0.018, z * 0.018);

    // Central scenic alpine hill inside the loop (around x: 10, z: 30)
    const centerDx = x - 10;
    const centerDz = z - 35;
    const centerDist = Math.sqrt(centerDx * centerDx + centerDz * centerDz);
    const centerHill = Math.max(0, 1 - centerDist / 115);
    const centerElevation = centerHill * centerHill * 34 * (0.65 + 0.55 * ridgeNoise);

    // Outer mountain range ringing the valley
    const outerElevation =
      outerPeakFactor * outerPeakFactor * (55 + 145 * Math.pow(ridgeNoise, 1.35));

    const rollingMeadow = (meadowNoise - 0.35) * 9.5;
    let naturalY = Math.max(0.5, 2.2 + rollingMeadow + centerElevation + outerElevation);

    // Carve an alpine lake basin on the west inner meadow
    const lakeDx = x + 150;
    const lakeDz = z - 20;
    const lakeDist = Math.sqrt(lakeDx * lakeDx + lakeDz * lakeDz);
    if (lakeDist < 72) {
      const lakeFactor = 1 - THREE.MathUtils.smoothstep(lakeDist, 28, 72);
      naturalY = THREE.MathUtils.lerp(naturalY, -1.6, lakeFactor);
    }

    // Blend seamlessly to road bed elevation so terrain never pokes through asphalt
    if (dist <= roadClearance + 2.5) {
      return roadY - 0.12;
    }
    const blend = THREE.MathUtils.smoothstep(dist, roadClearance + 2.5, roadClearance + 24);
    return THREE.MathUtils.lerp(roadY - 0.12, naturalY, blend);
  };
}

export interface WorldCleanupHandles {
  update: (timeSec: number) => void;
  dispose: () => void;
}

export function buildAlpineWorld(
  scene: THREE.Scene,
  track: AlpineTrack,
  textures: ProceduralTextures,
  heightAt: (x: number, z: number) => number
): WorldCleanupHandles {
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Crisp Horizon Fog & Atmospheric Alpine Sky Dome Shader (Sun Disc + Mie Halo + Drifting Clouds)
  scene.background = new THREE.Color(0x9bd4f5);
  scene.fog = new THREE.FogExp2(0xcde8f9, 0.00145);

  const sunDir = new THREE.Vector3(85, 130, 65).normalize();
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
  };
  const skyGeo = new THREE.SphereGeometry(920, 48, 28);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float cloudFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p *= 2.08;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Clean Alpine Rayleigh sky gradient
        vec3 horizon = vec3(0.80, 0.91, 0.98);
        vec3 midSky = vec3(0.38, 0.69, 0.94);
        vec3 zenith = vec3(0.14, 0.42, 0.78);
        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.30, h));
        col = mix(col, zenith, smoothstep(0.24, 0.92, h));

        // Warm atmospheric haze near horizon
        float haze = exp(-h * 11.0);
        col = mix(col, vec3(0.86, 0.94, 1.0), haze * 0.55);

        // Golden Alpine sun disc & soft Mie scattering glow
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.86, 0.62) * pow(sunAmt, 10.0) * 0.34;
        col += vec3(1.0, 0.94, 0.80) * pow(sunAmt, 180.0) * 0.85;
        col += vec3(1.6, 1.5, 1.25) * smoothstep(0.9985, 0.9996, sunAmt);

        // Soft drifting high-altitude Alpine cumulus & cirrus clouds
        if (d.y > 0.03) {
          vec2 cuv = d.xz / (d.y + 0.19) * 1.45;
          cuv += vec2(uTime * 0.0085, uTime * 0.0038);
          float c1 = cloudFbm(cuv);
          float c2 = cloudFbm(cuv * 2.1 - vec2(uTime * 0.004, 0.0));
          float cloudMask = smoothstep(0.51, 0.78, c1 * 0.72 + c2 * 0.28);
          cloudMask *= smoothstep(0.03, 0.18, d.y);
          vec3 cloudLit = mix(vec3(0.82, 0.88, 0.95), vec3(1.04, 1.02, 0.99), smoothstep(0.35, 0.85, c2 + sunAmt * 0.35));
          col = mix(col, cloudLit, cloudMask * 0.82);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);
  disposables.push(skyGeo, skyMat);

  // 2. Alpine Valley & Mountain Terrain Mesh (with micro-detail & bump!)
  const terrainSize = 1400;
  const segs = 220;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, heightAt(x, z));
  }
  terrainGeo.computeVertexNormals();

  const normAttr = terrainGeo.attributes.normal;
  const vertColors = new Float32Array(posAttr.count * 3);
  const grassLush = new THREE.Color(0x3f8236);
  const grassSun = new THREE.Color(0x63a645);
  const grassDark = new THREE.Color(0x2d6431);
  const cliffRock = new THREE.Color(0x5e6976);
  const highRock = new THREE.Color(0x7d8896);
  const snowCap = new THREE.Color(0xf6faff);
  const lakeSand = new THREE.Color(0x93866a);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const ny = normAttr.getY(i);

    const n = fbm(x * 0.03, z * 0.03);
    const patch = fbm(x * 0.009 + 8.3, z * 0.009 - 4.1);
    tmpColor.lerpColors(grassLush, grassSun, n);
    tmpColor.lerp(grassDark, patch * 0.25);

    if (y < 0.4) {
      tmpColor.lerp(lakeSand, 0.78);
    }

    if (ny < 0.85) {
      const rockMix = THREE.MathUtils.smoothstep(0.85 - ny, 0, 0.22);
      tmpColor.lerp(cliffRock, rockMix);
    }

    if (y > 30) {
      const altRock = THREE.MathUtils.smoothstep(y, 30, 58);
      tmpColor.lerp(highRock, altRock * 0.88);
    }
    if (y > 54 && ny > 0.54) {
      const snowMix = THREE.MathUtils.smoothstep(y, 54, 82) * THREE.MathUtils.smoothstep(ny, 0.54, 0.76);
      tmpColor.lerp(snowCap, snowMix);
    }

    vertColors[i * 3] = tmpColor.r;
    vertColors[i * 3 + 1] = tmpColor.g;
    vertColors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(vertColors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainDetail,
    bumpMap: textures.terrainBump,
    bumpScale: 0.45,
    roughness: 0.91,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 3. Animated Shimmering Alpine Lake (Physical Clearcoat + Gentle Ripples via onBeforeCompile)
  const lakeGeo = new THREE.CircleGeometry(68, 64);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b6d94,
    roughness: 0.09,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.45,
  });
  const lakeUniforms = { uTime: { value: 0 } };
  lakeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = lakeUniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\nvarying vec3 vLakePos;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float w1 = sin(position.x * 0.28 + uTime * 1.65) * 0.08;
      float w2 = cos(position.z * 0.34 - uTime * 1.32) * 0.06;
      transformed.y += w1 + w2;
      vLakePos = transformed;
      `
    );
    shader.fragmentShader = 'uniform float uTime;\nvarying vec3 vLakePos;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float shimmer = sin(vLakePos.x * 0.9 + uTime * 2.2) * cos(vLakePos.z * 0.8 - uTime * 1.9);
      diffuseColor.rgb += vec3(0.05, 0.11, 0.15) * max(shimmer, 0.0);
      `
    );
  };
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.position.set(-150, -0.32, 20);
  lakeMesh.receiveShadow = true;
  scene.add(lakeMesh);
  disposables.push(lakeGeo, lakeMat);

  // 4. Volumetric 3D Road Deck, Raised Rumble Curbs, W-Beam Guardrails, LED Lamps & Chevrons
  const roadDisposables = build3DRoadMeshes(scene, track, textures);
  disposables.push(...roadDisposables);

  // 5. 3D Open-Truss Start/Finish Gantry Arch
  const gantryDisposables = build3DFinishGantry(scene, track, textures);
  disposables.push(...gantryDisposables);

  // 6. Diverse 6-Species 3D Forest (Pines, Maples, Oaks, Birches, Cypresses, Blossoms) + Wildflowers & Rocks
  const foliageDisposables = buildDiverseAlpineForest(scene, track, textures, heightAt);
  disposables.push(...foliageDisposables);

  return {
    update: (timeSec: number) => {
      skyUniforms.uTime.value = timeSec;
      lakeUniforms.uTime.value = timeSec;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
