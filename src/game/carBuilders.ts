import * as THREE from 'three';
import { createLicensePlateTexture, SupercarTextures } from './carTextures';

export type WheelStyle = 'yspoke' | 'star5' | 'turbofan' | 'mesh12';

export interface SupercarMaterials {
  body: THREE.MeshPhysicalMaterial;
  stripe: THREE.MeshPhysicalMaterial;
  carbon: THREE.MeshPhysicalMaterial;
  grille: THREE.MeshStandardMaterial;
  radiator: THREE.MeshStandardMaterial;
  intakeDark: THREE.MeshStandardMaterial;
  interior: THREE.MeshStandardMaterial;
  seatAccent: THREE.MeshStandardMaterial;
  dashScreen: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  engineGlass: THREE.MeshPhysicalMaterial;
  titanium: THREE.MeshStandardMaterial;
  heatBlue: THREE.MeshStandardMaterial;
  engineRed: THREE.MeshStandardMaterial;
  engineGold: THREE.MeshStandardMaterial;
  exhaustVoid: THREE.MeshBasicMaterial;
  headlightLens: THREE.MeshPhysicalMaterial;
  headlightHousing: THREE.MeshStandardMaterial;
  emblem: THREE.MeshStandardMaterial;
  emblemCrest: THREE.MeshStandardMaterial;
  drl: THREE.MeshStandardMaterial;
  drlYellow: THREE.MeshStandardMaterial;
  brake: THREE.MeshStandardMaterial;
  tireSidewall: THREE.MeshStandardMaterial;
  tireSidewallFace: THREE.MeshStandardMaterial;
  tireTread: THREE.MeshStandardMaterial;
  rim: THREE.MeshStandardMaterial;
  rimLip: THREE.MeshStandardMaterial;
  rimDark: THREE.MeshStandardMaterial;
  rotor: THREE.MeshStandardMaterial;
  caliper: THREE.MeshStandardMaterial;
  centerLock: THREE.MeshStandardMaterial;
  rollCage: THREE.MeshStandardMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  flameCore: THREE.MeshBasicMaterial;
}

export function createSupercarMaterials(
  tex: SupercarTextures,
  bodyColor: number,
  stripeColor: number,
  rimColor: number,
  caliperColor: number,
  disposables: Array<{ dispose: () => void }>,
  interiorHex = 0x16191f,
  seatAccentHex?: number
): SupercarMaterials {
  const mats: SupercarMaterials = {
    body: new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.84,
      roughness: 0.22,
      roughnessMap: tex.metalFlakeRoughness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.55,
    }),
    stripe: new THREE.MeshPhysicalMaterial({
      color: stripeColor,
      metalness: 0.56,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
    carbon: new THREE.MeshPhysicalMaterial({
      map: tex.carbonMap,
      bumpMap: tex.carbonBump,
      bumpScale: 0.018,
      metalness: 0.35,
      roughness: 0.38,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
    grille: new THREE.MeshStandardMaterial({
      map: tex.grilleMap,
      metalness: 0.45,
      roughness: 0.72,
    }),
    radiator: new THREE.MeshStandardMaterial({
      map: tex.radiatorMap,
      metalness: 0.65,
      roughness: 0.42,
      envMapIntensity: 0.9,
    }),
    intakeDark: new THREE.MeshStandardMaterial({
      color: 0x070a0e,
      metalness: 0.18,
      roughness: 0.88,
    }),
    interior: new THREE.MeshStandardMaterial({
      color: interiorHex,
      roughness: 0.84,
      metalness: 0.04,
    }),
    seatAccent: new THREE.MeshStandardMaterial({
      color: seatAccentHex ?? bodyColor,
      roughness: 0.7,
      metalness: 0.1,
    }),
    dashScreen: new THREE.MeshStandardMaterial({
      map: tex.dashScreenMap,
      emissive: 0xffffff,
      emissiveMap: tex.dashScreenMap,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x071321,
      metalness: 0.12,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.66,
      envMapIntensity: 1.8,
    }),
    engineGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0d1726,
      metalness: 0.08,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0xd1d8e2,
      metalness: 0.96,
      roughness: 0.14,
    }),
    heatBlue: new THREE.MeshStandardMaterial({
      color: 0x6b8cb8,
      metalness: 0.96,
      roughness: 0.16,
    }),
    engineRed: new THREE.MeshStandardMaterial({
      color: 0xc81e1e,
      metalness: 0.62,
      roughness: 0.28,
    }),
    engineGold: new THREE.MeshStandardMaterial({
      color: 0xd4a024,
      metalness: 0.88,
      roughness: 0.22,
    }),
    exhaustVoid: new THREE.MeshBasicMaterial({
      color: 0x030508,
    }),
    headlightLens: new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      metalness: 0.14,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      envMapIntensity: 2.2,
    }),
    headlightHousing: new THREE.MeshStandardMaterial({
      color: 0x090d14,
      metalness: 0.80,
      roughness: 0.22,
    }),
    emblem: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.98,
      roughness: 0.12,
      envMapIntensity: 1.8,
    }),
    emblemCrest: new THREE.MeshStandardMaterial({
      map: tex.emblemMap,
      transparent: true,
      metalness: 0.78,
      roughness: 0.18,
      envMapIntensity: 1.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    drl: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 3.1,
      roughness: 0.06,
    }),
    drlYellow: new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 3.1,
      roughness: 0.06,
    }),
    brake: new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.95,
      roughness: 0.14,
    }),
    tireSidewall: new THREE.MeshStandardMaterial({
      color: 0x1a1e25,
      roughness: 0.86,
      metalness: 0.05,
    }),
    tireSidewallFace: new THREE.MeshStandardMaterial({
      map: tex.tireSidewallMap,
      bumpMap: tex.tireSidewallBump,
      bumpScale: 0.012,
      roughness: 0.82,
      metalness: 0.06,
    }),
    tireTread: new THREE.MeshStandardMaterial({
      map: tex.tireTreadMap,
      bumpMap: tex.tireTreadBump,
      bumpScale: 0.018,
      roughness: 0.88,
      metalness: 0.04,
    }),
    rim: new THREE.MeshStandardMaterial({
      color: rimColor,
      metalness: 0.94,
      roughness: 0.16,
      envMapIntensity: 1.65,
    }),
    rimLip: new THREE.MeshStandardMaterial({
      color: 0xe5eaf2,
      metalness: 0.98,
      roughness: 0.10,
      envMapIntensity: 1.9,
    }),
    rimDark: new THREE.MeshStandardMaterial({
      color: 0x1a2029,
      metalness: 0.86,
      roughness: 0.28,
    }),
    rotor: new THREE.MeshStandardMaterial({
      map: tex.rotorMap,
      bumpMap: tex.rotorBump,
      bumpScale: 0.016,
      metalness: 0.88,
      roughness: 0.28,
      envMapIntensity: 1.35,
    }),
    caliper: new THREE.MeshStandardMaterial({
      color: caliperColor,
      metalness: 0.52,
      roughness: 0.20,
      envMapIntensity: 1.3,
    }),
    centerLock: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.82,
      roughness: 0.2,
    }),
    rollCage: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.22,
    }),
    flameOuter: new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.86,
    }),
    flameCore: new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.96,
    }),
  };

  Object.values(mats).forEach((m) => disposables.push(m));
  return mats;
}

