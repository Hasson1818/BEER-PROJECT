// The 2D tasks of גיבוש יהל״ם ומורן (panels on top of the 3D field). Everything inside them (parts, grids, puzzles,
// pictures, mazes, shapes) is the game's own; what each one mirrors is written in content.js FACTS and README.md.
import { UNITS, LOCKS, BOOKLET, AERIAL, MAZE, SOCIO_FIT, INTRO } from './content.js';
import { click, chime } from '../../shared/engine/audio.js';

/** Dev only: what the current task expects, for the test bot (.devtools/yahalom-bot.js). */
export const DEV = { current: null };
const dev = (info) => {
  if (import.meta.env.DEV) DEV.current = info;
};
const devMark = (node, key, value) => {
  if (import.meta.env.DEV) node.dataset[key] = String(value);
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, className = 'button') {
  const b = el('button', className, text);
  b.type = 'button';
  return b;
}
function actions(...buttons) {
  const row = el('div', 'actions');
  row.append(...buttons);
  return row;
}
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

// Real elapsed time with setTimeout, so a slow frame rate does not stretch it.
function timerLine(node, seconds, onEnd, label = 'זמן') {
  const end = performance.now() + seconds * 1000;
  let id = 0;
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
    node.textContent = `${label}: ${left} שנ׳`;
    if (left <= 0) return onEnd();
    id = setTimeout(tick, 250);
  };
  tick();
  return () => {
    stopped = true;
    clearTimeout(id);
  };
}

/** Arrow keys move the focus inside a grid of buttons (the grid itself is laid out left-to-right). */
function gridKeys(container, cols) {
  container.addEventListener('keydown', (event) => {
    const cells = [...container.querySelectorAll('button')];
    const i = cells.indexOf(document.activeElement);
    if (i < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const next = cells[i + step];
    next?.focus();
  });
}

/** Number keys 1..n press the n-th button of `getButtons()` (ignores the first moments, so a held key does not jump). */
function numberKeys(ui, getButtons) {
  const openedAt = performance.now();
  return ui.onKey((event) => {
    if (event.repeat || performance.now() - openedAt < 300) return;
    const k = Number(event.key) - 1;
    if (!(k >= 0)) return;
    const b = getButtons()[k];
    if (!b) return;
    event.preventDefault();
    b.click();
  });
}

// ---------- The opening card ----------

/** What the stage is, how to play, and what is fact and what is the game's own. Enter / Space / the button. */
export function introCard(ui) {
  return ui.panel('fact yh-intro', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'שלב חדש · סיירות וקומנדו'), el('h2', '', INTRO.title), el('p', 'yh-lead', INTRO.lead), el('p', '', INTRO.routes));
    const keys = el('dl', 'yh-keys');
    for (const [k, v] of INTRO.keys) keys.append(el('dt', '', k), el('dd', '', v));
    const go = button('מתחילים');
    go.addEventListener('click', () => close());
    panel.append(keys, el('p', 'note', INTRO.honest), actions(go));
    const openedAt = performance.now();
    cleanup(
      ui.onKey((event) => {
        if (performance.now() - openedAt < 400 || event.repeat) return;
        if (['Enter', 'Space'].includes(event.code)) {
          event.preventDefault();
          close();
        }
      }),
    );
    dev({ kind: 'intro' });
  });
}

// ---------- The route picker ----------

/** `who`: 'm' | 'f'. Resolves to a UNITS key. A card for the other gender is shown locked, with the reason. */
export function unitPicker(ui, who) {
  return ui.panel('fact yh-pick', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'אחרי הגיוס · בתוך הטירונות'), el('h2', '', 'לאיזה גיבוש הולכים?'));
    panel.append(el('p', '', 'שלושה מסלולים ליחידות המיוחדות של שני חילות. בכולם המיון קורה אחרי הגיוס, בתוך הטירונות, ולא ביום מיון לפני.'));
    const grid = el('div', 'yh-cards');
    const note = el('p', 'bag-note');
    for (const [key, unit] of Object.entries(UNITS)) {
      const locked = unit.who !== who;
      const card = button('', `yh-card${locked ? ' locked' : ''}`);
      if (locked) card.setAttribute('aria-disabled', 'true');
      const lock = key === 'moran' ? LOCKS.moranF : key === 'yahalom' ? LOCKS.yahalomF : LOCKS.yahalomWM;
      card.append(el('strong', '', `${grid.children.length + 1}. ${locked ? '🔒 ' : ''}${unit.card}`), el('span', 'yh-line', unit.line), el('span', 'yh-note', unit.note));
      card.addEventListener('click', () => {
        click();
        if (locked) {
          note.textContent = lock;
          card.classList.remove('shake');
          void card.offsetWidth;
          card.classList.add('shake');
          return;
        }
        close(key);
      });
      grid.append(card);
    }
    panel.append(grid, note, el('p', 'note', 'מקשים 1–3, או לחיצה על כרטיס.'));
    cleanup(numberKeys(ui, () => [...grid.children]));
    dev({ kind: 'pick' });
  });
}

// ---------- The booklet ----------

/** The material booklet: read it in the time there is. */
export function bookletStudy(ui, seconds = 40, eyebrow = 'חוברת חומר · "יהיה מבחן"') {
  return ui.panel('fact yh-booklet', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', eyebrow), el('h2', '', BOOKLET.title));
    const table = el('div', 'yh-symbols');
    for (const [mark, name, meaning] of BOOKLET.symbols) {
      const row = el('div', 'yh-symbol');
      row.append(el('b', `yh-mark yh-mark-${BOOKLET.symbols.findIndex((s) => s[0] === mark)}`, mark), el('span', '', `${name}: ${meaning}`));
      table.append(row);
    }
    const list = el('ul', 'yh-lines');
    for (const line of BOOKLET.lines) list.append(el('li', '', line));
    const time = el('p', 'note');
    const done = button('מחזיר את החוברת');
    done.addEventListener('click', () => close());
    panel.append(table, list, el('p', 'note', 'כל התוכן של החוברת בדיוני ושל המשחק. אין בה מידע טכני אמיתי.'), time, actions(done));
    cleanup(timerLine(time, seconds, () => close(), 'החוברת נלקחת בעוד'));
    dev({ kind: 'booklet' });
  });
}

/** Multiple-choice test. Resolves to the share of right answers. */
export function quiz(ui, { eyebrow, questions, seconds = null }) {
  return ui.panel('fact yh-quiz', (panel, close, cleanup) => {
    let right = 0;
    let i = 0;
    let done = false;
    const time = el('p', 'note');
    const finish = () => {
      if (done) return;
      done = true;
      close(right / questions.length);
    };
    const show = () => {
      panel.innerHTML = '';
      if (i >= questions.length) return finish();
      const item = questions[i];
      panel.append(el('p', 'eyebrow', `${eyebrow} · שאלה ${i + 1} מתוך ${questions.length}`), el('h2', '', item.q));
      const grid = el('div', 'bag-grid');
      current = grid;
      item.choices.forEach((choice, j) => {
        const b = button(`${j + 1}. ${choice}`, 'bag-item');
        devMark(b, 'right', j === item.answer);
        b.addEventListener('click', () => {
          click();
          if (j === item.answer) right++;
          i++;
          show();
        });
        grid.append(b);
      });
      panel.append(grid, time);
      dev({ kind: 'quiz', answer: item.answer });
    };
    let current = null;
    cleanup(numberKeys(ui, () => (current ? [...current.children] : [])));
    show();
    if (seconds) cleanup(timerLine(time, seconds, finish, 'זמן למבחן'));
  });
}

