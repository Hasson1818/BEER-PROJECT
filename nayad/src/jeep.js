import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../../shared/engine/textures.js';
import { bake } from './view3d.js';

// A generic boxy 4×4, made here from simple shapes. No brand and no military vehicle: the underside is the general layout of
// a four-wheel-drive car (engine in front, gearbox, a transfer case with the centre differential, two driveshafts, two
// axles with a differential). +x is the front, y is up, the ground is y = 0. Meters.

export const WHEEL = { r: 0.42, w: 0.27, fx: 1.3, rx: -1.3, z: 0.8 };
export const NUTS = 6;
const NUT_R = 0.115;

/** The parts of the vehicle sheet. The same colours are on the sheet and (faintly) under the car for whoever studied it. */
export const PARTS = {
  engine: { name: 'מנוע', color: '#e0574a' },
  gearbox: { name: 'תיבת הילוכים', color: '#a77be0' },
  center: { name: 'תיבת העברה עם הדיפרנציאל המרכזי', short: 'דיפרנציאל מרכזי', color: '#f2c94c' },
  frontshaft: { name: 'גל הינע קדמי', color: '#58b7f0' },
  rearshaft: { name: 'גל הינע אחורי', color: '#58b7f0' },
  frontdiff: { name: 'דיפרנציאל קדמי', color: '#f08c3c' },
  reardiff: { name: 'דיפרנציאל אחורי', color: '#f08c3c' },
  tank: { name: 'מיכל דלק', color: '#5fc08a' },
  exhaust: { name: 'אגזוז', color: '#b7bcc4' },
};

const std = (color, roughness = 0.7, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function grime() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${80 + Math.random() * 50}, ${55 + Math.random() * 35}, 30, ${Math.random() * 0.22})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, Math.random() * 14 + 1, Math.random() * 8 + 1, Math.random() * 3, 0, 7);
      ctx.fill();
    }
  });
}

/** One wheel, its axis along z, the outer side is +z. `nuts` are separate so they can turn and come off. */
export function createWheel(mat) {
  const { r, w } = WHEEL;
  const wheel = new THREE.Group();
  const profile = [
    [r * 0.62, -w / 2],
    [r * 0.93, -w / 2],
    [r * 0.985, -w * 0.38],
    [r, -w * 0.2],
    [r, w * 0.2],
    [r * 0.985, w * 0.38],
    [r * 0.93, w / 2],
    [r * 0.62, w / 2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), mat.rubber);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  const lugs = [];
  for (let i = 0; i < 26; i++) {
    for (const side of [-1, 1]) {
      const lug = new THREE.BoxGeometry(0.03, 0.055, w * 0.36);
      lug.rotateX(side * 0.25);
      lug.translate(0, r + 0.005, side * w * 0.24);
      lug.rotateZ(((i + (side > 0 ? 0.5 : 0)) / 26) * Math.PI * 2);
      lugs.push(lug);
    }
  }
  const tread = new THREE.Mesh(mergeGeometries(lugs), mat.rubber);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.63, r * 0.63, w * 0.9, 32, 1, true), mat.barrel);
  barrel.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.6, 0.03, 32), mat.rim);
  face.rotation.x = Math.PI / 2;
  face.position.z = w * 0.2;
  const holes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const hole = new THREE.CylinderGeometry(0.036, 0.036, 0.034, 12);
    hole.rotateX(Math.PI / 2);
    hole.translate(Math.cos(a) * r * 0.47, Math.sin(a) * r * 0.47, w * 0.2);
    holes.push(hole);
  }
  const holeMesh = new THREE.Mesh(mergeGeometries(holes), mat.black);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.02, 24), mat.black);
  back.rotation.x = Math.PI / 2;
  back.position.z = -w * 0.3;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.07, 18), mat.steel);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = w * 0.2 + 0.03;
  wheel.add(tire, tread, barrel, face, holeMesh, back, hub);
  bake(wheel);

  const nuts = [];
  for (let i = 0; i < NUTS; i++) {
    const a = Math.PI / 2 - (i / NUTS) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 6), mat.nut.clone());
    nut.rotation.x = Math.PI / 2;
    nut.position.set(Math.cos(a) * NUT_R, Math.sin(a) * NUT_R, w * 0.2 + 0.035);
    nut.userData = { keep: true, home: nut.position.clone(), index: i };
    wheel.add(nut);
    nuts.push(nut);
  }
  wheel.userData.nuts = nuts;
  return wheel;
}