export function extrudeSideProfile(
  shape: THREE.Shape,
  width: number,
  centerOffsetX: number,
  bevelThickness = 0.04,
  bevelSize = 0.035,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 18,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.translate(centerOffsetX, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

export function buildLoftedShell(
  stations: Array<{ z: number; points: Array<[number, number]> }>,
  flipWinding = false
): THREE.BufferGeometry {
  const rows = stations.length;
  const cols = stations[0].points.length;
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const indices: number[] = [];

  for (let i = 0; i < rows; i++) {
    const st = stations[i];
    const v = i / (rows - 1);
    for (let j = 0; j < cols; j++) {
      const idx = i * cols + j;
      positions[idx * 3] = st.points[j][0];
      positions[idx * 3 + 1] = st.points[j][1];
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
      if (flipWinding) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function makeHullStation(
  z: number,
  halfWidthBottom: number,
  halfWidthMid: number,
  halfWidthShoulder: number,
  yBottom: number,
  yMid: number,
  yShoulder: number,
  yCenter: number
): { z: number; points: Array<[number, number]> } {
  const halfPts: Array<[number, number]> = [
    [-halfWidthBottom, yBottom],
    [-halfWidthMid, yMid],
    [-halfWidthShoulder, yShoulder],
    [-halfWidthShoulder * 0.62, yShoulder * 0.85 + yCenter * 0.15 + 0.015],
    [-halfWidthShoulder * 0.28, yCenter + 0.008],
    [0, yCenter],
  ];
  const full: Array<[number, number]> = [...halfPts];
  for (let k = halfPts.length - 2; k >= 0; k--) {
    full.push([-halfPts[k][0], halfPts[k][1]]);
  }
  return { z, points: full };
}

export function addWidebodyFenders(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  opts: {
    frontZ: number;
    rearZ: number;
    frontCrestY: number;
    rearCrestY: number;
    frontWidthX: number;
    rearWidthX: number;
    frontDepth: number;
    rearDepth: number;
    frontFrontOverhang?: number;
    rearBackOverhang?: number;
    addHoodGills: boolean;
    squareStealth?: boolean;
  }
): void {
  const fOver = opts.frontFrontOverhang ?? 0.80;
  const rOver = opts.rearBackOverhang ?? 0.86;

  const frontShape = new THREE.Shape();
  frontShape.moveTo(opts.frontZ - 0.66, 0.18);
  frontShape.lineTo(opts.frontZ - 0.405, 0.18);
  frontShape.absarc(opts.frontZ, 0.36, 0.415, Math.PI * 1.13, -Math.PI * 0.12, true);
  frontShape.lineTo(opts.frontZ + fOver * 0.88, 0.19);
  if (opts.squareStealth) {
    frontShape.quadraticCurveTo(opts.frontZ + fOver * 0.96, 0.33, opts.frontZ + fOver * 0.76, 0.48);
    frontShape.lineTo(opts.frontZ + 0.34, opts.frontCrestY - 0.24);
    frontShape.lineTo(opts.frontZ - 0.26, opts.frontCrestY - 0.14);
    frontShape.lineTo(opts.frontZ - 0.66, 0.73);
  } else {
    frontShape.quadraticCurveTo(opts.frontZ + fOver * 0.98, 0.34, opts.frontZ + fOver * 0.70, 0.52);
    frontShape.quadraticCurveTo(opts.frontZ + fOver * 0.34, opts.frontCrestY - 0.10, opts.frontZ - 0.04, opts.frontCrestY - 0.02);
    frontShape.quadraticCurveTo(opts.frontZ - 0.42, opts.frontCrestY - 0.10, opts.frontZ - 0.66, 0.74);
  }
  frontShape.closePath();

  const archLipGeo = new THREE.TorusGeometry(0.415, 0.024, 8, 22, Math.PI * 1.12);
  archLipGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const fGeo = extrudeSideProfile(
      frontShape,
      opts.frontDepth,
      side * opts.frontWidthX,
      opts.squareStealth ? 0.045 : 0.068,
      opts.squareStealth ? 0.036 : 0.052,
      opts.squareStealth ? 2 : 3
    );
    const fMesh = new THREE.Mesh(fGeo, mats.body);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    chassis.add(fMesh);
    disposables.push(fGeo);

    const lip = new THREE.Mesh(archLipGeo, mats.body);
    lip.position.set(side * (opts.frontWidthX + opts.frontDepth * 0.5 + 0.03), 0.36, opts.frontZ);
    lip.rotation.x = -Math.PI * 0.06;
    chassis.add(lip);

    if (opts.addHoodGills) {
      const gillGeo = new THREE.BoxGeometry(0.20, 0.022, 0.28);
      const gill = new THREE.Mesh(gillGeo, mats.intakeDark);
      gill.position.set(side * (opts.frontWidthX - 0.01), opts.frontCrestY - 0.15, opts.frontZ);
      gill.rotation.x = 0.08;
      chassis.add(gill);
      disposables.push(gillGeo);
    }
  }
  disposables.push(archLipGeo);

  const rearShape = new THREE.Shape();
  rearShape.moveTo(opts.rearZ - rOver, 0.28);
  rearShape.lineTo(opts.rearZ - 0.40, 0.20);
  rearShape.absarc(opts.rearZ, 0.36, 0.42, Math.PI * 1.12, -Math.PI * 0.12, true);
  rearShape.lineTo(opts.rearZ + 0.61, 0.19);
  rearShape.lineTo(opts.rearZ + 0.68, 0.72);
  if (opts.squareStealth) {
    rearShape.lineTo(opts.rearZ + 0.20, opts.rearCrestY - 0.08);
    rearShape.lineTo(opts.rearZ - 0.42, opts.rearCrestY - 0.11);
    rearShape.lineTo(opts.rearZ - rOver - 0.04, 0.74);
  } else {
    rearShape.quadraticCurveTo(opts.rearZ + 0.04, opts.rearCrestY, opts.rearZ - rOver * 0.62, 0.88);
    rearShape.lineTo(opts.rearZ - rOver - 0.04, 0.74);
  }
  rearShape.closePath();

  const rearArchLipGeo = new THREE.TorusGeometry(0.43, 0.028, 8, 22, Math.PI * 1.12);
  rearArchLipGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const rGeo = extrudeSideProfile(
      rearShape,
      opts.rearDepth,
      side * opts.rearWidthX,
      opts.squareStealth ? 0.03 : 0.06,
      opts.squareStealth ? 0.025 : 0.05,
      opts.squareStealth ? 1 : 3
    );
    const rMesh = new THREE.Mesh(rGeo, mats.body);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    chassis.add(rMesh);
    disposables.push(rGeo);

    const rLip = new THREE.Mesh(rearArchLipGeo, mats.body);
    rLip.position.set(side * (opts.rearWidthX + opts.rearDepth * 0.5 + 0.035), 0.36, opts.rearZ);
    rLip.rotation.x = -Math.PI * 0.06;
    chassis.add(rLip);
  }
  disposables.push(rearArchLipGeo);

  const linerGeo = new THREE.BoxGeometry(0.05, 0.5, 0.84);
  const archShroudGeo = new THREE.CylinderGeometry(0.405, 0.405, 0.34, 22, 1, true, 0, Math.PI);
  archShroudGeo.rotateZ(Math.PI / 2);
  archShroudGeo.rotateX(-Math.PI / 2);
  const darkArchMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.94,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  for (const [wx, wy, wz, sx] of [
    [-0.73, 0.46, opts.frontZ, -0.84],
    [0.73, 0.46, opts.frontZ, 0.84],
    [-0.74, 0.46, opts.rearZ, -0.86],
    [0.74, 0.46, opts.rearZ, 0.86],
  ]) {
    const liner = new THREE.Mesh(linerGeo, mats.intakeDark);
    liner.position.set(wx, wy, wz);
    chassis.add(liner);

    const shroud = new THREE.Mesh(archShroudGeo, darkArchMat);
    shroud.position.set(sx, 0.36, wz);
    chassis.add(shroud);
  }
  disposables.push(linerGeo, archShroudGeo, darkArchMat);
}

export function addDetailedCockpit(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  includeRollCage: boolean,
  zOffset = 0.0
): void {
  const cabinTubGeo = new THREE.BoxGeometry(1.16, 0.22, 1.38);
  const cabinTub = new THREE.Mesh(cabinTubGeo, mats.interior);
  cabinTub.position.set(0, 0.56, 0.08 + zOffset);
  chassis.add(cabinTub);

  const dashGeo = new THREE.BoxGeometry(1.12, 0.22, 0.42);
  const dash = new THREE.Mesh(dashGeo, mats.interior);
  dash.position.set(0, 0.72, 0.56 + zOffset);
  chassis.add(dash);

  const dashScreenGeo = new THREE.PlaneGeometry(0.42, 0.11);
  const dashScreen = new THREE.Mesh(dashScreenGeo, mats.dashScreen);
  dashScreen.position.set(-0.26, 0.78, 0.34 + zOffset);
  dashScreen.rotation.y = Math.PI;
  dashScreen.rotation.x = 0.15;
  chassis.add(dashScreen);

  const seatBackGeo = new THREE.BoxGeometry(0.36, 0.44, 0.09);
  const seatBolsterGeo = new THREE.BoxGeometry(0.06, 0.38, 0.14);
  const headrestGeo = new THREE.BoxGeometry(0.22, 0.14, 0.09);
  for (const sx of [-0.28, 0.28]) {
    const back = new THREE.Mesh(seatBackGeo, mats.interior);
    back.position.set(sx, 0.74, -0.26 + zOffset);
    back.rotation.x = -0.22;
    chassis.add(back);

    const head = new THREE.Mesh(headrestGeo, mats.seatAccent);
    head.position.set(sx, 0.96, -0.32 + zOffset);
    head.rotation.x = -0.18;
    chassis.add(head);

    for (const bs of [-1, 1]) {
      const bol = new THREE.Mesh(seatBolsterGeo, mats.seatAccent);
      bol.position.set(sx + bs * 0.18, 0.72, -0.22 + zOffset);
      bol.rotation.x = -0.22;
      chassis.add(bol);
    }
  }

  const wheelRimGeo = new THREE.TorusGeometry(0.115, 0.018, 8, 18);
  const steeringWheel = new THREE.Mesh(wheelRimGeo, mats.interior);
  steeringWheel.position.set(-0.26, 0.74, 0.28 + zOffset);
  steeringWheel.rotation.x = -0.35;
  chassis.add(steeringWheel);

  // Steering wheel spokes & machined aluminum paddle shifters
  const spokeHGeo = new THREE.BoxGeometry(0.20, 0.022, 0.016);
  const spokeVGeo = new THREE.BoxGeometry(0.024, 0.11, 0.016);
  const paddleGeo = new THREE.BoxGeometry(0.028, 0.085, 0.008);
  const spokeH = new THREE.Mesh(spokeHGeo, mats.carbon);
  spokeH.position.set(-0.26, 0.72, 0.29 + zOffset);
  spokeH.rotation.x = -0.35;
  chassis.add(spokeH);
  const spokeV = new THREE.Mesh(spokeVGeo, mats.carbon);
  spokeV.position.set(-0.26, 0.68, 0.30 + zOffset);
  spokeV.rotation.x = -0.35;
  chassis.add(spokeV);
  for (const px of [-0.34, -0.18]) {
    const paddle = new THREE.Mesh(paddleGeo, mats.emblem);
    paddle.position.set(px, 0.75, 0.31 + zOffset);
    paddle.rotation.x = -0.35;
    chassis.add(paddle);
  }

  // Center console tunnel with metallic shift-gate plate & twin racing harness straps
  const consoleGeo = new THREE.BoxGeometry(0.18, 0.20, 0.92);
  const consoleMesh = new THREE.Mesh(consoleGeo, mats.carbon);
  consoleMesh.position.set(0, 0.60, 0.06 + zOffset);
  chassis.add(consoleMesh);
  const gateGeo = new THREE.BoxGeometry(0.085, 0.016, 0.16);
  const gateMesh = new THREE.Mesh(gateGeo, mats.emblem);
  gateMesh.position.set(0, 0.706, 0.22 + zOffset);
  chassis.add(gateMesh);

  const strapGeo = new THREE.BoxGeometry(0.045, 0.34, 0.016);
  for (const sx of [-0.28, 0.28]) {
    for (const hs of [-0.075, 0.075]) {
      const strap = new THREE.Mesh(strapGeo, mats.centerLock);
      strap.position.set(sx + hs, 0.78, -0.21 + zOffset);
      strap.rotation.x = -0.22;
      chassis.add(strap);
    }
  }

  // Overhead interior rearview mirror
  const rvStemGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6);
  const rvMirrorGeo = new THREE.BoxGeometry(0.18, 0.045, 0.022);
  const rvStem = new THREE.Mesh(rvStemGeo, mats.intakeDark);
  rvStem.position.set(0, 0.96, 0.32 + zOffset);
  chassis.add(rvStem);
  const rvMirror = new THREE.Mesh(rvMirrorGeo, mats.intakeDark);
  rvMirror.position.set(0, 0.92, 0.30 + zOffset);
  chassis.add(rvMirror);

  const steerMarkerGeo = new THREE.BoxGeometry(0.025, 0.04, 0.025);
  const steerMarker = new THREE.Mesh(steerMarkerGeo, mats.seatAccent);
  steerMarker.position.set(-0.26, 0.85, 0.24 + zOffset);
  chassis.add(steerMarker);

  disposables.push(
    cabinTubGeo,
    dashGeo,
    dashScreenGeo,
    seatBackGeo,
    seatBolsterGeo,
    headrestGeo,
    wheelRimGeo,
    spokeHGeo,
    spokeVGeo,
    paddleGeo,
    consoleGeo,
    gateGeo,
    strapGeo,
    rvStemGeo,
    rvMirrorGeo,
    steerMarkerGeo
  );

  if (includeRollCage) {
    const cageCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.65, -0.56 + zOffset),
      new THREE.Vector3(-0.40, 1.00, -0.52 + zOffset),
      new THREE.Vector3(0.40, 1.00, -0.52 + zOffset),
      new THREE.Vector3(0.46, 0.65, -0.56 + zOffset),
    ]);
    const cageGeo = new THREE.TubeGeometry(cageCurve, 18, 0.026, 8, false);
    chassis.add(new THREE.Mesh(cageGeo, mats.rollCage));
    disposables.push(cageGeo);
  }
}

