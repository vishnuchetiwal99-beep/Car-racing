import * as THREE from 'three';
import {
  addAeroMirrors,
  addDetailedCockpit,
  addRealisticCarDetails,
  addWidebodyFenders,
  buildBoostFlameMesh,
  buildForgedWheel,
  buildLoftedShell,
  buildRacerTagSprite,
  createSupercarMaterials,
  extrudeSideProfile,
  makeHullStation,
  RealisticDetailSpec,
  SupercarMaterials,
  WheelStyle,
} from './carBuilders';
import { acquireSupercarTextures } from './carTextures';
import { SupercarModelId } from './types';

export interface SportsCoupeHandles {
  root: THREE.Group;
  chassis: THREE.Group;
  bodyMaterial: THREE.MeshPhysicalMaterial;
  stripeMaterial: THREE.MeshPhysicalMaterial;
  brakeMaterial: THREE.MeshStandardMaterial;
  boostFlames: THREE.Mesh[];
  frontSteerPivots: [THREE.Group, THREE.Group];
  wheelSpinGroups: THREE.Group[];
  dispose: () => void;
}

export interface CoupeBuildOptions {
  modelId?: SupercarModelId;
  bodyColor: number;
  stripeColor: number;
  rimColor?: number;
  caliperColor?: number;
  contactShadowTexture: THREE.Texture;
  maxAnisotropy?: number;
  racerTag?: { label: string; accentCss: string };
}

interface WheelPlacement {
  x: number;
  y: number;
  z: number;
  isFront: boolean;
  width: number;
  side: number;
}

export function buildSportsCoupe(options: CoupeBuildOptions): SportsCoupeHandles {
  const modelId: SupercarModelId = options.modelId ?? 'apex-v12';
  const disposables: Array<{ dispose: () => void }> = [];
  const tex = acquireSupercarTextures(options.maxAnisotropy);

  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  // Match signature cockpit accents (Sunset Orange buckets on open-top Spider)
  const interiorHex = 0x141820;
  const seatAccentHex =
    modelId === 'stradale-spider'
      ? 0xf95b0c
      : modelId === 'phantom-lm'
      ? 0xff4d00
      : undefined;

  const mats = createSupercarMaterials(
    tex,
    options.bodyColor,
    options.stripeColor,
    options.rimColor ?? 0xd8dee9,
    options.caliperColor ?? 0xf59e0b,
    disposables,
    interiorHex,
    seatAccentHex
  );

  let boostFlames: THREE.Mesh[] = [];
  let wheelStyle: WheelStyle = 'yspoke';
  let wheelSpecs: WheelPlacement[];
  let undertrayLength = 4.38;
  let undertrayWidth = 1.74;
  let undertrayCenterZ = 0.02;
  let shadowWidth = 3.55;
  let shadowLength = 5.85;
  let shadowZ = 0.0;

  if (modelId === 'apex-v12') {
    wheelStyle = 'yspoke';
    undertrayLength = 4.46;
    undertrayWidth = 1.76;
    undertrayCenterZ = 0.02;
    shadowWidth = 3.6;
    shadowLength = 5.95;
    wheelSpecs = [
      { x: -0.92, y: 0.36, z: 1.42, isFront: true, width: 0.28, side: -1 },
      { x: 0.92, y: 0.36, z: 1.42, isFront: true, width: 0.28, side: 1 },
      { x: -0.98, y: 0.36, z: -1.36, isFront: false, width: 0.36, side: -1 },
      { x: 0.98, y: 0.36, z: -1.36, isFront: false, width: 0.36, side: 1 },
    ];
    boostFlames = buildApexV12(chassis, mats, disposables);
  } else if (modelId === 'stradale-spider') {
    wheelStyle = 'star5';
    undertrayLength = 3.92;
    undertrayWidth = 1.80;
    undertrayCenterZ = 0.04;
    shadowWidth = 3.75;
    shadowLength = 5.3;
    shadowZ = 0.04;
    wheelSpecs = [
      { x: -0.92, y: 0.36, z: 1.30, isFront: true, width: 0.28, side: -1 },
      { x: 0.92, y: 0.36, z: 1.30, isFront: true, width: 0.28, side: 1 },
      { x: -1.02, y: 0.36, z: -1.24, isFront: false, width: 0.38, side: -1 },
      { x: 1.02, y: 0.36, z: -1.24, isFront: false, width: 0.38, side: 1 },
    ];
    boostFlames = buildStradaleSpider(chassis, mats, disposables);
  } else if (modelId === 'phantom-lm') {
    wheelStyle = 'turbofan';
    undertrayLength = 4.92;
    undertrayWidth = 1.84;
    undertrayCenterZ = -0.04;
    shadowWidth = 3.85;
    shadowLength = 6.65;
    shadowZ = -0.04;
    wheelSpecs = [
      { x: -0.94, y: 0.36, z: 1.56, isFront: true, width: 0.28, side: -1 },
      { x: 0.94, y: 0.36, z: 1.56, isFront: true, width: 0.28, side: 1 },
      { x: -1.00, y: 0.36, z: -1.52, isFront: false, width: 0.38, side: -1 },
      { x: 1.00, y: 0.36, z: -1.52, isFront: false, width: 0.38, side: 1 },
    ];
    boostFlames = buildPhantomLM(chassis, mats, disposables);
  } else {
    wheelStyle = 'yspoke'; // Photo 1: Satin-Gold Split-Y Forged Rims
    undertrayLength = 4.46;
    undertrayWidth = 1.78;
    undertrayCenterZ = 0.02;
    shadowWidth = 3.65;
    shadowLength = 5.95;
    shadowZ = 0.02;
    wheelSpecs = [
      { x: -0.92, y: 0.36, z: 1.42, isFront: true, width: 0.28, side: -1 },
      { x: 0.92, y: 0.36, z: 1.42, isFront: true, width: 0.28, side: 1 },
      { x: -0.99, y: 0.36, z: -1.36, isFront: false, width: 0.37, side: -1 },
      { x: 0.99, y: 0.36, z: -1.36, isFront: false, width: 0.37, side: 1 },
    ];
    boostFlames = buildSolarisGT(chassis, mats, disposables);
  }

  // Dark sealed carbon underbody floor tray tailored to each chassis length
  const undertrayGeo = new THREE.BoxGeometry(undertrayWidth, 0.06, undertrayLength);
  const undertray = new THREE.Mesh(undertrayGeo, mats.intakeDark);
  undertray.position.set(0, 0.16, undertrayCenterZ);
  chassis.add(undertray);
  disposables.push(undertrayGeo);

  // Build 4 staggered forged wheels aligned precisely with each car's fender arches
  const glowWheelColor = modelId === 'phantom-lm' ? 0xff4d00 : undefined;
  const frontSteerPivots: THREE.Group[] = [];
  const wheelSpinGroups: THREE.Group[] = [];
  for (const spec of wheelSpecs) {
    const { steerPivot, spinGroup } = buildForgedWheel(
      mats,
      wheelStyle,
      spec,
      disposables,
      glowWheelColor
    );
    root.add(steerPivot);
    if (spec.isFront) frontSteerPivots.push(steerPivot);
    wheelSpinGroups.push(spinGroup);
  }

  // Attach model-accurate real-world automotive details (plate, shutlines, mirrors, skirts, wiper, tow hook, suspension)
  const detailSpecs: Record<SupercarModelId, RealisticDetailSpec> = {
    'apex-v12': {
      plateCode: 'ALP V12',
      plateY: 0.355,
      plateZ: -2.35,
      reflectorX: 0.78,
      reflectorY: 0.34,
      reflectorZ: -2.33,
      addRainLight: false,
      rainLightZ: -2.36,
      rearBadgeY: 0.77,
      rearBadgeZ: -2.265,
      frontWheelZ: 1.42,
      rearWheelZ: -1.36,
      skirtHalfWidth: 0.89,
      doorFrontZ: 0.62,
      doorRearZ: -0.56,
      doorHalfX: 0.79,
      doorYMin: 0.25,
      doorYMax: 0.71,
      handleY: 0.64,
      handleZ: -0.22,
      fuelCapX: 0.80,
      fuelCapY: 0.76,
      fuelCapZ: -0.92,
      wiperY: 0.73,
      wiperZ: 1.00,
      towHookX: 0.44,
      towHookY: 0.27,
      towHookZ: 2.32,
      showTowHook: false,
      roofAntennaY: 1.03,
      roofAntennaZ: -0.46,
      maxAnisotropy: options.maxAnisotropy,
    },
    'stradale-spider': {
      plateCode: 'STR 880',
      plateY: 0.36,
      plateZ: -2.045,
      reflectorX: 0.76,
      reflectorY: 0.35,
      reflectorZ: -2.035,
      addRainLight: true,
      rainLightZ: -2.07,
      rearBadgeY: 0.74,
      rearBadgeZ: -2.00,
      frontWheelZ: 1.30,
      rearWheelZ: -1.24,
      skirtHalfWidth: 0.92,
      doorFrontZ: 0.56,
      doorRearZ: -0.54,
      doorHalfX: 0.84,
      doorYMin: 0.26,
      doorYMax: 0.71,
      handleY: 0.64,
      handleZ: -0.24,
      fuelCapX: 0.85,
      fuelCapY: 0.77,
      fuelCapZ: -0.86,
      wiperY: 0.73,
      wiperZ: 0.84,
      towHookX: 0.46,
      towHookY: 0.26,
      towHookZ: 2.08,
      showTowHook: false,
      maxAnisotropy: options.maxAnisotropy,
    },
    'phantom-lm': {
      plateCode: 'LMP 001',
      plateY: 0.365,
      plateZ: -2.61,
      reflectorX: 0.84,
      reflectorY: 0.35,
      reflectorZ: -2.60,
      addRainLight: true,
      rainLightZ: -2.68,
      rearBadgeY: 0.76,
      rearBadgeZ: -2.56,
      frontWheelZ: 1.56,
      rearWheelZ: -1.52,
      skirtHalfWidth: 0.91,
      doorFrontZ: 0.66,
      doorRearZ: -0.62,
      doorHalfX: 0.79,
      doorYMin: 0.25,
      doorYMax: 0.72,
      handleY: 0.63,
      handleZ: -0.20,
      fuelCapX: 0.81,
      fuelCapY: 0.76,
      fuelCapZ: -1.04,
      wiperY: 0.72,
      wiperZ: 1.15,
      towHookX: 0.42,
      towHookY: 0.25,
      towHookZ: 2.48,
      showTowHook: false,
      roofAntennaY: 1.20,
      roofAntennaZ: -0.22,
      maxAnisotropy: options.maxAnisotropy,
    },
    'solaris-gt': {
      plateCode: 'F5 SAGE',
      plateY: 0.355,
      plateZ: -2.35,
      reflectorX: 0.78,
      reflectorY: 0.34,
      reflectorZ: -2.33,
      addRainLight: false,
      rainLightZ: -2.36,
      rearBadgeY: 0.77,
      rearBadgeZ: -2.265,
      frontWheelZ: 1.42,
      rearWheelZ: -1.36,
      skirtHalfWidth: 0.90,
      doorFrontZ: 0.62,
      doorRearZ: -0.56,
      doorHalfX: 0.79,
      doorYMin: 0.25,
      doorYMax: 0.72,
      handleY: 0.64,
      handleZ: -0.22,
      fuelCapX: 0.80,
      fuelCapY: 0.76,
      fuelCapZ: -0.92,
      wiperY: 0.73,
      wiperZ: 1.00,
      towHookX: 0.44,
      towHookY: 0.27,
      towHookZ: 2.32,
      showTowHook: false,
      roofAntennaY: 1.05,
      roofAntennaZ: -0.46,
      maxAnisotropy: options.maxAnisotropy,
    },
  };
  addRealisticCarDetails(chassis, mats, disposables, detailSpecs[modelId], wheelSpecs);

  // Grounded radial contact shadow plane scaled to each car's footprint
  const shadowGeo = new THREE.PlaneGeometry(shadowWidth, shadowLength);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: options.contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.set(0, 0.072, shadowZ);
  root.add(shadowPlane);
  disposables.push(shadowGeo, shadowMat);

  if (options.racerTag) {
    const tag = buildRacerTagSprite(
      options.racerTag.label,
      options.racerTag.accentCss,
      disposables
    );
    if (modelId === 'phantom-lm') tag.position.y = 2.26;
    if (modelId === 'solaris-gt') tag.position.y = 2.18;
    root.add(tag);
  }

  return {
    root,
    chassis,
    bodyMaterial: mats.body,
    stripeMaterial: mats.stripe,
    brakeMaterial: mats.brake,
    boostFlames,
    frontSteerPivots: [frontSteerPivots[0], frontSteerPivots[1]],
    wheelSpinGroups,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      tex.dispose();
    },
  };
}

