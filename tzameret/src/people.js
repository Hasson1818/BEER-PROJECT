// The people of the stations, drawn in SVG from the waist up. A person is a set of numbers (brows, eyes, mouth, head,
// shoulders, arms) that glide from one mood to the next, so the player sees the answer land before reading the reply.
// Local coordinates: (0, 0) is the middle of the table edge in front of the person, up is negative.

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

export function svg(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
}

const lerp = (a, b, k) => a + (b - a) * k;

// Each arm: elbow x, y and hand x, y (the right side of the picture; the left arm is given on its own).
const ARMS = {
  rest: { l: [-96, -34, -46, -4], r: [96, -34, 46, -4] },
  clasp: { l: [-92, -36, -12, -8], r: [92, -36, 14, -6] },
  cross: { l: [-86, -44, 42, -62], r: [86, -50, -40, -52] },
  open: { l: [-104, -48, -92, -2], r: [104, -48, 92, -2] },
  reach: { l: [-96, -34, -40, -4], r: [84, -30, 20, 12] },
  face: { l: [-92, -36, -30, -6], r: [78, -44, 34, -178] },
  write: { l: [-94, -34, -40, -6], r: [92, -40, 34, -2] },
  down: { l: [-92, -50, -88, 40], r: [92, -50, 88, 40] },
};

/** browIn: the inner end up (worry) or down (anger). browY: the whole brow up (-) or down (+). skew: one brow up. */
export const MOODS = {
  neutral: { lean: 0, slump: 0.1, turn: 0, tilt: 0, browIn: 0, browY: 0, skew: 0, eye: 1, gx: 0, gy: 0, mouth: 0.08, flush: 0.12, pale: 0, arms: 'rest' },
  worried: { lean: 0.15, slump: 0.45, turn: -0.1, tilt: -3, browIn: 1, browY: -0.25, skew: 0, eye: 1, gx: -0.2, gy: 0.35, mouth: -0.4, flush: 0.05, pale: 0.35, arms: 'clasp' },
  sad: { lean: 0, slump: 1, turn: 0.15, tilt: 7, browIn: 1, browY: 0.1, skew: 0, eye: 0.55, gx: 0.1, gy: 1, mouth: -0.6, flush: 0.1, pale: 0.25, arms: 'face' },
  open: { lean: 0.75, slump: 0.15, turn: 0, tilt: -4, browIn: 0.55, browY: -0.5, skew: 0, eye: 1.08, gx: 0, gy: 0, mouth: 0.18, flush: 0.25, pale: 0, arms: 'open' },
  relief: { lean: 0.35, slump: 0.3, turn: 0, tilt: -3, browIn: 0.35, browY: -0.35, skew: 0, eye: 0.82, gx: 0, gy: 0, mouth: 0.7, flush: 0.35, pale: 0, arms: 'rest' },
  closed: { lean: -0.9, slump: 0.05, turn: 0.75, tilt: 3, browIn: -0.65, browY: 0.45, skew: 0, eye: 0.72, gx: 0.9, gy: 0.15, mouth: -0.5, flush: 0.25, pale: 0, arms: 'cross' },
  angry: { lean: 0.55, slump: 0, turn: 0, tilt: 0, browIn: -1, browY: 0.7, skew: 0, eye: 1, gx: 0, gy: 0, mouth: -0.55, flush: 0.9, pale: 0, arms: 'cross' },
  tired: { lean: -0.1, slump: 0.75, turn: -0.1, tilt: -4, browIn: 0.35, browY: 0.15, skew: 0, eye: 0.5, gx: 0, gy: 0.45, mouth: -0.22, flush: 0, pale: 0.35, arms: 'rest' },
  stern: { lean: 0.65, slump: 0, turn: 0, tilt: 0, browIn: -0.4, browY: 0.15, skew: 0.35, eye: 0.92, gx: 0, gy: 0, mouth: -0.12, flush: 0.1, pale: 0, arms: 'clasp' },
  skeptic: { lean: -0.45, slump: 0, turn: 0.2, tilt: 5, browIn: -0.15, browY: 0, skew: 1, eye: 0.82, gx: 0, gy: 0, mouth: -0.2, flush: 0.1, pale: 0, arms: 'cross' },
  interest: { lean: 0.7, slump: 0, turn: 0, tilt: -4, browIn: 0.15, browY: -0.7, skew: 0, eye: 1.1, gx: 0, gy: 0, mouth: 0.2, flush: 0.2, pale: 0, arms: 'clasp' },
  warm: { lean: 0.5, slump: 0.1, turn: 0, tilt: -3, browIn: 0.2, browY: -0.35, skew: 0, eye: 0.88, gx: 0, gy: 0, mouth: 0.85, flush: 0.35, pale: 0, arms: 'rest' },
  writing: { lean: 0.2, slump: 0.35, turn: 0.05, tilt: 4, browIn: 0, browY: 0, skew: 0, eye: 0.62, gx: 0.25, gy: 1, mouth: 0.02, flush: 0.12, pale: 0, arms: 'write' },
  aside: { lean: 0, slump: 0.05, turn: 0.9, tilt: 2, browIn: -0.1, browY: -0.3, skew: 0.5, eye: 0.9, gx: 1, gy: 0, mouth: -0.15, flush: 0.12, pale: 0, arms: 'rest' },
  asideL: { lean: 0, slump: 0.05, turn: -0.9, tilt: -2, browIn: -0.1, browY: -0.3, skew: 0.5, eye: 0.9, gx: -1, gy: 0, mouth: -0.15, flush: 0.12, pale: 0, arms: 'rest' },
};

