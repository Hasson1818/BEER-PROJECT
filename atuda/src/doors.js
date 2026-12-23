import { showScreen, el, button } from '../../pilot-path/shared/screens.js';
import { fx, tone, noise } from '../../pilot-path/shared/fx.js';
import { PROGRAMS, YEARLY, NO_ENGLISH, SUBJECTS, doorFor, whyDoor } from './content.js';

// The board of doors: a corridor with nine real doors under a departures board that shows your own numbers. First every
// door is sorted (open to me / closed / there is another door), and then one of them is picked.

const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};

const sound = {
  open() {
    noise(0.35, { freq: 500, sweep: 1500, q: 1.2, volume: 0.09 });
    tone(320, 0.2, { type: 'triangle', volume: 0.06, slide: 520 });
  },
  locked() {
    noise(0.05, { freq: 1500, q: 3, volume: 0.16 });
    noise(0.05, { freq: 1200, q: 3, volume: 0.14, at: 0.11 });
  },
  side() {
    noise(0.2, { freq: 900, sweep: 2000, q: 2, volume: 0.07 });
    tone(520, 0.14, { type: 'sine', volume: 0.08, at: 0.1 });
  },
};

/** One door. state: null | 'open' | 'closed' | 'other'; `mark`: a small sticker from an earlier run ('in' | 'out'). */
export function doorNode(p, { state = null, mark = null, tag = 'div' } = {}) {
  const door = tag === 'button' ? button('', 'at-door') : el('div', 'at-door');
  door.style.setProperty('--door', p.color);
  door.dataset.id = p.id;
  const lintel = el('span', 'at-lintel');
  lintel.append(el('i', 'at-lamp'), el('b', 'at-plate', p.name));
  const frame = el('span', 'at-frame');
  const inside = el('span', 'at-inside');
  inside.append(el('span', 'at-inside-icon', p.icon));
  const leaf = el('span', 'at-leaf');
  leaf.append(el('span', 'at-window', p.icon), el('span', 'at-need', String(p.psy)), el('i', 'at-knob'));
  const bar = el('span', 'at-bar', 'סגור');
  const hatch = el('span', 'at-hatch');
  hatch.append(el('span', 'at-hatch-leaf'), el('small', '', '75'));
  frame.append(inside, leaf, bar, hatch);
  if (!p.playable) frame.append(el('small', 'at-info-tag', 'רק מידע'));
  door.append(lintel, frame);
  if (mark) door.append(el('i', `at-sticker ${mark}`, mark === 'in' ? '✓' : '↺'));
  door.setState = (next, withSound = false) => {
    door.classList.remove('is-open', 'is-closed', 'is-other');
    if (next) door.classList.add(`is-${next}`);
    if (withSound) sound[{ open: 'open', closed: 'locked', other: 'side' }[next]]?.();
  };
  door.setState(state);
  return door;
}

/** The departures board: every character on its own flap. */
export function flapBoard(rows) {
  const board = el('div', 'at-flaps');
  for (const [label, value, wide] of rows) {
    const group = el('div', `at-flap-group${wide ? ' wide' : ''}`);
    group.append(el('small', '', label));
    const line = el('div', 'at-flap-line');
    const text = String(value);
    line.setAttribute('role', 'img');
    line.setAttribute('aria-label', text);
    if (/^\d+$/.test(text)) line.dir = 'ltr';
    [...text].forEach((ch, k) => {
      const cell = el('span', `at-flap${ch === ' ' ? ' gap' : ''}`, ch);
      cell.style.animationDelay = `${k * 45}ms`;
      line.append(cell);
    });
    group.append(line);
    board.append(group);
  }
  return board;
}

const needs = (p) => [
  ['פסיכומטרי', p.psyText ?? String(p.psy), 'psy'],
  ['דפ״ר', p.dapar ? String(p.dapar) : p.daparText, 'dapar'],
  ['בגרות', p.fiveText ?? (p.five ? `5 יח״ל ${p.five}` : 'לא נמצא מקור ליח״ל'), 'five'],
];

