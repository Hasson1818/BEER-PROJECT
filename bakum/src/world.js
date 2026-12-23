import * as THREE from 'three';
import { mergeStatic } from '../../shared/engine/merge.js';
import { drawIsraeliFlag } from '../../shared/flag.js';
import { canvasTexture, redraw, makeSign, makePoster, tileTexture, wallTexture, FONT } from '../../shared/engine/textures.js';

// בקו"ם, the reception and screening base in Tel HaShomer, on enlistment day (יום הגיוס).
// Built on the interview-week base (same layout), with the induction chain (שרשרת החיול) inside.
// Units are meters; +z points toward the street, so walking into the building means moving toward -z.
//
//   z 140 .. 190  (far away) the recruitment site in town (אתר גיוס, a plaza with buses and families)
//   z 116 .. 124  (far away) the player's bedroom
//   z  64 .. 44   bus stop and the road (the bus to basic training waits here at the end)
//   z  44 .. 22   the base entrance: guard booth, plaza, deposit table, volunteers
//   z  20 .. -14  the big hall: sticker-sheet desk, completion check, sorting officer, seats, screen
//   z -14 .. -34  corridor (x -4 .. 4) with three stations on each side
//   z -34 .. -46  the quartermaster store (אפסנאות)

const WALL_H = 4.2;
const T = 0.2;

export const HALL = { x1: -16, x2: 16, z1: -14, z2: 20 };
export const SITE = { x1: -30, x2: 30, z1: 140, z2: 190 };
export const STORE = { x1: -10, x2: 10, z1: -46, z2: -34 };

export const SPOTS = {
  busStop: { x: -10, z: 56 },
  arrive: { x: -12, z: 53.5 },
  gate: { x: 0, z: 43 },
  deposit: { x: -7, z: 28 },
  snacks: { x: 7, z: 28 },
  door: { x: 0, z: 22.5 },
  desks: [
    { x: -6, z: 13.2 }, // דף מדבקות
    { x: 6, z: 13.2 }, // בדיקת השלמה וחוגר
  ],
  officer: { x: -12.6, z: -8.6 },
  screen: { x: 0, z: -13.7 },
  corridor: { x: 0, z: -16 },
  storeDoor: { x: 0, z: -33 },
  counter: { x: 0, z: -38.6 },
  vending: { x: 13.2, z: 3 },
  cooler: { x: -13.4, z: 3 },
  boards: { x: 15.7, z: -7 },
  outBus: { x: -14, z: 57.2 }, // The bus to basic training (street side).
  outBusDoor: { x: -10.6, z: 55.2 },
  // Home.
  bed: { x: -2, z: 121 },
  desk: { x: 1.6, z: 121.4 },
  homeSpawn: { x: -0.2, z: 119.2 },
  // The recruitment site in town.
  siteSpawn: { x: 0, z: 183 },
  siteBuses: [{ x: -15, z: 146 }, { x: 0, z: 146 }, { x: 15, z: 146 }],
  siteBusDoor: { x: 3.2, z: 148.6 },
  family: { x: -3.5, z: 172 },
  siteSoldier: { x: 6, z: 158 },
};

// The six station rooms. West rooms open to the east, east rooms to the west.
const ROOM_Z = [-19, -25, -31];
export const ROOMS = [
  ...ROOM_Z.map((z, i) => ({ id: i + 1, side: 'west', door: { x: -4, z }, inside: { x: -6.4, z }, far: -12 })),
  ...ROOM_Z.map((z, i) => ({ id: i + 4, side: 'east', door: { x: 4, z }, inside: { x: 6.4, z }, far: 12 })),
];

/** Room id for each station key (the sticker names). */
export const ROOM_OF = { photo: 1, prints: 2, teeth: 3, computer: 4, blood: 5, vaccine: 5, tags: 6 };