export function addAeroMirrors(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  zPos = 0.52,
  xSpread = 1.05
): void {
  const mirrorCapGeo = new THREE.SphereGeometry(0.11, 14, 12);
  mirrorCapGeo.scale(1.22, 0.52, 0.72);
  const mirrorBezelGeo = new THREE.BoxGeometry(0.20, 0.088, 0.022);
  const mirrorGlassGeo = new THREE.PlaneGeometry(0.175, 0.068);
  mirrorGlassGeo.rotateY(Math.PI);
  const signalStripGeo = new THREE.BoxGeometry(0.08, 0.012, 0.014);
  const signalMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  for (const side of [-1, 1]) {
    const stalkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.76, 0.76, zPos + 0.04),
      new THREE.Vector3(side * (xSpread - 0.13), 0.84, zPos + 0.02),
      new THREE.Vector3(side * (xSpread - 0.02), 0.85, zPos),
    ]);
    const stalkGeo = new THREE.TubeGeometry(stalkCurve, 8, 0.016, 6, false);
    chassis.add(new THREE.Mesh(stalkGeo, mats.carbon));
    disposables.push(stalkGeo);

    const cap = new THREE.Mesh(mirrorCapGeo, mats.body);
    cap.position.set(side * xSpread, 0.85, zPos);
    cap.castShadow = true;
    chassis.add(cap);

    // Recessed dark bezel + actual rear-facing reflective chrome mirror glass
    const bezel = new THREE.Mesh(mirrorBezelGeo, mats.carbon);
    bezel.position.set(side * xSpread, 0.848, zPos - 0.068);
    chassis.add(bezel);

    const glass = new THREE.Mesh(mirrorGlassGeo, mats.emblem);
    glass.position.set(side * xSpread, 0.848, zPos - 0.080);
    chassis.add(glass);

    // Slim amber LED turn-signal repeater strip on outer edge
    const sig = new THREE.Mesh(signalStripGeo, signalMat);
    sig.position.set(side * (xSpread + 0.08), 0.852, zPos + 0.056);
    sig.rotation.y = side * 0.35;
    chassis.add(sig);
  }
  disposables.push(mirrorCapGeo, mirrorBezelGeo, mirrorGlassGeo, signalStripGeo, signalMat);
}

