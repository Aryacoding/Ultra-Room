import * as THREE from 'three';
import { createCardBackTexture, createCardFrontTexture } from './cards.js';

export const TABLE_CONFIG = {
  centerX: 0.25,
  centerZ: 1.98,
  tableRadius: 0.44,
  tableHeight: 0.36,
  seatRadius: 0.72,
  seatEyeY: 0.92,
  interactDistance: 1.85,
  seats: [
    { x: 0.25, z: 2.70, angle: 0 },            // 0: Selatan (hadap Utara)
    { x: -0.47, z: 1.98, angle: -Math.PI / 2 }, // 1: Barat (hadap Timur)
    { x: 0.25, z: 1.26, angle: Math.PI },       // 2: Utara (hadap Selatan)
    { x: 0.97, z: 1.98, angle: Math.PI / 2 },   // 3: Timur (hadap Barat)
  ],
};

function createFeltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  grad.addColorStop(0, '#1f7a49');
  grad.addColorStop(0.72, '#145a34');
  grad.addColorStop(1, '#0e4125');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createNameplateSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.56, 0.21, 1);

  let lastKey = '';
  function draw(name, chips, badge, isTurn) {
    const key = `${name}|${chips}|${badge}|${isTurn}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = isTurn ? 'rgba(20, 83, 45, 0.92)' : 'rgba(15, 20, 18, 0.84)';
    ctx.strokeStyle = isTurn ? '#fde047' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = isTurn ? 5 : 3;
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 80, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 14), 128, 36);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${chips} chip${badge ? ` • ${badge}` : ''}`, 128, 66);

    tex.needsUpdate = true;
  }

  return { sprite, draw };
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
    new THREE.CylinderGeometry(0.032, 0.032, 0.012, 20),
    [
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }),
    ]
  );
  mesh.visible = false;
  return mesh;
}

function createCardMesh(cardBackTex) {
  const geo = new THREE.BoxGeometry(0.068, 0.004, 0.095);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
  const topMat = new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.45 });
  const botMat = new THREE.MeshStandardMaterial({ map: cardBackTex, roughness: 0.45 });
  const mesh = new THREE.Mesh(geo, [sideMat, sideMat, topMat, botMat, sideMat, sideMat]);
  mesh.castShadow = true;
  mesh.visible = false;
  return mesh;
}

