import * as THREE from 'three';

const ORIGIN = new THREE.Vector3(0, 0, 200);
const TOTAL_DURATION = 19.5; // detik

function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function createTextures() {
  const asphalt = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#474c50';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = 58 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    // Jejak roda samar & tambalan aspal
    ctx.fillStyle = 'rgba(30,32,35,0.22)';
    ctx.fillRect(0, 62, w, 26);
    ctx.fillRect(0, 168, w, 26);
    ctx.fillStyle = 'rgba(92,96,100,0.25)';
    ctx.fillRect(40, 110, 88, 36);
  }, 14, 1);

  const dirtYard = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#bfa989';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const shade = Math.random();
      ctx.fillStyle =
        shade < 0.35
          ? 'rgba(138,116,86,0.38)'
          : shade < 0.72
            ? 'rgba(210,192,162,0.32)'
            : 'rgba(94,104,68,0.25)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    // Bekas jejak ban di tanah
    ctx.strokeStyle = 'rgba(120,98,70,0.35)';
    ctx.lineWidth = 10;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(80 + i * 65, h);
      ctx.bezierCurveTo(100 + i * 52, h * 0.65, 160 + i * 35, h * 0.3, 190 + i * 30, 0);
      ctx.stroke();
    }
  }, 2, 2);

  const gravel = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8b887b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 100 + Math.floor(Math.random() * 80);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, 16, 1);

  const roofTileOrange = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#a84f32';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? 'rgba(60,18,10,0.22)' : 'rgba(240,145,95,0.14)';
      ctx.fillRect(0, y, w, 4);
      for (let x = 0; x < w; x += 20) {
        ctx.fillStyle = 'rgba(70,22,12,0.18)';
        ctx.fillRect(x, y, 2, 16);
      }
    }
  }, 3, 2);

  const roofRust = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#734433';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(40,20,12,0.32)' : 'rgba(190,145,120,0.18)';
      ctx.fillRect(x, 0, 3, h);
    }
  }, 5, 2);

  const terraceTile = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e7d5c9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d3b29f';
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
    ctx.strokeStyle = '#9a8072';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  }, 3, 14);

  const roster = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ddd3be';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2d2d2a';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const cx = 16 + c * 32;
        const cy = 16 + r * 32;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx + 10, cy);
        ctx.lineTo(cx, cy + 10);
        ctx.lineTo(cx - 10, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }, 1, 1);

  const windowGrid = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#232c33';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#eef2f5';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.lineWidth = 5;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });

  const roadLabel = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,24,28,0.82)';
    ctx.strokeText('Jl. Bukit Kaminting X', w / 2, h / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText('Jl. Bukit Kaminting X', w / 2, h / 2);
  });

  return {
    asphalt,
    dirtYard,
    gravel,
    roofTileOrange,
    roofRust,
    terraceTile,
    roster,
    windowGrid,
    roadLabel,
  };
}

function addTree(parent, x, z, scale = 1, leanX = 0, leanZ = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.95 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, 2.8 * scale, 7),
    trunkMat
  );
  trunk.position.set(leanX * 0.4, 1.35 * scale, leanZ * 0.4);
  trunk.rotation.z = -leanX * 0.14;
  trunk.rotation.x = leanZ * 0.14;
  g.add(trunk);

  const leafColors = [0x3d6629, 0x4b7831, 0x2f5421, 0x5b8a39];
  const crownOffsets = [
    [0, 3.1, 0, 1.45],
    [0.85, 2.7, 0.4, 1.1],
    [-0.8, 2.85, -0.35, 1.15],
    [0.25, 3.45, -0.7, 1.05],
    [-0.35, 2.55, 0.75, 0.95],
  ];
  crownOffsets.forEach(([ox, oy, oz, rad], idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: leafColors[idx % leafColors.length],
      roughness: 0.92,
    });
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * scale, 1), mat);
    m.position.set(ox * scale + leanX * 0.9, oy * scale, oz * scale + leanZ * 0.9);
    g.add(m);
  });
  parent.add(g);
}

function createScooterMesh(bodyColor = 0x2563eb) {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.5, roughness: 0.4 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.75 });

  // Roda depan & belakang (poros X, motor menghadap +Z)
  [-0.52, 0.52].forEach((zOff) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(0, 0.24, zOff);
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(0, 0.24, zOff);
    g.add(rim);
  });

  // Dek & bodi utama
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.95), darkMat);
  deck.position.set(0, 0.34, -0.02);
  g.add(deck);

  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.72), bodyMat);
  rearBody.position.set(0, 0.58, -0.34);
  g.add(rearBody);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.68), darkMat);
  seat.position.set(0, 0.78, -0.32);
  g.add(seat);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.22), bodyMat);
  frontShield.position.set(0, 0.66, 0.42);
  frontShield.rotation.x = -0.22;
  g.add(frontShield);

  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), darkMat);
  stem.position.set(0, 1.0, 0.34);
  g.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.12, 0.32);
  g.add(bar);

  // Spion
  [-0.29, 0.29].forEach((sx) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), rimMat);
    stalk.position.set(sx, 1.22, 0.32);
    g.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.02), rimMat);
    mirror.position.set(sx, 1.33, 0.32);
    g.add(mirror);
  });

  // Bayangan kontak halus di bawah motor
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 1.55),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  g.add(shadow);

  return g;
}

function createCarMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.45, roughness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6, roughness: 0.15 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x3b0707 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.62, 3.6), bodyMat);
  lower.position.y = 0.56;
  g.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.66, 2.15), bodyMat);
  cabin.position.set(0, 1.18, -0.2);
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 2.2), glassMat);
  windshield.position.set(0, 1.15, -0.2);
  g.add(windshield);

  [
    [-0.82, 1.18],
    [0.82, 1.18],
    [-0.82, -1.18],
    [0.82, -1.18],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    g.add(w);
  });

  [-0.58, 0.58].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.05), tailMat);
    tl.position.set(tx, 0.72, 1.81);
    g.add(tl);
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 4.15),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  return g;
}

