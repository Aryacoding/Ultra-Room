import * as THREE from 'three';
import { LAYOUT } from './layout.js';
import {
  createGreenWallTexture,
  createCeilingTexture,
  createFloorTileTexture,
  createPartitionFrontTexture,
  createWoodPlankTexture,
  createWoodDoorTexture,
  createBathroomTileTexture,
  createKitchenYellowTexture,
  createConcreteWallTexture,
  createBackyardFloorTexture,
  createZincFenceTexture,
} from './textures.js';

function normalizeShapeUVs(geometry, minX, maxX, minY, maxY) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x - minX) / spanX, (y - minY) / spanY);
  }
  uv.needsUpdate = true;
}

function createArchPath(xMin, xMax, yStraight, yTop, r) {
  const p = new THREE.Path();
  p.moveTo(xMin, 0);
  p.lineTo(xMin, yStraight);
  p.quadraticCurveTo(xMin, yTop, xMin + r, yTop);
  p.lineTo(xMax - r, yTop);
  p.quadraticCurveTo(xMax, yTop, xMax, yStraight);
  p.lineTo(xMax, 0);
  p.lineTo(xMin, 0);
  return p;
}

function createWallWithHoles({
  uMin,
  uMax,
  vMin,
  vMax,
  holes = [],
  material,
  face = '+Z',
  pos = [0, 0, 0],
  receiveShadow = true,
  castShadow = false,
}) {
  const shape = new THREE.Shape();
  shape.moveTo(uMin, vMin);
  shape.lineTo(uMax, vMin);
  shape.lineTo(uMax, vMax);
  shape.lineTo(uMin, vMax);
  shape.closePath();

  holes.forEach((h) => shape.holes.push(h));

  const geo = new THREE.ShapeGeometry(shape, 16);
  normalizeShapeUVs(geo, uMin, uMax, vMin, vMax);

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (face === '-Z') mesh.rotation.y = Math.PI;
  else if (face === '+X') mesh.rotation.y = Math.PI / 2;
  else if (face === '-X') mesh.rotation.y = -Math.PI / 2;

  mesh.receiveShadow = receiveShadow;
  mesh.castShadow = castShadow;
  return mesh;
}

function createArchInnerJamb(arch, zBack, zFront, material) {
  const pts2D = createArchPath(arch.xMin, arch.xMax, arch.yStraight, arch.yTop, arch.cornerR).getPoints(32);

  const positions = [];
  const uvs = [];
  for (let i = 0; i < pts2D.length - 1; i++) {
    const a = pts2D[i];
    const b = pts2D[i + 1];
    if (a.y < 0.005 && b.y < 0.005) continue;

    positions.push(
      a.x, a.y, zBack,
      b.x, b.y, zBack,
      b.x, b.y, zFront,

      a.x, a.y, zBack,
      b.x, b.y, zFront,
      a.x, a.y, zFront
    );
    const u0 = i / (pts2D.length - 1);
    const u1 = (i + 1) / (pts2D.length - 1);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const mat = material.clone();
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function createPalmLeafTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);

  ctx.fillStyle = '#4c752b';
  ctx.fillRect(0, 61, 250, 6);

  for (let x = 14; x < 248; x += 9) {
    const t = x / 256;
    const len = 54 * Math.sin(Math.pow(t, 0.72) * Math.PI);
    ctx.strokeStyle = x % 18 === 0 ? '#3f7622' : '#538e2d';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x + 12, 62 - len);
    ctx.moveTo(x, 66);
    ctx.lineTo(x + 12, 66 + len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPalmTree(x, z, trunkHeight, leafTex, swayGroup) {
  const tree = new THREE.Group();
  tree.position.set(x, LAYOUT.room4.floorY, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.115, trunkHeight, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b6755, roughness: 0.95 })
  );
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  tree.add(trunk);

  const ringMat = new THREE.MeshStandardMaterial({ color: 0x4d493c, roughness: 1 });
  for (let y = 0.5; y < trunkHeight; y += 0.35) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.09 - (y / trunkHeight) * 0.02, 0.008, 4, 8),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    tree.add(ring);
  }

  const crown = new THREE.Group();
  crown.position.y = trunkHeight;
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });

  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const fGeo = new THREE.PlaneGeometry(1.95, 0.88, 8, 1);
    const pos = fGeo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v) + 0.975;
      const bend = -0.21 * (px * px) + 0.16 * px;
      pos.setX(v, px);
      pos.setY(v, pos.getY(v) * (0.9 + 0.1 * (px / 1.95)));
      pos.setZ(v, bend);
    }
    fGeo.computeVertexNormals();

    const frond = new THREE.Mesh(fGeo, leafMat);
    frond.rotation.x = -Math.PI / 2 + (i % 3 === 0 ? -0.28 : 0.06);
    frond.rotation.z = angle;
    crown.add(frond);
  }

  tree.add(crown);
  swayGroup.push({ crown, phase: Math.random() * Math.PI * 2 });
  return tree;
}

function createSkyDome() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#6db5ec');
  grad.addColorStop(0.32, '#b9dcf6');
  grad.addColorStop(0.49, '#f6fbff');
  grad.addColorStop(0.55, '#dce6dc');
  grad.addColorStop(1.0, '#80917e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(48, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
}

function addCeilingLamp(parent, x, y, z, lit = true) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.055, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.6 })
  );
  socket.position.y = -0.025;
  g.add(socket);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfffef2,
      emissive: lit ? 0xfff3d0 : 0x000000,
      emissiveIntensity: lit ? 1.4 : 0,
      roughness: 0.25,
    })
  );
  bulb.position.y = -0.08;
  g.add(bulb);

  parent.add(g);
}

