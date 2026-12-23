import { clamp, lerp } from './kit.js';

// The short drill that the video and the editing tasks film: two people put up a mast in 25 seconds. Everything is drawn on
// a canvas from one clock, so any moment can be shown again from any size (wide, medium, close) and from both sides of the
// line between the two people.

export const DRILL_SECONDS = 25;
export const PHASES = [
  { from: 0, to: 5, name: 'מביאים את התורן' },
  { from: 5, to: 13, name: 'מרימים יחד' },
  { from: 13, to: 18, name: 'קושרים את החבל' },
  { from: 18, to: 21, name: 'מבט למעלה' },
  { from: 21, to: 25, name: 'הדגל נפתח' },
];
export const SIZES = { wide: 'רחב', medium: 'בינוני', close: 'תקריב' };
/** Somebody walks right in front of the lens on side A. */
export const PASSER = { from: 8.4, to: 10.2 };

const W = 1000;
const H = 562;
const GROUND = 446;
const BASE = 520;
const MAST = 330;
const TAU = Math.PI * 2;
const ease = (t) => t * t * (3 - 2 * t);
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));
const paths = new Map();
const path = (d) => {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
};

const A = { skin: '#b97c55', shade: '#7c4a2e', hair: '#1f1511', shirt: '#6f7a48', dark: '#525b33', cap: '#c9b27c', style: 'cap' };
const B = { skin: '#e2ad86', shade: '#a96b47', hair: '#6b3a1f', shirt: '#7d8854', dark: '#5c653a', style: 'tail' };

// ---------- One person: hips, shoulders and two-bone arms and legs ----------

function joint(ax, ay, bx, by, l1, l2, bend) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.min(Math.hypot(dx, dy) || 0.01, l1 + l2 - 0.5);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const base = Math.atan2(dy, dx) + a * bend;
  return [ax + Math.cos(base) * l1, ay + Math.sin(base) * l1];
}

function limb(ctx, points, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.stroke();
}

/**
 * dir: 1 looks right, -1 looks left. hands / feet: world points. lean: angle of the back. look: where the head turns (up is
 * negative). hip: height of the hips over the ground.
 */
