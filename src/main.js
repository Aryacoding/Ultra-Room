import './style.css';
import * as THREE from 'three';
import { createSceneSetup } from './core/scene.js';
import { createPlayerControls } from './core/controls.js';
import { buildRoom } from './world/room.js';
import { buildFurniture } from './world/furniture.js';
import { createPokerSystem } from './poker/index.js';

const { scene, camera, renderer } = createSceneSetup();
const room = buildRoom(scene);
const furniture = buildFurniture(scene);
const poker = createPokerSystem(scene);

const player = createPlayerControls(
  camera,
  renderer.domElement,
  [...furniture.furnitureColliders, ...poker.tableColliders],
  {
    onStep: (surface, crouching) => poker.audio.playFootstep(surface, crouching),
  }
);
poker.attachPlayer(player);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsed = clock.elapsedTime;

  player.update(delta);
  room.update(elapsed);
  furniture.update(elapsed);
  poker.update(elapsed);

  renderer.render(scene, camera);
}

animate();