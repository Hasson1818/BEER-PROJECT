import { el } from '../../pilot-path/shared/screens.js';
import { runTestDay } from '../../pilot-path/shared/test-day.js';
import { MODULES as KH_MODULES } from '../../klal-haman/src/tests.js';

// יום מבחני שחקים. The kinds of tests come from prep sites (פזצט״א 28.07.2026, מכון נועם 2026): "מתמטיקה מומצאת",
// "רובוט חכם" (what the code that drives a robot does), "שפה מומצאת", agility and accuracy, and "שאלון 300".
// Every item here is made up by the game, new on every run. The real items were never published.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Four different non-negative numbers around `right`, as strings. */
function numChoices(right, spread = 5) {
  const set = new Set([right]);
  for (let guard = 0; set.size < 4 && guard < 80; guard++) {
    const v = right + rand(-spread, spread);
    if (v >= 0) set.add(v);
  }
  for (let k = 1; set.size < 4; k++) set.add(right + spread + k);
  return shuffle([...set]).map(String);
}

/** A bit of math kept left-to-right inside the Hebrew text. */
const math = (text) => {
  const s = el('bdi', 'hv-math', text);
  s.dir = 'ltr';
  return s;
};

function question(...parts) {
  const p = el('p', 'mt-q');
  for (const part of parts) p.append(typeof part === 'string' ? document.createTextNode(part) : part);
  return p;
}

// ---------- 1. Invented math ----------

// The rules are new every run: ◆ is always linear in b (so "which b gives…" has one answer), ▲ is built from ◆.
const DIAMONDS = [
  { text: 'a ◆ b = 2a − b', f: (a, b) => 2 * a - b, ok: (a, b) => b <= 2 * a },
  { text: 'a ◆ b = a + 2b', f: (a, b) => a + 2 * b, ok: () => true },
  { text: 'a ◆ b = a × b − a', f: (a, b) => a * b - a, ok: (a, b) => b >= 1 },
  { text: 'a ◆ b = 3a − 2b', f: (a, b) => 3 * a - 2 * b, ok: (a, b) => 2 * b <= 3 * a },
  { text: 'a ◆ b = (a + b) × 2', f: (a, b) => (a + b) * 2, ok: () => true },
];
const TRIANGLES = [
  { text: 'a ▲ b = (a ◆ b) + a', f: (a, b, D) => D.f(a, b) + a, ok: (a, b, D) => D.ok(a, b) },
  { text: 'a ▲ b = (b ◆ a) + 1', f: (a, b, D) => D.f(b, a) + 1, ok: (a, b, D) => D.ok(b, a) },
  { text: 'a ▲ b = (a ◆ b) × 2', f: (a, b, D) => D.f(a, b) * 2, ok: (a, b, D) => D.ok(a, b) },
];

function inventedMathModule() {
  const D = pick(DIAMONDS);
  const T = pick(TRIANGLES);
  let n = 0; // which question of the section: the difficulty grows (one rule, two rules, backwards)
  const sheet = () => {
    const box = el('div', 'kh-sheet hv-rules');
    box.append(el('b', '', 'דף החוקים'));
    for (const r of [D.text, T.text]) {
      const p = el('p', '');
      p.append(math(r));
      box.append(p);
    }
    return box;
  };
  const pair = (test) => {
    for (let guard = 0; guard < 200; guard++) {
      const a = rand(1, 7);
      const b = rand(1, 7);
      if (test(a, b)) return [a, b];
    }
    return [3, 2];
  };
  function make() {
    const kind = n < 2 ? 'one' : n < 4 ? 'two' : 'back';
    n++;
    if (kind === 'one') {
      const [a, b] = pair((x, y) => D.ok(x, y));
      const right = D.f(a, b);
      return { prompt: [sheet(), question('כמה זה ', math(`${a} ◆ ${b}`), '?')], choices: numChoices(right), answer: String(right) };
    }
    if (kind === 'two') {
      if (Math.random() < 0.5) {
        const [a, b] = pair((x, y) => T.ok(x, y, D) && T.f(x, y, D) <= 80);
        const right = T.f(a, b, D);
        return { prompt: [sheet(), question('כמה זה ', math(`${a} ▲ ${b}`), '?')], choices: numChoices(right, 6), answer: String(right) };
      }
      const [a, b] = pair((x, y) => D.ok(x, y) && D.f(x, y) >= 0);
      const inner = D.f(a, b);
      const c = rand(1, 4);
      const ok = D.ok(inner, c) && D.f(inner, c) >= 0 && D.f(inner, c) <= 90;
      if (!ok) {
        n--;
        return make();
      }
      const right = D.f(inner, c);
      return { prompt: [sheet(), question('כמה זה ', math(`(${a} ◆ ${b}) ◆ ${c}`), '?')], choices: numChoices(right, 6), answer: String(right) };
    }
    // Backwards: which b gives the result?
    const [a, b] = pair((x, y) => D.ok(x, y) && D.f(x, y) >= 0);
    const r = D.f(a, b);
    return { prompt: [sheet(), question('איזה b נותן ', math(`${a} ◆ b = ${r}`), '?')], choices: numChoices(b, 3), answer: String(b) };
  }
  return {
    id: 'math',
    title: 'מתמטיקה מומצאת',
    // runTestDay reads `intro` every time it shows the section card (before the practice and before the real run),
    // so this is where the question counter starts again.
    get intro() {
      n = 0;
      return [
        'לפי אתרי הכנה: יש ביום שחקים מבחן "מתמטיקה מומצאת". מקבלים דף חוקים של פעולות שלא קיימות, ומחשבים לפיהם.',
        'שש שאלות ב־120 שניות: קודם חוק אחד, אחר כך שני חוקים יחד, ובסוף שאלה הפוכה.',
        'החוקים והשאלות מקוריים של המשחק, ומשתנים בכל משחק.',
      ];
    },
    make,
    count: 6,
    seconds: 120,
  };
}

