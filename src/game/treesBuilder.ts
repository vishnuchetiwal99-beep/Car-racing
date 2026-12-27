import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { AlpineTrack, HALF_ROAD, SHOULDER_WIDTH } from './track';

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
  tint: THREE.Color;
}

/**
 * Generates procedural white Silver Birch bark with realistic dark horizontal lenticel dashes
 */
function createBirchBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 34;
    const h = 2 + Math.random() * 5;
    ctx.fillStyle = Math.random() > 0.35 ? '#1f2937' : '#4b5563';
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Populates the Alpine valley with 6 distinct high-quality composite 3D tree species
 * plus lush shrubs, wildflowers, and granite boulder outcrops using efficient InstancedMesh calls:
 *  1. Alpine Spruce / Pine (4 staggered dual-tone emerald tiers)
 *  2. Golden Autumn Maple / Larch (flared trunk + branched arms + multi-cluster amber/crimson crown)
 *  3. Broadleaf Oak / Beech (gnarled thick trunk + 3 limbs + 4-lobe rounded lush green canopy)
 *  4. Silver Birch (white striped bark + forked twin slender trunks + airy golden-lime puffs)
 *  5. Italian / Alpine Cypress (tall dramatic columnar spire silhouette)
 *  6. Pink Cherry / Blossom Tree (curved limbs + soft pastel pink/cream blossom clusters)
 */