// =============================================================================
// 1. APEX V12 GT — Sharp Angular Stealth Wedge Hypercar
//    Faceted squareStealth fenders · Ultra-low 1.04m wedge · Soaring Swan-Neck Wing
//    Glass V12 Bay · Y-Blade LED Headlights · Razor Rear Bar · Quad Center Exhausts
// =============================================================================
function buildApexV12(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh[] {
  const hullStations = [
    makeHullStation(-2.28, 0.72, 0.76, 0.74, 0.36, 0.56, 0.73, 0.72),
    makeHullStation(-2.05, 0.74, 0.78, 0.75, 0.28, 0.56, 0.77, 0.75),
    makeHullStation(-1.75, 0.74, 0.77, 0.76, 0.22, 0.56, 0.82, 0.78),
    makeHullStation(-1.35, 0.73, 0.76, 0.77, 0.20, 0.56, 0.85, 0.79),
    makeHullStation(-0.85, 0.74, 0.76, 0.78, 0.19, 0.54, 0.81, 0.79),
    makeHullStation(-0.35, 0.78, 0.80, 0.76, 0.19, 0.49, 0.76, 0.75),
    makeHullStation(0.25, 0.78, 0.80, 0.76, 0.19, 0.48, 0.74, 0.72),
    makeHullStation(0.75, 0.74, 0.76, 0.75, 0.19, 0.49, 0.72, 0.67),
    makeHullStation(1.15, 0.79, 0.82, 0.78, 0.19, 0.44, 0.64, 0.58),
    makeHullStation(1.55, 0.84, 0.87, 0.81, 0.18, 0.40, 0.57, 0.50),
    makeHullStation(1.92, 0.86, 0.88, 0.79, 0.18, 0.36, 0.49, 0.44),
    makeHullStation(2.18, 0.74, 0.76, 0.66, 0.28, 0.35, 0.43, 0.39),
    makeHullStation(2.38, 0.48, 0.50, 0.40, 0.31, 0.34, 0.37, 0.36),
  ];
  const monoGeo = buildLoftedShell(hullStations);
  const mono = new THREE.Mesh(monoGeo, mats.body);
  mono.castShadow = true;
  mono.receiveShadow = true;
  chassis.add(mono);
  disposables.push(monoGeo);

  // Faceted angular stealth fenders
  addWidebodyFenders(chassis, mats, disposables, {
    frontZ: 1.42,
    rearZ: -1.36,
    frontCrestY: 0.96,
    rearCrestY: 1.02,
    frontWidthX: 0.90,
    rearWidthX: 0.96,
    frontDepth: 0.34,
    rearDepth: 0.40,
    frontFrontOverhang: 0.80,
    rearBackOverhang: 0.86,
    addHoodGills: true,
    squareStealth: true,
  });

  // Apex-specific angular carbon side skirts & aggressive saw-tooth side intake pods
  const skirtGeo = new THREE.BoxGeometry(0.16, 0.065, 1.98);
  const skirtWingletGeo = new THREE.BoxGeometry(0.12, 0.18, 0.36);
  const doorScoopGeo = new THREE.BoxGeometry(0.24, 0.46, 0.68);
  const intakeBladeGeo = new THREE.BoxGeometry(0.05, 0.42, 0.54);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, mats.carbon);
    skirt.position.set(side * 0.98, 0.18, 0.02);
    skirt.castShadow = true;
    chassis.add(skirt);

    // Signature bright accent side-skirt aero strip (Photo 2 STO orange trim!)
    const skirtTrimGeo = new THREE.BoxGeometry(0.035, 0.045, 1.94);
    const skirtTrim = new THREE.Mesh(skirtTrimGeo, mats.stripe);
    skirtTrim.position.set(side * 1.06, 0.19, 0.02);
    chassis.add(skirtTrim);
    disposables.push(skirtTrimGeo);

    const winglet = new THREE.Mesh(skirtWingletGeo, mats.stripe);
    winglet.position.set(side * 1.08, 0.25, -0.78);
    winglet.rotation.y = side * -0.18;
    chassis.add(winglet);

    const scoop = new THREE.Mesh(doorScoopGeo, mats.intakeDark);
    scoop.position.set(side * 0.85, 0.55, -0.58);
    scoop.rotation.y = side * 0.22;
    chassis.add(scoop);

    const blade = new THREE.Mesh(intakeBladeGeo, mats.stripe);
    blade.position.set(side * 0.99, 0.55, -0.56);
    blade.rotation.y = side * 0.28;
    chassis.add(blade);
  }
  disposables.push(skirtGeo, skirtWingletGeo, doorScoopGeo, intakeBladeGeo);

  addDetailedCockpit(chassis, mats, disposables, true, 0.0);
  addAeroMirrors(chassis, mats, disposables, 0.52, 1.06);

  // Ultra-low angular stealth canopy (peak y = 1.04m)
  const canopyGeo = buildLoftedShell([
    makeHullStation(-0.88, 0.58, 0.50, 0.40, 0.75, 0.80, 0.84, 0.83),
    makeHullStation(-0.56, 0.63, 0.57, 0.46, 0.76, 0.90, 0.99, 1.02),
    makeHullStation(-0.10, 0.65, 0.59, 0.47, 0.74, 0.92, 1.02, 1.04),
    makeHullStation(0.32, 0.65, 0.58, 0.45, 0.72, 0.89, 0.99, 1.01),
    makeHullStation(0.76, 0.61, 0.53, 0.42, 0.70, 0.81, 0.85, 0.86),
    makeHullStation(1.10, 0.55, 0.46, 0.34, 0.64, 0.68, 0.69, 0.68),
  ]);
  const canopy = new THREE.Mesh(canopyGeo, mats.glass);
  canopy.renderOrder = 1;
  chassis.add(canopy);
  disposables.push(canopyGeo);

  const roofGeo = new THREE.BoxGeometry(0.90, 0.04, 0.70);
  const roof = new THREE.Mesh(roofGeo, mats.carbon);
  roof.position.set(0, 1.04, -0.08);
  roof.castShadow = true;
  chassis.add(roof);

  // Sharp roof snorkel + dorsal blade + twin angular flying buttresses
  const scoopShape = new THREE.Shape();
  scoopShape.moveTo(-0.58, 1.04);
  scoopShape.lineTo(-0.06, 1.06);
  scoopShape.lineTo(-0.18, 1.18);
  scoopShape.lineTo(-0.62, 1.10);
  scoopShape.closePath();
  const scoopGeo = extrudeSideProfile(scoopShape, 0.22, 0, 0.01, 0.01, 1);
  chassis.add(new THREE.Mesh(scoopGeo, mats.carbon));

  const buttressShape = new THREE.Shape();
  buttressShape.moveTo(-1.90, 0.78);
  buttressShape.lineTo(-0.46, 1.03);
  buttressShape.lineTo(-0.48, 0.93);
  buttressShape.lineTo(-1.90, 0.71);
  buttressShape.closePath();
  for (const side of [-1, 1]) {
    const bGeo = extrudeSideProfile(buttressShape, 0.09, side * 0.56, 0.01, 0.01, 1);
    chassis.add(new THREE.Mesh(bGeo, mats.body));
    disposables.push(bGeo);
  }
  disposables.push(roofGeo, scoopGeo);

  // Exposed Mid-Mounted V12 Engine Bay (12 gold velocity stacks + carbon X-brace)
  const bayGeo = new THREE.BoxGeometry(0.92, 0.06, 1.12);
  const bay = new THREE.Mesh(bayGeo, mats.intakeDark);
  bay.position.set(0, 0.76, -1.25);
  chassis.add(bay);

  const bankGeo = new THREE.BoxGeometry(0.20, 0.10, 0.82);
  const railGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.78, 12);
  railGeo.rotateX(Math.PI / 2);
  const stackGeo = new THREE.CylinderGeometry(0.032, 0.022, 0.08, 10);
  for (const side of [-1, 1]) {
    const bank = new THREE.Mesh(bankGeo, mats.engineRed);
    bank.position.set(side * 0.25, 0.82, -1.22);
    bank.rotation.z = side * -0.26;
    chassis.add(bank);
    const rail = new THREE.Mesh(railGeo, mats.titanium);
    rail.position.set(side * 0.14, 0.88, -1.22);
    chassis.add(rail);
    for (let c = 0; c < 6; c++) {
      const stack = new THREE.Mesh(stackGeo, mats.engineGold);
      stack.position.set(side * 0.14, 0.93, -0.92 - c * 0.12);
      chassis.add(stack);
    }
  }
  const braceGeo = new THREE.BoxGeometry(0.04, 0.024, 0.98);
  for (const rotY of [0.58, -0.58]) {
    const brace = new THREE.Mesh(braceGeo, mats.carbon);
    brace.position.set(0, 0.95, -1.24);
    brace.rotation.x = 0.11;
    brace.rotation.y = rotY;
    chassis.add(brace);
  }
  const coverGeo = new THREE.PlaneGeometry(0.98, 1.18);
  coverGeo.rotateX(-Math.PI / 2 + 0.12);
  const engineGlass = new THREE.Mesh(coverGeo, mats.engineGlass);
  engineGlass.position.set(0, 0.96, -1.26);
  engineGlass.renderOrder = 2;
  chassis.add(engineGlass);
  disposables.push(bayGeo, bankGeo, railGeo, stackGeo, braceGeo, coverGeo);

  // Iconic STO Curved Black Carbon Cofango Hood Extractor Valley + Sculpted Raised Center Nose Bridge
  const cofangoGeo = buildCurvedHoodStrip(
    [
      { z: 1.08, halfW: 0.62, y: 0.635 },
      { z: 1.24, halfW: 0.61, y: 0.590 },
      { z: 1.42, halfW: 0.59, y: 0.545 },
      { z: 1.56, halfW: 0.55, y: 0.515 },
    ],
    mats.intakeDark,
    disposables,
    0.015
  );
  chassis.add(cofangoGeo);

  // Subtle recessed dark carbon cofango louvers & front lip
  const cofangoLouverGeo = new THREE.BoxGeometry(1.16, 0.014, 0.032);
  for (let i = 0; i < 3; i++) {
    const lv = new THREE.Mesh(cofangoLouverGeo, mats.carbon);
    lv.position.set(0, 0.608 - i * 0.034, 1.18 + i * 0.125);
    lv.rotation.x = 0.34;
    chassis.add(lv);
  }
  const cofangoLipGeo = new THREE.BoxGeometry(1.14, 0.018, 0.038);
  const cofangoFrontLip = new THREE.Mesh(cofangoLipGeo, mats.carbon);
  cofangoFrontLip.position.set(0, 0.525, 1.55);
  cofangoFrontLip.rotation.x = 0.24;
  chassis.add(cofangoFrontLip);

  // Broad raised chamfered center hood bridge flowing seamlessly from cofango valley to the nose tip
  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.24, 1.18);
  spineShape.lineTo(0.24, 1.18);
  spineShape.lineTo(0.14, 2.34);
  spineShape.lineTo(-0.14, 2.34);
  spineShape.closePath();
  const hoodBridgeGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.026,
    bevelSegments: 3,
  });
  hoodBridgeGeo.rotateX(Math.PI / 2);
  hoodBridgeGeo.computeVertexNormals();
  const hoodBridge = new THREE.Mesh(hoodBridgeGeo, mats.body);
  hoodBridge.position.set(0, 0.642, 0.01);
  hoodBridge.rotation.x = 0.215;
  hoodBridge.castShadow = true;
  hoodBridge.receiveShadow = true;
  chassis.add(hoodBridge);

  // Subtle dorsal track shark fin connecting roof scoop toward rear wing
  const finShape = new THREE.Shape();
  finShape.moveTo(-1.82, 0.82);
  finShape.lineTo(-0.56, 1.04);
  finShape.lineTo(-0.62, 1.18);
  finShape.lineTo(-1.84, 0.96);
  finShape.closePath();
  const finGeo = extrudeSideProfile(finShape, 0.032, 0, 0.005, 0.005, 1);
  chassis.add(new THREE.Mesh(finGeo, mats.carbon));
  disposables.push(cofangoLouverGeo, cofangoLipGeo, hoodBridgeGeo, finGeo);

  // Swept curved upper front brow lip (leaves the ENTIRE lower radiator mouth open & unobstructed!)
  addFrontBumperBridge(chassis, mats, disposables, {
    halfWidth: 1.04,
    centerZ: 2.37,
    cornerZ: 1.98,
    yBottom: 0.345,
    yTop: 0.455,
    thickness: 0.28,
    sweepDrop: 0.14,
  });

  // Razor wide carbon front splitter base with crisp white/silver lower chin-lip highlight
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-1.12, 1.90);
  splitterShape.lineTo(-0.88, 2.36);
  splitterShape.lineTo(-0.52, 2.48);
  splitterShape.lineTo(0.52, 2.48);
  splitterShape.lineTo(0.88, 2.36);
  splitterShape.lineTo(1.12, 1.90);
  splitterShape.lineTo(1.04, 1.76);
  splitterShape.lineTo(-1.04, 1.76);
  splitterShape.closePath();
  const splitterGeo = new THREE.ExtrudeGeometry(splitterShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  splitterGeo.rotateX(Math.PI / 2);
  splitterGeo.computeVertexNormals();
  const splitter = new THREE.Mesh(splitterGeo, mats.carbon);
  splitter.position.set(0, 0.162, 0);
  splitter.castShadow = true;
  chassis.add(splitter);

  // Crisp bright silver/white front lower chin lip trim hugging the outer edge of the splitter
  const chinLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, 0.148, 2.12),
    new THREE.Vector3(-0.78, 0.148, 2.38),
    new THREE.Vector3(-0.46, 0.148, 2.482),
    new THREE.Vector3(0.46, 0.148, 2.482),
    new THREE.Vector3(0.78, 0.148, 2.38),
    new THREE.Vector3(1.02, 0.148, 2.12),
  ]);
  const chinLipGeo = new THREE.TubeGeometry(chinLipCurve, 28, 0.011, 6, false);
  chassis.add(new THREE.Mesh(chinLipGeo, mats.titanium));

  // Deep recessed central intercooler radiator mouth (textured aluminum core + honeycomb grille + dark surround!)
  addRecessedIntakeCavity(chassis, mats, disposables, {
    x: 0,
    y: 0.258,
    z: 2.34,
    width: 1.48,
    height: 0.195,
    depth: 0.14,
  });

  // Layered horizontal matte radiator cooling slats inside the central mouth
  const slatGeo = new THREE.BoxGeometry(0.96, 0.012, 0.036);
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(slatGeo, mats.carbon);
    slat.position.set(0, 0.206 + s * 0.052, 2.392);
    chassis.add(slat);
  }

  // Twin vertical inner radiator divider struts framing the center intercooler core
  const strutGeo = new THREE.BoxGeometry(0.034, 0.19, 0.10);
  for (const sx of [-0.44, 0.44]) {
    const strut = new THREE.Mesh(strutGeo, mats.carbon);
    strut.position.set(sx, 0.252, 2.355);
    strut.rotation.z = Math.sign(sx) * -0.22;
    chassis.add(strut);
  }

  // Signature CURVED-PLANFORM bright-orange STO trapezoidal arch frame wrapping smoothly around the nose corners!
  const stoArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.10, 0.176, 1.98),
    new THREE.Vector3(-0.96, 0.178, 2.26),
    new THREE.Vector3(-0.74, 0.184, 2.39),
    new THREE.Vector3(-0.46, 0.352, 2.415),
    new THREE.Vector3(0.0, 0.362, 2.425),
    new THREE.Vector3(0.46, 0.352, 2.415),
    new THREE.Vector3(0.74, 0.184, 2.39),
    new THREE.Vector3(0.96, 0.178, 2.26),
    new THREE.Vector3(1.10, 0.176, 1.98),
  ]);
  const stoArchGeo = new THREE.TubeGeometry(stoArchCurve, 36, 0.029, 8, false);
  // Flatten tube slightly vertically so it reads as a crisp sculpted blade arch rather than a round pipe
  {
    const pos = stoArchGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = Math.abs(pos.getX(i));
      const z = pos.getZ(i);
      const approxCenterY =
        x > 0.74 ? 0.18 : x > 0.46 ? 0.18 + ((0.74 - x) / 0.28) * 0.172 : 0.356;
      pos.setY(i, approxCenterY + (y - approxCenterY) * 0.88);
      if (z > 2.30) pos.setZ(i, z + 0.004);
    }
    stoArchGeo.computeVertexNormals();
  }
  const stoArch = new THREE.Mesh(stoArchGeo, mats.stripe);
  stoArch.castShadow = true;
  chassis.add(stoArch);

  const epFinShape = new THREE.Shape();
  epFinShape.moveTo(1.88, 0.14);
  epFinShape.lineTo(2.12, 0.14);
  epFinShape.lineTo(2.02, 0.29);
  epFinShape.lineTo(1.86, 0.25);
  epFinShape.closePath();

  const cornerIntakeBackGeo = new THREE.BoxGeometry(0.42, 0.165, 0.06);
  for (const side of [-1, 1]) {
    // Low-profile carbon splitter endplate
    const epGeo = extrudeSideProfile(epFinShape, 0.024, side * 1.10, 0.005, 0.005, 1);
    chassis.add(new THREE.Mesh(epGeo, mats.carbon));
    disposables.push(epGeo);

    // Deep angled dark corner brake-cooling intake pocket tucked tightly under each fender brow
    addRecessedIntakeCavity(chassis, mats, disposables, {
      x: side * 0.78,
      y: 0.255,
      z: 2.24,
      width: 0.38,
      height: 0.155,
      depth: 0.10,
      rotY: side * 0.46,
    });

    // Subtle dark backing shroud bridging intake to wheel well (eliminates any hollow see-through gap)
    const back = new THREE.Mesh(cornerIntakeBackGeo, mats.intakeDark);
    back.position.set(side * 0.86, 0.27, 2.08);
    back.rotation.y = side * 0.38;
    chassis.add(back);

    // Flush razor-sharp swept hexagonal Y-LED headlight pod tucked cleanly into the sloping fender
    addSweptHeadlightPod(chassis, mats, disposables, {
      side,
      x: side * 0.66,
      y: 0.455,
      z: 2.13,
      rotX: -0.44,
      rotY: side * 0.46,
      rotZ: side * 0.22,
      width: 0.46,
      height: 0.092,
      style: 'yblade',
    });
  }

  // Gold-rimmed obsidian shield crest badge centered cleanly on the blue nose right above the orange arch
  addFrontBadge(chassis, mats, disposables, 0, 0.415, 2.315, 0.56);
  disposables.push(splitterGeo, chinLipGeo, slatGeo, strutGeo, stoArchGeo, cornerIntakeBackGeo);

  // Soaring High Swan-Neck Carbon GT Wing (top ~1.38m)
  const airfoil = new THREE.Shape();
  airfoil.moveTo(-0.24, 0.06);
  airfoil.quadraticCurveTo(0, 0.01, 0.24, -0.02);
  airfoil.quadraticCurveTo(0, -0.05, -0.24, 0.06);
  const wingGeo = new THREE.ExtrudeGeometry(airfoil, {
    depth: 2.38,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  wingGeo.translate(0, 0, -1.19);
  wingGeo.rotateY(-Math.PI / 2);
  const wing = new THREE.Mesh(wingGeo, mats.carbon);
  wing.position.set(0, 1.24, -2.14);
  wing.castShadow = true;
  chassis.add(wing);

  const gurneyGeo = new THREE.BoxGeometry(2.38, 0.036, 0.03);
  const gurney = new THREE.Mesh(gurneyGeo, mats.stripe);
  gurney.position.set(0, 1.30, -2.37);
  chassis.add(gurney);

  const endShape = new THREE.Shape();
  endShape.moveTo(-2.42, 1.04);
  endShape.lineTo(-1.82, 1.12);
  endShape.lineTo(-1.88, 1.40);
  endShape.lineTo(-2.40, 1.36);
  endShape.closePath();
  for (const side of [-1, 1]) {
    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.44, 0.78, -1.86),
      new THREE.Vector3(side * 0.44, 1.18, -1.94),
      new THREE.Vector3(side * 0.44, 1.35, -2.06),
      new THREE.Vector3(side * 0.44, 1.25, -2.14),
    ]);
    const pGeo = new THREE.TubeGeometry(pylonCurve, 14, 0.025, 8, false);
    chassis.add(new THREE.Mesh(pGeo, mats.titanium));
    const eGeo = extrudeSideProfile(endShape, 0.032, side * 1.19, 0.006, 0.006, 1);
    chassis.add(new THREE.Mesh(eGeo, mats.stripe));
    disposables.push(pGeo, eGeo);
  }
  disposables.push(wingGeo, gurneyGeo);

  // Rear fascia: continuous razor-thin LED blade + outer fangs + 5-strake diffuser + quad center pipes
  const rearVentGeo = new THREE.BoxGeometry(2.08, 0.25, 0.14);
  const rearVent = new THREE.Mesh(rearVentGeo, mats.grille);
  rearVent.position.set(0, 0.54, -2.26);
  chassis.add(rearVent);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 0.65, -2.25),
    new THREE.Vector3(-0.62, 0.69, -2.33),
    new THREE.Vector3(0, 0.70, -2.34),
    new THREE.Vector3(0.62, 0.69, -2.33),
    new THREE.Vector3(1.12, 0.65, -2.25),
  ]);
  const tailTubeGeo = new THREE.TubeGeometry(tailCurve, 28, 0.026, 8, false);
  chassis.add(new THREE.Mesh(tailTubeGeo, mats.brake));

  const fangGeo = new THREE.BoxGeometry(0.035, 0.17, 0.06);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const fang = new THREE.Mesh(fangGeo, mats.brake);
      fang.position.set(side * (0.94 + k * 0.10), 0.58, -2.30);
      fang.rotation.z = side * 0.38;
      chassis.add(fang);
    }
  }

  const diffBaseGeo = new THREE.BoxGeometry(2.02, 0.18, 0.36);
  const diffBase = new THREE.Mesh(diffBaseGeo, mats.carbon);
  diffBase.position.set(0, 0.22, -2.18);
  chassis.add(diffBase);

  const strakeGeo = new THREE.BoxGeometry(0.038, 0.23, 0.44);
  for (const sx of [-0.78, -0.40, 0.40, 0.78]) {
    const st = new THREE.Mesh(strakeGeo, mats.carbon);
    st.position.set(sx, 0.22, -2.22);
    chassis.add(st);
  }

  const f1Geo = new THREE.ConeGeometry(0.072, 0.13, 3);
  f1Geo.rotateX(Math.PI);
  f1Geo.rotateY(Math.PI / 2);
  const f1 = new THREE.Mesh(f1Geo, mats.brake);
  f1.position.set(0, 0.24, -2.36);
  chassis.add(f1);

  const tipGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.052, 0),
      new THREE.Vector2(0.068, 0),
      new THREE.Vector2(0.074, 0.22),
      new THREE.Vector2(0.062, 0.22),
      new THREE.Vector2(0.052, 0.04),
    ],
    20
  );
  tipGeo.rotateX(-Math.PI / 2);
  const voidGeo = new THREE.CircleGeometry(0.054, 14);
  voidGeo.rotateY(Math.PI);

  const flames: THREE.Mesh[] = [];
  for (const ex of [-0.27, -0.095, 0.095, 0.27]) {
    const tip = new THREE.Mesh(tipGeo, mats.heatBlue);
    tip.position.set(ex, 0.48, -2.18);
    chassis.add(tip);
    const inner = new THREE.Mesh(voidGeo, mats.exhaustVoid);
    inner.position.set(ex, 0.48, -2.35);
    chassis.add(inner);
    const flame = buildBoostFlameMesh(mats, disposables, 1.0);
    flame.position.set(ex, 0.48, -2.41);
    chassis.add(flame);
    flames.push(flame);
  }

  disposables.push(rearVentGeo, tailTubeGeo, fangGeo, diffBaseGeo, strakeGeo, f1Geo, tipGeo, voidGeo);
  return flames;
}

