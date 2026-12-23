import * as THREE from 'three';

export function createPersonalTrainingZone(scene) {
  const marking = new THREE.MeshStandardMaterial({
    color: 0xa68043, metalness: 0.3, roughness: 0.65
  });
  // Open corner markings leave the training area walkable.
  const corners = [];
  for (const x of [-2.15, 2.15]) {
    for (const z of [-7.05, -3.3]) {
      const inwardX = x < 0 ? 1 : -1;
      const inwardZ = z < -5 ? 1 : -1;
      corners.push({
        position: [x + inwardX * 0.38, 0.009, z],
        scale: [0.76, 0.008, 0.035]
      }, {
        position: [x, 0.009, z + inwardZ * 0.38],
        scale: [0.035, 0.008, 0.76]
      });
    }
  }
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), marking, corners.length);
  const transform = new THREE.Object3D();
  corners.forEach(({ position, scale }, i) => {
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.updateMatrix();
    lines.setMatrixAt(i, transform.matrix);
  });
  lines.receiveShadow = true;
  scene.add(lines);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d3a44e';
  ctx.font = '700 68px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PERSONAL TRAINING ZONE', 512, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.475),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  label.rotation.x = -Math.PI / 2;
  label.position.set(0, 0.018, -3.7);
  scene.add(label);
}
