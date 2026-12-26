import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { LAYOUT, getWallColliders } from '../world/layout.js';

function isTyping() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

export function createPlayerControls(camera, domElement, extraColliders = [], options = {}) {
  const controls = new PointerLockControls(camera, domElement);
  const colliders = [...getWallColliders(), ...extraColliders];
  const { onStep } = options;

  const blocker = document.getElementById('blocker');
  const crosshair = document.getElementById('crosshair');
  const roomHud = document.getElementById('room-hud');

  const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    crouch: false,
  };

  let sitMode = false;
  let sitTargetPos = new THREE.Vector3();
  let sitTargetLook = new THREE.Vector3();
  let savedStandPos = new THREE.Vector3(
    LAYOUT.player.spawn.x,
    LAYOUT.player.eyeHeight,
    LAYOUT.player.spawn.z
  );

  // Pelacak siklus langkah kaki
  let stepAccum = 0;
  let stepCooldown = 0;
  let wasMoving = false;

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

  function setLockedUI(isLocked) {
    if (blocker) blocker.style.display = isLocked || sitMode ? 'none' : 'flex';
    if (crosshair) crosshair.style.display = isLocked && !sitMode ? 'block' : 'none';
  }

  function resetStepState() {
    stepAccum = 0;
    wasMoving = false;
  }

  controls.addEventListener('lock', () => {
    setLockedUI(true);
  });

  controls.addEventListener('unlock', () => {
    setLockedUI(false);
    resetStepState();
    Object.keys(keys).forEach((k) => { keys[k] = false; });
  });

  if (blocker) {
    blocker.addEventListener('click', () => {
      if (!sitMode) controls.lock();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (isTyping() || sitMode) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.backward = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'ShiftLeft' || e.code === 'KeyC') keys.crouch = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.backward = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'ShiftLeft' || e.code === 'KeyC') keys.crouch = false;
  });

  function hitsCollider(x, z, r) {
    for (const c of colliders) {
      if (
        x + r > c.minX &&
        x - r < c.maxX &&
        z + r > c.minZ &&
        z - r < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  function getSurface(pos) {
    if (pos.z < LAYOUT.wall34.zCenter) return 'outdoor';
    if (pos.z < LAYOUT.wall23.zCenter && pos.x < LAYOUT.room3.bathDividerX) {
      return 'wet';
    }
    return 'tile';
  }

  function updateRoomLabel(pos) {
    if (!roomHud) return;
    let label = 'Ruang 1 — Depan';
    if (pos.z < LAYOUT.wall34.zCenter) {
      label = 'Ruang 4 — Halaman Belakang';
    } else if (pos.z < LAYOUT.wall23.zCenter) {
      label = pos.x < LAYOUT.room3.bathDividerX
        ? 'Ruang 3 — Kamar Mandi'
        : 'Ruang 3 — Dapur';
    } else if (pos.z < LAYOUT.partition12.zCenter) {
      label = 'Ruang 2 — Kamar Utama';
    }
    if (roomHud.textContent !== label) roomHud.textContent = label;
  }

  function setSitMode(active, pos, lookAt) {
    if (active) {
      if (!sitMode) savedStandPos.copy(controls.object.position);
      sitMode = true;
      sitTargetPos.copy(pos);
      sitTargetLook.copy(lookAt);
      resetStepState();
      Object.keys(keys).forEach((k) => { keys[k] = false; });
      if (controls.isLocked) controls.unlock();
      if (blocker) blocker.style.display = 'none';
      if (crosshair) crosshair.style.display = 'none';
    } else {
      sitMode = false;
      controls.object.position.set(
        savedStandPos.x,
        LAYOUT.player.eyeHeight,
        savedStandPos.z
      );
      setLockedUI(false);
    }
  }

  const moveVec = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function update(delta) {
    const obj = controls.object;
    if (stepCooldown > 0) stepCooldown = Math.max(0, stepCooldown - delta);

    if (sitMode) {
      obj.position.lerp(sitTargetPos, Math.min(1, delta * 8));
      obj.lookAt(sitTargetLook);
      updateRoomLabel(obj.position);
      return;
    }

    if (controls.isLocked) {
      const speed = keys.crouch ? 1.35 : 2.35;
      moveVec.set(0, 0, 0);

      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      forwardVec.normalize();
      rightVec.crossVectors(forwardVec, camera.up).normalize();

      if (keys.forward) moveVec.add(forwardVec);
      if (keys.backward) moveVec.sub(forwardVec);
      if (keys.right) moveVec.add(rightVec);
      if (keys.left) moveVec.sub(rightVec);

      let moved = 0;
      if (moveVec.lengthSq() > 0) {
        moveVec.normalize().multiplyScalar(speed * delta);
        const r = LAYOUT.player.radius;
        const prevX = obj.position.x;
        const prevZ = obj.position.z;
        const nextX = prevX + moveVec.x;
        const nextZ = prevZ + moveVec.z;

        if (!hitsCollider(nextX, prevZ, r)) obj.position.x = nextX;
        if (!hitsCollider(obj.position.x, nextZ, r)) obj.position.z = nextZ;

        moved = Math.hypot(obj.position.x - prevX, obj.position.z - prevZ);
      }

      if (onStep) {
        const stride = keys.crouch ? 0.78 : 0.95;
        const minGap = keys.crouch ? 0.34 : 0.24;

        if (moved > 0.0005) {
          if (!wasMoving) {
            stepAccum = Math.max(stepAccum, stride * 0.78);
            wasMoving = true;
          }
          stepAccum += moved;
          if (stepAccum >= stride && stepCooldown <= 0) {
            stepAccum %= stride;
            stepCooldown = minGap;
            onStep(getSurface(obj.position), keys.crouch);
          }
        } else {
          wasMoving = false;
          stepAccum = Math.min(stepAccum, stride * 0.5);
        }
      }

      const targetEyeY = keys.crouch
        ? LAYOUT.player.crouchHeight
        : LAYOUT.player.eyeHeight;
      obj.position.y = THREE.MathUtils.lerp(obj.position.y, targetEyeY, Math.min(1, delta * 10));
    }

    updateRoomLabel(obj.position);
  }

  return {
    controls,
    update,
    setSitMode,
    getPosition: () => controls.object.position,
    isPaused: () => !controls.isLocked && !sitMode,
  };
}