export const LOOKS = {
  eliezer: { skin: '#e3b38f', shade: '#c98f69', hair: '#e9e6e0', hairStyle: 'elder', brow: '#d8d4cc', clothes: 'cardigan', color: '#5d6f52', dark: '#47563f', inner: '#e8e2d2', glasses: true, wrinkles: true },
  lior: { skin: '#e8b694', shade: '#cc8f6b', hair: '#5a3524', hairStyle: 'curly', brow: '#4a2b1d', clothes: 'hoodie', color: '#c9694f', dark: '#a7513b', inner: '#f3e7d8', lashes: true },
  ido: { skin: '#d9a27c', shade: '#b97f59', hair: '#2f221b', hairStyle: 'messy', brow: '#2a1d16', clothes: 'tshirt', color: '#f0a83c', dark: '#cf8926', inner: '#d9a27c', stubble: true, whistle: true },
  tamar: { skin: '#dba985', shade: '#bd8660', hair: '#3b2a25', hairStyle: 'bob', brow: '#35241e', clothes: 'blazer', color: '#39546b', dark: '#2a4154', inner: '#f4efe4', lashes: true, badge: true },
  amit: { skin: '#c98f68', shade: '#a87049', hair: '#231a17', hairStyle: 'short', brow: '#201612', clothes: 'shirt', color: '#8aa3b8', dark: '#6e889e', inner: '#c98f68', badge: true, glasses: true },
  ronen: { skin: '#e2b18d', shade: '#c38c66', hair: '#7d7570', hairStyle: 'short', brow: '#5e5650', clothes: 'coat', color: '#f2f3f1', dark: '#cfd5d6', inner: '#6f93a8', beard: '#8b827c', wrinkles: true },
  samar: { skin: '#d6a17c', shade: '#b67e59', hair: '#33536b', hairStyle: 'scarf', brow: '#2c1e18', clothes: 'coat', color: '#f2f3f1', dark: '#cfd5d6', inner: '#8d5f77', lashes: true },
  orly: { skin: '#e6b897', shade: '#c9926d', hair: '#a8573a', hairStyle: 'bun', brow: '#7d3f2a', clothes: 'coat', color: '#f2f3f1', dark: '#cfd5d6', inner: '#3f7d74', glasses: true, lashes: true },
  michal: { skin: '#dcaa86', shade: '#bd8660', hair: '#4a3226', hairStyle: 'pony', brow: '#3e291f', clothes: 'uniform', color: '#7b8450', dark: '#626a3e', inner: '#e8e2d2', lashes: true },
  daniel: { skin: '#e4b591', shade: '#c58e69', hair: '#6b4a2f', hairStyle: 'messy', brow: '#573a24', clothes: 'shirt', color: '#dfe6e8', dark: '#bccacd', inner: '#e4b591' },
  ofer: { skin: '#c48c66', shade: '#a26d48', hair: '#2a211d', hairStyle: 'bald', brow: '#2a1f1a', clothes: 'blazer', color: '#6b5346', dark: '#54402f', inner: '#e9e1d0', beard: '#2f2521', glasses: true },
};

