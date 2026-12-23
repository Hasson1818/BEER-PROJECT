// The spatial test of בינה. Three kinds of questions, all generated from numbers, so the right answer is computed and not
// typed in: how many cubes are in a stack (with hidden ones), which net folds into a cube (and what ends up opposite what),
// and which shape is a rotation and not a mirror image. The official page only says there is a "מבחן תפיסה מרחבית"; the kinds
// of questions are the game's own. `.devtools/atuda-bot.js` (check) solves many seeds again with other algorithms.

const NS = 'http://www.w3.org/2000/svg';

/** A small seeded random generator (mulberry32): the same seed always gives the same test. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const shuffle = (rand, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// ---------- The camera ----------
// z is up. The camera looks from the +x +y +z corner, from far away (no perspective), at angles where no two cubes of the
// grid land on the same place in the picture.

function camera(azimuth, elevation) {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  const to = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; // from the scene to the camera
  const right = [-Math.sin(a), Math.cos(a), 0];
  const up = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return { to, project: (p) => [dot(p, right), -dot(p, up)], depth: (p) => dot(p, to) };
}
export const STACK_VIEW = { azimuth: 38, elevation: 36 };
export const SHAPE_VIEW = { azimuth: 33, elevation: 27 };
const STACK_CAM = camera(STACK_VIEW.azimuth, STACK_VIEW.elevation);
const SHAPE_CAM = camera(SHAPE_VIEW.azimuth, SHAPE_VIEW.elevation);

/** The three faces of a cube that the camera can see, as four corners each (cube at [x, y, z], side 1). */
const FACES = [
  { id: 'top', normal: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { id: 'x', normal: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { id: 'y', normal: [0, 1, 0], corners: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },
];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const keyOf = (c) => c.join(',');

/** Is this point hidden from the camera by one of the cubes? */
function hidden(point, cubes, cam) {
  const eps = 1e-6;
  return cubes.some((c) => {
    let near = eps;
    let far = Infinity;
    for (let k = 0; k < 3; k++) {
      const t1 = (c[k] - point[k]) / cam.to[k];
      const t2 = (c[k] + 1 - point[k]) / cam.to[k];
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
    }
    return far - near > eps;
  });
}

/** How much of a face the camera sees, 0..1 (a 6 × 6 grid of points on it). */
function faceShare(cube, face, cubes, cam) {
  const [o, a, , b] = face.corners.map((c) => add(cube, c));
  let seen = 0;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const s = (i + 0.5) / 6;
      const t = (j + 0.5) / 6;
      const p = [0, 1, 2].map((k) => o[k] + (a[k] - o[k]) * s + (b[k] - o[k]) * t);
      if (!hidden(p, cubes, cam)) seen++;
    }
  return seen / 36;
}

// ---------- Drawing ----------

const svg = (className, box, label) => {
  const node = document.createElementNS(NS, 'svg');
  node.setAttribute('class', className);
  node.setAttribute('viewBox', box.map((v) => Math.round(v * 100) / 100).join(' '));
  node.setAttribute('role', 'img');
  if (label) node.setAttribute('aria-label', label);
  return node;
};
const shape = (tag, attrs) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};
const points = (list) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
const UNIT = 40;
const SHADES = { top: '#ffd98a', x: '#d98b3a', y: '#f0ae55' };
const BLUES = { top: '#a9d4ff', x: '#3d6fb4', y: '#6fa3e0' };

/** Draw unit cubes with a camera: the far ones first, and only the faces that nothing touches. */
function drawCubes(cubes, cam, { shades = SHADES, floor = null, label = '', className = 'at-cubes', numbers = null } = {}) {
  const has = new Set(cubes.map(keyOf));
  const flat = (p) => cam.project(p).map((v) => v * UNIT);
  const nodes = [];
  const all = [];
  if (floor) {
    for (let x = 0; x < floor; x++)
      for (let y = 0; y < floor; y++) {
        const poly = [[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]].map(flat);
        all.push(...poly);
        nodes.push(shape('polygon', { points: points(poly), class: 'at-floor' }));
      }
  }
  for (const c of [...cubes].sort((a, b) => cam.depth(a) - cam.depth(b))) {
    for (const face of FACES) {
      if (has.has(keyOf(add(c, face.normal)))) continue;
      const poly = face.corners.map((k) => flat(add(c, k)));
      all.push(...poly);
      nodes.push(shape('polygon', { points: points(poly), fill: shades[face.id], class: 'at-face' }));
    }
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const pad = 8;
  const node = svg(className, [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad], label);
  node.append(...nodes);
  if (numbers) {
    for (const { at, text } of numbers) {
      const [x, y] = flat(at);
      const t = shape('text', { x: x.toFixed(1), y: (y + 6).toFixed(1), class: 'at-cube-number', 'text-anchor': 'middle' });
      t.textContent = text;
      node.append(t);
    }
  }
  return node;
}

// ---------- 1. The stack ----------

const GRID = 3;
export function cubesOf(heights) {
  const cubes = [];
  for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) for (let z = 0; z < heights[x][y]; z++) cubes.push([x, y, z]);
  return cubes;
}