// ---------- A. Strip in the dark ----------

/**
 * The demonstration once, then the parts in the dark: one press feels a part (its name shows for a moment), a second
 * press while the name shows takes it. With `bib`, the tester asks a question in the middle. With `dark: false` the
 * names show and one press takes a part (the women's "mechanical task").
 * Resolves to { done, errors, seconds, bibRight }.
 */
export function partsTask(ui, { title, parts, dark = true, mask = false, bib = null, seconds = 45, demo = 8 }) {
  return ui.panel(`fact yh-weapon${dark ? ' dark' : ''}`, (panel, close, cleanup) => {
    let stop = () => {};
    let offKey = () => {};
    let started = false;
    let finished = false;
    cleanup(() => {
      stop();
      offKey();
    });

    const showDemo = () => {
      panel.append(el('p', 'eyebrow', `${title} · מדגימים פעם אחת`), el('h2', '', 'תזכור את הסדר'));
      const list = el('ol', 'yh-demo');
      for (const p of parts) list.append(el('li', '', p));
      const time = el('p', 'note');
      const ready = button(dark ? 'מוכן, לכבות את האור' : 'מוכן');
      ready.addEventListener('click', () => start());
      panel.append(list, el('p', 'note', 'שמות החלקים והסדר הם של המשחק.'), time, actions(ready));
      stop = timerLine(time, demo, () => start(), dark ? 'האור נכבה בעוד' : 'מתחילים בעוד');
      dev({ kind: 'demo' });
    };

    const start = () => {
      if (started) return;
      started = true;
      stop();
      panel.innerHTML = '';
      const startedAt = performance.now();
      let next = 0;
      let errors = 0;
      let bibRight = null;
      let asking = false;
      const head = [dark ? 'בחושך' : 'באור', mask ? 'עם מסכת אב״כ' : null].filter(Boolean).join(' · ');
      panel.append(el('p', 'eyebrow', `${title} · ${head}`), el('h2', '', dark ? 'מששו, ואז קחו לפי הסדר' : 'פרקו לפי הסדר'));
      panel.append(el('p', 'yh-help', dark ? 'לחיצה אחת: ממששים, והשם מופיע לרגע. לחיצה שנייה כשהשם גלוי: לוקחים. מקשים 1–6.' : 'לוחצים על החלקים לפי הסדר שהודגם. מקשים 1–6.'));
      const tray = el('div', 'yh-tray');
      tray.setAttribute('aria-label', 'חלקים שפורקו');
      const status = el('p', 'yh-status', ' ');
      const grid = el('div', 'yh-parts');
      const time = el('p', 'note');
      const tiles = shuffle(parts).map((part, k) => {
        const tile = button('', 'yh-part');
        const key = el('span', 'choice-key', String(k + 1));
        const label = el('span', 'yh-part-name', dark ? '?' : part);
        tile.append(key, label);
        devMark(tile, 'part', part);
        let hideTimer = 0;
        tile.addEventListener('click', () => {
          if (asking || finished || tile.classList.contains('taken')) return;
          click();
          if (dark && !tile.classList.contains('felt')) {
            tile.classList.add('felt');
            label.textContent = part;
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
              tile.classList.remove('felt');
              if (!tile.classList.contains('taken')) label.textContent = '?';
            }, 1500);
            return;
          }
          clearTimeout(hideTimer);
          if (part === parts[next]) {
            next++;
            tile.classList.remove('felt');
            tile.classList.add('taken');
            label.textContent = '✓';
            tray.append(el('span', 'yh-dot', '●'));
            status.textContent = `${next} מתוך ${parts.length}`;
            if (bib && next === 3 && bibRight === null) ask();
            if (next === parts.length) setTimeout(() => finish(true), 300);
          } else {
            errors++;
            tile.classList.remove('felt');
            if (dark) label.textContent = '?';
            tile.classList.add('wrong');
            setTimeout(() => tile.classList.remove('wrong'), 450);
            status.textContent = 'לא החלק הבא. מה פירקת אחרון?';
          }
          dev({ kind: 'parts', next: parts[next], asking });
        });
        grid.append(tile);
        return tile;
      });
      panel.append(tray, grid, status, time);
      if (mask) panel.append(el('div', 'yh-mask'));

      function ask() {
        asking = true;
        const box = el('div', 'yh-question');
        box.append(el('p', '', 'המגבש, תוך כדי: "מה מספר הכובע שלך?"'));
        const n = Number(bib);
        const options = shuffle([String(n), String(n + 11), String(n - 7)]);
        const row = el('div', 'yh-qrow');
        options.forEach((o, k) => {
          const b = button(`${k + 1}. ${o}`, 'button secondary');
          devMark(b, 'right', o === String(n));
          b.addEventListener('click', () => answer(o));
          row.append(b);
        });
        box.append(row);
        panel.append(box);
        dev({ kind: 'parts-question', bib: String(n) });
        function answer(o) {
          bibRight = o === String(n);
          box.remove();
          asking = false;
          status.textContent = bibRight ? 'המגבש: "טוב. תמשיך."' : 'המגבש: "בטוח? טוב, תמשיך."';
          dev({ kind: 'parts', next: parts[next], asking });
          answerKey = null;
        }
        answerKey = (k) => options[k] !== undefined && answer(options[k]);
      }
      let answerKey = null;

      const openedAt = performance.now();
      offKey = ui.onKey((event) => {
        if (event.repeat || performance.now() - openedAt < 250) return;
        const k = Number(event.key) - 1;
        if (!(k >= 0)) return;
        if (asking && answerKey) {
          event.preventDefault();
          answerKey(k);
        } else if (tiles[k]) {
          event.preventDefault();
          tiles[k].click();
        }
      });

      function finish(done) {
        if (finished) return;
        finished = true;
        stop();
        close({ done, errors, seconds: (performance.now() - startedAt) / 1000, bibRight: bibRight ?? !bib });
      }
      stop = timerLine(time, seconds, () => finish(false));
      dev({ kind: 'parts', next: parts[0], asking: false });
    };

    showDemo();
  });
}

// ---------- B. The sandbox ----------

/**
 * Find the dummy "mines" in a grid of sand. Slow probing is safe; fast probing is instant, but a fast probe on a
 * mine disqualifies. Disturbed sand hints where to look (some of it is a decoy).
 * Resolves to { found, total, disq, probes, score }.
 */
