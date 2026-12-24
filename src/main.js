import * as THREE from 'three';
import './style.css';
import { createPlayerController } from './player.js';
import { createStrengthZone } from './strength-zone.js';
import { createCardioZone } from './cardio-zone.js';
import { createFlexibilityZone } from './flexibility-zone.js';
import { createReceptionZone } from './reception-zone.js';
import { createPersonalTrainingZone } from './personal-training-zone.js';
import { createTrainer } from './trainer.js';
import { createPerformanceMonitor } from './performance.js';
import { createPoseCoach } from './pose-coach.js';
import { createWorkoutTimer } from './workout-timer.js';
import { createRepSession } from './rep-session.js';

const container = document.querySelector('#scene');
const viewport = document.createElement('div');
viewport.className = 'studio-viewport';
const tools = document.createElement('aside');
tools.className = 'studio-tools';
tools.setAttribute('aria-label', 'Studio controls');
container.append(viewport, tools);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x17171b);

const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 80);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
renderer.setPixelRatio(maxPixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// The room is static, so its shadow map only needs to be drawn once.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

const roomBatches = new Map();
function box(size, position, material, shadow = false) {
  const key = material.uuid + ':' + shadow;
  if (!roomBatches.has(key)) roomBatches.set(key, { material, shadow, transforms: [] });
  const transform = new THREE.Object3D();
  transform.position.set(...position);
  transform.scale.set(...size);
  transform.updateMatrix();
  roomBatches.get(key).transforms.push(transform.matrix.clone());
}

const wall = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.78 });
const panel = new THREE.MeshStandardMaterial({ color: 0x232429, roughness: 0.66, metalness: 0.15 });
const recess = new THREE.MeshStandardMaterial({ color: 0x101115, roughness: 0.8 });
const brass = new THREE.MeshStandardMaterial({ color: 0xd3a44e, metalness: 0.55, roughness: 0.28 });
const lightStrip = new THREE.MeshStandardMaterial({
  color: 0xffdb89, emissive: 0xffb545, emissiveIntensity: 2.5
});

// A seamless, lightly flecked rubber tile, generated once at startup.
function makeRubberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(256, 256);
  let seed = 7219;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const grain = random();
      let value = 48 + Math.floor(random() * 13);
      if (grain > 0.975) value += 22;
      if (grain < 0.035) value -= 15;
      // Fine recessed joints between the 1.5 m tiles.
      if (x < 2 || y < 2) value = 24;
      pixels.data[i] = value;
      pixels.data[i + 1] = value + 1;
      pixels.data[i + 2] = value + 3;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 16 / 1.5);
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}