/** What this programme asks for, as small labels. With `me`, each one is marked by your numbers. */
function needList(p, me = null) {
  const list = el('ul', 'at-needs');
  for (const [label, value, key] of needs(p)) {
    const li = el('li');
    li.append(el('small', '', label), el('b', '', value));
    if (me && key === 'psy') li.className = me.psy >= p.psy ? 'yes' : p.side && me.psy >= p.side ? 'maybe' : 'no';
    if (me && key === 'dapar' && p.dapar) li.className = me.dapar >= p.dapar ? 'yes' : 'no';
    list.append(li);
  }
  return list;
}
const about = (p) => [p.study, p.where, p.years].filter(Boolean).join(' · ');

const SORT = [
  { id: 'open', label: 'פתוח לי', icon: '🟢' },
  { id: 'closed', label: 'סגור לי', icon: '🔴' },
  { id: 'other', label: 'יש דלת אחרת', icon: '🟡' },
];

/**
 * The corridor. options: { me, sorted (true = the doors are already sorted), tried: { [id]: 'in' | 'out' } }.
 * Resolves to { id, right } (the picked programme and how many doors were sorted right at once), or { id: 'data' } to
 * go back and change the numbers.
 */
export function doorsBoard(game, { me, sorted = false, tried = {} }) {
  return showScreen(game, 'at-screen at-hall-screen', async (root, close, { onClose }) => {
    const hall = el('div', 'at-hall');
    const top = el('div', 'at-ceiling');
    top.append(flapBoard([['פסיכומטרי', me.psy], ['דפ״ר', me.dapar], ['5 יח״ל', SUBJECTS.join(' '), true]]));
    const row = el('div', 'at-doors');
    const card = el('div', 'at-paper at-door-card');
    card.setAttribute('aria-live', 'polite');
    const foot = el('p', 'at-foot');
    foot.append(el('span', '', YEARLY), el('span', '', NO_ENGLISH));
    hall.append(top, row, card, foot);
    root.append(hall);

    const doors = new Map();
    for (const p of PROGRAMS) {
      const node = doorNode(p, { state: sorted ? doorFor(p, me) : null, mark: tried[p.id], tag: 'button' });
      node.setAttribute('aria-label', p.name);
      doors.set(p.id, node);
      row.append(node);
    }

    // The number keys press the buttons that are on the card right now.
    let keyed = [];
    const onKey = (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= keyed.length) keyed[n - 1].click();
    };
    document.addEventListener('keydown', onKey);
    onClose(() => document.removeEventListener('keydown', onKey));

    // ---------- 1. Sorting ----------
    let right = 0;
    if (!sorted) {
      row.classList.add('sorting');
      for (const [i, p] of PROGRAMS.entries()) {
        const node = doors.get(p.id);
        node.classList.add('now');
        const truth = doorFor(p, me);
        dev(SORT.find((s) => s.id === truth).label);
        card.innerHTML = '';
        const head = el('div', 'at-card-head');
        head.append(el('b', '', `${p.icon} ${p.name}`), el('span', 'at-count', `דלת ${i + 1} מתוך ${PROGRAMS.length}`));
        const line = el('p', 'at-line', about(p));
        const list = needList(p);
        const ask = el('div', 'at-sort');
        card.append(head, line, list, ask);
        const answer = await new Promise((resolve) => {
          keyed = SORT.map((s, k) => {
            const b = button('', `at-choice at-sort-${s.id}`);
            b.append(el('i', 'at-key', String(k + 1)), el('span', '', s.label));
            b.addEventListener('click', () => resolve(s.id));
            ask.append(b);
            return b;
          });
        });
        keyed = [];
        const ok = answer === truth;
        if (ok) right++;
        node.setState(truth, true);
        list.replaceWith(needList(p, me));
        ask.remove();
        const verdict = el('p', `at-verdict ${ok ? 'good' : 'bad'}`, ok ? 'נכון.' : whyDoor(p, me));
        card.append(verdict);
        if (ok) await new Promise((r) => setTimeout(r, 620));
        else {
          const go = button('הבנתי', 'at-btn');
          card.append(go);
          go.focus();
          await new Promise((r) => go.addEventListener('click', () => (fx.click(), r()), { once: true }));
        }
        node.classList.remove('now');
      }
      row.classList.remove('sorting');
      fx.done();
    }

    // ---------- 2. Picking ----------
    dev(null);
    row.classList.add('picking');
    let picked = null;
    const welcome = () => {
      card.innerHTML = '';
      card.append(
        el('b', 'at-title', sorted ? 'לאיזו דלת הפעם?' : `מיינת ${right} מתוך ${PROGRAMS.length} בניסיון ראשון. עכשיו בוחרים דלת אחת`),
        el('p', 'at-line', 'לחצו על דלת כדי לקרוא מה מחכה מאחוריה. חמש תוכניות אפשר לעבור במשחק, וארבע הן כרטיסי מידע.'),
      );
      const change = button('לשנות את הנתונים שלי', 'at-btn ghost');
      change.addEventListener('click', () => {
        fx.click();
        close({ id: 'data', right: sorted ? null : right });
      });
      card.append(change);
    };
    const show = (p) => {
      picked = p.id;
      for (const [id, node] of doors) node.classList.toggle('now', id === p.id);
      card.innerHTML = '';
      const state = doorFor(p, me);
      const head = el('div', 'at-card-head');
      head.append(el('b', '', `${p.icon} ${p.name}`), el('span', 'at-count', p.source));
      card.append(head, el('p', 'at-line', about(p)), needList(p, me));
      if (!p.playable) {
        card.append(el('p', 'at-line', p.info), el('p', 'at-verdict', 'המיון הזה עוד לא במשחק. בחרו דלת אחרת.'));
        return;
      }
      const way = el('ol', 'at-way');
      for (const s of p.way) way.append(el('li', '', s));
      card.append(way, el('p', 'at-rule', `החוק: ${p.rule} (${p.waySource})`));
      const go = button(state === 'closed' ? 'לנסות בכל זאת' : state === 'other' ? 'להיכנס מהדלת השנייה' : 'להיכנס', 'at-btn');
      go.dataset.go = p.id;
      go.addEventListener('click', () => {
        fx.click();
        close({ id: p.id, right: sorted ? null : right });
      });
      if (state === 'closed') card.append(el('p', 'at-verdict bad', whyDoor(p, me)));
      card.append(go);
      go.focus({ preventScroll: true });
    };
    for (const p of PROGRAMS)
      doors.get(p.id).addEventListener('click', () => {
        fx.click();
        show(p);
        card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    keyed = PROGRAMS.map((p) => doors.get(p.id));
    welcome();
  });
}

/**
 * One big door and what happens to it. kind: 'closed' (a knock, and it stays shut) or 'other' (the small side door opens).
 */
export function doorMoment(game, p, { kind, title, text, label = 'המשך' }) {
  return showScreen(game, 'at-screen at-hall-screen', async (root, close) => {
    const hall = el('div', 'at-hall at-hall-one');
    const node = doorNode(p, { state: kind === 'other' ? 'closed' : null });
    node.classList.add('big');
    const card = el('div', 'at-paper');
    card.append(el('h2', 'at-title', title));
    for (const line of [text].flat()) card.append(el('p', 'at-line', line));
    const go = button(label, 'at-btn');
    card.append(go);
    hall.append(node, card);
    root.append(hall);
    await new Promise((r) => setTimeout(r, 700));
    node.setState(kind, true);
    if (kind === 'closed') node.classList.add('shake');
    go.focus();
    go.addEventListener('click', () => {
      fx.click();
      close();
    });
  });
}
