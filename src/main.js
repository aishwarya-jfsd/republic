import * as THREE from 'three';
import './style.css';

const container = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x09090b);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
camera.position.set(10, 7, 15);
camera.lookAt(0, 1.6, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
container.appendChild(renderer.domElement);

function box(size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

const floor = new THREE.MeshStandardMaterial({ color: 0x242429, roughness: 0.34, metalness: 0.35 });
const wall = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.8 });
const gold = new THREE.MeshStandardMaterial({ color: 0xb88738, metalness: 0.8, roughness: 0.25 });
const glow = new THREE.MeshStandardMaterial({ color: 0xffc76b, emissive: 0xffa52e, emissiveIntensity: 3 });

box([18, 0.2, 16], [0, -0.1, 0], floor);
box([18, 7, 0.25], [0, 3.5, -8], wall);
box([0.25, 7, 16], [-9, 3.5, 0], wall);

// Thin gold fixtures line the rear wall.
for (const x of [-6, -3, 0, 3, 6]) {
  box([0.18, 4.8, 0.13], [x, 3.3, -7.8], gold);
  box([0.055, 4.55, 0.04], [x, 3.3, -7.71], glow);
  const light = new THREE.PointLight(0xffb44d, 32, 7, 2);
  light.position.set(x, 2.8, -7.1);
  scene.add(light);
}

const key = new THREE.SpotLight(0xffc77a, 180, 32, Math.PI / 4, 0.65, 2);
key.position.set(1, 9, 2);
key.target.position.set(0, 0, -2);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key, key.target);
scene.add(new THREE.AmbientLight(0xb5bfd5, 0.35));

function resize() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => renderer.render(scene, camera));
