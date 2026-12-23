// The person who sits opposite you, drawn in SVG and moved by a few numbers: how far they lean, where they look, what the
// arms do, the brows, the mouth. The stage never shows "trust" as a number, so this body has to say it.
//
// createRoom(parent, { look, room, crop }) draws a room seen from the interviewer's chair, with one person behind the table:
//   .pose(name)   one of POSES (the change is smooth) · .talk(on, energy) moves the mouth · .look(x, y) moves only the eyes
//   .clock(k)     0..1, the hands of the wall clock · .enter() / .leave() walk in and out · .destroy()

const NS = 'http://www.w3.org/2000/svg';

function s(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
}
const set = (node, attrs) => {
  for (const k in attrs) node.setAttribute(k, attrs[k]);
};
const n = (v) => Math.round(v * 10) / 10;

export const LOOKS = {
  // "ליאור", in the simulation (and the soldier who plays him, afterwards).
  lior: { skin: '#dca67f', shade: '#b87a56', line: '#7d4a33', hair: '#33241c', hair2: '#4d382b', top: '#4d6a84', dark: '#344b60', light: '#6a8aa6', kind: 'hoodie', style: 'curly' },
  // The interviewer on the video call.
  shira: { skin: '#e8b996', shade: '#c78a68', line: '#8a5439', hair: '#5b3823', hair2: '#7a5033', top: '#727a4c', dark: '#525936', light: '#8d9663', kind: 'uniform', style: 'back' },
  // The officer who gives the lecture.
  gil: { skin: '#a9714d', shade: '#855235', line: '#4d2c1b', hair: '#1d1613', hair2: '#30241e', top: '#727a4c', dark: '#525936', light: '#8d9663', kind: 'uniform', style: 'short' },
  // The first real candidate, at the very end.
  eden: { skin: '#f0c7a6', shade: '#cf9874', line: '#8f5a41', hair: '#8d5830', hair2: '#b07643', top: '#c4785a', dark: '#96543b', light: '#da9678', kind: 'shirt', style: 'long' },
};

// Arms: [elbow, hand] for the arm on the left of the picture and the one on the right, in the coordinates of the room.
const FOLDED = { eL: [672, 438], hL: [874, 404], eR: [930, 440], hR: [712, 420], aL: -14, aR: 186, spread: 0.15 };
const CLASPED = { eL: [650, 456], hL: [770, 500], eR: [950, 456], hR: [832, 502], aL: 8, aR: 174, spread: 0.1 };
const APART = { eL: [642, 472], hL: [728, 522], eR: [958, 472], hR: [872, 520], aL: 22, aR: 156, spread: 0.55 };
const AHEAD = { eL: [622, 498], hL: [730, 546], eR: [978, 498], hR: [862, 540], aL: 14, aR: 152, spread: 1 };

const BASE = { lean: 0, x: 0, rise: 0, yaw: 0, pitch: 0, tilt: 0, gx: 0, gy: 0, brow: 0, frown: 0, lid: 0.95, mouth: 0, shrug: 0, ...CLASPED };
export const POSES = {
  // From the most closed to the most open. The stage picks one by the hidden trust.
  shut: { lean: -1, yaw: -0.95, pitch: 0.05, tilt: -2, gx: -0.9, gy: 0.1, brow: -0.35, frown: 0.8, lid: 0.72, mouth: -0.55, shrug: 0.5, ...FOLDED },
  guarded: { lean: -0.75, yaw: -0.42, pitch: 0, tilt: -3, gx: 0.75, gy: 0.05, brow: -0.15, frown: 0.45, lid: 0.76, mouth: -0.3, shrug: 0.25, ...FOLDED },
  neutral: { lean: -0.15, yaw: 0.08, pitch: 0.35, tilt: 2, gx: -0.1, gy: 0.75, brow: 0, frown: 0.1, lid: 0.82, mouth: -0.08, ...CLASPED },
  open: { lean: 0.35, yaw: 0, pitch: 0, tilt: 1, gx: 0, gy: 0.05, brow: 0.3, frown: 0, lid: 1, mouth: 0.18, ...APART },
  forward: { lean: 1, yaw: 0.05, pitch: 0.02, tilt: 3, gx: 0, gy: 0, brow: 0.5, frown: 0, lid: 1.05, mouth: 0.3, ...AHEAD },
  // Moments.
  hurt: { lean: -1.15, yaw: -1, pitch: -0.1, tilt: -5, gx: -1, gy: -0.1, brow: -0.7, frown: 1, lid: 0.66, mouth: -0.75, shrug: 0.9, ...FOLDED },
  window: { lean: -0.5, yaw: -0.95, pitch: -0.05, tilt: -2, gx: -0.9, gy: -0.1, brow: 0.05, frown: 0.2, lid: 0.9, mouth: -0.2, shrug: 0.1, ...CLASPED },
  down: { lean: 0.15, yaw: 0.1, pitch: 0.95, tilt: 5, gx: 0, gy: 1, brow: 0.35, frown: 0.25, lid: 0.5, mouth: -0.28, ...CLASPED },
  think: { lean: 0.1, yaw: 0.35, pitch: 0.15, tilt: 5, gx: 0.5, gy: 0.6, brow: 0.2, frown: 0.2, lid: 0.8, mouth: -0.1, ...CLASPED },
  // Out of the role, and the calm people of the video calls.
  smile: { lean: 0.45, yaw: 0, pitch: -0.03, tilt: 2, gx: 0, gy: 0, brow: 0.55, frown: 0, lid: 0.95, mouth: 0.95, ...APART },
  listen: { lean: 0.5, yaw: 0.04, pitch: 0.05, tilt: 4, gx: 0, gy: 0, brow: 0.35, frown: 0, lid: 1, mouth: 0.25, ...CLASPED },
};