function sideProfile() {
  const s = new THREE.Shape();
  const arch = 0.57;
  const cy = 0.46;
  const a = Math.asin((0.62 - cy) / arch);
  const half = Math.cos(a) * arch;
  s.moveTo(-1.98, 0.68);
  s.lineTo(-1.9, 0.62);
  s.lineTo(WHEEL.rx - half, 0.62);
  s.absarc(WHEEL.rx, cy, arch, Math.PI - a, a, true);
  s.lineTo(WHEEL.fx - half, 0.62);
  s.absarc(WHEEL.fx, cy, arch, Math.PI - a, a, true);
  s.lineTo(1.98, 0.68);
  s.lineTo(2.0, 1.15);
  s.lineTo(1.94, 1.21);
  s.lineTo(0.8, 1.27);
  s.lineTo(-2.0, 1.27);
  s.closePath();
  return s;
}

function cabinProfile() {
  const s = new THREE.Shape();
  s.moveTo(0.78, 1.25);
  s.lineTo(0.42, 1.88);
  s.lineTo(-1.92, 1.9);
  s.lineTo(-1.98, 1.25);
  s.closePath();
  return s;
}

const extrude = (shape, width, bevel = 0.025) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  return g;
};

/**
 * options: { paint, spare: a spare wheel on the back door, skid: a plate under the engine, rack: load on the roof, lights: on }.
 * Returns { group, chassis (everything that tilts), wheels: { fl, fr, rl, rr }, parts: Map id → group, hits: [meshes to tap], mat }.
 * l/r are the +z / −z sides.
 */