/** Every column's top (or its empty floor square) has to be seen: then the picture fits one stack only. */
function columnShare(heights, cubes, x, y) {
  return faceShare([x, y, heights[x][y] - 1], FACES[0], cubes, STACK_CAM);
}

export function makeStack(rand, hard = false) {
  const [low, high] = hard ? [13, 18] : [9, 12];
  for (;;) {
    const heights = Array.from({ length: GRID }, () => Array.from({ length: GRID }, () => Math.floor(rand() * 4)));
    const cubes = cubesOf(heights);
    if (cubes.length < low || cubes.length > high) continue;
    const cells = [...Array(GRID * GRID).keys()].map((k) => [Math.floor(k / GRID), k % GRID]);
    if (cells.some(([x, y]) => columnShare(heights, cubes, x, y) < 0.25)) continue;
    const has = new Set(cubes.map(keyOf));
    const seen = cubes.filter((c) => FACES.some((f) => !has.has(keyOf(add(c, f.normal))) && faceShare(c, f, cubes, STACK_CAM) > 0.02)).length;
    const total = cubes.length;
    if (total - seen < (hard ? 3 : 2)) continue;
    const wrong = [...new Set([seen, total - 1, total + 1, total + 2])].filter((v) => v !== total).slice(0, 3);
    const options = [total, ...wrong].sort((a, b) => a - b);
    return {
      kind: 'stack', hard,
      q: 'כמה קוביות יש בערימה, כולל אלה שלא רואים?',
      help: 'אין קוביות באוויר: מתחת לכל קובייה יש קוביות עד הרצפה.',
      options: options.map(String),
      answer: options.indexOf(total),
      data: { heights, seen, total },
    };
  }
}

export const drawStack = (heights, solved = false) =>
  drawCubes(cubesOf(heights), STACK_CAM, {
    floor: GRID,
    label: 'ערימה של קוביות',
    className: 'at-cubes at-stack',
    // An empty square has no number: its middle can be behind a cube.
    numbers: solved ? heights.flatMap((row, x) => row.map((h, y) => ({ at: [x + 0.5, y + 0.5, h], text: h ? String(h) : '' }))) : null,
  });

// ---------- 2. Nets ----------