function createFirstPersonHandlebar() {
  const g = new THREE.Group();
  const cowlMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.55 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.65, roughness: 0.3 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.7 });

  const center = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.12), cowlMat);
  g.add(center);

  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.065), screenMat);
  dash.position.set(0, 0.025, 0.062);
  g.add(dash);

  [-1, 1].forEach((dir) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.065), cowlMat);
    arm.position.set(dir * 0.25, -0.01, -0.01);
    arm.rotation.z = dir * -0.14;
    g.add(arm);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.19, 10), gripMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(dir * 0.42, -0.035, 0.0);
    g.add(grip);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.018), metalMat);
    brake.position.set(dir * 0.36, -0.035, -0.065);
    g.add(brake);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), metalMat);
    stalk.position.set(dir * 0.28, 0.13, -0.01);
    stalk.rotation.z = dir * -0.25;
    g.add(stalk);

    const mirrorRim = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.018, 16), cowlMat);
    mirrorRim.rotation.x = Math.PI / 2;
    mirrorRim.position.set(dir * 0.33, 0.23, -0.01);
    g.add(mirrorRim);

    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.056, 16),
      new THREE.MeshStandardMaterial({ color: 0xb0c4d0, metalness: 0.75, roughness: 0.18 })
    );
    glass.position.set(dir * 0.33, 0.23, 0.002);
    g.add(glass);
  });

  // Posisi di bagian bawah viewport kamera (-Z adalah depan)
  const pivot = new THREE.Group();
  g.position.set(0, -0.34, -0.58);
  g.rotation.x = -0.32;
  pivot.add(g);
  return { root: pivot, inner: g };
}

