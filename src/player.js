import * as THREE from 'three';

const ROOM = { x: 8.55, z: 7.45 };
const CAMERA_BOUNDS = { x: 8.72, z: 7.62 };
const SPAWN = new THREE.Vector3(0, 0, 2.5);

function makePlaceholder() {
  const player = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x777a80, roughness: 0.58, metalness: 0.22 });
  const joints = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd3a44e, roughness: 0.35, metalness: 0.5 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x292d35, roughness: 0.2, metalness: 0.4 });

  function part(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const torso = part(player, new THREE.CapsuleGeometry(0.23, 0.34, 5, 10), shell, 0, 1.19, 0);
  torso.scale.set(1.28, 1, 0.8);
  part(player, new THREE.SphereGeometry(0.17, 12, 8), joints, 0, 0.88, 0);
  part(player, new THREE.CylinderGeometry(0.105, 0.11, 0.13, 10), joints, 0, 1.51, 0);
  part(player, new THREE.SphereGeometry(0.195, 16, 12), shell, 0, 1.69, 0);
  const face = part(player, new THREE.SphereGeometry(0.16, 12, 8), visor, 0, 1.7, -0.115);
  face.scale.set(1, 0.65, 0.48);
  const stripe = part(player, new THREE.BoxGeometry(0.055, 0.31, 0.018), trim, 0, 1.23, 0.19);
  stripe.rotation.x = -0.06;

  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.31, 1.4, 0);
    player.add(arm);
    part(arm, new THREE.SphereGeometry(0.105, 10, 8), joints, 0, 0, 0);
    part(arm, new THREE.CapsuleGeometry(0.085, 0.24, 4, 8), shell, 0, -0.18, 0);
    part(arm, new THREE.CapsuleGeometry(0.075, 0.22, 4, 8), shell, 0, -0.43, 0);
    part(arm, new THREE.SphereGeometry(0.075, 8, 6), joints, 0, -0.6, 0);
    arms.push(arm);

    const leg = new THREE.Group();
    leg.position.set(side * 0.135, 0.9, 0);
    player.add(leg);
    part(leg, new THREE.CapsuleGeometry(0.105, 0.29, 4, 8), shell, 0, -0.23, 0);
    part(leg, new THREE.SphereGeometry(0.09, 8, 6), joints, 0, -0.46, 0);
    part(leg, new THREE.CapsuleGeometry(0.085, 0.28, 4, 8), shell, 0, -0.64, 0);
    part(leg, new THREE.BoxGeometry(0.17, 0.12, 0.31), joints, 0, -0.84, -0.07);
    legs.push(leg);
  }

  // A cheap contact shadow follows the player without redrawing the room shadow map.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = 0.75;
  shadow.position.y = 0.012;
  player.add(shadow);
  return { player, arms, legs };
}

