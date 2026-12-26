import * as THREE from 'three';
import { LAYOUT } from '../world/layout.js';

export function createSceneSetup() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde6f5);
  scene.fog = new THREE.Fog(0xdcebf4, 16, 48);

  const { spawn, eyeHeight, lookAt } = LAYOUT.player;

  // FOV vertikal 68° agar proporsi ruang indoor & jarak terasa natural
  const camera = new THREE.PerspectiveCamera(
    68,
    window.innerWidth / window.innerHeight,
    0.05,
    100
  );
  camera.position.set(spawn.x, eyeHeight, spawn.z);
  camera.lookAt(lookAt.x, lookAt.y, lookAt.z);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  document.body.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4b5c3e, 0.98);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xf6f8f0, 0.36);
  scene.add(ambientLight);

  // Matahari siang dari halaman belakang (Utara-Barat)
  const sunLight = new THREE.DirectionalLight(0xfff6e3, 2.7);
  sunLight.position.set(-2.4, 9.2, -9.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -6;
  sunLight.shadow.camera.right = 6;
  sunLight.shadow.camera.top = 8;
  sunLight.shadow.camera.bottom = -8;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Pantulan terang pintu belakang ke lantai lorong
  const backDoorBounce = new THREE.PointLight(0xeef8ff, 13.0, 7.5, 1.75);
  backDoorBounce.position.set(0.12, 1.25, LAYOUT.wall34.zNorth - 0.15);
  scene.add(backDoorBounce);

  // Cahaya siang masuk dari jendela Ruang 1
  const winCenterX = (LAYOUT.room1.window.xMin + LAYOUT.room1.window.xMax) / 2;
  const windowLight = new THREE.PointLight(0xe6f4ff, 7.5, 6.5, 1.75);
  windowLight.position.set(winCenterX, 1.55, LAYOUT.room1.zMax - 0.35);
  scene.add(windowLight);

  // Lampu bohlam plafon Ruang 1 & Ruang 2
  const r1Light = new THREE.PointLight(0xfff4dd, 4.2, 8.0, 2);
  r1Light.position.set(-0.1, LAYOUT.hMain - 0.2, (LAYOUT.room1.zMin + LAYOUT.room1.zMax) / 2);
  scene.add(r1Light);

  const r2Light = new THREE.PointLight(0xfff4dd, 5.2, 9.5, 2);
  r2Light.position.set(0.05, LAYOUT.hMain - 0.2, (LAYOUT.room2.zMin + LAYOUT.room2.zMax) / 2);
  scene.add(r2Light);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { scene, camera, renderer };
}