export function sandbox(ui, { size = 8, mines = 5, decoys = 4, seconds = 60 } = {}) {
  return ui.panel('fact yh-sandbox', (panel, close, cleanup) => {
    const cells = size * size;
    const all = shuffle([...Array(cells).keys()]);
    const mineSet = new Set(all.slice(0, mines));
    const marks = new Set([...mineSet, ...all.slice(mines, mines + decoys)]);
    let mode = 'slow';
    let found = 0;
    let probes = 0;
    let busy = false;
    let finished = false;
    let disq = false;

    panel.append(el('p', 'eyebrow', `ארגז החול · ${mines} "מוקשים" מדומים · ${seconds} שניות`), el('h2', '', 'מצאו את כל המוקשים'));
    panel.append(el('p', 'yh-help', 'בדיקה איטית בטוחה. בדיקה מהירה חוסכת זמן, אבל בדיקה מהירה על מוקש פוסלת. חול מופרע הוא רמז, לא תמיד נכון. חצים להזזה, Enter לבדיקה.'));
    const modes = el('div', 'yh-modes');
    const slowB = button('🐢 איטי ובטוח', 'button');
    const fastB = button('⚡ מהיר ומסוכן', 'button secondary');
    const setMode = (m) => {
      mode = m;
      slowB.className = m === 'slow' ? 'button' : 'button secondary';
      fastB.className = m === 'fast' ? 'button' : 'button secondary';
      slowB.setAttribute('aria-pressed', String(m === 'slow'));
      fastB.setAttribute('aria-pressed', String(m === 'fast'));
    };
    slowB.addEventListener('click', () => setMode('slow'));
    fastB.addEventListener('click', () => setMode('fast'));
    setMode('slow');
    modes.append(slowB, fastB);
    const grid = el('div', 'yh-sand-grid');
    grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    const status = el('p', 'yh-status', `נמצאו 0 מתוך ${mines}`);
    const time = el('p', 'note');

    const finish = () => {
      if (finished) return;
      finished = true;
      stopTimer();
      const score = (found / mines) * (disq ? 0.4 : 1);
      setTimeout(() => close({ found, total: mines, disq, probes, score }), disq ? 1400 : 500);
    };

    for (let i = 0; i < cells; i++) {
      const cell = button('', `yh-sand${marks.has(i) ? ' dist' : ''}`);
      cell.setAttribute('aria-label', `משבצת ${Math.floor(i / size) + 1}-${(i % size) + 1}`);
      devMark(cell, 'mine', mineSet.has(i));
      const reveal = () => {
        cell.classList.remove('probing');
        cell.classList.add('done');
        probes++;
        if (mineSet.has(i)) {
          cell.classList.add('mine');
          cell.textContent = '⚑';
          found++;
          chime();
          status.textContent = `נמצאו ${found} מתוך ${mines}`;
          if (found === mines) finish();
        } else cell.textContent = '·';
      };
      cell.addEventListener('click', () => {
        if (finished || cell.classList.contains('done') || cell.classList.contains('probing')) return;
        if (mode === 'fast') {
          click();
          if (mineSet.has(i)) {
            disq = true;
            cell.classList.add('boom', 'done');
            cell.textContent = '✕';
            status.textContent = 'בדיקה מהירה על מוקש. פסילה.';
            finish();
            return;
          }
          reveal();
          return;
        }
        if (busy) {
          status.textContent = 'בודקים לאט. משבצת אחת בכל פעם.';
          return;
        }
        busy = true;
        click();
        cell.classList.add('probing');
        cell.textContent = '…';
        setTimeout(() => {
          busy = false;
          if (!finished) reveal();
        }, 550);
      });
      grid.append(cell);
    }
    gridKeys(grid, size);
    panel.append(modes, grid, status, time);
    if (!window.matchMedia('(pointer: coarse)').matches) grid.querySelector('button')?.focus({ preventScroll: true });
    const stopTimer = timerLine(time, seconds, finish);
    cleanup(stopTimer);
    dev({ kind: 'sandbox' });
  });
}

// ---------- C. Team minefield ----------

const SIGNS = [
  { id: 'short', icon: '☝️', label: 'קורה קצרה קדימה' },
  { id: 'long', icon: '✌️', label: 'קורה ארוכה קדימה' },
  { id: 'cross', icon: '👉', label: 'עוברים' },
  { id: 'pull', icon: '🤏', label: 'מושכים את הקורה מאחור' },
];

/**
 * Turn-based: 5 stations (start, 3 barrels, end), 4 gaps, a short and a long beam. Only hand signals; talking works
 * but the tester writes it down. Three teammates also signal: some are right more often than others.
 * Resolves to { done, turns, touches, spoke, best, signals }.
 */