function createZigzagFence(length, baseHeight, peakHeight, x, z, rotY = 0) {
  const segs = Math.max(1, Math.round(length / 2.2));
  const segLen = length / segs;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  for (let i = 0; i < segs; i++) {
    shape.lineTo(i * segLen, baseHeight);
    shape.lineTo((i + 0.5) * segLen, peakHeight);
    shape.lineTo((i + 1) * segLen, baseHeight);
  }
  shape.lineTo(length, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
  const mat = new THREE.MeshStandardMaterial({ color: 0xcdc7b7, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = rotY;
  return mesh;
}

function buildExteriorWorld(tex) {
  const world = new THREE.Group();

  // Tanah dasar luas
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 90),
    new THREE.MeshStandardMaterial({ color: 0x5c7244, roughness: 1.0 })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.set(12, -0.04, -6);
  world.add(baseGround);

  // --- SEGMEN 1: JALAN JL. BUKIT KAMINTING X ---
  const roadMat = new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.9 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(66, 3.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(16, 0.0, 4.0);
  world.add(road);

  const gravelMat = new THREE.MeshStandardMaterial({ map: tex.gravel, roughness: 0.96 });
  [2.05, 5.95].forEach((gz) => {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(66, 0.8), gravelMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(16, -0.005, gz);
    world.add(sh);
  });

  // Penanda nama jalan di permukaan aspal (nuansa Street View)
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.8),
    new THREE.MeshBasicMaterial({ map: tex.roadLabel, transparent: true, depthWrite: false })
  );
  label.rotation.x = -Math.PI / 2;
  label.rotation.z = Math.PI / 2;
  label.position.set(27.5, 0.015, 4.0);
  world.add(label);

  // Deretan rumah kiri jalan (+Z) — mengacu gambar 1 & 4
  const houseWallMat = new THREE.MeshStandardMaterial({ color: 0xe3dfd5, roughness: 0.92 });
  const rustRoofMat = new THREE.MeshStandardMaterial({ map: tex.roofRust, roughness: 0.85 });
  const blueRoofMat = new THREE.MeshStandardMaterial({ color: 0x628094, roughness: 0.85 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a28, roughness: 0.8 });
  const winMat = new THREE.MeshStandardMaterial({ map: tex.windowGrid, roughness: 0.6 });

  const rowHouseA = new THREE.Mesh(new THREE.BoxGeometry(16, 3.1, 4.2), houseWallMat);
  rowHouseA.position.set(25, 1.55, 9.2);
  world.add(rowHouseA);
  const rowRoofA = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.14, 5.4), rustRoofMat);
  rowRoofA.position.set(25, 3.45, 8.85);
  rowRoofA.rotation.x = 0.24;
  world.add(rowRoofA);

  // Pintu, jendela & motor terparkir di depan rumah kiri (gambar 1)
  for (let i = 0; i < 4; i++) {
    const hx = 19.5 + i * 3.8;
    const dr = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.0, 0.08), doorWoodMat);
    dr.position.set(hx, 1.0, 7.08);
    world.add(dr);
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), winMat);
    wn.position.set(hx + 1.35, 1.35, 7.07);
    wn.rotation.y = Math.PI;
    world.add(wn);
  }
  const roadRedScooter = createScooterMesh(0xbc2d2d);
  roadRedScooter.position.set(28.5, 0, 6.55);
  roadRedScooter.rotation.y = Math.PI / 2 - 0.15;
  world.add(roadRedScooter);

  // Rumah putih atap biru-seng (gambar 4)
  const smallHouse = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.9, 4.2), houseWallMat);
  smallHouse.position.set(11.0, 1.45, 9.2);
  world.add(smallHouse);
  const smallRoof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 5.1), blueRoofMat);
  smallRoof.position.set(11.0, 3.25, 8.9);
  smallRoof.rotation.x = 0.24;
  world.add(smallRoof);
  const smDoor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.08), doorWoodMat);
  smDoor.position.set(9.4, 1.0, 7.08);
  world.add(smDoor);

  // Pagar & rumah ujung seberang jalan
  for (let i = 0; i < 4; i++) {
    addTree(world, -4 - i * 4, 8.4, 0.95, 0, -0.4);
  }
  const oppHouse = new THREE.Mesh(
    new THREE.BoxGeometry(8, 3.0, 4.5),
    new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.9 })
  );
  oppHouse.position.set(1.5, 1.5, 9.8);
  world.add(oppHouse);
  const oppRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.15, 5.4),
    new THREE.MeshStandardMaterial({ map: tex.roofTileOrange, roughness: 0.85 })
  );
  oppRoof.position.set(1.5, 3.4, 9.5);
  oppRoof.rotation.x = 0.24;
  world.add(oppRoof);

  // Kanopi pepohonan rindang di kanan jalan (-Z, x = 13..37) — gambar 1 & 4
  for (let x = 13.5; x <= 37; x += 3.6) {
    addTree(world, x, 0.95 + (x % 2) * 0.4, 1.05 + (x % 3) * 0.15, 0, 1.15);
  }
  // Pohon dekat sudut rumah ujung (gambar 3)
  addTree(world, -6.5, 0.6, 1.15, 0.5, 0.9);
  addTree(world, -11.5, 1.2, 1.05, 0, 0.7);

  // Tiang listrik & kabel melintang di atas jalan
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.95 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e2022 });
  [2.9, 18.0, 32.0].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.6, 8), poleMat);
    pole.position.set(px, 3.8, 1.55);
    world.add(pole);
  });
  [0.0, 0.35, 0.7].forEach((yOff) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-8, 6.2 + yOff, 1.55),
      new THREE.Vector3(14, 5.45 + yOff, 2.2),
      new THREE.Vector3(38, 6.25 + yOff, 1.55)
    );
    world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 4, false), wireMat));
  });

  // Pagar beton zigzag di samping kanan gerbang (gambar 3 & 8)
  world.add(createZigzagFence(7.2, 0.65, 1.38, 2.65, 1.35, 0));
  world.add(createZigzagFence(7.5, 0.65, 1.38, -10.3, 0.85, 0));

  // Tiang gerbang & daun gerbang besi hitam lengkung (terbuka) — gambar 6 & 8
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x9b978d, roughness: 0.95 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, metalness: 0.45, roughness: 0.55 });
  [-2.8, 2.55].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.75, 0.36), pillarMat);
    pil.position.set(px, 0.875, 0.85);
    world.add(pil);
  });
  // Daun gerbang terbuka di kedua sisi agar tidak menghalangi motor masuk
  [-2.62, 2.38].forEach((gx, idx) => {
    const gateLeaf = new THREE.Group();
    gateLeaf.position.set(gx, 0, 0.85);
    const frameW = 2.05;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.05, 0.04), ironMat);
    topBar.position.set(idx === 0 ? -frameW / 2 : frameW / 2, 1.48, 0);
    gateLeaf.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.05, 0.04), ironMat);
    botBar.position.set(idx === 0 ? -frameW / 2 : frameW / 2, 0.25, 0);
    gateLeaf.add(botBar);
    for (let i = 0; i <= 10; i++) {
      const bx = (idx === 0 ? -1 : 1) * (i * (frameW / 10));
      const archH = 1.48 + Math.sin((i / 10) * Math.PI) * 0.24;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, archH - 0.1, 6), ironMat);
      bar.position.set(bx, (archH + 0.1) / 2, 0);
      gateLeaf.add(bar);
    }
    gateLeaf.rotation.y = idx === 0 ? 1.25 : -1.25;
    world.add(gateLeaf);
  });

  // --- SEGMEN 2: PARKIRAN TANAH (GAMBAR 5 & 7) ---
  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(18.5, 25.5),
    new THREE.MeshStandardMaterial({ map: tex.dirtYard, roughness: 0.96 })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(-2.5, 0.004, -12.0);
  world.add(yard);

  // Genangan air mengilap di parkiran tanah (gambar 5 & 6)
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x76858f,
    roughness: 0.09,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  [
    [-0.9, -4.4, 2.2, 1.4],
    [1.8, -6.8, 1.9, 1.15],
    [0.2, -10.8, 1.6, 1.0],
    [2.2, -13.5, 1.35, 0.9],
  ].forEach(([px, pz, sx, sz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(sx, sz, 1);
    p.position.set(px, 0.01, pz);
    world.add(p);
  });

  // Bangunan satu lantai sisi kiri parkiran + kanopi teras (gambar 7)
  const leftKos = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 3.0, 21.0),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.92 })
  );
  leftKos.position.set(-10.5, 1.5, -11.5);
  world.add(leftKos);
  const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 22.0), rustRoofMat);
  leftRoof.position.set(-9.7, 3.45, -11.5);
  leftRoof.rotation.z = -0.22;
  world.add(leftRoof);

  // Kanopi tipis menjorok di depan rumah kiri (gambar 7)
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.08, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xbcb3a2, roughness: 0.78 })
  );
  canopy.position.set(-7.6, 2.35, -7.8);
  canopy.rotation.z = -0.14;
  world.add(canopy);
  for (let i = 0; i < 4; i++) {
    const zUnit = -4.2 - i * 4.4;
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.2), winMat);
    wn.position.set(-8.58, 1.35, zUnit);
    wn.rotation.y = Math.PI / 2;
    world.add(wn);
  }
  const leftScooter = createScooterMesh(0xdcdde1);
  leftScooter.position.set(-7.3, 0, -7.0);
  leftScooter.rotation.y = Math.PI / 2 + 0.18;
  world.add(leftScooter);

  // Parkiran motor kayu (carport) di tengah-kiri parkiran (gambar 5)
  const shed = new THREE.Group();
  shed.position.set(-4.6, 0, -14.2);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b5642, roughness: 0.92 });
  [
    [-1.4, -2.0],
    [1.4, -2.0],
    [-1.4, 2.0],
    [1.4, 2.0],
  ].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), woodMat);
    post.position.set(sx, 1.225, sz);
    shed.add(post);
  });
  [-0.95, 0.95].forEach((rx) => {
    const rf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 4.9), rustRoofMat);
    rf.position.set(rx, 2.75, 0);
    rf.rotation.z = rx < 0 ? 0.34 : -0.34;
    shed.add(rf);
  });
  [
    [-0.55, -0.7, 0x1d4ed8],
    [0.55, -0.9, 0x111827],
    [0.1, 0.95, 0x475569],
  ].forEach(([mx, mz, col]) => {
    const sc = createScooterMesh(col);
    sc.position.set(mx, 0, mz);
    sc.rotation.y = Math.PI / 2 + (Math.random() - 0.5) * 0.25;
    shed.add(sc);
  });
  world.add(shed);

  // Menara tandon air biru + tandon putih di belakang parkiran motor (gambar 5 & 7)
  const towerFrame = new THREE.Group();
  towerFrame.position.set(-6.9, 0, -21.2);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.7 });
  [
    [-0.55, -0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [0.55, 0.55],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.4, 0.12), steelMat);
    leg.position.set(lx, 2.2, lz);
    towerFrame.add(leg);
  });
  const blueTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.74, 1.45, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45 })
  );
  blueTank.position.set(0, 5.1, 0);
  towerFrame.add(blueTank);
  const whiteTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.68, 1.35, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  whiteTank.position.set(-1.9, 3.8, -0.3);
  towerFrame.add(whiteTank);
  world.add(towerFrame);

  // Bangunan kecil cream beratap limasan di ujung lurus parkiran (gambar 5)
  const backHouse = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.3, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xebe4cf, roughness: 0.9 })
  );
  backHouse.position.set(-1.2, 1.65, -24.2);
  world.add(backHouse);
  const backRoof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.15, 4), rustRoofMat);
  backRoof.rotation.y = Math.PI / 4;
  backRoof.position.set(-1.2, 4.35, -24.2);
  world.add(backRoof);

  // --- SEGMEN 3: BANGUNAN KOS 2 LANTAI (GAMBAR 5, 6, 8) ---
  const kosCreamMat = new THREE.MeshStandardMaterial({ color: 0xe9e0c6, roughness: 0.92 });
  const kosTrimPink = new THREE.MeshStandardMaterial({ color: 0xe2c8ba, roughness: 0.85 });
  const kosLimeMat = new THREE.MeshStandardMaterial({ color: 0x99cb24, roughness: 0.86 });
  const doorBlueTrimMat = new THREE.MeshStandardMaterial({ color: 0x7a90bf, roughness: 0.72 });
  const darkGreenGableMat = new THREE.MeshStandardMaterial({ color: 0x164a2c, roughness: 0.85 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ map: tex.roofTileOrange, roughness: 0.8 });
  const rosterMat = new THREE.MeshStandardMaterial({ map: tex.roster, roughness: 0.9 });
  const soffitBlueMat = new THREE.MeshStandardMaterial({ color: 0x8fb0b2, roughness: 0.85 });

  // Teras keramik kotak merah-muda/krem (x = 3.6..5.65, z = -2.4..-20.8)
  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.14, 18.8),
    new THREE.MeshStandardMaterial({ map: tex.terraceTile, roughness: 0.75 })
  );
  terrace.position.set(4.65, 0.07, -11.8);
  world.add(terrace);

  // Dinding depan lantai 1 bagian krem (unit dekat gerbang: z = -2.4..-12.3)
  const gfCreamFront = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 9.9), kosCreamMat);
  gfCreamFront.position.set(7.8, 1.6, -7.35);
  world.add(gfCreamFront);

  // Dinding belakang setelah tangga (z = -16.1..-21.0)
  const gfCreamBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 4.9), kosCreamMat);
  gfCreamBack.position.set(7.8, 1.6, -18.55);
  world.add(gfCreamBack);

  // Dinding samping luar kanan menghadap jalan (z = -2.4) dengan tritisan biru kehijauan (gambar 8)
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 1.4), soffitBlueMat);
  soffit.position.set(6.7, 6.22, -1.8);
  world.add(soffit);

  // === UNIT DINDING HIJAU LIMAU DI SEBELAH TANGGA & KANAN MOBIL (z = -12.3..-16.1) ===
  const limeRoomBack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 3.8), kosLimeMat);
  limeRoomBack.position.set(7.9, 1.6, -14.2);
  world.add(limeRoomBack);
  // Partisi samping kiri/kanan relung hijau limau
  const limeSideFront = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.22), kosLimeMat);
  limeSideFront.position.set(6.7, 1.6, -12.32);
  world.add(limeSideFront);
  const limeSideBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.22), kosLimeMat);
  limeSideBack.position.set(6.7, 1.6, -16.05);
  world.add(limeSideBack);
  // Dinding depan relung hijau limau dengan bukaan pintu (z = -13.49..-14.41)
  const limeFaceTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.12, 3.8), kosLimeMat);
  limeFaceTop.position.set(5.6, 2.64, -14.2);
  world.add(limeFaceTop);
  const limeFaceRight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.08, 1.16), kosLimeMat);
  limeFaceRight.position.set(5.6, 1.04, -12.91);
  world.add(limeFaceRight);
  const limeFaceLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.08, 1.68), kosLimeMat);
  limeFaceLeft.position.set(5.6, 1.04, -15.25);
  world.add(limeFaceLeft);

  // Interior gelap hangat di balik pintu agar terasa ada ruangan dalam
  const innerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.6),
    new THREE.MeshBasicMaterial({ color: 0x3b4e1e })
  );
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.set(6.7, 0.16, -14.2);
  world.add(innerFloor);
  const innerBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.8),
    new THREE.MeshBasicMaterial({ color: 0x4b751d })
  );
  innerBackGlow.position.set(7.72, 1.5, -14.2);
  innerBackGlow.rotation.y = -Math.PI / 2;
  world.add(innerBackGlow);

  // Pintu kayu unit hijau limau dengan engsel animasi
  const doorPivot = new THREE.Group();
  doorPivot.position.set(5.58, 0.14, -13.49);
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.06, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x6b4228, roughness: 0.72 })
  );
  doorPanel.position.set(0, 1.03, -0.46);
  doorPivot.add(doorPanel);
  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.7 })
  );
  doorKnob.position.set(-0.045, 0.96, -0.78);
  doorPivot.add(doorKnob);
  world.add(doorPivot);

  // Pintu unit biru & jendela + roster ventilasi pada unit-unit krem (gambar 6)
  [-4.4, -7.8, -10.8, -18.4].forEach((uz) => {
    const dr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 0.88), doorBlueTrimMat);
    dr.position.set(5.58, 1.15, uz);
    world.add(dr);
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), winMat);
    wn.position.set(5.57, 1.48, uz - 1.25);
    wn.rotation.y = -Math.PI / 2;
    world.add(wn);
    const rs = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), rosterMat);
    rs.position.set(5.57, 2.55, uz - 0.5);
    rs.rotation.y = -Math.PI / 2;
    world.add(rs);
  });

  // Jendela tambahan di sisi unit hijau limau
  const limeWin = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.1), winMat);
  limeWin.position.set(5.48, 1.45, -15.1);
  limeWin.rotation.y = -Math.PI / 2;
  world.add(limeWin);

  // Pilar beton sepanjang teras lantai 1 & 2
  [-2.6, -6.2, -9.8, -12.3, -16.1, -20.6].forEach((pz) => {
    const col1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 0.26), kosCreamMat);
    col1.position.set(3.72, 1.6, pz);
    world.add(col1);
    const col2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.95, 0.24), kosCreamMat);
    col2.position.set(3.72, 4.72, pz);
    world.add(col2);
  });

  // Plat lantai 2 & dinding lantai 2
  const floor2Slab = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.24, 18.8), kosTrimPink);
  floor2Slab.position.set(6.8, 3.22, -11.8);
  world.add(floor2Slab);
  const f2Wall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.95, 18.6), kosCreamMat);
  f2Wall.position.set(7.8, 4.82, -11.8);
  world.add(f2Wall);

  // Unit pintu & roster lantai 2
  [-4.4, -8.2, -11.8, -15.4, -18.8].forEach((uz) => {
    const dr2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.86), doorBlueTrimMat);
    dr2.position.set(5.58, 4.35, uz);
    world.add(dr2);
    const rs2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), rosterMat);
    rs2.position.set(5.57, 5.75, uz);
    rs2.rotation.y = -Math.PI / 2;
    world.add(rs2);
  });

  // Pagar balkon segitiga/zigzag beton lantai 2 (ciri khas gambar 5 & 6)
  const balShape = new THREE.Shape();
  const balLen = 18.6;
  const balPeaks = 10;
  const pStep = balLen / balPeaks;
  balShape.moveTo(0, 0);
  balShape.lineTo(balLen, 0);
  balShape.lineTo(balLen, 0.42);
  for (let i = balPeaks - 1; i >= 0; i--) {
    balShape.lineTo((i + 0.5) * pStep, 1.15);
    balShape.lineTo(i * pStep, 0.42);
  }
  balShape.closePath();
  const balGeo = new THREE.ExtrudeGeometry(balShape, { depth: 0.14, bevelEnabled: false });
  const balMesh = new THREE.Mesh(balGeo, kosCreamMat);
  balMesh.rotation.y = Math.PI / 2;
  balMesh.position.set(3.62, 3.34, -2.5);
  world.add(balMesh);

  // Rel besi horizontal atas balkon
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 18.6), ironMat);
  topRail.position.set(3.68, 4.48, -11.8);
  world.add(topRail);

  // Atap utama & 5 dormer pelana segitiga oranye-hijau tua (ikonik gambar 5 & 6)
  const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.16, 19.6), tileRoofMat);
  mainRoof.position.set(6.8, 6.95, -11.8);
  mainRoof.rotation.z = 0.25;
  world.add(mainRoof);

  for (let i = 0; i < 5; i++) {
    const gz = -4.2 - i * 3.7;
    const gable = new THREE.Group();
    gable.position.set(3.45, 6.18, gz);

    const triShape = new THREE.Shape();
    triShape.moveTo(-1.45, 0);
    triShape.lineTo(1.45, 0);
    triShape.lineTo(0, 1.68);
    triShape.closePath();
    const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 2.2, bevelEnabled: false });
    const triMesh = new THREE.Mesh(triGeo, darkGreenGableMat);
    triMesh.rotation.y = -Math.PI / 2;
    triMesh.position.set(2.2, 0, 0);
    gable.add(triMesh);

    [-1, 1].forEach((side) => {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 2.28), tileRoofMat);
      slope.position.set(1.05, 0.86, side * 0.72);
      slope.rotation.x = side * 0.84;
      gable.add(slope);
    });

    const fasciaL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.22), kosCreamMat);
    fasciaL.position.set(0.0, 0.84, -0.72);
    fasciaL.rotation.x = -0.84;
    const fasciaR = fasciaL.clone();
    fasciaR.position.z = 0.72;
    fasciaR.rotation.x = 0.84;
    gable.add(fasciaL, fasciaR);

    world.add(gable);
  }

  // Tangga luar menuju lantai 2 tepat di sebelah unit hijau limau & kanan mobil (gambar 5)
  const stairGroup = new THREE.Group();
  const stairRailMat = new THREE.MeshStandardMaterial({ color: 0xc26d45, roughness: 0.7 });
  const steps = 11;
  for (let i = 0; i < steps; i++) {
    const sy = 0.14 + (i + 1) * (3.08 / steps);
    const sz = -18.5 + i * 0.27;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.28), kosCreamMat);
    st.position.set(4.15, sy - 0.12, sz);
    stairGroup.add(st);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.78, 0.045), stairRailMat);
    post.position.set(3.7, sy + 0.36, sz);
    stairGroup.add(post);
  }
  const railCurve = new THREE.LineCurve3(
    new THREE.Vector3(3.7, 1.05, -18.5),
    new THREE.Vector3(3.7, 3.92, -15.65)
  );
  stairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 2, 0.04, 6, false), stairRailMat));
  world.add(stairGroup);

  // Mobil gelap parkir di ujung kos, tepat di kiri tangga/unit hijau limau (gambar 5)
  const car = createCarMesh();
  car.position.set(1.95, 0, -19.2);
  world.add(car);

  // Motor-motor terparkir di teras depan unit krem (gambar 6)
  [
    [4.65, -4.4, 0x111827],
    [4.65, -6.2, 0xb91c1c],
    [4.65, -8.3, 0x334155],
    [4.65, -10.2, 0x1e293b],
  ].forEach(([mx, mz, col]) => {
    const sc = createScooterMesh(col);
    sc.position.set(mx, 0.14, mz);
    sc.rotation.y = -Math.PI / 2 + (Math.random() - 0.5) * 0.14;
    world.add(sc);
  });

  // 2 motor trail/bebek di dekat gerbang depan kanan (gambar 6)
  const frontBike1 = createScooterMesh(0x1f2937);
  frontBike1.position.set(2.55, 0, -3.5);
  frontBike1.rotation.y = 0.25;
  world.add(frontBike1);
  const frontBike2 = createScooterMesh(0xdc2626);
  frontBike2.position.set(3.1, 0, -5.0);
  frontBike2.rotation.y = -0.18;
  world.add(frontBike2);

  // Pencahayaan langit mendung cerah lokal (otomatis ikut hilang setelah dispose)
  const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x8b7e66, 1.35);
  const sun = new THREE.DirectionalLight(0xfffaf0, 0.95);
  sun.position.set(-14, 24, 16);
  world.add(hemi, sun);

  return { group: world, doorPivot };
}