// =============================================================================
// 2. STRADALE SPIDER — Short, Stubby, Ultra-Wide Open-Top Speedster
//    NO roof · NO wing · Exposed Warm Saddle-Tan Leather Cockpit · Twin Speedster Humps
//    4 Spaced Round Ring LED Taillights · Dual Oversized Titanium Cannon Exhausts
// =============================================================================
function buildStradaleSpider(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh[] {
  // Compact 4.18m rounded Italian roadster tub with deeply recessed open cockpit
  const hullStations = [
    makeHullStation(-1.98, 0.72, 0.80, 0.78, 0.34, 0.56, 0.74, 0.75),
    makeHullStation(-1.66, 0.77, 0.83, 0.80, 0.24, 0.58, 0.82, 0.80),
    makeHullStation(-1.22, 0.78, 0.84, 0.82, 0.20, 0.58, 0.86, 0.81),
    makeHullStation(-0.68, 0.78, 0.83, 0.81, 0.19, 0.54, 0.82, 0.62), // Open cockpit edge
    makeHullStation(-0.18, 0.80, 0.84, 0.76, 0.19, 0.49, 0.73, 0.50), // Deeply recessed open tub!
    makeHullStation(0.32, 0.80, 0.84, 0.76, 0.19, 0.48, 0.72, 0.58),
    makeHullStation(0.76, 0.77, 0.80, 0.77, 0.19, 0.48, 0.73, 0.70),
    makeHullStation(1.22, 0.78, 0.81, 0.78, 0.18, 0.45, 0.65, 0.60),
    makeHullStation(1.66, 0.79, 0.82, 0.76, 0.18, 0.40, 0.56, 0.51),
    makeHullStation(1.96, 0.68, 0.70, 0.62, 0.27, 0.35, 0.45, 0.42),
    makeHullStation(2.14, 0.44, 0.46, 0.38, 0.30, 0.33, 0.37, 0.36),
  ];
  const monoGeo = buildLoftedShell(hullStations);
  const mono = new THREE.Mesh(monoGeo, mats.body);
  mono.castShadow = true;
  mono.receiveShadow = true;
  chassis.add(mono);
  disposables.push(monoGeo);

  // Shorter wheelbase & EXTRA-WIDE voluptuous curved rear haunches
  addWidebodyFenders(chassis, mats, disposables, {
    frontZ: 1.30,
    rearZ: -1.24,
    frontCrestY: 0.94,
    rearCrestY: 1.00,
    frontWidthX: 0.90,
    rearWidthX: 1.00,
    frontDepth: 0.34,
    rearDepth: 0.44,
    frontFrontOverhang: 0.72,
    rearBackOverhang: 0.74,
    addHoodGills: false,
    squareStealth: false,
  });

  // Clean sculpted roadster sills + teardrop chrome-accented side scoops (NO aggressive GT blades)
  const sillGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.72, 12);
  sillGeo.rotateX(Math.PI / 2);
  const scoopGeo = new THREE.SphereGeometry(0.22, 14, 10);
  scoopGeo.scale(0.55, 0.85, 1.65);
  const handleGeo = new THREE.BoxGeometry(0.04, 0.03, 0.18);
  for (const side of [-1, 1]) {
    const sill = new THREE.Mesh(sillGeo, mats.body);
    sill.position.set(side * 0.90, 0.21, 0.04);
    chassis.add(sill);

    const scoop = new THREE.Mesh(scoopGeo, mats.intakeDark);
    scoop.position.set(side * 0.85, 0.54, -0.58);
    chassis.add(scoop);

    const handle = new THREE.Mesh(handleGeo, mats.titanium);
    handle.position.set(side * 0.86, 0.70, -0.02);
    chassis.add(handle);
  }
  disposables.push(sillGeo, scoopGeo, handleGeo);

  // Fully open-top warm saddle-tan leather cockpit!
  addDetailedCockpit(chassis, mats, disposables, false, -0.04);
  addAeroMirrors(chassis, mats, disposables, 0.54, 1.03);

  // Low curved wraparound speedster windscreen ONLY (no roof, ~0.92m max height!)
  const windshieldGeo = buildLoftedShell([
    makeHullStation(0.32, 0.64, 0.60, 0.52, 0.74, 0.84, 0.89, 0.91),
    makeHullStation(0.62, 0.64, 0.58, 0.49, 0.72, 0.81, 0.85, 0.87),
    makeHullStation(0.92, 0.56, 0.48, 0.36, 0.67, 0.71, 0.72, 0.71),
  ]);
  const windscreen = new THREE.Mesh(windshieldGeo, mats.glass);
  chassis.add(windscreen);
  disposables.push(windshieldGeo);

  // Brushed titanium windscreen perimeter bow
  const headerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.60, 0.78, 0.34),
    new THREE.Vector3(-0.46, 0.91, 0.32),
    new THREE.Vector3(0, 0.93, 0.30),
    new THREE.Vector3(0.46, 0.91, 0.32),
    new THREE.Vector3(0.60, 0.78, 0.34),
  ]);
  const headerGeo = new THREE.TubeGeometry(headerCurve, 18, 0.022, 8, false);
  chassis.add(new THREE.Mesh(headerGeo, mats.titanium));
  disposables.push(headerGeo);

  // Signature TALL body-colored Twin Bubble Speedster Humps + Chrome Roll Hoops!
  const humpShape = new THREE.Shape();
  humpShape.moveTo(-1.84, 0.76);
  humpShape.quadraticCurveTo(-1.02, 0.94, -0.48, 1.07);
  humpShape.quadraticCurveTo(-0.28, 1.06, -0.36, 0.76);
  humpShape.closePath();

  const rollHoopGeo = new THREE.TorusGeometry(0.16, 0.026, 10, 18, Math.PI);
  for (const sx of [-0.34, 0.34]) {
    const hGeo = extrudeSideProfile(humpShape, 0.30, sx, 0.045, 0.04, 3);
    const hump = new THREE.Mesh(hGeo, mats.body);
    hump.castShadow = true;
    chassis.add(hump);
    disposables.push(hGeo);

    const hoop = new THREE.Mesh(rollHoopGeo, mats.titanium);
    hoop.position.set(sx, 0.94, -0.40);
    chassis.add(hoop);
  }
  disposables.push(rollHoopGeo);

  // Recessed louvered deck between the twin humps with brushed aluminum ribs
  const deckGeo = new THREE.BoxGeometry(0.42, 0.05, 0.96);
  const deck = new THREE.Mesh(deckGeo, mats.grille);
  deck.position.set(0, 0.80, -1.16);
  chassis.add(deck);
  const ribGeo = new THREE.BoxGeometry(0.40, 0.025, 0.032);
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(ribGeo, mats.titanium);
    rib.position.set(0, 0.835, -0.82 - i * 0.14);
    chassis.add(rib);
  }
  disposables.push(deckGeo, ribGeo);

  // Recessed central carbon hood air-extractor vent (Photo 3 Jesko Spider signature!)
  const hoodVentStrip = buildCurvedHoodStrip(
    [
      { z: 1.06, halfW: 0.20, y: 0.642 },
      { z: 1.24, halfW: 0.22, y: 0.598 },
      { z: 1.46, halfW: 0.20, y: 0.548 },
      { z: 1.62, halfW: 0.15, y: 0.514 },
    ],
    mats.intakeDark,
    disposables,
    0.015
  );
  chassis.add(hoodVentStrip);

  const hoodSlatsGeo = new THREE.BoxGeometry(0.36, 0.012, 0.028);
  for (let i = 0; i < 3; i++) {
    const hs = new THREE.Mesh(hoodSlatsGeo, mats.carbon);
    hs.position.set(0, 0.606 - i * 0.032, 1.20 + i * 0.13);
    hs.rotation.x = 0.26;
    chassis.add(hs);
  }

  // Swept curved upper front orange brow fascia (leaves deep lower carbon intake open!)
  addFrontBumperBridge(chassis, mats, disposables, {
    halfWidth: 1.04,
    centerZ: 2.13,
    cornerZ: 1.78,
    yBottom: 0.34,
    yTop: 0.465,
    thickness: 0.26,
    sweepDrop: 0.13,
  });

  // Low sweeping curved carbon front splitter (Bezier apex at z = 2.24)
  const chinShape = new THREE.Shape();
  chinShape.moveTo(-1.08, 1.72);
  chinShape.quadraticCurveTo(0, 2.74, 1.08, 1.72);
  chinShape.lineTo(1.00, 1.58);
  chinShape.quadraticCurveTo(0, 2.38, -1.00, 1.58);
  chinShape.closePath();
  const chinGeo = new THREE.ExtrudeGeometry(chinShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 22,
  });
  chinGeo.rotateX(Math.PI / 2);
  chinGeo.computeVertexNormals();
  const chin = new THREE.Mesh(chinGeo, mats.carbon);
  chin.position.set(0, 0.168, 0);
  chin.castShadow = true;
  chassis.add(chin);

  // Sinister wide recessed triple-chamber dark front radiator mouth (NO cartoon oval chrome ring!)
  addRecessedIntakeCavity(chassis, mats, disposables, {
    x: 0,
    y: 0.255,
    z: 2.09,
    width: 1.36,
    height: 0.175,
    depth: 0.14,
  });

  // Twin vertical carbon aero divider blades framing the central radiator core
  const centerBladeGeo = new THREE.BoxGeometry(0.036, 0.175, 0.12);
  for (const bx of [-0.38, 0.38]) {
    const cb = new THREE.Mesh(centerBladeGeo, mats.carbon);
    cb.position.set(bx, 0.252, 2.13);
    cb.rotation.z = Math.sign(bx) * -0.26;
    chassis.add(cb);
  }

  // Sculpted orange outer intake fangs, carbon splitter endplates & sleek flush almond LED headlights
  const epShape = new THREE.Shape();
  epShape.moveTo(1.70, 0.14);
  epShape.lineTo(1.94, 0.14);
  epShape.lineTo(1.86, 0.34);
  epShape.lineTo(1.68, 0.28);
  epShape.closePath();
  const fangBladeGeo = new THREE.BoxGeometry(0.048, 0.20, 0.14);
  const canardGeo = new THREE.BoxGeometry(0.16, 0.018, 0.26);

  for (const side of [-1, 1]) {
    const epGeo = extrudeSideProfile(epShape, 0.024, side * 1.07, 0.004, 0.004, 1);
    chassis.add(new THREE.Mesh(epGeo, mats.carbon));
    disposables.push(epGeo);

    // Recessed angled outer side brake-cooling duct
    addRecessedIntakeCavity(chassis, mats, disposables, {
      x: side * 0.78,
      y: 0.255,
      z: 1.98,
      width: 0.36,
      height: 0.15,
      depth: 0.10,
      rotY: side * 0.48,
    });

    // Sculpted diagonal body-color intake divider vane sweeping to splitter
    const fang = new THREE.Mesh(fangBladeGeo, mats.body);
    fang.position.set(side * 0.62, 0.255, 2.09);
    fang.rotation.z = side * 0.42;
    fang.rotation.y = side * 0.22;
    chassis.add(fang);

    // Tight swept carbon corner dive-flick
    const can = new THREE.Mesh(canardGeo, mats.carbon);
    can.position.set(side * 1.01, 0.31, 1.84);
    can.rotation.z = side * 0.26;
    can.rotation.y = side * 0.42;
    chassis.add(can);

    // Sleek flush swept Koenigsegg/Jesko diagonal blade LED headlights (no bug-eye spheres!)
    addSweptHeadlightPod(chassis, mats, disposables, {
      side,
      x: side * 0.68,
      y: 0.478,
      z: 1.90,
      rotX: -0.44,
      rotY: side * 0.48,
      rotZ: side * 0.28,
      width: 0.44,
      height: 0.088,
      style: 'blade',
    });
  }

  addFrontBadge(chassis, mats, disposables, 0, 0.432, 2.075, 0.56);
  disposables.push(hoodSlatsGeo, chinGeo, centerBladeGeo, fangBladeGeo, canardGeo);

  // High Sweeping Carbon Boomerang Rear Wing (Photo 3 Jesko Spider signature aero!)
  const jeskoWingGeo = new THREE.BoxGeometry(2.18, 0.044, 0.30);
  const jeskoWing = new THREE.Mesh(jeskoWingGeo, mats.carbon);
  jeskoWing.position.set(0, 1.18, -1.98);
  jeskoWing.rotation.x = -0.10;
  jeskoWing.castShadow = true;
  chassis.add(jeskoWing);

  const jeskoStrutGeo = new THREE.BoxGeometry(0.038, 0.36, 0.22);
  const jeskoEndGeo = new THREE.BoxGeometry(0.03, 0.24, 0.38);
  for (const side of [-1, 1]) {
    const jStrut = new THREE.Mesh(jeskoStrutGeo, mats.carbon);
    jStrut.position.set(side * 0.44, 1.01, -1.86);
    jStrut.rotation.x = 0.24;
    chassis.add(jStrut);

    const jEnd = new THREE.Mesh(jeskoEndGeo, mats.carbon);
    jEnd.position.set(side * 1.09, 1.14, -2.0);
    chassis.add(jEnd);

    // Front fender shark-louver aero vents (Photo 3!)
    for (let g = 0; g < 3; g++) {
      const fGillGeo = new THREE.BoxGeometry(0.18, 0.016, 0.036);
      const fGill = new THREE.Mesh(fGillGeo, mats.intakeDark);
      fGill.position.set(side * 0.78, 0.67 + g * 0.018, 1.48 - g * 0.09);
      fGill.rotation.x = 0.22;
      chassis.add(fGill);
      disposables.push(fGillGeo);
    }
  }
  disposables.push(jeskoWingGeo, jeskoStrutGeo, jeskoEndGeo);

  // Signature 4 LARGE SPACED ROUND RING LED TAILLIGHTS
  const rearMeshGeo = new THREE.BoxGeometry(2.06, 0.28, 0.12);
  const rearMesh = new THREE.Mesh(rearMeshGeo, mats.grille);
  rearMesh.position.set(0, 0.54, -1.97);
  chassis.add(rearMesh);

  const ringGeo = new THREE.TorusGeometry(0.115, 0.025, 10, 22);
  for (const rx of [-0.90, -0.58, 0.58, 0.90]) {
    const ring = new THREE.Mesh(ringGeo, mats.brake);
    ring.position.set(rx, 0.60, -2.04);
    chassis.add(ring);
  }

  // Diffuser + DUAL OVERSIZED TITANIUM CANNON EXHAUSTS
  const diffGeo = new THREE.BoxGeometry(1.98, 0.18, 0.30);
  const diff = new THREE.Mesh(diffGeo, mats.carbon);
  diff.position.set(0, 0.22, -1.90);
  chassis.add(diff);

  const strakeGeo = new THREE.BoxGeometry(0.04, 0.20, 0.36);
  for (const sx of [-0.70, -0.35, 0, 0.35, 0.70]) {
    const s = new THREE.Mesh(strakeGeo, mats.carbon);
    s.position.set(sx, 0.22, -1.95);
    chassis.add(s);
  }

  const cannonGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.082, 0),
      new THREE.Vector2(0.106, 0),
      new THREE.Vector2(0.115, 0.22),
      new THREE.Vector2(0.095, 0.22),
      new THREE.Vector2(0.082, 0.04),
    ],
    22
  );
  cannonGeo.rotateX(-Math.PI / 2);
  const voidGeo = new THREE.CircleGeometry(0.084, 16);
  voidGeo.rotateY(Math.PI);

  const flames: THREE.Mesh[] = [];
  for (const ex of [-0.24, 0.24]) {
    const tip = new THREE.Mesh(cannonGeo, mats.titanium);
    tip.position.set(ex, 0.56, -1.92);
    chassis.add(tip);
    const hole = new THREE.Mesh(voidGeo, mats.exhaustVoid);
    hole.position.set(ex, 0.56, -2.09);
    chassis.add(hole);
    const flame = buildBoostFlameMesh(mats, disposables, 1.3);
    flame.position.set(ex, 0.56, -2.16);
    chassis.add(flame);
    flames.push(flame);
  }

  disposables.push(rearMeshGeo, ringGeo, diffGeo, strakeGeo, cannonGeo, voidGeo);
  return flames;
}

