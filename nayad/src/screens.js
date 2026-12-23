import { screen, el, button, choiceButton, numberKeys, arrowKeys, pick, go, expose, wait, shuffle, speed, mean, fx, T } from './kit.js';
import { tone, noise } from '../../pilot-path/shared/fx.js';
import { ONE_WITNESS, LICENSES, BREAK_OPTIONS, ROLES, TOPICS, LECTURE } from './content.js';
import { PARTS } from './jeep.js';
import { ORDER } from './wheel.js';

// The full-screen cards of the stage: the candidate card, the forms, the three sheets, the ball track, the lecture and the
// sociometric page.

const card = (root, eyebrow, title, extra = '') => {
  const c = el('div', `ny-card ${extra}`.trim());
  c.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', title));
  root.append(c);
  return c;
};

// ---------- Home ----------

/** The candidate card. Resolves to the id of the chosen licence. */
export function candidateCard(game, { profile, again = false }) {
  return screen(game, 'ny-candidate', async (root, close, { onClose }) => {
    const c = card(root, 'כרטיס מועמד · גיבוש ניוד מבצעי', again ? 'מעדכנים את הכרטיס' : 'רגע לפני שמאשרים הגעה', 'ny-ticket');
    onClose(() => expose('__ny', null));
    const rows = el('dl', 'ny-rows');
    rows.append(el('dt', '', 'פרופיל'), el('dd', '', `${profile} · צריך 82 ומעלה`), el('dt', '', 'רישיון נהיגה'), el('dd', 'ny-empty', 'מה כתוב ברישיון שלך?'));
    c.append(rows);
    expose('__ny', { kind: 'licence', want: 'manual' });
    const grid = el('div', 'ny-licences');
    const k = await new Promise((resolve) => {
      const buttons = LICENSES.map((l, i) => {
        const b = button('', 'mt-choice ny-choice ny-licence');
        b.dataset.act = l.id;
        const text = el('span', 'mt-text');
        text.append(el('b', '', l.label), el('small', '', l.note));
        b.append(el('span', 'mt-key', String(i + 1)), text);
        b.addEventListener('click', () => resolve(i));
        grid.append(b);
        return b;
      });
      onClose(numberKeys(() => buttons));
      c.append(grid);
      c.append(el('p', 'ny-small', 'פרופיל 82 ורישיון ידני: רשמי, 23.11.2025. הכרטיס עצמו, ומתי בודקים את הרישיון: של המשחק.'));
      buttons[0].focus({ preventScroll: true });
    });
    fx.click();
    close(LICENSES[k].id);
  });
}

/** The fixed line of the stage, big and alone. */
export function bigNotice(game) {
  return screen(game, 'ny-notice', async (root, close) => {
    const c = card(root, 'לפני שמתחילים', 'מאיפה אנחנו יודעים?');
    c.append(el('p', 'ny-big', ONE_WITNESS));
    c.append(el('p', 'ny-small', 'שיש גיבוש של יומיים: רשמי. איך הוא נראה מבפנים: עדות אחת בלבד. מה שכתוב לידו "של המשחק" הוא המצאה שלנו.'));
    await go(c, 'לנקודת האיסוף ◂');
    close();
  });
}

