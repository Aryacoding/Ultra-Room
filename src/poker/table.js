import * as THREE from 'three';
import { createCardBackTexture, createCardFrontTexture } from './cards.js';

export const TABLE_CONFIG = {
  centerX: 0.25,
  centerZ: 1.98,
  playRadius: 0.44,
  floorY: 0.0025,
  seatRadius: 0.92,
  seatEyeY: 0.84,
  interactDistance: 2.05,
  seats: [
    { x: 0.25, z: 2.90, angle: Math.PI },       // 0: Selatan (hadap Utara)
    { x: -0.67, z: 1.98, angle: Math.PI / 2 },  // 1: Barat (hadap Timur)
    { x: 0.25, z: 1.06, angle: 0 },             // 2: Utara (hadap Selatan)
    { x: 1.17, z: 1.98, angle: -Math.PI / 2 },  // 3: Timur (hadap Barat)
  ],
};

function createNameplateSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.52, 0.195, 1);

  let lastKey = '';
  function draw(name, chips, badge, isTurn, isWinner) {
    const key = `${name}|${chips}|${badge}|${isTurn}|${isWinner}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 256, 96);
    if (isWinner) {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.94)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
    } else if (isTurn) {
      ctx.fillStyle = 'rgba(20, 83, 45, 0.94)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
    } else {
      ctx.fillStyle = 'rgba(15, 20, 18, 0.84)';
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
    }

    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 80, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 14), 128, 36);

    ctx.fillStyle = isWinner ? '#fef08a' : '#fde047';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${chips} chip${badge ? ` • ${badge}` : ''}`, 128, 66);

    tex.needsUpdate = true;
  }

  return { sprite, draw };
}

function createFloorTimerArc() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.0042;
  mesh.renderOrder = 2;
  mesh.visible = false;

  let lastDrawn = -1;
  let lastBucket = -1;

  function draw(progress) {
    const p = Math.max(0, Math.min(1, progress));
    const bucket = p <= 0.2 ? 2 : p <= 0.4 ? 1 : 0;
    if (Math.abs(p - lastDrawn) < 0.01 && bucket === lastBucket) return;
    lastDrawn = p;
    lastBucket = bucket;

    ctx.clearRect(0, 0, 256, 256);

    // Track tipis
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Arc sisa waktu
    if (p > 0.005) {
      const start = -Math.PI / 2;
      const end = start + Math.PI * 2 * p;
      ctx.beginPath();
      ctx.arc(128, 128, 108, start, end);
      ctx.strokeStyle = bucket === 2 ? '#ef4444' : bucket === 1 ? '#fb923c' : '#fde047';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    tex.needsUpdate = true;
  }

  return { mesh, draw };
}

function createDealerButton() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('D', 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.012, 20),
    [
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }),
    ]
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

function createCardRig(cardBackTex, w = 0.078, d = 0.11) {
  const holder = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, 0.004, d);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const topMat = new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.42 });
  const botMat = new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.42 });
  const mesh = new THREE.Mesh(geo, [sideMat, sideMat, topMat, botMat, sideMat, sideMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  holder.add(mesh);
  holder.visible = false;
  return { holder, mesh, targetY: 0, targetTiltX: 0 };
}

function buildCrossLeggedAvatar(shirtColor) {
  const avatar = new THREE.Group();
  const torsoMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a77e, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.9 });

  const legGeo = new THREE.CylinderGeometry(0.058, 0.068, 0.28, 12);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.rotation.z = Math.PI / 2;
  legL.rotation.y = 0.58;
  legL.position.set(-0.085, 0.062, 0.12);
  legL.castShadow = true;
  avatar.add(legL);

  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.rotation.z = Math.PI / 2;
  legR.rotation.y = -0.58;
  legR.position.set(0.085, 0.062, 0.12);
  legR.castShadow = true;
  avatar.add(legR);

  const upperBody = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), torsoMat);
  torso.position.y = 0.26;
  torso.castShadow = true;
  upperBody.add(torso);

  const armGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.24, 10);
  const armL = new THREE.Mesh(armGeo, torsoMat);
  armL.position.set(-0.165, 0.22, 0.06);
  armL.rotation.set(-0.48, 0, -0.22);
  armL.castShadow = true;
  upperBody.add(armL);

  const armR = new THREE.Mesh(armGeo, torsoMat);
  armR.position.set(0.165, 0.22, 0.06);
  armR.rotation.set(-0.48, 0, 0.22);
  armR.castShadow = true;
  upperBody.add(armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), skinMat);
  head.position.y = 0.53;
  head.castShadow = true;
  upperBody.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.116, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.y = 0.55;
  upperBody.add(hair);

  const eyeGeo = new THREE.SphereGeometry(0.015, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.038, 0.53, 0.095);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.038;
  upperBody.add(eyeL, eyeR);

  avatar.add(upperBody);
  return { avatar, upperBody, torsoMat, armL, armR };
}

