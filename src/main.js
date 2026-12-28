import './style.css';
import * as THREE from 'three';
import { createSceneSetup } from './core/scene.js';
import { createPlayerControls } from './core/controls.js';
import { buildRoom } from './world/room.js';
import { buildFurniture } from './world/furniture.js';
import { createPokerSystem } from './poker/index.js';
import { createIntroCutscene } from './cutscene/intro.js';
import { LAYOUT } from './world/layout.js';

const { scene, camera, renderer } = createSceneSetup();
const room = buildRoom(scene);
const furniture = buildFurniture(scene);
const poker = createPokerSystem(scene);

let introDone = false;
const intro = createIntroCutscene(scene, camera, {
  onComplete: () => {
    introDone = true;
    // Kembalikan kamera tepat ke dalam ruang kos
    camera.position.set(
      LAYOUT.player.spawn.x,
      LAYOUT.player.eyeHeight,
      LAYOUT.player.spawn.z
    );
    camera.lookAt(
      LAYOUT.player.lookAt.x,
      LAYOUT.player.lookAt.y,
      LAYOUT.player.lookAt.z
    );
    // Di HP, langsung aktifkan kontrol sentuh; di PC tampilkan blocker sekali klik
    // (browser mewajibkan klik baru untuk PointerLockControls.lock())
    const blockerEl = document.getElementById('blocker');
    if (player.isTouchDevice) {
      if (blockerEl) blockerEl.click();
    } else if (blockerEl) {
      blockerEl.style.display = 'flex';
    }
  },
});

// Intersep klik pertama pada #blocker untuk memutar cutscene (sekaligus mengaktifkan audio!)
const blockerEl = document.getElementById('blocker');
if (blockerEl) {
  blockerEl.addEventListener(
    'click',
    (e) => {
      if (!introDone) {
        e.stopImmediatePropagation();
        blockerEl.style.display = 'none';
        intro.start();
      }
    },
    true // fase capture agar berjalan sebelum listener controls.js
  );
}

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

  if (intro.isActive()) {
  intro.update(delta);
  renderer.render(scene, camera);
  return; // jangan jalankan player.update() selama cutscene
}
}

animate();