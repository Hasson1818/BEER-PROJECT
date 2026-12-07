import { el } from '../../pilot-path/shared/screens.js';
import { runTestDay } from '../../pilot-path/shared/test-day.js';

// The computer tests of the מקצועות המחשב day. The kinds of sections come from prep sites (flowcharts, an invented
// programming language with "what is the value at the end" questions, code reading "להב", binary and rules,
// information retrieval, English). Every item is made up by the game, and most are generated anew each time.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

function numberChoices(right, spread = 4) {
  const set = new Set([right]);
  for (let guard = 0; set.size < 4 && guard < 80; guard++) set.add(right + rand(-spread, spread));
  for (let k = 1; set.size < 4; k++) set.add(right + spread + k);
  return shuffle([...set]).map(String);
}

// ---------- 1. Flowcharts ----------

function flowItem() {
  const limit = pick([20, 25, 30]);
  const add = rand(2, 5);
  const mul = pick([2, 3]);
  const start = rand(1, 7);
  let x = start;
  let rounds = 0;
  while (x <= limit && rounds < 20) {
    x = x % 2 === 0 ? x + add : x * mul;
    rounds++;
  }
  const chart = el('div', 'mt-flow');
  for (const [cls, text] of [
    ['start', `התחלה: x = ${start}`],
    ['step', `בדיקה: אם x גדול מ־${limit}, עוברים לסוף`],
    ['step', `אם x זוגי: x = x + ${add}`],
    ['step', `אחרת: x = x × ${mul}`],
    ['loop', 'חוזרים לבדיקה'],
    ['end', 'סוף: מה הערך של x?'],
  ]) chart.append(el('div', `mt-box ${cls}`, text));
  return { prompt: [chart, el('p', 'mt-q', 'מה הערך של x בסוף?')], choices: numberChoices(x, 5), answer: String(x) };
}

// ---------- 2. The invented language ("מחשבון") ----------

// The game's own little language. Lines run top to bottom; "חזור" repeats the indented lines under it.
export const LANG_RULES = [
  ['שים A 5', 'A מקבל את הערך 5.'],
  ['הוסף A B', 'מוסיפים ל־A את הערך של B (או מספר).'],
  ['החסר A 2', 'מורידים מ־A את הערך (2).'],
  ['הכפל A 3', 'A כפול 3.'],
  ['אם A גדול מ־10 דלג', 'אם התנאי נכון, מדלגים על השורה הבאה (רק עליה).'],
  ['חזור 3:', 'מריצים 3 פעמים את השורות המוזזות שמתחת.'],
  ['רשימה L = [4, 7, 1]', 'האיבר הראשון הוא L[1] (כאן 4). המספור מתחיל ב־1.'],
];

/** Run a program. Ops: set, add, sub, mul, skip (if v > n skip the next line), loop {n, body}, list, take. */
function run(ops, vars = {}) {
  const value = (x) => (typeof x === 'number' ? x : vars[x]);
  const block = (list) => {
    for (let i = 0; i < list.length; i++) {
      const op = list[i];
      if (op.op === 'set') vars[op.v] = value(op.x);
      else if (op.op === 'add') vars[op.v] += value(op.x);
      else if (op.op === 'sub') vars[op.v] -= value(op.x);
      else if (op.op === 'mul') vars[op.v] *= value(op.x);
      else if (op.op === 'skip' && vars[op.v] > op.n) i++;
      else if (op.op === 'loop') for (let k = 0; k < op.n; k++) block(op.body);
      else if (op.op === 'list') vars[op.v] = op.items;
      else if (op.op === 'take') vars[op.v] = vars[op.list][op.i - 1];
    }
  };
  block(ops);
  return vars;
}

function lineText(op) {
  switch (op.op) {
    case 'set':
      return `שים ${op.v} ${op.x}`;
    case 'add':
      return `הוסף ${op.v} ${op.x}`;
    case 'sub':
      return `החסר ${op.v} ${op.x}`;
    case 'mul':
      return `הכפל ${op.v} ${op.x}`;
    case 'skip':
      return `אם ${op.v} גדול מ־${op.n} דלג`;
    case 'loop':
      return `חזור ${op.n}:`;
    case 'list':
      return `רשימה ${op.v} = [${op.items.join(', ')}]`;
    case 'take':
      return `שים ${op.v} ${op.list}[${op.i}]`;
    default:
      return '';
  }
}