const NUMBERS = ['lean', 'x', 'rise', 'yaw', 'pitch', 'tilt', 'gx', 'gy', 'brow', 'frown', 'lid', 'mouth', 'shrug', 'aL', 'aR', 'spread'];
const POINTS = ['eL', 'hL', 'eR', 'hR'];
const copy = (p) => ({ ...p, ...Object.fromEntries(POINTS.map((k) => [k, [...p[k]]])) });

let serial = 0;

export function createRoom(parent, { look = 'lior', room = 'sim', crop = 'room' } = {}) {
  const L = LOOKS[look];
  const uid = `av${++serial}`;
  const url = (name) => `url(#${uid}-${name})`;
  const svg = s('svg', {
    viewBox: crop === 'call' ? '420 40 760 330' : '-110 -12 1820 572',
    preserveAspectRatio: 'xMidYMin slice',
    class: `av-figure av-figure-${crop}`,
    'aria-hidden': 'true',
  }, parent);

  // ---------- Colours ----------

  const defs = s('defs', {}, svg);
  const gradient = (name, stops, at = { x1: 0, y1: 0, x2: 0, y2: 1 }) => {
    const g = s('linearGradient', { id: `${uid}-${name}`, ...at }, defs);
    for (const [offset, color, opacity] of stops) s('stop', { offset, 'stop-color': color, 'stop-opacity': opacity ?? 1 }, g);
  };
  const light = room === 'lishka';
  gradient('wall', light ? [[0, '#d9dccf'], [0.75, '#c3c8b6'], [1, '#a9af9c']] : [[0, '#a99c7f'], [0.7, '#bfb294'], [1, '#93876c']]);
  gradient('wood', [[0, '#9a7350'], [0.12, '#a87f59'], [1, '#6e4d33']]);
  gradient('glass', [[0, '#e9f3f3'], [1, '#bcd6da']]);
  gradient('shaft', [[0, '#fff3cf', 0.5], [1, '#fff3cf', 0]], { x1: 0, y1: 0, x2: 1, y2: 0.6 });
  gradient('top', [[0, L.light], [0.35, L.top], [1, L.dark]], { x1: 0, y1: 0, x2: 1, y2: 0.9 });
  gradient('sleeve', [[0, L.light], [1, L.dark]], { x1: 0, y1: 0, x2: 1, y2: 1 });
  gradient('skin', [[0, L.skin], [0.62, L.skin], [1, L.shade]], { x1: 0, y1: 0.1, x2: 1, y2: 0.5 });
  gradient('neck', [[0, L.shade], [1, L.skin]]);
  gradient('door', [[0, '#7d6248'], [1, '#5e4732']]);
  gradient('hall', [[0, '#fff7df'], [1, '#e7d8ad']]);
  gradient('chair', [[0, '#6f7a55'], [1, '#48513a']]);
  const soft = s('radialGradient', { id: `${uid}-soft` }, defs);
  for (const [offset, opacity] of [[0, 0.34], [0.55, 0.2], [1, 0]]) s('stop', { offset, 'stop-color': '#3c3322', 'stop-opacity': opacity }, soft);
  gradient('call', [[0, '#7f94a8'], [1, '#4a5a6b']]);

  // ---------- The room ----------

  let clockHour = null;
  let clockMinute = null;
  let doorLeaf = null;
  const back = s('g', {}, svg);
  if (crop === 'call') {
    s('rect', { x: 0, y: 0, width: 1600, height: 420, fill: url('call') }, back);
    // A shelf with a few folders, out of focus.
    const shelf = s('g', { opacity: 0.5 }, back);
    s('rect', { x: 600, y: 128, width: 130, height: 7, fill: '#33404d' }, shelf);
    ['#b98a4c', '#5d7d6d', '#8a5a55', '#c4b27f'].forEach((c, i) => s('rect', { x: 610 + i * 24, y: 78 + (i % 2) * 6, width: 18, height: 50 - (i % 2) * 6, rx: 2, fill: c }, shelf));
    s('rect', { x: 885, y: 66, width: 92, height: 70, rx: 4, fill: '#d8d2bd' }, shelf);
    s('path', { d: 'M893 126 L918 96 L936 114 L950 100 L969 126 Z', fill: '#7d946f' }, shelf);
  } else {
    s('rect', { x: -600, y: -40, width: 2800, height: 520, fill: url('wall') }, back);
    s('rect', { x: -600, y: 476, width: 2800, height: 200, fill: light ? '#a9aa98' : '#8f7f61' }, back);
    s('rect', { x: -600, y: 452, width: 2800, height: 26, fill: light ? '#8d937f' : '#796d54' }, back);

    // The window on the left, with blinds. This is where he looks when he does not want to look at you.
    const win = s('g', {}, back);
    s('rect', { x: 396, y: 62, width: 236, height: 268, rx: 5, fill: '#6f6450' }, win);
    s('rect', { x: 408, y: 74, width: 212, height: 244, fill: url('glass') }, win);
    s('path', { d: 'M408 262 C450 236 486 250 520 232 C560 212 590 232 620 220 L620 318 L408 318 Z', fill: '#9dbb8e' }, win);
    s('rect', { x: 540, y: 176, width: 46, height: 80, fill: '#d9c9a5' }, win);
    s('rect', { x: 549, y: 188, width: 10, height: 13, fill: '#8aa6ac' }, win);
    s('rect', { x: 567, y: 188, width: 10, height: 13, fill: '#8aa6ac' }, win);
    s('rect', { x: 549, y: 212, width: 10, height: 13, fill: '#8aa6ac' }, win);
    for (let y = 80; y < 172; y += 13) s('rect', { x: 408, y, width: 212, height: 8, fill: '#f1ead6', opacity: 0.92 }, win);
    s('rect', { x: 511, y: 74, width: 6, height: 244, fill: '#6f6450' }, win);
    s('rect', { x: 386, y: 328, width: 256, height: 14, rx: 3, fill: '#83765d' }, win);
    s('path', { d: 'M640 96 L1010 250 L1010 452 L640 330 Z', fill: url('shaft') }, back);

    // The clock: it moves with every question.
    const clock = s('g', { transform: 'translate(1046 122)' }, back);
    s('circle', { r: 43, fill: '#4b4436' }, clock);
    s('circle', { r: 37, fill: '#faf6ea' }, clock);
    for (let i = 0; i < 12; i++) s('line', { x1: 0, y1: -32, x2: 0, y2: i % 3 ? -29 : -25, stroke: '#4b4436', 'stroke-width': i % 3 ? 2 : 3.4, transform: `rotate(${i * 30})` }, clock);
    clockHour = s('line', { x1: 0, y1: 3, x2: 0, y2: -18, stroke: '#2f2a21', 'stroke-width': 5, 'stroke-linecap': 'round' }, clock);
    clockMinute = s('line', { x1: 0, y1: 5, x2: 0, y2: -27, stroke: '#2f2a21', 'stroke-width': 3, 'stroke-linecap': 'round' }, clock);
    s('circle', { r: 3.4, fill: '#a3271f' }, clock);

    // The door on the right. It opens when somebody comes in or walks out.
    s('rect', { x: 1140, y: 66, width: 208, height: 388, fill: '#5b4b38' }, back);
    s('rect', { x: 1152, y: 78, width: 184, height: 376, fill: url('hall') }, back);
    s('rect', { x: 1152, y: 420, width: 184, height: 34, fill: '#b7a67c' }, back);
    doorLeaf = s('g', {}, back);
    s('rect', { x: 1152, y: 78, width: 184, height: 376, fill: url('door') }, doorLeaf);
    s('rect', { x: 1174, y: 104, width: 140, height: 140, rx: 3, fill: 'none', stroke: '#4c3827', 'stroke-width': 4 }, doorLeaf);
    s('rect', { x: 1174, y: 272, width: 140, height: 152, rx: 3, fill: 'none', stroke: '#4c3827', 'stroke-width': 4 }, doorLeaf);
    s('circle', { cx: 1318, cy: 262, r: 7, fill: '#d2b36a' }, doorLeaf);

    // A notice on the far left, so that a wide screen is not empty.
    const board = s('g', { transform: 'translate(150 110)' }, back);
    s('rect', { width: 168, height: 216, rx: 4, fill: light ? '#2f5d62' : '#5d6b4c' }, board);
    s('rect', { x: 14, y: 16, width: 140, height: 92, fill: light ? '#e9efe6' : '#e6dfc6' }, board);
    s('circle', { cx: 62, cy: 56, r: 17, fill: light ? '#c4785a' : '#4d6a84' }, board);
    s('circle', { cx: 106, cy: 56, r: 17, fill: '#c9a65a' }, board);
    s('path', { d: 'M36 104 C40 78 84 78 88 104 Z', fill: light ? '#c4785a' : '#4d6a84' }, board);
    s('path', { d: 'M80 104 C84 78 128 78 132 104 Z', fill: '#c9a65a' }, board);
    for (let i = 0; i < 4; i++) s('rect', { x: 22 + (i % 2) * 14, y: 128 + i * 19, width: 124 - (i % 2) * 28, height: 7, rx: 3, fill: '#ffffff', opacity: 0.55 }, board);
    // A plant in the far right corner.
    const plant = s('g', { transform: 'translate(1470 454)' }, back);
    for (const [r, k] of [[-46, 1], [-22, 1.2], [2, 1.3], [24, 1.15], [48, 0.95]]) s('path', { d: 'M0 -60 C-34 -110 -22 -180 0 -214 C22 -180 34 -110 0 -60 Z', fill: r % 4 ? '#55713f' : '#648449', transform: `rotate(${r} 0 -50) scale(${k})` }, plant);
    s('path', { d: 'M-44 -72 L44 -72 L34 0 L-34 0 Z', fill: '#b3a487' }, plant);

    // The back of the chair.
    s('rect', { x: 672, y: 250, width: 256, height: 260, rx: 30, fill: url('chair') }, back);
    s('rect', { x: 688, y: 266, width: 224, height: 240, rx: 22, fill: 'none', stroke: '#3a422f', 'stroke-width': 3, opacity: 0.6 }, back);
  }

  // ---------- The person ----------

  const wallShadow = crop === 'call' ? null : s('ellipse', { cx: 860, cy: 300, rx: 210, ry: 260, fill: url('soft'), class: 'av-shadow' }, back);
  const person = s('g', {}, svg);
  const torso = s('g', {}, person);
  const head = s('g', {}, person);
  if (crop !== 'call') {
    const table = s('g', {}, svg);
    s('path', { d: 'M210 470 L1390 470 L1720 640 L-120 640 Z', fill: url('wood') }, table);
    s('path', { d: 'M210 470 L1390 470 L1397 474 L203 474 Z', fill: '#c69a70', opacity: 0.8 }, table);
    for (const [x1, x2, y] of [[300, 700, 492], [820, 1290, 506], [150, 560, 548], [980, 1420, 566]]) s('path', { d: `M${x1} ${y} C${(x1 + x2) / 2} ${y - 5} ${(x1 + x2) / 2} ${y + 6} ${x2} ${y}`, stroke: '#5e4029', 'stroke-width': 1.6, fill: 'none', opacity: 0.35 }, table);
    s('path', { d: 'M560 470 L1040 470 L1090 500 C940 522 660 522 510 500 Z', fill: '#2e1f12', opacity: 0.2 }, table);
    // A glass of water on his side; your notebook, pen and folder on yours.
    const glass = s('g', { transform: 'translate(1080 446)' }, table);
    s('ellipse', { cx: 16, cy: 62, rx: 30, ry: 7, fill: '#2e1f12', opacity: 0.3 }, glass);
    s('path', { d: 'M0 0 L36 0 L32 60 C24 65 12 65 4 60 Z', fill: '#dfeef0', opacity: 0.55 }, glass);
    s('path', { d: 'M2 22 L34 22 L32 60 C24 65 12 65 4 60 Z', fill: '#a9cfd6', opacity: 0.75 }, glass);
    const book = s('g', { transform: 'translate(500 566) skewX(-12)' }, table);
    s('path', { d: 'M0 0 L150 0 L156 60 L-8 60 Z', fill: '#f4eeda' }, book);
    s('path', { d: 'M156 0 L306 0 L318 60 L162 60 Z', fill: '#fbf6e6' }, book);
    s('path', { d: 'M150 0 L156 0 L162 60 L156 60 Z', fill: '#cfc4a4' }, book);
    for (let i = 0; i < 4; i++) s('path', { d: `M${174 + i} ${12 + i * 12} H${290 - (i % 2) * 34 + i * 2}`, stroke: '#7a90a8', 'stroke-width': 2.4, opacity: 0.7 }, book);
    s('path', { d: 'M884 572 L992 552 L994 558 L888 579 L878 578 Z', fill: '#2d4c86' }, table);
  }
  const arms = s('g', {}, svg);

  // Torso.
  s('path', { d: 'M766 262 C740 282 688 284 672 322 C660 352 678 430 682 700 L918 700 C922 430 940 352 928 322 C912 284 860 282 834 262 Z', fill: url('top'), stroke: L.dark, 'stroke-width': 3 }, torso);
  if (L.kind === 'hoodie') {
    s('path', { d: 'M738 276 C744 236 856 236 862 276 C850 318 820 334 800 336 C780 334 750 318 738 276 Z', fill: L.dark }, torso);
    s('path', { d: 'M744 280 C760 318 784 330 800 332 C816 330 840 318 856 280 C866 296 862 322 800 352 C738 322 734 296 744 280 Z', fill: L.top, stroke: L.dark, 'stroke-width': 2.5 }, torso);
    s('path', { d: 'M784 336 C781 362 783 384 779 404 M816 336 C819 358 817 376 821 392', stroke: '#e9e4d6', 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, torso);
    s('path', { d: 'M716 372 C722 400 720 428 724 452 M884 372 C878 400 880 428 876 452', stroke: L.dark, 'stroke-width': 3, fill: 'none', opacity: 0.6 }, torso);
  } else if (L.kind === 'uniform') {
    s('path', { d: 'M760 262 L800 330 L840 262 L858 284 L826 352 L800 334 L774 352 L742 284 Z', fill: L.light, stroke: L.dark, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, torso);
    s('path', { d: 'M800 336 V700', stroke: L.dark, 'stroke-width': 3 }, torso);
    for (const x of [708, 836]) s('path', { d: `M${x} 372 h56 v44 l-28 10 l-28 -10 Z`, fill: L.top, stroke: L.dark, 'stroke-width': 2.5 }, torso);
    s('path', { d: 'M752 280 C764 350 790 390 798 428 C808 390 838 350 848 280', stroke: '#3a63a8', 'stroke-width': 6, fill: 'none', opacity: 0.95 }, torso);
  } else {
    s('path', { d: 'M760 262 C768 300 832 300 840 262 L852 268 C842 316 758 316 748 268 Z', fill: L.dark }, torso);
    s('path', { d: 'M716 372 C722 400 720 428 724 452 M884 372 C878 400 880 428 876 452', stroke: L.dark, 'stroke-width': 3, fill: 'none', opacity: 0.6 }, torso);
  }
  s('path', { d: 'M858 284 C912 292 930 330 924 420 L918 700 L852 700 C876 560 880 380 858 284 Z', fill: '#101a26', opacity: 0.16 }, torso);

  // Head: everything is around (0, 0), the middle of the face.
  const hairBack = s('g', {}, head);
  const neck = s('path', { d: '', fill: url('neck') }, head);
  const ears = [-1, 1].map((side) => {
    const g = s('g', {}, head);
    s('ellipse', { rx: 11, ry: 18, fill: side < 0 ? L.skin : L.shade, stroke: L.line, 'stroke-width': 1.6 }, g);
    s('path', { d: `M${side * 3} -9 C${side * -5} -4 ${side * -4} 6 ${side * 2} 10`, stroke: L.line, 'stroke-width': 1.8, fill: 'none', opacity: 0.6 }, g);
    return g;
  });
  const face = s('path', { d: '', fill: url('skin'), stroke: L.line, 'stroke-width': 2 }, head);
  const faceClip = s('path', { d: '' }, s('clipPath', { id: `${uid}-face` }, defs));
  const shadeGroup = s('g', { 'clip-path': url('face') }, head);
  const cheekShade = s('path', { d: '', fill: L.shade, opacity: 0.34 }, shadeGroup);
  const hairShade = s('path', { d: '', fill: L.shade, opacity: 0.35 }, shadeGroup);
  const blush = [-1, 1].map(() => s('ellipse', { rx: 13, ry: 8, fill: '#d96f56', opacity: 0.16 }, shadeGroup));

  const eyes = [-1, 1].map((side) => {
    const g = s('g', {}, head);
    const clip = s('path', { d: '' }, s('clipPath', { id: `${uid}-eye${side}` }, defs));
    const white = s('path', { d: '', fill: '#fbf7f0' }, g);
    const inner = s('g', { 'clip-path': `url(#${uid}-eye${side})` }, g);
    const iris = s('g', {}, inner);
    s('circle', { r: 6.6, fill: '#5a3a24' }, iris);
    s('circle', { r: 3.4, fill: '#1d120b' }, iris);
    s('circle', { cx: -2.2, cy: -2.4, r: 1.7, fill: '#ffffff' }, iris);
    const lash = s('path', { d: '', stroke: '#2a1a12', 'stroke-width': 3.4, 'stroke-linecap': 'round', fill: 'none' }, g);
    const crease = s('path', { d: '', stroke: L.line, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none', opacity: 0.5 }, g);
    return { side, g, clip, white, iris, lash, crease };
  });
  const brows = [-1, 1].map(() => s('path', { d: '', stroke: L.hair, 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none' }, head));
  const nose = s('path', { d: '', stroke: L.line, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', opacity: 0.75 }, head);
  const mouthFill = s('path', { d: '', fill: '#6b2a26' }, head);
  const teeth = s('path', { d: '', fill: '#f7f2ea' }, head);
  const lips = s('path', { d: '', stroke: L.line, 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, head);
  const lowerLip = s('path', { d: '', stroke: L.shade, 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none', opacity: 0.8 }, head);
  const hairFront = s('g', {}, head);
  drawHair(L, hairBack, hairFront);

  // Arms: a dark line under a lighter one makes a sleeve with an outline.
  const makeArm = () => {
    const g = s('g', {}, arms);
    const line = (color, width, extra = {}) => s('path', { d: '', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', ...extra }, g);
    const short = L.kind === 'shirt';
    const upperEdge = line(L.dark, 62);
    const upper = line(L.top, 56);
    const hand = s('g', {}, g);
    s('ellipse', { cx: 14, cy: 0, rx: 23, ry: 17, fill: L.skin, stroke: L.line, 'stroke-width': 2 }, hand);
    const fingers = [0, 1, 2, 3].map(() => [s('path', { d: '', stroke: L.line, 'stroke-width': 12.5, 'stroke-linecap': 'round', fill: 'none' }, hand), s('path', { d: '', stroke: L.skin, 'stroke-width': 9.5, 'stroke-linecap': 'round', fill: 'none' }, hand)]);
    const thumb = [s('path', { d: '', stroke: L.line, 'stroke-width': 13, 'stroke-linecap': 'round', fill: 'none' }, hand), s('path', { d: '', stroke: L.skin, 'stroke-width': 10, 'stroke-linecap': 'round', fill: 'none' }, hand)];
    s('ellipse', { cx: 10, cy: 1, rx: 17, ry: 13, fill: L.skin }, hand);
    const foreEdge = line(short ? L.line : L.dark, short ? 36 : 54);
    const fore = line(short ? L.skin : L.top, short ? 32 : 48);
    const cuff = line(short ? L.skin : L.dark, short ? 1 : 46, { 'stroke-linecap': 'butt' });
    const shine = line(short ? '#ffffff' : L.light, 9, { opacity: short ? 0.12 : 0.4 });
    return { g, upperEdge, upper, foreEdge, fore, cuff, shine, hand, fingers, thumb };
  };
  const armR = makeArm();
  const armL = makeArm();
  if (crop === 'call') arms.setAttribute('visibility', 'hidden');

  // ---------- Drawing one moment ----------

  const now = copy({ ...BASE, ...POSES.neutral });
  let goal = copy({ ...BASE, ...POSES.neutral });
  let jaw = 0;
  let blink = 1;
  let door = 0;
  let doorGoal = 0;

  function drawArm(arm, shoulder, elbow, hand, angle, spread, mirror, thumbUp) {
    const up = `M${n(shoulder[0])} ${n(shoulder[1])} L${n(elbow[0])} ${n(elbow[1])}`;
    set(arm.upperEdge, { d: up });
    set(arm.upper, { d: up });
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const fore = `M${n(elbow[0])} ${n(elbow[1])} L${n(elbow[0] + dx * 0.93)} ${n(elbow[1] + dy * 0.93)}`;
    set(arm.foreEdge, { d: fore });
    set(arm.fore, { d: fore });
    set(arm.cuff, { d: `M${n(elbow[0] + dx * 0.93)} ${n(elbow[1] + dy * 0.93)} L${n(elbow[0] + dx * 1.02)} ${n(elbow[1] + dy * 1.02)}` });
    set(arm.shine, { d: `M${n(shoulder[0] - 12)} ${n(shoulder[1] + 8)} L${n(elbow[0] - 14)} ${n(elbow[1] - 6)}` });
    set(arm.hand, { transform: `translate(${n(hand[0])} ${n(hand[1])}) rotate(${n(angle)}) scale(1 ${mirror})` });
    arm.fingers.forEach((pair, i) => {
      const y = -10.5 + i * 7;
      const reach = [40, 45, 44, 37][i];
      const d = `M24 ${n(y)} L${n(reach + spread * 6)} ${n(y * (1 + spread * 0.75))}`;
      for (const p of pair) set(p, { d });
    });
    const t = `M8 ${thumbUp ? -10 : 10} L${n(24 + spread * 4)} ${n((thumbUp ? -1 : 1) * (17 + spread * 8))}`;
    for (const p of arm.thumb) set(p, { d: t });
  }

  function draw(time) {
    const p = now;
    const breath = Math.sin(time * 1.7) * 1.6;
    const sway = Math.sin(time * 0.6) * 0.8;
    const scale = 1 + p.lean * 0.055;
    const bodyY = p.lean * 10 - p.rise + breath * 0.5;
    const bodyX = p.x + sway;
    set(torso, { transform: `translate(${n(800 + bodyX)} ${n(470 + bodyY)}) scale(${scale.toFixed(3)}) translate(-800 -470)` });
    const hs = 1.04 + p.lean * 0.08;
    const hx = 800 + bodyX + p.yaw * 5;
    const hy = 168 + bodyY + p.lean * 16 + p.pitch * 7 - breath * 0.4;
    set(head, { transform: `translate(${n(hx)} ${n(hy)}) rotate(${n(p.tilt + sway * 0.4)}) scale(${hs.toFixed(3)})` });
    if (wallShadow) set(wallShadow, { cx: n(870 + bodyX), cy: n(300 + bodyY), opacity: p.rise > 40 ? 0.4 : 1 });

    // The outline of the face turns with the head: the chin moves, the far cheek gets flatter.
    const yaw = p.yaw;
    const c = yaw * 9;
    const l = -57 - Math.min(0, yaw) * 6;
    const r = 57 - Math.max(0, yaw) * 6;
    const chin = 80 - p.pitch * 5;
    const outline = `M${n(l)} -18 C${n(l - 1)} 20 ${n(-50 + c * 0.6)} 46 ${n(-29 + c)} ${n(chin - 13)} C${n(-14 + c)} ${n(chin + 2)} ${n(14 + c)} ${n(chin + 2)} ${n(29 + c)} ${n(chin - 13)} C${n(50 + c * 0.6)} 46 ${n(r + 1)} 20 ${n(r)} -18 C${n(r)} -62 30 -86 0 -86 C-30 -86 ${n(l)} -62 ${n(l)} -18 Z`;
    set(face, { d: outline });
    set(faceClip, { d: outline });
    set(neck, { d: `M-29 40 C-28 74 -34 92 -44 108 C-20 128 20 128 44 108 C34 92 28 74 29 40 Z` });
    set(cheekShade, { d: `M${n(24 + yaw * 20)} -90 C${n(44 + yaw * 16)} -30 ${n(40 + yaw * 18)} 30 ${n(8 + c)} 84 L80 90 L80 -90 Z` });
    set(hairShade, { d: 'M-70 -62 C-30 -30 30 -30 70 -62 L70 -100 L-70 -100 Z' });
    ears.forEach((ear, i) => {
      const side = i ? 1 : -1;
      const hide = Math.max(0, yaw * side); // the ear on the side he turns to goes behind the face
      set(ear, { transform: `translate(${n(side * (59 - hide * 13))} ${n(6 - p.pitch * 6)}) scale(${n(1 - hide * 0.3)} 1)` });
    });
    blush.forEach((b, i) => set(b, { cx: n((i ? 32 : -32) + yaw * 18), cy: n(30 + p.pitch * 5) }));

    const fx = yaw * 21;
    const ey = 2 + p.pitch * 9;
    for (const eye of eyes) {
      const far = Math.max(0, yaw * eye.side);
      const w = 1 - far * 0.34;
      const open = Math.max(0.04, p.lid * blink) * (1 - p.pitch * 0.12);
      const ex = eye.side * (24 - far * 4) + fx;
      const shape = `M-13.5 1.5 Q0 ${n(-14.5 * open)} 13.5 1.5 Q0 ${n(10.5 * open)} -13.5 1.5 Z`;
      set(eye.g, { transform: `translate(${n(ex)} ${n(ey)}) scale(${n(w * 100) / 100} 1)` });
      set(eye.clip, { d: shape });
      set(eye.white, { d: shape });
      set(eye.iris, { transform: `translate(${n(p.gx * 6)} ${n(p.gy * 3.4 - 0.6)})` });
      set(eye.lash, { d: `M-14 1.5 Q0 ${n(-14.8 * open)} 14 1.5` });
      set(eye.crease, { d: `M-11 ${n(-5 - 3 * open)} Q0 ${n(-18 * Math.max(0.55, open))} 11 ${n(-5 - 3 * open)}` });
    }
    brows.forEach((b, i) => {
      const side = i ? 1 : -1;
      const far = Math.max(0, yaw * side);
      const cx = side * (25 - far * 4) + fx;
      const y = ey - 21 - p.brow * 6;
      const inner = p.frown * 6 - Math.max(0, p.brow) * 2; // a frown brings the inner ends down
      const half = 14 - far * 4;
      set(b, { d: `M${n(cx - side * half)} ${n(y + inner)} Q${n(cx)} ${n(y - 5 + inner * 0.3)} ${n(cx + side * half)} ${n(y + 1.5)}` });
    });
    set(nose, { d: `M${n(fx * 1.1 + 5 + yaw * 3)} ${n(ey + 6)} L${n(fx * 1.35 + 8 + yaw * 2)} ${n(ey + 27)} Q${n(fx * 1.35 + 4)} ${n(ey + 35)} ${n(fx * 1.3 - 5)} ${n(ey + 32)}` });

    // The mouth: a curve that smiles or drops, and opens while he talks.
    const mx = fx * 1.05;
    const my = 53 + p.pitch * 5;
    const half = 17 + Math.max(0, p.mouth) * 6 - Math.abs(yaw) * 3 - jaw * 2;
    const curve = p.mouth * 11;
    const corner = -p.mouth * 4;
    const upper = `M${n(mx - half)} ${n(my + corner)} Q${n(mx)} ${n(my + curve)} ${n(mx + half)} ${n(my + corner)}`;
    set(lips, { d: upper });
    const wide = jaw * 13 + (p.mouth > 0.8 ? (p.mouth - 0.8) * 26 : 0);
    if (wide > 1) {
      set(mouthFill, { d: `${upper} Q${n(mx)} ${n(my + curve + wide * 1.9)} ${n(mx - half)} ${n(my + corner)} Z` });
      set(teeth, { d: `M${n(mx - half * 0.72)} ${n(my + corner * 0.5 + curve * 0.32)} Q${n(mx)} ${n(my + curve)} ${n(mx + half * 0.72)} ${n(my + corner * 0.5 + curve * 0.32)} L${n(mx + half * 0.6)} ${n(my + curve * 0.55 + 4)} Q${n(mx)} ${n(my + curve + 4)} ${n(mx - half * 0.6)} ${n(my + curve * 0.55 + 4)} Z` });
    } else {
      set(mouthFill, { d: '' });
      set(teeth, { d: '' });
    }
    set(lowerLip, { d: `M${n(mx - 8)} ${n(my + curve * 0.6 + 9 + wide)} Q${n(mx)} ${n(my + curve * 0.6 + 12 + wide)} ${n(mx + 8)} ${n(my + curve * 0.6 + 9 + wide)}` });

    const sy = 318 + bodyY - p.shrug * 9 + p.lean * 4;
    const lift = -p.rise * 0.9;
    const at = (pt) => [pt[0] + p.x + sway * 0.5, pt[1] + lift];
    drawArm(armR, [800 + bodyX + 106 * scale, sy], at(p.eR), at(p.hR), p.aR, p.spread, -1, true);
    drawArm(armL, [800 + bodyX - 106 * scale, sy], at(p.eL), at(p.hL), p.aL, p.spread, 1, true);

    if (doorLeaf) set(doorLeaf, { transform: `translate(${n(1152 * door)} 0) scale(${(1 - door * 0.82).toFixed(3)} 1)`, opacity: 1 });
  }

  // ---------- Moving ----------

  let last = performance.now();
  let time = Math.random() * 10;
  let nextBlink = 2;
  let blinking = 0;
  let talking = 0;
  let energy = 1;
  let speed = 4.2;
  let raf = 0;
  let alive = true;
  function frame(t) {
    if (!alive) return;
    const dt = Math.max(0, Math.min((t - last) / 1000, 0.1));
    last = t;
    time += dt;
    const k = 1 - Math.exp(-dt * speed);
    for (const key of NUMBERS) now[key] += (goal[key] - now[key]) * k;
    for (const key of POINTS) for (const i of [0, 1]) now[key][i] += (goal[key][i] - now[key][i]) * k;
    door += (doorGoal - door) * k;
    nextBlink -= dt;
    if (nextBlink <= 0) {
      blinking = 0.16;
      nextBlink = 1.8 + Math.random() * 3.4;
    }
    blinking = Math.max(0, blinking - dt);
    blink = blinking > 0 ? Math.abs(blinking - 0.08) / 0.08 : 1;
    const wanted = talking ? (0.25 + 0.75 * Math.abs(Math.sin(time * 11) * Math.sin(time * 4.3 + 1))) * energy : 0;
    jaw += (wanted - jaw) * Math.min(1, dt * 18);
    draw(time);
    raf = requestAnimationFrame(frame);
  }
  draw(time);
  raf = requestAnimationFrame(frame);

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const api = {
    svg,
    name: 'neutral',
    pose(name, { quick = false, snap = false } = {}) {
      api.name = name;
      goal = copy({ ...BASE, ...POSES[name], x: goal.x, rise: goal.rise });
      speed = quick ? 9 : 4.2;
      if (snap) Object.assign(now, copy(goal));
    },
    look(x, y) {
      goal.gx = x;
      goal.gy = y;
    },
    talk(on, power = 1) {
      talking = on ? 1 : 0;
      energy = power;
    },
    clock(k) {
      if (!clockMinute) return;
      // The interview starts at ten past eleven and lasts about half an hour on this clock.
      const minutes = 11 * 60 + 10 + k * 34;
      clockMinute.setAttribute('transform', `rotate(${(minutes % 60) * 6})`);
      clockHour.setAttribute('transform', `rotate(${(minutes / 60) * 30})`);
    },
    /** Comes in through the door and sits down. */
    async enter(pose = 'neutral') {
      api.pose(pose, { snap: true });
      Object.assign(now, { x: 430, rise: 128 });
      Object.assign(goal, { x: 430, rise: 128 });
      person.style.opacity = arms.style.opacity = 0;
      doorGoal = 1;
      await wait(500);
      person.style.transition = arms.style.transition = 'opacity .35s';
      person.style.opacity = arms.style.opacity = 1;
      speed = 2.6;
      goal.x = 0;
      await wait(1000);
      goal.rise = 0;
      doorGoal = 0;
      await wait(800);
      speed = 4.2;
    },
    /** Stands up and walks out. */
    async leave() {
      speed = 3;
      goal.rise = 128;
      doorGoal = 1;
      await wait(800);
      goal.x = 430;
      await wait(900);
      person.style.transition = arms.style.transition = 'opacity .4s';
      person.style.opacity = arms.style.opacity = 0;
      await wait(500);
      doorGoal = 0;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      svg.remove();
    },
  };
  api.clock(0);
  return api;
}

// ---------- Hair ----------

/** Always the same "random" numbers, so the hair does not change between two drawings. */
function seeded(seed) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
}

function drawHair(L, back, front) {
  const rnd = seeded(77);
  const curl = (g, x, y, r) => {
    s('circle', { cx: n(x), cy: n(y), r: n(r + 1.6), fill: L.hair }, g);
    s('circle', { cx: n(x - r * 0.18), cy: n(y - r * 0.2), r: n(r * 0.72), fill: L.hair2, opacity: 0.75 }, g);
    s('path', { d: `M${n(x - r * 0.5)} ${n(y)} A${n(r * 0.5)} ${n(r * 0.5)} 0 1 1 ${n(x + r * 0.2)} ${n(y + r * 0.44)}`, stroke: L.hair, 'stroke-width': 2, fill: 'none', opacity: 0.7 }, g);
  };
  if (L.style === 'curly') {
    s('path', { d: 'M-62 6 C-74 -60 -46 -104 0 -106 C46 -104 74 -60 62 6 Z', fill: L.hair }, back);
    for (let a = 188; a <= 352; a += 15) curl(back, Math.cos((a * Math.PI) / 180) * 63, -34 + Math.sin((a * Math.PI) / 180) * 64, 15 + rnd() * 5);
    for (const [x, y, r] of [[-55, -36, 13], [-46, -56, 15], [-26, -68, 16], [-4, -73, 16], [18, -70, 16], [38, -60, 15], [54, -40, 13], [-14, -88, 15], [10, -90, 15], [32, -80, 14], [-36, -80, 14], [-57, -18, 8], [57, -20, 8]]) curl(front, x, y, r);
  } else if (L.style === 'short') {
    s('path', { d: 'M-61 -6 C-70 -64 -42 -100 0 -101 C42 -100 70 -64 61 -6 L55 -30 C50 -56 30 -62 0 -62 C-30 -62 -50 -56 -55 -30 Z', fill: L.hair }, front);
    s('path', { d: 'M-40 -82 C-16 -96 18 -96 40 -82', stroke: L.hair2, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none', opacity: 0.6 }, front);
  } else if (L.style === 'back') {
    // Pulled back, with a bun behind.
    s('circle', { cx: 26, cy: -92, r: 25, fill: L.hair }, back);
    s('path', { d: 'M12 -100 C24 -112 42 -104 44 -88', stroke: L.hair2, 'stroke-width': 4, fill: 'none', opacity: 0.8 }, back);
    s('path', { d: 'M-62 6 C-74 -62 -44 -102 0 -102 C44 -102 74 -62 62 6 Z', fill: L.hair }, back);
    s('path', { d: 'M-60 2 C-66 -40 -58 -82 0 -96 C58 -82 66 -40 60 2 C56 -30 44 -58 4 -68 C-34 -60 -54 -34 -60 2 Z', fill: L.hair }, front);
    s('path', { d: 'M-50 -36 C-40 -62 -18 -78 6 -82 M50 -38 C44 -58 30 -72 14 -80', stroke: L.hair2, 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none', opacity: 0.75 }, front);
  } else {
    // Long, over the shoulders.
    s('path', { d: 'M-62 -20 C-74 -72 -44 -106 0 -106 C44 -106 74 -72 64 -20 C70 40 86 96 78 150 C64 162 46 158 40 144 C36 120 34 100 32 84 L-32 84 C-34 100 -36 120 -40 144 C-46 158 -64 162 -78 150 C-86 96 -70 40 -62 -20 Z', fill: L.hair }, back);
    s('path', { d: 'M-66 30 C-72 80 -70 116 -64 148 M66 30 C72 80 70 116 64 148', stroke: L.hair2, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none', opacity: 0.7 }, back);
    s('path', { d: 'M-60 22 C-68 -40 -52 -92 6 -96 C58 -92 68 -40 60 22 C58 -18 46 -52 12 -72 C-4 -44 -40 -34 -56 -26 C-58 -10 -59 6 -60 22 Z', fill: L.hair }, front);
    s('path', { d: 'M4 -88 C-22 -78 -42 -60 -50 -42 M20 -86 C40 -74 52 -54 56 -30', stroke: L.hair2, 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none', opacity: 0.8 }, front);
  }
}
