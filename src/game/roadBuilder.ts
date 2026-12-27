import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { AlpineTrack, HALF_ROAD, ROAD_WIDTH, SAMPLE_COUNT, SHOULDER_WIDTH } from './track';

/**
 * Builds a volumetric, 3D-modeled Alpine racing road:
 * - Crowned 5-column cambered asphalt slab with UV bump & roughness maps
 * - Deep engineered concrete embankment skirts descending into terrain
 * - Sculpted 3D trapezoidal red/white rumble curbs on corners
 * - Sloped gravel shoulders & stone drainage gutters
 * - True 3D profiled steel W-beam guardrails on I-beam posts + reflector cat-eyes
 * - Tapered curved roadside LED lamp poles around the circuit
 * - High-visibility hairpin chevron arrow boards
 */
export function build3DRoadMeshes(
  scene: THREE.Scene,
  track: AlpineTrack,
  textures: ProceduralTextures
): Array<{ dispose: () => void }> {
  const disposables: Array<{ dispose: () => void }> = [];
  const count = SAMPLE_COUNT;
  const totalShoulderHalf = HALF_ROAD + SHOULDER_WIDTH;

  // 1. Cambered 5-column 3D Asphalt Deck (center +0.06m crown, outer edges +0.02m)
  const cols = 5;
  const roadVerts = new Float32Array((count + 1) * cols * 3);
  const roadUvs = new Float32Array((count + 1) * cols * 2);
  const roadIndices: number[] = [];

  for (let i = 0; i <= count; i++) {
    const s = track.samples[i % count];
    const vCoord = (i / count) * (track.totalLength / 16);

    for (let j = 0; j < cols; j++) {
      const u = j / (cols - 1); // 0..1 across width
      const lat = (u * 2 - 1) * HALF_ROAD;
      // Subtle realistic road camber crown
      const crown = (1 - Math.abs(u * 2 - 1)) * 0.045;
      const vi = (i * cols + j) * 3;
      roadVerts[vi] = s.point.x + s.right.x * lat;
      roadVerts[vi + 1] = s.point.y + 0.025 + crown;
      roadVerts[vi + 2] = s.point.z + s.right.z * lat;

      const ui = (i * cols + j) * 2;
      roadUvs[ui] = u;
      roadUvs[ui + 1] = vCoord;
    }

    if (i < count) {
      for (let j = 0; j < cols - 1; j++) {
        const a = i * cols + j;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        roadIndices.push(a, b, c, b, d, c);
      }
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.BufferAttribute(roadVerts, 3));
  roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.08,
    roughnessMap: textures.asphaltRoughness,
    roughness: 0.94,
    metalness: 0.09,
    envMapIntensity: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
  disposables.push(roadGeo, roadMat);

  // 2. Volumetric 3D Roadbed Foundation (gravel shoulder + thick sloped concrete embankment skirts)
  // Cross-section from left skirt bottom (-shoulder-1.1, -0.95) up to shoulder, under asphalt, down right skirt
  const bedProfile: Array<[number, number]> = [
    [-(totalShoulderHalf + 1.15), -0.95],
    [-totalShoulderHalf, 0.0],
    [-HALF_ROAD, 0.01],
    [HALF_ROAD, 0.01],
    [totalShoulderHalf, 0.0],
    [totalShoulderHalf + 1.15, -0.95],
  ];
  const bedCols = bedProfile.length;
  const bedVerts = new Float32Array((count + 1) * bedCols * 3);
  const bedIndices: number[] = [];

  for (let i = 0; i <= count; i++) {
    const s = track.samples[i % count];
    for (let j = 0; j < bedCols; j++) {
      const [lat, dy] = bedProfile[j];
      const vi = (i * bedCols + j) * 3;
      bedVerts[vi] = s.point.x + s.right.x * lat;
      bedVerts[vi + 1] = s.point.y + dy;
      bedVerts[vi + 2] = s.point.z + s.right.z * lat;
    }
    if (i < count) {
      for (let j = 0; j < bedCols - 1; j++) {
        const a = i * bedCols + j;
        const b = a + 1;
        const c = a + bedCols;
        const d = c + 1;
        bedIndices.push(a, b, c, b, d, c);
      }
    }
  }

  const bedGeo = new THREE.BufferGeometry();
  bedGeo.setAttribute('position', new THREE.BufferAttribute(bedVerts, 3));
  bedGeo.setIndex(bedIndices);
  bedGeo.computeVertexNormals();
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x7b7568,
    bumpMap: textures.rockBump,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.02,
  });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  bedMesh.receiveShadow = true;
  bedMesh.castShadow = true;
  scene.add(bedMesh);
  disposables.push(bedGeo, bedMat);

  // 3. Raised 3D Trapezoidal Beveled Racing Rumble Curbs on Curves
  const curbPositions: number[] = [];
  const curbUvs: number[] = [];
  const curbIndices: number[] = [];
  let curbVCount = 0;

  // Cross-section along curve edge: inner ramp up to flat top then outer drop to shoulder
  const curbOffsets: Array<[number, number, number]> = [
    [HALF_ROAD - 0.18, 0.025, 0.0],
    [HALF_ROAD + 0.08, 0.13, 0.25],
    [HALF_ROAD + 0.88, 0.13, 0.78],
    [HALF_ROAD + 1.06, 0.005, 1.0],
  ];

  for (let i = 0; i < count; i++) {
    const s0 = track.samples[i];
    const s1 = track.samples[(i + 1) % count];
    if (Math.abs(s0.curvature) < 0.025) continue;

    for (const side of [-1, 1]) {
      const base = curbVCount;
      const v0 = (i % 4) * 0.25;
      const v1 = v0 + 0.25;

      for (const [lat, dy, u] of curbOffsets) {
        curbPositions.push(
          s0.point.x + s0.right.x * side * lat,
          s0.point.y + dy,
          s0.point.z + s0.right.z * side * lat
        );
        curbUvs.push(u, v0);
      }
      for (const [lat, dy, u] of curbOffsets) {
        curbPositions.push(
          s1.point.x + s1.right.x * side * lat,
          s1.point.y + dy,
          s1.point.z + s1.right.z * side * lat
        );
        curbUvs.push(u, v1);
      }

      for (let k = 0; k < 3; k++) {
        const a = base + k;
        const b = base + k + 1;
        const c = base + 4 + k;
        const d = base + 4 + k + 1;
        if (side > 0) {
          curbIndices.push(a, b, c, b, d, c);
        } else {
          curbIndices.push(a, c, b, b, c, d);
        }
      }
      curbVCount += 8;
    }
  }

  if (curbPositions.length > 0) {
    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
    curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    curbGeo.setIndex(curbIndices);
    curbGeo.computeVertexNormals();
    const curbMat = new THREE.MeshStandardMaterial({
      map: textures.curb,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.receiveShadow = true;
    curbMesh.castShadow = true;
    scene.add(curbMesh);
    disposables.push(curbGeo, curbMat);
  }

  // 4. Engineered Concrete Stone Retaining Curb / Lip along outer shoulders + Steel W-Beam Guardrails
  const postGeo = new THREE.BoxGeometry(0.18, 0.96, 0.22);
  postGeo.translate(0, 0.48, 0);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xbac4d1,
    roughness: 0.4,
    metalness: 0.74,
  });
  const reflGeo = new THREE.BoxGeometry(0.08, 0.16, 0.14);
  const reflRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const reflWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const postStep = 6;
  const postPerSide = Math.floor(count / postStep);
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPerSide * 2);
  const reflRight = new THREE.InstancedMesh(reflGeo, reflRedMat, postPerSide);
  const reflLeft = new THREE.InstancedMesh(reflGeo, reflWhiteMat, postPerSide);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  let rIdx = 0;
  let lIdx = 0;

  for (let i = 0; i < count; i += postStep) {
    const s = track.samples[i];
    const yaw = Math.atan2(s.tangent.x, s.tangent.z);
    for (const side of [-1, 1]) {
      const offset = totalShoulderHalf - 0.32;
      dummy.position.set(
        s.point.x + s.right.x * side * offset,
        s.point.y,
        s.point.z + s.right.z * side * offset
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      posts.setMatrixAt(pIdx++, dummy.matrix);

      // Mount luminous reflector cat-eye on inner rail face
      dummy.position.set(
        s.point.x + s.right.x * side * (offset - 0.19),
        s.point.y + 0.68,
        s.point.z + s.right.z * side * (offset - 0.19)
      );
      dummy.updateMatrix();
      if (side > 0) reflRight.setMatrixAt(rIdx++, dummy.matrix);
      else reflLeft.setMatrixAt(lIdx++, dummy.matrix);
    }
  }
  posts.count = pIdx;
  reflRight.count = rIdx;
  reflLeft.count = lIdx;
  for (const m of [posts, reflRight, reflLeft]) {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }
  posts.castShadow = true;
  scene.add(posts, reflRight, reflLeft);
  disposables.push(postGeo, postMat, reflGeo, reflRedMat, reflWhiteMat);

  // True 3D sculpted W-beam corrugated guardrail profile around both sides
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e4,
    roughness: 0.3,
    metalness: 0.86,
    side: THREE.DoubleSide,
  });
  const wProfile: Array<[number, number]> = [
    [0.02, 0.44],
    [-0.08, 0.52],
    [0.02, 0.62],
    [-0.08, 0.74],
    [0.02, 0.84],
  ];
  const wpCols = wProfile.length;

  for (const side of [-1, 1]) {
    const railOffset = totalShoulderHalf - 0.42;
    const verts = new Float32Array((count + 1) * wpCols * 3);
    const indices: number[] = [];

    for (let i = 0; i <= count; i++) {
      const s = track.samples[i % count];
      for (let j = 0; j < wpCols; j++) {
        const [dLat, dy] = wProfile[j];
        const lat = side * (railOffset + dLat);
        const vi = (i * wpCols + j) * 3;
        verts[vi] = s.point.x + s.right.x * lat;
        verts[vi + 1] = s.point.y + dy;
        verts[vi + 2] = s.point.z + s.right.z * lat;
      }
      if (i < count) {
        for (let j = 0; j < wpCols - 1; j++) {
          const a = i * wpCols + j;
          const b = a + 1;
          const c = a + wpCols;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }
    const railGeo = new THREE.BufferGeometry();
    railGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    railGeo.setIndex(indices);
    railGeo.computeVertexNormals();
    const railMesh = new THREE.Mesh(railGeo, railMat);
    railMesh.castShadow = true;
    railMesh.receiveShadow = true;
    scene.add(railMesh);
    disposables.push(railGeo);
  }
  disposables.push(railMat);

  // 5. Tapered 3D Highway LED Lamp Poles spaced cleanly around the track
  const lampStep = 24;
  const lampCount = Math.floor(count / lampStep);
  const poleGeo = new THREE.CylinderGeometry(0.085, 0.145, 7.6, 8);
  poleGeo.translate(0, 3.8, 0);
  const armGeo = new THREE.BoxGeometry(2.1, 0.11, 0.13);
  armGeo.translate(1.05, 7.55, 0);
  const headGeo = new THREE.BoxGeometry(0.72, 0.14, 0.34);
  headGeo.translate(1.95, 7.46, 0);
  const lensGeo = new THREE.PlaneGeometry(0.60, 0.24);
  lensGeo.rotateX(Math.PI / 2);
  lensGeo.translate(1.95, 7.38, 0);

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.82,
    roughness: 0.34,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
  const arms = new THREE.InstancedMesh(armGeo, poleMat, lampCount);
  const heads = new THREE.InstancedMesh(headGeo, poleMat, lampCount);
  const lenses = new THREE.InstancedMesh(lensGeo, lensMat, lampCount);

  let lmIdx = 0;
  for (let i = 10; i < count; i += lampStep) {
    if (lmIdx >= lampCount) break;
    const s = track.samples[i];
    // Alternate sides every couple of lamps for balanced architectural rhythm
    const side = (lmIdx % 2 === 0 ? 1 : -1);
    const offset = totalShoulderHalf + 0.35;
    const yaw = Math.atan2(s.tangent.x, s.tangent.z) + (side > 0 ? 0 : Math.PI);
    dummy.position.set(
      s.point.x + s.right.x * side * offset,
      s.point.y,
      s.point.z + s.right.z * side * offset
    );
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(lmIdx, dummy.matrix);
    arms.setMatrixAt(lmIdx, dummy.matrix);
    heads.setMatrixAt(lmIdx, dummy.matrix);
    lenses.setMatrixAt(lmIdx, dummy.matrix);
    lmIdx++;
  }
  for (const m of [poles, arms, heads, lenses]) {
    m.count = lmIdx;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }
  poles.castShadow = true;
  arms.castShadow = true;
  scene.add(poles, arms, heads, lenses);
  disposables.push(poleGeo, armGeo, headGeo, lensGeo, poleMat, lensMat);

  // 6. High-visibility Yellow Hairpin Chevron Boards on Sharp Bends
  const chevronPos: THREE.Vector3[] = [];
  const chevronYaws: number[] = [];
  for (let i = 0; i < count; i += 10) {
    const s = track.samples[i];
    if (Math.abs(s.curvature) < 0.048) continue;
    const outerSide = s.curvature > 0 ? -1 : 1;
    const offset = totalShoulderHalf + 0.25;
    chevronPos.push(
      new THREE.Vector3(
        s.point.x + s.right.x * outerSide * offset,
        s.point.y + 1.55,
        s.point.z + s.right.z * outerSide * offset
      )
    );
    chevronYaws.push(Math.atan2(-s.tangent.x, -s.tangent.z));
  }
  if (chevronPos.length > 0) {
    const boardGeo = new THREE.BoxGeometry(1.48, 0.74, 0.12);
    const boardMat = new THREE.MeshStandardMaterial({
      map: textures.chevronSign,
      roughness: 0.36,
      metalness: 0.25,
    });
    const standGeo = new THREE.CylinderGeometry(0.055, 0.068, 1.55, 6);
    standGeo.translate(0, -0.78, 0);
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.75,
      roughness: 0.42,
    });
    const boards = new THREE.InstancedMesh(boardGeo, boardMat, chevronPos.length);
    const stands = new THREE.InstancedMesh(standGeo, standMat, chevronPos.length);
    for (let i = 0; i < chevronPos.length; i++) {
      dummy.position.copy(chevronPos[i]);
      dummy.rotation.set(0, chevronYaws[i], 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      boards.setMatrixAt(i, dummy.matrix);
      stands.setMatrixAt(i, dummy.matrix);
    }
    boards.instanceMatrix.needsUpdate = true;
    stands.instanceMatrix.needsUpdate = true;
    boards.computeBoundingSphere();
    stands.computeBoundingSphere();
    boards.castShadow = true;
    scene.add(boards, stands);
    disposables.push(boardGeo, boardMat, standGeo, standMat);
  }

  return disposables;
}