export function teamMinefield(ui, { signallers, fem = false }) {
  const GAPS = [2, 3, 2, 3]; // The game's own: 2 = short beam, 3 = long beam.
  const LEN = { short: 2, long: 3 };
  const NAMES = { short: 'הקצרה', long: 'הארוכה' };
  const accuracy = { leader: 0.95, steady: 0.75, loud: 0.4, helper: 0.85 };
  return ui.panel('fact yh-minefield', (panel, close, cleanup) => {
    let pos = 0;
    const beams = { short: 'held', long: 'held' }; // 'held' | gap index
    let turns = 0;
    let touches = 0;
    let spoke = 0;
    let finished = false;
    const signals = Object.fromEntries(signallers.map((p) => [p.name, [0, 0]]));
    let turnSignal = null;

    panel.append(el('p', 'eyebrow', 'שדה מוקשים צוותי · אסור לדבר · אסור לגעת בקרקע'), el('h2', '', 'העבירו את הצוות לצד השני'));
    panel.append(el('p', 'yh-help', 'קורה קצרה מגשרת על פער קצר, ארוכה על פער ארוך. אחרי שעוברים, מושכים את הקורה מאחור, אחרת היא נשארת שם. מקשים 1–4 לסימנים.'));
    const track = el('div', 'yh-track');
    const held = el('p', 'yh-held');
    const npc = el('p', 'yh-npc');
    const log = el('p', 'yh-status', 'הצוות מחכה לסימן.');
    const count = el('p', 'note');
    const pad = el('div', 'yh-signs');
    panel.append(track, held, npc, log, count, pad);

    const laidAt = (gap) => Object.keys(beams).find((k) => beams[k] === gap);
    /** What a good signaller shows now. */
    const best = () => {
      if (laidAt(pos)) return 'cross';
      if (pos > 0 && laidAt(pos - 1)) return 'pull';
      const need = GAPS[pos] === LEN.short ? 'short' : 'long';
      if (beams[need] === 'held') return need;
      return 'pull';
    };

    function draw() {
      track.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const node = el('div', `yh-node${i === pos ? ' here' : ''}`);
        node.append(el('span', 'yh-node-icon', i === 0 ? '🚩' : i === 4 ? '🏁' : '🛢️'));
        if (i === pos) node.append(el('span', 'yh-team', '👥'));
        track.append(node);
        if (i < 4) {
          const gap = el('div', `yh-gap ${GAPS[i] === 2 ? 'short' : 'long'}`);
          const beam = laidAt(i);
          if (beam) gap.append(el('span', `yh-beam ${beam}`));
          gap.append(el('small', '', GAPS[i] === 2 ? 'קצר' : 'ארוך'));
          track.append(gap);
        }
      }
      const h = Object.keys(beams).filter((k) => beams[k] === 'held').map((k) => NAMES[k]);
      held.textContent = `אצל הצוות: ${h.length ? h.join(', ') : 'אין קורות'}`;
      count.textContent = `תורות: ${turns} · נגיעות בקרקע: ${touches}${spoke ? ` · דיברתם: ${spoke}` : ''}`;
      // One teammate signals before you.
      const who = signallers[turns % signallers.length];
      const right = best();
      const sign = Math.random() < (accuracy[who.info.trait] ?? 0.7) ? right : shuffle(SIGNS.map((s) => s.id).filter((s) => s !== right))[0];
      turnSignal = { who, right: sign === right };
      const s = SIGNS.find((x) => x.id === sign);
      npc.textContent = `${who.name} ${fem ? 'מסמנת' : 'מסמן'}: ${s.icon} ${s.label}`;
      dev({ kind: 'minefield', best: right });
    }

    function act(sign, talking = false) {
      if (finished) return;
      click();
      turns++;
      if (turnSignal) {
        const tally = signals[turnSignal.who.name];
        tally[1]++;
        if (turnSignal.right) tally[0]++;
      }
      if (talking) {
        spoke++;
        sign = best();
      }
      const say = (t) => {
        log.textContent = talking ? `אמרת בקול. המגבש רשם משהו. ${t}` : t;
      };
      if (sign === 'short' || sign === 'long') {
        if (beams[sign] !== 'held') say(`הקורה ${NAMES[sign]} לא אצלכם. הצוות מסתכל עליך.`);
        else if (laidAt(pos)) say('כבר יש קורה קדימה.');
        else if (pos >= 4) say('אתם כבר בסוף.');
        else if (LEN[sign] < GAPS[pos]) {
          touches++;
          say(`הקורה ${NAMES[sign]} קצרה מדי. היא נפלה לקרקע ומשכתם אותה בחזרה.`);
        } else if (LEN[sign] > GAPS[pos]) say(`הקורה ${NAMES[sign]} ארוכה מדי לפער הזה. לא נשענת על החבית.`);
        else {
          beams[sign] = pos;
          say(`הצוות מניח את הקורה ${NAMES[sign]} קדימה.`);
        }
      } else if (sign === 'cross') {
        if (laidAt(pos)) {
          pos++;
          say(pos >= 4 ? 'כולם עברו!' : 'הצוות עובר על הקורה לחבית הבאה.');
        } else {
          touches++;
          say('אין קורה קדימה. מישהו דרך על הקרקע.');
        }
      } else if (sign === 'pull') {
        const behind = pos > 0 ? laidAt(pos - 1) : null;
        const far = Object.keys(beams).find((k) => beams[k] !== 'held' && beams[k] < pos - 1);
        if (behind) {
          beams[behind] = 'held';
          say(`משכתם את הקורה ${NAMES[behind]} מאחור.`);
        } else if (far) {
          beams[far] = 'held';
          touches++;
          say(`הקורה ${NAMES[far]} נשארה רחוק מאחור. מישהו ירד לקרקע להביא אותה.`);
        } else say('אין מה למשוך.');
      }
      if (pos >= 4 || turns >= 18 || touches >= 4) {
        finished = true;
        draw();
        npc.textContent = '';
        const done = pos >= 4;
        if (!done) log.textContent = touches >= 4 ? 'המגבש עוצר: יותר מדי נגיעות בקרקע.' : 'המגבש עוצר: נגמר הזמן.';
        const ranked = Object.entries(signals).filter(([, [, t]]) => t > 0).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
        const result = { done, pos, turns, touches, spoke, best: ranked[0]?.[0] ?? null, worst: ranked[ranked.length - 1]?.[0] ?? null, signals };
        setTimeout(() => close(result), 1300);
        return;
      }
      draw();
    }

    SIGNS.forEach((s, k) => {
      const b = button('', 'yh-sign');
      b.append(el('span', 'choice-key', String(k + 1)), el('span', 'yh-sign-icon', s.icon), el('span', '', s.label));
      devMark(b, 'sign', s.id);
      b.addEventListener('click', () => act(s.id));
      pad.append(b);
    });
    const talk = button('🗣 להסביר בקול (אסור)', 'button secondary yh-talk');
    talk.addEventListener('click', () => act(null, true));
    pad.append(talk);
    const openedAt = performance.now();
    cleanup(
      ui.onKey((event) => {
        if (event.repeat || performance.now() - openedAt < 250) return;
        const k = Number(event.key) - 1;
        if (k >= 0 && k < SIGNS.length) {
          event.preventDefault();
          act(SIGNS[k].id);
        }
      }),
    );
    draw();
  });
}

// ---------- Aerial photo (תצ״א) ----------

/** The picture is the game's own, drawn here. 4×3 cells, left to right in the picture. */
const AERIAL_SVG = `
<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="400" height="300" fill="#b7ad84"/>
  <rect x="0" y="0" width="130" height="95" fill="#8f9a5c"/><rect x="140" y="10" width="90" height="70" fill="#a3a26a"/>
  <rect x="250" y="190" width="140" height="100" fill="#8a9358"/><rect x="20" y="200" width="70" height="80" fill="#9aa067"/>
  <path d="M0 140 C 80 120, 150 170, 230 150 S 360 110, 400 130" stroke="#6b5a3e" stroke-width="16" fill="none"/>
  <path d="M0 140 C 80 120, 150 170, 230 150 S 360 110, 400 130" stroke="#7d6a4a" stroke-width="8" fill="none"/>
  <path d="M245 0 L 245 300" stroke="#55534d" stroke-width="10"/>
  <path d="M245 0 L 245 300" stroke="#e8e3d0" stroke-width="1.5" stroke-dasharray="8 8"/>
  <rect x="233" y="140" width="24" height="22" fill="#cfc8b0" stroke="#3b3a35" stroke-width="2"/>
  <path d="M250 78 C 275 82, 300 62, 335 45" stroke="#e2d6b2" stroke-width="5" fill="none" stroke-dasharray="6 5"/>
  <circle cx="335" cy="45" r="3" fill="#e2d6b2"/>
  <path d="M110 300 L 160 205 L 215 200" stroke="#4a4436" stroke-width="1.5" fill="none"/>
  <g fill="#c9b9a0" stroke="#5c5346" stroke-width="1.5">
    <rect x="150" y="20" width="26" height="20"/><rect x="182" y="26" width="18" height="16"/><rect x="160" y="48" width="22" height="18"/>
    <rect x="30" y="230" width="20" height="16"/><rect x="58" y="240" width="18" height="14"/>
  </g>
  <circle cx="335" cy="240" r="9" fill="#9fb3c0" stroke="#3d4b55" stroke-width="2"/>
  <ellipse cx="339" cy="244" rx="9" ry="4" fill="rgba(0,0,0,0.18)"/>
  <circle cx="95" cy="45" r="7" fill="#d8c27a" stroke="#8a7a40" stroke-width="2"/>
  <circle cx="110" cy="60" r="7" fill="#d8c27a" stroke="#8a7a40" stroke-width="2"/>
  <g fill="#4d6a35"><circle cx="170" cy="230" r="8"/><circle cx="185" cy="250" r="7"/><circle cx="360" cy="160" r="9"/><circle cx="40" cy="170" r="7"/></g>
</svg>`;
// Where each target is: column (0..3, left to right in the picture) and row (0..2).
const AERIAL_CELLS = { bridge: [2, 1], tank: [3, 2], trail: [3, 0] };