export function buildRoom(scene) {
  const roomGroup = new THREE.Group();
  const swayCrowns = [];
  const {
    tile,
    halfW,
    width,
    hMain,
    hService,
    room1,
    partition12,
    room2,
    wall23,
    room3,
    toilet,
    wall34,
    room4,
  } = LAYOUT;

  const bdWFace = room3.bathDividerX - room3.bathDividerThick / 2;
  const bdEFace = room3.bathDividerX + room3.bathDividerThick / 2;

  // MATERIAL BERSAMA (semua cat bersih tanpa noda/lembab/jamur)
  const greenR1 = new THREE.MeshStandardMaterial({ map: createGreenWallTexture(101, 1.0, false), roughness: 0.88 });
  const greenR1Long = new THREE.MeshStandardMaterial({ map: createGreenWallTexture(104, 1.5, false), roughness: 0.88 });
  const greenR2 = new THREE.MeshStandardMaterial({ map: createGreenWallTexture(112, 1.3, false), roughness: 0.88 });
  const greenR2North = new THREE.MeshStandardMaterial({ map: createGreenWallTexture(122, 1.3, false), roughness: 0.88 });
  const greenBath = new THREE.MeshStandardMaterial({ map: createGreenWallTexture(133, 0.7, true), roughness: 0.85 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xbc2825, roughness: 0.82 });
  const yellowJambMat = new THREE.MeshStandardMaterial({ color: 0xe3c75a, roughness: 0.85 });
  const yellowKitchen = new THREE.MeshStandardMaterial({ map: createKitchenYellowTexture(910), roughness: 0.88 });
  const maroonCeilingMat = new THREE.MeshStandardMaterial({ color: 0x6b1819, roughness: 0.88 });
  const woodFrameMat = new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#8d5832', 606), roughness: 0.82 });
  const woodDarkJambMat = new THREE.MeshStandardMaterial({ color: 0x4b3830, roughness: 0.84 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ map: createWoodDoorTexture(707), roughness: 0.78 });
  const bathDoorMat = new THREE.MeshStandardMaterial({ map: createWoodDoorTexture(708), roughness: 0.78 });
  const backDoorMat = new THREE.MeshStandardMaterial({ map: createWoodDoorTexture(715), roughness: 0.78 });
  const concreteNorthMat = new THREE.MeshStandardMaterial({ map: createConcreteWallTexture(1010), roughness: 0.92 });
  const concreteExtMat = new THREE.MeshStandardMaterial({ map: createConcreteWallTexture(1030), roughness: 0.92 });
  const pvcMat = new THREE.MeshStandardMaterial({ color: 0x8a9092, roughness: 0.5 });
  const rosterMat = new THREE.MeshStandardMaterial({ color: 0xf0ead6, roughness: 0.8 });

  // 1. LANTAI (tepat 14 keramik lebar X, nat menyambung presisi antar ruangan)
  const addFloorPlane = (w, d, x, y, z, mat) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    f.rotation.x = -Math.PI / 2;
    f.position.set(x, y, z);
    f.receiveShadow = true;
    roomGroup.add(f);
  };

  // Ruang 1: 14 x 7 keramik
  addFloorPlane(
    width,
    room1.depth,
    0,
    0,
    (room1.zMin + room1.zMax) / 2,
    new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(14, room1.depth / tile),
      roughness: 0.35,
      metalness: 0.05,
    })
  );
  // Ambang pintu 1 <-> 2: tepat 3 keramik
  addFloorPlane(
    partition12.door.xMax - partition12.door.xMin,
    partition12.thickness,
    (partition12.door.xMin + partition12.door.xMax) / 2,
    0,
    partition12.zCenter,
    new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(3, partition12.thickness / tile),
      roughness: 0.35,
    })
  );
  // Ruang 2: 14 x 12 keramik
  addFloorPlane(
    width,
    room2.depth,
    0,
    0,
    (room2.zMin + room2.zMax) / 2,
    new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(14, room2.depth / tile),
      roughness: 0.34,
      metalness: 0.06,
    })
  );
  // Ambang archway 2 <-> 3: tepat 3 keramik
  addFloorPlane(
    wall23.arch.xMax - wall23.arch.xMin,
    wall23.thickness,
    (wall23.arch.xMin + wall23.arch.xMax) / 2,
    0,
    wall23.zCenter,
    new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(3, wall23.thickness / tile),
      roughness: 0.35,
    })
  );

  // Ruang 3 Dapur & Lorong (offset X agar garis nat lurus menyambung dari Ruang 2)