const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const flips = [
  ([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x],
  ([x, y]) => [-x, y], ([x, y]) => [y, x], ([x, y]) => [x, -y], ([x, y]) => [-y, -x],
];
const settle = (cells) => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const flatKey = (cells) => settle(cells).map(keyOf).join(' ');
const canonFlat = (cells) => flips.map((f) => flatKey(cells.map(f))).sort()[0];

/** All 35 shapes made of six squares, up to turning and flipping. */
function hexominoes() {
  let level = new Map([[canonFlat([[0, 0]]), [[0, 0]]]]);
  for (let n = 1; n < 6; n++) {
    const next = new Map();
    for (const cells of level.values()) {
      const has = new Set(cells.map(keyOf));
      for (const c of cells)
        for (const d of NEXT) {
          const cell = [c[0] + d[0], c[1] + d[1]];
          if (has.has(keyOf(cell))) continue;
          const grown = [...cells, cell];
          next.set(canonFlat(grown), settle(grown));
        }
    }
    level = next;
  }
  return [...level.values()];
}

/** Roll a die over the squares: which side of the cube does each square become? Six different sides = a real net. */
export function rollFaces(cells) {
  const has = new Set(cells.map(keyOf));
  const faces = new Map();
  // die = [bottom, top, +x side, −x side, +y side, −y side]; opposite sides are 0–1, 2–3, 4–5
  const roll = {
    '1,0': ([b, t, e, w, n, s]) => [e, w, t, b, n, s],
    '-1,0': ([b, t, e, w, n, s]) => [w, e, b, t, n, s],
    '0,1': ([b, t, e, w, n, s]) => [n, s, e, w, t, b],
    '0,-1': ([b, t, e, w, n, s]) => [s, n, e, w, b, t],
  };
  const walk = (cell, die) => {
    faces.set(keyOf(cell), die[0]);
    for (const d of NEXT) {
      const to = [cell[0] + d[0], cell[1] + d[1]];
      if (has.has(keyOf(to)) && !faces.has(keyOf(to))) walk(to, roll[keyOf(d)](die));
    }
  };
  walk(cells[0], [0, 1, 2, 3, 4, 5]);
  return cells.map((c) => faces.get(keyOf(c)));
}
const isNet = (cells) => new Set(rollFaces(cells)).size === 6;

let bank = null;
export function nets() {
  if (!bank) {
    const all = hexominoes();
    const size = (c) => [Math.max(...c.map((p) => p[0])) + 1, Math.max(...c.map((p) => p[1])) + 1];
    bank = {
      all,
      good: all.filter(isNet),
      // Wrong nets that look possible: not a bar of five or six squares.
      bad: all.filter((c) => !isNet(c) && Math.max(...size(c)) <= 4),
    };
  }
  return bank;
}

export function makeNet(rand) {
  const { good, bad } = nets();
  const turn = (cells) => settle(cells.map(pick(rand, flips)));
  const right = turn(pick(rand, good));
  const wrong = shuffle(rand, bad).slice(0, 3).map(turn);
  const options = shuffle(rand, [right, ...wrong]);
  return {
    kind: 'net',
    q: 'איזו פריסה מתקפלת לקובייה סגורה?',
    help: 'בדמיון: מרימים את הצדדים. שתי פאות לא יכולות ליפול על אותו מקום.',
    options,
    answer: options.indexOf(right),
    data: { cells: options },
  };
}

const MARKS = ['★', '●', '▲', '■', '◆', '✚'];
export function makeOpposite(rand) {
  const cells = settle(pick(rand, nets().good).map(pick(rand, flips)));
  const faces = rollFaces(cells);
  const marks = shuffle(rand, MARKS);
  const star = marks.indexOf('★');
  const across = faces.indexOf(faces[star] ^ 1); // the sides are numbered so that opposite ones differ in the last bit
  const others = shuffle(rand, marks.filter((m, k) => k !== star && k !== across)).slice(0, 3);
  const options = shuffle(rand, [marks[across], ...others]);
  return {
    kind: 'opposite',
    q: 'מקפלים את הפריסה לקובייה. מה נמצא מול הפאה עם ★?',
    help: '"מול": הפאה שבצד השני של הקובייה.',
    options,
    answer: options.indexOf(marks[across]),
    data: { cells, marks, star, across },
  };
}

/** A net, flat (fold = 0) or on its way to a cube (fold = 1). `marks` are written on the flat squares. */
export function drawNet(cells, { fold = 0, marks = null, hot = [], className = 'at-net' } = {}) {
  // The middle square stays on the table; every other square turns around the edge it shares with the one before it.
  const has = new Map(cells.map((c, k) => [keyOf(c), k]));
  const cx = cells.reduce((s, c) => s + c[0], 0) / 6;
  const cy = cells.reduce((s, c) => s + c[1], 0) / 6;
  const root = cells.map((c, k) => [Math.hypot(c[0] - cx, c[1] - cy), k]).sort((a, b) => a[0] - b[0])[0][1];
  const place = new Map([[root, (p) => p]]);
  const queue = [root];
  const angle = (fold * Math.PI) / 2;
  while (queue.length) {
    const k = queue.shift();
    const [x, y] = cells[k];
    for (const d of NEXT) {
      const j = has.get(keyOf([x + d[0], y + d[1]]));
      if (j === undefined || place.has(j)) continue;
      const axis = d[0] ? 0 : 1; // the direction we moved in
      const edge = d[axis] > 0 ? cells[k][axis] + 1 : cells[k][axis];
      const parent = place.get(k);
      place.set(j, (p) => {
        const away = (p[axis] - edge) * d[axis];
        const q = [...p];
        q[axis] = edge + d[axis] * (away * Math.cos(angle) - p[2] * Math.sin(angle));
        q[2] = away * Math.sin(angle) + p[2] * Math.cos(angle);
        return parent(q);
      });
      queue.push(j);
    }
  }
  // Flat: seen from above. Folding: the camera comes down to the side.
  const tilt = Math.min(1, fold * 1.6);
  const cam = camera(90 - 32 * tilt, 90 - 52 * tilt);
  const quads = cells.map(([x, y], k) => {
    const corners = [[x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0]].map(place.get(k));
    const middle = [0, 1, 2].map((a) => corners.reduce((s, c) => s + c[a], 0) / 4);
    return { k, flat: corners.map((c) => cam.project(c).map((v) => v * UNIT)), at: cam.project(middle).map((v) => v * UNIT), depth: cam.depth(middle) };
  });
  const xs = quads.flatMap((q) => q.flat.map((p) => p[0]));
  const ys = quads.flatMap((q) => q.flat.map((p) => p[1]));
  // A fixed window, so the net does not jump while it folds.
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const node = svg(className, [mx - 86, my - 86, 172, 172], 'פריסה של שישה ריבועים');
  for (const q of quads.sort((a, b) => a.depth - b.depth)) {
    node.append(shape('polygon', { points: points(q.flat), class: `at-net-face${hot.includes(q.k) ? ' hot' : ''}`, 'fill-opacity': fold > 0.05 ? 0.82 : 1 }));
    if (marks) {
      const t = shape('text', { x: q.at[0].toFixed(1), y: (q.at[1] + 8).toFixed(1), class: 'at-net-mark', 'text-anchor': 'middle' });
      t.textContent = marks[q.k];
      node.append(t);
    }
  }
  return node;
}

// ---------- 3. Rotation or mirror ----------

const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const TURNS = PERMS.flatMap((p) =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((bits) => p.map((axis, row) => [0, 1, 2].map((col) => (col === axis ? (bits & (1 << row) ? -1 : 1) : 0)))),
).filter((m) => det(m) === 1); // the 24 ways to turn a cube
const turnCubes = (cubes, m) => cubes.map((c) => m.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]));
const settle3 = (cubes) => {
  const low = [0, 1, 2].map((k) => Math.min(...cubes.map((c) => c[k])));
  return cubes.map((c) => c.map((v, k) => v - low[k])).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
};
const solidKey = (cubes) => settle3(cubes).map(keyOf).join(' ');
const canonSolid = (cubes) => TURNS.map((m) => solidKey(turnCubes(cubes, m))).sort()[0];
const mirror = (cubes) => cubes.map(([x, y, z]) => [-x, y, z]);