export function createPlayerController(scene, camera, canvas, container, colliders = [], viewport = container, tools = container) {
  const { player, arms, legs } = makePlaceholder();
  scene.add(player);
  player.position.copy(SPAWN);

  const hud = document.createElement('aside');
  hud.className = 'player-hud';
  hud.innerHTML = `
    <div class="hud-title">REPUBLIC <span>STUDIO</span></div>
    <div class="hud-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move <span>·</span> Mouse look</div>
    <button type="button">Enable mouse look</button>
    <div class="hud-hint">R reset · Esc release mouse</div>
    <div class="touch-hint">Left stick to move · Drag view to look</div>
    <button class="touch-reset" type="button">Reset position</button>
  `;
  tools.appendChild(hud);
  const button = hud.querySelector('button');
  const hint = hud.querySelector('.hud-hint');
  const keys = new Set();
  let yaw = 0;
  let pitch = 0.34;
  let phase = 0;
  let dragging = false;
  let dirty = true;
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const motion = new THREE.Vector3();
  const focus = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const ray = new THREE.Ray();
  const hit = new THREE.Vector3();
  const cameraBoxes = colliders.map((box) => box.clone().expandByScalar(0.12));
  const radius = 0.29;
  const stick = document.createElement('div');
  stick.className = 'touch-stick';
  stick.setAttribute('role', 'group');
  stick.setAttribute('aria-label', 'Movement joystick');
  stick.innerHTML = '<div class="touch-knob"></div>';
  viewport.appendChild(stick);
  const knob = stick.querySelector('.touch-knob');
  const touchMove = new THREE.Vector2();
  let stickPointer = null;
  let lookPointer = null;
  let lookX = 0;
  let lookY = 0;
  let lastTouch = -Infinity;

  const enableTouch = () => container.classList.add('has-touch');
  if (window.matchMedia('(pointer: coarse)').matches) enableTouch();

  function resetPosition() {
    player.position.copy(SPAWN);
    player.rotation.y = 0;
    yaw = 0;
    pitch = 0.34;
    dirty = true;
  }
  hud.querySelector('.touch-reset').addEventListener('click', resetPosition);

  function moveStick(event) {
    const rect = stick.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    const limit = rect.width * 0.32;
    const length = Math.hypot(x, y);
    const factor = length > limit ? limit / length : 1;
    touchMove.set(x * factor / limit, y * factor / limit);
    knob.style.transform = 'translate(' + (touchMove.x * limit) + 'px,' + (touchMove.y * limit) + 'px)';
  }
  function releaseStick() {
    stickPointer = null;
    touchMove.set(0, 0);
    knob.style.transform = '';
    dirty = true;
  }
  stick.addEventListener('pointerdown', (event) => {
    if (stickPointer !== null) return;
    event.preventDefault();
    enableTouch();
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickPointer) moveStick(event);
  });
  stick.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === stickPointer) releaseStick();
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    event.preventDefault();
    enableTouch();
    lastTouch = performance.now();
    if (lookPointer !== null) return;
    lookPointer = event.pointerId;
    lookX = event.clientX;
    lookY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== lookPointer) return;
    yaw -= (event.clientX - lookX) * 0.006;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lookY) * 0.006, -0.12, 1.05);
    lookX = event.clientX;
    lookY = event.clientY;
    dirty = true;
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === lookPointer) lookPointer = null;
  });

  function blocked(x, z) {
    return colliders.some((box) => {
      const nearestX = THREE.MathUtils.clamp(x, box.min.x, box.max.x);
      const nearestZ = THREE.MathUtils.clamp(z, box.min.z, box.max.z);
      return (x - nearestX) ** 2 + (z - nearestZ) ** 2 < radius ** 2;
    });
  }

  function updateLockLabel() {
    const locked = document.pointerLockElement === canvas;
    button.textContent = locked ? 'Mouse look enabled' : 'Enable mouse look';
    hint.textContent = locked ? 'R reset · Esc release mouse' : 'R reset · Right-drag to look';
    dirty = true;
  }

  function lockMouse() {
    if (document.pointerLockElement === canvas) return;
    try {
      const result = canvas.requestPointerLock();
      if (result?.catch) result.catch(() => {
        hint.textContent = 'Right-drag to look · R reset';
      });
    } catch {
      hint.textContent = 'Right-drag to look · R reset';
    }
  }

  button.addEventListener('click', lockMouse);
  canvas.addEventListener('click', (event) => {
    if (event.pointerType === 'touch' || performance.now() - lastTouch < 800) return;
    lockMouse();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 2) dragging = true;
  });
  window.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('pointerlockchange', updateLockLabel);
  document.addEventListener('pointerlockerror', () => {
    hint.textContent = 'Right-drag to look · R reset';
  });
  document.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas && !dragging) return;
    yaw -= event.movementX * 0.0025;
    pitch = THREE.MathUtils.clamp(pitch + event.movementY * 0.0025, -0.12, 1.05);
    dirty = true;
  });

  window.addEventListener('keydown', (event) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
    if (event.code === 'KeyR' && !event.repeat) {
      resetPosition();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    dragging = false;
    releaseStick();
    lookPointer = null;
  });

  function updateCamera() {
    focus.copy(player.position);
    focus.y = 1.22;
    const distance = 5.1;
    offset.set(
      Math.sin(yaw) * Math.cos(pitch) * distance,
      Math.sin(pitch) * distance,
      Math.cos(yaw) * Math.cos(pitch) * distance
    );
    // Shorten the camera boom at room boundaries.
    let fraction = 1;
    for (const axis of ['x', 'z']) {
      const limit = CAMERA_BOUNDS[axis];
      if (offset[axis] > 0) fraction = Math.min(fraction, (limit - focus[axis]) / offset[axis]);
      if (offset[axis] < 0) fraction = Math.min(fraction, (-limit - focus[axis]) / offset[axis]);
    }
    const boomLength = offset.length();
    ray.origin.copy(focus);
    ray.direction.copy(offset).normalize();
    for (const box of cameraBoxes) {
      if (ray.intersectBox(box, hit)) {
        fraction = Math.min(fraction, Math.max(0.01, (focus.distanceTo(hit) - 0.18) / boomLength));
      }
    }
    camera.position.copy(focus).addScaledVector(offset, Math.max(0.01, fraction));
    camera.lookAt(focus.x, focus.y + 0.45, focus.z);
  }

  function update(dt) {
    forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const f = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) - touchMove.y;
    const r = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + touchMove.x;
    motion.copy(forward).multiplyScalar(f).addScaledVector(right, r);
    const moving = motion.lengthSq() > 0;
    if (moving) {
      if (motion.lengthSq() > 1) motion.normalize();
      motion.multiplyScalar(3.1 * dt);
      const oldX = player.position.x;
      const oldZ = player.position.z;
      // Axis-separated collision allows sliding along walls.
      const nextX = THREE.MathUtils.clamp(oldX + motion.x, -ROOM.x, ROOM.x);
      if (!blocked(nextX, oldZ)) player.position.x = nextX;
      const nextZ = THREE.MathUtils.clamp(oldZ + motion.z, -ROOM.z, ROOM.z);
      if (!blocked(player.position.x, nextZ)) player.position.z = nextZ;
      const traveled = Math.hypot(player.position.x - oldX, player.position.z - oldZ);
      if (traveled > 0) phase += traveled * 5;
      const targetYaw = Math.atan2(-motion.x, -motion.z);
      const delta = Math.atan2(Math.sin(targetYaw - player.rotation.y), Math.cos(targetYaw - player.rotation.y));
      player.rotation.y += delta * (1 - Math.exp(-14 * dt));
      const swing = traveled > 0 ? Math.sin(phase) * 0.55 : 0;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing;
      arms[1].rotation.x = swing;
      dirty = true;
    } else if (legs[0].rotation.x !== 0) {
      for (const limb of [...legs, ...arms]) limb.rotation.x = 0;
      dirty = true;
    }
    if (!dirty) return false;
    updateCamera();
    dirty = false;
    return true;
  }

  return { update };
}
