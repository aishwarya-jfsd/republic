import * as THREE from 'three';

export function createReceptionZone(scene) {
  const black = new THREE.MeshStandardMaterial({ color: 0x222329, metalness: 0.35, roughness: 0.48 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd3a44e, metalness: 0.55, roughness: 0.3 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x37383e, roughness: 0.84 });
  const soil = new THREE.MeshStandardMaterial({ color: 0x25211d, roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x53724d, roughness: 0.7 });
  const stem = new THREE.MeshStandardMaterial({ color: 0x53613b, roughness: 0.8 });
  const border = new THREE.MeshStandardMaterial({ color: 0xa68043, roughness: 0.65, metalness: 0.3 });
  const shapes = {
    box: new THREE.BoxGeometry(1, 1, 1),
    tube: new THREE.CylinderGeometry(1, 1, 1, 12),
    pot: new THREE.CylinderGeometry(1, 0.72, 1, 12),
    leaf: new THREE.SphereGeometry(1, 8, 6)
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
  const box = (material, pos, size, rot) => add('box', material, pos, size, rot);

  // Reception counter with a recessed gold-trimmed face.
  const dx = -5.4, dz = 2.85;
  box(black, [dx, 0.52, dz], [2.35, 0.94, 0.86]);
  box(gold, [dx, 0.12, dz], [2.4, 0.1, 0.9]);
  box(gold, [dx, 1.02, dz], [2.55, 0.1, 1.02]);
  box(black, [dx, 1.1, dz], [2.58, 0.09, 1.04]);
  box(gold, [dx, 0.6, dz + 0.435], [2.13, 0.025, 0.025]);
  for (const x of [-1.05, 1.05]) box(gold, [dx + x, 0.55, dz + 0.44], [0.035, 0.73, 0.025]);

  // Two waiting chairs face the desk.
  for (const x of [-6.35, -4.55]) {
    const z = 5.5;
    for (const ox of [-0.29, 0.29]) {
      for (const oz of [-0.25, 0.25]) box(gold, [x + ox, 0.23, z + oz], [0.07, 0.44, 0.07]);
    }
    box(black, [x, 0.43, z], [0.78, 0.1, 0.76]);
    box(fabric, [x, 0.52, z - 0.02], [0.74, 0.15, 0.7]);
    box(black, [x, 0.78, z + 0.3], [0.78, 0.58, 0.13], [0.08, 0, 0]);
    box(fabric, [x, 0.79, z + 0.23], [0.7, 0.47, 0.12], [0.08, 0, 0]);
  }

  // Potted plant with simple stems and low-poly leaves.
  const px = -7.55, pz = 3.1;
  add('pot', black, [px, 0.29, pz], [0.33, 0.55, 0.33]);
  add('tube', gold, [px, 0.54, pz], [0.34, 0.055, 0.34]);
  add('tube', soil, [px, 0.57, pz], [0.29, 0.03, 0.29]);
  add('tube', stem, [px, 0.94, pz], [0.035, 0.76, 0.035]);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const y = 0.91 + (i % 3) * 0.2;
    add('leaf', leaf, [px + Math.sin(angle) * 0.22, y, pz + Math.cos(angle) * 0.22],
      [0.13, 0.33, 0.11], [Math.cos(angle) * 0.75, 0, -Math.sin(angle) * 0.75]);
  }

  for (const x of [-8.2, -2.65]) box(border, [x, 0.009, 4.425], [0.035, 0.008, 5.55]);
  for (const z of [1.65, 7.2]) box(border, [-5.425, 0.009, z], [5.55, 0.008, 0.035]);

  for (const { shape, material, matrices } of batches.values()) {
    const object = new THREE.InstancedMesh(shapes[shape], material, matrices.length);
    matrices.forEach((matrix, i) => object.setMatrixAt(i, matrix));
    object.castShadow = material !== border;
    object.receiveShadow = true;
    scene.add(object);
  }

  function textTexture(text, width, height, font) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#edc574';
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.36),
    new THREE.MeshBasicMaterial({
      map: textTexture('REPUBLIC', 512, 128, '800 82px Arial, sans-serif'),
      transparent: true, depthWrite: false
    })
  );
  logo.position.set(dx, 0.81, dz + 0.451);
  scene.add(logo);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.47),
    new THREE.MeshBasicMaterial({
      map: textTexture('RECEPTION', 768, 128, '700 68px Arial, sans-serif'),
      transparent: true, depthWrite: false
    })
  );
  label.rotation.x = -Math.PI / 2;
  label.position.set(-5.425, 0.018, 6.82);
  scene.add(label);

  const bounds = (x1, z1, x2, z2, height) => new THREE.Box3(
    new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x2, height, z2)
  );
  return [
    bounds(-6.7, 2.32, -4.1, 3.38, 1.15),
    bounds(-8.05, 2.6, -7.05, 3.6, 1.6),
    ...[-6.35, -4.55].map((x) => bounds(x - 0.4, 5.1, x + 0.4, 5.9, 1.1))
  ];
}