/** Hebrew text with the code bits (A, L[2], [4, 7, 1]) kept left-to-right, so brackets don't flip. */
function mixed(tag, className, text) {
  const node = el(tag, className);
  const re = /[A-Za-z0-9[][A-Za-z0-9[\], =]*[A-Za-z0-9\]]|[A-Za-z0-9]/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) node.append(text.slice(last, m.index));
    const b = document.createElement('bdi');
    b.dir = 'ltr';
    b.textContent = m[0];
    node.append(b);
    last = m.index + m[0].length;
  }
  if (last < text.length) node.append(text.slice(last));
  return node;
}

function render(ops) {
  const code = el('ol', 'tk-code');
  const add = (list, depth) => {
    for (const op of list) {
      const li = mixed('li', depth ? 'in' : '', lineText(op));
      code.append(li);
      if (op.op === 'loop') add(op.body, depth + 1);
    }
  };
  add(ops, 0);
  return code;
}

const PROGRAMS = [
  // Plain lines.
  () => {
    const a = rand(2, 9);
    const b = rand(2, 6);
    return { ops: [{ op: 'set', v: 'A', x: a }, { op: 'set', v: 'B', x: b }, { op: 'add', v: 'A', x: 'B' }, { op: 'mul', v: 'B', x: 2 }, { op: 'sub', v: 'A', x: 'B' }], ask: 'A' };
  },
  // A loop that sums.
  () => {
    const a = rand(1, 4);
    const n = rand(3, 4);
    return { ops: [{ op: 'set', v: 'A', x: a }, { op: 'set', v: 'B', x: 0 }, { op: 'loop', n, body: [{ op: 'add', v: 'B', x: 'A' }, { op: 'add', v: 'A', x: 1 }] }], ask: 'B' };
  },
  // Skip, the classic edge: is it "greater than" or "greater or equal"?
  () => {
    const t = rand(8, 12);
    const a = pick([t, t + 1, t - 1]);
    return { ops: [{ op: 'set', v: 'A', x: a }, { op: 'skip', v: 'A', n: t }, { op: 'mul', v: 'A', x: 2 }, { op: 'add', v: 'A', x: 3 }], ask: 'A' };
  },
  // A list that starts at 1, not 0.
  () => {
    const items = shuffle([rand(1, 9), rand(10, 19), rand(20, 29), rand(30, 39)]);
    const i = rand(1, 3);
    const j = rand(2, 4);
    return { ops: [{ op: 'list', v: 'L', items }, { op: 'take', v: 'A', list: 'L', i }, { op: 'take', v: 'B', list: 'L', i: j }, { op: 'add', v: 'A', x: 'B' }], ask: 'A' };
  },
  // A loop with a skip inside.
  () => {
    const n = rand(3, 5);
    const t = rand(6, 10);
    return { ops: [{ op: 'set', v: 'A', x: rand(1, 3) }, { op: 'loop', n, body: [{ op: 'add', v: 'A', x: 2 }, { op: 'skip', v: 'A', n: t }, { op: 'add', v: 'A', x: 1 }] }], ask: 'A' };
  },
];

function languageItem() {
  const { ops, ask } = pick(PROGRAMS)();
  const vars = run(ops);
  const right = vars[ask];
  const sheet = el('div', 'tk-sheet');
  sheet.append(el('b', '', 'הגדרות השפה'));
  const rules = el('dl', '');
  for (const [cmd, meaning] of LANG_RULES) rules.append(mixed('dt', '', cmd), mixed('dd', '', meaning));
  sheet.append(rules);
  return { prompt: [sheet, render(ops), el('p', 'mt-q', `מה הערך של ${ask} בסוף?`)], choices: numberChoices(right, 4), answer: String(right) };
}

// ---------- 3. "להב": what does the code do? ----------