// =============================================================================
// 3. PHANTOM LM — Ultra-Long 5.15m Le Mans Hypercar Prototype
//    Towering separated pontoons · Sunken aero nose · Narrow jet-bubble canopy + Roof pod
//    Colossal 1.48m Dorsal Fin · 2.58m Bi-Plane Wing · Yellow Laser Headlights · Halo Tail
// =============================================================================
function buildPhantomLM(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh[] {
  // Satin-matte stealth graphite finish matching Photo 4 (Terzo Millennio concept!)
  mats.body.roughness = 0.56;
  mats.body.metalness = 0.68;
  mats.body.clearcoat = 0.24;
  mats.body.clearcoatRoughness = 0.35;

  // Ultra-long 5.15m stealth futuristic wedge monocoque with deep sunken nose valley
  const hullStations = [
    makeHullStation(-2.60, 0.72, 0.76, 0.70, 0.36, 0.54, 0.68, 0.66),
    makeHullStation(-2.22, 0.75, 0.80, 0.76, 0.26, 0.56, 0.76, 0.72),
    makeHullStation(-1.60, 0.74, 0.79, 0.80, 0.20, 0.56, 0.84, 0.76),
    makeHullStation(-0.92, 0.74, 0.78, 0.79, 0.19, 0.55, 0.82, 0.77),
    makeHullStation(-0.22, 0.76, 0.79, 0.76, 0.19, 0.52, 0.76, 0.74),
    makeHullStation(0.48, 0.76, 0.79, 0.75, 0.19, 0.49, 0.72, 0.70),
    makeHullStation(1.12, 0.68, 0.72, 0.68, 0.19, 0.42, 0.59, 0.51), // Sunken nose channel!
    makeHullStation(1.74, 0.64, 0.68, 0.62, 0.24, 0.38, 0.49, 0.42),
    makeHullStation(2.22, 0.56, 0.58, 0.52, 0.28, 0.34, 0.40, 0.37),
    makeHullStation(2.54, 0.38, 0.40, 0.32, 0.31, 0.33, 0.35, 0.34),
  ];
  const monoGeo = buildLoftedShell(hullStations);
  const mono = new THREE.Mesh(monoGeo, mats.body);
  mono.castShadow = true;
  mono.receiveShadow = true;
  chassis.add(mono);
  disposables.push(monoGeo);

  // Towering wide endurance pontoon fenders framing the sunken nose
  addWidebodyFenders(chassis, mats, disposables, {
    frontZ: 1.56,
    rearZ: -1.52,
    frontCrestY: 1.06,
    rearCrestY: 1.12,
    frontWidthX: 0.92,
    rearWidthX: 0.98,
    frontDepth: 0.36,
    rearDepth: 0.42,
    frontFrontOverhang: 0.86,
    rearBackOverhang: 0.96,
    addHoodGills: true,
    squareStealth: false,
  });

  // Full-length endurance floor aero bargeboards & tall side radiator pods
  const bargeGeo = new THREE.BoxGeometry(0.24, 0.055, 2.38);
  const fenceGeo = new THREE.BoxGeometry(0.032, 0.22, 1.92);
  const podGeo = new THREE.BoxGeometry(0.28, 0.48, 1.05);
  for (const side of [-1, 1]) {
    const barge = new THREE.Mesh(bargeGeo, mats.carbon);
    barge.position.set(side * 1.02, 0.175, 0.02);
    barge.castShadow = true;
    chassis.add(barge);

    const fence = new THREE.Mesh(fenceGeo, mats.stripe);
    fence.position.set(side * 1.12, 0.26, -0.02);
    chassis.add(fence);

    const pod = new THREE.Mesh(podGeo, mats.intakeDark);
    pod.position.set(side * 0.86, 0.56, -0.45);
    chassis.add(pod);
  }
  disposables.push(bargeGeo, fenceGeo, podGeo);

  addDetailedCockpit(chassis, mats, disposables, true, 0.05);
  addAeroMirrors(chassis, mats, disposables, 0.56, 1.08);

  // Narrow centralized jet-fighter bubble canopy (wide beltline encloses seats, tight upper dome!)
  const canopyGeo = buildLoftedShell([
    makeHullStation(-1.26, 0.54, 0.42, 0.24, 0.76, 0.86, 0.93, 0.95),
    makeHullStation(-0.68, 0.62, 0.52, 0.32, 0.76, 0.98, 1.11, 1.17),
    makeHullStation(-0.10, 0.64, 0.55, 0.34, 0.74, 1.02, 1.17, 1.21),
    makeHullStation(0.46, 0.64, 0.54, 0.34, 0.72, 0.98, 1.13, 1.17),
    makeHullStation(0.92, 0.60, 0.49, 0.30, 0.70, 0.86, 0.93, 0.95),
    makeHullStation(1.26, 0.50, 0.39, 0.22, 0.64, 0.68, 0.70, 0.68),
  ]);
  const canopy = new THREE.Mesh(canopyGeo, mats.glass);
  canopy.renderOrder = 1;
  chassis.add(canopy);
  disposables.push(canopyGeo);

  // Endurance roof intake scoop + TV camera pod
  const camPodGeo = new THREE.BoxGeometry(0.14, 0.14, 0.34);
  const camPod = new THREE.Mesh(camPodGeo, mats.carbon);
  camPod.position.set(0, 1.26, 0.12);
  camPod.castShadow = true;
  chassis.add(camPod);
  const camBarGeo = new THREE.BoxGeometry(0.32, 0.045, 0.06);
  const camBar = new THREE.Mesh(camBarGeo, mats.stripe);
  camBar.position.set(0, 1.32, 0.12);
  chassis.add(camBar);
  disposables.push(camPodGeo, camBarGeo);

  // COLOSSAL Tall Central Dorsal Stabilizer Fin (up to y = 1.48m!) connecting canopy straight to wing
  const finShape = new THREE.Shape();
  finShape.moveTo(-2.54, 0.74);
  finShape.lineTo(-2.54, 1.44);
  finShape.lineTo(-0.34, 1.46);
  finShape.quadraticCurveTo(-0.18, 1.38, -0.26, 1.18);
  finShape.lineTo(-1.26, 0.86);
  finShape.closePath();
  const finGeo = extrudeSideProfile(finShape, 0.048, 0, 0.008, 0.008, 1);
  const fin = new THREE.Mesh(finGeo, mats.carbon);
  fin.castShadow = true;
  chassis.add(fin);
  const finStripeGeo = new THREE.BoxGeometry(0.056, 0.075, 2.12);
  const finStripe = new THREE.Mesh(finStripeGeo, mats.stripe);
  finStripe.position.set(0, 1.40, -1.46);
  chassis.add(finStripe);
  disposables.push(finGeo, finStripeGeo);

  // Suspended stealth matte-graphite central V-nose blade above hollow aero cavity (Photo 4!)
  addFrontBumperBridge(chassis, mats, disposables, {
    halfWidth: 1.06,
    centerZ: 2.52,
    cornerZ: 2.12,
    yBottom: 0.35,
    yTop: 0.445,
    thickness: 0.30,
    sweepDrop: 0.14,
  });

  // Wide sharp carbon chin splitter with twin subtle brushed-silver front edge highlights
  const splShape = new THREE.Shape();
  splShape.moveTo(-1.16, 2.02);
  splShape.quadraticCurveTo(0, 3.16, 1.16, 2.02);
  splShape.lineTo(1.08, 1.86);
  splShape.quadraticCurveTo(0, 2.78, -1.08, 1.86);
  splShape.closePath();
  const splitterGeo = new THREE.ExtrudeGeometry(splShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 22,
  });
  splitterGeo.rotateX(Math.PI / 2);
  splitterGeo.computeVertexNormals();
  const splitter = new THREE.Mesh(splitterGeo, mats.carbon);
  splitter.position.set(0, 0.162, 0);
  splitter.castShadow = true;
  chassis.add(splitter);

  // Crisp metallic edge accents tracing the sharp stealth front splitter
  const edgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.08, 0.15, 2.18),
    new THREE.Vector3(-0.62, 0.15, 2.50),
    new THREE.Vector3(0, 0.15, 2.585),
    new THREE.Vector3(0.62, 0.15, 2.50),
    new THREE.Vector3(1.08, 0.15, 2.18),
  ]);
  const edgeGeo = new THREE.TubeGeometry(edgeCurve, 28, 0.0085, 6, false);
  chassis.add(new THREE.Mesh(edgeGeo, mats.titanium));

  // Deep hollow dark carbon central aero tunnel with recessed radiator core
  addRecessedIntakeCavity(chassis, mats, disposables, {
    x: 0,
    y: 0.255,
    z: 2.38,
    width: 1.56,
    height: 0.185,
    depth: 0.20,
  });

  // Twin vertical stealth carbon aero struts dividing the hollow nose cavity
  const strutVGeo = new THREE.BoxGeometry(0.032, 0.20, 0.22);
  for (const sx of [-0.46, 0.46]) {
    const sv = new THREE.Mesh(strutVGeo, mats.carbon);
    sv.position.set(sx, 0.258, 2.40);
    chassis.add(sv);
  }

  // Twin iconic glowing RED CNC front tow hook rings tucked INSIDE the recessed splitter pockets!
  const towGeo = new THREE.TorusGeometry(0.048, 0.013, 8, 16);
  const redHookMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.65,
    roughness: 0.22,
    metalness: 0.55,
  });
  for (const side of [-1, 1]) {
    const tow = new THREE.Mesh(towGeo, redHookMat);
    tow.position.set(side * 0.62, 0.258, 2.41);
    tow.rotation.y = side * 0.18;
    chassis.add(tow);
  }
  disposables.push(redHookMat);

  // Flush razor-thin icy-white horizontal laser brow blades + Y-chevron DRLs along the sharp fender edges!
  const epShape = new THREE.Shape();
  epShape.moveTo(2.00, 0.14);
  epShape.lineTo(2.26, 0.14);
  epShape.lineTo(2.14, 0.42);
  epShape.lineTo(2.00, 0.36);
  epShape.closePath();

  const diveGeo = new THREE.BoxGeometry(0.16, 0.020, 0.28);
  const browBarGeo = new THREE.BoxGeometry(0.46, 0.022, 0.024);
  const chevGeo = new THREE.BoxGeometry(0.24, 0.020, 0.024);
  const laserProjGeo = new THREE.CylinderGeometry(0.020, 0.022, 0.04, 12);
  laserProjGeo.rotateX(Math.PI / 2);
  const hlBackdropGeo = new THREE.BoxGeometry(0.46, 0.12, 0.08);

  for (const side of [-1, 1]) {
    const epGeo = extrudeSideProfile(epShape, 0.030, side * 1.15, 0.005, 0.005, 1);
    chassis.add(new THREE.Mesh(epGeo, mats.body));
    disposables.push(epGeo);

    // Angled recessed outer brake-cooling intake pocket
    addRecessedIntakeCavity(chassis, mats, disposables, {
      x: side * 0.86,
      y: 0.255,
      z: 2.28,
      width: 0.38,
      height: 0.17,
      depth: 0.14,
      rotY: side * 0.48,
    });

    const dive = new THREE.Mesh(diveGeo, mats.carbon);
    dive.position.set(side * 1.07, 0.36, 2.16);
    dive.rotation.z = side * 0.22;
    dive.rotation.y = side * 0.36;
    chassis.add(dive);

    // Horizontal razor-white laser blade integrated flush along the sharp nose brow
    const brow = new THREE.Mesh(browBarGeo, mats.drl);
    brow.position.set(side * 0.66, 0.415, 2.385);
    brow.rotation.y = side * 0.42;
    chassis.add(brow);

    // Signature Y-chevron glowing white DRL arms sweeping down the outer front intake cheek
    const cTop = new THREE.Mesh(chevGeo, mats.drl);
    cTop.position.set(side * 0.90, 0.382, 2.245);
    cTop.rotation.y = side * 0.56;
    cTop.rotation.z = side * 0.62;
    chassis.add(cTop);

    const cBot = new THREE.Mesh(chevGeo, mats.drl);
    cBot.position.set(side * 0.90, 0.252, 2.245);
    cBot.rotation.y = side * 0.56;
    cBot.rotation.z = side * -0.62;
    chassis.add(cBot);

    // Dark recessed optical pocket with triple crisp white laser projectors tucked under the brow
    const podBack = new THREE.Mesh(hlBackdropGeo, mats.headlightHousing);
    podBack.position.set(side * 0.72, 0.46, 2.18);
    podBack.rotation.y = side * 0.42;
    podBack.rotation.x = -0.34;
    chassis.add(podBack);

    for (const px of [-0.11, 0.0, 0.11]) {
      const proj = new THREE.Mesh(laserProjGeo, mats.drl);
      proj.position.set(side * (0.72 + px * 0.8), 0.475, 2.24 - Math.abs(px) * 0.22);
      proj.rotation.y = side * 0.42;
      chassis.add(proj);
    }
  }

  addFrontBadge(chassis, mats, disposables, 0, 0.435, 2.40, 0.58);
  disposables.push(splitterGeo, edgeGeo, strutVGeo, towGeo, diveGeo, browBarGeo, chevGeo, laserProjGeo, hlBackdropGeo);

  // ULTRA-WIDE BI-PLANE DUAL-ELEMENT ENDURANCE REAR WING (2.58m wide, top y = 1.42m!)
  const lowerPlaneGeo = new THREE.BoxGeometry(2.58, 0.055, 0.36);
  const upperPlaneGeo = new THREE.BoxGeometry(2.58, 0.055, 0.28);
  const lowerPlane = new THREE.Mesh(lowerPlaneGeo, mats.carbon);
  lowerPlane.position.set(0, 1.18, -2.42);
  lowerPlane.rotation.x = -0.10;
  lowerPlane.castShadow = true;
  chassis.add(lowerPlane);

  const upperPlane = new THREE.Mesh(upperPlaneGeo, mats.stripe);
  upperPlane.position.set(0, 1.42, -2.50);
  upperPlane.rotation.x = -0.18;
  upperPlane.castShadow = true;
  chassis.add(upperPlane);

  const endPlateGeo = new THREE.BoxGeometry(0.042, 0.78, 0.76);
  const strutGeo = new THREE.BoxGeometry(0.045, 0.72, 0.24);
  for (const side of [-1, 1]) {
    const ep = new THREE.Mesh(endPlateGeo, mats.body);
    ep.position.set(side * 1.29, 1.14, -2.44);
    ep.castShadow = true;
    chassis.add(ep);

    const strut = new THREE.Mesh(strutGeo, mats.titanium);
    strut.position.set(side * 0.50, 1.02, -2.34);
    chassis.add(strut);
  }
  disposables.push(lowerPlaneGeo, upperPlaneGeo, endPlateGeo, strutGeo);

  // Full-Width Wraparound Glowing CRIMSON HALO Rectangle Taillight
  const haloCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.12, 0.46, -2.58),
      new THREE.Vector3(1.12, 0.46, -2.58),
      new THREE.Vector3(1.12, 0.72, -2.58),
      new THREE.Vector3(-1.12, 0.72, -2.58),
    ],
    true
  );
  const haloGeo = new THREE.TubeGeometry(haloCurve, 32, 0.026, 8, true);
  chassis.add(new THREE.Mesh(haloGeo, mats.brake));

  const rearGrilleGeo = new THREE.BoxGeometry(2.14, 0.24, 0.12);
  const rearGrille = new THREE.Mesh(rearGrilleGeo, mats.grille);
  rearGrille.position.set(0, 0.59, -2.54);
  chassis.add(rearGrille);

  // Giant Extended Diffuser + Central HEXAGONAL Exhaust + Twin Wastegates
  const diffGeo = new THREE.BoxGeometry(2.16, 0.20, 0.44);
  const diff = new THREE.Mesh(diffGeo, mats.carbon);
  diff.position.set(0, 0.22, -2.45);
  chassis.add(diff);

  const strakeGeo = new THREE.BoxGeometry(0.04, 0.24, 0.52);
  for (const sx of [-0.88, -0.44, 0.44, 0.88]) {
    const s = new THREE.Mesh(strakeGeo, mats.carbon);
    s.position.set(sx, 0.22, -2.48);
    chassis.add(s);
  }

  const hexPipeGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.26, 6);
  hexPipeGeo.rotateX(Math.PI / 2);
  const hexPipe = new THREE.Mesh(hexPipeGeo, mats.heatBlue);
  hexPipe.position.set(0, 0.58, -2.52);
  chassis.add(hexPipe);

  const hexVoidGeo = new THREE.CircleGeometry(0.125, 6);
  hexVoidGeo.rotateY(Math.PI);
  const hexVoid = new THREE.Mesh(hexVoidGeo, mats.exhaustVoid);
  hexVoid.position.set(0, 0.58, -2.655);
  chassis.add(hexVoid);

  const wasteGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12);
  wasteGeo.rotateX(Math.PI / 2);
  const flames: THREE.Mesh[] = [];
  const mainFlame = buildBoostFlameMesh(mats, disposables, 1.65);
  mainFlame.position.set(0, 0.58, -2.67);
  chassis.add(mainFlame);
  flames.push(mainFlame);

  for (const wx of [-0.28, 0.28]) {
    const wp = new THREE.Mesh(wasteGeo, mats.titanium);
    wp.position.set(wx, 0.58, -2.52);
    chassis.add(wp);
    const wf = buildBoostFlameMesh(mats, disposables, 0.78);
    wf.position.set(wx, 0.58, -2.65);
    chassis.add(wf);
    flames.push(wf);
  }

  disposables.push(haloGeo, rearGrilleGeo, diffGeo, strakeGeo, hexPipeGeo, hexVoidGeo, wasteGeo);
  return flames;
}

