import * as THREE from 'three';
import { LAYOUT } from './layout.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function makeTex(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 1. Sprei hitam motif dinosaurus biru-toska/hijau + lis motif ujung utara (foto 12.49.12)
function createDinoSheetTexture() {
  const { canvas, ctx } = makeCanvas(512, 1024);

  ctx.fillStyle = '#11161c';
  ctx.fillRect(0, 0, 512, 1024);

  // Strip kain motif cerah di ujung kaki/utara
  ctx.fillStyle = '#d7decb';
  ctx.fillRect(0, 0, 512, 118);
  const stripColors = ['#e0895e', '#65a889', '#e2c260', '#5a8ea8'];
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = stripColors[i % stripColors.length];
    ctx.beginPath();
    ctx.arc(16 + i * 32, 36 + (i % 2) * 40, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bintang-bintang kuning tipis tersebar
  ctx.fillStyle = '#e8d78b';
  for (let i = 0; i < 36; i++) {
    const sx = (i * 97) % 480 + 16;
    const sy = 150 + ((i * 173) % 840);
    ctx.beginPath();
    ctx.arc(sx, sy, 4 + (i % 3) * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Siluet dinosaurus lucu
  const drawDino = (x, y, scale, color, flip = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flip, scale);
    ctx.fillStyle = color;
    // Badan
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leher & kepala
    ctx.beginPath();
    ctx.ellipse(36, -34, 15, 34, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(54, -56, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ekor
    ctx.beginPath();
    ctx.moveTo(-36, -4);
    ctx.lineTo(-82, 16);
    ctx.lineTo(-32, 18);
    ctx.closePath();
    ctx.fill();
    // Kaki
    ctx.fillRect(-26, 16, 14, 24);
    ctx.fillRect(10, 16, 14, 24);
    // Mata kecil
    ctx.fillStyle = '#11161c';
    ctx.beginPath();
    ctx.arc(58, -59, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const dinos = [
    [130, 260, 0.95, '#4eb39c', 1],
    [375, 320, 0.85, '#68b86a', -1],
    [195, 490, 1.05, '#5ba9c2', -1],
    [390, 560, 0.85, '#4eb39c', 1],
    [125, 720, 0.9, '#68b86a', 1],
    [340, 790, 1.0, '#5ba9c2', -1],
    [220, 910, 0.85, '#4eb39c', 1],
  ];
  dinos.forEach(([x, y, s, c, f]) => drawDino(x, y, s, c, f));

  return makeTex(canvas);
}

// 2. Layar laptop menyala (gaya dark editor biru sesuai foto 12.49.12)
function createLaptopScreenTexture() {
  const { canvas, ctx } = makeCanvas(512, 320);

  ctx.fillStyle = '#0e1726';
  ctx.fillRect(0, 0, 512, 320);

  // Header & sidebar
  ctx.fillStyle = '#17253d';
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillStyle = '#132036';
  ctx.fillRect(0, 28, 108, 292);

  // Baris kode warna lembut
  const lineColors = ['#58a6ff', '#7ee787', '#d2a8ff', '#a5d6ff', '#ffa657'];
  for (let i = 0; i < 14; i++) {
    const y = 48 + i * 18;
    const indent = (i % 4) * 18;
    ctx.fillStyle = lineColors[i % lineColors.length];
    ctx.fillRect(124 + indent, y, 70 + ((i * 53) % 190), 8);
  }

  // Dock bawah menyala biru
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 296, 512, 24);

  return makeTex(canvas);
}

// 3. Anyaman pintu lemari plastik krem (foto 12.49.16)
function createRattanTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);

  ctx.fillStyle = '#dfd3be';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? '#d2c4ac' : '#e6dcc8';
    ctx.fillRect(x, 0, 6, 256);
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = 'rgba(130, 114, 92, 0.25)';
      ctx.fillRect(x + 2, y + (x % 24 === 0 ? 0 : 8), 8, 3);
    }
  }

  ctx.strokeStyle = '#b9aa92';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  return makeTex(canvas);
}

// 4. Kardus cokelat bersih dengan lakban & label sederhana
function createCardboardTexture(labelText = '', greenBox = false) {
  const { canvas, ctx } = makeCanvas(256, 256);

  ctx.fillStyle = greenBox ? '#2e9e42' : '#bc8f61';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = greenBox ? 'rgba(20, 80, 30, 0.25)' : 'rgba(92, 60, 34, 0.14)';
  ctx.lineWidth = 3;
  for (let y = 16; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Lakban penutup atas
  ctx.fillStyle = greenBox ? '#1e2420' : '#c9a67d';
  ctx.fillRect(0, 0, 256, 24);

  if (labelText) {
    ctx.fillStyle = greenBox ? '#101412' : '#733b28';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, 128, 128);
    ctx.strokeStyle = greenBox ? '#d5f2d8' : '#733b28';
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 86, 164, 72);
  }

  return makeTex(canvas);
}