// ---------- 2. The smart robot ----------

const SIZE = 5;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const ARROWS = ['▲', '▶', '▼', '◀'];

/** Run a program: [{ op: 'F'|'R'|'L'|'IFWALL', body?, n? }] with op 'REP' for "repeat n times". */
function runProgram(program, start, walls) {
  let { x, y, d } = start;
  const blocked = (cx, cy) => cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE || walls.has(`${cx},${cy}`);
  const exec = (cmds) => {
    for (const c of cmds) {
      if (c.op === 'F') {
        if (!blocked(x + DX[d], y + DY[d])) {
          x += DX[d];
          y += DY[d];
        }
      } else if (c.op === 'R') d = (d + 1) % 4;
      else if (c.op === 'L') d = (d + 3) % 4;
      else if (c.op === 'IFWALL') {
        if (blocked(x + DX[d], y + DY[d])) d = (d + 1) % 4;
      } else if (c.op === 'REP') for (let k = 0; k < c.n; k++) exec(c.body);
    }
  };
  exec(program);
  return { x, y, d };
}

const F = { op: 'F' };
const R = { op: 'R' };
const L = { op: 'L' };
const TEMPLATES = [
  () => [{ op: 'REP', n: rand(2, 3), body: [F] }, R, { op: 'REP', n: rand(2, 3), body: [F] }],
  () => [L, { op: 'REP', n: rand(3, 4), body: [{ op: 'IFWALL' }, F] }],
  () => [F, F, L, { op: 'REP', n: rand(2, 3), body: [F] }, R, F],
  () => [{ op: 'REP', n: rand(2, 3), body: [F, R] }, F],
  () => [R, { op: 'REP', n: rand(2, 4), body: [F] }, L, F],
];

/** The program as Hebrew lines: [{ text, indent, rep? }]. */
function programLines(program) {
  const lines = [];
  const say = (c, indent) => {
    if (c.op === 'F') lines.push({ text: 'צעד קדימה', indent });
    else if (c.op === 'R') lines.push({ text: 'פנה ימינה', indent });
    else if (c.op === 'L') lines.push({ text: 'פנה שמאלה', indent });
    else if (c.op === 'IFWALL') lines.push({ text: 'אם יש קיר לפניך: פנה ימינה', indent });
    else if (c.op === 'REP') {
      lines.push({ text: `חזור ${c.n} פעמים:`, indent, rep: c });
      for (const b of c.body) say(b, indent + 1);
    }
  };
  for (const c of program) say(c, 0);
  return lines;
}

const clone = (program) => program.map((c) => (c.op === 'REP' ? { ...c, body: clone(c.body) } : c));
const mirror = (program) => program.map((c) => (c.op === 'R' ? L : c.op === 'L' ? R : c.op === 'REP' ? { ...c, body: mirror(c.body) } : c));

function codeBlock(lines, changed) {
  const list = el('ol', 'hv-code');
  for (const line of lines) {
    const li = el('li', `hv-indent-${line.indent}${line.rep === changed && changed ? ' changed' : ''}`, line.text);
    list.append(li);
  }
  return list;
}