export function buildBoostFlameMesh(
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  scale = 1.0
): THREE.Mesh {
  const flameOuterGeo = new THREE.ConeGeometry(0.076 * scale, 0.78 * scale, 12);
  flameOuterGeo.rotateX(-Math.PI / 2);
  flameOuterGeo.translate(0, 0, -0.39 * scale);
  const flameCoreGeo = new THREE.ConeGeometry(0.038 * scale, 0.46 * scale, 10);
  flameCoreGeo.rotateX(-Math.PI / 2);
  flameCoreGeo.translate(0, 0, -0.23 * scale);
  disposables.push(flameOuterGeo, flameCoreGeo);

  const flame = new THREE.Mesh(flameOuterGeo, mats.flameOuter);
  flame.add(new THREE.Mesh(flameCoreGeo, mats.flameCore));
  flame.visible = false;
  return flame;
}

function makeAlignedSpoke(
  start: THREE.Vector3,
  end: THREE.Vector3,
  thicknessX: number,
  widthInner: number,
  widthOuter: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const shape = new THREE.Shape();
  shape.moveTo(-widthInner * 0.5, -len * 0.5);
  shape.lineTo(widthInner * 0.5, -len * 0.5);
  shape.lineTo(widthOuter * 0.5, len * 0.5);
  shape.lineTo(-widthOuter * 0.5, len * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessX,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thicknessX * 0.5);
  geo.computeVertexNormals();
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.castShadow = true;

  // Align local +Y along dir while keeping local +Z (depth axis) perpendicular to radial spoke
  const up = dir.clone().normalize();
  const radialRef = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3().crossVectors(radialRef, up);
  if (tangent.lengthSq() < 1e-4) {
    tangent.set(0, 0, 1);
  } else {
    tangent.normalize();
  }
  const faceNormal = new THREE.Vector3().crossVectors(tangent, up).normalize();
  const rotMat = new THREE.Matrix4().makeBasis(tangent, up, faceNormal);
  mesh.quaternion.setFromRotationMatrix(rotMat);
  return mesh;
}