// 5. Panel depan kompor gas 1 tungku hitam
function createStoveFrontTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);

  ctx.fillStyle = '#1f2328';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#3b4f6e';
  ctx.fillRect(10, 14, 236, 18);

  ctx.fillStyle = '#e6edf5';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Rinnai', 20, 56);

  ctx.strokeStyle = '#9aa4b2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 74, 24, 0, Math.PI * 2);
  ctx.stroke();

  return makeTex(canvas);
}

function createHollowLathe(profile, material, segments = 24) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  const mat = material.clone();
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBoxCollider(list, cx, cz, w, d) {
  list.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
  });
}

export function buildFurniture(scene) {
  const furnitureGroup = new THREE.Group();
  const furnitureColliders = [];
  const { halfW, room1, partition12, room2, room3, room4 } = LAYOUT;

  const boxMatTan = new THREE.MeshStandardMaterial({ map: createCardboardTexture(''), roughness: 0.85 });
  const boxMatLabel = new THREE.MeshStandardMaterial({ map: createCardboardTexture('BOX'), roughness: 0.85 });
  const boxMatGreen = new THREE.MeshStandardMaterial({ map: createCardboardTexture('OCIRUS', true), roughness: 0.72 });
  const blackPlasticMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.55 });
  const greyPlasticMat = new THREE.MeshStandardMaterial({ color: 0x565c60, roughness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262a2e, metalness: 0.5, roughness: 0.45 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xd0d6dc, metalness: 0.78, roughness: 0.25 });

  // =========================================================
  // RUANG 1 — AREA DEPAN (z = 3.60 s/d 5.70)
  // =========================================================

  // 1. Baskom cucian hitam bulat di dekat dinding Barat (foto 12.49.07)
  const laundryBasin = new THREE.Group();
  laundryBasin.position.set(-halfW + 0.34, 0, 4.24);
  const basinMesh = createHollowLathe(
    [[0, 0], [0.18, 0], [0.245, 0.2], [0.262, 0.21], [0.24, 0.19], [0.175, 0.015], [0, 0.015]],
    blackPlasticMat,
    24
  );
  laundryBasin.add(basinMesh);
  // Tumpukan kain warna-warni bersih di dalam baskom
  const clothColors = [0x1c2530, 0x2b7cb3, 0x232629, 0xb8b8be, 0x9b5a34];
  clothColors.forEach((col, i) => {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 - i * 0.008, 12, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
    );
    const ang = (i / clothColors.length) * Math.PI * 2;
    mound.scale.set(1.25, 0.55, 1.0);
    mound.position.set(Math.cos(ang) * 0.08, 0.15 + (i % 2) * 0.04, Math.sin(ang) * 0.08);
    laundryBasin.add(mound);
  });
  furnitureGroup.add(laundryBasin);
  addBoxCollider(furnitureColliders, -halfW + 0.34, 4.24, 0.48, 0.48);

  // 2. Kardus + Helm motor di pilar sekat Ruang 1 (foto 12.49.08)
  const r1BoxX = halfW - 0.58;
  const r1BoxZ = room1.zMin + 0.24;
  const r1Box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.38), boxMatLabel);
  r1Box.position.set(r1BoxX, 0.24, r1BoxZ);
  r1Box.castShadow = true;
  r1Box.receiveShadow = true;
  furnitureGroup.add(r1Box);
  addBoxCollider(furnitureColliders, r1BoxX, r1BoxZ, 0.46, 0.38);

  // Helm motor hijau-hitam-putih di atas kardus
  const helmet = new THREE.Group();
  helmet.position.set(r1BoxX, 0.6, r1BoxZ);
  const hShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.72),
    new THREE.MeshStandardMaterial({ color: 0x203524, roughness: 0.28, metalness: 0.15 })
  );
  hShell.scale.set(1.0, 1.05, 1.15);
  hShell.castShadow = true;
  helmet.add(hShell);
  const hStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.018, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xe6ece4, roughness: 0.3 })
  );
  hStripe.rotation.x = Math.PI / 2;
  hStripe.position.y = -0.02;
  helmet.add(hStripe);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 16, 10, -0.9, 1.8, 0.75, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.85 })
  );
  visor.rotation.y = Math.PI / 2;
  helmet.add(visor);
  furnitureGroup.add(helmet);

  // 3. Bantal/tikar lipat hitam-krem di tepi dinding Timur Ruang 1 (foto 12.49.08)
  const foldMatGroup = new THREE.Group();
  foldMatGroup.position.set(halfW - 0.32, 0, 4.44);
  for (let i = 0; i < 2; i++) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.08, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.92 })
    );
    pad.position.y = 0.04 + i * 0.082;
    pad.castShadow = true;
    pad.receiveShadow = true;
    foldMatGroup.add(pad);

    // Lis pinggir krem
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.552, 0.018, 0.692),
      new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.88 })
    );
    trim.position.y = 0.04 + i * 0.082;
    foldMatGroup.add(trim);
  }
  // Kain/buku merah marun kecil di atas bantal lipat
  const maroonTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x6b2022, roughness: 0.88 })
  );
  maroonTop.position.set(0.03, 0.185, 0.02);
  foldMatGroup.add(maroonTop);
  furnitureGroup.add(foldMatGroup);

  // 4. Tumpukan kardus rak sepatu di dinding Timur dekat pintu depan (foto 12.49.08)
  const shoeBoxBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.5), boxMatTan);
  shoeBoxBase.position.set(halfW - 0.22, 0.11, 5.18);
  shoeBoxBase.castShadow = true;
  shoeBoxBase.receiveShadow = true;
  furnitureGroup.add(shoeBoxBase);

  const shoeBoxTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), boxMatTan);
  shoeBoxTop.position.set(halfW - 0.22, 0.3, 5.04);
  shoeBoxTop.castShadow = true;
  shoeBoxTop.receiveShadow = true;
  furnitureGroup.add(shoeBoxTop);
  addBoxCollider(furnitureColliders, halfW - 0.22, 5.12, 0.42, 0.56);

  // =========================================================
  // RUANG 2 — KAMAR UTAMA (z = -0.06 s/d 3.54)
  // =========================================================

  // 5. Laci plastik transparan 3 susun di depan sekat kayu (foto 12.49.12)
  const drawerX = -halfW + 0.32;
  const drawerZ = partition12.zNorth - 0.28;
  const drawerGroup = new THREE.Group();
  drawerGroup.position.set(drawerX, 0, drawerZ);
  const dFrameMat = new THREE.MeshStandardMaterial({ color: 0xedece6, roughness: 0.48 });
  const dClearMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.38), dFrameMat);
  dBody.position.y = 0.32;
  dBody.castShadow = true;
  dBody.receiveShadow = true;
  drawerGroup.add(dBody);
  for (let row = 0; row < 3; row++) {
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.025), dClearMat);
    face.position.set(0, 0.13 + row * 0.2, -0.185);
    drawerGroup.add(face);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.02), new THREE.MeshStandardMaterial({ color: 0xc2c6ca }));
    handle.position.set(0, 0.18 + row * 0.2, -0.2);
    drawerGroup.add(handle);
  }
  // Bingkai foto putih di atas laci
  const frameOuter = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.23, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 })
  );
  frameOuter.position.set(-0.08, 0.75, 0.04);
  frameOuter.rotation.set(-0.22, 0.35, 0);
  drawerGroup.add(frameOuter);
  const photoInner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x9ab0c4, roughness: 0.6 })
  );
  photoInner.position.set(0, 0, -0.011);
  photoInner.rotation.y = Math.PI;
  frameOuter.add(photoInner);
  furnitureGroup.add(drawerGroup);
  addBoxCollider(furnitureColliders, drawerX, drawerZ, 0.48, 0.4);

  // 6. Kasur lantai sprei hitam motif dinosaurus (foto 12.49.12)
  const mattressW = 0.94;
  const mattressD = 1.92;
  const mattressH = 0.11;
  const mattressX = -halfW + mattressW / 2 + 0.02;
  const mattressZ = 1.88;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(mattressW, mattressH, mattressD),
    new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.92 })
  );
  mattress.position.set(mattressX, mattressH / 2, mattressZ);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  furnitureGroup.add(mattress);

  const sheetTop = new THREE.Mesh(
    new THREE.PlaneGeometry(mattressW + 0.01, mattressD + 0.01),
    new THREE.MeshStandardMaterial({ map: createDinoSheetTexture(), roughness: 0.88 })
  );
  sheetTop.rotation.x = -Math.PI / 2;
  sheetTop.position.set(mattressX, mattressH + 0.002, mattressZ);
  sheetTop.receiveShadow = true;
  furnitureGroup.add(sheetTop);

  // Bantal tidur di ujung selatan kasur
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.12, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x3b2c2a, roughness: 0.9 })
  );
  pillow.position.set(mattressX - 0.04, mattressH + 0.055, mattressZ + 0.72);
  pillow.rotation.y = 0.08;
  pillow.castShadow = true;
  furnitureGroup.add(pillow);

  // 7. Meja belajar lipat putih + Laptop hitam menyala (foto 12.49.12)
  const deskX = -halfW + 0.44;
  const deskZ = 0.36;
  const deskGroup = new THREE.Group();
  deskGroup.position.set(deskX, 0, deskZ);
  const deskTopMat = new THREE.MeshStandardMaterial({ color: 0xefefe9, roughness: 0.42 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.024, 0.42), deskTopMat);
  deskTop.position.y = 0.29;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);
  // 4 kaki lipat logam putih
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd0d4d6, metalness: 0.5, roughness: 0.4 });
  [[-0.25, -0.16], [0.25, -0.16], [-0.25, 0.16], [0.25, 0.16]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.29, 8), legMat);
    leg.position.set(lx, 0.145, lz);
    leg.castShadow = true;
    deskGroup.add(leg);
  });
  // Laptop hitam menyala
  const laptop = new THREE.Group();
  laptop.position.set(-0.02, 0.304, 0);
  laptop.rotation.y = 0.42;
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.018, 0.24), blackPlasticMat);
  lapBase.position.y = 0.009;
  lapBase.castShadow = true;
  laptop.add(lapBase);
  const lapKeyboard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.31, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x262e3d, emissive: 0x163866, emissiveIntensity: 0.6 })
  );
  lapKeyboard.rotation.x = -Math.PI / 2;
  lapKeyboard.position.set(0, 0.019, -0.02);
  laptop.add(lapKeyboard);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.016, -0.118);
  lidPivot.rotation.x = -0.34;
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.23, 0.012), blackPlasticMat);
  lapLid.position.y = 0.115;
  lidPivot.add(lapLid);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.325, 0.205),
    new THREE.MeshStandardMaterial({
      map: createLaptopScreenTexture(),
      emissive: 0x1e40af,
      emissiveMap: createLaptopScreenTexture(),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  screenMesh.position.set(0, 0.115, 0.007);
  lidPivot.add(screenMesh);
  laptop.add(lidPivot);
  deskGroup.add(laptop);
  furnitureGroup.add(deskGroup);
  addBoxCollider(furnitureColliders, deskX, deskZ, 0.64, 0.44);

  // 8. Kipas angin berdiri hitam dengan tutup tengah merah (foto 12.49.10 & 12.49.12)
  const fanX = -halfW + 1.18;
  const fanZ = 0.34;
  const fanGroup = new THREE.Group();
  fanGroup.position.set(fanX, 0, fanZ);
  fanGroup.rotation.y = 0.35;
  // Kaki silang X
  const footA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.055), blackPlasticMat);
  footA.position.y = 0.016;
  footA.castShadow = true;
  fanGroup.add(footA);
  const footB = footA.clone();
  footB.rotation.y = Math.PI / 2;
  fanGroup.add(footB);
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.9, 12), darkMetalMat);
  fanPole.position.y = 0.46;
  fanPole.castShadow = true;
  fanGroup.add(fanPole);
  const fanSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.15, 0.07), blackPlasticMat);
  fanSwitch.position.set(0, 0.48, 0.02);
  fanGroup.add(fanSwitch);

  const fanHead = new THREE.Group();
  fanHead.position.y = 0.94;
  fanHead.rotation.x = -0.14;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.14, 14), blackPlasticMat);
  motor.rotation.x = Math.PI / 2;
  motor.position.z = -0.05;
  fanHead.add(motor);
  const guardOuter = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.01, 8, 28), darkMetalMat);
  guardOuter.position.z = 0.05;
  fanHead.add(guardOuter);
  const guardMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0x202428, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  guardMesh.position.z = 0.085;
  fanHead.add(guardMesh);
  const redCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.018, 16),
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.4 })
  );
  redCap.rotation.x = Math.PI / 2;
  redCap.position.z = 0.095;
  fanHead.add(redCap);

  // Baling-baling kipas yang akan berputar
  const fanBlades = new THREE.Group();
  fanBlades.position.z = 0.04;
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x28323c, roughness: 0.45, side: THREE.DoubleSide });
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), bladeMat);
    blade.scale.set(0.65, 1.35, 1);
    const holder = new THREE.Group();
    holder.rotation.z = (b / 3) * Math.PI * 2;
    blade.position.y = 0.1;
    blade.rotation.y = 0.3;
    holder.add(blade);
    fanBlades.add(holder);
  }
  fanHead.add(fanBlades);
  fanGroup.add(fanHead);
  furnitureGroup.add(fanGroup);
  addBoxCollider(furnitureColliders, fanX, fanZ, 0.42, 0.42);

  // 9. Lemari plastik rotan 3 susun krem-hitam berpintu cermin (foto 12.49.10 & 12.49.16)
  const cabX = halfW - 0.27;
  const cabZ = 2.08;
  const cabGroup = new THREE.Group();
  cabGroup.position.set(cabX, 0, cabZ);
  const rattanMat = new THREE.MeshStandardMaterial({ map: createRattanTexture(), roughness: 0.65 });
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.22, 0.78), blackPlasticMat);
  cabBody.position.y = 0.61;
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  cabGroup.add(cabBody);
  // Tutup atas hitam sedikit menonjol
  const cabTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.8), blackPlasticMat);
  cabTop.position.y = 1.23;
  cabGroup.add(cabTop);

  // 6 daun pintu (3 susun x 2 pintu) menghadap Barat (-X)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const doorY = 0.22 + r * 0.39;
      const doorZ = c === 0 ? -0.19 : 0.19; // c=0 sisi Utara (kiri jika dilihat dari depan lemari)
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.36, 0.36), rattanMat);
      doorPanel.position.set(-0.245, doorY, doorZ);
      cabGroup.add(doorPanel);

      // Pintu kiri atas dilengkapi cermin kecil!
      if (r === 2 && c === 0) {
        const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.26), dFrameMat);
        mFrame.position.set(-0.258, doorY, doorZ);
        cabGroup.add(mFrame);
        const mGlass = new THREE.Mesh(
          new THREE.PlaneGeometry(0.21, 0.23),
          new THREE.MeshStandardMaterial({ color: 0xeaf4fa, metalness: 0.9, roughness: 0.08 })
        );
        mGlass.rotation.y = -Math.PI / 2;
        mGlass.position.set(-0.27, doorY, doorZ);
        cabGroup.add(mGlass);
      }
    }
  }
  // Keranjang plastik putih berlubang di atas lemari
  const topBasket = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.12, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.6 })
  );
  topBasket.position.set(-0.02, 1.31, 0.14);
  cabGroup.add(topBasket);
  furnitureGroup.add(cabGroup);
  addBoxCollider(furnitureColliders, cabX, cabZ, 0.52, 0.8);

  // 10. Galon air biru transparan di utara lemari plastik (foto 12.49.16)
  const galonX = halfW - 0.24;
  const galonZ = 1.44;
  const galonGroup = new THREE.Group();
  galonGroup.position.set(galonX, 0, galonZ);
  const galonMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cc8ec,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
    metalness: 0.05,
  });
  const galonMesh = createHollowLathe(
    [[0, 0], [0.14, 0], [0.145, 0.32], [0.132, 0.37], [0.045, 0.44], [0.045, 0.49], [0.036, 0.49]],
    galonMat,
    20
  );
  galonGroup.add(galonMesh);
  const galonCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 })
  );
  galonCap.position.y = 0.495;
  galonGroup.add(galonCap);
  furnitureGroup.add(galonGroup);

  // 11. Kardus, koper hitam, & kardus hijau OCIRUS di sebelah selatan lemari (foto 12.49.16)
  const cBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.28), boxMatTan);
  cBox1.position.set(halfW - 0.24, 0.34, 2.66);
  cBox1.castShadow = true;
  cBox1.receiveShadow = true;
  furnitureGroup.add(cBox1);

  const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.32), blackPlasticMat);
  suitcase.position.set(halfW - 0.22, 0.26, 2.98);
  suitcase.castShadow = true;
  furnitureGroup.add(suitcase);

  const cBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.34), boxMatTan);
  cBox2.position.set(halfW - 0.22, 0.67, 2.98);
  cBox2.castShadow = true;
  furnitureGroup.add(cBox2);

  const greenBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.48), boxMatGreen);
  greenBox.position.set(halfW - 0.14, 0.94, 3.24);
  greenBox.rotation.z = -0.18;
  greenBox.castShadow = true;
  furnitureGroup.add(greenBox);
  addBoxCollider(furnitureColliders, halfW - 0.24, 2.92, 0.46, 0.8);

  // 12. Cermin panjang bingkai kayu cokelat bersandar miring di dinding Timur (foto 12.49.10 & 12.49.16)
  const mirrorPivot = new THREE.Group();
  mirrorPivot.position.set(halfW - 0.24, 0, 0.72);
  mirrorPivot.rotation.z = -0.15; // sandar miring ke Timur (+X)
  const mFrameTall = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.54, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x3a261c, roughness: 0.75 })
  );
  mFrameTall.position.y = 0.77;
  mFrameTall.castShadow = true;
  mirrorPivot.add(mFrameTall);
  const mGlassTall = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xd0d8de, metalness: 0.92, roughness: 0.08 })
  );
  mGlassTall.rotation.y = -Math.PI / 2;
  mGlassTall.position.set(-0.022, 0.77, 0);
  mirrorPivot.add(mGlassTall);
  // Stiker kecil di bagian tengah bingkai cermin
  const st1 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xe6e0d2 }));
  st1.rotation.y = -Math.PI / 2;
  st1.position.set(-0.023, 0.82, 0.06);
  mirrorPivot.add(st1);
  furnitureGroup.add(mirrorPivot);

  // =========================================================
  // RUANG 3 — DAPUR (x = 0.60 s/d 2.10, z = -2.32 s/d -0.22)
  // =========================================================

  // 13. Rak plastik biru 3 tingkat di dekat pintu belakang (foto 12.49.19)
  const rackX = 0.96;
  const rackZ = room3.zMin + 0.2;
  const rackGroup = new THREE.Group();
  rackGroup.position.set(rackX, 0, rackZ);
  const blueRackMat = new THREE.MeshStandardMaterial({ color: 0x265694, roughness: 0.55 });
  [0.14, 0.42, 0.7].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.032, 0.34), blueRackMat);
    shelf.position.y = sy;
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    rackGroup.add(shelf);
  });
  [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 8), blueRackMat);
    post.position.set(px, 0.36, pz);
    rackGroup.add(post);
  });
  furnitureGroup.add(rackGroup);
  addBoxCollider(furnitureColliders, rackX, rackZ, 0.54, 0.38);

  // 14. Tabung gas melon 3 kg di sudut Timur-Utara dapur (foto 12.49.19)
  const gasX = halfW - 0.24;
  const gasZ = room3.zMin + 0.26;
  const gasGroup = new THREE.Group();
  gasGroup.position.set(gasX, 0, gasZ);
  const gasMat = new THREE.MeshStandardMaterial({ color: 0x56694a, roughness: 0.65, metalness: 0.25 });
  const gasBody = createHollowLathe(
    [[0.09, 0], [0.09, 0.03], [0.135, 0.07], [0.14, 0.22], [0.095, 0.28], [0.035, 0.3], [0.035, 0.34]],
    gasMat,
    20
  );
  gasGroup.add(gasBody);
  const gasCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.075, 0.075, 16, 1, true),
    gasMat
  );
  gasCollar.position.y = 0.34;
  gasGroup.add(gasCollar);
  furnitureGroup.add(gasGroup);
  addBoxCollider(furnitureColliders, gasX, gasZ, 0.32, 0.32);

  // 15. Kardus penyangga + Kompor gas 1 tungku hitam + Panci aluminium (foto 12.49.19)
  const stoveX = halfW - 0.34;
  const stoveZ = -1.32;
  const stoveBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.44), boxMatTan);
  stoveBox.position.set(stoveX, 0.11, stoveZ);
  stoveBox.castShadow = true;
  stoveBox.receiveShadow = true;
  furnitureGroup.add(stoveBox);

  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(stoveX, 0.22, stoveZ);
  stoveGroup.rotation.y = -Math.PI / 2; // tombol menghadap ke Barat (-X)
  const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.3), blackPlasticMat);
  stoveBody.position.y = 0.055;
  stoveBody.castShadow = true;
  stoveGroup.add(stoveBody);
  const stoveFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.37, 0.105),
    new THREE.MeshStandardMaterial({ map: createStoveFrontTexture(), roughness: 0.45 })
  );
  stoveFront.position.set(0, 0.055, 0.151);
  stoveGroup.add(stoveFront);
  const grate = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 6, 18), darkMetalMat);
  grate.rotation.x = Math.PI / 2;
  grate.position.set(0, 0.125, -0.01);
  stoveGroup.add(grate);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 12), blackPlasticMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0, 0.048, 0.16);
  stoveGroup.add(knob);
  // Panci aluminium di atas kompor
  const potMesh = createHollowLathe(
    [[0, 0], [0.095, 0], [0.108, 0.095], [0.114, 0.1], [0.102, 0.095], [0.09, 0.008], [0, 0.008]],
    alumMat,
    22
  );
  potMesh.position.set(0, 0.126, -0.01);
  stoveGroup.add(potMesh);
  furnitureGroup.add(stoveGroup);
  addBoxCollider(furnitureColliders, stoveX, stoveZ, 0.4, 0.46);

  // Selang gas dari kompor ke tabung melon
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(stoveX + 0.12, 0.25, stoveZ - 0.18),
    new THREE.Vector3(halfW - 0.14, 0.14, -1.62),
    new THREE.Vector3(gasX, 0.12, -1.85),
    new THREE.Vector3(gasX, 0.34, gasZ),
  ]);
  const hose = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 18, 0.012, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.7 })
  );
  furnitureGroup.add(hose);

  // 16. Wajan hitam di lantai dapur (foto 12.49.19)
  const wokGroup = new THREE.Group();
  wokGroup.position.set(1.32, 0.004, -1.52);
  const wokMesh = createHollowLathe(
    [[0, 0], [0.08, 0.006], [0.155, 0.055], [0.175, 0.09], [0.168, 0.09], [0.148, 0.058], [0.075, 0.012], [0, 0.008]],
    darkMetalMat,
    22
  );
  wokGroup.add(wokMesh);
  const spatula = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.01, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x9c6d42, roughness: 0.8 })
  );
  spatula.position.set(0.04, 0.06, 0.02);
  spatula.rotation.set(0.32, 0.2, 0);
  wokGroup.add(spatula);
  furnitureGroup.add(wokGroup);

  // =========================================================
  // RUANG 4 — HALAMAN BELAKANG (yFloor = -0.06)
  // =========================================================
  const fy = room4.floorY;

  // 17. Baskom bulat besar abu-abu dekat dinding Utara (foto 12.51.14)
  const bigBasin = createHollowLathe(
    [[0, 0], [0.2, 0], [0.26, 0.24], [0.278, 0.25], [0.252, 0.235], [0.194, 0.012], [0, 0.012]],
    greyPlasticMat,
    24
  );
  bigBasin.position.set(-0.1, fy, room4.zMin + 0.34);
  furnitureGroup.add(bigBasin);
  addBoxCollider(furnitureColliders, -0.1, room4.zMin + 0.34, 0.52, 0.52);

  // 18. Dingklik / bangku jongkok plastik abu-abu (foto 12.51.14 & 12.51.24)
  const stool = new THREE.Group();
  stool.position.set(-0.62, fy, room4.zMin + 0.28);
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0x868c8a, roughness: 0.65 });
  const stoolTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), stoolMat);
  stoolTop.position.y = 0.165;
  stoolTop.castShadow = true;
  stool.add(stoolTop);
  [[-0.11, -0.08], [0.11, -0.08], [-0.11, 0.08], [0.11, 0.08]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.055), stoolMat);
    leg.position.set(sx, 0.08, sz);
    leg.castShadow = true;
    stool.add(leg);
  });
  furnitureGroup.add(stool);

  // 19. Tutup tong bulat abu-abu (foto 12.51.14 & 12.51.24)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(-1.18, fy + 0.02, room4.zMin + 0.34);
  const lidDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.035, 24), greyPlasticMat);
  lidDisk.receiveShadow = true;
  lidDisk.castShadow = true;
  lidGroup.add(lidDisk);
  const lidRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 20), darkMetalMat);
  lidRing.rotation.x = Math.PI / 2;
  lidRing.position.y = 0.02;
  lidGroup.add(lidRing);
  furnitureGroup.add(lidGroup);

  // 20. Ember besar abu-abu bertangkai (foto 12.51.24)
  const bucketGroup = new THREE.Group();
  bucketGroup.position.set(-1.02, fy, -3.38);
  const bucketMesh = createHollowLathe(
    [[0, 0], [0.15, 0], [0.195, 0.34], [0.21, 0.35], [0.188, 0.335], [0.144, 0.014], [0, 0.014]],
    greyPlasticMat,
    24
  );
  bucketGroup.add(bucketMesh);
  const handleArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.195, 0.007, 6, 20, Math.PI),
    darkMetalMat
  );
  handleArc.position.y = 0.32;
  handleArc.rotation.x = 0.45;
  bucketGroup.add(handleArc);
  furnitureGroup.add(bucketGroup);
  addBoxCollider(furnitureColliders, -1.02, -3.38, 0.42, 0.42);

  scene.add(furnitureGroup);

  function update(elapsedTime) {
    fanBlades.rotation.z = elapsedTime * 11.5;
  }

  return { furnitureGroup, furnitureColliders, update };
}