const SNIPPETS = [
  { does: 'מדפיס את המספר הגדול ביותר ברשימה', code: (a, b) => [`${a} = list[0]`, `for ${b} in list:`, `    if ${b} > ${a}:`, `        ${a} = ${b}`, `print(${a})`] },
  { does: 'מדפיס את המספר הקטן ביותר ברשימה', code: (a, b) => [`${a} = list[0]`, `for ${b} in list:`, `    if ${b} < ${a}:`, `        ${a} = ${b}`, `print(${a})`] },
  { does: 'מדפיס את סכום המספרים ברשימה', code: (a, b) => [`${a} = 0`, `for ${b} in list:`, `    ${a} = ${a} + ${b}`, `print(${a})`] },
  { does: 'מדפיס כמה מספרים זוגיים יש ברשימה', code: (a, b) => [`${a} = 0`, `for ${b} in list:`, `    if ${b} % 2 == 0:`, `        ${a} = ${a} + 1`, `print(${a})`] },
  { does: 'מדפיס את הרשימה בסדר הפוך', code: (a, b) => [`${a} = []`, `for ${b} in list:`, `    ${a} = [${b}] + ${a}`, `print(${a})`] },
  { does: 'מדפיס אם המספר 7 נמצא ברשימה', code: (a, b) => [`${a} = false`, `for ${b} in list:`, `    if ${b} == 7:`, `        ${a} = true`, `print(${a})`] },
  { does: 'מדפיס כמה מספרים ברשימה גדולים מ־10', code: (a, b) => [`${a} = 0`, `for ${b} in list:`, `    if ${b} > 10:`, `        ${a} = ${a} + 1`, `print(${a})`] },
];

function codeItem() {
  const it = pick(SNIPPETS);
  const [a, b] = shuffle(['t', 'k', 'q', 'r', 'z']).slice(0, 2);
  const pre = el('pre', 'tk-pre', it.code(a, b).join('\n'));
  const wrong = shuffle(SNIPPETS.filter((s) => s !== it)).slice(0, 3).map((s) => s.does);
  return { prompt: [pre, el('p', 'mt-q', 'מה הקוד עושה? (list היא רשימה של מספרים)')], choices: shuffle([it.does, ...wrong]), answer: it.does };
}

// ---------- 4. Binary and rules ----------

const RULES = [
  { id: 'flip', f: (s) => [...s].map((c) => (c === '1' ? '0' : '1')).join('') },
  { id: 'mirror', f: (s) => [...s].reverse().join('') },
  { id: 'rotate', f: (s) => s.slice(1) + s[0] },
  { id: 'shift', f: (s) => '0' + s.slice(0, -1) },
];
const bits = (n) => Array.from({ length: n }, () => (Math.random() < 0.5 ? '0' : '1')).join('');

function binaryItem() {
  for (let guard = 0; guard < 60; guard++) {
    const rule = pick(RULES);
    const examples = [bits(5), bits(5)];
    const question = bits(5);
    // The examples must tell this rule apart from all the others.
    const unique = RULES.every((r) => r === rule || examples.some((e) => r.f(e) !== rule.f(e)));
    const right = rule.f(question);
    const others = [...new Set(RULES.filter((r) => r !== rule).map((r) => r.f(question)))].filter((x) => x !== right);
    if (!unique || others.length < 3 || examples.some((e) => rule.f(e) === e)) continue;
    const box = el('div', 'tk-bin');
    for (const e of examples) box.append(el('div', '', `${e}  →  ${rule.f(e)}`));
    box.append(el('div', 'q', `${question}  →  ?`));
    return { prompt: [box, el('p', 'mt-q', 'אותו חוק פועל בכל השורות. מה יוצא בשורה האחרונה?')], choices: shuffle([right, ...others.slice(0, 3)]), answer: right, big: true };
  }
  return binaryItem();
}

// ---------- 5. Information retrieval ----------