const FACE = 'M -45 -236 C -47 -200 -40 -176 -19 -160 C -9 -153 9 -153 19 -160 C 40 -176 47 -200 45 -236 C 44 -272 -44 -272 -45 -236 Z';

function hairBack(style, g, look) {
  const h = look.hair;
  if (style === 'curly') {
    for (const [x, y, r] of [[-48, -232, 24], [-54, -204, 24], [-50, -176, 22], [48, -232, 24], [54, -204, 24], [50, -176, 22], [-30, -262, 24], [0, -272, 26], [30, -262, 24], [-42, -152, 18], [42, -152, 18]]) svg('circle', { cx: x, cy: y, r, fill: h }, g);
  } else if (style === 'bob') svg('path', { d: 'M -54 -226 C -58 -288 58 -288 54 -226 C 58 -196 58 -176 50 -160 C 30 -150 -30 -150 -50 -160 C -58 -176 -58 -196 -54 -226 Z', fill: h }, g);
  else if (style === 'pony') {
    svg('path', { d: 'M 34 -262 C 78 -256 74 -196 62 -158 C 52 -170 50 -214 30 -240 Z', fill: h }, g);
    svg('path', { d: 'M -51 -226 C -54 -284 54 -284 51 -226 L 46 -204 L -46 -204 Z', fill: h }, g);
  } else if (style === 'bun') {
    svg('circle', { cx: 0, cy: -286, r: 22, fill: h }, g);
    svg('path', { d: 'M -51 -222 C -54 -284 54 -284 51 -222 L 46 -200 L -46 -200 Z', fill: h }, g);
  } else if (style === 'scarf') svg('path', { d: 'M -58 -224 C -60 -294 60 -294 58 -224 C 62 -180 58 -140 66 -112 L -66 -112 C -58 -140 -62 -180 -58 -224 Z', fill: h }, g);
  else if (style !== 'bald' && style !== 'elder') svg('path', { d: 'M -50 -222 C -53 -282 53 -282 50 -222 L 45 -204 L -45 -204 Z', fill: h }, g);
  else if (style === 'elder') svg('path', { d: 'M -52 -212 C -58 -240 -50 -258 -40 -258 L 40 -258 C 50 -258 58 -240 52 -212 Z', fill: h }, g);
}

function hairFront(style, g, look) {
  const h = look.hair;
  const line = 'rgba(0,0,0,0.12)';
  if (style === 'curly') {
    for (const [x, y, r] of [[-38, -250, 15], [-22, -262, 16], [-4, -266, 16], [16, -264, 16], [34, -254, 15], [44, -238, 10], [-46, -234, 10]]) svg('circle', { cx: x, cy: y, r, fill: h }, g);
  } else if (style === 'bob') svg('path', { d: 'M -50 -218 C -50 -286 50 -286 50 -218 C 44 -236 36 -248 22 -252 C 2 -246 -26 -244 -40 -240 C -46 -234 -48 -226 -50 -218 Z', fill: h }, g);
  else if (style === 'pony' || style === 'bun') svg('path', { d: 'M -47 -222 C -48 -284 48 -284 47 -222 C 42 -242 28 -254 2 -254 C -26 -254 -42 -242 -47 -222 Z', fill: h }, g);
  else if (style === 'short') svg('path', { d: 'M -47 -224 C -50 -282 50 -282 47 -224 C 44 -238 40 -248 34 -250 C 14 -256 -14 -256 -34 -250 C -40 -248 -44 -238 -47 -224 Z', fill: h }, g);
  else if (style === 'messy') svg('path', { d: 'M -48 -222 C -56 -268 -34 -284 -20 -278 C -14 -292 12 -290 18 -280 C 40 -286 56 -258 48 -222 C 44 -236 40 -244 32 -248 C 26 -242 18 -246 12 -250 C 4 -242 -8 -244 -14 -250 C -22 -242 -30 -242 -36 -246 C -42 -240 -45 -232 -48 -222 Z', fill: h }, g);
  else if (style === 'elder') {
    svg('path', { d: 'M -48 -216 C -54 -238 -48 -252 -38 -254 C -36 -244 -42 -232 -44 -214 Z M 48 -216 C 54 -238 48 -252 38 -254 C 36 -244 42 -232 44 -214 Z', fill: h }, g);
    svg('path', { d: 'M -36 -256 C -24 -270 20 -272 36 -256 C 16 -264 -14 -263 -36 -256 Z', fill: h }, g);
  } else if (style === 'scarf') {
    svg('path', { d: 'M -50 -214 C -54 -286 54 -286 50 -214 C 46 -240 34 -254 0 -254 C -34 -254 -46 -240 -50 -214 Z', fill: h }, g);
    svg('path', { d: 'M -50 -216 C -50 -176 -30 -150 0 -146 C 30 -150 50 -176 50 -216 C 62 -170 44 -128 0 -128 C -44 -128 -62 -170 -50 -216 Z', fill: h }, g);
    svg('path', { d: 'M -46 -186 C -30 -146 20 -140 44 -182', fill: 'none', stroke: line, 'stroke-width': 3 }, g);
  } else if (style === 'bald') svg('path', { d: 'M -46 -212 C -49 -226 -48 -236 -45 -244 L -41 -226 Z M 46 -212 C 49 -226 48 -236 45 -244 L 41 -226 Z', fill: h }, g);
}

