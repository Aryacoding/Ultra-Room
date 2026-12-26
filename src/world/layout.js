// Acuan ukuran keramik standar (0.30 = 30x30 cm).
// Ubah ke 0.40 jika keramik asli kosmu berukuran 40x40 cm.
export const TILE = 0.30;

// Koordinat 1:1 dalam meter:
// X: Kiri/Barat (-halfW) -> Kanan/Timur (+halfW) | Total = 14 keramik
// Z: Utara/Belakang -> Selatan/Depan
const WIDTH = 14 * TILE; // 4.20m
const HALF_W = WIDTH / 2; // 2.10m

// Sekat Ruang 1 <-> Ruang 2:
// Dari dinding kanan (+HALF_W): 3 keramik -> pintu (3 keramik) -> kiri pintu: 8 keramik
const P12_DOOR_MAX = HALF_W - 3 * TILE; // +1.20m (3 keramik dari kanan)
const P12_DOOR_MIN = P12_DOOR_MAX - 3 * TILE; // +0.30m (lebar pintu 3 keramik = 0.90m, sisa 8 keramik di kiri)

export const LAYOUT = {
  tile: TILE,
  width: WIDTH,
  halfW: HALF_W,
  wallThick: 0.16,
  extWallThick: 0.15,

  // Proporsi player natural
  player: {
    eyeHeight: 1.44,
    crouchHeight: 0.96,
    radius: 0.16,
    spawn: { x: -0.95, z: 5.05 },
    lookAt: { x: (P12_DOOR_MIN + P12_DOOR_MAX) / 2, y: 1.38, z: 3.5 },
  },

  // Tinggi plafon tiap zona
  hMain: 3.4,
  hService: 3.15,
  hBackNorth: 2.25,
  hBackWestFence: 2.05,
  hBackEastHigh: 3.1,
  hBackEastLow: 2.25,

  // Ruang 1 — Area Depan (7 keramik = 2.10m)
  room1: {
    zMin: 3.6,
    zMax: 3.6 + 7 * TILE, // 5.70m
    depth: 7 * TILE,
    frontDoor: { xMin: HALF_W - 4 * TILE, xMax: HALF_W - 1 * TILE, yMax: 2.12 },
    window: { xMin: -HALF_W + 1 * TILE, xMax: -HALF_W + 4 * TILE, yMin: 0.96, yMax: 2.04 },
  },

  // Sekat triplek Ruang 1 <-> Ruang 2
  partition12: {
    zCenter: 3.57,
    thickness: 0.06,
    zSouth: 3.6, // menghadap Ruang 1 (kuning / cokelat)
    zNorth: 3.54, // menghadap Ruang 2 (rangka kaso kayu)
    door: { xMin: P12_DOOR_MIN, xMax: P12_DOOR_MAX, yMax: 2.12 },
  },

  // Ruang 2 — Kamar Utama (12 keramik = 3.60m)
  room2: {
    zMin: -0.06,
    zMax: 3.54,
    depth: 12 * TILE,
  },

  // Dinding tengah Ruang 2 <-> Ruang 3 (Archway melengkung)
  // Sejajar garis keramik: 5 keramik dari kanan, lebar 3 keramik, 6 keramik dari kiri
  wall23: {
    zCenter: -0.14,
    thickness: 0.16,
    zSouth: -0.06,
    zNorth: -0.22,
    arch: {
      xMin: HALF_W - 8 * TILE, // -0.30m
      xMax: HALF_W - 5 * TILE, // +0.60m
      yStraight: 1.88,
      yTop: 2.18,
      cornerR: 0.24,
    },
  },

  // Ruang 3 — Area Servis: Kamar Mandi (Barat) + Lorong & Dapur (Timur)
  room3: {
    zMin: -0.22 - 7 * TILE, // -2.32m
    zMax: -0.22,
    depth: 7 * TILE, // 2.10m
    bathDividerX: HALF_W - 8 * TILE - 0.12, // -0.42m (tepat di kiri tepi archway)
    bathDividerThick: 0.12,
    bathXMax: HALF_W - 8 * TILE - 0.18, // -0.48m (interior WC: -2.10 s/d -0.48)
    bathFloorY: -0.03,
    bathDoor: { zMin: -1.88, zMax: -1.0, yMax: 2.08 },
    backDoor: {
      xMin: HALF_W - 8 * TILE + 0.02, // -0.28m
      xMax: HALF_W - 5 * TILE - 0.02, // +0.58m
      yMax: 2.1,
    },
  },

  // Dudukan WC jongkok (sinkron antara visual & collision)
  toilet: {
    xMin: -HALF_W,
    xMax: -HALF_W + 0.94,
    zMin: -0.84,
    zMax: -0.22,
    height: 0.26,
  },

  // Dinding luar belakang Ruang 3 <-> Ruang 4
  wall34: {
    zCenter: -0.22 - 7 * TILE - 0.075, // -2.395m
    thickness: 0.15,
    zSouth: -0.22 - 7 * TILE, // -2.32m
    zNorth: -0.22 - 7 * TILE - 0.15, // -2.47m
  },

  // Ruang 4 — Halaman Belakang (8 keramik = 2.40m)
  room4: {
    zMin: -0.22 - 7 * TILE - 0.15 - 8 * TILE, // -4.87m
    zMax: -0.22 - 7 * TILE - 0.15, // -2.47m
    depth: 8 * TILE,
    floorY: -0.06,
  },
};

