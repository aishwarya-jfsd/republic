import * as THREE from 'three';

// All dimensions are in metres. The equipment is static and batched by material.
export function createStrengthZone(scene) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x26282d, metalness: 0.65, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd3a44e, metalness: 0.55, roughness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.87 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x303137, roughness: 0.72 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xbfc1c5, metalness: 0.75, roughness: 0.25 });
  const marking = new THREE.MeshStandardMaterial({ color: 0xa68043, roughness: 0.65, metalness: 0.3 });
  const geometries = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 12),
    hex: new THREE.CylinderGeometry(1, 1, 1, 6)
  };
  const batches = new Map();

  function piece(shape, material, position, scale, rotation = [0, 0, 0]) {
    const key = shape + ':' + material.uuid;
    if (!batches.has(key)) batches.set(key, { shape, material, matrices: [] });
    const transform = new THREE.Object3D();
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }
  const box = (mat, pos, size, rot) => piece('box', mat, pos, size, rot);
  const tube = (mat, pos, radius, length, rot) =>
    piece('cylinder', mat, pos, [radius, length, radius], rot);
  const alongX = [0, 0, Math.PI / 2];
  const alongZ = [Math.PI / 2, 0, 0];

  // Bench, facing the rear wall.
  const bx = 4.15, bz = -1.35;
  for (const dz of [-0.92, 0.92]) {
    box(steel, [bx, 0.13, bz + dz], [0.95, 0.14, 0.19]);
    for (const dx of [-0.4, 0.4]) box(rubber, [bx + dx, 0.065, bz + dz], [0.18, 0.12, 0.24]);
    box(steel, [bx, 0.41, bz + dz], [0.15, 0.48, 0.15]);
    box(gold, [bx, 0.61, bz + dz], [0.21, 0.07, 0.2]);
  }
  box(steel, [bx, 0.59, bz], [0.19, 0.15, 2.35]);
  box(pad, [bx, 0.75, bz - 0.42], [0.66, 0.19, 1.38]);
  box(pad, [bx, 0.75, bz + 0.66], [0.61, 0.19, 0.65]);
  box(gold, [bx, 0.66, bz - 0.42], [0.67, 0.025, 1.38]);

  // Two-tier dumbbell rack. Handles run across the shelves.
  const rx = 7.25, rz = -1.55;
  for (const dz of [-1.65, 1.65]) {
    box(steel, [rx, 0.12, rz + dz], [1.05, 0.15, 0.22]);
    box(rubber, [rx, 0.055, rz + dz], [1.1, 0.1, 0.25]);
    box(steel, [rx + 0.18, 0.82, rz + dz], [0.14, 1.4, 0.15]);
  }
  for (const y of [0.65, 1.35]) {
    box(steel, [rx, y, rz], [0.84, 0.12, 3.55]);
    box(gold, [rx - 0.42, y + 0.03, rz], [0.035, 0.07, 3.55]);
    for (let i = 0; i < 5; i++) {
      const z = rz + (i - 2) * 0.65;
      const r = 0.145 + i * 0.012;
      tube(chrome, [rx, y + r + 0.06, z], 0.038, 0.58, alongX);
      for (const dx of [-0.29, 0.29]) {
        piece('hex', rubber, [rx + dx, y + r + 0.06, z], [r, 0.18, r], alongX);
        tube(gold, [rx + dx + Math.sign(dx) * 0.095, y + r + 0.06, z], 0.055, 0.025, alongX);
      }
    }
  }

  // Barbell stand with J-hooks and a loaded bar.
  const sx = 4.85, sz = -5.45;
  for (const dx of [-0.72, 0.72]) {
    box(steel, [sx + dx, 0.13, sz], [0.2, 0.17, 1.3]);
    for (const dz of [-0.53, 0.53]) box(rubber, [sx + dx, 0.065, sz + dz], [0.24, 0.12, 0.22]);
    box(steel, [sx + dx, 1.2, sz - 0.22], [0.16, 2.2, 0.17]);
    box(gold, [sx + dx, 1.61, sz - 0.05], [0.2, 0.1, 0.38]);
    box(gold, [sx + dx, 1.69, sz + 0.12], [0.2, 0.16, 0.06]);
  }
  box(steel, [sx, 0.36, sz - 0.22], [1.55, 0.14, 0.15]);
  tube(chrome, [sx, 1.74, sz + 0.01], 0.045, 2.75, alongX);
  for (const side of [-1, 1]) {
    tube(rubber, [sx + side * 1.03, 1.74, sz + 0.01], 0.33, 0.18, alongX);
    tube(gold, [sx + side * 1.13, 1.74, sz + 0.01], 0.12, 0.035, alongX);
  }

  // Floor border and a label facing the open center of the room.
  for (const x of [2.65, 8.2]) box(marking, [x, 0.009, -2.85], [0.035, 0.008, 7.9]);
  for (const z of [-6.8, 1.1]) box(marking, [5.425, 0.009, z], [5.55, 0.008, 0.035]);

  for (const { shape, material, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometries[shape], material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.castShadow = material !== marking;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const label = document.createElement('canvas');
  label.width = 768;
  label.height = 128;
  const ctx = label.getContext('2d');
  ctx.fillStyle = '#d3a44e';
  ctx.font = '700 68px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STRENGTH ZONE', 384, 64);
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.47),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  sign.rotation.x = -Math.PI / 2;
  sign.position.set(5.425, 0.018, 0.72);
  scene.add(sign);

  // Footprints include the protruding feet and bar ends.
  return [
    new THREE.Box3(new THREE.Vector3(3.65, 0, -2.55), new THREE.Vector3(4.65, 0.85, -0.15)),
    new THREE.Box3(new THREE.Vector3(6.7, 0, -3.35), new THREE.Vector3(7.8, 1.75, 0.25)),
    new THREE.Box3(new THREE.Vector3(3.45, 0, -6.1), new THREE.Vector3(6.25, 2.35, -4.8))
  ];
}