function soldier(ctx, p, { x, dir, hands, feet, lean = 0, look = 0, hip = 84 }) {
  const hx = x;
  const hy = GROUND - hip;
  const sx = hx + Math.sin(lean) * 62 * dir;
  const sy = hy - Math.cos(lean) * 62;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const leg = (f, colour) => {
    const [kx, ky] = joint(hx, hy, f[0], f[1] - 6, 42, 44, -dir);
    limb(ctx, [[hx, hy], [kx, ky], [f[0], f[1] - 8]], 19, colour);
    ctx.fillStyle = '#2b2119';
    ctx.beginPath();
    ctx.ellipse(f[0] + 5 * dir, f[1] - 5, 13, 7, 0, 0, TAU);
    ctx.fill();
  };
  const arm = (h, colour) => {
    const [ex, ey] = joint(sx, sy + 6, h[0], h[1], 33, 34, dir);
    limb(ctx, [[sx, sy + 6], [ex, ey], [lerp(ex, h[0], 0.85), lerp(ey, h[1], 0.85)]], 14, colour);
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(h[0], h[1], 7.5, 0, TAU);
    ctx.fill();
  };
  arm(hands[1], p.dark);
  leg(feet[1], '#454c2b');
  // Back and belt.
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(lean * dir);
  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.roundRect(-17, -72, 34, 80, 13);
  ctx.fill();
  ctx.fillStyle = p.dark;
  ctx.fillRect(-17, -6, 34, 7);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(dir > 0 ? -17 : 5, -60, 12, 54);
  ctx.globalAlpha = 1;
  ctx.restore();
  leg(feet[0], '#565e36');
  // Head.
  ctx.save();
  ctx.translate(sx + 2 * dir, sy - 24);
  ctx.scale(dir, 1);
  ctx.rotate(look);
  if (p.style === 'tail') {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.ellipse(-18, 6, 7, 17, 0.35, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = p.shade;
  ctx.fillRect(-6, 8, 11, 14);
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(1, 0, 15, 17.5, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16, 2, 3.4, 3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(8.5, -2.5, 3.6, 2.8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1b120d';
  ctx.beginPath();
  ctx.arc(9.6, -2.5, 1.9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = p.hair;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4.5, -7.5);
  ctx.quadraticCurveTo(8.5, -10, 13, -7.5);
  ctx.stroke();
  ctx.strokeStyle = p.shade;
  ctx.beginPath();
  ctx.moveTo(6, 9.5);
  ctx.quadraticCurveTo(10, 11.5, 13, 8.8);
  ctx.stroke();
  ctx.fillStyle = p.shade;
  ctx.beginPath();
  ctx.ellipse(-5, 1, 2.8, 4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(-1, -4, 17, Math.PI * 0.93, Math.PI * 1.86);
  ctx.quadraticCurveTo(2, -8, -6, -6);
  ctx.quadraticCurveTo(-9, 4, -13, 8);
  ctx.closePath();
  ctx.fill();
  if (p.style === 'cap') {
    ctx.fillStyle = p.cap;
    ctx.beginPath();
    ctx.arc(-0.5, -7, 17, Math.PI, TAU);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(8, -9.5, 20, 5, 2.5);
    ctx.fill();
  }
  ctx.restore();
  arm(hands[0], p.shirt);
}

// ---------- What stands where at time t ----------

function stage(t) {
  const angle = lerp(0.05, Math.PI / 2, span(t, 5, 12.6));
  const carry = 1 - span(t, 4.1, 5);
  const walk = clamp(t / 4.2);
  const ax = lerp(-160, 322, walk);
  const bx = lerp(110, 748, walk);
  const top = (d) => [BASE + Math.cos(angle) * d, GROUND - 4 - Math.sin(angle) * d];
  const step = (x0, phase) => {
    const s = Math.sin(t * 7 + phase);
    return [x0 + s * 24, GROUND - Math.max(0, Math.cos(t * 7 + phase)) * 9];
  };
  const mast = carry > 0
    ? { from: [lerp(BASE, ax + 6, carry), GROUND - lerp(4, 158, carry)], to: [lerp(BASE + MAST, bx + 60, carry), GROUND - lerp(20, 160, carry)] }
    : { from: [BASE, GROUND - 4], to: top(MAST) };
  let a;
  let b;
  if (t < 4.2) {
    a = { x: ax, dir: 1, hands: [[ax + 14, GROUND - 156], [ax + 26, GROUND - 156]], feet: [step(ax, 0), step(ax, Math.PI)] };
    b = { x: bx, dir: 1, hands: [[bx + 14, GROUND - 158], [bx + 26, GROUND - 158]], feet: [step(bx, 1.2), step(bx, 1.2 + Math.PI)] };
  } else if (t < 5) {
    const k = span(t, 4.2, 5);
    a = { x: 322, dir: 1, lean: 0.5 * k, hands: [[lerp(336, 372, k), GROUND - lerp(156, 70, k)], [lerp(348, 384, k), GROUND - lerp(156, 70, k)]], feet: [[312, GROUND], [340, GROUND]] };
    b = { x: 748, dir: lerp(1, -1, k) > 0 ? 1 : -1, lean: 0.8 * k, hip: lerp(84, 70, k), hands: [[lerp(762, 726, k), GROUND - lerp(158, 30, k)], [lerp(774, 716, k), GROUND - lerp(158, 30, k)]], feet: [[742, GROUND], [772, GROUND]] };
  } else if (t < 13) {
    const k = span(t, 5, 12.6);
    const grip = top(lerp(220, 118, k));
    const bxx = grip[0] + lerp(20, 44, k);
    const pull = Math.sin(t * 5) * 5;
    a = { x: 300 - k * 10, dir: 1, lean: -0.32 - Math.sin(t * 5) * 0.03, hands: [[352 + pull, GROUND - 104], [336 + pull, GROUND - 98]], feet: [[330, GROUND], [274, GROUND]] };
    b = { x: bxx, dir: -1, lean: lerp(0.85, 0.12, k), hip: lerp(66, 84, k), look: lerp(0.1, -0.35, k), hands: [[grip[0], grip[1]], [grip[0] + Math.cos(angle) * 22, grip[1] - Math.sin(angle) * 22]], feet: [step(bxx + 6, 0), step(bxx + 26, Math.PI)] };
  } else if (t < 18) {
    const tie = Math.sin(t * 9) * 5;
    a = { x: 478, dir: 1, look: -0.3, hands: [[BASE - 4, GROUND - 146], [BASE - 4, GROUND - 118]], feet: [[486, GROUND], [462, GROUND]] };
    b = { x: 772, dir: -1, lean: 0.55, hip: 44, look: 0.25, hands: [[712 + tie, GROUND - 26], [724 - tie, GROUND - 34]], feet: [[742, GROUND], [806, GROUND - 2]] };
  } else {
    const k = span(t, 18.4, 19.6);
    const up = span(t, 21, 21.8);
    a = { x: lerp(478, 452, k), dir: 1, look: -0.45, hands: [[lerp(BASE - 4, 484, k), GROUND - lerp(146, 88, k) - up * 118], [lerp(BASE - 4, 470, k), GROUND - lerp(118, 84, k)]], feet: [[lerp(486, 462, k), GROUND], [lerp(462, 440, k), GROUND]] };
    b = { x: lerp(772, 690, k), dir: -1, lean: lerp(0.55, 0, k), hip: lerp(44, 84, k), look: lerp(0.25, -0.45, k), hands: [[lerp(712, 660, k), GROUND - lerp(26, 88, k) - up * 118], [lerp(724, 700, k), GROUND - lerp(34, 84, k)]], feet: [[lerp(742, 680, k), GROUND], [lerp(806, 702, k), GROUND]] };
  }
  return { a, b, mast, angle, up: span(t, 21, 22.6) };
}

function flag(ctx, x, y, open, t) {
  if (open <= 0) return;
  const w = 104 * open;
  ctx.fillStyle = '#d9482b';
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i <= 10; i++) ctx.lineTo(x + (w * i) / 10, y + Math.sin(i * 0.8 - t * 6) * 5 * (i / 10));
  for (let i = 10; i >= 0; i--) ctx.lineTo(x + (w * i) / 10, y + 58 * Math.min(1, open * 1.4) + Math.sin(i * 0.8 - t * 6) * 5 * (i / 10));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(x + w * 0.46, y + 29, 13 * open, 0, TAU);
  ctx.fill();
}

function props(ctx, s, t) {
  const { mast } = s;
  ctx.lineCap = 'round';
  // The rope: first it pulls, then it is tied to the peg.
  ctx.strokeStyle = '#d8b77a';
  ctx.lineWidth = 3.4;
  if (t >= 5) {
    ctx.beginPath();
    ctx.moveTo(...mast.to);
    if (t < 13) ctx.lineTo(s.a.hands[0][0], s.a.hands[0][1]);
    else ctx.lineTo(262, GROUND - 6);
    ctx.stroke();
  }
  if (t >= 13) {
    ctx.beginPath();
    ctx.moveTo(...mast.to);
    ctx.quadraticCurveTo(lerp(660, 624, span(t, 13, 17)), GROUND - lerp(90, 160, span(t, 13, 17)), 716, GROUND - 16);
    ctx.stroke();
  }
  ctx.strokeStyle = '#59636b';
  ctx.lineWidth = 7;
  for (const x of [262, 716]) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND + 4);
    ctx.lineTo(x + (x < 500 ? -5 : 5), GROUND - 22);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e8e3d4';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(...mast.from);
  ctx.lineTo(...mast.to);
  ctx.stroke();
  ctx.strokeStyle = '#a39d8b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mast.from[0] + 3, mast.from[1]);
  ctx.lineTo(mast.to[0] + 3, mast.to[1]);
  ctx.stroke();
  ctx.fillStyle = '#d9482b';
  ctx.beginPath();
  ctx.arc(mast.to[0], mast.to[1], 7, 0, TAU);
  ctx.fill();
  flag(ctx, mast.to[0] + 5, mast.to[1] + 6, s.up, t);
}

// ---------- The two backgrounds ----------

function sky(ctx, top, bottom) {
  const g = ctx.createLinearGradient(0, -200, 0, GROUND);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(-900, -600, 2800, 600 + GROUND);
}

/** Side A: the hills and the fence, with a low sun. */
function hills(ctx) {
  sky(ctx, '#5c9cc0', '#ffe2ae');
  const sun = ctx.createRadialGradient(250, 270, 6, 250, 270, 190);
  sun.addColorStop(0, '#fffbe4');
  sun.addColorStop(0.16, 'rgba(255,240,190,.95)');
  sun.addColorStop(1, 'rgba(255,226,174,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(40, 60, 420, 420);
  ctx.fillStyle = '#a3ad97';
  ctx.fill(path('M-900 330C-600 250-400 320-200 300S100 230 300 290s300-30 460-14 220 60 420 10 300 10 720 40V450H-900z'));
  ctx.fillStyle = '#7d8f6b';
  ctx.fill(path('M-900 372C-500 310-300 380-60 352s260 20 420-8 280-30 440 0 260 30 460 0 300 10 640 20V450H-900z'));
  ctx.strokeStyle = '#6d6048';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = -880; x < 1900; x += 92) {
    ctx.moveTo(x, GROUND - 4);
    ctx.lineTo(x, GROUND - 58);
  }
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const y of [18, 34, 50]) {
    ctx.moveTo(-900, GROUND - y);
    ctx.lineTo(1900, GROUND - y);
  }
  ctx.stroke();
}

/** Side B: the tents and the water tower. */
function tents(ctx) {
  sky(ctx, '#6aa7c8', '#e3efe8');
  ctx.fillStyle = '#58734f';
  for (const [x, h] of [[-120, 190], [-40, 230], [40, 200], [690, 210], [780, 250], [870, 205], [960, 235]]) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND - h * 0.62, 48, h * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(x - 6, GROUND - h * 0.4, 12, h * 0.4);
  }
  ctx.strokeStyle = '#67747c';
  ctx.lineWidth = 7;
  ctx.stroke(path('M560 446l16-190M660 446l-16-190M566 370h88M572 310h76'));
  ctx.fillStyle = '#94a3ab';
  ctx.fillRect(560, 196, 100, 64);
  ctx.fillStyle = '#76848c';
  ctx.fill(path('M550 198l60-34 60 34z'));
  for (const x of [-60, 170, 400]) {
    ctx.fillStyle = '#b8a878';
    ctx.fill(path(`M${x} ${GROUND}l26-116h150l26 116z`));
    ctx.fillStyle = '#9a8a5c';
    ctx.fill(path(`M${x + 26} ${GROUND - 116}l74-40 76 40z`));
    ctx.fillStyle = '#574b30';
    ctx.fill(path(`M${x + 78} ${GROUND}l12-86h24l12 86z`));
  }
}

function ground(ctx, side) {
  const g = ctx.createLinearGradient(0, GROUND - 6, 0, H);
  g.addColorStop(0, side === 'a' ? '#dcb97c' : '#cdb284');
  g.addColorStop(1, side === 'a' ? '#a67b45' : '#967a4d');
  ctx.fillStyle = g;
  ctx.fillRect(-900, GROUND - 6, 2800, 900);
  ctx.fillStyle = 'rgba(90,60,25,.25)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.ellipse(-860 + ((i * 337) % 2700), GROUND + 16 + ((i * 53) % 96), 12 + (i % 5) * 4, 3, 0, 0, TAU);
    ctx.fill();
  }
}