export function buildForgedWheel(
  mats: SupercarMaterials,
  style: WheelStyle,
  wp: { x: number; y: number; z: number; isFront: boolean; width: number; side: number },
  disposables: Array<{ dispose: () => void }>,
  glowWheelColor?: number
): { steerPivot: THREE.Group; spinGroup: THREE.Group } {
  const hw = wp.width * 0.5;
  const sideSign = wp.side;
  const outerR = 0.362;
  const beadR = 0.252;

  // Unified sculpted closed tire carcass (smooth bulging sidewalls, rim-protector lip, chamfered shoulders)
  const tirePoints = [
    new THREE.Vector2(beadR - 0.008, -hw * 0.88),
    new THREE.Vector2(beadR + 0.012, -hw * 0.99), // outer rim-protector ridge
    new THREE.Vector2(0.292, -hw * 1.03),
    new THREE.Vector2(0.328, -hw * 1.00),
    new THREE.Vector2(0.352, -hw * 0.91),
    new THREE.Vector2(0.361, -hw * 0.78),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(0.361, hw * 0.78),
    new THREE.Vector2(0.352, hw * 0.91),
    new THREE.Vector2(0.328, hw * 1.00),
    new THREE.Vector2(0.292, hw * 1.03),
    new THREE.Vector2(beadR + 0.012, hw * 0.99),
    new THREE.Vector2(beadR - 0.008, hw * 0.88),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePoints, 40);
  tireGeo.rotateZ(Math.PI / 2);

  // Seamless curved-shoulder tread crown (no sharp boxy cylinder edge!)
  const treadPoints = [
    new THREE.Vector2(0.3545, -hw * 0.89),
    new THREE.Vector2(0.3615, -hw * 0.79),
    new THREE.Vector2(0.3635, -hw * 0.42),
    new THREE.Vector2(0.3640, 0),
    new THREE.Vector2(0.3635, hw * 0.42),
    new THREE.Vector2(0.3615, hw * 0.79),
    new THREE.Vector2(0.3545, hw * 0.89),
  ];
  const treadGeo = new THREE.LatheGeometry(treadPoints, 40);
  treadGeo.rotateZ(Math.PI / 2);

  // Radially UV-mapped outer sidewall ring contoured to hug the exact tire bulge curve
  const sidewallRingGeo = new THREE.RingGeometry(beadR + 0.002, 0.348, 40, 4);
  {
    const pos = sidewallRingGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const r = Math.hypot(vx, vy);
      let bulge = 0.99;
      if (r <= 0.292) {
        const t = Math.max(0, (r - beadR) / (0.292 - beadR));
        bulge = 0.995 + t * 0.043;
      } else if (r <= 0.328) {
        const t = (r - 0.292) / (0.328 - 0.292);
        bulge = 1.038 - t * 0.030;
      } else {
        const t = Math.min(1, (r - 0.328) / (0.348 - 0.328));
        bulge = 1.008 - t * 0.072;
      }
      pos.setZ(i, hw * bulge + 0.0025);
    }
    sidewallRingGeo.computeVertexNormals();
  }
  sidewallRingGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);

  // Solid CNC-machined stepped concave alloy barrel + diamond-cut outer flange lip
  const rimProfile = [
    new THREE.Vector2(beadR - 0.024, -hw * 0.90),
    new THREE.Vector2(beadR + 0.006, -hw * 0.90), // inner bead seat
    new THREE.Vector2(beadR + 0.006, -hw * 0.96),
    new THREE.Vector2(beadR - 0.006, -hw * 0.97), // inner step lip
    new THREE.Vector2(beadR - 0.026, -hw * 0.88),
    new THREE.Vector2(beadR - 0.026, hw * 0.78),
    new THREE.Vector2(beadR - 0.008, hw * 0.90),
    new THREE.Vector2(beadR + 0.008, hw * 0.95), // outer machined flange
    new THREE.Vector2(beadR + 0.008, hw * 0.88),
    new THREE.Vector2(beadR - 0.024, hw * 0.72),
    new THREE.Vector2(beadR - 0.024, -hw * 0.90),
  ];
  const barrelGeo = new THREE.LatheGeometry(rimProfile, 40);
  barrelGeo.rotateZ(Math.PI / 2);

  // Crisp bright diamond-cut outer lip ring
  const outerLipGeo = new THREE.TorusGeometry(beadR - 0.004, 0.011, 10, 40);
  outerLipGeo.rotateY(Math.PI / 2);

  // Solid dark inner brake dust shield behind rotor
  const backDiscGeo = new THREE.CircleGeometry(beadR - 0.024, 32);
  backDiscGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);

  // Cross-drilled vented carbon-ceramic brake rotor (circular UV mapping on outer face!)
  const rotorRimGeo = new THREE.CylinderGeometry(0.198, 0.198, 0.022, 36, 1, true);
  rotorRimGeo.rotateZ(Math.PI / 2);
  const rotorFaceGeo = new THREE.CircleGeometry(0.198, 36);
  rotorFaceGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
  const rotorHatGeo = new THREE.CylinderGeometry(0.082, 0.092, 0.036, 20);
  rotorHatGeo.rotateZ(Math.PI / 2);

  // Sculpted stepped hub bowl, center-lock anodized nut, and lug collar
  const hubRingGeo = new THREE.CylinderGeometry(0.068, 0.076, 0.042, 24);
  hubRingGeo.rotateZ(Math.PI / 2);
  const lockCollarGeo = new THREE.CylinderGeometry(0.046, 0.056, 0.022, 18);
  lockCollarGeo.rotateZ(Math.PI / 2);
  const lockHexGeo = new THREE.CylinderGeometry(0.035, 0.042, 0.034, 6);
  lockHexGeo.rotateZ(Math.PI / 2);
  const lockCapGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.040, 12);
  lockCapGeo.rotateZ(Math.PI / 2);
  const lugBoltGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.024, 8);
  lugBoltGeo.rotateZ(Math.PI / 2);
  const valveGeo = new THREE.CylinderGeometry(0.005, 0.006, 0.026, 8);

  // Curved sculpted 6-piston Brembo-style brake caliper hugging outer rotor edge
  const calShape = new THREE.Shape();
  calShape.absarc(0, 0, 0.214, -0.58, 0.58, false);
  calShape.absarc(0, 0, 0.146, 0.58, -0.58, true);
  calShape.closePath();
  const caliperGeo = new THREE.ExtrudeGeometry(calShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  });
  caliperGeo.translate(0, 0, -0.034);
  caliperGeo.rotateY(Math.PI / 2);

  // Caliper bridge accent rib
  const bridgeGeo = new THREE.BoxGeometry(0.082, 0.095, 0.022);

  disposables.push(
    tireGeo,
    treadGeo,
    sidewallRingGeo,
    barrelGeo,
    outerLipGeo,
    backDiscGeo,
    rotorRimGeo,
    rotorFaceGeo,
    rotorHatGeo,
    hubRingGeo,
    lockCollarGeo,
    lockHexGeo,
    lockCapGeo,
    lugBoltGeo,
    valveGeo,
    caliperGeo,
    bridgeGeo
  );

  const steerPivot = new THREE.Group();
  steerPivot.position.set(wp.x, wp.y, wp.z);
  const spinGroup = new THREE.Group();
  steerPivot.add(spinGroup);

  const tire = new THREE.Mesh(tireGeo, mats.tireSidewall);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinGroup.add(tire);

  const tread = new THREE.Mesh(treadGeo, mats.tireTread);
  tread.receiveShadow = true;
  spinGroup.add(tread);

  // Radially-mapped sidewall ring sits flush on the contoured rubber bulge
  const outerSidewall = new THREE.Mesh(sidewallRingGeo, mats.tireSidewallFace);
  spinGroup.add(outerSidewall);

  const outerRimX = sideSign * (hw * 0.91);
  const spokeRimX = sideSign * (hw * 0.84);
  const hubX = sideSign * (hw * 0.56);
  const rotorX = sideSign * (hw * 0.24);

  // Solid CNC alloy barrel + dark satin inner drum + gleaming diamond-cut outer lip
  const barrel = new THREE.Mesh(barrelGeo, mats.rimDark);
  // Flip barrel so its outer flange is always on sideSign
  if (sideSign > 0) barrel.rotation.y = Math.PI;
  spinGroup.add(barrel);

  const outerLip = new THREE.Mesh(outerLipGeo, mats.rimLip);
  outerLip.position.x = sideSign * (hw * 0.935);
  spinGroup.add(outerLip);

  const valve = new THREE.Mesh(valveGeo, mats.rimLip);
  valve.position.set(sideSign * (hw * 0.88), -0.222, 0);
  spinGroup.add(valve);

  const backPlate = new THREE.Mesh(backDiscGeo, mats.intakeDark);
  backPlate.position.x = sideSign * (hw * 0.04);
  spinGroup.add(backPlate);

  // Cross-drilled brake rotor assembly
  const rotorEdge = new THREE.Mesh(rotorRimGeo, mats.rimDark);
  rotorEdge.position.x = rotorX;
  spinGroup.add(rotorEdge);

  const rotorFace = new THREE.Mesh(rotorFaceGeo, mats.rotor);
  rotorFace.position.x = rotorX + sideSign * 0.0115;
  spinGroup.add(rotorFace);

  const rotorHat = new THREE.Mesh(rotorHatGeo, mats.rimDark);
  rotorHat.position.x = rotorX + sideSign * 0.022;
  spinGroup.add(rotorHat);

  // Concave wheel hub + center-lock + 5 surrounding titanium lugs
  const hub = new THREE.Mesh(hubRingGeo, mats.rim);
  hub.position.x = hubX;
  spinGroup.add(hub);

  const lockCollar = new THREE.Mesh(lockCollarGeo, mats.rimLip);
  lockCollar.position.x = hubX + sideSign * 0.026;
  spinGroup.add(lockCollar);

  const lockHex = new THREE.Mesh(lockHexGeo, mats.centerLock);
  lockHex.position.x = hubX + sideSign * 0.038;
  spinGroup.add(lockHex);

  const lockCap = new THREE.Mesh(lockCapGeo, mats.rimDark);
  lockCap.position.x = hubX + sideSign * 0.042;
  spinGroup.add(lockCap);

  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(lugBoltGeo, mats.rimLip);
    lug.position.set(hubX + sideSign * 0.018, Math.cos(ba) * 0.056, Math.sin(ba) * 0.056);
    spinGroup.add(lug);
  }

  // Exact mathematically-aligned concave forged spokes per car style
  const rHub = 0.058;
  const rMid = 0.132;
  const rRim = beadR - 0.016;
  const midX = hubX * 0.56 + spokeRimX * 0.44;

  if (style === 'yspoke') {
    // 5 authentic Lamborghini-style split-Y twin-fork concave spokes
    for (let s = 0; s < 5; s++) {
      const a0 = (s / 5) * Math.PI * 2;
      const pHub = new THREE.Vector3(hubX + sideSign * 0.008, Math.cos(a0) * rHub, Math.sin(a0) * rHub);
      const pSplit = new THREE.Vector3(midX, Math.cos(a0) * rMid, Math.sin(a0) * rMid);
      spinGroup.add(makeAlignedSpoke(pHub, pSplit, 0.024, 0.028, 0.024, mats.rim, disposables));

      for (const spread of [-0.27, 0.27]) {
        const a1 = a0 + spread;
        const pOuter = new THREE.Vector3(spokeRimX, Math.cos(a1) * rRim, Math.sin(a1) * rRim);
        spinGroup.add(makeAlignedSpoke(pSplit, pOuter, 0.022, 0.020, 0.016, mats.rim, disposables));
      }
    }
  } else if (style === 'star5') {
    // 5 sculpted concave tapered twin-edge Italian forged blades
    for (let s = 0; s < 5; s++) {
      const a0 = (s / 5) * Math.PI * 2;
      const pHub = new THREE.Vector3(hubX + sideSign * 0.01, Math.cos(a0) * (rHub - 0.005), Math.sin(a0) * (rHub - 0.005));
      const pOuter = new THREE.Vector3(spokeRimX, Math.cos(a0) * rRim, Math.sin(a0) * rRim);
      spinGroup.add(makeAlignedSpoke(pHub, pOuter, 0.028, 0.056, 0.036, mats.rim, disposables));
      // Subtle recessed dark spine down center of blade
      const pHubIn = pHub.clone().setX(pHub.x + sideSign * 0.006);
      const pOuterIn = pOuter.clone().setX(pOuter.x + sideSign * 0.006);
      spinGroup.add(makeAlignedSpoke(pHubIn, pOuterIn, 0.024, 0.020, 0.012, mats.rimDark, disposables));
    }
  } else if (style === 'turbofan') {
    // Solid recessed Le Mans LMP1 carbon aero cover + machined outer ring + 20 angled turbine fins
    const fanDiscGeo = new THREE.RingGeometry(0.072, rRim - 0.004, 36);
    fanDiscGeo.rotateY(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
    const fanRingGeo = new THREE.TorusGeometry(rRim - 0.016, 0.008, 8, 36);
    fanRingGeo.rotateY(Math.PI / 2);
    disposables.push(fanDiscGeo, fanRingGeo);

    const fanDisc = new THREE.Mesh(fanDiscGeo, mats.carbon);
    fanDisc.position.x = outerRimX - sideSign * 0.022;
    spinGroup.add(fanDisc);

    const fanBack = new THREE.Mesh(fanDiscGeo, mats.rimDark);
    fanBack.position.x = outerRimX - sideSign * 0.028;
    spinGroup.add(fanBack);

    const fanRing = new THREE.Mesh(fanRingGeo, mats.rimLip);
    fanRing.position.x = outerRimX - sideSign * 0.010;
    spinGroup.add(fanRing);

    for (let s = 0; s < 20; s++) {
      const a0 = (s / 20) * Math.PI * 2;
      const a1 = a0 + 0.14;
      const p0 = new THREE.Vector3(outerRimX - sideSign * 0.012, Math.cos(a0) * 0.088, Math.sin(a0) * 0.088);
      const p1 = new THREE.Vector3(outerRimX - sideSign * 0.006, Math.cos(a1) * (rRim - 0.02), Math.sin(a1) * (rRim - 0.02));
      spinGroup.add(makeAlignedSpoke(p0, p1, 0.016, 0.013, 0.015, mats.rim, disposables));
    }
  } else {
    // mesh12: BBS-style 6-pair interlaced concave split-V motorsport mesh (12 endpoints)
    for (let s = 0; s < 6; s++) {
      const aBase = (s / 6) * Math.PI * 2;
      for (const delta of [-0.19, 0.19]) {
        const a0 = aBase + delta * 0.35;
        const a1 = aBase + delta;
        const pHub = new THREE.Vector3(hubX + sideSign * 0.004, Math.cos(a0) * (rHub - 0.004), Math.sin(a0) * (rHub - 0.004));
        const pOuter = new THREE.Vector3(spokeRimX, Math.cos(a1) * rRim, Math.sin(a1) * rRim);
        spinGroup.add(makeAlignedSpoke(pHub, pOuter, 0.020, 0.021, 0.015, mats.rim, disposables));
      }
      // Subtle cross-brace between adjacent V-arms
      const aPrev = aBase - 0.13;
      const aNext = aBase + 0.13;
      const pL = new THREE.Vector3(midX + sideSign * 0.012, Math.cos(aPrev) * 0.16, Math.sin(aPrev) * 0.16);
      const pR = new THREE.Vector3(midX + sideSign * 0.012, Math.cos(aNext) * 0.16, Math.sin(aNext) * 0.16);
      spinGroup.add(makeAlignedSpoke(pL, pR, 0.016, 0.014, 0.014, mats.rim, disposables));
    }
  }

  // Optional glowing illuminated inner turbine ring & spoke edge accents (Photo 4 Stealth Concept)
  if (glowWheelColor !== undefined) {
    const glowMat = new THREE.MeshStandardMaterial({
      color: glowWheelColor,
      emissive: glowWheelColor,
      emissiveIntensity: 2.35,
      roughness: 0.22,
      metalness: 0.2,
    });
    const innerGlowRingGeo = new THREE.TorusGeometry(beadR - 0.022, 0.015, 10, 40);
    innerGlowRingGeo.rotateY(Math.PI / 2);
    const outerGlowBandGeo = new THREE.TorusGeometry(beadR - 0.008, 0.006, 8, 40);
    outerGlowBandGeo.rotateY(Math.PI / 2);
    const glowSpokeFinGeo = new THREE.BoxGeometry(0.018, 0.008, 0.072);

    const innerGlow = new THREE.Mesh(innerGlowRingGeo, glowMat);
    innerGlow.position.x = sideSign * (hw * 0.66);
    spinGroup.add(innerGlow);

    const outerGlow = new THREE.Mesh(outerGlowBandGeo, glowMat);
    outerGlow.position.x = sideSign * (hw * 0.88);
    spinGroup.add(outerGlow);

    // Illuminated radial energy fins inside the barrel (matching reference wheel glow)
    for (let f = 0; f < 18; f++) {
      const a = (f / 18) * Math.PI * 2;
      const fin = new THREE.Mesh(glowSpokeFinGeo, glowMat);
      fin.position.set(
        sideSign * (hw * 0.72),
        Math.cos(a) * (beadR - 0.048),
        Math.sin(a) * (beadR - 0.048)
      );
      fin.rotation.x = -a + Math.PI * 0.5;
      spinGroup.add(fin);
    }
    disposables.push(glowMat, innerGlowRingGeo, outerGlowBandGeo, glowSpokeFinGeo);
  }

  // Curved multi-piston Brembo caliper mounted stationary on steerPivot (calShape faces -Z after rotateY(PI/2))
  const caliper = new THREE.Mesh(caliperGeo, mats.caliper);
  caliper.position.set(rotorX + sideSign * 0.012, 0.0, 0.0);
  caliper.rotation.x = wp.isFront ? 0 : Math.PI; // -Z trailing edge on front disc, +Z leading edge on rear disc
  steerPivot.add(caliper);

  const calBridge = new THREE.Mesh(bridgeGeo, mats.rimLip);
  calBridge.position.set(rotorX + sideSign * 0.014, 0.0, wp.isFront ? -0.19 : 0.19);
  steerPivot.add(calBridge);

  return { steerPivot, spinGroup };
}