const floorMaterial = new THREE.MeshStandardMaterial({
  map: makeRubberTexture(), roughness: 0.86, metalness: 0.04
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
box([18, 7, 0.25], [0, 3.5, -8], wall, true);
box([0.25, 7, 16], [-9, 3.5, 0], wall, true);
// Complete the room for views facing away from the brand wall.
box([18, 7, 0.25], [0, 3.5, 8], wall);
box([0.25, 7, 16], [9, 3.5, 0], wall);
box([18, 0.045, 0.12], [0, 6.56, 7.82], lightStrip);
box([0.12, 0.045, 16], [8.82, 6.56, 0], lightStrip);
box([18, 0.16, 0.13], [0, 0.12, 7.82], brass);
box([0.13, 0.16, 16], [8.82, 0.12, 0], brass);

// Inset panels and restrained brass trim frame the brand wall.
box([9.8, 4.7, 0.12], [0, 3.65, -7.8], recess);
box([9.55, 4.45, 0.08], [0, 3.65, -7.7], panel);
for (const x of [-8, -7.35, -6.7, -6.05, -5.4, 5.4, 6.05, 6.7, 7.35, 8]) {
  box([0.48, 5.7, 0.14], [x, 3.4, -7.77], panel);
}
for (const x of [-8.45, -5.05, 5.05, 8.45]) {
  box([0.09, 5.9, 0.13], [x, 3.4, -7.67], brass);
  box([0.035, 5.6, 0.045], [x, 3.4, -7.58], lightStrip);
}
for (let z = -6.8; z < 7.5; z += 0.65) {
  box([0.12, 5.9, 0.46], [-8.78, 3.4, z], panel);
}
box([18, 0.12, 0.16], [0, 6.65, -7.72], brass);
box([18, 0.045, 0.12], [0, 6.56, -7.65], lightStrip);
box([0.16, 0.12, 16], [-8.72, 6.65, 0], brass);
box([0.12, 0.045, 16], [-8.65, 6.56, 0], lightStrip);
box([18, 0.16, 0.13], [0, 0.12, -7.73], brass);
box([0.13, 0.16, 16], [-8.73, 0.12, 0], brass);

// Batch the static wall panels and trim by material.
const roomBoxGeometry = new THREE.BoxGeometry(1, 1, 1);
for (const { material, shadow, transforms } of roomBatches.values()) {
  const batch = new THREE.InstancedMesh(roomBoxGeometry, material, transforms.length);
  transforms.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
  batch.receiveShadow = true;
  batch.castShadow = shadow;
  scene.add(batch);
}
roomBatches.clear();


// The mark is drawn at high resolution and placed on the rear panel.
function makeBrandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#edc574';
  ctx.beginPath();
  ctx.moveTo(670, 60);
  ctx.lineTo(835, 60);
  ctx.lineTo(885, 110);
  ctx.lineTo(831, 163);
  ctx.lineTo(878, 220);
  ctx.lineTo(807, 220);
  ctx.lineTo(750, 151);
  ctx.lineTo(724, 151);
  ctx.lineTo(724, 220);
  ctx.lineTo(660, 220);
  ctx.lineTo(660, 85);
  ctx.closePath();
  ctx.moveTo(724, 103);
  ctx.lineTo(724, 125);
  ctx.lineTo(807, 125);
  ctx.lineTo(824, 109);
  ctx.lineTo(818, 103);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 210px Arial, Helvetica, sans-serif';
  ctx.fillText('REPUBLIC', 768, 350);
  ctx.fillStyle = '#f2dfb5';
  ctx.font = '400 64px Arial, Helvetica, sans-serif';
  ctx.fillText('The Next Era of Fitness.', 768, 500);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}
const brand = new THREE.Mesh(
  new THREE.PlaneGeometry(8.3, 8.3 * 640 / 1536),
  new THREE.MeshBasicMaterial({ map: makeBrandTexture(), transparent: true, depthWrite: false })
);
brand.position.set(0, 3.75, -7.64);
scene.add(brand);

scene.add(new THREE.HemisphereLight(0xfff1d8, 0xc3c9df, 1.9));
const key = new THREE.DirectionalLight(0xffe4b1, 2.5);
key.position.set(3, 10, 5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = key.shadow.camera.bottom = -15;
key.shadow.camera.right = key.shadow.camera.top = 15;
key.shadow.camera.far = 40;
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.03;
scene.add(key);
for (const x of [-6, 6]) {
  const light = new THREE.PointLight(0xffbd58, 65, 10, 2);
  light.position.set(x, 3.5, -6.7);
  scene.add(light);
}

createPersonalTrainingZone(scene);
const trainer = createTrainer(scene, tools);
const colliders = [
  ...createStrengthZone(scene),
  ...createCardioZone(scene),
  ...createFlexibilityZone(scene),
  ...createReceptionZone(scene),
  trainer.collider
];
const controller = createPlayerController(scene, camera, renderer.domElement, container, colliders, viewport, tools);
const performanceMonitor = createPerformanceMonitor(renderer, tools, maxPixelRatio);
const reps = createRepSession();
let poseCoach = createPoseCoach(tools, reps, trainer);
createWorkoutTimer(tools, reps, () => poseCoach?.stop(), () => poseCoach.getExerciseLabel());
let needsRender = true;

function resize() {
  const width = Math.max(viewport.clientWidth, 1);
  const height = Math.max(viewport.clientHeight, 1);
  camera.aspect = width / height;
  // Keep the brand wall visible on narrow screens.
  camera.fov = camera.aspect < 1 ? 65 : 47;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  needsRender = true;
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(viewport);
resize();

let previousTime;
let nextRenderTime = 0;
let previousTarget = 0;
let pending = true;
renderer.setAnimationLoop((time) => {
  const dt = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;
  const changed = controller.update(dt);
  const animated = trainer.update(dt, camera);
  pending ||= changed || needsRender;
  // Cap movement at 60 fps and the visible idle animation at 30 fps.
  const target = pending ? 60 : animated ? 30 : 0;
  if (target !== previousTarget) nextRenderTime = time;
  let rendered = false;
  if (target && (needsRender || time >= nextRenderTime - 0.5)) {
    trainer.prepare();
    renderer.render(scene, camera);
    rendered = true;
    pending = false;
    needsRender = false;
    const interval = 1000 / target;
    nextRenderTime = Math.max(nextRenderTime + interval, time + interval * 0.5);
  }
  previousTarget = target;
  if (performanceMonitor.record(time, rendered, target)) needsRender = true;
});