export function createJeep({ paint = '#c3a873', spare = false, skid = false, rack = true, lights = false, under = true } = {}) {
  const dirt = grime();
  const mat = {
    paint: std(paint, 0.62, 0.05),
    trim: std('#2b2c2a', 0.85),
    black: std('#141414', 0.95),
    glass: std('#33444f', 0.2, 0.1),
    rubber: std('#3b3835', 0.95),
    rim: std('#a5a297', 0.55, 0.08),
    steel: std('#c3c6ca', 0.38, 0.25),
    nut: std('#e3e6ea', 0.35, 0.2),
    barrel: std('#6f6c64', 0.7, 0.05, { side: THREE.DoubleSide }),
    frame: std('#4a443c', 0.9, 0.1, { map: dirt }),
    canvas: std('#7c7a55', 0.95),
    lamp: new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#ffe9b0', emissiveIntensity: lights ? 3 : 0.15, roughness: 0.2 }),
    tail: new THREE.MeshStandardMaterial({ color: '#7d1712', emissive: '#ff2a1a', emissiveIntensity: lights ? 1.8 : 0.1, roughness: 0.4 }),
  };
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  chassis.userData.keep = true;
  group.add(chassis);
  const shell = new THREE.Group();
  shell.userData.keep = true;
  chassis.add(shell);
  const add = (geometry, material, x = 0, y = 0, z = 0, rot = null, parent = shell) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const box = (sx, sy, sz, material, x, y, z, rot, parent) => add(new THREE.BoxGeometry(sx, sy, sz), material, x, y, z, rot, parent);

  // ---------- The shell ----------
  // Two side panels with the wheel arches, a hood, a front and a back; the middle stays open from below.
  for (const s of [-1, 1]) add(extrude(sideProfile(), 0.37), mat.paint, 0, 0, s * 0.665);
  const hood = new THREE.Shape();
  hood.moveTo(1.94, 1.215);
  hood.lineTo(0.7, 1.275);
  hood.lineTo(0.7, 1.12);
  hood.lineTo(1.94, 1.08);
  hood.closePath();
  add(extrude(hood, 1.5), mat.paint);
  box(0.12, 0.5, 1.1, mat.paint, 1.93, 0.96, 0);
  box(0.12, 0.6, 1.1, mat.paint, -1.94, 1.0, 0);
  add(extrude(cabinProfile(), 1.56), mat.paint);
  box(3.7, 0.42, 0.98, mat.black, 0, 0.965, 0); // closes the wheel wells inside
  for (const z of [-0.79, 0.79]) {
    box(0.78, 0.42, 0.02, mat.glass, -0.08, 1.56, z);
    box(0.62, 0.42, 0.02, mat.glass, -0.86, 1.56, z);
    box(0.5, 0.42, 0.02, mat.glass, -1.52, 1.56, z);
    const s = Math.sign(z);
    for (const x of [0.42, -0.5, -1.2]) box(0.014, 0.6, 0.012, mat.trim, x, 0.98, s * 0.856);
    for (const x of [-0.34, -1.05]) box(0.13, 0.03, 0.03, mat.trim, x, 1.13, s * 0.865);
    box(1.42, 0.055, 0.12, mat.trim, 0, 0.6, s * 0.86); // the step
    for (const x of [WHEEL.fx, WHEEL.rx]) {
      const flare = new THREE.TorusGeometry(0.585, 0.045, 8, 26, Math.PI * 0.96);
      flare.scale(1, 1, 1.9);
      add(flare, mat.trim, x, 0.48, s * 0.86, [0, 0, Math.PI * 0.02]);
    }
    box(0.05, 0.16, 0.22, mat.trim, 0.55, 1.42, s * 0.92); // mirrors
  }
  box(0.02, 0.5, 1.36, mat.glass, 0.625, 1.565, 0, [0, 0, 0.52]);
  box(0.02, 0.4, 1.2, mat.glass, -1.985, 1.6, 0);
  for (const z of [-0.45, 0.45]) box(0.9, 0.03, 0.05, mat.trim, 1.35, 1.265, z, [0, 0, -0.052]);
  // The front: horizontal slats, two round lamps, a straight bumper.
  box(0.03, 0.26, 1.02, mat.black, 2.0, 0.98, 0);
  for (let i = 0; i < 4; i++) box(0.03, 0.022, 1.0, mat.rim, 2.015, 0.89 + i * 0.06, 0);
  for (const z of [-0.66, 0.66]) {
    add(new THREE.CylinderGeometry(0.115, 0.125, 0.06, 20), mat.trim, 2.0, 0.98, z, [0, 0, Math.PI / 2]);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 20), mat.lamp, 2.012, 0.98, z, [0, 0, Math.PI / 2]);
    box(0.03, 0.13, 0.09, mat.tail, -2.0, 1.02, z * 1.1);
  }
  box(0.16, 0.17, 1.8, mat.trim, 2.07, 0.7, 0);
  box(0.14, 0.15, 1.8, mat.trim, -2.06, 0.7, 0);
  for (const z of [-0.5, 0.5]) add(new THREE.TorusGeometry(0.055, 0.018, 6, 14), mat.steel, 2.17, 0.68, z, [0, Math.PI / 2, 0]);
  if (rack) {
    for (const z of [-0.68, 0.68]) box(2.1, 0.035, 0.035, mat.trim, -0.72, 2.02, z);
    for (const x of [-1.7, -1.05, -0.4, 0.26]) box(0.035, 0.035, 1.4, mat.trim, x, 2.0, 0);
    for (const x of [-1.7, 0.26]) for (const z of [-0.66, 0.66]) box(0.03, 0.12, 0.03, mat.trim, x, 1.94, z);
    const roll = new THREE.CapsuleGeometry(0.15, 0.85, 4, 10);
    add(roll, mat.canvas, -1.42, 2.16, 0, [Math.PI / 2, 0, 0]);
    add(roll.clone(), mat.canvas, -1.1, 2.15, 0.05, [Math.PI / 2, 0, 0]);
    box(0.62, 0.24, 0.8, std('#5f6a4a', 0.9), -0.5, 2.14, 0);
    for (const x of [-1.42, -1.1, -0.65, -0.35]) box(0.03, 0.34, 1.3, mat.trim, x, 2.15, 0).scale.set(1, 0.09, 1);
  }
  if (spare) {
    const w = createWheel(mat);
    w.rotation.y = -Math.PI / 2;
    w.position.set(-2.16, 1.12, 0.1);
    shell.add(w);
  }
  bake(shell);

  // ---------- Under the car ----------
  const parts = new Map();
  const hits = [];
  if (under) buildUnder({ chassis, mat, dirt, parts, hits, skid });

  // ---------- Wheels ----------
  const wheels = {};
  for (const [id, x, side] of [['fl', WHEEL.fx, 1], ['fr', WHEEL.fx, -1], ['rl', WHEEL.rx, 1], ['rr', WHEEL.rx, -1]]) {
    const w = createWheel(mat);
    w.position.set(x, WHEEL.r, side * WHEEL.z);
    if (side < 0) w.rotation.y = Math.PI;
    w.userData.keep = true;
    group.add(w);
    wheels[id] = w;
  }
  return { group, chassis, shell, wheels, parts, hits, mat };
}

/** A straight round bar between two points. */
function bar(a, b, r, material, segments = 12) {
  const p = new THREE.Vector3(...a);
  const q = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), segments), material);
  m.position.lerpVectors(p, q, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
  return m;
}