export function aerialPhoto(ui, { seconds = 45 } = {}) {
  return ui.panel('fact yh-aerial', (panel, close, cleanup) => {
    let i = 0;
    let right = 0;
    let finished = false;
    panel.append(el('p', 'eyebrow', 'תצ״א · צילום אוויר מצויר ובדיוני'), el('h2', '', 'מצאו שלושה פרטים'));
    const ask = el('p', 'yh-ask');
    const wrap = el('div', 'yh-photo');
    wrap.innerHTML = AERIAL_SVG;
    const cells = el('div', 'yh-photo-cells');
    const status = el('p', 'yh-status', ' ');
    const time = el('p', 'note');
    const finish = () => {
      if (finished) return;
      finished = true;
      stop();
      setTimeout(() => close(right / AERIAL.targets.length), 600);
    };
    const target = () => AERIAL_CELLS[AERIAL.targets[i].id];
    const next = () => {
      if (i >= AERIAL.targets.length) return finish();
      ask.textContent = `${i + 1}/${AERIAL.targets.length} · ${AERIAL.targets[i].ask}`;
      const [c, r] = target();
      dev({ kind: 'aerial', cell: r * 4 + c });
    };
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const b = button('', 'yh-photo-cell');
        b.setAttribute('aria-label', `שורה ${r + 1}, עמודה ${c + 1}`);
        devMark(b, 'cell', r * 4 + c);
        b.addEventListener('click', () => {
          if (finished) return;
          click();
          const [tc, tr] = target();
          const ok = tc === c && tr === r;
          if (ok) right++;
          b.classList.add(ok ? 'ok' : 'no');
          setTimeout(() => b.classList.remove('ok', 'no'), 600);
          status.textContent = ok ? '✓ נכון' : '✗ לא שם';
          i++;
          next();
        });
        cells.append(b);
      }
    }
    gridKeys(cells, 4);
    wrap.append(cells);
    panel.append(ask, wrap, status, time, el('p', 'note', 'חצים וEnter, או לחיצה על המקום בתמונה.'));
    if (!window.matchMedia('(pointer: coarse)').matches) cells.querySelector('button')?.focus({ preventScroll: true });
    const stop = timerLine(time, seconds, finish);
    cleanup(stop);
    next();
  });
}

// ---------- Pen-and-paper maze ----------

/** Draw a path from S to E one cell at a time (click a neighbour, or arrow keys). Resolves to { done, moves, best, seconds }. */
export function mazeTask(ui, { seconds = 40 } = {}) {
  const rows = MAZE.length;
  const cols = MAZE[0].length;
  const open = (r, c) => MAZE[r]?.[c] && MAZE[r][c] !== '#';
  let start;
  let exit;
  MAZE.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === 'S') start = [r, c];
      if (ch === 'E') exit = [r, c];
    }),
  );
  // Shortest path (for the score and the dev bot).
  const bfs = (from) => {
    const prev = new Map([[from.join(), null]]);
    const q = [from];
    while (q.length) {
      const [r, c] = q.shift();
      if (r === exit[0] && c === exit[1]) break;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [r + dr, c + dc];
        if (open(...n) && !prev.has(n.join())) {
          prev.set(n.join(), [r, c]);
          q.push(n);
        }
      }
    }
    const path = [];
    for (let k = exit; k; k = prev.get(k.join())) path.unshift(k);
    return path;
  };
  const bestLen = bfs(start).length - 1;
  return ui.panel('fact yh-maze', (panel, close, cleanup) => {
    let path = [start];
    let moves = 0;
    let finished = false;
    const startedAt = performance.now();
    panel.append(el('p', 'eyebrow', 'מבוך בעט ונייר'), el('h2', '', 'מהעיגול אל הדגל'), el('p', 'yh-help', 'לוחצים על משבצת שכנה כדי להמשיך את הקו, או חצים. לחיצה על המשבצת הקודמת מוחקת.'));
    const grid = el('div', 'yh-maze-grid');
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    const nodes = [];
    const time = el('p', 'note');
    const draw = () => {
      const on = new Set(path.map((p) => p.join()));
      const [hr, hc] = path[path.length - 1];
      nodes.forEach((n, k) => {
        const r = Math.floor(k / cols);
        const c = k % cols;
        n.classList.toggle('path', on.has(`${r},${c}`));
        n.classList.toggle('head', r === hr && c === hc);
      });
      const rest = bfs(path[path.length - 1]);
      dev({ kind: 'maze', next: rest[1] ? rest[1][0] * cols + rest[1][1] : null, back: path.length > 1 && rest.length > 1 && path.some((p, i) => i > 0 && !rest.some((q) => q.join() === p.join())) });
    };
    const finish = (done) => {
      if (finished) return;
      finished = true;
      stop();
      setTimeout(() => close({ done, moves, best: bestLen, seconds: (performance.now() - startedAt) / 1000 }), 500);
    };
    const go = (r, c) => {
      if (finished || !open(r, c)) return;
      const [hr, hc] = path[path.length - 1];
      if (Math.abs(hr - r) + Math.abs(hc - c) !== 1) return;
      const prev = path[path.length - 2];
      if (prev && prev[0] === r && prev[1] === c) path.pop();
      else if (path.some((p) => p[0] === r && p[1] === c)) return;
      else path.push([r, c]);
      moves++;
      click();
      draw();
      if (r === exit[0] && c === exit[1]) finish(true);
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = MAZE[r][c];
        const n = ch === '#' ? el('div', 'yh-wall') : button(ch === 'S' ? '◯' : ch === 'E' ? '🏁' : '', 'yh-cell');
        if (ch !== '#') {
          n.setAttribute('aria-label', `שורה ${r + 1}, עמודה ${c + 1}`);
          n.addEventListener('click', () => go(r, c));
        }
        devMark(n, 'idx', r * cols + c);
        nodes.push(n);
        grid.append(n);
      }
    }
    panel.append(grid, time);
    const stop = timerLine(time, seconds, () => finish(false));
    const openedAt = performance.now();
    cleanup(stop);
    cleanup(
      ui.onKey((event) => {
        if (performance.now() - openedAt < 250) return;
        const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
        if (!d) return;
        event.preventDefault();
        const [hr, hc] = path[path.length - 1];
        go(hr + d[0], hc + d[1]);
      }),
    );
    draw();
  });
}