export function buildRacerTagSprite(
  label: string,
  accentCss: string,
  disposables: Array<{ dispose: () => void }>
): THREE.Sprite {
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 256;
  tagCanvas.height = 64;
  const ctx = tagCanvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(13, 18, 28, 0.92)';
  ctx.beginPath();
  ctx.roundRect(16, 8, 224, 48, 12);
  ctx.fill();

  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(16, 8, 224, 48, 12);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);

  const tagTex = new THREE.CanvasTexture(tagCanvas);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({
    map: tagTex,
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.set(0, 2.08, 0);
  sprite.scale.set(2.75, 0.68, 1);
  disposables.push(tagTex, spriteMat);
  return sprite;
}

export interface RealisticDetailSpec {
  plateCode: string;
  plateY: number;
  plateZ: number;
  reflectorX: number;
  reflectorY: number;
  reflectorZ: number;
  addRainLight: boolean;
  rainLightZ: number;
  rearBadgeY: number;
  rearBadgeZ: number;
  frontWheelZ: number;
  rearWheelZ: number;
  skirtHalfWidth: number;
  doorFrontZ: number;
  doorRearZ: number;
  doorHalfX: number;
  doorYMin: number;
  doorYMax: number;
  handleY: number;
  handleZ: number;
  fuelCapX: number;
  fuelCapY: number;
  fuelCapZ: number;
  wiperY: number;
  wiperZ: number;
  towHookX: number;
  towHookY: number;
  towHookZ: number;
  showTowHook?: boolean;
  roofAntennaY?: number;
  roofAntennaZ?: number;
  maxAnisotropy?: number;
}

/**
 * Adds fine real-world automotive details that anchor visual realism from chase,
 * side, and showroom orbit angles without bloating draw-call budgets.
 */
export function addRealisticCarDetails(
  chassis: THREE.Group,
  mats: SupercarMaterials,
  disposables: Array<{ dispose: () => void }>,
  spec: RealisticDetailSpec,
  wheelSpecs: Array<{ x: number; y: number; z: number; side: number }>
): void {
  // 1. Embossed European/Alpine Rear License Plate + glossy holder + micro LED lamp bar
  const plateTex = createLicensePlateTexture(spec.plateCode, spec.maxAnisotropy ?? 4);
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.34,
    metalness: 0.28,
    envMapIntensity: 1.15,
  });
  const plateHolderGeo = new THREE.BoxGeometry(0.56, 0.148, 0.022);
  const plateGeo = new THREE.PlaneGeometry(0.52, 0.128);
  plateGeo.rotateY(Math.PI);

  const holder = new THREE.Mesh(plateHolderGeo, mats.intakeDark);
  holder.position.set(0, spec.plateY, spec.plateZ);
  chassis.add(holder);

  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, spec.plateY, spec.plateZ - 0.0125);
  chassis.add(plate);

  const plateLedGeo = new THREE.BoxGeometry(0.055, 0.008, 0.012);
  const plateLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe2e8f0,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });
  for (const lx of [-0.14, 0.14]) {
    const led = new THREE.Mesh(plateLedGeo, plateLedMat);
    led.position.set(lx, spec.plateY + 0.072, spec.plateZ - 0.008);
    chassis.add(led);
  }
  disposables.push(plateTex, plateMat, plateHolderGeo, plateGeo, plateLedGeo, plateLedMat);

  // 2. Slim crimson rear bumper reflector bars + chrome rear emblem badge
  const reflGeo = new THREE.BoxGeometry(0.24, 0.026, 0.018);
  const reflMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.55,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  for (const side of [-1, 1]) {
    const refl = new THREE.Mesh(reflGeo, reflMat);
    refl.position.set(side * spec.reflectorX, spec.reflectorY, spec.reflectorZ);
    chassis.add(refl);
  }

  const rBadgeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 16);
  rBadgeGeo.rotateX(Math.PI / 2);
  const rBadge = new THREE.Mesh(rBadgeGeo, mats.emblem);
  rBadge.position.set(0, spec.rearBadgeY, spec.rearBadgeZ);
  chassis.add(rBadge);
  disposables.push(reflGeo, reflMat, rBadgeGeo);

  // 3. F1-style center rear rain light (linked to brakeMaterial!)
  if (spec.addRainLight) {
    const f1Geo = new THREE.BoxGeometry(0.055, 0.088, 0.028);
    const f1Light = new THREE.Mesh(f1Geo, mats.brake);
    f1Light.position.set(0, 0.23, spec.rainLightZ);
    chassis.add(f1Light);
    disposables.push(f1Geo);
  }

  // 4. Full-length sculpted carbon side skirt blades + rear aero shark-fin winglets
  const skirtLen = Math.max(1.2, spec.frontWheelZ - spec.rearWheelZ - 0.86);
  const skirtCenterZ = (spec.frontWheelZ + spec.rearWheelZ) * 0.5;
  const skirtGeo = new THREE.BoxGeometry(0.11, 0.028, skirtLen);
  const finGeo = new THREE.BoxGeometry(0.022, 0.135, 0.22);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, mats.carbon);
    skirt.position.set(side * spec.skirtHalfWidth, 0.175, skirtCenterZ);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    chassis.add(skirt);

    // Subtle crisp vertical aero finlet tucked right ahead of rear tire
    const fin = new THREE.Mesh(finGeo, mats.carbon);
    fin.position.set(side * (spec.skirtHalfWidth + 0.042), 0.238, spec.rearWheelZ + 0.49);
    chassis.add(fin);
  }
  disposables.push(skirtGeo, finGeo);

  // 5. Crisp dark recessed door shutline seams + flush anodized door handles
  const doorH = spec.doorYMax - spec.doorYMin;
  const doorMidY = (spec.doorYMax + spec.doorYMin) * 0.5;
  const seamVertGeo = new THREE.BoxGeometry(0.012, doorH, 0.013);
  const seamBotGeo = new THREE.BoxGeometry(0.012, 0.012, spec.doorFrontZ - spec.doorRearZ);
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.9,
    metalness: 0.1,
  });
  const handleGeo = new THREE.BoxGeometry(0.016, 0.028, 0.17);

  for (const side of [-1, 1]) {
    const sx = side * spec.doorHalfX;
    for (const sz of [spec.doorFrontZ, spec.doorRearZ]) {
      const sv = new THREE.Mesh(seamVertGeo, seamMat);
      sv.position.set(sx, doorMidY, sz);
      chassis.add(sv);
    }
    const sb = new THREE.Mesh(seamBotGeo, seamMat);
    sb.position.set(sx, spec.doorYMin, (spec.doorFrontZ + spec.doorRearZ) * 0.5);
    chassis.add(sb);

    const handle = new THREE.Mesh(handleGeo, mats.carbon);
    handle.position.set(side * (spec.doorHalfX + 0.008), spec.handleY, spec.handleZ);
    chassis.add(handle);
  }
  disposables.push(seamVertGeo, seamBotGeo, seamMat, handleGeo);

  // 6. Machined billet aluminum fuel filler cap (right rear quarter)
  const capRingGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.012, 18);
  capRingGeo.rotateZ(Math.PI / 2);
  const capCenterGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.016, 16);
  capCenterGeo.rotateZ(Math.PI / 2);
  const capRing = new THREE.Mesh(capRingGeo, mats.intakeDark);
  capRing.position.set(spec.fuelCapX, spec.fuelCapY, spec.fuelCapZ);
  chassis.add(capRing);
  const capCenter = new THREE.Mesh(capCenterGeo, mats.emblem);
  capCenter.position.set(spec.fuelCapX + 0.002, spec.fuelCapY, spec.fuelCapZ);
  chassis.add(capCenter);
  disposables.push(capRingGeo, capCenterGeo);

  // 7. Single-blade motorsport windshield wiper resting cleanly at glass base
  const wiperArmGeo = new THREE.BoxGeometry(0.56, 0.016, 0.022);
  const wiper = new THREE.Mesh(wiperArmGeo, mats.intakeDark);
  wiper.position.set(0.08, spec.wiperY, spec.wiperZ);
  wiper.rotation.y = -0.18;
  wiper.rotation.z = 0.04;
  chassis.add(wiper);
  disposables.push(wiperArmGeo);

  // 8. Red anodized CNC front racing tow hook ring (optional so clean noses stay uncluttered)
  if (spec.showTowHook) {
    const towStemGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.08, 8);
    towStemGeo.rotateX(Math.PI / 2);
    const towRingGeo = new THREE.TorusGeometry(0.036, 0.009, 8, 18);
    towRingGeo.rotateX(Math.PI / 2);
    const towStem = new THREE.Mesh(towStemGeo, mats.centerLock);
    towStem.position.set(spec.towHookX, spec.towHookY, spec.towHookZ - 0.03);
    chassis.add(towStem);
    const towRing = new THREE.Mesh(towRingGeo, mats.centerLock);
    towRing.position.set(spec.towHookX, spec.towHookY, spec.towHookZ + 0.025);
    chassis.add(towRing);
    disposables.push(towStemGeo, towRingGeo);
  }

  // 9. Roof shark-fin telemetry antenna (for closed-roof coupes)
  if (spec.roofAntennaY !== undefined && spec.roofAntennaZ !== undefined) {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.08, 0);
    finShape.lineTo(0.09, 0);
    finShape.lineTo(-0.05, 0.068);
    finShape.lineTo(-0.08, 0.068);
    finShape.closePath();
    const antGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    antGeo.translate(0, 0, -0.011);
    antGeo.rotateY(-Math.PI / 2);
    const ant = new THREE.Mesh(antGeo, mats.carbon);
    ant.position.set(0, spec.roofAntennaY, spec.roofAntennaZ);
    chassis.add(ant);
    disposables.push(antGeo);
  }

  // 10. Mechanical lower double-wishbone suspension arms connecting wheels to chassis
  const armGeo = new THREE.BoxGeometry(0.32, 0.026, 0.042);
  for (const w of wheelSpecs) {
    for (const dz of [-0.09, 0.09]) {
      const arm = new THREE.Mesh(armGeo, mats.rimDark);
      arm.position.set(w.x - w.side * 0.22, w.y - 0.11, w.z + dz);
      arm.rotation.y = dz < 0 ? w.side * 0.24 : -w.side * 0.24;
      chassis.add(arm);
    }
  }
  disposables.push(armGeo);
}