function buildUnder({ chassis, mat, dirt, parts, hits, skid }) {
  const metal = (color, metalness = 0.35, roughness = 0.62) => std(color, roughness, metalness, { map: dirt });
  const under = new THREE.Group();
  under.userData.keep = true;
  chassis.add(under);
  const still = new THREE.Group();
  still.userData.keep = true;
  under.add(still);
  const put = (parent, geometry, material, x, y, z, rot) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const cube = (parent, sx, sy, sz, material, x, y, z, rot) => put(parent, new THREE.BoxGeometry(sx, sy, sz), material, x, y, z, rot);

  // The floor, the two rails and the cross bars: background, dark and dusty.
  cube(still, 3.8, 0.03, 1.55, metal('#5b5348', 0.05, 0.95), 0, 0.735, 0);
  for (const z of [-0.44, 0.44]) cube(still, 3.85, 0.11, 0.075, mat.frame, 0, 0.665, z);
  for (const x of [-1.86, -0.62, 0.62, 1.78]) cube(still, 0.09, 0.07, 0.86, mat.frame, x, 0.69, 0);
  // Leaf springs, axle tubes, the steering rod.
  const spring = metal('#3c3935', 0.3, 0.8);
  for (const x of [WHEEL.fx, WHEEL.rx]) {
    for (const z of [-0.56, 0.56]) {
      cube(still, 1.0, 0.018, 0.065, spring, x, 0.5, z);
      cube(still, 0.72, 0.018, 0.065, spring, x, 0.48, z);
      cube(still, 0.42, 0.018, 0.065, spring, x, 0.46, z);
      cube(still, 0.05, 0.2, 0.05, spring, x - 0.5, 0.58, z);
      cube(still, 0.05, 0.2, 0.05, spring, x + 0.5, 0.58, z);
    }
    still.add(bar([x, 0.42, -0.68], [x, 0.42, 0.68], 0.048, metal('#4d463e', 0.3, 0.75)));
  }
  still.add(bar([1.55, 0.42, -0.62], [1.55, 0.42, 0.62], 0.02, metal('#6d675e', 0.5, 0.5)));

  /** A named part: its own material (so it can glow), and an invisible bigger shape for thin things. */
  const part = (id, color, metalness = 0.4, roughness = 0.58) => {
    const g = new THREE.Group();
    g.userData = { part: id, keep: true };
    const material = metal(color, metalness, roughness);
    g.userData.material = material;
    under.add(g);
    parts.set(id, g);
    hits.push(g);
    return { g, material };
  };
  const ghost = new THREE.MeshBasicMaterial({ visible: false });

  // The engine with its oil pan: wide, ribbed, a drain plug.
  {
    const { g, material } = part('engine', '#3b3d40', 0.45, 0.6);
    cube(g, 0.78, 0.18, 0.46, material, 1.02, 0.66, -0.02);
    cube(g, 0.56, 0.12, 0.34, material, 0.94, 0.56, -0.02);
    for (let i = 0; i < 5; i++) cube(g, 0.018, 0.13, 0.36, material, 0.74 + i * 0.1, 0.56, -0.02);
    put(g, new THREE.CylinderGeometry(0.024, 0.024, 0.03, 6), mat.nut, 0.76, 0.49, 0.06);
    put(g, new THREE.CylinderGeometry(0.055, 0.055, 0.13, 14), std('#c9c4b4', 0.6, 0.1), 1.26, 0.55, -0.2);
  }
  // The gearbox: narrows towards the back.
  {
    const { g, material } = part('gearbox', '#9a9ca0', 0.5, 0.5);
    const cone = new THREE.CylinderGeometry(0.13, 0.215, 0.5, 8);
    put(g, cone, material, 0.36, 0.62, -0.02, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 4; i++) put(g, new THREE.CylinderGeometry(0.2 - i * 0.022, 0.2 - i * 0.022, 0.016, 8), material, 0.54 - i * 0.11, 0.62, -0.02, [0, 0, Math.PI / 2]);
  }
  // The transfer case with the centre differential: a chunky box with a round belly, two outputs.
  {
    const { g, material } = part('center', '#b4b2a8', 0.45, 0.55);
    cube(g, 0.27, 0.2, 0.46, material, -0.03, 0.61, 0.09);
    put(g, new THREE.CylinderGeometry(0.135, 0.135, 0.3, 20), material, -0.03, 0.56, 0.05, [0, 0, Math.PI / 2]);
    put(g, new THREE.CylinderGeometry(0.155, 0.155, 0.035, 20), material, -0.03, 0.56, 0.05, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(g, new THREE.CylinderGeometry(0.011, 0.011, 0.055, 6), mat.nut, -0.03, 0.56 + Math.sin(a) * 0.14, 0.05 + Math.cos(a) * 0.14, [0, 0, Math.PI / 2]);
    }
    put(g, new THREE.CylinderGeometry(0.055, 0.065, 0.07, 14), material, 0.14, 0.55, 0.25, [0, 0, Math.PI / 2]);
    put(g, new THREE.CylinderGeometry(0.055, 0.065, 0.07, 14), material, -0.2, 0.56, 0.05, [0, 0, Math.PI / 2]);
  }
  const shaft = (id, a, b) => {
    const { g, material } = part(id, '#6f6a62', 0.55, 0.5);
    g.add(bar(a, b, 0.032, material));
    const dir = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    for (const p of [a, b]) {
      const joint = put(g, new THREE.CylinderGeometry(0.058, 0.058, 0.045, 12), material, ...p);
      joint.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const cross = put(g, new THREE.BoxGeometry(0.03, 0.11, 0.03), mat.nut, ...p);
      cross.position.addScaledVector(dir, p === a ? 0.05 : -0.05);
    }
    const mid = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), 0.35);
    const sleeve = put(g, new THREE.CylinderGeometry(0.043, 0.043, 0.16, 12), material, mid.x, mid.y, mid.z);
    sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(bar(a, b, 0.09, ghost, 6));
  };
  shaft('frontshaft', [0.2, 0.545, 0.25], [1.12, 0.45, 0.3]);
  shaft('rearshaft', [-0.26, 0.55, 0.05], [-1.1, 0.45, 0.0]);
  const diff = (id, x, z, face) => {
    const { g, material } = part(id, '#6a5a49', 0.35, 0.65);
    const ball = put(g, new THREE.SphereGeometry(0.175, 20, 14), material, x, 0.42, z);
    ball.scale.set(1, 0.92, 0.92);
    put(g, new THREE.CylinderGeometry(0.135, 0.15, 0.05, 18), material, x + face * 0.15, 0.42, z, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(g, new THREE.CylinderGeometry(0.011, 0.011, 0.03, 6), mat.nut, x + face * 0.18, 0.42 + Math.sin(a) * 0.115, z + Math.cos(a) * 0.115, [0, 0, Math.PI / 2]);
    }
    put(g, new THREE.CylinderGeometry(0.06, 0.09, 0.12, 14), material, x - face * 0.17, 0.435, z, [0, 0, Math.PI / 2]);
  };
  diff('frontdiff', WHEEL.fx, 0.3, 1);
  diff('reardiff', WHEEL.rx, 0, -1);
  // The fuel tank with two straps.
  {
    const { g, material } = part('tank', '#34373a', 0.05, 0.75);
    cube(g, 0.66, 0.17, 0.3, material, -0.68, 0.615, -0.25);
    for (const x of [-0.86, -0.5]) cube(g, 0.045, 0.185, 0.315, mat.frame, x, 0.612, -0.25);
  }
  // The exhaust: a bent pipe and a muffler.
  {
    const { g, material } = part('exhaust', '#8a7460', 0.5, 0.55);
    const path = new THREE.CatmullRomCurve3([[1.0, 0.6, -0.31], [0.5, 0.56, -0.34], [0.05, 0.56, -0.33], [-0.2, 0.58, -0.1], [-0.36, 0.58, 0.22], [-0.62, 0.57, 0.28], [-1.05, 0.62, 0.29], [-1.5, 0.64, 0.3], [-2.02, 0.56, 0.34]].map((p) => new THREE.Vector3(...p)));
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(path, 50, 0.03, 8), material);
    pipe.castShadow = true;
    g.add(pipe);
    const muffler = put(g, new THREE.CylinderGeometry(0.09, 0.09, 0.42, 16), material, -0.78, 0.59, 0.285, [0, 0, Math.PI / 2]);
    muffler.scale.z = 0.8;
  }
  if (skid) {
    const plate = cube(still, 0.95, 0.018, 0.62, metal('#77736a', 0.5, 0.5), 0.98, 0.475, -0.02, [0, 0, 0.05]);
    plate.userData.skid = true;
  }
  bake(still);
}

/** Faint colours of the sheet on the parts (for whoever studied it), or none. `strength` 0..1. */
export function tintParts(jeep, strength) {
  for (const [id, g] of jeep.parts) {
    const m = g.userData.material;
    m.emissive.set(PARTS[id].color);
    m.emissiveIntensity = strength;
    g.userData.glow = strength;
  }
}

/** Outline-like glow for one part. */
export function glowPart(jeep, id, color, strength = 0.9) {
  const g = jeep.parts.get(id);
  if (!g) return;
  g.userData.material.emissive.set(color);
  g.userData.material.emissiveIntensity = strength;
}