function makeActionBadgeStyle(action) {
  const key = String(action || '').toLowerCase();
  if (key.includes('all')) {
    return { bg: 'rgba(153, 27, 27, 0.96)', border: '#fde047', label: '🔥 ALL-IN' };
  }
  if (key.includes('raise')) {
    return { bg: 'rgba(180, 83, 9, 0.96)', border: '#fde047', label: '↑ RAISE' };
  }
  if (key.includes('call')) {
    return { bg: 'rgba(29, 78, 216, 0.95)', border: '#93c5fd', label: 'CALL' };
  }
  if (key.includes('check')) {
    return { bg: 'rgba(5, 120, 80, 0.95)', border: '#6ee7b7', label: '✓ CHECK' };
  }
  if (key.includes('fold')) {
    return { bg: 'rgba(51, 65, 85, 0.95)', border: '#94a3b8', label: '✕ FOLD' };
  }
  return { bg: 'rgba(30, 41, 59, 0.94)', border: '#e2e8f0', label: String(action).toUpperCase() };
}

export function buildPokerTable(scene) {
  const { centerX, centerZ, floorY, seats } = TABLE_CONFIG;
  const group = new THREE.Group();
  const cardBackTex = createCardBackTexture();

  // Sorotan hangat lembut di atas area main (pure lantai)
  const areaLight = new THREE.PointLight(0xffefc2, 0.9, 4.2, 1.8);
  areaLight.position.set(centerX, 1.55, centerZ);
  group.add(areaLight);

  const dealerBtn = createDealerButton();
  group.add(dealerBtn);

  // Tumpukan chip pot langsung di lantai
  const potChipsGroup = new THREE.Group();
  potChipsGroup.position.set(centerX, 0.0005, centerZ - 0.13);
  const chipColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b];
  const chipMeshes = [];
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.009, 16),
      new THREE.MeshStandardMaterial({
        color: chipColors[i % chipColors.length],
        roughness: 0.35,
      })
    );
    const stack = i % 4;
    const heightIdx = Math.floor(i / 4);
    c.position.set((stack - 1.5) * 0.052, 0.0045 + heightIdx * 0.01, (stack % 2) * 0.024);
    c.castShadow = true;
    c.receiveShadow = true;
    c.visible = false;
    potChipsGroup.add(c);
    chipMeshes.push(c);
  }
  group.add(potChipsGroup);

  // 5 kartu komunitas rata di keramik lantai
  const communityPivot = new THREE.Group();
  communityPivot.position.set(centerX, floorY, centerZ + 0.02);
  const communityCards = [];
  for (let i = 0; i < 5; i++) {
    const rig = createCardRig(cardBackTex, 0.082, 0.114);
    rig.holder.position.set((i - 2) * 0.094, 0, 0);
    communityPivot.add(rig.holder);
    communityCards.push(rig);
  }
  group.add(communityPivot);

  // Pool partikel confetti pemenang (muncul saat showdown)
  const confettiColors = [0xfde047, 0x4ade80, 0x38bdf8, 0xfb7185, 0xf97316, 0xe879f9, 0xf8fafc];
  const confettiGeo = new THREE.PlaneGeometry(0.024, 0.013);
  const confettiMats = confettiColors.map(
    (hex) => new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide })
  );
  const confettiParticles = [];
  for (let i = 0; i < 110; i++) {
    const mesh = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
    mesh.visible = false;
    group.add(mesh);
    confettiParticles.push({
      mesh,
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Sprite sementara untuk emote 3D & floating action badge
  const floatingSprites = [];
  const activePranks = [];
  const seatHitBounces = seats.map(() => 0);

  let latestTurnSeat = -1;
  let latestMySeat = -1;
  let latestWinnerSeats = new Set();
  let activeTimerSeat = -1;
  let activeTimerProgress = null;
  let lastElapsed = null;

  const seatObjects = seats.map((cfg, idx) => {
    const seatGroup = new THREE.Group();
    seatGroup.position.set(cfg.x, 0, cfg.z);

    const dir = new THREE.Vector3(centerX - cfg.x, 0, centerZ - cfg.z).normalize();
    const faceAngle = Math.atan2(dir.x, dir.z);
    const colorHex = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b][idx];

    const turnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.305, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    turnRing.rotation.x = -Math.PI / 2;
    turnRing.position.y = 0.0028;
    turnRing.renderOrder = 1;
    turnRing.visible = false;
    seatGroup.add(turnRing);

    const timerArc = createFloorTimerArc();
    seatGroup.add(timerArc.mesh);

    const winRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    winRing.rotation.x = -Math.PI / 2;
    winRing.position.y = 0.0048;
    winRing.renderOrder = 3;
    winRing.visible = false;
    seatGroup.add(winRing);

    const av = buildCrossLeggedAvatar(colorHex);
    av.avatar.rotation.y = faceAngle;
    av.avatar.visible = false;
    seatGroup.add(av.avatar);

    const nameplate = createNameplateSprite();
    nameplate.sprite.position.set(0, 0.77, 0);
    nameplate.sprite.visible = false;
    seatGroup.add(nameplate.sprite);

    group.add(seatGroup);

    const cardRight = new THREE.Vector3(-dir.z, 0, dir.x);
    const holeCards = [0, 1].map((cIdx) => {
      const rig = createCardRig(cardBackTex, 0.078, 0.11);
      const sideOffset = (cIdx - 0.5) * 0.092;
      const dist = 0.50;
      rig.holder.position.set(
        centerX - dir.x * dist + cardRight.x * sideOffset,
        floorY,
        centerZ - dir.z * dist + cardRight.z * sideOffset
      );
      rig.holder.rotation.y = faceAngle + Math.PI + (cIdx === 0 ? 0.08 : -0.08);
      group.add(rig.holder);
      return rig;
    });

    const betGroup = new THREE.Group();
    betGroup.position.set(centerX - dir.x * 0.30, 0.0005, centerZ - dir.z * 0.30);
    const betChips = [];
    for (let b = 0; b < 6; b++) {
      const bc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14),
        new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0xf59e0b : 0xdc2626, roughness: 0.38 })
      );
      bc.position.y = 0.004 + b * 0.009;
      bc.castShadow = true;
      bc.receiveShadow = true;
      bc.visible = false;
      betGroup.add(bc);
      betChips.push(bc);
    }
    group.add(betGroup);

    return {
      ...av,
      turnRing,
      timerArc,
      winRing,
      nameplate,
      holeCards,
      betChips,
      dir,
      faceAngle,
    };
  });

  scene.add(group);

  function addFloatingSprite({ seatIndex, canvas, scaleW, scaleH, rise, duration, ySelf, yOther, selfDist = 0.44 }) {
    const cfg = seats[seatIndex] || seats[0];
    const so = seatObjects[seatIndex] || seatObjects[0];
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    mat.dispose(); // sprite memakai SpriteMaterial
    const sMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      opacity: 1,
    });
    const sprite = new THREE.Sprite(sMat);
    const isSelf = seatIndex === latestMySeat;
    const startX = isSelf ? centerX - so.dir.x * selfDist : cfg.x;
    const startZ = isSelf ? centerZ - so.dir.z * selfDist : cfg.z;
    const startY = isSelf ? ySelf : yOther;

    sprite.position.set(startX, startY, startZ);
    sprite.scale.set(0.01, 0.01, 1);
    sprite.renderOrder = 20;
    group.add(sprite);

    floatingSprites.push({
      sprite,
      tex,
      mat: sMat,
      startX,
      startY,
      startZ,
      scaleW,
      scaleH,
      rise,
      age: 0,
      duration,
      swayPhase: Math.random() * Math.PI * 2,
    });
  }

  function spawnEmote(seatIndex, emoji) {
    if (seatIndex < 0 || seatIndex >= seats.length) return;
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(15, 23, 20, 0.88)';
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(96, 96, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '88px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(emoji || '🔥').slice(0, 4), 96, 102);

    addFloatingSprite({
      seatIndex,
      canvas,
      scaleW: 0.34,
      scaleH: 0.34,
      rise: 0.48,
      duration: 2.5,
      ySelf: 0.28,
      yOther: 0.98,
      selfDist: 0.46,
    });
  }

  function spawnActionBadge(seatIndex, action, amountText = '') {
    if (seatIndex < 0 || seatIndex >= seats.length || !action) return;
    const st = makeActionBadgeStyle(action);
    const fullLabel = amountText && (st.label.includes('CALL') || st.label.includes('RAISE'))
      ? `${st.label} ${amountText}`
      : st.label;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 84;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = st.bg;
    ctx.strokeStyle = st.border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, 236, 64, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fullLabel, 128, 44);

    addFloatingSprite({
      seatIndex,
      canvas,
      scaleW: 0.44,
      scaleH: 0.145,
      rise: 0.28,
      duration: 1.85,
      ySelf: 0.22,
      yOther: 0.96,
      selfDist: 0.32,
    });
  }

  function spawnConfetti(winnerSeatIndices = []) {
    const origins = [{ x: centerX, y: 0.18, z: centerZ }];
    winnerSeatIndices.forEach((idx) => {
      const s = seats[idx];
      if (s) origins.push({ x: s.x, y: 0.56, z: s.z });
    });

    confettiParticles.forEach((p, idx) => {
      const o = origins[idx % origins.length];
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.55 + Math.random() * 1.45;
      p.mesh.position.set(
        o.x + (Math.random() - 0.5) * 0.22,
        o.y + Math.random() * 0.12,
        o.z + (Math.random() - 0.5) * 0.22
      );
      p.vel.set(
        Math.cos(angle) * spread,
        2.0 + Math.random() * 1.6,
        Math.sin(angle) * spread
      );
      p.spin.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14
      );
      p.life = 0;
      p.maxLife = 2.6 + Math.random() * 1.4;
      p.mesh.scale.set(1, 1, 1);
      p.mesh.visible = true;
    });
  }

  function getSeatImpactPoint(seatIndex) {
    const cfg = seats[seatIndex] || seats[0];
    const so = seatObjects[seatIndex] || seatObjects[0];
    const isSelf = seatIndex === latestMySeat;
    if (isSelf) {
      return new THREE.Vector3(
        centerX - so.dir.x * 0.44,
        0.72,
        centerZ - so.dir.z * 0.44
      );
    }
    return new THREE.Vector3(cfg.x, 0.56, cfg.z);
  }

  function spawnPrank(fromSeat, toSeat, prank) {
    if (toSeat < 0 || toSeat >= seats.length) return;
    const targetSo = seatObjects[toSeat];
    const hitPos = getSeatImpactPoint(toSeat);
    const rightVec = new THREE.Vector3(-targetSo.dir.z, 0, targetSo.dir.x);

    if (prank === 'gallon') {
      const pivot = new THREE.Group();
      pivot.position.copy(hitPos).addScaledVector(rightVec, 0.28);
      pivot.rotation.y = targetSo.faceAngle;

      const gallon = createGallonMesh();
      gallon.position.set(-0.04, 0.02, 0);
      gallon.rotation.z = -0.3;
      pivot.add(gallon);
      group.add(pivot);

      activePranks.push({
        type: 'gallon',
        root: pivot,
        gallon,
        toSeat,
        age: 0,
        duration: 1.35,
        hitDone: false,
        basePos: pivot.position.clone(),
        hitPos: hitPos.clone(),
      });
      return;
    }

    if (prank === 'pee') {
      const fIdx = fromSeat >= 0 && fromSeat < seats.length ? fromSeat : 0;
      const fCfg = seats[fIdx];
      const fSo = seatObjects[fIdx];
      const isSelfShooter = fIdx === latestMySeat;

      const startPos = isSelfShooter
        ? new THREE.Vector3(fCfg.x + fSo.dir.x * 0.30, 0.24, fCfg.z + fSo.dir.z * 0.30)
        : new THREE.Vector3(fCfg.x + fSo.dir.x * 0.14, 0.18, fCfg.z + fSo.dir.z * 0.14);

      let endPos;
      let hitOnFloor = false;
      if (toSeat >= 0 && toSeat < seats.length && toSeat !== fIdx) {
        const tCfg = seats[toSeat];
        const tSo = seatObjects[toSeat];
        const isSelfTarget = toSeat === latestMySeat;
        endPos = isSelfTarget
          ? new THREE.Vector3(tCfg.x + tSo.dir.x * 0.30, 0.24, tCfg.z + tSo.dir.z * 0.30)
          : new THREE.Vector3(tCfg.x + tSo.dir.x * 0.08, 0.33, tCfg.z + tSo.dir.z * 0.08);
      } else {
        hitOnFloor = true;
        endPos = new THREE.Vector3(
          centerX - fSo.dir.x * 0.18,
          0.015,
          centerZ - fSo.dir.z * 0.18
        );
      }

      const peeRoot = new THREE.Group();
      const dropGeo = new THREE.SphereGeometry(0.021, 8, 8);
      const splashGeo = new THREE.SphereGeometry(0.011, 6, 6);
      const dropMatA = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.94,
      });
      const dropMatB = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88,
      });
      const puddleGeo = new THREE.CircleGeometry(0.14, 24);
      const puddleMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const puddle = new THREE.Mesh(puddleGeo, puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(endPos.x, 0.0045, endPos.z);
      puddle.scale.set(0.01, 0.01, 1);
      peeRoot.add(puddle);
      group.add(peeRoot);

      const dist = startPos.distanceTo(endPos);
      const flightTime = THREE.MathUtils.clamp(dist * 0.42, 0.56, 0.74);
      const gravity = 5.4;

      activePranks.push({
        type: 'pee',
        root: peeRoot,
        fromSeat: fIdx,
        toSeat,
        hitOnFloor,
        startPos,
        endPos,
        flightTime,
        gravity,
        emitDuration: 1.85,
        emitAccum: 0,
        emitInterval: 0.032,
        age: 0,
        duration: 1.85 + flightTime + 0.95,
        dropGeo,
        splashGeo,
        dropMatA,
        dropMatB,
        puddle,
        puddleGeo,
        puddleMat,
        impactStarted: false,
        drops: [],
        splashes: [],
      });
      return;
    }

    if (prank === 'sandal') {
      const startPos = getSeatImpactPoint(fromSeat >= 0 ? fromSeat : 0);
      startPos.y += 0.08;
      const sandal = createSandalMesh();
      sandal.position.copy(startPos);
      group.add(sandal);

      activePranks.push({
        type: 'sandal',
        root: sandal,
        toSeat,
        age: 0,
        duration: 1.15,
        hitDone: false,
        startPos,
        hitPos: hitPos.clone(),
      });
      return;
    }

    if (prank === 'water') {
      const splashGroup = new THREE.Group();
      const dropGeo = new THREE.SphereGeometry(0.018, 7, 7);
      const drops = [];
      for (let i = 0; i < 34; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xe0f2fe : 0x38bdf8,
          transparent: true,
          opacity: 0.9,
        });
        const m = new THREE.Mesh(dropGeo, mat);
        m.position.set(
          hitPos.x + (Math.random() - 0.5) * 0.24,
          hitPos.y + 0.55 + Math.random() * 0.35,
          hitPos.z + (Math.random() - 0.5) * 0.24
        );
        splashGroup.add(m);
        drops.push({
          mesh: m,
          mat,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.95,
            -0.7 - Math.random() * 1.1,
            (Math.random() - 0.5) * 0.95
          ),
        });
      }
      group.add(splashGroup);
      seatHitBounces[toSeat] = 0.65;

      activePranks.push({
        type: 'water',
        root: splashGroup,
        drops,
        toSeat,
        age: 0,
        duration: 1.25,
      });
    }
  }

  function setTurnTimer(seatIndex, progress) {
    activeTimerSeat = seatIndex;
    activeTimerProgress = progress;
  }

  const tableColliders = [];

  function updateState(state, mySeatIndex) {
    latestMySeat = mySeatIndex;
    if (!state) {
      latestTurnSeat = -1;
      latestWinnerSeats = new Set();
      activeTimerSeat = -1;
      activeTimerProgress = null;
      communityCards.forEach((r) => { r.holder.visible = false; });
      chipMeshes.forEach((c) => { c.visible = false; });
      dealerBtn.visible = false;
      seatObjects.forEach((so) => {
        so.avatar.visible = false;
        so.turnRing.visible = false;
        so.timerArc.mesh.visible = false;
        so.winRing.visible = false;
        so.nameplate.sprite.visible = false;
        so.holeCards.forEach((r) => { r.holder.visible = false; });
        so.betChips.forEach((c) => { c.visible = false; });
      });
      return;
    }

    latestTurnSeat = state.turnSeat;
    latestWinnerSeats = new Set((state.winners || []).map((w) => w.seatIndex));

    const refSeat = mySeatIndex >= 0 ? mySeatIndex : 0;
    communityPivot.rotation.y = seatObjects[refSeat].faceAngle + Math.PI;

    for (let i = 0; i < 5; i++) {
      const data = state.community?.[i];
      const rig = communityCards[i];
      if (data) {
        rig.holder.visible = true;
        rig.mesh.material[2].map = createCardFrontTexture(data);
        rig.mesh.material[2].needsUpdate = true;
        rig.targetY = 0;
      } else {
        rig.holder.visible = false;
      }
    }

    const visibleChips = state.pot > 0 ? Math.min(18, Math.max(2, Math.ceil(state.pot / 50))) : 0;
    chipMeshes.forEach((c, idx) => {
      c.visible = idx < visibleChips;
    });

    if (state.dealerSeat >= 0 && seatObjects[state.dealerSeat]) {
      const d = seatObjects[state.dealerSeat].dir;
      dealerBtn.visible = true;
      dealerBtn.position.set(centerX - d.x * 0.25, 0.0065, centerZ - d.z * 0.25);
    } else {
      dealerBtn.visible = false;
    }

    seatObjects.forEach((so, idx) => {
      const p = state.seats?.[idx];
      if (!p) {
        so.avatar.visible = false;
        so.turnRing.visible = false;
        so.timerArc.mesh.visible = false;
        so.winRing.visible = false;
        so.nameplate.sprite.visible = false;
        so.holeCards.forEach((r) => { r.holder.visible = false; });
        so.betChips.forEach((c) => { c.visible = false; });
        return;
      }

      const isSelf = idx === mySeatIndex;
      const isTurn = state.turnSeat === idx && state.stage !== 'waiting' && state.stage !== 'showdown';
      const isWinner = state.stage === 'showdown' && latestWinnerSeats.has(idx);

      so.avatar.visible = !isSelf;
      so.torsoMat.color.set(p.color || '#3b82f6');
      so.armL.material.color.set(p.color || '#3b82f6');
      so.armR.material.color.set(p.color || '#3b82f6');

      so.turnRing.visible = isTurn;
      so.winRing.visible = isWinner;

      const betCount = p.currentBet > 0 ? Math.min(6, Math.max(1, Math.ceil(p.currentBet / 20))) : 0;
      so.betChips.forEach((c, bIdx) => {
        c.visible = bIdx < betCount;
      });

      if (!isSelf) {
        const badge = isWinner
          ? 'MENANG!'
          : p.folded
          ? 'Fold'
          : isTurn
          ? 'Giliran'
          : p.lastAction || '';
        so.nameplate.sprite.visible = true;
        so.nameplate.draw(p.name, p.chips, badge, isTurn, isWinner);
      } else {
        so.nameplate.sprite.visible = false;
      }

      for (let cIdx = 0; cIdx < 2; cIdx++) {
        const rig = so.holeCards[cIdx];
        const cardData = p.hand?.[cIdx];
        if (!p.inHand || p.folded || p.cardCount === 0) {
          rig.holder.visible = false;
        } else {
          rig.holder.visible = true;
          rig.mesh.material[2].map = cardData ? createCardFrontTexture(cardData) : cardBackTex;
          rig.mesh.material[2].needsUpdate = true;
          if (isSelf) {
            rig.targetY = isTurn ? 0.044 : 0.028;
            rig.targetTiltX = 0.36;
          } else {
            rig.targetY = 0;
            rig.targetTiltX = 0;
          }
        }
      }
    });
  }

  function update(elapsedTime = 0) {
    const dt = lastElapsed === null ? 0.016 : Math.min(0.05, Math.max(0.001, elapsedTime - lastElapsed));
    lastElapsed = elapsedTime;

    const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 5.2);
    const breath = Math.sin(elapsedTime * 2.1);

    seatObjects.forEach((so, idx) => {
      const showArc = idx === activeTimerSeat && activeTimerProgress !== null && so.turnRing.visible;
      so.timerArc.mesh.visible = showArc;
      if (showArc) {
        so.timerArc.draw(activeTimerProgress);
      }

      if (so.turnRing.visible) {
        const urgent = idx === activeTimerSeat && activeTimerProgress !== null && activeTimerProgress <= 0.2;
        const speedPulse = urgent ? 0.5 + 0.5 * Math.sin(elapsedTime * 14) : pulse;
        const s = 0.96 + speedPulse * 0.14;
        so.turnRing.scale.set(s, s, 1);
        so.turnRing.material.opacity = 0.4 + speedPulse * 0.55;
        so.turnRing.material.color.setHex(urgent ? 0xef4444 : 0xfde047);
      }
      if (so.winRing.visible) {
        const s = 0.95 + Math.sin(elapsedTime * 7.0) * 0.16;
        so.winRing.scale.set(s, s, 1);
        so.winRing.material.opacity = 0.5 + 0.45 * Math.abs(Math.sin(elapsedTime * 6.0));
      }
      // Animasi getokan/bounce pada badan avatar saat terkena prank
      if (seatHitBounces[idx] > 0) {
        seatHitBounces[idx] = Math.max(0, seatHitBounces[idx] - dt * 2.4);
      }
      const hb = seatHitBounces[idx];
      if (so.avatar.visible) {
        const squash = hb > 0 ? Math.sin(hb * Math.PI) * 0.16 : 0;
        so.upperBody.position.y =
          breath * 0.008 +
          (idx === latestTurnSeat ? Math.sin(elapsedTime * 4) * 0.01 : 0) -
          squash * 0.14;
        so.upperBody.scale.set(1 + squash * 0.7, 1 - squash, 1 + squash * 0.7);
        so.upperBody.rotation.x = hb > 0 ? Math.sin(hb * Math.PI * 2) * 0.24 : 0;
      }
      so.holeCards.forEach((rig) => {
        if (!rig.holder.visible) return;
        rig.mesh.position.y = THREE.MathUtils.lerp(rig.mesh.position.y, rig.targetY, 0.16);
        rig.mesh.rotation.x = THREE.MathUtils.lerp(rig.mesh.rotation.x, rig.targetTiltX, 0.16);
      });
    });

    // Update partikel confetti
    for (let i = 0; i < confettiParticles.length; i++) {
      const p = confettiParticles[i];
      if (!p.mesh.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 4.6 * dt;
      p.vel.multiplyScalar(0.985);
      p.vel.x += Math.sin(elapsedTime * 5 + p.phase) * 0.65 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;

      if (p.mesh.position.y < 0.008) {
        p.mesh.position.y = 0.008;
        p.vel.y *= -0.22;
        p.vel.x *= 0.72;
        p.vel.z *= 0.72;
      }

      const remain = p.maxLife - p.life;
      if (remain < 0.8) {
        const sc = Math.max(0.01, remain / 0.8);
        p.mesh.scale.set(sc, sc, sc);
      }
    }

    // Update sprite emote & action badge melayang
    for (let i = floatingSprites.length - 1; i >= 0; i--) {
      const fs = floatingSprites[i];
      fs.age += dt;
      if (fs.age >= fs.duration) {
        group.remove(fs.sprite);
        fs.tex.dispose();
        fs.mat.dispose();
        floatingSprites.splice(i, 1);
        continue;
      }
      const t = fs.age / fs.duration;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const pop = t < 0.12 ? 0.25 + (t / 0.12) * 0.9 : t < 0.22 ? 1.15 - ((t - 0.12) / 0.1) * 0.15 : 1.0;

      fs.sprite.position.set(
        fs.startX + Math.sin(fs.age * 3.8 + fs.swayPhase) * 0.028,
        fs.startY + easeOut * fs.rise,
        fs.startZ
      );
      fs.sprite.scale.set(fs.scaleW * pop, fs.scaleH * pop, 1);
      fs.mat.opacity = t > 0.68 ? Math.max(0, 1 - (t - 0.68) / 0.32) : 1;
    }
    // Update animasi prank (galon, sandal, guyur air)
    for (let i = activePranks.length - 1; i >= 0; i--) {
      const pr = activePranks[i];
      pr.age += dt;
      if (pr.age >= pr.duration) {
        group.remove(pr.root);
        if (pr.type === 'pee') {
        pr.dropGeo.dispose();
        pr.splashGeo.dispose();
        pr.puddleGeo.dispose();
        pr.dropMatA.dispose();
        pr.dropMatB.dispose();
        pr.puddleMat.dispose();
        } else {
        disposeGroup(pr.root);
        }
        activePranks.splice(i, 1);
        continue;
      }

      if (pr.type === 'gallon') {
        const t = pr.age;
        if (t < 0.22) {
          // Tarik galon ke belakang (ancang-ancang)
          const p = t / 0.22;
          pr.root.rotation.z = THREE.MathUtils.lerp(0, -1.05, p * p);
          pr.root.position.y = pr.basePos.y + p * 0.22;
        } else if (t < 0.36) {
          // Ayunkan cepat menggetok kepala target
          const p = (t - 0.22) / 0.14;
          pr.root.rotation.z = THREE.MathUtils.lerp(-1.05, 1.35, p * p);
          pr.root.position.y = pr.basePos.y + 0.22 - p * 0.22;
        } else {
          if (!pr.hitDone) {
            pr.hitDone = true;
            seatHitBounces[pr.toSeat] = 1.0;
            addFloatingSprite({
              seatIndex: pr.toSeat,
              canvas: createBonkStarCanvas('BONK!'),
              scaleW: 0.42,
              scaleH: 0.21,
              rise: 0.34,
              duration: 1.05,
              ySelf: 0.32,
              yOther: 0.94,
              selfDist: 0.42,
            });
          }
          // Memantul & menghilang halus
          const p = (t - 0.36) / (pr.duration - 0.36);
          pr.root.rotation.z = 1.35 - Math.sin(p * Math.PI) * 0.65;
          pr.root.position.y = pr.basePos.y + Math.sin(p * Math.PI) * 0.28;
          const sc = p > 0.65 ? Math.max(0.01, 1 - (p - 0.65) / 0.35) : 1;
          pr.root.scale.set(sc, sc, sc);
        }
      } else if (pr.type === 'sandal') {
        const hitTime = 0.42;
        if (pr.age <= hitTime) {
          const p = pr.age / hitTime;
          pr.root.position.lerpVectors(pr.startPos, pr.hitPos, p);
          pr.root.position.y += Math.sin(p * Math.PI) * 0.42;
          pr.root.rotation.x += dt * 18;
          pr.root.rotation.z += dt * 12;
        } else {
          if (!pr.hitDone) {
            pr.hitDone = true;
            seatHitBounces[pr.toSeat] = 0.85;
            addFloatingSprite({
              seatIndex: pr.toSeat,
              canvas: createBonkStarCanvas('PLAK!'),
              scaleW: 0.38,
              scaleH: 0.19,
              rise: 0.3,
              duration: 0.95,
              ySelf: 0.3,
              yOther: 0.92,
              selfDist: 0.42,
            });
          }
          const p = (pr.age - hitTime) / (pr.duration - hitTime);
          pr.root.position.y = Math.max(0.02, pr.hitPos.y + (0.45 * p - 1.5 * p * p));
          pr.root.rotation.x += dt * 10;
          const sc = p > 0.5 ? Math.max(0.01, 1 - (p - 0.5) / 0.5) : 1;
          pr.root.scale.set(sc, sc, sc);
        }
      } else if (pr.type === 'water') {
        const fade = pr.age > 0.7 ? Math.max(0, 1 - (pr.age - 0.7) / 0.55) : 1;
        for (const d of pr.drops) {
          d.vel.y -= 5.2 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          if (d.mesh.position.y < 0.015) {
            d.mesh.position.y = 0.015;
            d.vel.y *= -0.18;
            d.vel.x *= 0.65;
            d.vel.z *= 0.65;
          }
          d.mat.opacity = 0.9 * fade;
        }
      } else if (pr.type === 'pee') {
     // Pancarkan tetesan biru sepanjang emitDuration
     if (pr.age <= pr.emitDuration) {
       pr.emitAccum += dt;
       while (pr.emitAccum >= pr.emitInterval) {
         pr.emitAccum -= pr.emitInterval;
         const g = pr.gravity;
         const tF = pr.flightTime * (0.95 + Math.random() * 0.1);
         const jitterX = (Math.random() - 0.5) * 0.035;
         const jitterZ = (Math.random() - 0.5) * 0.035;

         const vx = (pr.endPos.x + jitterX - pr.startPos.x) / tF;
         const vz = (pr.endPos.z + jitterZ - pr.startPos.z) / tF;
         const vy = (pr.endPos.y - pr.startPos.y + 0.5 * g * tF * tF) / tF;

         const mesh = new THREE.Mesh(
           pr.dropGeo,
           Math.random() < 0.55 ? pr.dropMatA : pr.dropMatB
         );
         mesh.position.copy(pr.startPos);
         mesh.scale.set(0.85, 0.85, 1.85);
         pr.root.add(mesh);

         pr.drops.push({
           mesh,
           vel: new THREE.Vector3(vx, vy, vz),
           life: 0,
           maxLife: tF + 0.04,
         });
       }
     }

     // Gerakkan tetesan utama sepanjang parabola
     for (let dIdx = pr.drops.length - 1; dIdx >= 0; dIdx--) {
       const d = pr.drops[dIdx];
       d.life += dt;
       d.vel.y -= pr.gravity * dt;
       d.mesh.position.addScaledVector(d.vel, dt);
       d.mesh.lookAt(
         d.mesh.position.x + d.vel.x,
         d.mesh.position.y + d.vel.y,
         d.mesh.position.z + d.vel.z
       );

       if (d.life >= d.maxLife || d.mesh.position.y <= 0.015) {
         const impactPos = d.mesh.position.clone();
         pr.root.remove(d.mesh);
         pr.drops.splice(dIdx, 1);

         if (!pr.impactStarted) pr.impactStarted = true;
         if (!pr.hitOnFloor && pr.toSeat >= 0) {
           seatHitBounces[pr.toSeat] = Math.max(seatHitBounces[pr.toSeat], 0.3);
         }

         // Spawn percikan kecil saat tetesan mendarat
         const spCount = pr.hitOnFloor ? 3 : 2;
         for (let s = 0; s < spCount; s++) {
           const sm = new THREE.Mesh(
             pr.splashGeo,
             s % 2 === 0 ? pr.dropMatB : pr.dropMatA
           );
           sm.position.copy(impactPos);
           pr.root.add(sm);
           const ang = Math.random() * Math.PI * 2;
           const spd = 0.28 + Math.random() * 0.55;
           pr.splashes.push({
             mesh: sm,
             vel: new THREE.Vector3(
               Math.cos(ang) * spd,
               0.55 + Math.random() * 0.75,
               Math.sin(ang) * spd
             ),
             life: 0,
             maxLife: 0.32 + Math.random() * 0.22,
           });
         }
       }
     }

     // Update partikel percikan
     for (let sIdx = pr.splashes.length - 1; sIdx >= 0; sIdx--) {
       const sp = pr.splashes[sIdx];
       sp.life += dt;
       if (sp.life >= sp.maxLife) {
         pr.root.remove(sp.mesh);
         pr.splashes.splice(sIdx, 1);
         continue;
       }
       sp.vel.y -= 4.8 * dt;
       sp.mesh.position.addScaledVector(sp.vel, dt);
       if (sp.mesh.position.y < 0.01) {
         sp.mesh.position.y = 0.01;
         sp.vel.y *= -0.15;
       }
       const k = Math.max(0.05, 1 - sp.life / sp.maxLife);
       sp.mesh.scale.set(k, k, k);
     }

     // Genangan tipis biru di titik jatuh (hilang perlahan di akhir durasi)
     const fadeOut = pr.age > pr.duration - 0.85
       ? Math.max(0, (pr.duration - pr.age) / 0.85)
       : 1;
     if (pr.impactStarted && pr.hitOnFloor) {
       const grow = Math.min(1, (pr.age - pr.flightTime) / 1.1);
       const sc = 0.25 + grow * 0.95;
       pr.puddle.scale.set(sc, sc, 1);
       pr.puddleMat.opacity = 0.55 * fadeOut;
     }
     pr.dropMatA.opacity = 0.94 * fadeOut;
     pr.dropMatB.opacity = 0.88 * fadeOut;
   }
    }

    const targetIntensity = latestWinnerSeats.size > 0
      ? 1.85 + Math.sin(elapsedTime * 8) * 0.35
      : latestTurnSeat >= 0
      ? 1.35 + pulse * 0.2
      : 0.9;
    areaLight.intensity = THREE.MathUtils.lerp(areaLight.intensity, targetIntensity, 0.08);
    areaLight.color.setHex(latestWinnerSeats.size > 0 ? 0xfef08a : 0xffefc2);
  }
  
