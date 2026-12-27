import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { AlpineTrack, HALF_ROAD } from './track';

export type ObstacleKind = 'rock' | 'roadblock' | 'log';

export interface TrackObstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  z: number;
  radius: number;
  t: number;
  lateralOffset: number;
  mesh: THREE.Group;
}

export interface ObstaclesBundle {
  items: TrackObstacle[];
  update: (timeSec: number) => void;
  dispose: () => void;
}

export function buildTrackObstacles(
  scene: THREE.Scene,
  track: AlpineTrack,
  textures: ProceduralTextures
): ObstaclesBundle {
  const disposables: Array<{ dispose: () => void }> = [];
  const items: TrackObstacle[] = [];

  // Shared materials & geometries for roadblock barricades only (rocks & logs removed per user request)
  const barrierBoardMat = new THREE.MeshStandardMaterial({
    map: textures.roadblock,
    roughness: 0.52,
    metalness: 0.12,
  });
  const barrierFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const boardGeo = new THREE.BoxGeometry(3.2, 0.78, 0.18);
  const legGeo = new THREE.BoxGeometry(0.16, 1.05, 0.16);
  const footGeo = new THREE.BoxGeometry(0.32, 0.14, 0.75);
  const beaconGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.18, 10);

  disposables.push(
    barrierBoardMat,
    barrierFrameMat,
    beaconMat,
    boardGeo,
    legGeo,
    footGeo,
    beaconGeo
  );

  // Curated side roadblock placements around the loop (rocks & fallen logs cleared from road)
  const layout: Array<{ t: number; lateral: number; kind: ObstacleKind }> = [
    { t: 0.085, lateral: 3.4, kind: 'roadblock' },
    { t: 0.22, lateral: -4.2, kind: 'roadblock' },
    { t: 0.36, lateral: 3.6, kind: 'roadblock' },
    { t: 0.51, lateral: -3.2, kind: 'roadblock' },
    { t: 0.665, lateral: 3.9, kind: 'roadblock' },
    { t: 0.81, lateral: -3.6, kind: 'roadblock' },
  ];

  layout.forEach((spec, idx) => {
    const sample = track.sampleAt(spec.t);
    const clampedLateral = THREE.MathUtils.clamp(
      spec.lateral,
      -(HALF_ROAD - 2.3),
      HALF_ROAD - 2.3
    );
    const x = sample.point.x + sample.right.x * clampedLateral;
    const z = sample.point.z + sample.right.z * clampedLateral;
    const y = sample.point.y;
    const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);

    const group = new THREE.Group();
    group.position.set(x, y, z);

    const radius = 1.65;
    group.rotation.y = yaw;

    const board = new THREE.Mesh(boardGeo, barrierBoardMat);
    board.position.set(0, 0.88, 0);
    board.castShadow = true;
    group.add(board);

    for (const sx of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(legGeo, barrierFrameMat);
      leg.position.set(sx, 0.54, 0);
      leg.castShadow = true;
      group.add(leg);

      const foot = new THREE.Mesh(footGeo, barrierFrameMat);
      foot.position.set(sx, 0.07, 0);
      foot.castShadow = true;
      group.add(foot);

      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(sx, 1.36, 0);
      group.add(beacon);
    }

    scene.add(group);
    items.push({
      id: idx,
      kind: spec.kind,
      x,
      y,
      z,
      radius,
      t: spec.t,
      lateralOffset: clampedLateral,
      mesh: group,
    });
  });

  return {
    items,
    update: (timeSec: number) => {
      beaconMat.emissiveIntensity = 1.15 + 1.55 * (0.5 + 0.5 * Math.sin(timeSec * 6.5));
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