function disposeObjectTree(root) {
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geos.add(obj.geometry);
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      list.forEach((m) => {
        mats.add(m);
        if (m.map) texs.add(m.map);
      });
    }
  });
  geos.forEach((g) => g.dispose());
  texs.forEach((t) => t.dispose());
  mats.forEach((m) => m.dispose());
}

function injectCutsceneStyles() {
  if (document.getElementById('kos-cutscene-style')) return;
  const style = document.createElement('style');
  style.id = 'kos-cutscene-style';
  style.textContent = `
    #kos-cutscene-ui {
      position: fixed;
      inset: 0;
      z-index: 60;
      pointer-events: none;
      display: none;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .cs-bar {
      position: absolute;
      left: 0;
      right: 0;
      height: 7vh;
      max-height: 54px;
      background: #070908;
      transition: transform 0.35s ease;
    }
    .cs-bar.top { top: 0; }
    .cs-bar.bot { bottom: 0; }
    .cs-fade {
      position: absolute;
      inset: 0;
      background: #070908;
      opacity: 0;
      pointer-events: none;
    }
    .cs-caption {
      position: absolute;
      left: 20px;
      bottom: calc(7vh + 16px);
      padding: 8px 14px;
      border-radius: 10px;
      background: rgba(10, 14, 12, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #f8fafc;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.02em;
      backdrop-filter: blur(4px);
    }
    .cs-skip {
      position: absolute;
      right: 18px;
      top: calc(7vh + 14px);
      pointer-events: auto;
      border: 1px solid rgba(255, 255, 255, 0.36);
      background: rgba(12, 16, 14, 0.76);
      color: #f8fafc;
      border-radius: 999px;
      padding: 8px 16px;
      font: 700 12px/1 system-ui, sans-serif;
      cursor: pointer;
      touch-action: manipulation;
    }
    .cs-skip:hover { background: rgba(250, 204, 21, 0.9); color: #0f172a; }
    @media (max-width: 640px) {
      .cs-caption { left: 12px; font-size: 11.5px; padding: 6px 11px; }
      .cs-skip { right: 12px; padding: 7px 13px; font-size: 11.5px; }
    }
  `;
  document.head.appendChild(style);
}