/** The board with the map that somebody left in the picture. */
function mapBoard(ctx) {
  ctx.save();
  ctx.translate(716, 196);
  ctx.rotate(0.03);
  ctx.fillStyle = '#6b4e2e';
  ctx.fillRect(-12, -12, 250, 214);
  ctx.fillRect(20, 200, 14, 160);
  ctx.fillRect(196, 200, 14, 160);
  ctx.fillStyle = '#f0ead2';
  ctx.fillRect(0, 0, 226, 190);
  ctx.fillStyle = '#cfdcae';
  ctx.fill(path('M0 0h96c12 38-18 60-6 96S20 160 0 154z'));
  ctx.fill(path('M226 40c-36 6-54 30-40 60s-30 40-24 90h64z'));
  ctx.strokeStyle = '#b08a5a';
  ctx.lineWidth = 2;
  for (const [x, y, r] of [[52, 66, 40], [52, 66, 26], [52, 66, 12], [168, 46, 34], [168, 46, 18]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c4271a';
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 7]);
  ctx.stroke(path('M34 158l44-30 40 12 46-46'));
  ctx.setLineDash([]);
  ctx.stroke(path('M176 82a12 12 0 1 0 .1 0M28 150l12 14M40 150l-12 14'));
  ctx.restore();
}