export function buildDiverseAlpineForest(
  scene: THREE.Scene,
  track: AlpineTrack,
  textures: ProceduralTextures,
  heightAt: (x: number, z: number) => number
): Array<{ dispose: () => void }> {
  const disposables: Array<{ dispose: () => void }> = [];
  const dummy = new THREE.Object3D();

  const birchBarkTex = createBirchBarkTexture();
  disposables.push(birchBarkTex);

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    roughness: 0.94,
    metalness: 0.0,
  });
  const birchBarkMat = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
    flatShading: true,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
    flatShading: true,
  });
  disposables.push(barkMat, birchBarkMat, foliageMat, blossomMat);

  // Scatter non-overlapping placements sorted into 6 distinct species buckets
  const pineList: TreePlacement[] = [];
  const mapleList: TreePlacement[] = [];
  const oakList: TreePlacement[] = [];
  const birchList: TreePlacement[] = [];
  const cypressList: TreePlacement[] = [];
  const blossomList: TreePlacement[] = [];

  const minRoadDist = HALF_ROAD + SHOULDER_WIDTH + 4.4;
  const maxTotalTrees = 940;

  const pinePalette = [0x1c5938, 0x246b42, 0x2b7a48, 0x184b30, 0x33824d];
  const maplePalette = [0xd97706, 0xea580c, 0xc2410c, 0xf59e0b, 0xb91c1c];
  const oakPalette = [0x2e7d32, 0x3e8e3d, 0x4b993a, 0x25692b];
  const birchPalette = [0x84cc16, 0xa3e635, 0x65a30d, 0xca8a04];
  const cypressPalette = [0x1e4d32, 0x275d3b, 0x163b26];
  const blossomPalette = [0xf472b6, 0xf9a8d4, 0xfbcfe8, 0xfb7185];

  let placed = 0;
  let attempts = 0;
  while (placed < maxTotalTrees && attempts < 7500) {
    attempts++;
    const angle = Math.random() * Math.PI * 2;
    const radius = 22 + Math.pow(Math.random(), 0.72) * 475;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    // Keep out of Alpine lake
    const lakeDx = x + 150;
    const lakeDz = z - 20;
    const lakeDist = Math.sqrt(lakeDx * lakeDx + lakeDz * lakeDz);
    if (lakeDist < 74) continue;

    const { dist } = track.nearestRoadDistance(x, z);
    if (dist < minRoadDist) continue;

    const y = heightAt(x, z);
    if (y > 46 || y < 0.35) continue;

    const scale = 0.82 + Math.random() * 0.56;
    const rot = Math.random() * Math.PI * 2;

    // Natural biome clustering: blossoms near lake & lower meadows, cypress lining roadside,
    // pines dominant on higher slopes, maples/oaks/birch across mid-valley!
    const nearLake = lakeDist < 125;
    const nearRoad = dist < minRoadDist + 16;
    const roll = Math.random();

    if (nearLake && roll < 0.28 && blossomList.length < 70) {
      blossomList.push({
        x, y, z, scale: scale * 0.92, rot,
        tint: new THREE.Color(blossomPalette[Math.floor(Math.random() * blossomPalette.length)]),
      });
    } else if (nearRoad && y < 14 && roll < 0.22 && cypressList.length < 95) {
      cypressList.push({
        x, y, z, scale: scale * 1.05, rot,
        tint: new THREE.Color(cypressPalette[Math.floor(Math.random() * cypressPalette.length)]),
      });
    } else if (y > 22 || roll < 0.38) {
      if (pineList.length < 360) {
        pineList.push({
          x, y, z, scale, rot,
          tint: new THREE.Color(pinePalette[Math.floor(Math.random() * pinePalette.length)]),
        });
      } else continue;
    } else if (roll < 0.56 && mapleList.length < 165) {
      mapleList.push({
        x, y, z, scale: scale * 0.96, rot,
        tint: new THREE.Color(maplePalette[Math.floor(Math.random() * maplePalette.length)]),
      });
    } else if (roll < 0.74 && oakList.length < 155) {
      oakList.push({
        x, y, z, scale: scale * 1.0, rot,
        tint: new THREE.Color(oakPalette[Math.floor(Math.random() * oakPalette.length)]),
      });
    } else if (roll < 0.89 && birchList.length < 110) {
      birchList.push({
        x, y, z, scale: scale * 0.95, rot,
        tint: new THREE.Color(birchPalette[Math.floor(Math.random() * birchPalette.length)]),
      });
    } else if (blossomList.length < 70) {
      blossomList.push({
        x, y, z, scale: scale * 0.92, rot,
        tint: new THREE.Color(blossomPalette[Math.floor(Math.random() * blossomPalette.length)]),
      });
    } else {
      pineList.push({
        x, y, z, scale, rot,
        tint: new THREE.Color(pinePalette[Math.floor(Math.random() * pinePalette.length)]),
      });
    }
    placed++;
  }

  // Helper to instantiate multi-part composite species
  const spawnPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    list: TreePlacement[],
    tintMult?: number
  ) => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const c = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      dummy.position.set(p.x, p.y - 0.14, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (tintMult !== undefined) {
        c.copy(p.tint).multiplyScalar(tintMult);
        mesh.setColorAt(i, c);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    disposables.push(geo);
  };

  // --- SPECIES 1: Alpine Spruce / Pine (4 staggered emerald tiers) ---
  if (pineList.length > 0) {
    const pTrunk = new THREE.CylinderGeometry(0.28, 0.56, 3.8, 7);
    pTrunk.translate(0, 1.9, 0);
    const pT1 = new THREE.ConeGeometry(3.0, 4.0, 9);
    pT1.translate(0, 3.9, 0);
    const pT2 = new THREE.ConeGeometry(2.45, 3.8, 9);
    pT2.translate(0, 6.0, 0);
    const pT3 = new THREE.ConeGeometry(1.85, 3.4, 9);
    pT3.translate(0, 8.0, 0);
    const pT4 = new THREE.ConeGeometry(1.15, 3.0, 8);
    pT4.translate(0, 9.9, 0);

    spawnPart(pTrunk, barkMat, pineList);
    spawnPart(pT1, foliageMat, pineList, 0.78);
    spawnPart(pT2, foliageMat, pineList, 0.96);
    spawnPart(pT3, foliageMat, pineList, 1.12);
    spawnPart(pT4, foliageMat, pineList, 1.26);
  }

  // --- SPECIES 2: Golden Autumn Maple / Larch (branched + multi-cluster warm crown) ---
  if (mapleList.length > 0) {
    const mTrunk = new THREE.CylinderGeometry(0.32, 0.58, 4.5, 7);
    mTrunk.translate(0, 2.25, 0);
    const mBranch = new THREE.CylinderGeometry(0.14, 0.24, 2.4, 6);
    mBranch.rotateZ(0.65);
    mBranch.translate(-0.75, 4.1, 0);
    const mBranch2 = new THREE.CylinderGeometry(0.14, 0.24, 2.2, 6);
    mBranch2.rotateZ(-0.58);
    mBranch2.translate(0.7, 4.25, 0.2);

    const mC1 = new THREE.IcosahedronGeometry(2.4, 1);
    mC1.scale(1.15, 0.85, 1.05);
    mC1.translate(0, 6.1, 0);
    const mC2 = new THREE.IcosahedronGeometry(1.75, 1);
    mC2.translate(-1.35, 5.2, 0.45);
    const mC3 = new THREE.IcosahedronGeometry(1.65, 1);
    mC3.translate(1.3, 5.35, -0.4);
    const mC4 = new THREE.IcosahedronGeometry(1.4, 1);
    mC4.translate(0.15, 7.35, 0.2);

    spawnPart(mTrunk, barkMat, mapleList);
    spawnPart(mBranch, barkMat, mapleList);
    spawnPart(mBranch2, barkMat, mapleList);
    spawnPart(mC1, foliageMat, mapleList, 0.94);
    spawnPart(mC2, foliageMat, mapleList, 0.84);
    spawnPart(mC3, foliageMat, mapleList, 1.08);
    spawnPart(mC4, foliageMat, mapleList, 1.18);
  }

  // --- SPECIES 3: Broadleaf Oak / Alpine Beech (thick wide trunk + lush 4-lobe canopy) ---
  if (oakList.length > 0) {
    const oTrunk = new THREE.CylinderGeometry(0.45, 0.78, 4.2, 8);
    oTrunk.translate(0, 2.1, 0);
    const oLimb = new THREE.CylinderGeometry(0.2, 0.34, 2.6, 6);
    oLimb.rotateZ(0.72);
    oLimb.translate(-1.05, 3.85, 0.15);

    const oC1 = new THREE.DodecahedronGeometry(2.85, 1);
    oC1.scale(1.22, 0.82, 1.15);
    oC1.translate(0, 5.7, 0);
    const oC2 = new THREE.DodecahedronGeometry(2.05, 1);
    oC2.translate(-1.95, 5.1, 0.3);
    const oC3 = new THREE.DodecahedronGeometry(1.95, 1);
    oC3.translate(1.75, 5.2, -0.65);
    const oC4 = new THREE.DodecahedronGeometry(1.65, 1);
    oC4.translate(0.35, 6.9, 0.75);

    spawnPart(oTrunk, barkMat, oakList);
    spawnPart(oLimb, barkMat, oakList);
    spawnPart(oC1, foliageMat, oakList, 0.86);
    spawnPart(oC2, foliageMat, oakList, 0.98);
    spawnPart(oC3, foliageMat, oakList, 1.08);
    spawnPart(oC4, foliageMat, oakList, 1.18);
  }

  // --- SPECIES 4: Silver Birch (tall slender white-barked twin trunks + airy bright crown) ---
  if (birchList.length > 0) {
    const bTrunk1 = new THREE.CylinderGeometry(0.14, 0.28, 7.2, 7);
    bTrunk1.rotateZ(0.05);
    bTrunk1.translate(-0.18, 3.6, 0);
    const bTrunk2 = new THREE.CylinderGeometry(0.11, 0.22, 6.2, 7);
    bTrunk2.rotateZ(-0.08);
    bTrunk2.translate(0.24, 3.1, 0.12);

    const bC1 = new THREE.IcosahedronGeometry(1.55, 1);
    bC1.scale(0.95, 1.35, 0.95);
    bC1.translate(-0.25, 7.4, 0);
    const bC2 = new THREE.IcosahedronGeometry(1.25, 1);
    bC2.scale(0.95, 1.25, 0.95);
    bC2.translate(0.85, 6.3, 0.35);
    const bC3 = new THREE.IcosahedronGeometry(1.2, 1);
    bC3.translate(-1.05, 5.9, -0.35);

    spawnPart(bTrunk1, birchBarkMat, birchList);
    spawnPart(bTrunk2, birchBarkMat, birchList);
    spawnPart(bC1, foliageMat, birchList, 1.05);
    spawnPart(bC2, foliageMat, birchList, 0.92);
    spawnPart(bC3, foliageMat, birchList, 1.15);
  }

  // --- SPECIES 5: Mediterranean / Italian Cypress (tall dramatic columnar spire!) ---
  if (cypressList.length > 0) {
    const cTrunk = new THREE.CylinderGeometry(0.20, 0.34, 3.2, 6);
    cTrunk.translate(0, 1.6, 0);
    const cLow = new THREE.CylinderGeometry(0.92, 0.72, 4.4, 9);
    cLow.translate(0, 4.2, 0);
    const cMid = new THREE.CylinderGeometry(0.84, 1.05, 4.6, 9);
    cMid.translate(0, 7.6, 0);
    const cTop = new THREE.ConeGeometry(0.86, 4.2, 9);
    cTop.translate(0, 11.4, 0);

    spawnPart(cTrunk, barkMat, cypressList);
    spawnPart(cLow, foliageMat, cypressList, 0.78);
    spawnPart(cMid, foliageMat, cypressList, 0.96);
    spawnPart(cTop, foliageMat, cypressList, 1.12);
  }

  // --- SPECIES 6: Pink Cherry / Alpine Blossom Tree (curved limbs + soft pink puffs) ---
  if (blossomList.length > 0) {
    const sTrunk = new THREE.CylinderGeometry(0.26, 0.48, 3.8, 7);
    sTrunk.rotateZ(-0.08);
    sTrunk.translate(0, 1.9, 0);
    const sLimb1 = new THREE.CylinderGeometry(0.12, 0.2, 2.3, 6);
    sLimb1.rotateZ(0.75);
    sLimb1.translate(-0.75, 3.6, 0);
    const sLimb2 = new THREE.CylinderGeometry(0.12, 0.2, 2.1, 6);
    sLimb2.rotateZ(-0.68);
    sLimb2.translate(0.72, 3.7, -0.2);

    const sC1 = new THREE.DodecahedronGeometry(2.15, 1);
    sC1.scale(1.28, 0.76, 1.18);
    sC1.translate(0, 5.15, 0);
    const sC2 = new THREE.DodecahedronGeometry(1.55, 1);
    sC2.scale(1.15, 0.72, 1.1);
    sC2.translate(-1.55, 4.55, 0.35);
    const sC3 = new THREE.DodecahedronGeometry(1.45, 1);
    sC3.scale(1.1, 0.75, 1.1);
    sC3.translate(1.45, 4.65, -0.4);
    const sC4 = new THREE.DodecahedronGeometry(1.3, 1);
    sC4.translate(0.1, 6.05, 0.25);

    spawnPart(sTrunk, barkMat, blossomList);
    spawnPart(sLimb1, barkMat, blossomList);
    spawnPart(sLimb2, barkMat, blossomList);
    spawnPart(sC1, blossomMat, blossomList, 0.96);
    spawnPart(sC2, blossomMat, blossomList, 1.05);
    spawnPart(sC3, blossomMat, blossomList, 0.92);
    spawnPart(sC4, blossomMat, blossomList, 1.1);
  }

  // --- Lush Meadow Shrubs ---
  const shrubCount = 300;
  const shrubGeo = new THREE.DodecahedronGeometry(1.1, 1);
  shrubGeo.translate(0, 0.55, 0);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    flatShading: true,
  });
  const shrubMesh = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
  const shrubColors = [0x3b8a3e, 0x529e44, 0x2f7539, 0x6ea644];

  let sPlaced = 0;
  let sTries = 0;
  while (sPlaced < shrubCount && sTries < 2200) {
    sTries++;
    const angle = Math.random() * Math.PI * 2;
    const radius = 20 + Math.random() * 340;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const { dist } = track.nearestRoadDistance(x, z);
    if (dist < HALF_ROAD + SHOULDER_WIDTH + 1.8) continue;
    const y = heightAt(x, z);
    if (y < 0.4 || y > 32) continue;

    dummy.position.set(x, y - 0.1, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(0.8 + Math.random() * 1.1, 0.6 + Math.random() * 0.7, 0.8 + Math.random() * 1.1);
    dummy.updateMatrix();
    shrubMesh.setMatrixAt(sPlaced, dummy.matrix);
    shrubMesh.setColorAt(
      sPlaced,
      new THREE.Color(shrubColors[Math.floor(Math.random() * shrubColors.length)])
    );
    sPlaced++;
  }
  shrubMesh.count = sPlaced;
  shrubMesh.instanceMatrix.needsUpdate = true;
  if (shrubMesh.instanceColor) shrubMesh.instanceColor.needsUpdate = true;
  shrubMesh.computeBoundingSphere();
  shrubMesh.castShadow = true;
  shrubMesh.receiveShadow = true;
  scene.add(shrubMesh);
  disposables.push(shrubGeo, shrubMat);

  // --- Roadside Alpine Wildflower Clusters ---
  const flowerCount = 260;
  const flowerGeo = new THREE.DodecahedronGeometry(0.45, 0);
  flowerGeo.scale(1.4, 0.6, 1.4);
  flowerGeo.translate(0, 0.25, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    flatShading: true,
  });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerColors = [0xfacc15, 0xf8fafc, 0xc084fc, 0xfb7185, 0x38bdf8];

  let fPlaced = 0;
  let fTries = 0;
  while (fPlaced < flowerCount && fTries < 1600) {
    fTries++;
    const s = track.samples[Math.floor(Math.random() * track.samples.length)];
    const side = Math.random() > 0.5 ? 1 : -1;
    const lat = HALF_ROAD + SHOULDER_WIDTH + 2.2 + Math.random() * 16;
    const x = s.point.x + s.right.x * side * lat;
    const z = s.point.z + s.right.z * side * lat;
    const y = heightAt(x, z);
    if (y < 0.5 || y > 28) continue;

    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + Math.random() * 0.9);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fPlaced, dummy.matrix);
    flowerMesh.setColorAt(
      fPlaced,
      new THREE.Color(flowerColors[Math.floor(Math.random() * flowerColors.length)])
    );
    fPlaced++;
  }
  flowerMesh.count = fPlaced;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.computeBoundingSphere();
  flowerMesh.receiveShadow = true;
  scene.add(flowerMesh);
  disposables.push(flowerGeo, flowerMat);

  // --- Scenic Granite Outcrop Boulders along meadows & rocky foothills ---
  const rockCount = 120;
  const rockGeo = new THREE.DodecahedronGeometry(2.2, 1);
  rockGeo.translate(0, 0.9, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    bumpMap: textures.rockBump,
    bumpScale: 0.25,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const rockTints = [0x6e7782, 0x808994, 0x5d6670, 0x767a73];

  let rPlaced = 0;
  let rTries = 0;
  while (rPlaced < rockCount && rTries < 1200) {
    rTries++;
    const angle = Math.random() * Math.PI * 2;
    const radius = 35 + Math.random() * 380;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const { dist } = track.nearestRoadDistance(x, z);
    if (dist < HALF_ROAD + SHOULDER_WIDTH + 6) continue;
    const y = heightAt(x, z);
    if (y < 0.5 || y > 62) continue;

    dummy.position.set(x, y - 0.5, z);
    dummy.rotation.set(Math.random() * 0.4, Math.random() * Math.PI * 2, Math.random() * 0.4);
    dummy.scale.set(0.75 + Math.random() * 1.45, 0.55 + Math.random() * 0.95, 0.75 + Math.random() * 1.45);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(rPlaced, dummy.matrix);
    rockMesh.setColorAt(
      rPlaced,
      new THREE.Color(rockTints[Math.floor(Math.random() * rockTints.length)])
    );
    rPlaced++;
  }
  rockMesh.count = rPlaced;
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.computeBoundingSphere();
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  scene.add(rockMesh);
  disposables.push(rockGeo, rockMat);

  return disposables;
}