/** Three questionnaires, a number, and one real question. Resolves to { told, number }. */
export function formsCard(game) {
  return screen(game, 'ny-forms', async (root, close, { onClose }) => {
    const number = 11 + Math.floor(Math.random() * 60);
    const c = card(root, 'נקודת האיסוף · 10:40', 'שלושה שאלונים, חולצה ובקבוק');
    onClose(() => expose('__ny', null));
    c.append(el('p', 'pp-sub', 'עדות, מרץ 2025: מגיעים עד 11:00, ממלאים שלושה שאלונים, ומקבלים חולצה ובקבוק עם מספר שנשאר עד הסוף.'));
    const sheets = el('div', 'ny-papers');
    const papers = [
      ['ת״ש', 'תנאי השירות: מה קורה בבית'],
      ['אישי', 'מי {אתה|את}, ומה חשוב לדעת'],
      ['רפואי', 'כאבים, תרופות, פציעות'],
    ].map(([name, note]) => {
      const b = button('', 'ny-paper');
      b.append(el('b', '', name), el('small', '', note), el('i', '', 'לחתום'));
      sheets.append(b);
      return b;
    });
    c.append(sheets);
    let told = true;
    for (const b of papers) b.disabled = true;
    for (let i = 0; i < 3; i++) {
      papers[i].disabled = false;
      papers[i].classList.add('on');
      papers[i].focus({ preventScroll: true });
      expose('__ny', { kind: 'forms', paper: i });
      await new Promise((r) => papers[i].addEventListener('click', r, { once: true }));
      if (i === 2) {
        const q = el('div', 'ny-ask-box');
        q.append(el('p', 'ny-say', 'אתמול כאבה לך הרגל אחרי ריצה. מה כותבים?'));
        c.append(q);
        expose('__ny', { kind: 'forms', want: 'tell', bad: 'hide' });
        const k = await pick(q, ['לכתוב את האמת', 'לא לכתוב. בטח זה כלום'], { data: ['tell', 'hide'] });
        told = k === 0;
        q.remove();
      }
      papers[i].disabled = true;
      papers[i].classList.remove('on');
      papers[i].classList.add('done');
      papers[i].lastChild.textContent = '✓';
      noise(0.12, { freq: 2600, q: 0.8, volume: 0.12 });
    }
    c.append(el('p', 'ny-say', told ? 'חובש בודק את הרגל. הכול תקין, אפשר לרוץ. לוקח ארבע דקות.' : 'הדף נסגר בלי מילה על הרגל. היא עדיין כואבת קצת.'));
    const kit = el('div', 'ny-kit');
    kit.innerHTML = `<svg viewBox="0 0 260 110" aria-hidden="true"><path d="M52 16l24-8c6 9 22 9 28 0l24 8 16 26-18 9-5-9v60H60V42l-5 9-18-9z" fill="#d9d3bd" stroke="#8b8570" stroke-width="2"/><text x="90" y="70" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="800" font-size="30" fill="#241a08">${number}</text><rect x="186" y="24" width="38" height="76" rx="9" fill="#7fb4d6" stroke="#3b6d8c" stroke-width="2"/><rect x="194" y="10" width="22" height="16" rx="4" fill="#e9eef2" stroke="#3b6d8c" stroke-width="2"/><rect x="186" y="44" width="38" height="30" fill="#fff7e8"/><text x="205" y="66" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="800" font-size="18" fill="#241a08">${number}</text></svg>`;
    c.append(kit, el('p', 'ny-small', `מעכשיו {אתה|את} מספר ${number}. הכאב ברגל והמספר הם של המשחק.`));
    fx.done();
    expose('__ny', null);
    await go(c, 'לאוטובוס, לאולם הספורט ◂');
    close({ told, number });
  });
}

// ---------- The three sheets ----------