// ---------- The women's tzukon: uphill, "not running" ----------

/**
 * One press per step. Too fast is running ("לא בריצה" in the 03.2023 account): a warning. Each lap ends with
 * "מספר והקפה" called out loud. Resolves to { laps, right, runs, stops, score }.
 */
export function tzukonWalk(ui, { laps = 3, steps = 10, bib, fem = true } = {}) {
  return ui.panel('fact yh-tzukon', (panel, close, cleanup) => {
    let step = 0;
    let lap = 0;
    let right = 0;
    let runs = 0;
    let stops = 0;
    let last = 0;
    let asking = false;
    let finished = false;
    panel.append(el('p', 'eyebrow', 'צוקון · שק על הכתפיים · במעלה הגבעה'), el('h2', '', '"לא בריצה"'));
    panel.append(el('p', 'yh-help', `לחיצה (או רווח) על כל צעד. קצב של הליכה: מהר מדי זו ריצה. בסוף כל הקפה קוראים בקול מספר והקפה. ${laps} הקפות (של המשחק).`));
    const hill = el('div', 'yh-hill');
    const walker = el('span', 'yh-walker', '🎒');
    hill.append(walker);
    const status = el('p', 'yh-status', 'הקפה 1');
    const stepB = button('צעד ▲', 'button yh-step');
    const qbox = el('div', 'yh-qrow');
    panel.append(hill, status, actions(stepB), qbox);

    const place = () => {
      const half = steps / 2;
      const up = step <= half ? step / half : (steps - step) / half;
      walker.style.insetInlineStart = `${(step / steps) * 88}%`;
      walker.style.bottom = `${8 + up * 60}%`;
    };
    const doStep = () => {
      if (asking || finished) return;
      const now = performance.now();
      if (last && now - last < 320) {
        runs++;
        status.textContent = `המגבשת: "${bib}, לא בריצה!"`;
        panel.classList.remove('warn');
        void panel.offsetWidth;
        panel.classList.add('warn');
      }
      last = now;
      click();
      step++;
      place();
      if (step >= steps) askLap();
    };
    const askLap = () => {
      lap++;
      asking = true;
      step = 0;
      const options = shuffle([lap, lap + 1, Math.max(1, lap - 1) === lap ? lap + 2 : lap - 1]);
      qbox.innerHTML = '';
      qbox.append(el('p', '', `המגבשת: "מספר והקפה?"`));
      options.forEach((n) => {
        const b = button(`${bib}, הקפה ${n}`, 'button secondary');
        devMark(b, 'right', n === lap);
        b.addEventListener('click', () => {
          if (n === lap) right++;
          qbox.innerHTML = '';
          asking = false;
          last = 0;
          place();
          if (lap >= laps) {
            finished = true;
            const score = Math.max(0, 0.55 * (right / laps) + 0.45 * Math.max(0, 1 - runs * 0.2) - stops * 0.05);
            setTimeout(() => close({ laps, right, runs, stops, score }), 300);
          } else status.textContent = `הקפה ${lap + 1}`;
        });
        qbox.append(b);
      });
      dev({ kind: 'tzukon-ask', lap });
    };
    stepB.addEventListener('click', doStep);
    const openedAt = performance.now();
    cleanup(
      ui.onKey((event) => {
        if (event.repeat || performance.now() - openedAt < 300) return;
        if (event.code === 'Space') {
          event.preventDefault();
          doStep();
        }
      }),
    );
    // Standing still too long gets a shout (like the 3D drills).
    const idle = setInterval(() => {
      if (asking || finished || !last) return;
      if (performance.now() - last > 4000) {
        stops++;
        last = performance.now();
        status.textContent = `המגבשת: "${bib}, ממשיכים ${fem ? 'ללכת' : 'ללכת'}!"`;
      }
    }, 500);
    cleanup(() => clearInterval(idle));
    place();
    dev({ kind: 'tzukon' });
  });
}

// ---------- Endurance with no clock ----------

/** Hold (pointer or Space) while the weight grows; the time is hidden. Resolves to { held, total, score }. */
export function enduranceHold(ui, { min = 12, max = 18, fem = true } = {}) {
  return ui.panel('fact yh-hold', (panel, close, cleanup) => {
    const total = min + Math.random() * (max - min);
    let holding = false;
    let held = 0;
    let elapsed = 0;
    let started = false;
    let finished = false;
    let last = performance.now();
    panel.append(el('p', 'eyebrow', 'משימת סיבולת · בחום · בלי שעון'), el('h2', '', 'להחזיק עד שאומרים די'));
    panel.append(el('p', 'yh-help', 'לוחצים ומחזיקים את הכפתור (או את מקש הרווח). המשקל עולה, ואין שעון. מי שעוזבת לפני הסוף מאבדת ניקוד.'));
    const bar = el('div', 'yh-weight');
    const fill = el('div', 'yh-weight-fill');
    bar.append(fill);
    const status = el('p', 'yh-status', 'עוד לא התחלת.');
    const hold = button('✊ להחזיק', 'button yh-holdbtn');
    panel.append(bar, status, actions(hold));
    const set = (on) => {
      if (finished) return;
      if (on && !started) started = true;
      holding = on;
      hold.classList.toggle('on', on);
      status.textContent = on ? 'מחזיקה. הידיים שורפות.' : started ? `המגבשת: "${fem ? 'את עוזבת?' : 'אתה עוזב?'} לא להפסיק עד השנייה האחרונה!"` : 'עוד לא התחלת.';
    };
    hold.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      set(true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) hold.addEventListener(ev, () => set(false));
    hold.addEventListener('contextmenu', (e) => e.preventDefault());
    cleanup(
      ui.onKey((event) => {
        if (event.code !== 'Space') return;
        event.preventDefault();
        if (!event.repeat) set(true);
      }),
    );
    const up = (event) => {
      if (event.code === 'Space') set(false);
    };
    document.addEventListener('keyup', up);
    cleanup(() => document.removeEventListener('keyup', up));
    const tick = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (!started || finished) return;
      elapsed += dt;
      if (holding) held += dt;
      fill.style.transform = `scaleY(${Math.min(1, 0.25 + elapsed / total)})`;
      if (elapsed >= total) {
        finished = true;
        hold.classList.remove('on');
        status.textContent = 'המגבשת: "די! להוריד."';
        setTimeout(() => close({ held, total, score: Math.min(1, held / total) }), 700);
      }
    }, 100);
    cleanup(() => clearInterval(tick));
    dev({ kind: 'hold' });
  });
}

