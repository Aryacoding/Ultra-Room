import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { LAYOUT, getWallColliders } from '../world/layout.js';

function isTyping() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

function detectTouchDevice() {
  const coarseNoHover =
    window.matchMedia?.('(pointer: coarse)').matches &&
    !window.matchMedia?.('(hover: hover)').matches;
  const smallTouch =
    'ontouchstart' in window && navigator.maxTouchPoints > 0 && window.innerWidth <= 1024;
  return Boolean(coarseNoHover || smallTouch);
}

function injectMobileStyles() {
  if (document.getElementById('kos-mobile-controls-style')) return;
  const style = document.createElement('style');
  style.id = 'kos-mobile-controls-style';
  style.textContent = `
    #kos-mobile-hud {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 14;
      display: none;
      user-select: none;
      -webkit-user-select: none;
    }
    .kos-joy-base {
      position: absolute;
      left: 22px;
      bottom: 26px;
      width: 112px;
      height: 112px;
      border-radius: 50%;
      background: rgba(15, 23, 20, 0.38);
      border: 2px solid rgba(255, 255, 255, 0.28);
      backdrop-filter: blur(4px);
      pointer-events: auto;
      touch-action: none;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .kos-joy-knob {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: rgba(253, 224, 71, 0.8);
      border: 2px solid rgba(255, 255, 255, 0.65);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
      transform: translate3d(0, 0, 0);
      pointer-events: none;
    }
    .kos-crouch-btn {
      position: absolute;
      right: 22px;
      bottom: 34px;
      width: 68px;
      height: 68px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.35);
      background: rgba(15, 23, 20, 0.55);
      color: #f8fafc;
      font: 700 11px/1.1 system-ui, sans-serif;
      backdrop-filter: blur(4px);
      pointer-events: auto;
      touch-action: manipulation;
    }
    .kos-crouch-btn.active {
      background: rgba(250, 204, 21, 0.85);
      color: #0f172a;
      border-color: #fef08a;
    }
  `;
  document.head.appendChild(style);
}

