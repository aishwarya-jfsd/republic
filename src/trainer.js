import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Local CC0 asset from Innerscene. See the source link in TRAINER_SOURCE.
const TRAINER_SOURCE = 'https://www.innerscene.com/tools/library/3d-parts/idle-standing-sam-3d-person-animated-1f9f1217';

export function createTrainer(scene, container) {
  const position = new THREE.Vector3(0, 0, -5.55);
  const collider = new THREE.Box3(
    new THREE.Vector3(-0.42, 0, position.z - 0.32),
    new THREE.Vector3(0.42, 1.85, position.z + 0.32)
  );
  const stand = new THREE.Group();
  stand.position.copy(position);
  scene.add(stand);

  let mixer = null;
  let pendingTime = 0;
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const sphere = new THREE.Sphere(new THREE.Vector3(position.x, 0.95, position.z), 1.3);
  const status = document.createElement('div');
  status.className = 'trainer-status';
  status.setAttribute('role', 'status');
  status.textContent = 'Loading trainer…';
  container.appendChild(status);

  const url = import.meta.env.BASE_URL + 'local-assets/trainer.glb';
  new GLTFLoader().load(url, (gltf) => {
    const model = gltf.scene;
    // The source character holds a phone. Leave it out of the studio scene.
    const accessories = [];
    model.traverse((object) => {
      if (/^(Phone|Original held accessory)$/i.test(object.name)) accessories.push(object);
    });
    for (const object of accessories) object.removeFromParent();

    const idle = THREE.AnimationClip.findByName(gltf.animations, 'Idle_Standing')
      || gltf.animations.find((clip) => /idle/i.test(clip.name));
    if (!idle) {
      status.textContent = 'Trainer idle animation was not found in the GLB.';
      console.warn('No idle animation found in trainer model.', TRAINER_SOURCE);
      return;
    }

    mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(idle).play();
    mixer.update(0);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, true);
    const height = bounds.max.y - bounds.min.y;
    const scale = 1.82 / height;
    const normalized = new THREE.Group();
    normalized.scale.setScalar(scale);
    normalized.position.y = -bounds.min.y * scale;
    normalized.add(model);
    stand.add(normalized);

    // A static contact disc avoids updating the room's shadow map each frame.
    const contact = new THREE.Mesh(
      new THREE.CircleGeometry(0.38, 24),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.27, depthWrite: false })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.scale.y = 0.75;
    contact.position.y = 0.014;
    stand.add(contact);
    status.remove();
  }, undefined, (error) => {
    status.textContent = 'Trainer could not load. Check public/local-assets/trainer.glb.';
    console.warn('Could not load trainer model.', error);
  });

  return {
    collider,
    update(dt, camera) {
      if (!mixer) return false;
      pendingTime += dt;
      camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      return frustum.intersectsSphere(sphere);
    },
    prepare() {
      if (!mixer || pendingTime === 0) return;
      mixer.update(pendingTime);
      pendingTime = 0;
    }
  };
}