/** The board: walls, the robot with its arrow, numbered marks (clickable) and an optional star. */
function board({ start, walls, marks = [], star }) {
  const grid = el('div', 'hv-grid');
  grid.dir = 'ltr';
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cell = el('div', 'hv-cell');
      const key = `${x},${y}`;
      if (walls.has(key)) cell.classList.add('wall');
      if (star && star.x === x && star.y === y) cell.append(el('span', 'hv-star', '★'));
      if (start.x === x && start.y === y) cell.append(el('span', 'hv-robot', ARROWS[start.d]));
      const mark = marks.findIndex((m) => m.x === x && m.y === y);
      if (mark >= 0) {
        const label = String(mark + 1);
        const tag = el('span', 'hv-mark', label);
        cell.classList.add('marked');
        // Clicking the mark on the board is the same as clicking its answer button.
        cell.addEventListener('click', () => {
          const item = cell.closest('.mt-item');
          const b = [...(item?.querySelectorAll('.mt-choice') ?? [])].find((x2) => x2.querySelector('.mt-text')?.textContent === label);
          b?.click();
        });
        cell.append(tag);
      }
      grid.append(cell);
    }
  }
  return grid;
}

function describeMove(dx, dy) {
  if (!dx && !dy) return 'שום דבר: הרובוט ייעצר באותה משבצת';
  const part = (n, one, many) => (n === 1 ? `משבצת אחת ${one}` : `${n} משבצות ${many}`);
  const parts = [];
  if (dy) parts.push(part(Math.abs(dy), dy < 0 ? 'למעלה' : 'למטה', dy < 0 ? 'למעלה' : 'למטה'));
  if (dx) parts.push(part(Math.abs(dx), dx > 0 ? 'ימינה' : 'שמאלה', dx > 0 ? 'ימינה' : 'שמאלה'));
  return `הרובוט ייעצר ${parts.join(' ו')}`;
}

function robotModule() {
  let n = 0;
  const setup = () => {
    for (let guard = 0; guard < 300; guard++) {
      const program = pick(TEMPLATES)();
      const start = { x: rand(0, 4), y: rand(0, 4), d: rand(0, 3) };
      const walls = new Set();
      while (walls.size < rand(2, 4)) {
        const k = `${rand(0, 4)},${rand(0, 4)}`;
        if (k !== `${start.x},${start.y}`) walls.add(k);
      }
      const end = runProgram(program, start, walls);
      const moved = Math.abs(end.x - start.x) + Math.abs(end.y - start.y);
      if (moved >= 2) return { program, start, walls, end };
    }
    const program = [{ op: 'REP', n: 3, body: [F] }, R, { op: 'REP', n: 2, body: [F] }];
    const start = { x: 0, y: 4, d: 0 };
    const walls = new Set(['3,0']);
    return { program, start, walls, end: runProgram(program, start, walls) };
  };
  function whereItem() {
    const s = setup();
    const { program, start, walls, end } = s;
    // Wrong answers from typical mistakes: turning the other way, one repeat too many or too few, ignoring walls.
    const wrong = [];
    const add = (p) => {
      if (p.x < 0 || p.y < 0 || p.x >= SIZE || p.y >= SIZE || walls.has(`${p.x},${p.y}`)) return;
      if ((p.x === end.x && p.y === end.y) || (p.x === start.x && p.y === start.y)) return;
      if (wrong.some((w) => w.x === p.x && w.y === p.y)) return;
      wrong.push({ x: p.x, y: p.y });
    };
    add(runProgram(mirror(program), start, walls));
    const rep = program.find((c) => c.op === 'REP');
    if (rep) {
      for (const delta of [1, -1]) {
        const p2 = clone(program);
        const r2 = p2.find((c) => c.op === 'REP');
        r2.n = Math.max(1, rep.n + delta);
        add(runProgram(p2, start, walls));
      }
    }
    add(runProgram(program, start, new Set()));
    for (let guard = 0; wrong.length < 3 && guard < 100; guard++) add({ x: end.x + rand(-2, 2), y: end.y + rand(-2, 2) });
    for (let guard = 0; wrong.length < 3 && guard < 100; guard++) add({ x: rand(0, 4), y: rand(0, 4) });
    const marks = shuffle([{ x: end.x, y: end.y, right: true }, ...wrong.slice(0, 3)]);
    const answer = String(marks.findIndex((m) => m.right) + 1);
    const wrap = el('div', 'hv-robot-q');
    wrap.append(codeBlock(programLines(program)), board({ start, walls, marks }));
    return {
      prompt: [wrap, el('p', 'mt-q', 'איפה הרובוט יעצור? (אפשר ללחוץ על המספר בלוח)')],
      choices: marks.map((_, k) => String(k + 1)),
      answer,
      keepOrder: true,
      big: true,
    };
  }
  function changeItem() {
    for (let guard = 0; guard < 200; guard++) {
      const s = setup();
      const rep = s.program.find((c) => c.op === 'REP');
      if (!rep) continue;
      const changed = clone(s.program);
      const r2 = changed.find((c) => c.op === 'REP');
      r2.n = rep.n + 1;
      const end2 = runProgram(changed, s.start, s.walls);
      const dx = end2.x - s.end.x;
      const dy = end2.y - s.end.y;
      const right = describeMove(dx, dy);
      const options = new Set([right]);
      for (const [x, y] of [
        [0, 0],
        [dx, dy - 1],
        [dx + 1, dy],
        [-dx, -dy],
        [dx, dy + 1],
        [dx - 1, dy],
        [1, 0],
        [0, -1],
      ]) {
        if (options.size >= 4) break;
        options.add(describeMove(x, y));
      }
      const lines = programLines(changed);
      const wrap = el('div', 'hv-robot-q');
      const lineNo = lines.findIndex((l) => l.rep === r2) + 1;
      wrap.append(codeBlock(lines, r2), board({ start: s.start, walls: s.walls, star: s.end }));
      return {
        prompt: [
          wrap,
          el('p', 'kh-note', `★ = איפה שהרובוט עצר בקוד המקורי. עכשיו שורה ${lineNo} שונתה: ${rep.n} הפך ל־${rep.n + 1}.`),
          el('p', 'mt-q', 'מה ישתנה?'),
        ],
        choices: shuffle([...options]),
        answer: right,
      };
    }
    return whereItem();
  }
  function make() {
    const k = n++;
    return k === 2 || k === 4 ? changeItem() : whereItem();
  }
  return {
    id: 'robot',
    title: 'רובוט חכם',
    // As above: the section card resets the counter.
    get intro() {
      n = 0;
      return [
        'לפי אתר הכנה: במבחן "רובוט חכם" שואלים מה עושה קוד שמפעיל רובוט.',
        'הרובוט מתחיל במשבצת עם החץ, ופונה לכיוון החץ. "פנה ימינה" = סיבוב עם כיוון השעון. קיר (משבצת כהה) או קצה הלוח עוצרים צעד: הרובוט נשאר במקום.',
        'חמש שאלות ב־150 שניות. הקוד והלוחות של המשחק.',
      ];
    },
    make,
    count: 5,
    seconds: 150,
  };
}