// =============================================================================
// 4. SOLARIS COUPE — Curvaceous Mid-Engine Hypercar (Photo 1: Sage Green & Gold)
//    Flowing teardrop cabin · Gloss-black hood stripe & roof + gold pinstripes
//    Deep sculpted side intakes · Twin front dive canards · Slim carbon GT wing
// =============================================================================
function buildSolarisGT(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh[] {
  const hullStations = [
    makeHullStation(-2.28, 0.72, 0.78, 0.75, 0.36, 0.58, 0.74, 0.73),
    makeHullStation(-2.00, 0.75, 0.80, 0.77, 0.27, 0.58, 0.79, 0.76),
    makeHullStation(-1.62, 0.76, 0.80, 0.78, 0.21, 0.58, 0.84, 0.79),
    makeHullStation(-1.18, 0.75, 0.79, 0.79, 0.19, 0.57, 0.86, 0.80),
    makeHullStation(-0.68, 0.76, 0.78, 0.79, 0.19, 0.54, 0.82, 0.78),
    makeHullStation(-0.18, 0.78, 0.80, 0.77, 0.19, 0.50, 0.77, 0.74),
    makeHullStation(0.36, 0.78, 0.80, 0.76, 0.19, 0.49, 0.74, 0.72),
    makeHullStation(0.84, 0.75, 0.78, 0.75, 0.19, 0.48, 0.70, 0.65),
    makeHullStation(1.30, 0.78, 0.81, 0.77, 0.18, 0.44, 0.63, 0.57),
    makeHullStation(1.74, 0.80, 0.82, 0.75, 0.18, 0.39, 0.55, 0.49),
    makeHullStation(2.08, 0.70, 0.73, 0.65, 0.27, 0.35, 0.45, 0.42),
    makeHullStation(2.35, 0.44, 0.46, 0.38, 0.30, 0.34, 0.38, 0.37),
  ];
  const monoGeo = buildLoftedShell(hullStations);
  const mono = new THREE.Mesh(monoGeo, mats.body);
  mono.castShadow = true;
  mono.receiveShadow = true;
  chassis.add(mono);
  disposables.push(monoGeo);

  // Smooth curvy voluptuous hypercar haunches (matching Photo 1 Venom F5!)
  addWidebodyFenders(chassis, mats, disposables, {
    frontZ: 1.42,
    rearZ: -1.36,
    frontCrestY: 0.96,
    rearCrestY: 1.03,
    frontWidthX: 0.90,
    rearWidthX: 0.98,
    frontDepth: 0.34,
    rearDepth: 0.42,
    frontFrontOverhang: 0.82,
    rearBackOverhang: 0.86,
    addHoodGills: false,
    squareStealth: false,
  });

  // Sculpted dark carbon side skirts + huge teardrop carbon side intake blades
  const skirtGeo = new THREE.BoxGeometry(0.16, 0.055, 1.98);
  const intakeGeo = new THREE.SphereGeometry(0.26, 16, 12);
  intakeGeo.scale(0.45, 0.82, 1.85);
  const goldPinMat = new THREE.MeshStandardMaterial({
    color: 0xc9a354,
    metalness: 0.92,
    roughness: 0.24,
  });
  const goldPinGeo = new THREE.BoxGeometry(0.022, 0.018, 1.98);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, mats.carbon);
    skirt.position.set(side * 0.97, 0.18, 0.02);
    skirt.castShadow = true;
    chassis.add(skirt);

    const gPin = new THREE.Mesh(goldPinGeo, goldPinMat);
    gPin.position.set(side * 1.055, 0.195, 0.02);
    chassis.add(gPin);

    const intake = new THREE.Mesh(intakeGeo, mats.carbon);
    intake.position.set(side * 0.86, 0.56, -0.58);
    chassis.add(intake);
  }
  disposables.push(skirtGeo, intakeGeo, goldPinMat, goldPinGeo);

  addDetailedCockpit(chassis, mats, disposables, true, 0.0);
  addAeroMirrors(chassis, mats, disposables, 0.50, 1.05);

  // Smooth teardrop low-slung glass canopy + gloss black roof + roof air scoop (Photo 1!)
  const canopyGeo = buildLoftedShell([
    makeHullStation(-0.92, 0.58, 0.50, 0.40, 0.76, 0.82, 0.85, 0.84),
    makeHullStation(-0.56, 0.63, 0.57, 0.46, 0.76, 0.92, 1.01, 1.04),
    makeHullStation(-0.08, 0.65, 0.59, 0.48, 0.74, 0.93, 1.04, 1.06),
    makeHullStation(0.36, 0.64, 0.58, 0.45, 0.72, 0.90, 1.00, 1.02),
    makeHullStation(0.78, 0.60, 0.52, 0.41, 0.70, 0.81, 0.86, 0.86),
    makeHullStation(1.10, 0.54, 0.45, 0.34, 0.64, 0.68, 0.69, 0.68),
  ]);
  const canopy = new THREE.Mesh(canopyGeo, mats.glass);
  canopy.renderOrder = 1;
  chassis.add(canopy);
  disposables.push(canopyGeo);

  const roofGeo = new THREE.BoxGeometry(0.92, 0.04, 0.74);
  const roof = new THREE.Mesh(roofGeo, mats.carbon);
  roof.position.set(0, 1.055, -0.08);
  roof.castShadow = true;
  chassis.add(roof);

  const scoopGeo = new THREE.BoxGeometry(0.24, 0.08, 0.36);
  const scoop = new THREE.Mesh(scoopGeo, mats.carbon);
  scoop.position.set(0, 1.095, -0.34);
  chassis.add(scoop);

  // Signature curved gloss-black tapering center hood stripe with delicate satin-gold pinstripes (Photo 1!)
  const hoodStations = [
    { z: 1.06, halfW: 0.24, y: 0.626 },
    { z: 1.30, halfW: 0.20, y: 0.576 },
    { z: 1.62, halfW: 0.16, y: 0.514 },
    { z: 1.94, halfW: 0.13, y: 0.448 },
    { z: 2.20, halfW: 0.105, y: 0.402 },
  ];
  chassis.add(buildCurvedHoodStrip(hoodStations, mats.stripe, disposables, 0.012));

  for (const side of [-1, 1]) {
    const pinCurve = new THREE.CatmullRomCurve3(
      hoodStations.map((st) => new THREE.Vector3(side * (st.halfW + 0.014), st.y + 0.014, st.z))
    );
    const pinGeo = new THREE.TubeGeometry(pinCurve, 22, 0.0085, 6, false);
    chassis.add(new THREE.Mesh(pinGeo, goldPinMat));
    disposables.push(pinGeo);
  }
  disposables.push(roofGeo, scoopGeo);

  // Swept curved upper front sage-green bumper brow (leaves triple lower intakes open & deep!)
  addFrontBumperBridge(chassis, mats, disposables, {
    halfWidth: 1.04,
    centerZ: 2.35,
    cornerZ: 1.98,
    yBottom: 0.345,
    yTop: 0.465,
    thickness: 0.28,
    sweepDrop: 0.13,
  });

  // Low curved carbon front splitter with satin-gold front lip pinstripe (Photo 1 Venom F5!)
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-1.10, 1.90);
  splitterShape.quadraticCurveTo(0, 2.86, 1.10, 1.90);
  splitterShape.lineTo(1.02, 1.76);
  splitterShape.quadraticCurveTo(0, 2.52, -1.02, 1.76);
  splitterShape.closePath();
  const splitterGeo = new THREE.ExtrudeGeometry(splitterShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 22,
  });
  splitterGeo.rotateX(Math.PI / 2);
  splitterGeo.computeVertexNormals();
  const splitter = new THREE.Mesh(splitterGeo, mats.carbon);
  splitter.position.set(0, 0.165, 0);
  splitter.castShadow = true;
  chassis.add(splitter);

  const goldLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 0.153, 1.97),
    new THREE.Vector3(-0.62, 0.153, 2.24),
    new THREE.Vector3(0, 0.153, 2.382),
    new THREE.Vector3(0.62, 0.153, 2.24),
    new THREE.Vector3(1.05, 0.153, 1.97),
  ]);
  const goldLipGeo = new THREE.TubeGeometry(goldLipCurve, 28, 0.009, 6, false);
  chassis.add(new THREE.Mesh(goldLipGeo, goldPinMat));

  // Recessed central intercooler radiator mouth with vertical painted divider fangs (Photo 1!)
  addRecessedIntakeCavity(chassis, mats, disposables, {
    x: 0,
    y: 0.252,
    z: 2.30,
    width: 1.24,
    height: 0.175,
    depth: 0.14,
  });

  const fangDividerGeo = new THREE.BoxGeometry(0.052, 0.175, 0.12);
  const canardGeo = new THREE.BoxGeometry(0.16, 0.018, 0.26);

  for (const side of [-1, 1]) {
    // Twin sculpted body-colored vertical splitter dividers flanking center intake
    const div = new THREE.Mesh(fangDividerGeo, mats.body);
    div.position.set(side * 0.42, 0.252, 2.355);
    div.rotation.z = side * -0.18;
    chassis.add(div);

    // Sculpted outer side brake-cooling duct pocket
    addRecessedIntakeCavity(chassis, mats, disposables, {
      x: side * 0.78,
      y: 0.255,
      z: 2.20,
      width: 0.34,
      height: 0.145,
      depth: 0.10,
      rotY: side * 0.48,
    });

    // Slim curved twin stacked black carbon dive canards flanking front fender (Photo 1!)
    for (const dy of [0.26, 0.335]) {
      const can = new THREE.Mesh(canardGeo, mats.carbon);
      can.position.set(side * 1.02, dy, 2.02);
      can.rotation.z = side * 0.24;
      can.rotation.y = side * 0.40;
      chassis.add(can);
    }

    // Flush elongated swept almond white LED headlights nestled smoothly into the fenders!
    addSweptHeadlightPod(chassis, mats, disposables, {
      side,
      x: side * 0.69,
      y: 0.478,
      z: 2.11,
      rotX: -0.44,
      rotY: side * 0.46,
      rotZ: side * 0.26,
      width: 0.46,
      height: 0.095,
      style: 'almond',
    });
  }
  addFrontBadge(chassis, mats, disposables, 0, 0.418, 2.265, 0.56);
  disposables.push(splitterGeo, goldLipGeo, fangDividerGeo, canardGeo);

  // Slim wide carbon rear GT wing with gold endplate trim (Photo 1 Venom F5 wing!)
  const wingGeo = new THREE.BoxGeometry(2.36, 0.042, 0.28);
  const wing = new THREE.Mesh(wingGeo, mats.carbon);
  wing.position.set(0, 1.18, -2.14);
  wing.rotation.x = -0.08;
  wing.castShadow = true;
  chassis.add(wing);

  const postGeo = new THREE.BoxGeometry(0.044, 0.38, 0.18);
  const epGeo = new THREE.BoxGeometry(0.03, 0.18, 0.34);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, mats.carbon);
    post.position.set(side * 0.48, 0.99, -2.06);
    chassis.add(post);

    const ep = new THREE.Mesh(epGeo, goldPinMat);
    ep.position.set(side * 1.18, 1.16, -2.14);
    chassis.add(ep);
  }
  disposables.push(wingGeo, postGeo, epGeo);

  // Rear diffuser + twin slim crimson LED rear light blades + quad titanium exhausts
  const rearVentGeo = new THREE.BoxGeometry(2.04, 0.24, 0.12);
  const rearVent = new THREE.Mesh(rearVentGeo, mats.grille);
  rearVent.position.set(0, 0.54, -2.26);
  chassis.add(rearVent);

  const tailGeo = new THREE.BoxGeometry(0.76, 0.048, 0.04);
  for (const sx of [-0.62, 0.62]) {
    const tail = new THREE.Mesh(tailGeo, mats.brake);
    tail.position.set(sx, 0.66, -2.30);
    chassis.add(tail);
  }

  const diffGeo = new THREE.BoxGeometry(2.00, 0.18, 0.34);
  const diff = new THREE.Mesh(diffGeo, mats.carbon);
  diff.position.set(0, 0.22, -2.18);
  chassis.add(diff);

  const strakeGeo = new THREE.BoxGeometry(0.038, 0.22, 0.40);
  for (const sx of [-0.74, -0.36, 0.36, 0.74]) {
    const st = new THREE.Mesh(strakeGeo, mats.carbon);
    st.position.set(sx, 0.22, -2.22);
    chassis.add(st);
  }

  const tipGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.052, 0),
      new THREE.Vector2(0.068, 0),
      new THREE.Vector2(0.072, 0.22),
      new THREE.Vector2(0.060, 0.22),
      new THREE.Vector2(0.052, 0.04),
    ],
    20
  );
  tipGeo.rotateX(-Math.PI / 2);
  const voidGeo = new THREE.CircleGeometry(0.054, 14);
  voidGeo.rotateY(Math.PI);

  const flames: THREE.Mesh[] = [];
  for (const ex of [-0.26, -0.09, 0.09, 0.26]) {
    const tip = new THREE.Mesh(tipGeo, mats.titanium);
    tip.position.set(ex, 0.48, -2.18);
    chassis.add(tip);
    const hole = new THREE.Mesh(voidGeo, mats.exhaustVoid);
    hole.position.set(ex, 0.48, -2.35);
    chassis.add(hole);
    const flame = buildBoostFlameMesh(mats, disposables, 1.0);
    flame.position.set(ex, 0.48, -2.41);
    chassis.add(flame);
    flames.push(flame);
  }

  disposables.push(rearVentGeo, tailGeo, diffGeo, strakeGeo, tipGeo, voidGeo);
  return flames;
}