/** "מדדי כושר" on the prep day: presses in a few seconds. Resolves to 0..1. The target is the game's own. */
export function fitnessTap(ui, { seconds = 8, target = 36 } = {}) {
  return ui.panel('fact yh-tap', (panel, close, cleanup) => {
    let taps = 0;
    let started = false;
    let finished = false;
    panel.append(el('p', 'eyebrow', 'יום הכנה · מדדי כושר'), el('h2', '', 'כפיפות בטן על זמן'), el('p', 'yh-help', `לחיצה על כל כפיפה. ${seconds} שניות. היעד של המשחק: ${target}.`));
    const count = el('p', 'yh-big', '0');
    const time = el('p', 'note', 'הזמן מתחיל בלחיצה הראשונה');
    const b = button('כפיפה', 'button yh-step');
    let stop = () => {};
    const press = () => {
      if (finished) return;
      if (!started) {
        started = true;
        stop = timerLine(time, seconds, () => {
          finished = true;
          setTimeout(() => close(Math.min(1, taps / target)), 500);
        });
      }
      taps++;
      count.textContent = String(taps);
    };
    b.addEventListener('click', press);
    panel.append(count, time, actions(b));
    cleanup(() => stop());
    dev({ kind: 'tap' });
  });
}

// ---------- D. Plane, map, cube (Moran) ----------

const DIRS = ['צפון', 'צפון־מזרח', 'מזרח', 'דרום־מזרח', 'דרום', 'דרום־מערב', 'מערב', 'צפון־מערב'];
// Rose layout (north up), left to right, top to bottom; null = the centre.
const ROSE = [7, 0, 1, 6, null, 2, 5, 4, 3];
const PLANE = 'M0 -34 L5 -22 L5 -6 L30 6 L30 12 L5 6 L4 22 L12 28 L12 32 L0 29 L-12 32 L-12 28 L-4 22 L-5 6 L-30 12 L-30 6 L-5 -6 L-5 -22 Z';
const COLS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח'];

// Polycubes, drawn in isometric view. The base shape is chiral, so its mirror image is a different shape.
const BASE = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 0, 0],
  [0, 0, 1],
  [2, 1, 0],
];
const OTHER = [
  [0, 0, 0],
  [1, 0, 0],
  [2, 0, 0],
  [0, 0, 1],
  [1, 1, 0],
];
const turn = (shape, k) => shape.map(([x, y, z]) => {
  let p = [x, y, z];
  for (let i = 0; i < k; i++) p = [p[2], p[1], -p[0]];
  return p;
});
const mirror = (shape) => shape.map(([x, y, z]) => [-x, y, z]);
function cubeSvg(shape) {
  const s = 16;
  const cx = Math.cos(Math.PI / 6) * s;
  const sy = Math.sin(Math.PI / 6) * s;
  const proj = ([x, y, z]) => [(x - z) * cx, (x + z) * sy - y * s];
  const minX = Math.min(...shape.map((v) => v[0]));
  const minZ = Math.min(...shape.map((v) => v[2]));
  const vox = shape.map(([x, y, z]) => [x - minX, y, z - minZ]).sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  const polys = [];
  const pts = [];
  for (const [x, y, z] of vox) {
    const P = (dx, dy, dz) => proj([x + dx, y + dy, z + dz]);
    const top = [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)];
    const right = [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)];
    const left = [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)];
    polys.push([top, '#e7dcc0'], [right, '#a8955f'], [left, '#7d6c3f']);
    pts.push(...top, ...right, ...left);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const pad = 4;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];
  const body = polys.map(([poly, fill]) => `<polygon points="${poly.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#2c2a22" stroke-width="1"/>`).join('');
  return `<svg viewBox="${vb.map((n) => n.toFixed(1)).join(' ')}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/** Three rounds: flight direction, map coordinates, the same shape after a turn. Resolves to { plane, map, cube }. */
export function orientation(ui, { seconds = 25 } = {}) {
  return ui.panel('fact yh-orient', (panel, close, cleanup) => {
    const result = { plane: 0, map: 0, cube: 0 };
    let stop = () => {};
    let cubeRow = null;
    cleanup(() => stop());
    cleanup(numberKeys(ui, () => (cubeRow?.isConnected ? [...cubeRow.children] : [])));
    const header = (round, title, help) => {
      panel.innerHTML = '';
      panel.append(el('p', 'eyebrow', `יום 2 · התמצאות · סבב ${round} מתוך 3`), el('h2', '', title), el('p', 'yh-help', help));
    };
    const time = el('p', 'note');
    const runRound = (items, render) =>
      new Promise((resolve) => {
        let i = 0;
        let right = 0;
        let ended = false;
        const end = () => {
          if (ended) return;
          ended = true;
          stop();
          resolve(right / items.length);
        };
        const show = () => {
          if (i >= items.length) return end();
          render(items[i], i, (ok) => {
            if (ended) return;
            click();
            if (ok) right++;
            i++;
            show();
          });
        };
        show();
        stop = timerLine(time, seconds, end);
      });

    // Round 1: the plane. The north arrow is turned too.
    const planes = [0, 1, 2].map(() => {
      const north = [0, 90, 180, 270, 45][Math.floor(Math.random() * 5)];
      const answer = Math.floor(Math.random() * 8);
      return { north, heading: north + answer * 45, answer };
    });
    const planeRound = () =>
      runRound(planes, (item, i, done) => {
        header(1, 'לאן המטוס טס?', `לפי חץ הצפון שבתמונה, לא לפי המסך. ${i + 1}/3`);
        const pic = el('div', 'yh-sky');
        pic.innerHTML = `<svg viewBox="-60 -60 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="-60" y="-60" width="120" height="120" fill="#cfe0ea"/><g transform="translate(38 -38) rotate(${item.north})"><path d="M0 -14 L6 4 L0 0 L-6 4 Z" fill="#a3271f"/><text x="0" y="14" font-size="9" text-anchor="middle" fill="#a3271f" transform="rotate(${-item.north} 0 11)">צ</text></g><g transform="rotate(${item.heading})"><path d="${PLANE}" fill="#3b4250"/></g></svg>`;
        const rose = el('div', 'yh-rose');
        ROSE.forEach((d) => {
          if (d === null) {
            rose.append(el('span', 'yh-rose-mid', '✈'));
            return;
          }
          const b = button(DIRS[d], 'bag-item');
          devMark(b, 'right', d === item.answer);
          b.addEventListener('click', () => done(d === item.answer));
          rose.append(b);
        });
        panel.append(pic, rose, time);
        dev({ kind: 'plane', answer: item.answer });
      });

    // Round 2: grid references on a map.
    const refs = shuffle([...Array(64).keys()]).slice(0, 3);
    const mapRound = () =>
      runRound(refs, (cell, i, done) => {
        const col = cell % 8;
        const row = Math.floor(cell / 8);
        header(2, `סמנו את נ״צ ${COLS[col]}־${row + 1}`, `עמודות א–ח מימין לשמאל, שורות 1–8 מלמעלה למטה. ${i + 1}/3`);
        const map = el('div', 'yh-map');
        const head = el('div', 'yh-map-cols');
        head.append(el('span', '', ''));
        for (let c = 0; c < 8; c++) head.append(el('span', '', COLS[c]));
        const grid = el('div', 'yh-map-grid');
        for (let r = 0; r < 8; r++) {
          grid.append(el('span', 'yh-map-row', String(r + 1)));
          for (let c = 0; c < 8; c++) {
            const b = button('', 'yh-map-cell');
            b.setAttribute('aria-label', `${COLS[c]}־${r + 1}`);
            devMark(b, 'right', r === row && c === col);
            b.addEventListener('click', () => done(r === row && c === col));
            grid.append(b);
          }
        }
        map.append(head, grid);
        gridKeys(grid, 8);
        panel.append(map, time);
        if (!window.matchMedia('(pointer: coarse)').matches) grid.querySelector('button')?.focus({ preventScroll: true });
        dev({ kind: 'map', row, col });
      });

    // Round 3: which one is the same shape after a turn?
    const cubes = [0, 1, 2].map((n) => {
      const target = turn(BASE, n % 4);
      const options = shuffle([
        { shape: turn(BASE, (n + 1 + Math.floor(Math.random() * 3)) % 4), ok: true },
        { shape: turn(mirror(BASE), Math.floor(Math.random() * 4)), ok: false },
        { shape: turn(mirror(BASE), Math.floor(Math.random() * 4)), ok: false },
        { shape: turn(OTHER, Math.floor(Math.random() * 4)), ok: false },
      ]);
      return { target, options };
    });
    const cubeRound = () =>
      runRound(cubes, (item, i, done) => {
        header(3, 'איזו צורה היא אותה צורה, אחרי סיבוב?', `מסובבים רק סביב הציר האנכי. צורה הפוכה במראה היא צורה אחרת. ${i + 1}/3`);
        const target = el('div', 'yh-cube target');
        target.innerHTML = cubeSvg(item.target);
        const row = el('div', 'yh-cubes');
        item.options.forEach((o, k) => {
          const b = button('', 'yh-cube');
          b.innerHTML = cubeSvg(o.shape);
          b.prepend(el('span', 'choice-key', String(k + 1)));
          b.setAttribute('aria-label', `צורה ${k + 1}`);
          devMark(b, 'right', o.ok);
          b.addEventListener('click', () => done(o.ok));
          row.append(b);
        });
        panel.append(target, row, time);
        cubeRow = row;
        dev({ kind: 'cube', answer: item.options.findIndex((o) => o.ok) });
      });

    (async () => {
      result.plane = await planeRound();
      result.map = await mapRound();
      result.cube = await cubeRound();
      close(result);
    })();
  });
}