// ---------- 3–4. From the כלל חמ״ן test day: the invented language and the pair comparison ----------

const khLanguage = KH_MODULES.find((m) => m.id === 'language');
const khPairs = KH_MODULES.find((m) => m.id === 'pairs');

export function shachakimModules() {
  return [
    inventedMathModule(),
    robotModule(),
    {
      ...khLanguage,
      intro: [
        'לפי אתרי הכנה: גם ביום שחקים יש "שפה מומצאת". מקבלים דף חוקים של שפה שלא קיימת, ומתרגמים.',
        'ארבע שאלות ב־120 שניות. דף החוקים מופיע מעל כל שאלה. השפה הומצאה בשביל המשחק.',
      ],
      count: 4,
      seconds: 120,
    },
    {
      ...khPairs,
      title: 'זריזות ודיוק',
      intro: ['לפי אתר הכנה: יש מבדקי זריזות ודיוק. כאן: שתי שורות של אותיות ומספרים, זהות או שונות?', 'עשר שאלות ב־45 שניות. מהר, אבל בדיוק.'],
    },
  ];
}

/** The test day at the computers. Resolves to { results: {id: {score}}, practiced }. */
export function runShachakim(game) {
  return runTestDay(game, {
    url: 'https://sorting.intelligence.idf.il/shachakim',
    logo: 'שחקים',
    logoClass: 'hv-logo',
    title: 'יום מבחני שחקים',
    sub: 'אולם המחשבים · היום ארוך, יש הפסקות',
    idText: '3291 …',
    brief: {
      title: 'לפני שמתחילים',
      lines: [
        'המשגיחה: "בוקר טוב. היום ממיינים לתשע התוכניות של שחקים. בסוף כל אחד יקבל ציוני המשך."',
        '"זה יום ארוך: כ־8 שעות, עם שלוש הפסקות של רבע שעה. אל תיתקעו על שאלה אחת."',
        '"ובסוף שאלון אישי. ענו בכנות."',
      ],
    },
    modules: shachakimModules(),
    note: 'סוגי המבחנים לפי אתרי הכנה (2026). השאלות, מספר השאלות והזמנים של המשחק. במציאות היום נמשך כ־8 שעות.',
    endTitle: 'המבחנים הממוחשבים הסתיימו',
    endSub: 'הפסקה אחרונה, ואחריה שאלון 300.',
  });
}