//   galon
  function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      } else {
        if (obj.material.map) obj.material.map.dispose();
        obj.material.dispose();
      }
    }
  });
}

function createGallonMesh() {
  const g = new THREE.Group();
  const plasticMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    roughness: 0.22,
    metalness: 0.06,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.45,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
  });

  // Badan galon 19L
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.29, 18), plasticMat);
  body.position.y = 0.145;
  body.castShadow = true;
  g.add(body);

  // Sabuk label tengah
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.085, 18), labelMat);
  label.position.y = 0.15;
  g.add(label);

  // Bahu mengerucut & leher galon
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.115, 0.085, 18), plasticMat);
  shoulder.position.y = 0.33;
  shoulder.castShadow = true;
  g.add(shoulder);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.055, 14), plasticMat);
  neck.position.y = 0.39;
  g.add(neck);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.025, 14), capMat);
  cap.position.y = 0.422;
  g.add(cap);

  return g;
}

function createSandalMesh() {
  const g = new THREE.Group();
  const sole = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.018, 0.21),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
  );
  sole.castShadow = true;
  g.add(sole);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.01, 0.212),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 })
  );
  stripe.position.y = -0.005;
  g.add(stripe);

  const strapMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.026, 0.085), strapMat);
  strapL.position.set(-0.022, 0.018, 0.018);
  strapL.rotation.y = 0.38;
  const strapR = strapL.clone();
  strapR.position.x = 0.022;
  strapR.rotation.y = -0.38;
  g.add(strapL, strapR);

  return g;
}

function createBonkStarCanvas(text = 'BONK!') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 18, 228, 92, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 66);
  return canvas;
}

return {
    group,
    tableColliders,
    updateState,
    update,
    setTurnTimer,
    spawnEmote,
    spawnActionBadge,
    spawnConfetti,
    spawnPrank,
  };
}