// AABB fisik exact untuk semua dinding & penghalang
export function getWallColliders() {
  const { halfW, room1, partition12, wall23, room3, toilet, wall34, room4 } = LAYOUT;
  const bdW = room3.bathDividerX - room3.bathDividerThick / 2;
  const bdE = room3.bathDividerX + room3.bathDividerThick / 2;

  return [
    // Dinding luar Barat (kiri)
    { minX: -halfW - 0.5, maxX: -halfW, minZ: room4.zMin - 0.5, maxZ: room1.zMax + 0.5 },
    // Dinding luar Timur (kanan)
    { minX: halfW, maxX: halfW + 0.5, minZ: room4.zMin - 0.5, maxZ: room1.zMax + 0.5 },
    // Dinding depan Selatan (tertutup)
    { minX: -halfW - 0.5, maxX: halfW + 0.5, minZ: room1.zMax, maxZ: room1.zMax + 0.5 },
    // Dinding batas Utara halaman belakang
    { minX: -halfW - 0.5, maxX: halfW + 0.5, minZ: room4.zMin - 0.5, maxZ: room4.zMin },

    // Sekat triplek Ruang 1 <-> Ruang 2 (8 keramik kiri & 3 keramik kanan pintu)
    { minX: -halfW, maxX: partition12.door.xMin, minZ: partition12.zNorth, maxZ: partition12.zSouth },
    { minX: partition12.door.xMax, maxX: halfW, minZ: partition12.zNorth, maxZ: partition12.zSouth },

    // Dinding tengah Ruang 2 <-> Ruang 3 (kiri & kanan archway)
    { minX: -halfW, maxX: wall23.arch.xMin, minZ: wall23.zNorth, maxZ: wall23.zSouth },
    { minX: wall23.arch.xMax, maxX: halfW, minZ: wall23.zNorth, maxZ: wall23.zSouth },

    // Sekat Kamar Mandi Ruang 3 (segmen Selatan & Utara di luar pintu WC)
    { minX: bdW, maxX: bdE, minZ: room3.bathDoor.zMax, maxZ: wall23.zNorth },
    { minX: bdW, maxX: bdE, minZ: wall34.zSouth, maxZ: room3.bathDoor.zMin },

    // Dinding luar belakang Ruang 3 <-> Ruang 4 (kiri & kanan pintu belakang)
    { minX: -halfW, maxX: room3.backDoor.xMin, minZ: wall34.zNorth, maxZ: wall34.zSouth },
    { minX: room3.backDoor.xMax, maxX: halfW, minZ: wall34.zNorth, maxZ: wall34.zSouth },

    // Dudukan WC jongkok
    { minX: toilet.xMin, maxX: toilet.xMax, minZ: toilet.zMin, maxZ: toilet.zMax },

    // Tanggul drainase sisi Barat halaman belakang
    { minX: -halfW, maxX: -halfW + 0.22, minZ: room4.zMin, maxZ: room4.zMax },
  ];
}