// ---------- Sociometric: rank three ----------

/** Pick three teammates in order ("who fits the unit best"). Resolves to 0..1: how fair the ranking was. */
export function socioRank(ui, teammates, { fem = false } = {}) {
  const list = teammates.filter((t) => !t.info.out).map((t) => t.info);
  return ui.panel('socio yh-socio', (panel, close, cleanup) => {
    const picked = [];
    panel.append(el('p', 'eyebrow', 'שאלון סוציומטרי'), el('h2', '', fem ? 'מי הכי מתאימה ליחידה? בחרי שלוש, לפי הסדר' : 'מי הכי מתאים ליחידה? בחר שלושה, לפי הסדר'));
    panel.append(el('p', '', 'לפי מה שראית בגיבוש. כמה שמות כותבים במציאות ומה בדיוק שואלים, לא ידוע.'));
    const grid = el('div', 'bag-grid');
    for (const info of list) {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, `${grid.children.length + 1}. ${info.note ? `${info.name} · ${info.note}` : info.name}`);
      devMark(b, 'fit', SOCIO_FIT[info.trait] ?? 0.5);
      b.addEventListener('click', () => {
        if (picked.includes(info)) return;
        click();
        picked.push(info);
        b.classList.add('packed');
        check.textContent = String(picked.length);
        if (picked.length === 3) {
          const w = [0.5, 0.3, 0.2];
          setTimeout(() => close(picked.reduce((a, p, k) => a + w[k] * (SOCIO_FIT[p.trait] ?? 0.5), 0)), 400);
        }
      });
      grid.append(b);
    }
    panel.append(grid, el('p', 'note', 'מקשים 1–9, או לחיצה.'));
    cleanup(numberKeys(ui, () => [...grid.children]));
    dev({ kind: 'socio' });
  });
}

// ---------- The results ----------

/** Numbers read out, your outcome, why, and the way on. Resolves to 'again' | 'menu' | 'iw'. */
export function resultParade(ui, { bib, outcome, lines, time, readOut, note, iw, passed = false }) {
  return ui.panel('fact yh-results', (panel, close) => {
    panel.append(el('p', 'eyebrow', time), el('h2', '', readOut.length ? 'מקריאים מספרים, ולכל אחד לאן הוא הולך' : 'התוצאה'));
    if (readOut.length) {
      const grid = el('div', 'result-grid');
      for (const [n, where] of readOut) {
        const tile = el('div', `result-tile${n === bib ? '' : ' dim'}`);
        tile.append(el('strong', '', n), el('span', '', where));
        grid.append(tile);
      }
      panel.append(grid);
    }
    const head = el('div', `yh-outcome${passed ? ' pass' : ''}`);
    head.append(el('span', 'yh-outcome-bib', `מספר ${bib}`), el('strong', '', outcome.title), el('p', 'sms-detail', outcome.detail));
    panel.append(head);
    if (lines.length) {
      const list = el('ul', 'summary-list');
      for (const [label, value] of lines) {
        const li = el('li');
        li.append(el('span', '', label), el('strong', '', value));
        list.append(li);
      }
      panel.append(el('p', 'eyebrow', 'למה? מה המגבשים ראו (רק במשחק)'), list);
    }
    if (note) panel.append(el('p', 'note', note));
    if (iw) {
      const box = el('div', 'yh-iw');
      box.append(el('p', '', 'יש עוד דרך ליחידות האלה: שבוע ראיונות. רק למי שסיים גיבוש טיס, מטכ״ל, שייטת, חובלים או צוללות ולא עבר (רשמי, מתגייסים, נקרא 12.12.2026).'));
      const link = button('לשלב שבוע ראיונות', 'button secondary');
      link.addEventListener('click', () => close('iw'));
      box.append(link);
      panel.append(box);
    }
    const again = button('לנסות שוב');
    const menu = button('לתפריט הראשי', 'button secondary');
    again.addEventListener('click', () => close('again'));
    menu.addEventListener('click', () => close('menu'));
    panel.append(actions(again, menu));
    dev({ kind: 'results' });
  });
}
