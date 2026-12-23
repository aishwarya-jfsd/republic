import * as THREE from 'three';

export function createCardioZone(scene) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x26282d, metalness: 0.6, roughness: 0.42 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd3a44e, metalness: 0.55, roughness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.88 });
  const screen = new THREE.MeshStandardMaterial({
    color: 0x315753, emissive: 0x69ad91, emissiveIntensity: 0.35, roughness: 0.35
  });
  const marking = new THREE.MeshStandardMaterial({ color: 0xa68043, roughness: 0.65, metalness: 0.3 });
  const shapes = {
    box: new THREE.BoxGeometry(1, 1, 1),
    tube: new THREE.CylinderGeometry(1, 1, 1, 12)
  };
  const batches = new Map();

  function add(shape, material, position, scale, rotation = [0, 0, 0]) {
    const key = shape + ':' + material.uuid;
    if (!batches.has(key)) batches.set(key, { shape, material, matrices: [] });
    const transform = new THREE.Object3D();
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }
  const box = (mat, pos, size, rot) => add('box', mat, pos, size, rot);
  const tube = (mat, pos, radius, length, rot) => add('tube', mat, pos, [radius, length, radius], rot);
  const alongX = [0, 0, Math.PI / 2];

  for (const x of [-6.85, -4.25]) {
    const z = -4.8;
    // Treadmill deck, running belt and side rails.
    box(frame, [x, 0.17, z], [1.22, 0.22, 2.65]);
    box(rubber, [x, 0.295, z + 0.1], [0.89, 0.045, 2.3]);
    for (const dx of [-0.54, 0.54]) {
      box(gold, [x + dx, 0.29, z], [0.055, 0.035, 2.55]);
      box(frame, [x + dx, 0.87, z - 0.98], [0.11, 1.25, 0.12], [-0.1, 0, 0]);
      box(rubber, [x + dx, 1.1, z - 0.55], [0.1, 0.1, 0.88]);
    }
    box(frame, [x, 1.48, z - 1.03], [1.27, 0.16, 0.43], [-0.22, 0, 0]);
    box(screen, [x, 1.57, z - 1.04], [0.65, 0.025, 0.27], [-0.22, 0, 0]);
    for (const dz of [-1.1, 1.1]) box(rubber, [x, 0.055, z + dz], [1.1, 0.1, 0.2]);
  }

  for (const x of [-6.85, -4.25]) {
    const z = -1.45;
    // Exercise bike stabilizers, flywheel, seat and console.
    box(frame, [x, 0.14, z], [0.18, 0.18, 1.48]);
    for (const dz of [-0.63, 0.63]) {
      box(frame, [x, 0.11, z + dz], [0.86, 0.14, 0.17]);
      box(rubber, [x, 0.045, z + dz], [0.9, 0.08, 0.2]);
    }
    tube(frame, [x, 0.52, z - 0.19], 0.34, 0.24, alongX);
    for (const dx of [-0.13, 0.13]) {
      tube(gold, [x + dx, 0.52, z - 0.19], 0.21, 0.025, alongX);
      tube(rubber, [x + dx * 1.13, 0.52, z - 0.19], 0.13, 0.025, alongX);
    }
    box(frame, [x, 0.67, z + 0.3], [0.13, 0.68, 0.13], [0.2, 0, 0]);
    box(rubber, [x, 1.03, z + 0.38], [0.38, 0.13, 0.46]);
    box(frame, [x, 0.82, z - 0.49], [0.12, 1.04, 0.12], [-0.13, 0, 0]);
    tube(rubber, [x, 1.35, z - 0.55], 0.055, 0.76, alongX);
    box(frame, [x, 1.39, z - 0.55], [0.32, 0.1, 0.24]);
    box(screen, [x, 1.45, z - 0.55], [0.24, 0.018, 0.17]);
    tube(gold, [x, 0.47, z + 0.16], 0.07, 0.58, alongX);
    for (const dx of [-0.32, 0.32]) box(rubber, [x + dx, 0.47, z + 0.16], [0.16, 0.07, 0.26]);
  }

  for (const x of [-8.2, -2.65]) box(marking, [x, 0.009, -2.85], [0.035, 0.008, 7.9]);
  for (const z of [-6.8, 1.1]) box(marking, [-5.425, 0.009, z], [5.55, 0.008, 0.035]);

  for (const { shape, material, matrices } of batches.values()) {
    const mesh = new THREE.InstancedMesh(shapes[shape], material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.castShadow = material !== marking && material !== screen;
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
  ctx.fillText('CARDIO ZONE', 384, 64);
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.47),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  sign.rotation.x = -Math.PI / 2;
  sign.position.set(-5.425, 0.018, 0.72);
  scene.add(sign);

  const bounds = [];
  for (const x of [-6.85, -4.25]) {
    bounds.push(new THREE.Box3(
      new THREE.Vector3(x - 0.65, 0, -6.15),
      new THREE.Vector3(x + 0.65, 1.65, -3.45)
    ));
    bounds.push(new THREE.Box3(
      new THREE.Vector3(x - 0.5, 0, -2.2),
      new THREE.Vector3(x + 0.5, 1.5, -0.7)
    ));
  }
  return bounds;
}