// =============================================================================
// Shared Sculpted Front Fascia & Emblem Helpers
// =============================================================================
function addFrontBumperBridge(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  opts: {
    halfWidth: number;
    centerZ: number;
    cornerZ: number;
    yBottom: number;
    yTop: number;
    thickness: number;
    sweepDrop: number;
  }
): void {
  // Smooth curved planform whose quadratic Bezier midpoint apex sits EXACTLY at opts.centerZ
  const outerCpZ = 2 * opts.centerZ - opts.cornerZ;
  const innerCornerZ = opts.cornerZ - opts.thickness;
  const innerCpZ = 2 * (opts.centerZ - opts.thickness * 0.9) - innerCornerZ;
  const shape = new THREE.Shape();
  shape.moveTo(-opts.halfWidth, innerCornerZ);
  shape.quadraticCurveTo(0, innerCpZ, opts.halfWidth, innerCornerZ);
  shape.lineTo(opts.halfWidth, opts.cornerZ);
  shape.quadraticCurveTo(0, outerCpZ, -opts.halfWidth, opts.cornerZ);
  shape.closePath();

  const height = opts.yTop - opts.yBottom;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 24,
  });
  // Rotate so shape XY (width, Z) lies horizontally and depth extrudes downward
  geo.rotateX(Math.PI / 2);

  // Taper top edge slightly rearward so front bumper slopes gracefully into hood line
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    // py is in [-height..0] after rotateX(PI/2); top = 0
    const tTop = Math.max(0, 1 + py / Math.max(0.01, height));
    pos.setZ(i, pz - tTop * opts.sweepDrop);
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mats.body);
  mesh.position.y = opts.yTop;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  chassis.add(mesh);
  disposables.push(geo);
}