/** Can every cube of the shape be seen well from where the camera stands? */
const clear = (cubes) => {
  const has = new Set(cubes.map(keyOf));
  return cubes.every((c) => FACES.reduce((s, f) => s + (has.has(keyOf(add(c, f.normal))) ? 0 : faceShare(c, f, cubes, SHAPE_CAM)), 0) >= 0.7);
};

/** A bent line of cubes: three straight pieces, each one square to the one before it, not all in one plane. */
function snake(rand, hard) {
  const axes = shuffle(rand, [0, 1, 2]);
  const lengths = hard ? [2, 2, 2] : [2, 1, 2];
  if (hard) lengths[Math.floor(rand() * 3)] = 1;
  const cubes = [[0, 0, 0]];
  axes.forEach((axis, k) => {
    const dir = rand() < 0.5 ? 1 : -1;
    for (let s = 0; s < lengths[k]; s++) {
      const c = [...cubes.at(-1)];
      c[axis] += dir;
      cubes.push(c);
    }
  });
  if (hard) {
    // One more cube on the side of the line, so that the ends are not enough.
    const at = cubes[1];
    const dir = [0, 0, 0];
    dir[axes[1]] = rand() < 0.5 ? 1 : -1;
    const extra = add(at, dir);
    if (!cubes.some((c) => keyOf(c) === keyOf(extra))) cubes.push(extra);
  }
  return cubes;
}

export function makeRotation(rand, hard = false) {
  for (;;) {
    const base = snake(rand, hard);
    const own = canonSolid(base);
    const other = canonSolid(mirror(base));
    if (own === other) continue; // it has to be different from its mirror image
    // Almost the same: the last cube sits somewhere else.
    const body = base.slice(0, -1);
    const spots = body.flatMap((c) => FACES.flatMap((f) => [add(c, f.normal), add(c, f.normal.map((v) => -v))])).filter((c) => !body.some((b) => keyOf(b) === keyOf(c)));
    const near = shuffle(rand, spots).map((c) => [...body, c]).find((c) => ![own, other].includes(canonSolid(c)));
    if (!near) continue;
    const poses = (cubes) => shuffle(rand, TURNS).map((m) => settle3(turnCubes(cubes, m))).filter(clear);
    const mine = poses(base);
    const flipped = poses(mirror(base));
    const odd = poses(near);
    if (mine.length < 2 || flipped.length < 2 || !odd.length) continue;
    const [asked, right] = mine;
    if (solidKey(asked) === solidKey(right) || solidKey(flipped[0]) === solidKey(flipped[1])) continue;
    const options = shuffle(rand, [right, flipped[0], flipped[1], odd[0]]);
    return {
      kind: 'rotation', hard,
      q: 'איזו צורה היא אותה צורה, רק מסובבת?',
      help: 'היזהרו מתמונת ראי: היא נראית דומה, ואי אפשר להגיע אליה בסיבוב.',
      options,
      answer: options.indexOf(right),
      data: { asked, options, kinds: options.map((o) => (o === right ? 'same' : o === odd[0] ? 'near' : 'mirror')) },
    };
  }
}
export const drawShape = (cubes, { main = false } = {}) => drawCubes(cubes, SHAPE_CAM, { shades: main ? SHADES : BLUES, label: 'צורה מקוביות', className: `at-cubes at-shape${main ? ' main' : ''}` });

// ---------- The whole test ----------

/** Six questions, from the easier to the harder. */
export function spatialTest(seed) {
  const rand = rng(seed);
  return [makeStack(rand), makeNet(rand), makeRotation(rand), makeOpposite(rand), makeStack(rand, true), makeRotation(rand, true)];
}