/**
 * Upgraded 3D Open-Truss Start/Finish Gantry Arch with Cross-Bracing, Floodlights & Grid Brackets
 */
export function build3DFinishGantry(
  scene: THREE.Scene,
  track: AlpineTrack,
  textures: ProceduralTextures
): Array<{ dispose: () => void }> {
  const disposables: Array<{ dispose: () => void }> = [];
  const startSample = track.sampleAt(0);
  const group = new THREE.Group();
  group.position.copy(startSample.point);
  group.rotation.y = Math.atan2(startSample.tangent.x, startSample.tangent.z);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.84,
    roughness: 0.28,
  });
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.86,
    roughness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.45,
    roughness: 0.32,
  });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: textures.finishBanner,
    roughness: 0.48,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  const pillarX = HALF_ROAD + 1.55;
  const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 8.6, 10);
  const baseGeo = new THREE.BoxGeometry(1.55, 0.95, 1.55);
  const braceGeo = new THREE.BoxGeometry(0.1, 1.35, 0.1);

  for (const side of [-1, 1]) {
    // Twin truss tower legs per side
    for (const zOff of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(colGeo, steelMat);
      leg.position.set(side * pillarX, 4.3, zOff);
      leg.castShadow = true;
      group.add(leg);
    }
    // Cross-bracing rungs up the tower
    for (let y = 1.6; y <= 7.6; y += 1.4) {
      const br = new THREE.Mesh(braceGeo, trussMat);
      br.position.set(side * pillarX, y, 0);
      br.rotation.x = 0.65;
      group.add(br);
    }
    const base = new THREE.Mesh(baseGeo, accentMat);
    base.position.set(side * pillarX, 0.47, 0);
    base.castShadow = true;
    group.add(base);
  }

  // Dual overhead chord beams + cross trusses
  const span = pillarX * 2 + 1.2;
  const chordGeo = new THREE.BoxGeometry(span, 0.26, 0.24);
  for (const y of [7.55, 8.45]) {
    for (const z of [-0.42, 0.42]) {
      const chord = new THREE.Mesh(chordGeo, steelMat);
      chord.position.set(0, y, z);
      chord.castShadow = true;
      group.add(chord);
    }
  }
  const webGeo = new THREE.BoxGeometry(0.12, 1.0, 0.12);
  for (let x = -pillarX + 0.5; x <= pillarX - 0.5; x += 2.2) {
    const w = new THREE.Mesh(webGeo, trussMat);
    w.position.set(x, 8.0, 0.42);
    w.rotation.z = 0.42;
    group.add(w);
    const w2 = new THREE.Mesh(webGeo, trussMat);
    w2.position.set(x, 8.0, -0.42);
    w2.rotation.z = -0.42;
    group.add(w2);
  }

  // Overhead Start Signal Light Pods
  const podGeo = new THREE.BoxGeometry(0.68, 0.46, 0.34);
  const bulbGeo = new THREE.CircleGeometry(0.13, 12);
  for (const lx of [-4.2, -1.4, 1.4, 4.2]) {
    const pod = new THREE.Mesh(podGeo, steelMat);
    pod.position.set(lx, 8.1, -0.62);
    group.add(pod);
    const bulb = new THREE.Mesh(bulbGeo, lightMat);
    bulb.position.set(lx, 8.1, -0.80);
    bulb.rotation.y = Math.PI;
    group.add(bulb);
  }

  const bannerGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 0.8, 2.35);
  bannerMat.side = THREE.FrontSide;
  const bannerFront = new THREE.Mesh(bannerGeo, bannerMat);
  bannerFront.position.set(0, 6.72, 0.08);
  group.add(bannerFront);
  const bannerBack = new THREE.Mesh(bannerGeo, bannerMat);
  bannerBack.position.set(0, 6.72, -0.08);
  bannerBack.rotation.y = Math.PI;
  group.add(bannerBack);

  // Checkered Finish Line Strip
  const lineCanvas = document.createElement('canvas');
  lineCanvas.width = 512;
  lineCanvas.height = 64;
  const ctx = lineCanvas.getContext('2d')!;
  const sq = 32;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(c * sq, r * sq, sq, sq);
    }
  }
  const lineTex = new THREE.CanvasTexture(lineCanvas);
  lineTex.colorSpace = THREE.SRGBColorSpace;
  const lineGeo = new THREE.PlaneGeometry(ROAD_WIDTH - 0.5, 2.4);
  lineGeo.rotateX(-Math.PI / 2);
  const lineMat = new THREE.MeshStandardMaterial({
    map: lineTex,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const finishStrip = new THREE.Mesh(lineGeo, lineMat);
  finishStrip.position.set(0, 0.082, 0);
  finishStrip.receiveShadow = true;
  group.add(finishStrip);

  scene.add(group);
  disposables.push(
    steelMat,
    trussMat,
    accentMat,
    lightMat,
    bannerMat,
    colGeo,
    baseGeo,
    braceGeo,
    chordGeo,
    webGeo,
    podGeo,
    bulbGeo,
    bannerGeo,
    lineTex,
    lineGeo,
    lineMat
  );
  return disposables;
}