function createCutsceneAudio() {
  let ctx = null;
  let engOsc = null;
  let engGain = null;
  let engFilter = null;
  let noiseBuf = null;
  let stepPlayedIdx = -1;
  let doorPlayed = false;

  function start() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      engOsc = ctx.createOscillator();
      engOsc.type = 'sawtooth';
      engOsc.frequency.value = 58;

      engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 210;

      engGain = ctx.createGain();
      engGain.gain.value = 0.001;

      engOsc.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(ctx.destination);
      engOsc.start();

      // Buffer noise ringan untuk langkah kaki & pintu
      const len = ctx.sampleRate * 0.25;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
  }

  function playNoiseTap(freq, dur, vol) {
    if (!ctx || !noiseBuf || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, now);
    bp.Q.setValueAtTime(1.4, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function update(t) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Mesin motor aktif dari t = 0..0.66
    if (engOsc && engGain && engFilter) {
      if (t < 0.66) {
        let freq = 66;
        let vol = 0.07;
        if (t < 0.34) {
          freq = 78 + Math.sin(t * 28) * 3;
          vol = 0.085;
        } else if (t < 0.49) {
          const p = (t - 0.34) / 0.15;
          freq = THREE.MathUtils.lerp(78, 56, p);
          vol = 0.075;
        } else if (t < 0.62) {
          freq = 58 + Math.sin(t * 24) * 2;
          vol = 0.065;
        } else {
          const p = (t - 0.62) / 0.04;
          freq = THREE.MathUtils.lerp(56, 38, p);
          vol = THREE.MathUtils.lerp(0.06, 0.0005, p);
        }
        engOsc.frequency.setTargetAtTime(freq, now, 0.08);
        engFilter.frequency.setTargetAtTime(freq * 3.1, now, 0.08);
        engGain.gain.setTargetAtTime(vol, now, 0.06);
      } else {
        engGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
    }

    // Langkah kaki dari parkiran menuju pintu unit hijau limau (t = 0.68..0.89)
    if (t >= 0.68 && t < 0.89) {
      const idx = Math.floor((t - 0.68) / 0.026);
      if (idx !== stepPlayedIdx) {
        stepPlayedIdx = idx;
        const onTile = t > 0.78;
        playNoiseTap(onTile ? 1150 : 520, onTile ? 0.075 : 0.1, 0.09);
      }
    }

    // Suara pintu terbuka di t = 0.89
    if (t >= 0.89 && !doorPlayed) {
      doorPlayed = true;
      playNoiseTap(380, 0.22, 0.11);
    }
  }

  function stop() {
    if (!ctx) return;
    try {
      if (engOsc) engOsc.stop();
      ctx.close();
    } catch {
      // Abaikan jika context sudah tertutup
    }
    ctx = null;
    engOsc = null;
    engGain = null;
    engFilter = null;
  }

  return { start, update, stop };
}

export function createIntroCutscene(scene, camera, { onComplete } = {}) {
  injectCutsceneStyles();

  const overlay = document.createElement('div');
  overlay.id = 'kos-cutscene-ui';
  const topBar = document.createElement('div');
  topBar.className = 'cs-bar top';
  const botBar = document.createElement('div');
  botBar.className = 'cs-bar bot';
  const caption = document.createElement('div');
  caption.className = 'cs-caption';
  const skipBtn = document.createElement('button');
  skipBtn.className = 'cs-skip';
  skipBtn.type = 'button';
  skipBtn.textContent = 'Lewati';
  const fade = document.createElement('div');
  fade.className = 'cs-fade';
  overlay.append(topBar, botBar, caption, skipBtn, fade);
  document.body.appendChild(overlay);

  const posCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(34.0, 1.38, 4.15),   // Jalan gambar 1
      new THREE.Vector3(23.5, 1.38, 3.85),   // Melaju melewati deretan rumah & kanopi pohon
      new THREE.Vector3(13.0, 1.38, 3.92),   // Mendekati sudut pagar zigzag (gambar 3/4)
      new THREE.Vector3(4.2, 1.38, 3.78),    // Bersiap belok kanan masuk gerbang
      new THREE.Vector3(0.75, 1.36, 2.55),   // Menikung ke gerbang besi hitam
      new THREE.Vector3(-0.25, 1.34, 0.15),  // Melintasi gerbang terbuka
      new THREE.Vector3(-0.35, 1.34, -3.5),  // Halaman tanah terbuka (frame gambar 5)
      new THREE.Vector3(0.25, 1.32, -8.2),   // Menuju tengah parkiran
      new THREE.Vector3(1.15, 1.30, -11.4),  // Berhenti parkir menghadap kos
      new THREE.Vector3(1.15, 1.30, -11.4),  // Jeda turun dari motor
      new THREE.Vector3(2.35, 1.56, -13.0),  // Berjalan menuju teras
      new THREE.Vector3(3.65, 1.58, -13.9),  // Naik ke teras keramik
      new THREE.Vector3(4.85, 1.56, -14.0),  // Tepat di depan pintu unit hijau limau
      new THREE.Vector3(5.38, 1.52, -14.0),  // Melangkah masuk melewati ambang pintu
    ],
    false,
    'catmullrom',
    0.45
  );

  const lookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(18.0, 1.45, 3.95),
      new THREE.Vector3(8.5, 1.42, 3.75),
      new THREE.Vector3(1.0, 1.38, 3.2),
      new THREE.Vector3(-3.5, 1.35, 0.5),
      new THREE.Vector3(-1.2, 1.4, -9.5),
      new THREE.Vector3(-0.5, 1.5, -18.5),
      new THREE.Vector3(0.6, 1.65, -20.5),
      new THREE.Vector3(2.8, 1.58, -18.2),   // Melihat mobil, tangga & unit hijau limau
      new THREE.Vector3(3.8, 1.48, -16.8),   // Fokus tangga sebelah kanan mobil
      new THREE.Vector3(4.1, 1.48, -16.4),
      new THREE.Vector3(5.4, 1.46, -14.3),   // Pan ke pintu hijau limau sebelah tangga
      new THREE.Vector3(6.2, 1.45, -14.0),
      new THREE.Vector3(7.0, 1.45, -14.0),
    ],
    false,
    'catmullrom',
    0.45
  );

  const audio = createCutsceneAudio();
  let active = false;
  let finished = false;
  let elapsed = 0;
  let worldPack = null;
  let handlebar = null;
  let savedBg = null;
  let savedFog = null;
  let savedFar = 100;

  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function onKeyDown(e) {
    if (!active) return;
    if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') {
      e.preventDefault();
      skip();
    }
  }

  function cleanupWorldAndState() {
    if (worldPack) {
      scene.remove(worldPack.group);
      disposeObjectTree(worldPack.group);
      worldPack = null;
      handlebar = null;
    }
    scene.background = savedBg;
    scene.fog = savedFog;
    camera.far = savedFar;
    camera.updateProjectionMatrix();
    audio.stop();
    window.removeEventListener('keydown', onKeyDown);
  }

  function completeNow() {
    if (finished) return;
    finished = true;
    active = false;
    cleanupWorldAndState();
    topBar.style.display = 'none';
    botBar.style.display = 'none';
    caption.style.display = 'none';
    skipBtn.style.display = 'none';
    if (onComplete) onComplete();

    // Fade halus keluar menuju dalam kamar kos
    fade.style.transition = 'opacity 0.55s ease';
    fade.style.opacity = '0';
    setTimeout(() => {
      overlay.style.display = 'none';
    }, 600);
  }

  function skip() {
    if (!active || finished) return;
    active = false;
    fade.style.transition = 'opacity 0.2s ease';
    fade.style.opacity = '1';
    setTimeout(() => completeNow(), 220);
  }

  skipBtn.addEventListener('click', skip);

  function start() {
    if (active || finished) return;
    active = true;
    elapsed = 0;

    savedBg = scene.background;
    savedFog = scene.fog;
    savedFar = camera.far;

    const tex = createTextures();
    worldPack = buildExteriorWorld(tex);
    worldPack.group.position.copy(ORIGIN);

    handlebar = createFirstPersonHandlebar();
    scene.add(worldPack.group);
    worldPack.group.add(handlebar.root);

    scene.background = new THREE.Color(0xd2dbde);
    scene.fog = new THREE.FogExp2(0xd2dbde, 0.011);
    camera.far = Math.max(savedFar, 220);
    camera.updateProjectionMatrix();

    overlay.style.display = 'block';
    fade.style.transition = 'none';
    fade.style.opacity = '1';
    requestAnimationFrame(() => {
      fade.style.transition = 'opacity 0.45s ease';
      fade.style.opacity = '0';
    });

    caption.textContent = 'Jl. Bukit Kaminting X';
    audio.start();
    window.addEventListener('keydown', onKeyDown);
  }

  function update(delta) {
    if (!active) return false;
    const dt = Math.min(delta, 0.08);
    elapsed += dt;
    const t = Math.min(1, elapsed / TOTAL_DURATION);

    // Posisi & arah kamera
    posCurve.getPoint(t, tmpPos);
    lookCurve.getPoint(Math.min(1, t * 0.995), tmpLook);

    // Efek getaran motor saat berkendara & head-bob saat berjalan kaki
    let bobY = 0;
    let roll = 0;
    if (t < 0.62) {
      bobY = Math.sin(elapsed * 24) * 0.008;
      if (t > 0.34 && t < 0.5) {
        const turnP = Math.sin(((t - 0.34) / 0.16) * Math.PI);
        roll = -turnP * 0.085; // miring kanan saat berbelok ke gerbang
      }
    } else if (t >= 0.62 && t < 0.68) {
      // Miring sebentar saat pasang standar motor
      const p = (t - 0.62) / 0.06;
      roll = Math.sin(p * Math.PI) * 0.055;
    } else if (t >= 0.68 && t < 0.92) {
      bobY = Math.abs(Math.sin((t - 0.68) * 108)) * 0.035;
    }

    camera.position.set(
      tmpPos.x + ORIGIN.x,
      tmpPos.y + bobY + ORIGIN.y,
      tmpPos.z + ORIGIN.z
    );
    camera.lookAt(
      tmpLook.x + ORIGIN.x,
      tmpLook.y + ORIGIN.y,
      tmpLook.z + ORIGIN.z
    );
    if (roll !== 0) camera.rotation.z += roll;

    // Setang motor mengikuti kamera lalu turun saat pemain turun dari motor
    if (handlebar) {
      const riding = t < 0.69;
      handlebar.root.visible = riding;
      if (riding) {
        const dismount = t > 0.64 ? (t - 0.64) / 0.05 : 0;
        const aspectScale = camera.aspect < 1 ? 0.68 : 1.0;
        handlebar.root.position.set(
          camera.position.x - ORIGIN.x,
          camera.position.y - ORIGIN.y - dismount * 0.32,
          camera.position.z - ORIGIN.z
        );
        handlebar.root.quaternion.copy(camera.quaternion);
        handlebar.inner.scale.setScalar(aspectScale);
        handlebar.inner.rotation.z = roll * 1.4;
      }
    }

    // Animasi pintu unit hijau limau terbuka di akhir cutscene
    if (worldPack?.doorPivot && t >= 0.87) {
      const p = THREE.MathUtils.clamp((t - 0.87) / 0.08, 0, 1);
      worldPack.doorPivot.rotation.y = -1.35 * (p * (2 - p));
    }

    // Update teks lokasi sinematik
    if (t < 0.44) {
      caption.textContent = 'Jl. Bukit Kaminting X';
    } else if (t < 0.68) {
      caption.textContent = 'Parkiran Kos';
    } else {
      caption.textContent = 'Kamar Sebelah Tangga';
    }

    // Fade ke gelap tepat di ambang pintu sebelum masuk interior game
    if (t >= 0.925) {
      fade.style.transition = 'none';
      fade.style.opacity = String(THREE.MathUtils.clamp((t - 0.925) / 0.055, 0, 1));
    }

    audio.update(t);

    if (t >= 1) {
      completeNow();
      return false;
    }
    return true;
  }

  return {
    start,
    update,
    skip,
    isActive: () => active,
    dispose: () => {
      active = false;
      finished = true;
      cleanupWorldAndState();
      overlay.remove();
    },
  };
}