export function buildPokerTable(scene) {
  const { centerX, centerZ, tableRadius, tableHeight, seats } = TABLE_CONFIG;
  const group = new THREE.Group();
  const cardBackTex = createCardBackTexture();

  // Meja poker lesehan bundar
  const feltMat = new THREE.MeshStandardMaterial({ map: createFeltTexture(), roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.62 });

  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(tableRadius - 0.03, tableRadius - 0.03, 0.04, 36),
    feltMat
  );
  tableTop.position.set(centerX, tableHeight - 0.02, centerZ);
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  group.add(tableTop);

  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(tableRadius - 0.015, 0.036, 12, 36),
    woodMat
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.set(centerX, tableHeight + 0.004, centerZ);
  rail.castShadow = true;
  rail.receiveShadow = true;
  group.add(rail);

  // 4 kaki meja pendek
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, tableHeight - 0.03, 10),
      woodMat
    );
    leg.position.set(
      centerX + Math.cos(a) * (tableRadius - 0.14),
      (tableHeight - 0.03) / 2,
      centerZ + Math.sin(a) * (tableRadius - 0.14)
    );
    leg.castShadow = true;
    group.add(leg);
  }

  // Dealer button
  const dealerBtn = createDealerButton();
  group.add(dealerBtn);

  // Tumpukan chip pot di tengah meja
  const potChipsGroup = new THREE.Group();
  potChipsGroup.position.set(centerX, tableHeight + 0.006, centerZ - 0.085);
  const chipColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b];
  const chipMeshes = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.008, 16),
      new THREE.MeshStandardMaterial({
        color: chipColors[i % chipColors.length],
        roughness: 0.4,
      })
    );
    const stack = i % 4;
    const heightIdx = Math.floor(i / 4);
    c.position.set((stack - 1.5) * 0.046, 0.004 + heightIdx * 0.009, (stack % 2) * 0.02);
    c.visible = false;
    potChipsGroup.add(c);
    chipMeshes.push(c);
  }
  group.add(potChipsGroup);

  // 5 Kartu komunitas di tengah meja
  const communityCards = [];
  for (let i = 0; i < 5; i++) {
    const cardMesh = createCardMesh(cardBackTex);
    cardMesh.position.set(centerX + (i - 2) * 0.082, tableHeight + 0.006, centerZ + 0.03);
    group.add(cardMesh);
    communityCards.push(cardMesh);
  }

  // 4 bantal lesehan, avatar 3D & 2 hole card per kursi
  const seatObjects = seats.map((cfg, idx) => {
    const seatGroup = new THREE.Group();
    seatGroup.position.set(cfg.x, 0, cfg.z);

    // Arah dari kursi menuju tengah meja
    const dir = new THREE.Vector3(centerX - cfg.x, 0, centerZ - cfg.z).normalize();
    const cushionColor = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b][idx];

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.21, 0.075, 18),
      new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.88 })
    );
    cushion.position.y = 0.0375;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    seatGroup.add(cushion);

    // Avatar 3D sederhana (muncul saat kursi ditempati pemain lain / bot)
    const avatar = new THREE.Group();
    avatar.lookAt(dir);
    const torsoMat = new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a77e, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.9 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), torsoMat);
    torso.position.y = 0.29;
    torso.castShadow = true;
    avatar.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), skinMat);
    head.position.y = 0.56;
    head.castShadow = true;
    avatar.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.116, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.position.y = 0.58;
    avatar.add(hair);

    const eyeGeo = new THREE.SphereGeometry(0.015, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.038, 0.56, 0.095);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.038;
    avatar.add(eyeL, eyeR);

    avatar.visible = false;
    seatGroup.add(avatar);

    const nameplate = createNameplateSprite();
    nameplate.sprite.position.set(0, 0.84, 0);
    nameplate.sprite.visible = false;
    seatGroup.add(nameplate.sprite);

    group.add(seatGroup);

    // 2 hole card diletakkan di tepi meja menghadap pemain di kursi ini
    const cardRight = new THREE.Vector3(-dir.z, 0, dir.x);
    const baseAngle = Math.atan2(dir.x, dir.z);
    const holeCards = [0, 1].map((cIdx) => {
      const cardMesh = createCardMesh(cardBackTex);
      const sideOffset = (cIdx - 0.5) * 0.076;
      const dist = 0.305;
      cardMesh.position.set(
        centerX - dir.x * dist + cardRight.x * sideOffset,
        tableHeight + 0.008,
        centerZ - dir.z * dist + cardRight.z * sideOffset
      );
      cardMesh.rotation.y = baseAngle + Math.PI + (cIdx === 0 ? 0.08 : -0.08);
      group.add(cardMesh);
      return cardMesh;
    });

    return { avatar, torsoMat, nameplate, holeCards, dir };
  });

  scene.add(group);

  // Collider meja (bantal tetap bisa didekati supaya pemain bebas pencet E)
  const tableColliders = [
    {
      minX: centerX - tableRadius,
      maxX: centerX + tableRadius,
      minZ: centerZ - tableRadius,
      maxZ: centerZ + tableRadius,
    },
  ];

  function updateState(state, mySeatIndex) {
    if (!state) {
      communityCards.forEach((c) => { c.visible = false; });
      chipMeshes.forEach((c) => { c.visible = false; });
      dealerBtn.visible = false;
      seatObjects.forEach((so) => {
        so.avatar.visible = false;
        so.nameplate.sprite.visible = false;
        so.holeCards.forEach((c) => { c.visible = false; });
      });
      return;
    }

    // Update kartu komunitas
    for (let i = 0; i < 5; i++) {
      const data = state.community?.[i];
      const mesh = communityCards[i];
      if (data) {
        mesh.visible = true;
        mesh.material[2].map = createCardFrontTexture(data);
        mesh.material[2].needsUpdate = true;
      } else {
        mesh.visible = false;
      }
    }

    // Update visual chip pot
    const visibleChips = state.pot > 0 ? Math.min(16, Math.max(2, Math.ceil(state.pot / 50))) : 0;
    chipMeshes.forEach((c, idx) => {
      c.visible = idx < visibleChips;
    });

    // Update dealer button
    if (state.dealerSeat >= 0 && seatObjects[state.dealerSeat]) {
      const d = seatObjects[state.dealerSeat].dir;
      dealerBtn.visible = true;
      dealerBtn.position.set(
        centerX - d.x * 0.21,
        tableHeight + 0.008,
        centerZ - d.z * 0.21
      );
    } else {
      dealerBtn.visible = false;
    }

    // Update kursi, avatar & kartu tiap pemain
    seatObjects.forEach((so, idx) => {
      const p = state.seats?.[idx];
      if (!p) {
        so.avatar.visible = false;
        so.nameplate.sprite.visible = false;
        so.holeCards.forEach((c) => { c.visible = false; });
        return;
      }

      const isSelf = idx === mySeatIndex;
      so.avatar.visible = !isSelf;
      so.torsoMat.color.set(p.color || '#3b82f6');

      if (!isSelf) {
        const badge = p.folded ? 'Fold' : state.turnSeat === idx ? 'Giliran' : p.lastAction || '';
        so.nameplate.sprite.visible = true;
        so.nameplate.draw(p.name, p.chips, badge, state.turnSeat === idx);
      } else {
        so.nameplate.sprite.visible = false;
      }

      for (let cIdx = 0; cIdx < 2; cIdx++) {
        const cardMesh = so.holeCards[cIdx];
        const cardData = p.hand?.[cIdx];
        if (!p.inHand || p.folded || p.cardCount === 0) {
          cardMesh.visible = false;
        } else {
          cardMesh.visible = true;
          cardMesh.material[2].map = cardData ? createCardFrontTexture(cardData) : cardBackTex;
          cardMesh.material[2].needsUpdate = true;
        }
      }
    });
  }

  return { group, tableColliders, updateState };
}