const SERVERS = ['אלון', 'ברוש', 'גפן', 'דקל', 'הדס', 'זית', 'חרוב', 'תמר'];
const PLACES = ['בצפון', 'בדרום', 'במרכז', 'בירושלים', 'בבסיס חיל הים'];
const FILLER = [
  'כל השרתים מגובים פעם ביום, בלילה.',
  'בשנה שעברה הוחלפו כל הכבלים בחדרי השרתים.',
  'הגישה לחדר השרתים מותרת רק עם כרטיס אישי.',
  'צוות התמיכה עובד במשמרות, גם בסופי שבוע.',
];

function infoItem() {
  const names = shuffle(SERVERS).slice(0, 5);
  const data = names.map((name) => ({ name, year: rand(2012, 2025), users: rand(12, 98) * 10, place: pick(PLACES) }));
  const users = new Set();
  for (const d of data) while (users.has(d.users)) d.users += 10;
  for (const d of data) users.add(d.users);
  const sentences = shuffle([
    ...data.map((d) => `השרת "${d.name}" הוקם ב־${d.year} ${d.place}, ומשרת היום ${d.users} משתמשים.`),
    ...shuffle(FILLER).slice(0, 2),
  ]);
  const text = el('div', 'tk-article');
  text.append(el('b', '', 'סקירה: שרתי המערכת'));
  for (let i = 0; i < sentences.length; i += 2) text.append(el('p', '', sentences.slice(i, i + 2).join(' ')));
  const target = pick(data);
  const kind = rand(0, 2);
  if (kind === 0) {
    return { prompt: [text, el('p', 'mt-q', `באיזו שנה הוקם השרת "${target.name}"?`)], choices: numberChoices(target.year, 3), answer: String(target.year) };
  }
  if (kind === 1) {
    const most = data.reduce((a, b) => (b.users > a.users ? b : a));
    return { prompt: [text, el('p', 'mt-q', 'איזה שרת משרת הכי הרבה משתמשים?')], choices: shuffle(data.map((d) => d.name)).slice(0, 3).concat(most.name).filter((v, i, a) => a.indexOf(v) === i).slice(-4).sort(() => Math.random() - 0.5), answer: most.name };
  }
  const choices = shuffle([...new Set([target.users, ...shuffle(data.filter((d) => d !== target)).map((d) => d.users)])].slice(0, 4)).map(String);
  if (!choices.includes(String(target.users))) choices[0] = String(target.users);
  return { prompt: [text, el('p', 'mt-q', `כמה משתמשים משרת השרת "${target.name}"?`)], choices: shuffle(choices), answer: String(target.users) };
}

// ---------- 6. English ----------

const ENGLISH = [
  { q: 'Which sentence describes the picture?', pic: '🧑‍💻 🌧️ ☕', right: 'A person is working on a computer while it rains outside.', wrong: ['A person is drinking coffee on the beach.', 'Two people are playing football in the rain.', 'A computer is lying broken on the floor.'] },
  { q: 'Which sentence describes the picture?', pic: '🔒 💻 🔑', right: 'A computer is protected with a lock and a key.', wrong: ['Someone is selling an old computer.', 'A computer is being painted blue.', 'Someone is cooking dinner in the kitchen.'] },
  { q: 'Choose the word closest in meaning to "reliable".', right: 'dependable', wrong: ['expensive', 'careless', 'hidden'] },
  { q: 'Choose the word closest in meaning to "rapid".', right: 'fast', wrong: ['heavy', 'quiet', 'early'] },
  { q: 'Choose the word opposite in meaning to "increase".', right: 'decrease', wrong: ['improve', 'repeat', 'include'] },
  { q: 'If you forget your password, you ___ ask the help desk for a new one.', right: 'can', wrong: ['did', 'were', 'has'] },
  { q: 'Which sentence is correct?', right: 'She has worked here since 2024.', wrong: ['She have worked here since 2024.', 'She working here since 2024.', 'She has work here since 2024.'] },
  { text: 'The update will be installed tonight. Please save your work before 22:00, because the computers will restart automatically.', q: 'Why should users save their work?', right: 'Because the computers will restart.', wrong: ['Because the internet will stop working.', 'Because the update was cancelled.', 'Because they will get new computers.'] },
  { text: 'Our team found a bug in the login page. Until it is fixed, users should sign in through the mobile app.', q: 'What should users do for now?', right: 'Sign in through the mobile app.', wrong: ['Fix the login page themselves.', 'Stop using the system forever.', 'Buy a new phone.'] },
  { text: 'The meeting was moved from Monday to Wednesday at the same time.', q: 'When will the meeting take place?', right: 'On Wednesday', wrong: ['On Monday', 'On Tuesday', 'On Thursday'] },
];