// ---------- Close-ups are drawn on their own ----------

function ropeStroke(ctx, d, width = 30) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#8f6a33';
  ctx.lineWidth = width + 6;
  ctx.stroke(d);
  ctx.strokeStyle = '#d8b77a';
  ctx.lineWidth = width;
  ctx.stroke(d);
  ctx.strokeStyle = 'rgba(143,106,51,.65)';
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  ctx.setLineDash([4, 13]);
  ctx.stroke(d);
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
}

/** One hand: sleeve, palm, four fingers round the rope, thumb. (x, y) is where it holds; flip mirrors it. */
function hand(ctx, x, y, angle, flip, p) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = p.dark;
  ctx.lineWidth = 118;
  ctx.beginPath();
  ctx.moveTo(190, 86);
  ctx.lineTo(420, 210);
  ctx.stroke();
  ctx.strokeStyle = p.shirt;
  ctx.lineWidth = 102;
  ctx.stroke();
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 66;
  ctx.beginPath();
  ctx.moveTo(74, 24);
  ctx.lineTo(168, 74);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(58, 18, 62, 50, 0.5, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const fy = -34 + i * 24;
    ctx.strokeStyle = p.shade;
    ctx.lineWidth = 27;
    ctx.beginPath();
    ctx.moveTo(38, fy + 8);
    ctx.quadraticCurveTo(-14, fy - 8, -30, fy + 16);
    ctx.stroke();
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 22;
    ctx.stroke();
  }
  ctx.strokeStyle = p.shade;
  ctx.lineWidth = 31;
  ctx.beginPath();
  ctx.moveTo(62, 44);
  ctx.quadraticCurveTo(26, 78, -8, 66);
  ctx.stroke();
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 25;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath();
  ctx.ellipse(-8, 64, 9, 6, 0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function closeHands(ctx, t, side) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, side === 'a' ? '#caa468' : '#b99c6c');
  g.addColorStop(1, '#7f5c30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(80,52,20,.28)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 211) % W, 40 + ((i * 97) % 500), 34 + (i % 4) * 16, 9, 0, 0, TAU);
    ctx.fill();
  }
  const k = clamp((t - 13) / 4.4);
  const tight = ease(clamp((k - 0.62) / 0.3));
  const wiggle = Math.sin(t * 6) * (1 - tight) * 12;
  // The peg.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3c454c';
  ctx.lineWidth = 50;
  ctx.beginPath();
  ctx.moveTo(500, 520);
  ctx.lineTo(512, 150);
  ctx.stroke();
  ctx.strokeStyle = '#7f8c95';
  ctx.lineWidth = 34;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.45)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(494, 500);
  ctx.lineTo(502, 160);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,38,12,.5)';
  ctx.beginPath();
  ctx.ellipse(500, 516, 92, 20, 0, 0, TAU);
  ctx.fill();
  // The rope: a wide loop that closes into a knot.
  const r = lerp(120, 38, ease(clamp(k / 0.66)));
  const pull = tight * 46;
  const lx = 330 - pull + wiggle;
  const rx = 690 + pull - wiggle;
  ropeStroke(ctx, new Path2D(`M-40 60C120 120 200 210 ${lx} 300S440 372 508 340`));
  ropeStroke(ctx, new Path2D(`M508 340C${508 + r * 1.6} ${330 - r * 1.5} ${508 - r * 1.9} ${318 - r * 1.5} 500 342`));
  ropeStroke(ctx, new Path2D(`M500 342C560 392 620 360 ${rx} 306S${rx + 70} 380 ${rx + 40} 470`));
  if (tight > 0.1) {
    ropeStroke(ctx, new Path2D('M468 318c30-26 66-22 80 4M470 352c26 24 62 22 78-2'), 26);
  }
  hand(ctx, lx, 302, 0.1, -1, B);
  hand(ctx, rx, 306, 0.1, 1, B);
}