/** The drawing of a 4×4 from below. Front on top, like the way you crawl in from the back. */
export function vehicleDrawing() {
  const K = 108;
  const X = (z) => (130 + z * K).toFixed(1);
  const Y = (x) => (232 - x * K).toFixed(1);
  const c = (id) => PARTS[id].color;
  const rect = (x, z, lx, lz, fill, r = 5) => `<rect x="${X(z - lz / 2)}" y="${Y(x + lx / 2)}" width="${(lz * K).toFixed(1)}" height="${(lx * K).toFixed(1)}" rx="${r}" fill="${fill}" stroke="#1c140b" stroke-width="2"/>`;
  const line = (a, b, w, stroke) => `<path d="M${X(a[1])} ${Y(a[0])}L${X(b[1])} ${Y(b[0])}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
  const wheel = (x, z) => rect(x, z, 0.8, 0.26, '#2c2925', 7);
  const pipe = [[1.0, -0.31], [0.05, -0.33], [-0.2, -0.1], [-0.36, 0.22], [-0.62, 0.28], [-2.02, 0.34]].map(([x, z]) => `${X(z)} ${Y(x)}`);
  const tag = (n, x, z, dx, dy) => `<path d="M${X(z)} ${Y(x)}L${Number(X(z)) + dx} ${Number(Y(x)) + dy}" stroke="#fff7e8" stroke-width="1.5"/><circle cx="${Number(X(z)) + dx}" cy="${Number(Y(x)) + dy}" r="11" fill="#fff7e8"/><text x="${Number(X(z)) + dx}" y="${Number(Y(x)) + dy + 5}" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="800" font-size="14" fill="#241a08">${n}</text>`;
  return `<svg viewBox="0 0 260 470" role="img" aria-label="שרטוט של רכב ארבע על ארבע מלמטה">
    <rect x="${X(-0.8)}" y="${Y(2.05)}" width="${1.6 * K}" height="${4.1 * K}" rx="16" fill="#5d4c36" stroke="#1c140b" stroke-width="3"/>
    <rect x="${X(-0.5)}" y="${Y(1.95)}" width="9" height="${3.9 * K}" fill="#33291d"/><rect x="${Number(X(0.5)) - 9}" y="${Y(1.95)}" width="9" height="${3.9 * K}" fill="#33291d"/>
    ${wheel(1.3, -0.82)}${wheel(1.3, 0.82)}${wheel(-1.3, -0.82)}${wheel(-1.3, 0.82)}
    ${line([1.3, -0.68], [1.3, 0.68], 9, '#8d8069')}${line([-1.3, -0.68], [-1.3, 0.68], 9, '#8d8069')}
    <path d="M${pipe.join('L')}" fill="none" stroke="${c('exhaust')}" stroke-width="6" stroke-linejoin="round"/>${rect(-0.8, 0.29, 0.44, 0.17, c('exhaust'), 8)}
    ${rect(1.02, -0.02, 0.8, 0.46, c('engine'))}
    <path d="M${X(-0.2)} ${Y(0.6)}L${X(0.18)} ${Y(0.6)}L${X(0.1)} ${Y(0.1)}L${X(-0.12)} ${Y(0.1)}Z" fill="${c('gearbox')}" stroke="#1c140b" stroke-width="2"/>
    ${line([0.1, 0.25], [1.12, 0.3], 7, c('frontshaft'))}${line([-0.2, 0.05], [-1.12, 0], 7, c('rearshaft'))}
    ${rect(-0.03, 0.09, 0.28, 0.48, c('center'))}
    ${rect(-0.68, -0.27, 0.66, 0.3, c('tank'))}
    <circle cx="${X(0.3)}" cy="${Y(1.3)}" r="17" fill="${c('frontdiff')}" stroke="#1c140b" stroke-width="2"/><circle cx="${X(0)}" cy="${Y(-1.3)}" r="18" fill="${c('reardiff')}" stroke="#1c140b" stroke-width="2"/>
    ${tag(1, 1.1, -0.1, 0, 0)}${tag(2, 0.36, -0.02, 0, 0)}${tag(3, -0.03, 0.09, 0, 0)}${tag(4, 0.75, 0.28, 50, 0)}${tag(5, -0.72, 0.03, -2, 4)}${tag(6, 1.3, 0.3, 0, 0)}${tag(7, -1.3, 0, 0, 0)}${tag(8, -0.68, -0.27, 0, 0)}${tag(9, -1.6, 0.31, 50, 0)}
    <text x="130" y="${Number(Y(2.05)) + 16}" text-anchor="middle" font-family="Heebo,sans-serif" font-weight="800" font-size="13" fill="#fff7e8">קדימה</text>
  </svg>`;
}
const LEGEND = ['engine', 'gearbox', 'center', 'frontshaft', 'rearshaft', 'frontdiff', 'reardiff', 'tank', 'exhaust'];

/** The break: time for two of four. Resolves to the two ids. */
export function breakCard(game, { team }) {
  return screen(game, 'ny-break', async (root, close, { onClose }) => {
    const c = card(root, 'הפסקה · שלושה דפים ביד', 'יש זמן לשני דברים');
    onClose(() => expose('__ny', null));
    c.append(el('p', 'pp-sub', 'עדות, מרץ 2025: מקבלים דף פירוק נשק, דף הרכבה ודף רכב, ולומדים אותם בהפסקות. "שניים בלבד" הוא של המשחק.'));
    const body = el('div', 'ny-break-body');
    c.append(body);
    const left = [...BREAK_OPTIONS];
    const chosen = [];
    while (chosen.length < 2) {
      body.innerHTML = '';
      body.append(el('p', 'ny-say', chosen.length ? 'נשאר זמן לעוד דבר אחד.' : 'על מה משקיעים את המנוחה?'));
      const grid = el('div', 'ny-options');
      expose('__ny', { kind: 'break', left: left.map((o) => o.id) });
      const k = await new Promise((resolve) => {
        const buttons = left.map((o, i) => {
          const b = button('', 'mt-choice ny-choice ny-option');
          b.dataset.act = o.id;
          const t = el('span', 'mt-text');
          t.append(el('b', '', `${o.icon} ${o.label}`), el('small', '', o.note));
          b.append(el('span', 'mt-key', String(i + 1)), t);
          b.addEventListener('click', () => {
            off();
            resolve(i);
          });
          grid.append(b);
          return b;
        });
        const off = numberKeys(() => buttons);
        body.append(grid);
        buttons[0].focus({ preventScroll: true });
      });
      fx.click();
      const [o] = left.splice(k, 1);
      chosen.push(o.id);
      body.innerHTML = '';
      expose('__ny', { kind: 'break', open: o.id });
      if (o.id === 'car') {
        const wrap = el('div', 'ny-sheet');
        const pic = el('div', 'ny-sheet-pic');
        pic.innerHTML = vehicleDrawing();
        const side = el('div', 'ny-sheet-side');
        side.append(el('h3', '', 'מה נמצא מתחת לרכב'));
        const list = el('ol', 'ny-legend');
        for (const id of LEGEND) {
          const li = el('li', '', PARTS[id].name);
          li.style.setProperty('--c', PARTS[id].color);
          list.append(li);
        }
        side.append(list);
        const second = el('div', 'ny-sheet-side');
        second.append(el('h3', '', 'סדר החלפת גלגל'));
        const order = el('ol', 'ny-order');
        for (const s of ORDER) order.append(el('li', '', s));
        second.append(order);
        wrap.append(pic, side, second);
        body.append(wrap, el('p', 'ny-small', 'השרטוט הוא של רכב 4×4 כללי, ורוב שמות החלקים הם של המשחק. בעדות מוזכרים מנוע ודיפרנציאל מרכזי. סדר הגלגל: מדריך רכב אזרחי, 29.11.2021 (ישן).'));
      } else if (o.id === 'team') {
        const row = el('div', 'ny-mates');
        for (const role of shuffle(['quiet', 'steady', 'sloppy'])) {
          const m = el('div', 'ny-mate');
          m.append(el('span', 'ny-mate-icon', ROLES[role].icon), el('b', '', team[role].name), el('small', '', ROLES[role].line));
          row.append(m);
        }
        body.append(row, el('p', 'ny-small', 'הדמויות של המשחק. להכיר את הצוות בזמן המנוחה: טיפ מהעדות, מרץ 2025.'));
      } else {
        body.append(
          el('p', 'ny-big ny-weapon', o.id === 'strip' ? 'קראת את דף הפירוק פעמיים. מחר המפקד יעבור עליו עם כולם.' : 'קראת את דף ההרכבה. אותו סדר, מהסוף להתחלה.'),
          el('p', 'ny-small', 'את תוכן הדפים של הנשק המשחק לא מציג.'),
        );
      }
      await go(body, chosen.length < 2 ? 'סיימתי עם זה ◂' : 'נגמרה ההפסקה ◂');
    }
    close(chosen);
  });
}

// ---------- The lecture topic ----------

export function topicCard(game) {
  return screen(game, 'ny-topics', async (root, close, { onClose }) => {
    const c = card(root, 'ארוחת ערב · דף הנושאים', 'על מה {תרצה|תרצי} לדבר מחר?');
    onClose(() => expose('__ny', null));
    c.append(el('p', 'pp-sub', 'עדות, מרץ 2025: בדף יש 20 נושאים, וכל אחד מרצה 4–5 דקות. אלה שמונת הנושאים שידועים.'));
    const grid = el('div', 'ny-topic-grid');
    expose('__ny', { kind: 'topic', want: 'mechanics' });
    const k = await new Promise((resolve) => {
      const buttons = TOPICS.map((t, i) => {
        const b = choiceButton(`${t.icon} ${t.name}`, i);
        b.dataset.act = t.id;
        b.addEventListener('click', () => resolve(i));
        grid.append(b);
        return b;
      });
      onClose(numberKeys(() => buttons));
      onClose(arrowKeys(grid));
      c.append(grid);
      buttons[0].focus({ preventScroll: true });
    });
    fx.click();
    close(TOPICS[k].id);
  });
}

// ---------- The classroom: the ball track ----------

const MATERIALS = {
  clip: { icon: '📎', name: 'אטב', use: 'תופס דף לכיסא', n: 2 },
  tape: { icon: '🩹', name: 'נייר דבק', use: 'מחבר דף לדף', n: 3 },
  pen: { icon: '🖊️', name: 'עט', use: 'תומך מתחת לדף', n: 2 },
};
/** Three sizes: how many pages, how many sagging pages, and what a full success is worth. */
const TRACKS = [
  { id: 'short', name: 'קצר', pages: 2, sag: 0, worth: 0.55 },
  { id: 'mid', name: 'בינוני', pages: 3, sag: 1, worth: 0.8 },
  { id: 'long', name: 'ארוך', pages: 4, sag: 2, worth: 1 },
];
const TRACK_SECONDS = 26;

/** Resolves to { size, ok, fell: index of the spot or -1, score }. */
export function ballTrack(game, { team }) {
  return screen(game, 'ny-track-screen', async (root, close, { onClose }) => {
    const c = card(root, 'יום ב׳ · בכיתה, עם הצוות', 'מסלול לכדור', 'ny-wide');
    onClose(() => expose('__ny', null));
    const text = el('p', 'ny-say', 'מסלול בין שני כיסאות, כמה שיותר ארוך. הכדור אצל המפקד עד שנגמר הזמן: אין ניסיונות. כמה דפים מחברים?');
    text.setAttribute('aria-live', 'polite');
    const stage = el('div', 'ny-track');
    const tools = el('div', 'ny-track-tools');
    c.append(text, stage, tools, el('p', 'ny-small', 'המשימה והחומרים: עדות, מרץ 2025. החוקים והזמן של המשחק.'));

    // A phone gets a narrower picture, so the seven spots keep their distance.
    const phone = window.innerWidth < 640;
    const [W, FROM, TO] = phone ? [400, 58, 342] : [640, 96, 544];
    let track = TRACKS[1];
    let spots = [];
    let joints = [];
    const used = {};
    const sagging = () => (track.sag === 2 ? [1, 2] : track.sag === 1 ? [1] : []);
    const py = (x) => 84 + ((x - FROM) / (TO - FROM)) * 92;
    /** The line of the track. A sagging page is twice as wide: it has a spot in its middle too. */
    const build = () => {
      const wide = Array.from({ length: track.pages }, (_, i) => (sagging().includes(i) ? 2 : 1));
      const all = wide.reduce((a, b) => a + b, 0);
      joints = [FROM];
      wide.forEach((w) => joints.push(joints.at(-1) + ((TO - FROM) * w) / all));
      spots = joints.map((x, i) => (i === 0 || i === track.pages ? { kind: 'clip', x, hint: 'קצה על כיסא' } : { kind: 'tape', x, hint: 'חיבור בין דפים' }));
      for (const i of sagging()) spots.push({ kind: 'pen', x: (joints[i] + joints[i + 1]) / 2, hint: 'הדף שוקע' });
      spots.sort((a, b) => a.x - b.x);
    };
    const pathPoints = () => {
      const pts = [];
      const n = track.pages;
      for (let i = 0; i < n; i++) {
        const [x0, x1] = [joints[i], joints[i + 1]];
        const pen = spots.find((s) => s.kind === 'pen' && s.x > x0 && s.x < x1);
        const depth = pen && pen.got !== 'pen' ? 30 : 5;
        for (let k = 0; k <= 10; k++) {
          const x = x0 + ((x1 - x0) * k) / 10;
          pts.push([x, py(x) + Math.sin((k / 10) * Math.PI) * depth]);
        }
      }
      return pts;
    };
    const chair = (x, seat, flip) => `<g transform="translate(${x} 0) scale(${flip ? -1 : 1} 1)" stroke="#5a3a1d" stroke-width="2" fill="#9b6a3b"><rect x="-58" y="${seat - 62}" width="9" height="${300 - seat + 40}" rx="3"/><rect x="-6" y="${seat + 6}" width="8" height="${272 - seat}" rx="3"/><rect x="-60" y="${seat}" width="62" height="10" rx="4"/><rect x="-58" y="${seat - 62}" width="9" height="30" rx="3" fill="#b17f4c"/></g>`;
    const draw = () => {
      const pts = pathPoints();
      const n = track.pages;
      let pages = '';
      for (let i = 0; i < n; i++) {
        const seg = pts.slice(i * 11, i * 11 + 11);
        const d = seg.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
        pages += `<path d="${d}" fill="none" stroke="${i % 2 ? '#fffdf4' : '#efe9d6'}" stroke-width="11" stroke-linecap="butt"/><path d="${d}" transform="translate(0 -6)" fill="none" stroke="#b9ae90" stroke-width="1.6"/>`;
      }
      stage.innerHTML = `<svg viewBox="0 0 ${W} 300" aria-hidden="true"><rect width="${W}" height="300" fill="#c9d6cf"/><rect y="236" width="${W}" height="64" fill="#a99c82"/><rect x="${W - 230}" y="14" width="${phone ? 150 : 190}" height="46" rx="4" fill="#3f6b4e" stroke="#7b5a3a" stroke-width="5"/>${chair(FROM + 2, 90, false)}${chair(TO - 2, 182, true)}${pages}<g id="ny-ball" visibility="hidden"><circle r="12" fill="#d7e84c" stroke="#8b9a1e" stroke-width="1.5"/><path d="M-10 -6C-3 -2 -3 6 -9 9M10 -6C3 -2 3 6 9 9" fill="none" stroke="#fff" stroke-width="2"/></g></svg>`;
      spots.forEach((s, i) => {
        const b = button('', `ny-track-spot ${s.got ? 'has' : ''}`);
        b.style.left = `${(s.x / W) * 100}%`;
        const sag = s.kind === 'pen' && s.got !== 'pen' ? 30 : 0;
        b.style.top = `${((py(s.x) + sag) / 300) * 100}%`;
        b.dataset.spot = i;
        b.dataset.need = s.kind;
        b.append(el('span', '', s.got ? MATERIALS[s.got].icon : '?'), el('small', s.kind === 'tape' ? 'up' : '', s.hint));
        b.disabled = !live;
        b.addEventListener('click', () => place(i));
        stage.append(b);
      });
    };
    let live = false;
    let hand = null;
    const toolButtons = {};
    const drawTools = () => {
      tools.innerHTML = '';
      Object.entries(MATERIALS).forEach(([id, m], i) => {
        const rest = m.n - (used[id] ?? 0);
        const b = button('', `mt-choice ny-choice ny-material ${hand === id ? 'on' : ''}`);
        const t = el('span', 'mt-text');
        t.append(el('b', '', `${m.icon} ${m.name} ×${rest}`), el('small', '', m.use));
        b.append(el('span', 'mt-key', String(i + 1)), t);
        b.dataset.act = id;
        b.disabled = !rest && hand !== id;
        b.addEventListener('click', () => {
          hand = id;
          fx.click();
          drawTools();
          text.textContent = T(`ביד: ${m.name}. {תלחץ|תלחצי} על סימן שאלה במסלול.`);
        });
        tools.append(b);
        toolButtons[id] = b;
      });
    };
    const place = (i) => {
      const s = spots[i];
      if (!live) return;
      if (!hand) {
        text.textContent = T('קודם {תבחר|תבחרי} חומר, ואז את המקום.');
        return;
      }
      if (s.got) used[s.got]--;
      s.got = hand;
      used[hand] = (used[hand] ?? 0) + 1;
      if (used[hand] >= MATERIALS[hand].n) hand = null;
      noise(0.05, { freq: 1700, q: 1, volume: 0.16 });
      text.textContent = s.got === s.kind ? 'יושב טוב.' : 'זה מחזיק, אבל רועד קצת.';
      draw();
      drawTools();
      if (spots.every((x) => x.got === x.kind)) end();
    };
    build();
    draw();
    expose('__ny', { kind: 'track', want: 'size' });
    const size = await pick(tools, TRACKS.map((t) => `${t.name}: ${t.pages} דפים`), { data: TRACKS.map((t) => t.id), className: 'ny-choices ny-sizes' });
    track = TRACKS[size];
    build();
    live = true;
    let end = () => {};
    const over = new Promise((r) => (end = r));
    draw();
    drawTools();
    text.textContent = `${team.quiet.name}: "אטב לכיסא, נייר דבק בין הדפים, ועט מתחת לדף ששוקע."`;
    const bar = el('div', 'kh-timebar ny-timebar');
    const fill = el('span');
    bar.append(fill);
    text.after(bar);
    expose('__ny', { kind: 'track', want: 'place' });
    onClose(numberKeys(() => (live ? Object.values(toolButtons) : [])));
    onClose(arrowKeys(c, '.ny-track-spot, .ny-material'));
    let left = TRACK_SECONDS;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      left -= ((now - last) / 1000) * speed();
      last = now;
      fill.style.width = `${Math.max(0, left / TRACK_SECONDS) * 100}%`;
      bar.classList.toggle('is-late', left < 8);
      if (left <= 0) end();
    }, 100);
    onClose(() => clearInterval(timer));
    toolButtons.clip.focus({ preventScroll: true });
    await over;
    clearInterval(timer);
    live = false;
    draw();
    tools.innerHTML = '';
    bar.remove();
    expose('__ny', null);
    text.textContent = 'ידיים למטה. המפקד מניח את הכדור.';
    const fell = spots.findIndex((s) => s.got !== s.kind);
    const pts = pathPoints();
    const ball = stage.querySelector('#ny-ball');
    ball.setAttribute('visibility', 'visible');
    const stopAt = fell < 0 ? pts.at(-1)[0] : spots[fell].x + (fell === 0 ? 4 : 0);
    const at = (x) => {
      const j = Math.max(1, pts.findIndex((p) => p[0] >= x));
      const [a, b] = [pts[j - 1], pts[j]];
      const k = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * k;
    };
    ball.setAttribute('transform', `translate(${pts[0][0]} ${pts[0][1] - 18})`);
    await wait(700);
    const t0 = performance.now();
    await new Promise((resolve) => {
      const run = () => {
        const t = ((performance.now() - t0) / 1000) * speed();
        const x = pts[0][0] + Math.min(stopAt - pts[0][0], 40 * t + 62 * t * t);
        ball.setAttribute('transform', `translate(${x.toFixed(1)} ${(at(x) - 18).toFixed(1)}) rotate(${(x * 4.6).toFixed(0)})`);
        if (x >= stopAt - 0.01) resolve();
        else if (ball.isConnected) window.requestAnimationFrame(run);
        else resolve();
      };
      run();
    });
    let score = track.worth;
    if (fell >= 0) {
      const x = stopAt;
      const y0 = at(x) - 18;
      const t1 = performance.now();
      await new Promise((resolve) => {
        const drop = () => {
          const t = ((performance.now() - t1) / 1000) * speed();
          const y = Math.min(262, y0 + 420 * t * t);
          ball.setAttribute('transform', `translate(${(x + 30 * t).toFixed(1)} ${y.toFixed(1)}) rotate(${(x * 4.6 + 200 * t).toFixed(0)})`);
          if (y >= 262 || !ball.isConnected) resolve();
          else window.requestAnimationFrame(drop);
        };
        drop();
      });
      noise(0.12, { freq: 300, q: 0.8, volume: 0.28, filter: 'lowpass' });
      fx.bad();
      score = track.worth * 0.35 * (fell / spots.length + 0.4);
      const s = spots[fell];
      text.textContent = `הכדור נפל ב"${s.hint}": ${s.got ? `${MATERIALS[s.got].name} לא מתאים שם.` : 'שם לא היה כלום.'}`;
    } else {
      tone(740, 0.12, { volume: 0.14 });
      fx.done();
      text.textContent = `הכדור עבר ${track.pages} דפים ונעצר על הכיסא. ${track.id === 'long' ? 'כל הכיתה מוחאת כפיים.' : 'עבר. מסלול ארוך יותר היה שווה יותר.'}`;
    }
    await go(c, 'להרצאות ◂');
    close({ size: track.id, ok: fell < 0, fell, score });
  });
}

// ---------- The classroom: the lecture ----------

/** Three choices: opening, example, ending. Resolves to { score 0..1, picks }. */
export function lecture(game, { topic }) {
  const t = TOPICS.find((x) => x.id === topic) ?? TOPICS[0];
  return screen(game, 'ny-lecture', async (root, close, { onClose }) => {
    const c = card(root, `ההרצאה שלך · ${t.icon} ${t.name}`, 'ארבע דקות מול הכיתה');
    onClose(() => expose('__ny', null));
    c.append(el('p', 'pp-sub', 'עדות, מרץ 2025: כל אחד מרצה 4–5 דקות. מה אומרים ומה זה שווה: של המשחק.'));
    const talk = el('div', 'ny-talk-lines');
    const q = el('p', 'ny-say', '');
    const holder = el('div');
    c.append(talk, q, holder);
    const scores = [];
    for (const key of ['open', 'example', 'end']) {
      const part = LECTURE[key];
      q.textContent = part.title;
      const cards = shuffle([{ score: 1, text: t[key] }, ...part.others]);
      expose('__ny', { kind: 'lecture', want: 'best', bad: 'worst' });
      const low = Math.min(...cards.map((x) => x.score));
      const k = await pick(holder, cards.map((x) => x.text), { data: cards.map((x) => (x.score === 1 ? 'best' : x.score === low ? 'worst' : 'middle')) });
      scores.push(cards[k].score);
      const line = el('p', cards[k].score === 1 ? 'good' : cards[k].score > 0.3 ? '' : 'bad', cards[k].text);
      talk.append(line);
    }
    const score = mean(scores);
    q.textContent = score > 0.9 ? 'מישהו בשורה האחרונה הפסיק לשחק בעט והקשיב.' : score > 0.5 ? 'הקשיבו לך, רוב הזמן.' : 'שקט מנומס. שניים הסתכלו על השעון.';
    (score > 0.5 ? fx.done : fx.warning)();
    await go(holder, 'לשבת ◂');
    close({ score });
  });
}

// ---------- The sociometric page ----------

/** Resolves to { high: role, low: role }. */
export function sociometric(game, { team, knows }) {
  return screen(game, 'ny-socio', async (root, close, { onClose }) => {
    const c = card(root, 'דף אישי · אף אחד אחר לא רואה', 'מי מתאים ליחידה, ומי פחות?');
    onClose(() => expose('__ny', null));
    c.append(el('p', 'pp-sub', 'עדות, מרץ 2025: כל אחד מדרג את חברי הצוות. {תיזכר|תיזכרי} מה {ראית|ראית} ליד השקים וליד הגלגל, לא מי הכי מצחיק.'));
    const order = shuffle(['quiet', 'steady', 'sloppy']);
    const row = el('div', 'ny-mates');
    const cards = {};
    for (const role of order) {
      const m = button('', 'ny-mate');
      m.dataset.act = role;
      m.append(el('span', 'ny-mate-icon', '🧍'), el('b', '', team[role].name), el('small', '', knows ? ROLES[role].line : 'מהצוות שלך'));
      row.append(m);
      cards[role] = m;
    }
    const q = el('p', 'ny-say', '');
    c.append(q, row);
    const choose = (text, want) => {
      q.textContent = T(text);
      expose('__ny', { kind: 'socio', want });
      const free = order.filter((r) => !cards[r].disabled);
      cards[free[0]].focus({ preventScroll: true });
      return new Promise((resolve) => {
        const off = numberKeys(() => order.map((r) => cards[r]));
        for (const r of free) {
          cards[r].onclick = () => {
            off();
            free.forEach((x) => (cards[x].onclick = null));
            fx.click();
            cards[r].disabled = true;
            resolve(r);
          };
        }
      });
    };
    const mark = (role, text, kind) => {
      cards[role].classList.add(kind);
      cards[role].querySelector('.ny-mate-icon').textContent = text;
    };
    const high = await choose('מי הכי מתאים?', 'quiet');
    mark(high, '⬆️', 'high');
    const low = await choose('ומי פחות מתאים?', 'sloppy');
    mark(low, '⬇️', 'low');
    order.forEach((r) => (cards[r].disabled = true));
    expose('__ny', null);
    q.textContent = 'הדף מתקפל ונכנס למעטפה.';
    await go(c, 'לתחנות האישיות ◂');
    close({ high, low });
  });
}