function drawVideo(ctx, w, h, { title, line, frame }) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1d2a17');
  g.addColorStop(1, '#3c4a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // A slow "camera move" of stripes, so the screen looks alive.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 9; i++) ctx.fillRect(((i * 140 + frame * 6) % (w + 200)) - 200, 0, 60, h);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2c94c';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(title, w / 2, h * 0.38);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 36px ${FONT}`;
  ctx.fillText(line, w / 2, h * 0.62);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, h - 40, w, 40);
  ctx.fillStyle = '#c33';
  ctx.fillRect(0, h - 40, ((frame % 60) / 60) * w, 6);
}

export function buildWorld(scene) {
  const colliders = [];
  const blockers = [];
  const updaters = [];

  const M = {
    wall: new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.9 }),
    outerWall: new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.95 }),
    plain: new THREE.MeshStandardMaterial({ color: '#ece8de', roughness: 0.9 }),
    trim: new THREE.MeshStandardMaterial({ color: '#4a4f45', roughness: 0.6 }),
    metal: new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.6, roughness: 0.4 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#3d4247', metalness: 0.5, roughness: 0.5 }),
    wood: new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.7 }),
    desk: new THREE.MeshStandardMaterial({ color: '#d8d2c4', roughness: 0.6 }),
    chair: new THREE.MeshStandardMaterial({ color: '#2f5d8a', roughness: 0.6 }),
    chairDark: new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.7 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#55565a', roughness: 0.95 }),
    paving: new THREE.MeshStandardMaterial({ color: '#b8b0a0', roughness: 0.95 }),
    grass: new THREE.MeshStandardMaterial({ color: '#7d8f4a', roughness: 1 }),
    line: new THREE.MeshStandardMaterial({ color: '#f4f1e6', roughness: 0.8 }),
    white: new THREE.MeshStandardMaterial({ color: '#f5f5f2', roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: '#b3322a', roughness: 0.7 }),
    olive: new THREE.MeshStandardMaterial({ color: '#5b6236', roughness: 0.85 }),
    kitbag: new THREE.MeshStandardMaterial({ color: '#4a5130', roughness: 0.9 }),
    cardboard: new THREE.MeshStandardMaterial({ color: '#b08a5a', roughness: 0.9 }),
    shoebox: new THREE.MeshStandardMaterial({ color: '#2d2d2d', roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe8f2', transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false }),
    trunk: new THREE.MeshStandardMaterial({ color: '#7a6045', roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#4c7a3a', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }),
    light: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.1 }),
    bedcover: new THREE.MeshStandardMaterial({ color: '#4a6a8a', roughness: 0.9 }),
    vending: new THREE.MeshStandardMaterial({ color: '#1f4f8f', roughness: 0.4 }),
    floorHome: new THREE.MeshStandardMaterial({ color: '#c8b08a', roughness: 0.8 }),
    busBody: new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.6 }),
    busStripe: new THREE.MeshStandardMaterial({ color: '#2e6b3a', roughness: 0.6 }),
    busGlass: new THREE.MeshStandardMaterial({ color: '#25343f', metalness: 0.4, roughness: 0.2 }),
    tyre: new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: 0.9 }),
    screen: new THREE.MeshStandardMaterial({ color: '#16202c', emissive: '#4a8fd5', emissiveIntensity: 0.7 }),
    mirror: new THREE.MeshStandardMaterial({ color: '#cfd8dc', metalness: 0.9, roughness: 0.08 }),
    cabinet: new THREE.MeshStandardMaterial({ color: '#e8edf0', roughness: 0.5 }),
    backdrop: new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.9 }),
    carpet: new THREE.MeshStandardMaterial({ color: '#6b2f2f', roughness: 1 }),
  };

  // ---------- Helpers ----------

  function box(x, y, z, sx, sy, sz, material, { collide = true, block = false } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    if (collide) colliders.push({ minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2 });
    if (block) blockers.push(mesh);
    return mesh;
  }

  function cyl(x, y, z, r, h, material, { collide = false, top = r } = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, 14), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    if (collide) colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
    return mesh;
  }

  function wallX(z, x1, x2, doors = [], height = WALL_H, material = M.wall) {
    let start = x1;
    for (const door of [...doors].sort((a, b) => a.at - b.at)) {
      const a = door.at - door.width / 2;
      const b = door.at + door.width / 2;
      if (a > start) box((start + a) / 2, height / 2, z, a - start, height, T, material, { block: true });
      box(door.at, (height + 2.3) / 2, z, door.width, height - 2.3, T, material, { collide: false, block: true });
      frame(door.at, z, door.width, 'x');
      start = b;
    }
    if (x2 > start) box((start + x2) / 2, height / 2, z, x2 - start, height, T, material, { block: true });
  }

  function wallZ(x, z1, z2, doors = [], height = WALL_H, material = M.wall) {
    let start = z1;
    for (const door of [...doors].sort((a, b) => a.at - b.at)) {
      const a = door.at - door.width / 2;
      const b = door.at + door.width / 2;
      if (a > start) box(x, height / 2, (start + a) / 2, T, height, a - start, material, { block: true });
      box(x, (height + 2.3) / 2, door.at, T, height - 2.3, door.width, material, { collide: false, block: true });
      frame(x, door.at, door.width, 'z');
      start = b;
    }
    if (z2 > start) box(x, height / 2, (start + z2) / 2, T, height, z2 - start, material, { block: true });
  }

  function frame(x, z, width, axis) {
    const o = { collide: false };
    if (axis === 'x') {
      box(x - width / 2, 1.15, z, 0.08, 2.3, T + 0.06, M.trim, o);
      box(x + width / 2, 1.15, z, 0.08, 2.3, T + 0.06, M.trim, o);
      box(x, 2.32, z, width + 0.16, 0.08, T + 0.06, M.trim, o);
    } else {
      box(x, 1.15, z - width / 2, T + 0.06, 2.3, 0.08, M.trim, o);
      box(x, 1.15, z + width / 2, T + 0.06, 2.3, 0.08, M.trim, o);
      box(x, 2.32, z, T + 0.06, 0.08, width + 0.16, M.trim, o);
    }
  }

  function face(mesh, dir) {
    mesh.rotation.y = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[dir];
    return mesh;
  }

  function sign(lines, x, y, z, dir, options) {
    const s = face(makeSign(lines, options), dir);
    s.position.set(x, y, z);
    scene.add(s);
    return s;
  }

  function poster(title, lines, x, y, z, dir, options) {
    const p = face(makePoster(title, lines, options), dir);
    p.position.set(x, y, z);
    scene.add(p);
    return p;
  }

  function floor(x1, x2, z1, z2, material, y = 0.01) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    scene.add(mesh);
    return mesh;
  }

  const ceilingMaterial = new THREE.MeshBasicMaterial({ color: '#cfcac0' });
  function ceiling(x1, x2, z1, z2, lights = true, y = WALL_H) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), ceilingMaterial);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    scene.add(mesh);
    if (!lights) return;
    for (let x = x1 + 3; x < x2 - 1; x += 6) {
      for (let z = z1 + 3; z < z2 - 1; z += 6) box(x, y - 0.03, z, 1.8, 0.05, 0.5, M.light, { collide: false });
    }
  }

  function chair(x, z, yaw, material = M.chair) {
    const group = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.46), material);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.05), material);
    back.position.set(0, 0.7, -0.22);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), M.darkMetal);
    post.position.y = 0.21;
    group.add(seat, back, post);
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    scene.add(group);
  }

  function desk(x, z, w = 1.6, d = 0.8, rotated = false) {
    const sx = rotated ? d : w;
    const sz = rotated ? w : d;
    box(x, 0.74, z, sx, 0.05, sz, M.desk, { collide: false });
    box(x, 0.36, z, sx - 0.1, 0.7, sz - 0.1, M.trim, { collide: true });
  }

  function monitor(x, z, yaw = 0) {
    const m = box(x, 1.02, z, 0.55, 0.36, 0.04, M.screen, { collide: false });
    m.rotation.y = yaw;
    box(x, 0.84, z, 0.08, 0.16, 0.08, M.darkMetal, { collide: false });
  }

  function palm(x, z, scale = 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 6 * scale, 7), M.trunk);
    trunk.position.set(x, 3 * scale, z);
    trunk.rotation.z = 0.05;
    scene.add(trunk);
    for (let i = 0; i < 9; i++) {
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * scale, 3 * scale, 1, 2), M.leaf);
      frond.geometry.translate(0, 1.5 * scale, 0);
      frond.position.set(x, 6 * scale, z);
      frond.rotation.set(1.0, (i / 9) * Math.PI * 2, 0, 'YXZ');
      scene.add(frond);
    }
    colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35 });
  }

  function tree(x, z, scale = 1) {
    cyl(x, 1.4 * scale, z, 0.18 * scale, 2.8 * scale, M.trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * scale, 0), M.leaf);
    crown.position.set(x, 3.6 * scale, z);
    scene.add(crown);
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
  }

  /** A coach parked along x, door on the +z side near its front (+x end). Returns the destination sign. */
  function bus(x, z, line) {
    const L = 11;
    box(x, 1.75, z, L, 2.5, 2.5, M.busBody, { block: true });
    box(x, 1.0, z + 1.26, L, 0.35, 0.02, M.busStripe, { collide: false });
    box(x, 1.0, z - 1.26, L, 0.35, 0.02, M.busStripe, { collide: false });
    box(x - 0.4, 2.3, z + 1.26, L - 2.2, 0.85, 0.02, M.busGlass, { collide: false });
    box(x - 0.4, 2.3, z - 1.26, L - 2.2, 0.85, 0.02, M.busGlass, { collide: false });
    box(x + L / 2 + 0.01, 2.2, z, 0.02, 1.2, 2.2, M.busGlass, { collide: false });
    box(x + L / 2 - 1.2, 1.4, z + 1.27, 1.0, 2.0, 0.02, M.busGlass, { collide: false }); // The door.
    for (const dx of [-3.6, 3.4]) {
      for (const dz of [-1.2, 1.2]) {
        const w = cyl(x + dx, 0.5, z + dz, 0.5, 0.3, M.tyre);
        w.rotation.x = Math.PI / 2;
      }
    }
    const s = makeSign([line, ''], { width: 2.0, height: 0.42, bg: '#111', fg: '#ffb63d' });
    s.position.set(x + L / 2 + 0.03, 2.95, z);
    s.rotation.y = Math.PI / 2;
    s.userData.dynamic = true;
    scene.add(s);
    return s;
  }

  // ---------- Ground and the street ----------

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 40;
  scene.add(ground);
  floor(-40, 40, 19.9, 52, M.paving, 0.02); // The plaza in front of the building.
  floor(-60, 60, 52, 70, M.asphalt, 0.02); // The road.
  for (let x = -56; x < 56; x += 8) floor(x, x + 4, 60.9, 61.1, M.line, 0.03);
  floor(-14, 14, 44, 52, M.paving, 0.025);

  // Keep the player inside the base area.
  colliders.push({ minX: -60, maxX: 60, minZ: 69, maxZ: 70 });
  colliders.push({ minX: -61, maxX: -60, minZ: -52, maxZ: 70 });
  colliders.push({ minX: 60, maxX: 61, minZ: -52, maxZ: 70 });
  colliders.push({ minX: -61, maxX: 61, minZ: -53, maxZ: -52 });

  // Bus stop with a shelter.
  box(SPOTS.busStop.x + 6, 2.4, 51.2, 3.2, 0.08, 1.6, M.glass, { collide: false });
  for (const dx of [-1.5, 1.5]) box(SPOTS.busStop.x + 6 + dx, 1.2, 50.6, 0.07, 2.4, 0.07, M.darkMetal, { collide: false });
  box(SPOTS.busStop.x + 6, 0.45, 50.7, 2.6, 0.08, 0.5, M.wood, { collide: false });
  sign(['תחנה', 'תל השומר'], SPOTS.busStop.x + 7.9, 2.0, 51, '+z', { width: 1, height: 0.4, bg: '#1f3b73' });

  // The bus that brings the recruits (later: the bus to basic training).
  const streetBusSign = bus(SPOTS.outBus.x, SPOTS.outBus.z, 'בקו״ם');

  // Fence and the guard booth at the entrance.
  for (let x = -40; x <= 40; x += 2) {
    if (Math.abs(x) < 4.2) continue;
    box(x, 1.1, 44, 0.06, 2.2, 0.06, M.darkMetal, { collide: false });
  }
  for (const y of [1.9, 1.1]) {
    box(-22, y, 44, 36, 0.05, 0.05, M.darkMetal, { collide: false });
    box(22, y, 44, 36, 0.05, 0.05, M.darkMetal, { collide: false });
  }
  colliders.push({ minX: -40, maxX: -4, minZ: 43.9, maxZ: 44.1 });
  colliders.push({ minX: 4, maxX: 40, minZ: 43.9, maxZ: 44.1 });
  box(5.6, 1.5, 42, 2.2, 3, 2.2, M.plain, { block: true });
  box(5.6, 3.05, 42, 2.8, 0.15, 2.8, M.darkMetal, { collide: false });
  box(4.5, 1.7, 42, 0.05, 1.0, 1.6, M.glass, { collide: false });
  sign(['בקו״ם', 'בסיס קליטה ומיון · תל השומר'], 0, 4.4, 44, '+z', { width: 5.6, height: 0.9, bg: '#2f3a20' });
  box(-2.1, 3.2, 44, 0.3, 6.4, 0.3, M.darkMetal, { collide: false });
  box(2.1, 3.2, 44, 0.3, 6.4, 0.3, M.darkMetal, { collide: false });
  box(0, 6.2, 44, 4.5, 0.3, 0.3, M.darkMetal, { collide: false });
  box(-2.2, 1.0, 43.3, 0.08, 0.08, 4.0, M.red, { collide: false });

  // Flag, palms and benches.
  box(-12, 4.5, 38, 0.1, 9, 0.1, M.metal, { collide: false });
  const flagGeometry = new THREE.PlaneGeometry(2.2, 1.6, 14, 7);
  flagGeometry.translate(1.1, 0, 0);
  const flagMaterial = new THREE.MeshStandardMaterial({ map: canvasTexture(330, 240, drawIsraeliFlag), side: THREE.DoubleSide });
  const flag = new THREE.Mesh(flagGeometry, flagMaterial);
  flag.userData.dynamic = true;
  flag.position.set(-11.95, 8.1, 38);
  scene.add(flag);
  const rest = flagGeometry.attributes.position.array.slice();
  updaters.push((t) => {
    const p = flagGeometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest[i * 3] * 2.4 - t * 3) * 0.17 * (rest[i * 3] / 2.2));
    p.needsUpdate = true;
    flagGeometry.computeVertexNormals();
  });
  for (const [x, z, s] of [[-18, 40, 1], [-8, 35, 0.9], [8, 35, 1.1], [18, 40, 1], [-24, 28, 1], [24, 28, 0.95]]) palm(x, z, s);
  for (const x of [-15, 15]) {
    box(x, 0.45, 32, 2, 0.1, 0.5, M.wood, { collide: false });
    box(x - 0.8, 0.22, 32, 0.1, 0.44, 0.45, M.darkMetal, { collide: false });
    box(x + 0.8, 0.22, 32, 0.1, 0.44, 0.45, M.darkMetal, { collide: false });
    colliders.push({ minX: x - 1, maxX: x + 1, minZ: 31.7, maxZ: 32.3 });
  }

  // Deposit table (הפקדת חפצים) and the volunteers' refreshments table in the plaza.
  desk(SPOTS.deposit.x, SPOTS.deposit.z, 2.6, 0.9);
  for (let i = 0; i < 5; i++) box(SPOTS.deposit.x - 1.6 - (i % 3) * 0.55, 0.28, SPOTS.deposit.z - 1.0 - Math.floor(i / 3) * 0.6, 0.5, 0.56, 0.36, M.kitbag, { collide: false });
  sign(['הפקדת חפצים', 'לפי הנחיית המפקד/ת'], SPOTS.deposit.x, 2.4, SPOTS.deposit.z - 0.1, '+z', { width: 1.9, height: 0.5, bg: '#2f3a20' });
  desk(SPOTS.snacks.x, SPOTS.snacks.z, 2.6, 0.9);
  for (let i = 0; i < 6; i++) cyl(SPOTS.snacks.x - 1 + i * 0.4, 0.86, SPOTS.snacks.z + 0.1, 0.05, 0.2, i % 2 ? M.white : M.red);
  box(SPOTS.snacks.x + 0.6, 0.82, SPOTS.snacks.z - 0.1, 0.7, 0.1, 0.4, M.cardboard, { collide: false });
  sign(['כיבוד', 'מתנדבים אזרחיים'], SPOTS.snacks.x, 2.4, SPOTS.snacks.z - 0.1, '+z', { width: 1.9, height: 0.5, bg: '#1f3b73' });

  // ---------- The building: facade and hall ----------

  const { x1, x2, z1, z2 } = HALL;
  wallX(z2, x1, x2, [{ at: 0, width: 3.6 }], WALL_H + 1.2, M.outerWall);
  sign(['שרשרת החיול', 'ברוכים הבאים, מתגייסות ומתגייסים'], 0, WALL_H + 0.35, z2 + 0.12, '+z', { width: 6, height: 0.9, bg: '#1f3b73' });
  box(0, WALL_H + 0.8, z2 + 1.5, 12, 0.2, 3, M.darkMetal, { collide: false });
  wallZ(x1, z1, z2, [], WALL_H, M.wall);
  wallZ(x2, z1, z2, [], WALL_H, M.wall);
  wallX(z1, x1, x2, [{ at: 0, width: 3.2 }], WALL_H, M.wall);
  floor(x1, x2, z1, z2, new THREE.MeshStandardMaterial({ map: tileTexture('#bdb9b0', '#9d988d', 16, 17), roughness: 0.7 }), 0.03);
  ceiling(x1, x2, z1, z2, true);

  const windowGlass = new THREE.MeshStandardMaterial({ color: '#2c4a63', metalness: 0.5, roughness: 0.25 });
  for (const x of [-13.5, -10, -6.5, 6.5, 10, 13.5]) {
    box(x, 2.5, z2 + 0.12, 2.2, 1.7, 0.05, windowGlass, { collide: false });
    box(x, 1.55, z2 + 0.14, 2.4, 0.08, 0.1, M.trim, { collide: false });
  }
  for (const x of [-15.9, -3.2, 3.2, 15.9]) box(x, 2.6, z2 + 0.2, 0.5, WALL_H + 1, 0.4, M.metal, { collide: false });
  box(0, 0.45, z2 + 0.12, 32, 0.9, 0.06, M.trim, { collide: false });
  for (const z of [-4, 8]) {
    for (const x of [x1 + 0.12, x2 - 0.12]) box(x, 2.2, z, 0.04, 1.4, 3, M.glass, { collide: false });
  }

  // The two desks near the door: the sticker sheet, and the completion check where the חוגר is printed.
  const deskSigns = [['דף מדבקות', 'מתחילים כאן'], ['בדיקת השלמה', 'תעודת חוגר']];
  SPOTS.desks.forEach((d, i) => {
    desk(d.x, d.z, 2.8, 0.9);
    box(d.x, 1.0, d.z - 0.2, 0.55, 0.34, 0.04, new THREE.MeshStandardMaterial({ color: '#1b2a3a', emissive: '#4a7fb5', emissiveIntensity: 0.6 }), { collide: false });
    box(d.x + 0.8, 0.82, d.z + 0.1, 0.32, 0.12, 0.22, M.darkMetal, { collide: false }); // Barcode reader / printer.
    sign(deskSigns[i], d.x, 2.6, d.z + 0.1, '+z', { width: 1.6, height: 0.45, bg: i ? '#7a2a22' : '#2f3a20' });
  });

  // The sorting officer's desk (קצין מיון) in the back corner of the hall.
  desk(SPOTS.officer.x, SPOTS.officer.z, 1.6, 0.8, true);
  monitor(SPOTS.officer.x - 0.1, SPOTS.officer.z, Math.PI / 2);
  chair(SPOTS.officer.x + 1.0, SPOTS.officer.z, -Math.PI / 2, M.chairDark);
  sign(['קצין/ת מיון', 'שיבוץ · שאלות'], x1 + 0.15, 2.7, SPOTS.officer.z, '+x', { width: 1.6, height: 0.45, bg: '#1f3b73' });

  // Rows of chairs facing the screen.
  const seatList = [];
  const rows = [3.4, 1.9, 0.4, -1.1, -2.6, -4.1];
  rows.forEach((rowZ) => {
    for (const block of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const x = block * (3.4 + k * 0.62);
        chair(x, rowZ, Math.PI);
        seatList.push({ x, z: rowZ, taken: false, row: rowZ, block });
      }
    }
  });
  box(13, 0.3, -9, 0.9, 0.6, 0.9, M.wood, { collide: true });

  // Screen above the corridor door: the short enlistment video, later announcements.
  const videoState = { title: 'ברוכים הבאים לצה״ל', line: 'יום הגיוס · שרשרת החיול', frame: 0 };
  const screenCanvas = canvasTexture(1024, 576, (ctx, w, h) => drawVideo(ctx, w, h, videoState));
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.15), new THREE.MeshBasicMaterial({ map: screenCanvas, toneMapped: false }));
  screenMesh.userData.dynamic = true;
  screenMesh.position.set(0, 2.65, z1 + 0.14);
  scene.add(screenMesh);
  let lastFrame = -1;
  updaters.push((t) => {
    const f = Math.floor(t * 2);
    if (f === lastFrame) return;
    lastFrame = f;
    videoState.frame = f;
    redraw(screenCanvas, (ctx, w, h) => drawVideo(ctx, w, h, videoState));
  });
  const setVideo = (title, line) => {
    videoState.title = title;
    videoState.line = line;
  };

  // Vending machine and water cooler.
  box(SPOTS.vending.x, 1.0, SPOTS.vending.z, 1.0, 2.0, 0.8, M.vending, { block: true });
  box(SPOTS.vending.x - 0.52, 1.2, SPOTS.vending.z, 0.04, 1.2, 0.6, M.glass, { collide: false });
  box(SPOTS.cooler.x, 0.55, SPOTS.cooler.z, 0.45, 1.1, 0.45, M.white, { block: true });
  box(SPOTS.cooler.x, 1.3, SPOTS.cooler.z, 0.32, 0.4, 0.32, M.glass, { collide: false });

  // Notice board with things worth knowing (read them with the action key).
  const POSTERS = [
    { id: 'chain', title: 'שרשרת החיול', color: '#1f3b73', lines: ['תחנה לכל אמצעי זיהוי', 'מדבקת ברקוד בכל תחנה'] },
    { id: 'pakal', title: 'הפק״לים', color: '#7a2a22', lines: ['דיסקית · חוגר', 'רשימת רכוש · רוח צה״ל'] },
    { id: 'cycle', title: 'המחזור הזה', color: '#4b5320', lines: ['נובמבר–דצמבר 2026', '620 עולים · 680 בודדים'] },
    { id: 'kochavim', title: 'מענק כוכבים', color: '#5b4a2a', lines: ['לכל מתגייס/ת', 'לקניית ביגוד'] },
    { id: 'ofek', title: 'אופק רחב', color: '#3a3a3a', lines: ['בקרוב: בקו״ם ליד רמלה', 'מועד לא פורסם · 2023'] },
  ];
  const posterSpots = [];
  POSTERS.forEach((p, i) => {
    const z = -2 - i * 2.3;
    poster(p.title, [...p.lines, 'לקריאה: E'], x2 - 0.15, 1.8, z, '-x', { color: p.color, width: 0.9, height: 1.2 });
    posterSpots.push({ ...p, x: x2 - 1.0, z });
  });
  box(x2 - 0.1, 1.8, -7, 0.06, 1.5, 11.6, M.wood, { collide: false });
  sign('לוח מודעות', x2 - 0.2, 3.0, -7, '-x', { width: 2.2, height: 0.5, bg: '#1f3b73' });

  for (const [x, z] of [[-14.2, 18.2], [14.2, 18.2], [14.2, -12.2]]) {
    box(x, 0.3, z, 0.5, 0.6, 0.5, M.trim, { collide: true });
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), M.leaf);
    bush.position.set(x, 0.95, z);
    scene.add(bush);
  }

  // ---------- Corridor and the station rooms ----------

  const cz1 = -34;
  floor(-4, 4, cz1, z1, new THREE.MeshStandardMaterial({ map: tileTexture('#b4b0a6', '#97928a', 8, 20), roughness: 0.7 }), 0.03);
  ceiling(-4, 4, cz1, z1, true);
  wallZ(-4, cz1, z1, ROOM_Z.map((z) => ({ at: z, width: 1.3 })), WALL_H, M.wall);
  wallZ(4, cz1, z1, ROOM_Z.map((z) => ({ at: z, width: 1.3 })), WALL_H, M.wall);
  sign(['תחנות השרשרת', 'מדבקה בכל תחנה'], 0, 3.3, z1 - 0.4, '-z', { width: 3.2, height: 0.5, bg: '#2f3a20' });
  // A yellow guide line on the floor along the chain.
  floor(-0.08, 0.08, cz1 + 0.5, z1 - 0.2, new THREE.MeshStandardMaterial({ color: '#d9b43c', roughness: 0.8 }), 0.04);
  const roomFloor = new THREE.MeshStandardMaterial({ map: tileTexture('#bcb6a8', '#9f998c', 8, 6), roughness: 0.7 });
  for (const room of ROOMS) {
    const west = room.side === 'west';
    const xa = west ? -12 : 4;
    const xb = west ? -4 : 12;
    const za = room.door.z - 2.5;
    const zb = room.door.z + 2.5;
    floor(xa, xb, za, zb, roomFloor, 0.03);
    ceiling(xa, xb, za, zb, false);
    box((xa + xb) / 2, WALL_H - 0.03, room.door.z, 1.4, 0.05, 0.5, M.light, { collide: false });
    box(west ? xa : xb, WALL_H / 2, room.door.z, T, WALL_H, 5, M.wall, { block: true });
    box((xa + xb) / 2, WALL_H / 2, zb, xb - xa, WALL_H, T, M.wall, { block: true });
    box((xa + xb) / 2, WALL_H / 2, za, xb - xa, WALL_H, T, M.wall, { block: true });
    box(west ? xa + 0.12 : xb - 0.12, 2.2, room.door.z, 0.04, 1.2, 1.8, M.glass, { collide: false });
  }
  // Props for each station. `sx` flips x for the east side.
  const at = (room, dx, dz) => ({ x: room.side === 'west' ? -4 - dx : 4 + dx, z: room.door.z + dz });
  {
    // 1. Photo for the חוגר: a camera on a tripod, a stool and a pale backdrop with height marks.
    const r = ROOMS[0];
    const cam = at(r, 2.2, 1.2);
    box(cam.x, 1.45, cam.z, 0.32, 0.22, 0.22, M.darkMetal, { collide: false });
    for (const a of [0, 2.1, 4.2]) {
      const leg = box(cam.x + Math.sin(a) * 0.18, 0.7, cam.z + Math.cos(a) * 0.18, 0.03, 1.4, 0.03, M.darkMetal, { collide: false });
      leg.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12);
    }
    const stool = at(r, 6.2, 0);
    cyl(stool.x, 0.25, stool.z, 0.22, 0.5, M.darkMetal, { collide: true });
    const back = at(r, 7.85, 0);
    box(back.x, 1.6, back.z, 0.05, 2.4, 2.2, M.backdrop, { collide: false });
    for (let k = 0; k < 7; k++) box(back.x + (r.side === 'west' ? 0.03 : -0.03), 1.5 + k * 0.1, back.z - 0.9, 0.01, 0.012, 0.25, M.trim, { collide: false });
    const lamp = at(r, 4.4, -1.6);
    box(lamp.x, 1.8, lamp.z, 0.5, 0.5, 0.05, M.white, { collide: false });
    box(lamp.x, 0.9, lamp.z, 0.04, 1.8, 0.04, M.darkMetal, { collide: false });
  }
  {
    // 2. Fingerprints: a desk with a scanner and a camera for the face image.
    const r = ROOMS[1];
    const d = at(r, 3.4, 0);
    desk(d.x, d.z, 1.6, 0.8, true);
    const sc = at(r, 3.0, 0.3);
    box(sc.x, 0.82, sc.z, 0.3, 0.1, 0.26, M.darkMetal, { collide: false });
    box(sc.x, 0.875, sc.z, 0.22, 0.01, 0.18, new THREE.MeshStandardMaterial({ color: '#2a8f5a', emissive: '#2a8f5a', emissiveIntensity: 0.8 }), { collide: false });
    const mon = at(r, 3.6, -0.4);
    monitor(mon.x, mon.z, r.side === 'west' ? Math.PI / 2 : -Math.PI / 2);
  }
  {
    // 3. Panoramic dental x-ray: a column with a rotating head.
    const r = ROOMS[2];
    const c = at(r, 4.2, 0);
    box(c.x, 1.1, c.z, 0.3, 2.2, 0.3, M.cabinet, { collide: true });
    const head = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.2), M.cabinet);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.18), M.darkMetal);
    sensor.position.x = 0.42;
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.2), M.darkMetal);
    tube.position.x = -0.42;
    head.add(arm, sensor, tube);
    for (const part of [arm, sensor, tube]) part.userData.dynamic = true; // It turns, so it must not be merged.
    head.position.set(c.x + (r.side === 'west' ? 0.55 : -0.55), 1.75, c.z);
    head.userData.dynamic = true;
    scene.add(head);
    updaters.push((t) => {
      head.rotation.y = Math.sin(t * 0.6) * 0.8;
    });
    box(c.x + (r.side === 'west' ? 0.55 : -0.55), 1.4, c.z, 0.1, 0.05, 0.05, M.white, { collide: false }); // Bite holder.
    const lead = at(r, 1.5, 1.8);
    box(lead.x, 1.2, lead.z, 0.06, 2.4, 0.8, new THREE.MeshStandardMaterial({ color: '#c9c3b5' }), { collide: false });
    sign(['קרינה', 'נא להמתין בחוץ'], lead.x + (r.side === 'west' ? 0.05 : -0.05), 2.5, lead.z, r.side === 'west' ? '+x' : '-x', { width: 0.7, height: 0.3, bg: '#a3271f' });
  }
  {
    // 4. The computer room: two desks with screens.
    const r = ROOMS[3];
    for (const dz of [-1.2, 1.2]) {
      const d = at(r, 4.2, dz);
      desk(d.x, d.z, 1.4, 0.8, true);
      monitor(d.x + 0.2, d.z, -Math.PI / 2);
      chair(d.x - 0.9, d.z, Math.PI / 2, M.chairDark);
    }
  }
  {
    // 5. Blood spot and vaccines: two medical chairs and a cabinet.
    const r = ROOMS[4];
    for (const dz of [-1.3, 1.3]) {
      const c = at(r, 5.0, dz);
      chair(c.x, c.z, Math.PI / 2, M.white);
      box(c.x + 0.5, 0.65, c.z, 0.4, 0.05, 0.25, M.white, { collide: false }); // Arm rest.
    }
    const cab = at(r, 7.6, 0);
    box(cab.x, 1.0, cab.z, 0.5, 2.0, 1.4, M.cabinet, { collide: true });
    const tray = at(r, 3.4, -1.9);
    box(tray.x, 0.9, tray.z, 0.8, 0.05, 0.5, M.metal, { collide: false });
  }
  {
    // 6. Dog tags, the volunteers of the bone marrow registry and a barber chair with a mirror.
    const r = ROOMS[5];
    const d = at(r, 3.2, -1.3);
    desk(d.x, d.z, 1.4, 0.8, true);
    box(d.x, 0.86, d.z, 0.35, 0.22, 0.3, M.metal, { collide: false }); // Tag embossing machine.
    const v = at(r, 3.2, 1.4);
    desk(v.x, v.z, 1.2, 0.7, true);
    box(v.x + (r.side === 'west' ? -0.02 : 0.02), 1.4, v.z, 0.05, 0.5, 0.8, new THREE.MeshStandardMaterial({ color: '#2a66b0' }), { collide: false });
    const b = at(r, 7.0, 0);
    chair(b.x - (r.side === 'west' ? -0.4 : 0.4), b.z, r.side === 'west' ? Math.PI / 2 : -Math.PI / 2, M.red);
    box(b.x + (r.side === 'west' ? -0.8 : 0.8), 1.5, b.z, 0.04, 0.9, 0.7, M.mirror, { collide: false });
  }
  const STATION_SIGNS = {
    1: ['תחנה 1', 'צילום לחוגר'],
    2: ['תחנה 2', 'טביעות אצבע'],
    3: ['תחנה 3', 'צילום שיניים'],
    4: ['תחנה 4', 'חדר מחשבים'],
    5: ['תחנה 5', 'דם · חיסונים'],
    6: ['תחנה 6', 'דיסקיות · מספרה'],
  };
  for (const room of ROOMS) {
    const west = room.side === 'west';
    sign(STATION_SIGNS[room.id], west ? -3.88 : 3.88, 2.55, room.door.z + 1.05, west ? '+x' : '-x', { width: 0.9, height: 0.34, bg: '#1f3b73' });
  }

  // ---------- The quartermaster store (אפסנאות) at the end of the corridor ----------

  wallX(cz1, STORE.x1, STORE.x2, [{ at: 0, width: 2.2 }], WALL_H, M.wall);
  floor(STORE.x1, STORE.x2, STORE.z1, STORE.z2, new THREE.MeshStandardMaterial({ map: tileTexture('#a9a395', '#8e887b', 10, 6), roughness: 0.8 }), 0.03);
  ceiling(STORE.x1, STORE.x2, STORE.z1, STORE.z2, true);
  wallZ(STORE.x1, STORE.z1, cz1, [], WALL_H, M.wall);
  wallZ(STORE.x2, STORE.z1, cz1, [], WALL_H, M.wall);
  wallX(STORE.z1, STORE.x1, STORE.x2, [], WALL_H, M.wall);
  sign(['אפסנאות', 'מדים · נעליים · קיטבג'], 0, 3.25, cz1 - 0.15, '-z', { width: 2.6, height: 0.55, bg: '#4b5320' });
  // The counter, with kitbags and a pile of uniforms on it.
  box(0, 0.5, SPOTS.counter.z, 12, 1.0, 0.8, M.wood, { block: true });
  box(0, 1.02, SPOTS.counter.z, 12.2, 0.05, 0.9, M.desk, { collide: false });
  for (let i = 0; i < 4; i++) box(-4.5 + i * 0.45, 1.15, SPOTS.counter.z, 0.4, 0.2, 0.5, M.olive, { collide: false });
  for (let i = 0; i < 3; i++) {
    const bag = cyl(3.6 + i * 0.6, 1.4, SPOTS.counter.z - 0.1, 0.2, 0.7, M.kitbag);
    bag.rotation.z = 0.1 * (i - 1);
  }
  // Shelves full of boxes: uniforms, shoes (no half sizes!) and winter coats.
  for (const sx of [-7.5, -3.5, 3.5, 7.5]) {
    for (let level = 0; level < 4; level++) {
      box(sx, 0.4 + level * 0.75, STORE.z1 + 0.6, 3.2, 0.05, 0.9, M.metal, { collide: false });
      for (let k = 0; k < 5; k++) box(sx - 1.2 + k * 0.6, 0.6 + level * 0.75, STORE.z1 + 0.6, 0.5, 0.35, 0.7, level % 2 ? M.cardboard : M.shoebox, { collide: false });
    }
    colliders.push({ minX: sx - 1.6, maxX: sx + 1.6, minZ: STORE.z1, maxZ: STORE.z1 + 1.1 });
  }
  sign(['נעליים', '38 · 39 · 40 · 41 · 42 · 43 · 44'], -7.5, 3.4, STORE.z1 + 0.15, '+z', { width: 2.4, height: 0.5, bg: '#2f3a20' });
  sign(['מדי א׳ · מעילים', 'סוודרים · חגורות'], 7.5, 3.4, STORE.z1 + 0.15, '+z', { width: 2.4, height: 0.5, bg: '#2f3a20' });
  // The fitting carpet: walk on it in the new shoes before signing.
  floor(-2.6, 2.6, -36.8, -35.2, M.carpet, 0.04);
  sign(['מדידת נעליים', 'להחליף לפני החתימה'], STORE.x1 + 0.15, 2.6, -36, '+x', { width: 1.8, height: 0.5, bg: '#7a2a22' });
  for (const x of [-8.5, 8.5]) chair(x, -36, x < 0 ? Math.PI / 2 : -Math.PI / 2);

  // ---------- Home (a bedroom far away) ----------

  floor(-3.5, 3.5, 116, 124, M.floorHome, 0.03);
  ceiling(-3.5, 3.5, 116, 124, false, 2.8);
  box(0, 1.4, 116, 7.2, 2.8, T, M.plain, { block: true });
  box(-3.5, 1.4, 120, T, 2.8, 8, M.plain, { block: true });
  box(3.5, 1.4, 120, T, 2.8, 8, M.plain, { block: true });
  wallX(124, -3.5, 3.5, [{ at: 0, width: 1.0 }], 2.8, M.plain);
  colliders.push({ minX: -0.6, maxX: 0.6, minZ: 124, maxZ: 124.4 });
  box(0, 2.76, 120, 1.4, 0.05, 0.5, M.light, { collide: false });
  box(-2.1, 0.3, 120.4, 1.4, 0.4, 2.2, M.wood, { block: true });
  box(-2.1, 0.55, 120.4, 1.3, 0.2, 2.1, M.bedcover, { collide: false });
  box(-2.1, 0.7, 119.6, 0.5, 0.1, 0.3, M.white, { collide: false });
  desk(1.6, 121.4, 1.8, 0.8);
  const laptopScreen = box(1.6, 1.0, 121.7, 0.5, 0.32, 0.03, M.screen, { collide: false });
  laptopScreen.rotation.x = -0.15;
  box(1.6, 0.78, 121.3, 0.52, 0.02, 0.34, M.darkMetal, { collide: false });
  box(3.0, 1.1, 118.5, 0.5, 2.2, 1.2, M.wood, { block: true });
  box(0, 1.7, 116.12, 1.8, 1.2, 0.04, M.glass, { collide: false });
  // A small bag by the door, packed for tomorrow.
  box(0.9, 0.25, 123.2, 0.6, 0.5, 0.35, M.kitbag, { collide: false });
  poster('מחר', ['יום הגיוס', 'לא לשכוח ת״ז'], -3.38, 1.6, 119.2, '+x', { width: 0.7, height: 0.95, color: '#4b5320' });
  const homeLight = new THREE.PointLight('#fff4e0', 18, 14, 1.4);
  homeLight.position.set(0, 2.4, 120);
  scene.add(homeLight);

  // ---------- The recruitment site in town (אתר גיוס) ----------

  floor(SITE.x1, SITE.x2, SITE.z1, SITE.z2, M.paving, 0.02);
  floor(SITE.x1, SITE.x2, SITE.z1, SITE.z1 + 10, M.asphalt, 0.025);
  colliders.push({ minX: SITE.x1 - 1, maxX: SITE.x2 + 1, minZ: SITE.z2, maxZ: SITE.z2 + 1 });
  colliders.push({ minX: SITE.x1 - 1, maxX: SITE.x2 + 1, minZ: SITE.z1 - 1, maxZ: SITE.z1 });
  colliders.push({ minX: SITE.x1 - 1, maxX: SITE.x1, minZ: SITE.z1, maxZ: SITE.z2 });
  colliders.push({ minX: SITE.x2, maxX: SITE.x2 + 1, minZ: SITE.z1, maxZ: SITE.z2 });
  const siteSigns = SPOTS.siteBuses.map((b, i) => bus(b.x, b.z, i === 1 ? 'בקו״ם · 3' : 'בקו״ם'));
  // A banner on two poles and a long table with the soldier who checks the names.
  for (const x of [-6, 6]) box(x, 2, 176, 0.12, 4, 0.12, M.darkMetal, { collide: false });
  sign(['אתר גיוס', 'מכאן אוטובוסים לבקו״ם'], 0, 3.6, 176, '+z', { width: 8, height: 1.0, bg: '#2f3a20' });
  desk(SPOTS.siteSoldier.x, SPOTS.siteSoldier.z + 1.0, 2.4, 0.8);
  for (const [x, z, s] of [[-24, 185, 1.1], [-22, 165, 0.9], [24, 186, 1], [22, 166, 1.2], [-26, 152, 1], [26, 152, 0.9], [-12, 188, 0.8], [12, 188, 1]]) tree(x, z, s);
  for (const x of [-18, 18]) {
    box(x, 0.45, 172, 2, 0.1, 0.5, M.wood, { collide: false });
    colliders.push({ minX: x - 1, maxX: x + 1, minZ: 171.7, maxZ: 172.3 });
  }

  const hallLight = new THREE.PointLight('#fff8ea', 90, 60, 1.3);
  hallLight.position.set(0, 3.6, 3);
  scene.add(hallLight);
  const hallLight2 = new THREE.PointLight('#fff8ea', 60, 40, 1.3);
  hallLight2.position.set(0, 3.6, -26);
  scene.add(hallLight2);
  const storeLight = new THREE.PointLight('#fff8ea', 40, 26, 1.3);
  storeLight.position.set(0, 3.6, -40);
  scene.add(storeLight);

  mergeStatic(scene, blockers);

  return {
    colliders,
    blockers,
    floodlights: { setPower() {} },
    seatList,
    posterSpots,
    setVideo,
    setStreetBus(lines) {
      const fresh = makeSign(lines, { width: 2.0, height: 0.42, bg: '#111', fg: '#ffb63d' });
      streetBusSign.material = fresh.material;
    },
    siteSigns,
    update(t) {
      for (const fn of updaters) fn(t);
    },
  };
}