const kW = halfW - bdEFace;
  const kOffsetX = -((wall23.arch.xMin - bdEFace) / tile);
  addFloorPlane(
    kW,
    room3.depth,
    halfW - kW / 2,
    0,
    (room3.zMin + room3.zMax) / 2,
    new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(kW / tile, room3.depth / tile, kOffsetX, 0),
      roughness: 0.36,
      metalness: 0.05,
    })
  );

  // Ruang 3 Kamar Mandi (motif lingkaran 25x25 cm bersih)
  const bW = room3.bathXMax - (-halfW);
  addFloorPlane(
    bW,
    room3.depth,
    -halfW + bW / 2,
    room3.bathFloorY,
    (room3.zMin + room3.zMax) / 2,
    new THREE.MeshStandardMaterial({
      map: createBathroomTileTexture(bW / 0.25, room3.depth / 0.25),
      roughness: 0.45,
    })
  );

  // Tanggulan ambang pintu Kamar Mandi
  const bathCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.055, room3.bathDoor.zMax - room3.bathDoor.zMin + 0.04),
    new THREE.MeshStandardMaterial({ color: 0xc2beb4, roughness: 0.55 })
  );
  bathCurb.position.set(room3.bathDividerX, -0.004, (room3.bathDoor.zMin + room3.bathDoor.zMax) / 2);
  bathCurb.receiveShadow = true;
  roomGroup.add(bathCurb);

  // Ambang pintu belakang 3 <-> 4
  const backStep = new THREE.Mesh(
    new THREE.BoxGeometry(room3.backDoor.xMax - room3.backDoor.xMin, 0.06, wall34.thickness + 0.02),
    new THREE.MeshStandardMaterial({ color: 0xb2aea4, roughness: 0.8 })
  );
  backStep.position.set((room3.backDoor.xMin + room3.backDoor.xMax) / 2, -0.03, wall34.zCenter);
  backStep.receiveShadow = true;
  roomGroup.add(backStep);

  // Ruang 4 Halaman Belakang (semen bersih)
  addFloorPlane(
    width,
    room4.depth,
    0,
    room4.floorY,
    (room4.zMin + room4.zMax) / 2,
    new THREE.MeshStandardMaterial({ map: createBackyardFloorTexture(), roughness: 0.9 })
  );

  // 2. PLAFON & LAMPU
  const addCeiling = (w, d, x, y, z, mat) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    c.rotation.x = Math.PI / 2;
    c.position.set(x, y, z);
    roomGroup.add(c);
  };
  addCeiling(
    width,
    room1.zMax - partition12.zCenter,
    0,
    hMain,
    (room1.zMax + partition12.zCenter) / 2,
    new THREE.MeshStandardMaterial({ color: 0x6ca248, roughness: 0.9 })
  );
  addCeiling(
    width,
    partition12.zCenter - wall23.zCenter,
    0,
    hMain,
    (partition12.zCenter + wall23.zCenter) / 2,
    new THREE.MeshStandardMaterial({ map: createCeilingTexture(), roughness: 0.92 })
  );
  addCeiling(
    kW + room3.bathDividerThick,
    room3.depth,
    halfW - (kW + room3.bathDividerThick) / 2,
    hService,
    (room3.zMin + room3.zMax) / 2,
    maroonCeilingMat
  );
  addCeiling(
    bW,
    room3.depth,
    -halfW + bW / 2,
    hService,
    (room3.zMin + room3.zMax) / 2,
    new THREE.MeshStandardMaterial({ color: 0x4b7433, roughness: 0.92 })
  );

  addCeilingLamp(roomGroup, -0.1, hMain, (room1.zMin + room1.zMax) / 2, true);
  addCeilingLamp(roomGroup, 0.05, hMain, (room2.zMin + room2.zMax) / 2, true);
  addCeilingLamp(roomGroup, 0.3, hService, (room3.zMin + room3.zMax) / 2, false);

  // 3. DINDING RUANG 1 (DEPAN)
  roomGroup.add(createWallWithHoles({ uMin: -room1.zMax, uMax: -room1.zMin, vMin: 0, vMax: hMain, material: greenR1, face: '+X', pos: [-halfW, 0, 0] }));
  roomGroup.add(createWallWithHoles({ uMin: room1.zMin, uMax: room1.zMax, vMin: 0, vMax: hMain, material: greenR1, face: '-X', pos: [halfW, 0, 0] }));

  const frontDoorHole = new THREE.Path();
  frontDoorHole.moveTo(-room1.frontDoor.xMax, 0);
  frontDoorHole.lineTo(-room1.frontDoor.xMin, 0);
  frontDoorHole.lineTo(-room1.frontDoor.xMin, room1.frontDoor.yMax);
  frontDoorHole.lineTo(-room1.frontDoor.xMax, room1.frontDoor.yMax);
  frontDoorHole.closePath();

  const winHole = new THREE.Path();
  winHole.moveTo(-room1.window.xMax, room1.window.yMin);
  winHole.lineTo(-room1.window.xMin, room1.window.yMin);
  winHole.lineTo(-room1.window.xMin, room1.window.yMax);
  winHole.lineTo(-room1.window.xMax, room1.window.yMax);
  winHole.closePath();

  roomGroup.add(
    createWallWithHoles({
      uMin: -halfW,
      uMax: halfW,
      vMin: 0,
      vMax: hMain,
      holes: [frontDoorHole, winHole],
      material: greenR1Long,
      face: '-Z',
      pos: [0, 0, room1.zMax],
    })
  );

  // Kusen & kaca jendela kayu
  const winW = room1.window.xMax - room1.window.xMin;
  const winH = room1.window.yMax - room1.window.yMin;
  const winGroup = new THREE.Group();
  winGroup.position.set((room1.window.xMin + room1.window.xMax) / 2, (room1.window.yMin + room1.window.yMax) / 2, room1.zMax + 0.04);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, 0.05, 0.16), woodDarkJambMat);
  sill.position.set(0, -winH / 2, -0.02);
  winGroup.add(sill);
  const winTop = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, 0.05, 0.14), woodDarkJambMat);
  winTop.position.set(0, winH / 2, 0);
  winGroup.add(winTop);
  const winLeft = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.14), woodDarkJambMat);
  winLeft.position.set(-winW / 2, 0, 0);
  winGroup.add(winLeft);
  const winRight = winLeft.clone();
  winRight.position.x = winW / 2;
  winGroup.add(winRight);
  winGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, winH, 0.04), woodDarkJambMat));
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshBasicMaterial({ color: 0xe6f2fa, side: THREE.DoubleSide }));
  winGlass.position.z = 0.05;
  winGroup.add(winGlass);
  roomGroup.add(winGroup);

  // Kusen & daun pintu depan
  const fdW = room1.frontDoor.xMax - room1.frontDoor.xMin;
  const fdH = room1.frontDoor.yMax;
  const fdCX = (room1.frontDoor.xMin + room1.frontDoor.xMax) / 2;
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(fdW, fdH, 0.045), woodDoorMat);
  frontDoor.position.set(fdCX, fdH / 2, room1.zMax + 0.03);
  roomGroup.add(frontDoor);

  const fdJambL = new THREE.Mesh(new THREE.BoxGeometry(0.055, fdH + 0.05, 0.14), woodDarkJambMat);
  fdJambL.position.set(room1.frontDoor.xMin - 0.015, fdH / 2, room1.zMax + 0.03);
  roomGroup.add(fdJambL);
  const fdJambR = fdJambL.clone();
  fdJambR.position.x = room1.frontDoor.xMax + 0.015;
  roomGroup.add(fdJambR);
  const fdJambT = new THREE.Mesh(new THREE.BoxGeometry(fdW + 0.08, 0.06, 0.14), woodDarkJambMat);
  fdJambT.position.set(fdCX, fdH + 0.02, room1.zMax + 0.03);
  roomGroup.add(fdJambT);

  // 4. SEKAT TRIPLEK RUANG 1 <-> RUANG 2 (3 kanan | 3 pintu | 8 kiri)
  const pHoleSouth = new THREE.Path();
  pHoleSouth.moveTo(partition12.door.xMin, 0);
  pHoleSouth.lineTo(partition12.door.xMax, 0);
  pHoleSouth.lineTo(partition12.door.xMax, partition12.door.yMax);
  pHoleSouth.lineTo(partition12.door.xMin, partition12.door.yMax);
  pHoleSouth.closePath();

  const pHoleNorth = new THREE.Path();
  pHoleNorth.moveTo(-partition12.door.xMax, 0);
  pHoleNorth.lineTo(-partition12.door.xMin, 0);
  pHoleNorth.lineTo(-partition12.door.xMin, partition12.door.yMax);
  pHoleNorth.lineTo(-partition12.door.xMax, partition12.door.yMax);
  pHoleNorth.closePath();

  roomGroup.add(
    createWallWithHoles({
      uMin: -halfW,
      uMax: halfW,
      vMin: 0,
      vMax: hMain,
      holes: [pHoleSouth],
      material: new THREE.MeshStandardMaterial({ map: createPartitionFrontTexture(), roughness: 0.84 }),
      face: '+Z',
      pos: [0, 0, partition12.zSouth],
    })
  );
  roomGroup.add(
    createWallWithHoles({
      uMin: -halfW,
      uMax: halfW,
      vMin: 0,
      vMax: hMain,
      holes: [pHoleNorth],
      material: woodFrameMat,
      face: '-Z',
      pos: [0, 0, partition12.zNorth],
    })
  );

  // Rangka kaso kayu ekspos di sisi Ruang 2
  const studZ = partition12.zNorth - 0.032;
  const studD = 0.064;
  [-halfW + 0.03, -1.3, -0.5, partition12.door.xMin - 0.025, partition12.door.xMax + 0.025, halfW - 0.03].forEach((sx) => {
    const stud = new THREE.Mesh(new THREE.BoxGeometry(0.052, hMain, studD), woodFrameMat);
    stud.position.set(sx, hMain / 2, studZ);
    stud.castShadow = true;
    stud.receiveShadow = true;
    roomGroup.add(stud);
  });
  const addHBeam = (x0, x1, y, h = 0.055) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, studD), woodFrameMat);
    beam.position.set((x0 + x1) / 2, y, studZ);
    beam.castShadow = true;
    beam.receiveShadow = true;
    roomGroup.add(beam);
  };
  addHBeam(-halfW, partition12.door.xMin, 0.04, 0.07);
  addHBeam(-halfW, partition12.door.xMin, 1.18, 0.055);
  addHBeam(-halfW, halfW, partition12.door.yMax + 0.03, 0.06);
  addHBeam(-halfW, halfW, hMain - 0.04, 0.06);
  addHBeam(partition12.door.xMax, halfW, 0.04, 0.07);
  addHBeam(partition12.door.xMax, halfW, 1.18, 0.055);

  const p12JambMat = new THREE.MeshStandardMaterial({ color: 0xe6d080, roughness: 0.85 });
  const p12JambL = new THREE.Mesh(new THREE.BoxGeometry(0.02, partition12.door.yMax, partition12.thickness + 0.01), p12JambMat);
  p12JambL.position.set(partition12.door.xMin, partition12.door.yMax / 2, partition12.zCenter);
  roomGroup.add(p12JambL);
  const p12JambR = p12JambL.clone();
  p12JambR.position.x = partition12.door.xMax;
  roomGroup.add(p12JambR);
  const p12JambT = new THREE.Mesh(
    new THREE.BoxGeometry(partition12.door.xMax - partition12.door.xMin, 0.02, partition12.thickness + 0.01),
    p12JambMat
  );
  p12JambT.position.set((partition12.door.xMin + partition12.door.xMax) / 2, partition12.door.yMax, partition12.zCenter);
  roomGroup.add(p12JambT);

  // 5. DINDING RUANG 2 (KAMAR UTAMA)
  roomGroup.add(createWallWithHoles({ uMin: -room2.zMax, uMax: -room2.zMin, vMin: 0, vMax: hMain, material: greenR2, face: '+X', pos: [-halfW, 0, 0] }));
  roomGroup.add(createWallWithHoles({ uMin: room2.zMin, uMax: room2.zMax, vMin: 0, vMax: hMain, material: greenR2, face: '-X', pos: [halfW, 0, 0] }));

  const addSocketBox = (x, y, z, rotY = 0) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.025), new THREE.MeshStandardMaterial({ color: 0xebe8dc, roughness: 0.65 }));
    box.position.set(x, y, z);
    box.rotation.y = rotY;
    roomGroup.add(box);
  };
  addSocketBox(-1.15, 1.38, wall23.zSouth + 0.012, 0);
  addSocketBox(-halfW + 0.015, 1.48, 0.85, Math.PI / 2);

  // 6. DINDING TENGAH RUANG 2 <-> RUANG 3 (ARCHWAY + ROSTER)
  const arch = wall23.arch;
  const archHoleSouth = createArchPath(arch.xMin, arch.xMax, arch.yStraight, arch.yTop, arch.cornerR);
  roomGroup.add(
    createWallWithHoles({
      uMin: -halfW,
      uMax: halfW,
      vMin: 0,
      vMax: hMain,
      holes: [archHoleSouth],
      material: greenR2North,
      face: '+Z',
      pos: [0, 0, wall23.zSouth],
    })
  );

  // Sisi Utara: Kamar Mandi (Barat) & Dapur (Timur)
  roomGroup.add(
    createWallWithHoles({
      uMin: -room3.bathDividerX,
      uMax: halfW,
      vMin: room3.bathFloorY,
      vMax: hService,
      material: greenBath,
      face: '-Z',
      pos: [0, 0, wall23.zNorth],
    })
  );
  const archHoleNorthKitchen = createArchPath(-arch.xMax, -arch.xMin, arch.yStraight, arch.yTop, arch.cornerR);
  roomGroup.add(
    createWallWithHoles({
      uMin: -halfW,
      uMax: -room3.bathDividerX,
      vMin: 0,
      vMax: hService,
      holes: [archHoleNorthKitchen],
      material: yellowKitchen,
      face: '-Z',
      pos: [0, 0, wall23.zNorth],
    })
  );
  roomGroup.add(createArchInnerJamb(arch, wall23.zNorth, wall23.zSouth, yellowJambMat));

  // Roster angin-angin di lengkung atas archway
  const rosterShape = new THREE.Shape();
  const rYBottom = arch.yStraight + 0.04;
  rosterShape.moveTo(arch.xMin + 0.01, rYBottom);
  rosterShape.lineTo(arch.xMin + 0.01, arch.yStraight + 0.06);
  rosterShape.quadraticCurveTo(arch.xMin, arch.yTop, arch.xMin + arch.cornerR, arch.yTop);
  rosterShape.lineTo(arch.xMax - arch.cornerR, arch.yTop);
  rosterShape.quadraticCurveTo(arch.xMax, arch.yTop, arch.xMax, arch.yStraight + 0.06);
  rosterShape.lineTo(arch.xMax - 0.01, rYBottom);
  rosterShape.closePath();

  for (let i = 0; i < 5; i++) {
    const cx = arch.xMin + 0.13 + i * 0.16;
    const hPath = new THREE.Path();
    hPath.moveTo(cx - 0.042, rYBottom + 0.03);
    hPath.lineTo(cx + 0.042, rYBottom + 0.03);
    hPath.lineTo(cx, rYBottom + 0.17);
    hPath.closePath();
    rosterShape.holes.push(hPath);
  }
  const rosterMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rosterShape, { depth: 0.055, bevelEnabled: false }),
    rosterMat
  );
  rosterMesh.position.z = wall23.zCenter - 0.028;
  rosterMesh.castShadow = true;
  roomGroup.add(rosterMesh);

  // Lis merah tipis di pertemuan sudut archway & kusen luar Kamar Mandi
  const redCornerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, hService, 0.03), redTrimMat);
  redCornerStrip.position.set(bdEFace + 0.02, hService / 2, wall23.zNorth - 0.015);
  roomGroup.add(redCornerStrip);

  // 7. RUANG 3 (KAMAR MANDI & DAPUR)
  roomGroup.add(createWallWithHoles({ uMin: -room3.zMax, uMax: -room3.zMin, vMin: room3.bathFloorY, vMax: hService, material: greenBath, face: '+X', pos: [-halfW, 0, 0] }));
  roomGroup.add(createWallWithHoles({ uMin: room3.zMin, uMax: room3.zMax, vMin: 0, vMax: hService, material: yellowKitchen, face: '-X', pos: [halfW, 0, 0] }));

  const bathDoorHoleWest = new THREE.Path();
  bathDoorHoleWest.moveTo(room3.bathDoor.zMin, room3.bathFloorY);
  bathDoorHoleWest.lineTo(room3.bathDoor.zMax, room3.bathFloorY);
  bathDoorHoleWest.lineTo(room3.bathDoor.zMax, room3.bathDoor.yMax);
  bathDoorHoleWest.lineTo(room3.bathDoor.zMin, room3.bathDoor.yMax);
  bathDoorHoleWest.closePath();

  const bathDoorHoleEast = new THREE.Path();
  bathDoorHoleEast.moveTo(-room3.bathDoor.zMax, 0);
  bathDoorHoleEast.lineTo(-room3.bathDoor.zMin, 0);
  bathDoorHoleEast.lineTo(-room3.bathDoor.zMin, room3.bathDoor.yMax);
  bathDoorHoleEast.lineTo(-room3.bathDoor.zMax, room3.bathDoor.yMax);
  bathDoorHoleEast.closePath();

  roomGroup.add(
    createWallWithHoles({
      uMin: room3.zMin,
      uMax: room3.zMax,
      vMin: room3.bathFloorY,
      vMax: hService,
      holes: [bathDoorHoleWest],
      material: greenBath,
      face: '-X',
      pos: [bdWFace, 0, 0],
    })
  );
  roomGroup.add(
    createWallWithHoles({
      uMin: -room3.zMax,
      uMax: -room3.zMin,
      vMin: 0,
      vMax: hService,
      holes: [bathDoorHoleEast],
      material: redTrimMat,
      face: '+X',
      pos: [bdEFace, 0, 0],
    })
  );

  // Kusen & pintu Kamar Mandi
  const bathDW = room3.bathDoor.zMax - room3.bathDoor.zMin;
  const bathDH = room3.bathDoor.yMax;
  const bJambS = new THREE.Mesh(new THREE.BoxGeometry(0.14, bathDH, 0.04), woodDarkJambMat);
  bJambS.position.set(room3.bathDividerX, bathDH / 2, room3.bathDoor.zMax + 0.01);
  roomGroup.add(bJambS);
  const bJambN = bJambS.clone();
  bJambN.position.z = room3.bathDoor.zMin - 0.01;
  roomGroup.add(bJambN);
  const bJambT = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, bathDW + 0.06), woodDarkJambMat);
  bJambT.position.set(room3.bathDividerX, bathDH + 0.015, (room3.bathDoor.zMin + room3.bathDoor.zMax) / 2);
  roomGroup.add(bJambT);

  const hingeMat = new THREE.MeshStandardMaterial({ color: 0xca9d24, metalness: 0.6, roughness: 0.35 });
  [0.45, 1.08, 1.72].forEach((hy) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.015), hingeMat);
    h.position.set(bdWFace - 0.005, hy, room3.bathDoor.zMax - 0.01);
    roomGroup.add(h);
  });

  const bathDoorPivot = new THREE.Group();
  bathDoorPivot.position.set(bdWFace, room3.bathFloorY + 0.02, room3.bathDoor.zMax);
  const bathDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.042, bathDH - 0.03, bathDW - 0.02), bathDoorMat);
  bathDoorLeaf.position.set(0, (bathDH - 0.03) / 2, -(bathDW - 0.02) / 2);
  bathDoorLeaf.castShadow = true;
  bathDoorLeaf.receiveShadow = true;
  bathDoorPivot.add(bathDoorLeaf);
  bathDoorPivot.rotation.y = Math.PI * 0.44;
  roomGroup.add(bathDoorPivot);

  // Dudukan & Kloset Jongkok
  const tW = toilet.xMax - toilet.xMin;
  const tD = toilet.zMax - toilet.zMin;
  const tCX = (toilet.xMin + toilet.xMax) / 2;
  const tCZ = (toilet.zMin + toilet.zMax) / 2;

  const toiletBox = new THREE.Mesh(
    new THREE.BoxGeometry(tW, toilet.height, tD),
    new THREE.MeshStandardMaterial({ color: 0x5c5347, roughness: 0.78 })
  );
  toiletBox.position.set(tCX, room3.bathFloorY + toilet.height / 2, tCZ);
  toiletBox.receiveShadow = true;
  roomGroup.add(toiletBox);

  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xebe6db, roughness: 0.28 });
  const panOuter = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.38), porcelainMat);
  panOuter.position.set(tCX + 0.04, room3.bathFloorY + toilet.height + 0.015, tCZ);
  roomGroup.add(panOuter);
  const panBowl = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.04, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x7a756c, roughness: 0.45 })
  );
  panBowl.position.set(tCX + 0.04, room3.bathFloorY + toilet.height + 0.022, tCZ);
  roomGroup.add(panBowl);

  // Pipa air PVC horizontal dalam Kamar Mandi
  const bathPipeW = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, room3.depth - 0.14, 10), pvcMat);
  bathPipeW.rotation.x = Math.PI / 2;
  bathPipeW.position.set(-halfW + 0.04, 0.64, (room3.zMin + room3.zMax) / 2);
  roomGroup.add(bathPipeW);
  const bathPipeS = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, bW - 0.12, 10), pvcMat);
  bathPipeS.rotation.z = Math.PI / 2;
  bathPipeS.position.set(-halfW + bW / 2, 0.64, room3.zMax - 0.04);
  roomGroup.add(bathPipeS);

  // 8. DINDING BELAKANG RUANG 3 <-> RUANG 4
  const backDoorHoleSouth = new THREE.Path();
  backDoorHoleSouth.moveTo(room3.backDoor.xMin, 0);
  backDoorHoleSouth.lineTo(room3.backDoor.xMax, 0);
  backDoorHoleSouth.lineTo(room3.backDoor.xMax, room3.backDoor.yMax);
  backDoorHoleSouth.lineTo(room3.backDoor.xMin, room3.backDoor.yMax);
  backDoorHoleSouth.closePath();

  const backDoorHoleNorth = new THREE.Path();
  backDoorHoleNorth.moveTo(-room3.backDoor.xMax, room4.floorY);
  backDoorHoleNorth.lineTo(-room3.backDoor.xMin, room4.floorY);
  backDoorHoleNorth.lineTo(-room3.backDoor.xMin, room3.backDoor.yMax);
  backDoorHoleNorth.lineTo(-room3.backDoor.xMax, room3.backDoor.yMax);
  backDoorHoleNorth.closePath();

  roomGroup.add(createWallWithHoles({ uMin: -halfW, uMax: room3.bathDividerX, vMin: room3.bathFloorY, vMax: hService, material: greenBath, face: '+Z', pos: [0, 0, wall34.zSouth] }));
  roomGroup.add(createWallWithHoles({ uMin: room3.bathDividerX, uMax: halfW, vMin: 0, vMax: hService, holes: [backDoorHoleSouth], material: yellowKitchen, face: '+Z', pos: [0, 0, wall34.zSouth] }));
  roomGroup.add(createWallWithHoles({ uMin: -halfW, uMax: halfW, vMin: room4.floorY, vMax: hService, holes: [backDoorHoleNorth], material: concreteExtMat, face: '-Z', pos: [0, 0, wall34.zNorth] }));

  // Kusen & daun pintu belakang
  const kdW = room3.backDoor.xMax - room3.backDoor.xMin;
  const kdH = room3.backDoor.yMax;
  const kJambL = new THREE.Mesh(new THREE.BoxGeometry(0.045, kdH + 0.04, wall34.thickness + 0.02), woodDarkJambMat);
  kJambL.position.set(room3.backDoor.xMin - 0.01, kdH / 2, wall34.zCenter);
  roomGroup.add(kJambL);
  const kJambR = kJambL.clone();
  kJambR.position.x = room3.backDoor.xMax + 0.01;
  roomGroup.add(kJambR);
  const kJambT = new THREE.Mesh(new THREE.BoxGeometry(kdW + 0.06, 0.05, wall34.thickness + 0.02), woodDarkJambMat);
  kJambT.position.set((room3.backDoor.xMin + room3.backDoor.xMax) / 2, kdH + 0.015, wall34.zCenter);
  roomGroup.add(kJambT);

  const backDoorPivot = new THREE.Group();
  backDoorPivot.position.set(room3.backDoor.xMax, -0.02, wall34.zNorth);
  const backDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(kdW - 0.02, kdH - 0.02, 0.045), backDoorMat);
  backDoorLeaf.position.set(-(kdW - 0.02) / 2, (kdH - 0.02) / 2, 0);
  backDoorLeaf.castShadow = true;
  backDoorLeaf.receiveShadow = true;
  backDoorPivot.add(backDoorLeaf);

  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.035, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x4b4642, metalness: 0.7, roughness: 0.35 })
  );
  latch.position.set(-kdW + 0.08, 1.08, -0.03);
  backDoorPivot.add(latch);
  backDoorPivot.rotation.y = -Math.PI * 0.58;
  roomGroup.add(backDoorPivot);

  // Overhang dak beton kecil, pipa & keran kuningan
  const overhang = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.56), concreteExtMat);
  overhang.position.set(-halfW + 0.92, 2.58, wall34.zNorth - 0.28);
  overhang.castShadow = true;
  overhang.receiveShadow = true;
  roomGroup.add(overhang);

  const extPipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.9, 8), pvcMat);
  extPipeV.position.set(-halfW + 0.48, 0.92, wall34.zNorth - 0.04);
  roomGroup.add(extPipeV);
  const extPipeV2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 8), pvcMat);
  extPipeV2.position.set(-halfW + 0.72, 0.58, wall34.zNorth - 0.04);
  roomGroup.add(extPipeV2);
  const faucet = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.045, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xba9644, metalness: 0.75, roughness: 0.3 })
  );
  faucet.position.set(-halfW + 0.72, 0.65, wall34.zNorth - 0.11);
  roomGroup.add(faucet);

  // 9. RUANG 4 (HALAMAN BELAKANG & LINGKUNGAN LUAR)
  const r4MidZ = (room4.zMin + room4.zMax) / 2;
  const northFence = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, LAYOUT.hBackNorth + 0.06, 0.16), concreteNorthMat);
  northFence.position.set(0, room4.floorY + (LAYOUT.hBackNorth + 0.06) / 2, room4.zMin - 0.08);
  northFence.castShadow = true;
  northFence.receiveShadow = true;
  roomGroup.add(northFence);

  const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, room4.depth), concreteNorthMat);
  westCurb.position.set(-halfW + 0.11, room4.floorY + 0.14, r4MidZ);
  westCurb.receiveShadow = true;
  roomGroup.add(westCurb);

  const drainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, room4.depth - 0.08, 10), pvcMat);
  drainPipe.rotation.x = Math.PI / 2 + 0.05;
  drainPipe.position.set(-halfW + 0.24, room4.floorY + 0.22, r4MidZ);
  roomGroup.add(drainPipe);

  const zincGeo = new THREE.PlaneGeometry(room4.depth, LAYOUT.hBackWestFence - 0.2, 64, 4);
  const zPos = zincGeo.attributes.position;
  for (let i = 0; i < zPos.count; i++) {
    zPos.setZ(i, Math.sin(zPos.getX(i) * 38) * 0.018);
  }
  zincGeo.computeVertexNormals();
  const zincMesh = new THREE.Mesh(
    zincGeo,
    new THREE.MeshStandardMaterial({
      map: createZincFenceTexture(),
      roughness: 0.55,
      metalness: 0.3,
      side: THREE.DoubleSide,
    })
  );
  zincMesh.rotation.y = Math.PI / 2;
  zincMesh.position.set(-halfW, room4.floorY + 0.22 + (LAYOUT.hBackWestFence - 0.2) / 2, r4MidZ);
  zincMesh.castShadow = true;
  zincMesh.receiveShadow = true;
  roomGroup.add(zincMesh);

  const topZincPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, room4.depth + 0.1, 8), pvcMat);
  topZincPipe.rotation.x = Math.PI / 2;
  topZincPipe.position.set(-halfW + 0.02, room4.floorY + LAYOUT.hBackWestFence, r4MidZ);
  roomGroup.add(topZincPipe);

  // Dinding beton Timur halaman bertingkat
  const eastShape = new THREE.Shape();
  eastShape.moveTo(room4.zMin, room4.floorY);
  eastShape.lineTo(room4.zMax, room4.floorY);
  eastShape.lineTo(room4.zMax, LAYOUT.hBackEastHigh);
  eastShape.lineTo(room4.zMax - 0.85, LAYOUT.hBackEastHigh);
  eastShape.lineTo(room4.zMin + 0.72, LAYOUT.hBackEastLow);
  eastShape.lineTo(room4.zMin, LAYOUT.hBackEastLow);
  eastShape.closePath();

  const eastFenceGeo = new THREE.ShapeGeometry(eastShape);
  normalizeShapeUVs(eastFenceGeo, room4.zMin, room4.zMax, room4.floorY, LAYOUT.hBackEastHigh);
  const eastMat = concreteNorthMat.clone();
  eastMat.side = THREE.DoubleSide;
  const eastFence = new THREE.Mesh(eastFenceGeo, eastMat);
  eastFence.rotation.y = -Math.PI / 2;
  eastFence.position.x = halfW;
  eastFence.castShadow = true;
  eastFence.receiveShadow = true;
  roomGroup.add(eastFence);

  // Tali jemuran halaman belakang
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x3b6d8a });
  const wire1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, room4.depth, 6), wireMat);
  wire1.rotation.x = Math.PI / 2;
  wire1.position.set(-1.12, 2.08, r4MidZ);
  roomGroup.add(wire1);

  const wire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, width, 6), wireMat);
  wire2.rotation.z = Math.PI / 2;
  wire2.position.set(0, 2.04, r4MidZ - 0.45);
  roomGroup.add(wire2);

  // 10. LATAR LUAR (LANGIT, PALEM, ATAP TETANGGA, TIANG BESI)
  scene.add(createSkyDome());

  const leafTex = createPalmLeafTexture();
  roomGroup.add(createPalmTree(-1.35, room4.zMin - 1.2, 4.65, leafTex, swayCrowns));
  roomGroup.add(createPalmTree(0.48, room4.zMin - 1.85, 5.45, leafTex, swayCrowns));
  roomGroup.add(createPalmTree(1.22, room4.zMin - 1.32, 4.75, leafTex, swayCrowns));

  const neighBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.9, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xd9e8d2, roughness: 0.9 })
  );
  neighBody.position.set(1.25, 1.35, room4.zMin - 4.5);
  roomGroup.add(neighBody);
  const neighRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1.3, 4),
    new THREE.MeshStandardMaterial({ color: 0x3b7a62, roughness: 0.85 })
  );
  neighRoof.rotation.y = Math.PI / 4;
  neighRoof.position.set(1.25, 3.45, room4.zMin - 4.5);
  roomGroup.add(neighRoof);

  const rebarMat = new THREE.MeshStandardMaterial({ color: 0x4b443e, roughness: 0.8 });
  [
    [-halfW - 1.7, room4.zMin + 0.35, 2.75],
    [-halfW - 1.7, room4.zMin + 1.05, 2.85],
    [-halfW - 2.25, room4.zMin + 1.65, 3.1],
  ].forEach(([px, pz, ph]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, ph, 0.18), concreteNorthMat);
    col.position.set(px, ph / 2 - 0.1, pz);
    roomGroup.add(col);
    for (let r = 0; r < 4; r++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4), rebarMat);
      bar.position.set(px + (r % 2 ? 0.05 : -0.05), ph + 0.08, pz + (r > 1 ? 0.05 : -0.05));
      roomGroup.add(bar);
    }
  });
  const westRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.15, 2.9),
    new THREE.MeshStandardMaterial({ color: 0xa44a38, roughness: 0.8 })
  );
  westRoof.rotation.z = 0.25;
  westRoof.position.set(-halfW - 2.6, 2.35, r4MidZ + 0.6);
  roomGroup.add(westRoof);

  const groundOut = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56),
    new THREE.MeshStandardMaterial({ color: 0x5c6852, roughness: 1 })
  );
  groundOut.rotation.x = -Math.PI / 2;
  groundOut.position.set(0, -0.14, -10);
  roomGroup.add(groundOut);

  scene.add(roomGroup);

  function update(elapsedTime) {
    swayCrowns.forEach(({ crown, phase }) => {
      crown.rotation.z = Math.sin(elapsedTime * 0.85 + phase) * 0.035;
      crown.rotation.x = Math.cos(elapsedTime * 0.65 + phase) * 0.02;
    });
  }

  return { roomGroup, update };
}