function englishItem() {
  const it = pick(ENGLISH);
  const prompt = [];
  if (it.pic) prompt.push(el('div', 'tk-pic', it.pic));
  if (it.text) prompt.push(el('p', 'tk-en tk-en-text', it.text));
  prompt.push(el('p', 'mt-q tk-en', it.q));
  return { prompt, choices: shuffle([it.right, ...it.wrong]), answer: it.right };
}

export const MODULES = [
  { id: 'flow', title: 'תרשימי זרימה', intro: ['עוקבים אחרי התרשים, צעד אחרי צעד, עד הסוף.', 'לפי אתרי הכנה: הופיע במיון בעבר, ואולי כבר לא.'], make: flowItem, count: 4, seconds: 120 },
  {
    id: 'language',
    title: 'שפה מומצאת · "מחשבון"',
    intro: ['שפת תכנות שלא קיימת. ההגדרות מופיעות מעל כל שאלה.', 'עוקבים אחרי הקוד שורה אחרי שורה, ושואלים: מה הערך בסוף?', 'טיפ מאתרי הכנה: לכתוב טבלת מעקב על הדף, ולשים לב לרשימה שמתחילה ב־1 ולתנאי "גדול מ־".'],
    make: languageItem,
    count: 6,
    seconds: 300,
  },
  { id: 'code', title: '"להב" · קריאת קוד', intro: ['קטע קוד קצר. לא צריך להריץ אותו, רק להבין מה הוא עושה.'], make: codeItem, count: 4, seconds: 120 },
  { id: 'binary', title: 'בינארי והחלת חוקים', intro: ['בכל שאלה חוק אחד שהופך שורה של 0 ו־1 לשורה אחרת. מוצאים אותו מהדוגמאות.'], make: binaryItem, count: 5, seconds: 120 },
  { id: 'info', title: 'שליפת מידע', intro: ['טקסט עם הרבה פרטים, ושאלה עליו. אין צורך לקרוא הכול: מחפשים את המילה הנכונה.', 'לפי אתרי הכנה: 10 שאלות ב־15 דקות. כאן קצר יותר.'], make: infoItem, count: 5, seconds: 150 },
  { id: 'english', title: 'אנגלית', intro: ['קטעים קצרים, תמונות ואוצר מילים.', 'לפי אתרי הכנה יש במבחן גם סרטון קצר. כאן אין.'], make: englishItem, count: 6, seconds: 150 },
];

export function runTests(game) {
  return runTestDay(game, {
    url: 'https://sorting.idf.il/computer-professions',
    logo: '</>',
    logoClass: 'tk-logo',
    title: 'מיון אשכול מקצועות המחשב',
    sub: 'אגף התקשוב וההגנה בסייבר · המצלמה פתוחה לאורך כל היום',
    brief: {
      title: 'לפני שמתחילים',
      lines: [
        'הממיינת בשיחת הווידאו: "שישה פרקים. בין הפרקים יש הפסקות קצרות, אל תצאו מהמצלמה."',
        '"בכל פרק מוגבל בזמן. לא כולם מסיימים, וזה בסדר. אם נתקעתם, תמשיכו הלאה."',
        '"לא צריך לדעת לתכנת. מה שאתם צריכים לדעת, אנחנו מלמדים בתוך המבחן."',
      ],
    },
    modules: MODULES,
    note: 'השאלות נכתבו בשביל המשחק, לפי סוגי השאלות שאתרי הכנה מתארים. במציאות היום נמשך 4–5 שעות.',
    endTitle: 'הפרקים הסתיימו',
    endSub: 'עוד שאלון קצר, ואז דירוג התפקידים.',
  });
}