function closeFace(ctx, t, side, who) {
  const p = who === 'a' ? A : B;
  ctx.save();
  ctx.filter = 'blur(7px)';
  ctx.save();
  ctx.translate(-500, -330);
  ctx.scale(2, 2);
  (side === 'a' ? hills : tents)(ctx);
  ctx.restore();
  ctx.restore();
  // The look: down at the work, and then up at the mast.
  const up = span(t, 19, 19.7);
  const gx = lerp(-6, 9, up);
  const gy = lerp(9, -10, up);
  const tilt = lerp(0.05, -0.07, up);
  ctx.save();
  ctx.translate(500, 330);
  if (side === 'b') ctx.scale(-1, 1);
  ctx.rotate(tilt);
  ctx.lineCap = 'round';
  ctx.fillStyle = p.shirt;
  ctx.fill(path('M-330 330c10-110 90-150 190-164h280c100 14 180 54 190 164z'));
  ctx.fillStyle = p.dark;
  ctx.fill(path('M-150 168L0 280l150-112 40 24L40 320H-40L-190 192z'));
  if (p.style === 'tail') {
    ctx.fillStyle = p.hair;
    ctx.fill(path('M-120-90c-90 40-110 190-60 300 40-30 70-120 76-210z'));
  }
  ctx.fillStyle = p.shade;
  ctx.fill(path('M-64 80H64v110c-30 52-98 52-128 0z'));
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(-134, -14, 20, 36, 0, 0, TAU);
  ctx.ellipse(134, -14, 20, 36, 0, 0, TAU);
  ctx.fill();
  ctx.fill(path('M-132-40c0-110 56-168 132-168s132 58 132 168c0 80-26 142-62 178-24 22-44 32-70 32s-46-10-70-32c-36-36-62-98-62-178z'));
  ctx.fillStyle = p.shade;
  ctx.globalAlpha = 0.22;
  ctx.fill(path('M40-204c56 14 92 70 92 164 0 80-26 142-62 178-24 22-44 32-70 32 50-40 78-110 78-194 0-80-14-140-38-180z'));
  ctx.globalAlpha = 1;
  // Eyes.
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.fill(path(sgn < 0 ? 'M-92-26c12-24 56-26 70 0-16 20-54 20-70 0z' : 'M92-26c-12-24-56-26-70 0 16 20 54 20 70 0z'));
    ctx.save();
    ctx.clip(path(sgn < 0 ? 'M-92-26c12-24 56-26 70 0-16 20-54 20-70 0z' : 'M92-26c-12-24-56-26-70 0 16 20 54 20 70 0z'));
    ctx.fillStyle = '#5a3a20';
    ctx.beginPath();
    ctx.arc(57 * sgn + gx, -27 + gy, 16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#120b07';
    ctx.beginPath();
    ctx.arc(57 * sgn + gx, -27 + gy, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(57 * sgn + gx - 6, -33 + gy, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#24160f';
  ctx.lineWidth = 7;
  ctx.stroke(path('M-96-28c14-30 62-32 78-2M96-28c-14-30-62-32-78-2'));
  ctx.strokeStyle = p.hair;
  ctx.lineWidth = 14;
  ctx.save();
  ctx.translate(0, -up * 9);
  ctx.stroke(path('M-104-66c24-22 58-22 82-8M104-66c-24-22-58-22-82-8'));
  ctx.restore();
  ctx.strokeStyle = p.shade;
  ctx.lineWidth = 8;
  ctx.stroke(path('M4-22c-6 36-26 58-14 72 10 10 26 8 34 0'));
  ctx.fillStyle = '#a34a3b';
  ctx.fill(path('M-46 98c18-12 34-10 46-4 12-6 28-8 46 4-14 26-30 32-46 32s-32-6-46-32z'));
  ctx.strokeStyle = '#742c24';
  ctx.lineWidth = 5;
  ctx.stroke(path(up > 0.5 ? 'M-48 96c30 18 66 18 96 0' : 'M-46 98c30 8 62 8 92 0'));
  // Hair.
  ctx.fillStyle = p.hair;
  ctx.fill(path('M-142-26c-24-140 40-206 142-206s166 66 142 206c-14-62-38-108-68-134-70 34-150 26-178 8-20 26-32 74-38 126z'));
  if (p.style === 'cap') {
    ctx.fillStyle = p.cap;
    ctx.fill(path('M-146-94c0-104 62-150 146-150s146 46 146 150c-90-26-202-26-292 0z'));
    ctx.fill(path('M-150-96c96-34 204-34 300 0 10 14-4 26-18 22-88-24-176-24-264 0-14 4-28-8-18-22z'));
  }
  ctx.restore();
}

/** The camera was forgotten on: boots, dust and a swinging horizon. */
function boots(ctx, u) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(Math.sin(u * 3.2) * 0.16 - 0.1);
  ctx.translate(-W / 2, -H / 2 + Math.sin(u * 6) * 22);
  ctx.fillStyle = '#b08c56';
  ctx.fillRect(-300, -300, 1700, 1300);
  ctx.fillStyle = 'rgba(90,60,25,.3)';
  for (let i = 0; i < 30; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 211) % 1100, (i * 131) % 700, 40, 11, 0, 0, TAU);
    ctx.fill();
  }
  for (const [x, s] of [[310, 1], [620, -1]]) {
    const y = 330 + Math.sin(u * 6 + s) * 26;
    ctx.fillStyle = '#5c653a';
    ctx.fillRect(x - 58, y - 420, 124, 300);
    ctx.fillStyle = '#2f241b';
    ctx.beginPath();
    ctx.roundRect(x - 70, y - 170, 148, 300, 62);
    ctx.fill();
    ctx.strokeStyle = '#8a7a60';
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      ctx.moveTo(x - 40, y - 130 + k * 38);
      ctx.lineTo(x + 46, y - 116 + k * 38);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Somebody's back, out of focus, right in front of the lens. */
function passer(ctx, t) {
  const k = (t - PASSER.from) / (PASSER.to - PASSER.from);
  if (k < 0 || k > 1) return;
  const x = lerp(-360, 1360, k);
  ctx.save();
  ctx.filter = 'blur(9px)';
  ctx.fillStyle = '#3a4129';
  ctx.beginPath();
  ctx.roundRect(x - 210, 190, 420, 560, 130);
  ctx.fill();
  ctx.fillStyle = '#241a13';
  ctx.beginPath();
  ctx.ellipse(x, 120, 104, 124, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---------- One frame ----------

/**
 * Draws the drill on a canvas. view: { t, size: 'wide' | 'medium' | 'close', side: 'a' | 'b', shake (0..1), map, junk,
 * clean (nobody walks in front of the lens) }.
 */
export function drawDrill(canvas, view) {
  const ctx = canvas.getContext('2d');
  const { t, size = 'wide', side = 'a', shake = 0, map = false, junk = false, clean = false } = view;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  if (junk) return boots(ctx, t);
  ctx.save();
  if (shake) {
    ctx.translate(500 + Math.sin(t * 31) * 26 * shake, 281 + Math.cos(t * 27) * 22 * shake);
    ctx.rotate(Math.sin(t * 23) * 0.045 * shake);
    ctx.scale(1 + 0.09 * shake, 1 + 0.09 * shake);
    ctx.translate(-500, -281);
  }
  if (size === 'close') {
    if (t >= 13 && t < 18) closeHands(ctx, t, side);
    else closeFace(ctx, t, side, t < 13 ? 'a' : 'b');
    ctx.restore();
    if (side === 'a' && !clean) passer(ctx, t);
    return;
  }
  const s = stage(t);
  if (size === 'medium') {
    const from = Math.min(s.a.x, s.b.x);
    const to = Math.max(s.a.x, s.b.x);
    let cx = clamp((from + to) / 2, 300, 700);
    if (side === 'b') cx = W - cx;
    const z = clamp(760 / (to - from + 210), 1.35, 2.1);
    ctx.translate(500, 300);
    ctx.scale(z, z);
    ctx.translate(-cx, -(GROUND - 118));
  }
  (side === 'a' ? hills : tents)(ctx);
  ground(ctx, side);
  ctx.save();
  if (side === 'b') {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = 'rgba(60,40,15,.28)';
  for (const q of [s.a, s.b]) {
    ctx.beginPath();
    ctx.ellipse(q.x + 6, GROUND + 3, 44, 7, 0, 0, TAU);
    ctx.fill();
  }
  if (t < 13) {
    props(ctx, s, t);
    soldier(ctx, A, s.a);
    soldier(ctx, B, s.b);
  } else {
    soldier(ctx, A, s.a);
    props(ctx, s, t);
    soldier(ctx, B, s.b);
  }
  ctx.restore();
  if (map) mapBoard(ctx);
  ctx.restore();
  if (side === 'a' && !clean) passer(ctx, t);
}

/** A canvas that is ready to draw on. width in CSS pixels of the picture itself (16:9). */
export function drillCanvas(width = 640, className = 'hs-canvas') {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * 9) / 16);
  canvas.className = className;
  return canvas;
}