function buildCurvedHoodStrip(
  stations: Array<{ z: number; halfW: number; y: number }>,
  material: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  yLift = 0.01
): THREE.Mesh {
  const rows = stations.length;
  const cols = 3; // left, slight center crown, right
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const indices: number[] = [];

  for (let i = 0; i < rows; i++) {
    const st = stations[i];
    const v = i / (rows - 1);
    const pts: Array<[number, number]> = [
      [-st.halfW, st.y + yLift],
      [0, st.y + yLift + 0.008],
      [st.halfW, st.y + yLift],
    ];
    for (let j = 0; j < cols; j++) {
      const idx = i * cols + j;
      positions[idx * 3] = pts[j][0];
      positions[idx * 3 + 1] = pts[j][1];
      positions[idx * 3 + 2] = st.z;
      uvs[idx * 2] = j / (cols - 1);
      uvs[idx * 2 + 1] = v;
    }
  }
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function addRecessedIntakeCavity(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  opts: {
    x: number;
    y: number;
    z: number;
    width: number;
    height: number;
    depth: number;
    rotY?: number;
  }
): void {
  const g = new THREE.Group();
  g.position.set(opts.x, opts.y, opts.z);
  if (opts.rotY) g.rotation.y = opts.rotY;

  // Deep dark outer backing cavity so the intake looks truly hollowed out
  const housingGeo = new THREE.BoxGeometry(opts.width, opts.height, opts.depth);
  const housing = new THREE.Mesh(housingGeo, mats.intakeDark);
  housing.position.z = -opts.depth * 0.52;
  g.add(housing);

  // Visible brushed aluminum intercooler radiator core recessed inside the shroud
  const coreGeo = new THREE.PlaneGeometry(opts.width * 0.95, opts.height * 0.88);
  const core = new THREE.Mesh(coreGeo, mats.radiator);
  core.position.z = -0.012;
  g.add(core);

  // Crisp 4-sided dark carbon bezel lips creating real recessed intake shadow depth
  const hLipGeo = new THREE.BoxGeometry(opts.width + 0.032, 0.020, 0.052);
  const topLip = new THREE.Mesh(hLipGeo, mats.carbon);
  topLip.position.set(0, opts.height * 0.5, 0.008);
  g.add(topLip);

  const botLip = new THREE.Mesh(hLipGeo, mats.carbon);
  botLip.position.set(0, -opts.height * 0.5, 0.008);
  g.add(botLip);

  const vLipGeo = new THREE.BoxGeometry(0.022, opts.height + 0.02, 0.052);
  for (const side of [-1, 1]) {
    const vLip = new THREE.Mesh(vLipGeo, mats.carbon);
    vLip.position.set(side * (opts.width * 0.5 + 0.006), 0, 0.008);
    g.add(vLip);
  }

  chassis.add(g);
  disposables.push(housingGeo, coreGeo, hLipGeo, vLipGeo);
}

function addSweptHeadlightPod(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  opts: {
    side: number;
    x: number;
    y: number;
    z: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    width: number;
    height: number;
    style: 'yblade' | 'blade' | 'almond';
  }
): void {
  const hw = opts.width * 0.5;
  const hh = opts.height * 0.5;

  // Sculpted tapered smoked housing profile following the exotic wedge contour (positive scale for intact normals)
  const shape = new THREE.Shape();
  if (opts.side > 0) {
    shape.moveTo(-hw, -hh * 0.55);
    shape.quadraticCurveTo(-hw * 0.2, -hh * 1.15, hw * 0.86, -hh * 0.65);
    shape.quadraticCurveTo(hw * 1.05, 0, hw * 0.80, hh * 0.95);
    shape.quadraticCurveTo(-hw * 0.1, hh * 1.05, -hw, hh * 0.35);
  } else {
    shape.moveTo(hw, -hh * 0.55);
    shape.quadraticCurveTo(hw * 0.2, -hh * 1.15, -hw * 0.86, -hh * 0.65);
    shape.quadraticCurveTo(-hw * 1.05, 0, -hw * 0.80, hh * 0.95);
    shape.quadraticCurveTo(hw * 0.1, hh * 1.05, hw, hh * 0.35);
  }
  shape.closePath();

  const bucketGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  bucketGeo.translate(0, 0, -0.056);

  const lensGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 14,
  });
  lensGeo.translate(0, 0, 0.022);

  const pod = new THREE.Group();
  pod.position.set(opts.x, opts.y, opts.z);
  pod.rotation.order = 'YXZ';
  pod.rotation.y = opts.rotY;
  pod.rotation.x = opts.rotX;
  pod.rotation.z = opts.rotZ;

  const bucket = new THREE.Mesh(bucketGeo, mats.headlightHousing);
  pod.add(bucket);

  const projGeo = new THREE.CylinderGeometry(0.020, 0.024, 0.036, 12);
  projGeo.rotateX(Math.PI / 2);
  for (const px of [-0.09, 0.0, 0.09]) {
    const proj = new THREE.Mesh(projGeo, mats.drl);
    proj.position.set(opts.side * px, 0, 0.012);
    pod.add(proj);
  }

  const barGeo = new THREE.BoxGeometry(opts.width * 0.68, 0.016, 0.018);
  const forkGeo = new THREE.BoxGeometry(opts.width * 0.34, 0.014, 0.018);

  if (opts.style === 'yblade') {
    const main = new THREE.Mesh(barGeo, mats.drl);
    main.position.set(opts.side * -0.04, 0, 0.018);
    pod.add(main);
    const fTop = new THREE.Mesh(forkGeo, mats.drl);
    fTop.position.set(opts.side * 0.12, 0.022, 0.018);
    fTop.rotation.z = opts.side * 0.44;
    pod.add(fTop);
    const fBot = new THREE.Mesh(forkGeo, mats.drl);
    fBot.position.set(opts.side * 0.12, -0.022, 0.018);
    fBot.rotation.z = opts.side * -0.44;
    pod.add(fBot);
  } else {
    const main = new THREE.Mesh(barGeo, mats.drl);
    main.position.set(0, opts.style === 'blade' ? -0.014 : 0.018, 0.018);
    pod.add(main);
  }

  const lens = new THREE.Mesh(lensGeo, mats.headlightLens);
  lens.renderOrder = 3;
  pod.add(lens);

  chassis.add(pod);
  disposables.push(bucketGeo, lensGeo, projGeo, barGeo, forkGeo);
}

function addFrontBadge(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  x: number,
  y: number,
  z: number,
  tiltX: number
): void {
  const badgeGeo = new THREE.PlaneGeometry(0.088, 0.098);
  const badge = new THREE.Mesh(badgeGeo, mats.emblemCrest);
  badge.position.set(x, y, z);
  badge.rotation.x = -Math.PI / 2 + tiltX;
  chassis.add(badge);
  disposables.push(badgeGeo);
}