function outfit(look, g) {
  const { clothes, color, dark, inner } = look;
  const torso = 'M -22 -150 C -28 -132 -58 -128 -80 -114 C -98 -102 -104 -60 -100 60 L -100 190 L 100 190 L 100 60 C 104 -60 98 -102 80 -114 C 58 -128 28 -132 22 -150 Z';
  svg('path', { d: torso, fill: color }, g);
  svg('path', { d: 'M 40 -126 C 62 -124 84 -114 88 -96 C 98 -40 98 60 96 190 L 60 190 C 70 60 66 -50 40 -126 Z', fill: dark, opacity: 0.35 }, g);
  const neckline = (d, fill) => svg('path', { d, fill }, g);
  if (clothes === 'cardigan') {
    neckline('M -24 -146 L 0 -52 L 24 -146 C 12 -134 -12 -134 -24 -146 Z', inner);
    svg('path', { d: 'M -25 -146 L 0 -50 L 25 -146 M 0 -50 L 0 190', fill: 'none', stroke: dark, 'stroke-width': 5 }, g);
    for (const y of [-26, 8, 42]) svg('circle', { cx: 9, cy: y, r: 4, fill: dark }, g);
  } else if (clothes === 'hoodie') {
    neckline('M -44 -128 C -30 -98 30 -98 44 -128 C 30 -142 -30 -142 -44 -128 Z', dark);
    neckline('M -22 -146 C -14 -122 14 -122 22 -146 Z', inner);
    svg('path', { d: 'M -13 -110 L -14 -62 M 13 -110 L 15 -68', fill: 'none', stroke: inner, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
  } else if (clothes === 'tshirt') {
    neckline('M -26 -144 C -14 -116 14 -116 26 -144 Z', look.skin);
    svg('path', { d: 'M -27 -143 C -14 -112 14 -112 27 -143', fill: 'none', stroke: dark, 'stroke-width': 5 }, g);
  } else if (clothes === 'blazer') {
    neckline('M -24 -146 L 0 -58 L 24 -146 C 12 -132 -12 -132 -24 -146 Z', inner);
    neckline('M -26 -146 L -46 -118 L -34 -106 L -2 -46 L 0 -58 Z M 26 -146 L 46 -118 L 34 -106 L 2 -46 L 0 -58 Z', dark);
  } else if (clothes === 'shirt') {
    neckline('M -24 -148 L 0 -112 L 24 -148 C 12 -132 -12 -132 -24 -148 Z', inner);
    neckline('M -25 -150 L -40 -126 L -14 -104 L 0 -118 Z M 25 -150 L 40 -126 L 14 -104 L 0 -118 Z', dark);
    svg('path', { d: 'M 0 -114 L 0 190', stroke: dark, 'stroke-width': 3 }, g);
  } else if (clothes === 'coat') {
    neckline('M -25 -148 L 0 -44 L 25 -148 C 12 -130 -12 -130 -25 -148 Z', inner);
    neckline('M -26 -148 L -44 -112 L -30 -100 L -3 -30 L 0 -44 Z M 26 -148 L 44 -112 L 30 -100 L 3 -30 L 0 -44 Z', dark);
    svg('path', { d: 'M 0 -34 L 0 190', stroke: dark, 'stroke-width': 3 }, g);
    svg('path', { d: 'M -38 -104 C -50 -70 -34 -44 -20 -46 M 36 -104 C 44 -80 42 -64 36 -54', fill: 'none', stroke: '#48545c', 'stroke-width': 4 }, g); // a stethoscope
    svg('circle', { cx: 35, cy: -48, r: 7, fill: '#8c9aa3', stroke: '#48545c', 'stroke-width': 3 }, g);
  } else if (clothes === 'uniform') {
    neckline('M -22 -148 L 0 -116 L 22 -148 C 12 -134 -12 -134 -22 -148 Z', inner);
    neckline('M -24 -150 L -40 -126 L -14 -106 L 0 -120 Z M 24 -150 L 40 -126 L 14 -106 L 0 -120 Z', dark);
    svg('path', { d: 'M 0 -116 L 0 190', stroke: dark, 'stroke-width': 3 }, g);
    svg('path', { d: 'M -66 -78 h 40 v 34 h -40 Z M 26 -78 h 40 v 34 h -40 Z', fill: 'none', stroke: dark, 'stroke-width': 3 }, g);
    svg('path', { d: 'M -90 -106 L -58 -124 L -54 -115 L -86 -97 Z M 90 -106 L 58 -124 L 54 -115 L 86 -97 Z', fill: '#59603a' }, g);
    svg('rect', { x: 34, y: -92, width: 26, height: 8, rx: 2, fill: '#c0b26a' }, g);
  }
  if (look.badge) {
    svg('path', { d: 'M -20 -132 L -30 -60 M 20 -132 L -28 -60', stroke: '#c9973f', 'stroke-width': 3, fill: 'none' }, g);
    svg('rect', { x: -44, y: -62, width: 30, height: 38, rx: 4, fill: '#fbf8ef', stroke: '#c9b98f', 'stroke-width': 2 }, g);
    svg('path', { d: 'M -38 -36 h 18 M -38 -30 h 12', stroke: '#8fa3b0', 'stroke-width': 2.5 }, g);
    svg('circle', { cx: -29, cy: -50, r: 6, fill: '#b9c6cd' }, g);
  }
  if (look.whistle) {
    svg('path', { d: 'M -22 -136 L 2 -72 M 22 -136 L 4 -72', stroke: '#d8443a', 'stroke-width': 3, fill: 'none' }, g);
    svg('path', { d: 'M -8 -72 h 20 a 9 9 0 1 1 -12 9 h -8 Z', fill: '#dfe5e8', stroke: '#9aa7ae', 'stroke-width': 2 }, g);
  }
}

/** A person. Append `back` behind the table and `front` (the arms) on top of it. */
export function createPerson(name) {
  const look = LOOKS[name];
  const id = `tzp${++uid}`;
  const back = svg('g', { class: 'tz-person' });
  const front = svg('g', { class: 'tz-arms' });
  const body = svg('g', {}, back);
  const head = svg('g', {}, back);
  hairBack(look.hairStyle, head, look);

  // Neck and clothes. The neck sits over the hair behind, and the head over the neck.
  svg('path', { d: 'M -19 -176 L -20 -140 C -14 -126 14 -126 20 -140 L 19 -176 Z', fill: look.shade }, body);
  outfit(look, body);
  body.remove();
  back.insertBefore(body, head);
  // The hair behind the head must also be behind the shoulders.
  const hairG = svg('g', {});
  while (head.firstChild) hairG.append(head.firstChild);
  back.insertBefore(hairG, body);

  if (look.hairStyle !== 'scarf') {
    svg('ellipse', { cx: -46, cy: -212, rx: 8, ry: 12, fill: look.shade }, head);
    svg('ellipse', { cx: 46, cy: -212, rx: 8, ry: 12, fill: look.shade }, head);
  }
  svg('path', { d: FACE, fill: look.skin }, head);
  const clip = svg('clipPath', { id: `${id}f` }, head);
  svg('path', { d: FACE }, clip);
  const skinG = svg('g', { 'clip-path': `url(#${id}f)` }, head);
  svg('path', { d: 'M 14 -280 C 60 -250 52 -180 20 -150 L 60 -150 L 60 -280 Z', fill: look.shade, opacity: 0.28 }, skinG);
  if (look.beard) svg('path', { d: 'M -48 -206 C -40 -188 -30 -186 -20 -188 C -10 -194 10 -194 20 -188 C 30 -186 40 -188 48 -206 L 48 -140 L -48 -140 Z', fill: look.beard }, skinG);
  if (look.stubble) svg('path', { d: 'M -44 -200 C -30 -180 -20 -186 0 -186 C 20 -186 30 -180 44 -200 L 44 -140 L -44 -140 Z', fill: look.brow, opacity: 0.16 }, skinG);
  const flushL = svg('ellipse', { cx: -27, cy: -194, rx: 13, ry: 9, fill: '#d9402f', opacity: 0 }, skinG);
  const flushR = svg('ellipse', { cx: 27, cy: -194, rx: 13, ry: 9, fill: '#d9402f', opacity: 0 }, skinG);
  const pale = svg('path', { d: FACE, fill: '#dbe3ea', opacity: 0 }, skinG);

  const face = svg('g', {}, head);
  if (look.wrinkles) svg('path', { d: 'M -20 -248 C -8 -251 8 -251 20 -248 M -16 -242 C -6 -244 6 -244 16 -242 M -31 -204 C -28 -201 -24 -200 -20 -201 M 31 -204 C 28 -201 24 -200 20 -201', fill: 'none', stroke: look.shade, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.75 }, face);
  const eyes = [-18, 18].map((x, k) => {
    const c = svg('clipPath', { id: `${id}e${k}` }, face);
    const hole = svg('ellipse', { cx: x, cy: -214, rx: 9, ry: 6 }, c);
    const white = svg('ellipse', { cx: x, cy: -214, rx: 9, ry: 6, fill: '#fdfbf6' }, face);
    const inner = svg('g', { 'clip-path': `url(#${id}e${k})` }, face);
    const iris = svg('circle', { cx: x, cy: -214, r: 5, fill: look.hairStyle === 'elder' ? '#5f7f8d' : '#4b3222' }, inner);
    const pupil = svg('circle', { cx: x, cy: -214, r: 2.4, fill: '#160f0b' }, inner);
    const shine = svg('circle', { cx: x + 1.8, cy: -216, r: 1.3, fill: '#fff' }, inner);
    const lid = svg('path', { d: '', fill: 'none', stroke: look.lashes ? '#2a1a14' : look.shade, 'stroke-width': look.lashes ? 3.4 : 2.6, 'stroke-linecap': 'round' }, face);
    const brow = svg('path', { d: '', fill: 'none', stroke: look.brow, 'stroke-width': 4.6, 'stroke-linecap': 'round' }, face);
    return { x, side: k ? 1 : -1, hole, white, iris, pupil, shine, lid, brow };
  });
  svg('path', { d: 'M 1 -208 C 5 -198 8 -194 1 -192 C -2 -191 -5 -192 -6 -194', fill: 'none', stroke: look.shade, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, face);
  if (look.beard) svg('path', { d: 'M -17 -186 C -8 -192 8 -192 17 -186 C 8 -183 -8 -183 -17 -186 Z', fill: look.beard }, face);
  const mouth = svg('path', { d: '', fill: '#7a2f2a', stroke: look.lashes ? '#a8483f' : '#8c4a3a', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, face);
  if (look.glasses) {
    const gl = svg('g', { fill: 'rgba(255,255,255,0.14)', stroke: '#3c3f45', 'stroke-width': 2.6 }, face);
    svg('rect', { x: -32, y: -225, width: 27, height: 21, rx: 8 }, gl);
    svg('rect', { x: 5, y: -225, width: 27, height: 21, rx: 8 }, gl);
    svg('path', { d: 'M -5 -217 C -2 -220 2 -220 5 -217 M -32 -218 L -44 -220 M 32 -218 L 44 -220', fill: 'none' }, gl);
  }
  const fringe = svg('g', {}, head);
  hairFront(look.hairStyle, fringe, look);

  // The arms: a dark line under a lighter one, and a hand.
  const sleeve = look.clothes === 'tshirt' ? look.skin : look.color;
  const sleeveDark = look.clothes === 'tshirt' ? look.shade : look.dark;
  const arms = ['l', 'r'].map((side) => {
    const g = svg('g', {}, front);
    const under = svg('path', { fill: 'none', stroke: sleeveDark, 'stroke-width': 39, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    const over = svg('path', { fill: 'none', stroke: sleeve, 'stroke-width': 33, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    const short = look.clothes === 'tshirt' ? svg('path', { fill: 'none', stroke: look.color, 'stroke-width': 41, 'stroke-linecap': 'butt' }, g) : null;
    const hand = svg('g', {}, g);
    svg('path', { d: 'M -13 -9 C 2 -13 20 -11 24 -5 C 27 0 26 7 20 10 C 8 14 -6 12 -13 9 Z', fill: look.skin, stroke: look.shade, 'stroke-width': 2 }, hand);
    svg('path', { d: 'M 8 -4 L 22 -3 M 8 3 L 22 4', stroke: look.shade, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, hand);
    svg('path', { d: 'M -2 -9 C 4 -18 12 -18 14 -13 C 14 -9 8 -7 4 -7 Z', fill: look.skin, stroke: look.shade, 'stroke-width': 1.6 }, hand);
    const pen = svg('path', { d: 'M 14 -22 L 25 10', stroke: '#26333d', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0 }, hand);
    return { side, g, under, over, short, hand, pen };
  });

  const cur = { ...MOODS.neutral, open: 0, x: 0, y: 0, scale: 1, fade: 1, a: [...ARMS.rest.l, ...ARMS.rest.r], pen: 0 };
  let goal = MOODS.neutral;
  let talking = 0;
  let seed = Math.random() * 10;
  let blinkAt = 1 + Math.random() * 3;
  let time = 0;
  let flip = 1;
  let place = { x: 0, y: 0, scale: 1, fade: 1, speed: 6 };

  function update(dt) {
    time += dt;
    const k = 1 - Math.exp(-dt * 5.5);
    for (const key of ['lean', 'slump', 'turn', 'tilt', 'browIn', 'browY', 'skew', 'eye', 'gx', 'gy', 'mouth', 'flush', 'pale']) cur[key] = lerp(cur[key], goal[key], k);
    const pose = ARMS[goal.arms] ?? ARMS.rest;
    const want = [...pose.l, ...pose.r];
    for (let i = 0; i < 8; i++) cur.a[i] = lerp(cur.a[i], want[i], k * 0.8);
    cur.pen = lerp(cur.pen, goal.arms === 'write' ? 1 : 0, k);
    const pk = 1 - Math.exp(-dt * place.speed);
    for (const key of ['x', 'y', 'scale', 'fade']) cur[key] = lerp(cur[key], place[key], pk);

    talking = Math.max(0, talking - dt);
    const wave = talking > 0 ? Math.abs(Math.sin(time * 11 + seed) * 0.7 + Math.sin(time * 17.3) * 0.4) : 0;
    cur.open = lerp(cur.open, wave, Math.min(1, dt * 18));
    if (time > blinkAt + 0.16) blinkAt = time + 1.6 + Math.random() * 3.4;
    const blink = time > blinkAt ? 0.08 : 1;
    const breath = Math.sin(time * 1.7 + seed);

    const s = cur.scale * (1 + 0.075 * cur.lean);
    const base = `translate(${cur.x.toFixed(2)} ${(cur.y + 9 * cur.lean).toFixed(2)}) scale(${(s * flip).toFixed(4)} ${s.toFixed(4)})`;
    back.setAttribute('transform', base);
    front.setAttribute('transform', base);
    back.setAttribute('opacity', cur.fade.toFixed(3));
    front.setAttribute('opacity', cur.fade.toFixed(3));
    const drop = 14 * cur.slump + breath * 1.1;
    const bodyT = `translate(${(cur.turn * 5).toFixed(2)} ${drop.toFixed(2)}) scale(${(1 - 0.05 * cur.slump).toFixed(3)} 1)`;
    body.setAttribute('transform', bodyT);
    const nod = talking > 0 ? Math.sin(time * 5.2 + seed) * 1.2 : 0;
    const headT = `translate(${(cur.turn * 9).toFixed(2)} ${(drop * 1.25 + 7 * cur.slump + nod).toFixed(2)}) rotate(${(cur.tilt + Math.sin(time * 0.9 + seed) * 0.8).toFixed(2)} 0 -165)`;
    head.setAttribute('transform', headT);
    hairG.setAttribute('transform', headT);
    face.setAttribute('transform', `translate(${(cur.turn * 9 + cur.gx * 1.5).toFixed(2)} ${(cur.gy * 3).toFixed(2)})`);
    fringe.setAttribute('transform', `translate(${(cur.turn * 2.5).toFixed(2)} 0)`);
    flushL.setAttribute('opacity', (cur.flush * 0.42).toFixed(3));
    flushR.setAttribute('opacity', (cur.flush * 0.42).toFixed(3));
    pale.setAttribute('opacity', (cur.pale * 0.42).toFixed(3));

    for (const e of eyes) {
      const ry = Math.max(0.5, 6.4 * cur.eye * blink);
      for (const n of [e.hole, e.white]) n.setAttribute('ry', ry.toFixed(2));
      const ix = e.x + cur.gx * 3.6;
      const iy = -214 + cur.gy * 2.4;
      for (const n of [e.iris, e.pupil]) {
        n.setAttribute('cx', ix.toFixed(2));
        n.setAttribute('cy', iy.toFixed(2));
      }
      e.shine.setAttribute('cx', (ix + 1.8).toFixed(2));
      e.shine.setAttribute('cy', (iy - 2).toFixed(2));
      const top = -214 - ry * 1.55;
      e.lid.setAttribute('d', `M ${e.x - 10} ${-213 + (e.side < 0 ? 1.5 : 0)} Q ${e.x} ${top.toFixed(2)} ${e.x + 10} ${-213 + (e.side > 0 ? 1.5 : 0)}`);
      const up = cur.skew * (e.side > 0 ? 7 : 0);
      const inY = -231 + cur.browY * 6 - cur.browIn * 6 - up * 0.7;
      const outY = -230 + cur.browY * 5 + cur.browIn * 3.5 - up;
      const inX = e.x - e.side * 8;
      const outX = e.x + e.side * 13;
      e.brow.setAttribute('d', `M ${inX} ${inY.toFixed(2)} Q ${(e.x + e.side * 3).toFixed(2)} ${(Math.min(inY, outY) - 3.5).toFixed(2)} ${outX} ${outY.toFixed(2)}`);
    }
    const my = -176;
    const c = cur.mouth * 11;
    const w = 14 + Math.max(0, cur.mouth) * 4 - cur.open * 3;
    const o = cur.open * 11;
    mouth.setAttribute('d', `M ${-w} ${(my - c * 0.45).toFixed(2)} Q 0 ${(my + c * 0.75).toFixed(2)} ${w} ${(my - c * 0.45).toFixed(2)} Q 0 ${(my + c * 0.75 + o * 1.7).toFixed(2)} ${-w} ${(my - c * 0.45).toFixed(2)} Z`);

    arms.forEach((arm, i) => {
      const [ex, ey, hx0, hy0] = cur.a.slice(i * 4, i * 4 + 4);
      const jitter = goal.arms === 'write' && i === 1 ? Math.sin(time * 14) * 2.2 : 0;
      const hx = hx0 + jitter;
      const hy = hy0 + (goal.arms === 'write' && i === 1 ? Math.cos(time * 11) * 1.4 : 0) + (goal.arms === 'face' && i === 1 ? drop * 1.6 : 0);
      const sx = (i ? 78 : -78) * (1 - 0.05 * cur.slump) + cur.turn * 5;
      const sy = -92 + drop;
      const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${(ey + drop * 0.3).toFixed(1)} L ${hx.toFixed(1)} ${hy.toFixed(1)}`;
      arm.under.setAttribute('d', d);
      arm.over.setAttribute('d', d);
      arm.short?.setAttribute('d', `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${lerp(sx, ex, 0.55).toFixed(1)} ${lerp(sy, ey, 0.55).toFixed(1)}`);
      const angle = (Math.atan2(hy - ey, hx - ex) * 180) / Math.PI;
      arm.hand.setAttribute('transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(1 ${hx < ex ? -1 : 1})`);
      arm.pen.setAttribute('opacity', i === 1 ? cur.pen.toFixed(2) : 0);
    });
  }
  update(0.001);

  return {
    name,
    look,
    back,
    front,
    update,
    get mood() {
      return Object.keys(MOODS).find((m) => MOODS[m] === goal);
    },
    setMood(next, { arms = null, instant = false } = {}) {
      const m = MOODS[next] ?? MOODS.neutral;
      goal = arms ? { ...m, arms } : m;
      if (instant) update(3);
    },
    talk(seconds) {
      talking = seconds;
    },
    hush() {
      talking = 0;
    },
    /** Move to a place; `speed` is how fast it glides. `jump`: be there at once. */
    move(next, jump = false) {
      place = { ...place, ...next };
      if (jump) for (const key of ['x', 'y', 'scale', 'fade']) cur[key] = place[key];
    },
    face(side) {
      flip = side;
    },
  };
}
