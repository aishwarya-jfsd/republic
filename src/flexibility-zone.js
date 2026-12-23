import * as THREE from 'three';

export function createFlexibilityZone(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x424047, roughness: 0.92 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd3a44e, metalness: 0.55, roughness: 0.3 });
  const border = new THREE.MeshStandardMaterial({ color: 0xa68043, metalness: 0.3, roughness: 0.65 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x26282d, metalness: 0.65, roughness: 0.4 });
  const ballMaterial = new THREE.MeshStandardMaterial({ color: 0x786346, metalness: 0.18, roughness: 0.48 });

  function mesh(geometry, material, position, shadow = false) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(...position);
    object.castShadow = shadow;
    object.receiveShadow = true;
    scene.add(object);
    return object;
  }
  function box(size, position, material) {
    return mesh(new THREE.BoxGeometry(...size), material, position);
  }

  // Thin, walkable mats with stitched end markings.
  for (const x of [3.65, 5.05]) {
    box([0.85, 0.025, 2.05], [x, 0.015, 4.25], mat);
    for (const dz of [-0.86, 0.86]) {
      box([0.72, 0.004, 0.018], [x, 0.03, 4.25 + dz], border);
    }
  }

  const bounds = [];
  const sphere = new THREE.SphereGeometry(1, 20, 12);
  const ring = new THREE.TorusGeometry(1, 0.009, 4, 32);
  for (const [z, radius] of [[3.25, 0.48], [5.18, 0.55]]) {
    const ball = mesh(sphere, ballMaterial, [7.12, radius, z], true);
    ball.scale.setScalar(radius);
    // A few narrow molded ribs give the balls a recognizable surface.
    for (const latitude of [-0.45, 0, 0.45]) {
      const rib = mesh(ring, gold, [7.12, radius + radius * latitude, z]);
      const r = radius * Math.sqrt(1 - latitude * latitude);
      rib.scale.setScalar(r);
      rib.rotation.x = Math.PI / 2;
    }
    bounds.push(new THREE.Box3(
      new THREE.Vector3(7.12 - radius, 0, z - radius),
      new THREE.Vector3(7.12 + radius, radius * 2, z + radius)
    ));
  }

  // A painted studio reflection on a flat surface. No reflection render pass.
  const reflection = document.createElement('canvas');
  reflection.width = 768;
  reflection.height = 384;
  const ctx = reflection.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 384);
  gradient.addColorStop(0, '#62636a');
  gradient.addColorStop(0.35, '#34363c');
  gradient.addColorStop(0.55, '#25262c');
  gradient.addColorStop(0.58, '#46454a');
  gradient.addColorStop(1, '#24252a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 384);
  ctx.fillStyle = 'rgba(225, 209, 176, 0.17)';
  for (const x of [40, 280, 520]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 180, 384);
    ctx.lineTo(x + 154, 384);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(225, 190, 125, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 37);
  ctx.lineTo(768, 72);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(reflection);
  texture.colorSpace = THREE.SRGBColorSpace;
  box([0.12, 2.85, 5.1], [8.77, 1.65, 4.25], frame);
  const mirror = mesh(
    new THREE.PlaneGeometry(4.94, 2.69),
    new THREE.MeshBasicMaterial({ map: texture }),
    [8.7, 1.65, 4.25]
  );
  mirror.rotation.y = -Math.PI / 2;
  bounds.push(new THREE.Box3(
    new THREE.Vector3(8.68, 0.2, 1.7),
    new THREE.Vector3(8.84, 3.1, 6.8)
  ));

  for (const x of [2.65, 8.2]) box([0.035, 0.008, 5.55], [x, 0.009, 4.425], border);
  for (const z of [1.65, 7.2]) box([5.55, 0.008, 0.035], [5.425, 0.009, z], border);

  const label = document.createElement('canvas');
  label.width = 768;
  label.height = 128;
  const text = label.getContext('2d');
  text.fillStyle = '#d3a44e';
  text.font = '700 68px Arial, sans-serif';
  text.textAlign = 'center';
  text.textBaseline = 'middle';
  text.fillText('FLEXIBILITY ZONE', 384, 64);
  const labelTexture = new THREE.CanvasTexture(label);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(
    new THREE.PlaneGeometry(2.8, 0.47),
    new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true, depthWrite: false }),
    [5.425, 0.018, 6.82]
  );
  sign.rotation.x = -Math.PI / 2;
  return bounds;
}
