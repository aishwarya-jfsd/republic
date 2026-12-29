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
  let normalized = null;
  let baseY = 0;
  let demoRequested = false;
  let demoName = 'squat';
  let demoWeight = 0;
  let demoTime = 0;
  let poseBones = [];
  const savedRotations = [];
  const worldAxis = new THREE.Vector3();
  const parentRotation = new THREE.Quaternion();
  const bend = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const demoButton = document.createElement('button');
  demoButton.type = 'button';
  demoButton.className = 'trainer-demo';
  demoButton.textContent = 'Start squat demo';
  demoButton.disabled = true;
  demoButton.setAttribute('aria-pressed', 'false');
  container.appendChild(demoButton);
  demoButton.addEventListener('click', () => {
    demoRequested = !demoRequested;
    if (demoRequested) demoTime = 0;
    demoButton.textContent = demoRequested ? 'Stop trainer demo' : 'Start ' + demoName + ' demo';
    demoButton.setAttribute('aria-pressed', String(demoRequested));
  });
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
    normalized = new THREE.Group();
    normalized.scale.setScalar(scale);
    normalized.position.y = -bounds.min.y * scale;
    baseY = normalized.position.y;
    normalized.add(model);
    stand.add(normalized);
    const names = ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r',
      'spine_01', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'];
    const bones = new Map();
    model.traverse((object) => {
      if (object.isBone) bones.set(object.name.toLowerCase(), object);
    });
    poseBones = names.map((name) => bones.get(name));
    if (poseBones.every(Boolean)) {
      for (const bone of poseBones) savedRotations.push(bone.quaternion.clone());
      demoButton.disabled = false;
    } else {
      poseBones = [];
      demoButton.textContent = 'Squat rig unavailable';
      console.warn('Trainer rig is missing squat bones.');
    }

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
      demoTime += dt;
      demoWeight = THREE.MathUtils.clamp(demoWeight + (demoRequested ? dt : -dt) * 3, 0, 1);
      camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      return frustum.intersectsSphere(sphere);
    },
    prepare() {
      if (!mixer || pendingTime === 0) return;
      // Restore the animation pose before applying the next procedural bend.
      poseBones.forEach((bone, i) => {
        if (bone) bone.quaternion.copy(savedRotations[i]);
      });
      mixer.timeScale = demoRequested && demoName === 'bicepCurls' ? 0 : 1;
      mixer.update(pendingTime);
      pendingTime = 0;
      if (!poseBones.length) return;
      poseBones.forEach((bone, i) => savedRotations[i].copy(bone.quaternion));
      if (demoWeight === 0) {
        normalized.rotation.z = 0;
        normalized.position.y = baseY;
        normalized.position.z = 0;
        return;
      }
      const amount = demoWeight * (1 - Math.cos(demoTime * Math.PI * 2 / 3)) / 2;
      normalized.rotation.z = demoName === 'plank' ? Math.PI / 2 * demoWeight : 0;
      const thigh = THREE.MathUtils.degToRad(-65) * amount;
      const calf = THREE.MathUtils.degToRad(105) * amount;
      const foot = THREE.MathUtils.degToRad(-40) * amount;
      const anglesByName = demoName === 'bicepCurls'
        ? [0, 0, 0, 0, 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(133), THREE.MathUtils.degToRad(133)]
        : demoName === 'shoulderPress'
          ? [0, 0, 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(-150), THREE.MathUtils.degToRad(-150), 0, 0]
          : demoName === 'jumpingJacks'
            ? [THREE.MathUtils.degToRad(-45), THREE.MathUtils.degToRad(45), 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(-150), THREE.MathUtils.degToRad(-150), 0, 0]
          : demoName === 'lunges'
            ? [THREE.MathUtils.degToRad(-45), THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(85), THREE.MathUtils.degToRad(25), 0, 0, THREE.MathUtils.degToRad(10), 0, 0, 0, 0]
          : demoName === 'calfRaises'
            ? [0, 0, 0, 0, THREE.MathUtils.degToRad(-35), THREE.MathUtils.degToRad(-35), 0, 0, 0, 0, 0]
          : demoName === 'legRaises'
            ? [THREE.MathUtils.degToRad(-70), THREE.MathUtils.degToRad(-70), THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(15), 0, 0, THREE.MathUtils.degToRad(-5), 0, 0, 0, 0]
          : demoName === 'crunches'
            ? [THREE.MathUtils.degToRad(-20), THREE.MathUtils.degToRad(-20), 0, 0, 0, 0, THREE.MathUtils.degToRad(-45), 0, 0, 0, 0]
          : demoName === 'pushUps'
            ? [0, 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(10), 0, 0, -85, -85]
          : demoName === 'burpees'
            ? [THREE.MathUtils.degToRad(-55), THREE.MathUtils.degToRad(-55), THREE.MathUtils.degToRad(95), THREE.MathUtils.degToRad(95), 0, 0, THREE.MathUtils.degToRad(25), -110, -110, -35, -35]
          : demoName === 'shoulderStretch'
            ? [0, 0, 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(-90), THREE.MathUtils.degToRad(75), THREE.MathUtils.degToRad(-70), THREE.MathUtils.degToRad(-70)]
          : demoName === 'hamstringStretch'
            ? [0, 0, 0, 0, 0, 0, THREE.MathUtils.degToRad(55), 0, 0, -40, -40]
          : [thigh, thigh, calf, calf, foot, foot, THREE.MathUtils.degToRad(20) * amount, 0, 0, 0, 0];
      const floorDemo = ['pushUps', 'burpees', 'plank', 'crunches', 'legRaises'].includes(demoName);
      const angles = anglesByName.map((value) => value * (demoName === 'squat' ? 1 : amount));
      for (let i = 0; i < poseBones.length; i++) {
        const bone = poseBones[i];
        if (demoName === 'bicepCurls' && (i === 9 || i === 10)) {
          // The GLB's forearm hinge is the upper arm parent's local X axis.
          worldAxis.set(1, 0, 0);
        } else {
          bone.parent.getWorldQuaternion(parentRotation).invert();
          worldAxis.copy(xAxis).applyQuaternion(parentRotation).normalize();
        }
        bend.setFromAxisAngle(worldAxis, angles[i]);
        bone.quaternion.premultiply(bend);
        bone.updateWorldMatrix(false, true);
      }
      // Lower and shift the hips to keep the feet near the floor.
      normalized.position.y = baseY - (demoName === 'squat' ? 0.45 * (1 - Math.cos(thigh)) + 0.43 * (1 - Math.cos(thigh + calf)) : 0);
      if (demoName === 'plank') normalized.position.y = 0.08;
      normalized.position.z = demoName === 'squat' ? -0.45 * Math.sin(-thigh) + 0.43 * Math.sin(thigh + calf) : 0;
    },
    setDemo(name, label = name) {
      demoName = name;
      demoTime = 0;
      const comingSoon = name !== 'squat' && name !== 'bicepCurls';
      demoButton.disabled = comingSoon || !poseBones.length;
      if (comingSoon) demoRequested = false;
      demoButton.setAttribute('aria-pressed', String(demoRequested));
      demoButton.textContent = comingSoon ? 'Demo coming soon' : demoRequested ? 'Stop trainer demo' : 'Start ' + label + ' demo';
    },
    setExercise(name, label) {
      demoName = name;
      demoTime = 0;
      const comingSoon = name !== 'squat' && name !== 'bicepCurls';
      if (comingSoon) demoRequested = false;
      demoButton.disabled = comingSoon || !poseBones.length;
      demoButton.setAttribute('aria-pressed', String(demoRequested));
      demoButton.textContent = comingSoon ? 'Demo coming soon' : demoRequested ? 'Stop trainer demo' : 'Start ' + label + ' demo';
    }
  };
}