export function createPlayerControls(camera, domElement, extraColliders = [], options = {}) {
  const controls = new PointerLockControls(camera, domElement);
  const colliders = [...getWallColliders(), ...extraColliders];
  const { onStep } = options;
  const isTouchDevice = detectTouchDevice();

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
  let touchStarted = false;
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

  // Orientasi awal kamera agar drag sentuh tidak melompat
  camera.rotation.order = 'YXZ';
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
  const initEuler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  let yaw = initEuler.y;
  let pitch = initEuler.x;
  let savedYaw = yaw;
  let savedPitch = pitch;

  // State kontrol sentuh (multi-touch: joystick + lihat sekitar terpisah)
  let mobileHud = null;
  let joyKnob = null;
  let crouchBtn = null;
  let joyTouchId = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  let joyX = 0;
  let joyY = 0;
  let lookTouchId = null;
  let lookLastX = 0;
  let lookLastY = 0;

  function resetJoystick() {
    joyTouchId = null;
    joyX = 0;
    joyY = 0;
    if (joyKnob) joyKnob.style.transform = 'translate3d(0, 0, 0)';
  }

  function updateJoystickFromTouch(touch) {
    const maxRadius = 38;
    const dx = touch.clientX - joyCenterX;
    const dy = touch.clientY - joyCenterY;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0;
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;

    if (joyKnob) joyKnob.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;

    const norm = clampedDist / maxRadius;
    if (norm < 0.1) {
      joyX = 0;
      joyY = 0;
    } else {
      joyX = ox / maxRadius;
      joyY = -oy / maxRadius; // atas = maju (+forward)
    }
  }

  if (isTouchDevice) {
    injectMobileStyles();
    domElement.style.touchAction = 'none';

    mobileHud = document.createElement('div');
    mobileHud.id = 'kos-mobile-hud';

    const joyBase = document.createElement('div');
    joyBase.className = 'kos-joy-base';
    joyKnob = document.createElement('div');
    joyKnob.className = 'kos-joy-knob';
    joyBase.appendChild(joyKnob);

    crouchBtn = document.createElement('button');
    crouchBtn.className = 'kos-crouch-btn';
    crouchBtn.type = 'button';
    crouchBtn.textContent = 'Jongkok';

    mobileHud.append(joyBase, crouchBtn);
    document.body.appendChild(mobileHud);

    joyBase.addEventListener(
      'touchstart',
      (e) => {
        if (!touchStarted || sitMode || joyTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        e.preventDefault();
        const rect = joyBase.getBoundingClientRect();
        joyCenterX = rect.left + rect.width / 2;
        joyCenterY = rect.top + rect.height / 2;
        joyTouchId = t.identifier;
        updateJoystickFromTouch(t);
      },
      { passive: false }
    );

    joyBase.addEventListener(
      'touchmove',
      (e) => {
        if (joyTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) {
            e.preventDefault();
            updateJoystickFromTouch(t);
            break;
          }
        }
      },
      { passive: false }
    );

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          resetJoystick();
          break;
        }
      }
    };
    joyBase.addEventListener('touchend', endJoy);
    joyBase.addEventListener('touchcancel', endJoy);

    crouchBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        keys.crouch = !keys.crouch;
        crouchBtn.classList.toggle('active', keys.crouch);
      },
      { passive: false }
    );

    // Geser area canvas (mis. sisi kanan layar) untuk menoleh
    domElement.addEventListener(
      'touchstart',
      (e) => {
        if (!touchStarted || sitMode || lookTouchId !== null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) continue;
          lookTouchId = t.identifier;
          lookLastX = t.clientX;
          lookLastY = t.clientY;
          break;
        }
      },
      { passive: true }
    );

    domElement.addEventListener(
      'touchmove',
      (e) => {
        if (!touchStarted || sitMode || lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) {
            e.preventDefault();
            const dx = t.clientX - lookLastX;
            const dy = t.clientY - lookLastY;
            lookLastX = t.clientX;
            lookLastY = t.clientY;
            const sensitivity = 0.0052;
            yaw -= dx * sensitivity;
            pitch = THREE.MathUtils.clamp(
              pitch - dy * sensitivity,
              -Math.PI * 0.44,
              Math.PI * 0.44
            );
            camera.rotation.set(pitch, yaw, 0, 'YXZ');
            break;
          }
        }
      },
      { passive: false }
    );

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          lookTouchId = null;
          break;
        }
      }
    };
    domElement.addEventListener('touchend', endLook);
    domElement.addEventListener('touchcancel', endLook);
  }

  function setLockedUI(isLocked) {
    if (blocker) blocker.style.display = isLocked || sitMode ? 'none' : 'flex';
    if (crosshair) crosshair.style.display = isLocked && !sitMode && !isTouchDevice ? 'block' : 'none';
    if (mobileHud) mobileHud.style.display = isTouchDevice && touchStarted && !sitMode ? 'block' : 'none';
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
      if (sitMode) return;
      if (isTouchDevice) {
        touchStarted = true;
        setLockedUI(true);
      } else {
        controls.lock();
      }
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
      if (!sitMode) {
        savedStandPos.copy(controls.object.position);
        savedYaw = yaw;
        savedPitch = pitch;
      }
      sitMode = true;
      sitTargetPos.copy(pos);
      sitTargetLook.copy(lookAt);
      resetStepState();
      resetJoystick();
      lookTouchId = null;
      keys.crouch = false;
      if (crouchBtn) crouchBtn.classList.remove('active');
      Object.keys(keys).forEach((k) => { keys[k] = false; });
      if (controls.isLocked) controls.unlock();
      setLockedUI(true);
    } else {
      sitMode = false;
      controls.object.position.set(
        savedStandPos.x,
        LAYOUT.player.eyeHeight,
        savedStandPos.z
      );
      if (isTouchDevice) {
        yaw = savedYaw;
        pitch = savedPitch;
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        setLockedUI(touchStarted);
      } else {
        setLockedUI(false);
      }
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

    const activeControl = controls.isLocked || (isTouchDevice && touchStarted);
    if (activeControl) {
      const speed = keys.crouch ? 1.35 : 2.35;
      moveVec.set(0, 0, 0);

      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
      rightVec.crossVectors(forwardVec, camera.up).normalize();

      if (keys.forward) moveVec.add(forwardVec);
      if (keys.backward) moveVec.sub(forwardVec);
      if (keys.right) moveVec.add(rightVec);
      if (keys.left) moveVec.sub(rightVec);

      if (isTouchDevice && (Math.abs(joyX) > 0.01 || Math.abs(joyY) > 0.01)) {
        moveVec.addScaledVector(forwardVec, joyY);
        moveVec.addScaledVector(rightVec, joyX);
      }

      let moved = 0;
      if (moveVec.lengthSq() > 0) {
        if (moveVec.lengthSq() > 1) moveVec.normalize();
        moveVec.multiplyScalar(speed * delta);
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
    isTouchDevice,
    getPosition: () => controls.object.position,
    isPaused: () => !(controls.isLocked || (isTouchDevice && touchStarted)) && !sitMode,
  };
}