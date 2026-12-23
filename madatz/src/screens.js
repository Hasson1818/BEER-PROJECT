import { showScreen, el, button, introCard, browserWindow } from '../../pilot-path/shared/screens.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { schedule, createRunner, GAME_DISTANCE, TIME_SCALE, fmt } from '../../tzanhanim/src/beep-model.js';
import {
  SHEET,
  ERRANDS,
  AFTERNOONS,
  BAG,
  FREE_TOPICS,
  LIST_TOPICS,
  LIST_NOTE,
  PREP_EVENINGS,
  SKELETON_SLOTS,
  SKELETON_CARDS,
} from './content.js';

export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

function setMood(mood) {
  if (mood) document.body.dataset.mzMood = mood;
  else delete document.body.dataset.mzMood;
}

/**
 * roomScene with a "mood": scenes without an illustration (the junction at dusk, the hall at night, the field, the
 * tower, ירפ״א) get a painted CSS backdrop chosen by a data attribute on <body>. api.setScene(place, who, bg, mood).
 */
export function scene(game, { place, who, bg, mood }, script) {
  setMood(mood);
  return roomScene(game, { place, who, bg }, (api) => {
    const wrapped = Object.create(api);
    wrapped.setScene = (nextPlace, nextWho, nextBg, nextMood) => {
      if (nextMood !== undefined) setMood(nextMood);
      api.setScene(nextPlace, nextWho, nextBg);
    };
    return script(wrapped);
  }).finally(() => setMood(null));
}

/** A question whose choices carry scores: shuffled; resolves to the chosen choice. DEV: window.__mzAsk for the bot. */
export async function askScored(api, q, choices, from) {
  const order = shuffle(choices);
  if (import.meta.env.DEV) {
    const sorted = [...choices].sort((a, b) => b.score - a.score);
    window.__mzAsk = { q, best: sorted[0].text, worst: sorted[sorted.length - 1].text };
  }
  const k = await api.ask(q, order.map((c) => c.text), from);
  if (import.meta.env.DEV) window.__mzAsk = null;
  return order[k];
}

/** The info sheet on the laptop (the 2023 PDF, summarised). Resolves when the player has read it. */
export function infoSheet(game) {
  return showScreen(game, 'mz-screen mz-doc-screen', (root, close) => {
    const { body } = browserWindow(root, 'mail / attachments / info-madatz.pdf');
    const doc = el('article', 'mz-doc');
    doc.append(el('p', 'mz-doc-label', SHEET.label), el('h2', 'mz-doc-title', SHEET.title));
    for (const s of SHEET.sections) {
      const sec = el('section', 'mz-doc-sec');
      sec.append(el('h3', '', s.head));
      const ul = el('ul');
      for (const line of s.lines) ul.append(el('li', '', line));
      sec.append(ul);
      doc.append(sec);
    }
    doc.append(el('p', 'mz-doc-foot', SHEET.footer));
    const ok = button('קראתי. מה צריך לסדר?');
    ok.addEventListener('click', () => {
      fx.click();
      close();
    });
    const actions = el('div', 'pp-actions');
    actions.append(ok);
    doc.append(actions);
    body.append(doc);
    ok.focus({ preventScroll: true });
  });
}

/** The week before: pick errands for the free afternoons. Resolves to a Set of errand ids. */
export function errandsScreen(game) {
  return showScreen(game, 'mz-screen', (root, close) => {
    const card = el('div', 'mz-card');
    card.append(
      el('p', 'pp-eyebrow', 'השבוע שלפני המיון'),
      el('h2', 'pp-title', 'מה מספיקים לסדר?'),
      el('p', 'pp-sub', `יש לך ${AFTERNOONS} אחר צהריים פנויים (מספר של המשחק). כל סידור לוקח אחד. לחיצה נוספת מבטלת.`),
    );
    const grid = el('div', 'bag-grid mz-errands');
    const picked = new Set();
    const counter = el('p', 'mz-counter', '');
    const go = button('יוצאים לסידורים');
    const refresh = () => {
      counter.textContent = `${picked.size} / ${AFTERNOONS} אחר צהריים`;
      go.disabled = picked.size === 0;
    };
    for (const item of ERRANDS) {
      const b = button('', 'bag-item mz-item');
      const check = el('span', 'check', '');
      const text = el('span', 'mz-item-text');
      text.append(el('b', '', item.label), el('small', '', item.sub));
      b.append(check, el('span', 'mz-icon', item.icon), text);
      b.dataset.id = item.id;
      b.addEventListener('click', () => {
        if (!picked.has(item.id) && picked.size >= AFTERNOONS) {
          fx.bad();
          game.ui.toast('אין עוד אחר צהריים פנוי. בטל/י משהו אחר קודם.', 2200);
          return;
        }
        fx.click();
        if (picked.has(item.id)) picked.delete(item.id);
        else picked.add(item.id);
        b.classList.toggle('packed', picked.has(item.id));
        check.textContent = picked.has(item.id) ? '✓' : '';
        refresh();
      });
      grid.append(b);
    }
    go.addEventListener('click', () => {
      fx.click();
      close(picked);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, counter, actions);
    root.append(card);
    refresh();
  });
}

/**
 * Preparing the talk (task B, part 1): a free topic, a topic from the list, how many evenings go to each, and the
 * skeleton of the talk. Resolves to { free, list, evenings: { free, list }, skeleton (0..1) }.
 */
export function prepLecture(game) {
  return showScreen(game, 'mz-screen', (root, close) => {
    const card = el('div', 'mz-card');
    root.append(card);
    const result = { free: null, list: null, evenings: { free: 0, list: 0 }, skeleton: 0, parts: [] };

    function header(step, title, sub) {
      card.innerHTML = '';
      card.append(el('p', 'pp-eyebrow', `הכנת ההרצאה · ${step}/3`), el('h2', 'pp-title', title), el('p', 'pp-sub', sub));
    }

    function pickTopics() {
      header(1, 'שני נושאים', 'דף המידע: נושא אחד חופשי, ונושא שני מתוך הרשימה. הבוחן יבחר על איזה מהם תרצה/י.');
      const next = button('הבא');
      next.disabled = true;
      const group = (label, list, key) => {
        const box = el('div', 'mz-topic-group');
        box.append(el('h3', 'mz-h3', label));
        const row = el('div', 'mz-chips');
        for (const topic of list) {
          const b = button(topic, 'mz-chip');
          b.dataset.topic = key;
          b.addEventListener('click', () => {
            fx.click();
            result[key] = topic;
            row.querySelectorAll('.mz-chip').forEach((c) => c.classList.toggle('on', c === b));
            next.disabled = !(result.free && result.list);
          });
          row.append(b);
        }
        box.append(row);
        return box;
      };
      card.append(group('נושא חופשי', FREE_TOPICS, 'free'), group('נושא מהרשימה', LIST_TOPICS, 'list'), el('p', 'mz-muted', LIST_NOTE));
      next.addEventListener('click', () => {
        fx.click();
        splitEvenings();
      });
      const actions = el('div', 'pp-actions');
      actions.append(next);
      card.append(actions);
    }

    function splitEvenings() {
      header(2, 'כמה ערבים לכל נושא?', `יש לך ${PREP_EVENINGS} ערבים להכנה (מספר של המשחק). נושא שלא הכנת יגרום לגמגומים אם הבוחן יבחר בו.`);
      const left = el('p', 'mz-counter', '');
      const next = button('הבא');
      const rows = el('div', 'mz-split');
      const refresh = () => {
        const used = result.evenings.free + result.evenings.list;
        left.textContent = `נשארו ${PREP_EVENINGS - used} ערבים`;
        next.disabled = used !== PREP_EVENINGS;
        rows.querySelectorAll('[data-key]').forEach((v) => {
          v.textContent = String(result.evenings[v.dataset.key]);
        });
      };
      for (const key of ['free', 'list']) {
        const row = el('div', 'mz-split-row');
        const minus = button('−', 'pp-btn secondary mz-round');
        const plus = button('+', 'pp-btn mz-round');
        minus.dataset.split = `${key}-`;
        plus.dataset.split = `${key}+`;
        const value = el('b', 'mz-split-value', '0');
        value.dataset.key = key;
        minus.addEventListener('click', () => {
          if (result.evenings[key] > 0) result.evenings[key]--;
          fx.click();
          refresh();
        });
        plus.addEventListener('click', () => {
          if (result.evenings.free + result.evenings.list < PREP_EVENINGS) result.evenings[key]++;
          fx.click();
          refresh();
        });
        const name = el('span', 'mz-split-name', result[key]);
        row.append(name, minus, value, plus);
        rows.append(row);
      }
      next.addEventListener('click', () => {
        fx.click();
        skeleton();
      });
      const actions = el('div', 'pp-actions');
      actions.append(next);
      card.append(rows, left, actions);
      refresh();
    }

    function skeleton() {
      header(3, 'השלד של ההרצאה', 'אותו שלד עובד לשני הנושאים. לחצו על כרטיס כדי לשים אותו במקום הפנוי הבא. לחיצה על משבצת מרוקנת אותה.');
      const slots = el('ol', 'mz-slots');
      const cards = el('div', 'mz-chips mz-cards');
      const placed = Array(SKELETON_SLOTS.length).fill(null);
      const done = button('סיום ההכנה');
      const draw = () => {
        slots.innerHTML = '';
        SKELETON_SLOTS.forEach((name, k) => {
          const li = el('li', `mz-slot${placed[k] ? ' full' : ''}`);
          li.append(el('small', '', name), el('span', '', placed[k]?.text ?? '…'));
          li.tabIndex = 0;
          li.addEventListener('click', () => {
            placed[k] = null;
            draw();
          });
          slots.append(li);
        });
        cards.querySelectorAll('.mz-chip').forEach((b) => {
          b.disabled = placed.some((p) => p?.id === b.dataset.card);
        });
        done.disabled = placed.some((p) => !p);
      };
      for (const c of shuffle(SKELETON_CARDS)) {
        const b = button(c.text, 'mz-chip');
        b.dataset.card = c.id;
        b.addEventListener('click', () => {
          const k = placed.indexOf(null);
          if (k < 0) return;
          fx.click();
          placed[k] = c;
          draw();
        });
        cards.append(b);
      }
      done.addEventListener('click', () => {
        fx.done();
        const want = ['open', 'mid', 'mid', 'mid', 'close'];
        result.skeleton = placed.reduce((s, p, k) => s + (p?.slot === want[k] ? 1 : 0), 0) / want.length;
        result.parts = placed.map((p) => p.text);
        close(result);
      });
      const actions = el('div', 'pp-actions');
      actions.append(done);
      card.append(slots, cards, actions);
      draw();
    }

    if (import.meta.env.DEV) window.__mzPrep = result;
    pickTopics();
  });
}

/** Packing the bag (task A). `errands`: what was done in the week before. Resolves to the Set of packed ids. */
export function packBag(game, errands) {
  return showScreen(game, 'mz-screen', (root, close) => {
    const card = el('div', 'mz-card');
    card.append(
      el('p', 'pp-eyebrow', 'יום המיון · 14:30 · עוד מעט יוצאים'),
      el('h2', 'pp-title', 'מה נכנס לתיק?'),
      el('p', 'pp-sub', 'לפי דף המידע. לחצו על מה שלוקחים, ולחיצה נוספת מוציאה. פריט אפור הוא משהו שלא הספקת לסדר השבוע.'),
    );
    const grid = el('div', 'bag-grid');
    const note = el('p', 'bag-note mz-note', '');
    const packed = new Set();
    for (const item of BAG) {
      const missing = item.from && !errands.has(item.from);
      const b = button('', 'bag-item mz-item');
      const check = el('span', 'check', '');
      const text = el('span', 'mz-item-text');
      text.append(el('b', '', item.label));
      if (missing) text.append(el('small', '', item.missing));
      b.append(check, el('span', 'mz-icon', item.icon), text);
      b.dataset.id = item.id;
      if (missing) {
        b.disabled = true;
        b.classList.add('missing');
      }
      b.addEventListener('click', () => {
        fx.click();
        if (packed.has(item.id)) packed.delete(item.id);
        else {
          packed.add(item.id);
          if (item.note) note.textContent = `${item.label}: ${item.note}`;
        }
        b.classList.toggle('packed', packed.has(item.id));
        check.textContent = packed.has(item.id) ? '✓' : '';
      });
      grid.append(b);
    }
    const go = button('סוגרים את התיק');
    go.addEventListener('click', () => {
      fx.click();
      close(packed);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, note, actions);
    root.append(card);
  });
}

/**
 * The beep test in 2D (copied from madag and changed to a time target): a runner between two lines, Space / the big
 * button is a stride, two missed lines in a row and you are out. `targetReal`: the bar in real seconds; `cutoff`:
 * whether it is a bar (Wingate) or only a reference for the score (Marom). Resolves to { shuttles, level, real, passed }.
 */
export function beepTest(game, { targetReal, cutoff = true, energy = 1, eyebrow, meters = '', barText }) {
  return showScreen(game, 'mz-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-beep');
    root.append(card);
    await introCard(card, {
      eyebrow,
      title: 'מבחן הביפים',
      lines: [
        'רצים בין שני קווים. צפצוף מזניק כל מקצה, ועם כל שלב המקצים מתקצרים.',
        'כל לחיצה היא צעד. ריצה מהירה מדי שורפת כוח, והמתנה על הקו מחזירה מעט.',
        'פעמיים ברצף לא הגעת לקו לפני הצפצוף: יוצאים.',
        barText,
      ],
      keys: [{ keys: ['רווח'], text: 'צעד (או הכפתור הגדול)' }],
      practice: false,
      startLabel: 'מוכנים',
    });
    card.innerHTML = '';

    const sched = schedule(12 * 60);
    const runner = createRunner();
    runner.stamina = Math.max(0.4, Math.min(1, energy));
    const hud = el('div', 'md-hud');
    const stage = el('b', '', '');
    const clock = el('span', '', '');
    const count = el('span', '', '');
    hud.append(stage, clock, count);
    const track = el('div', 'md-track');
    const dot = el('div', 'md-runner', '🏃');
    track.append(el('div', 'md-line a'), el('div', 'md-line b'), dot);
    if (meters) track.append(el('span', 'md-meters', meters));
    const bars = el('div', 'md-bars');
    const bar = (label) => {
      const row = el('div', 'md-bar');
      const fill = el('i');
      const box = el('span');
      box.append(fill);
      row.append(el('small', '', label), box);
      bars.append(row);
      return fill;
    };
    const speedFill = bar('מהירות');
    const staminaFill = bar('כוח');
    const warn = el('p', 'md-warn', '');
    const step = button('צעד', 'pp-btn md-step');
    const stop = button('לעצור', 'pp-btn secondary');
    const actions = el('div', 'pp-actions');
    actions.append(stop);
    card.append(hud, track, bars, warn, step, actions);

    let gameT = 0;
    let i = 0;
    let dir = 1;
    let misses = 0;
    let shuttles = 0;
    let lastReal = 0;
    let level = 1;
    let done = false;
    let told = false;
    const sim = { auto: 0, speed: 1, tapClock: 0, stopAt: 0 }; // DEV: strides per second, steps per frame, stop at real s
    const tap = () => !done && runner.tap();

    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      const passed = lastReal >= targetReal;
      warn.textContent = cutoff ? (passed ? `${fmt(lastReal)}. עברת את הרף.` : `${fmt(lastReal)}. הרף היה ${fmt(targetReal)}.`) : `${fmt(lastReal)} ריצה רצופה.`;
      fx[passed || !cutoff ? 'done' : 'bad']();
      step.disabled = true;
      stop.disabled = true;
      setTimeout(() => close({ shuttles, level, real: lastReal, passed }), 1600);
    };

    function tick(dt) {
      if (sim.auto) {
        sim.tapClock += dt;
        while (sim.tapClock >= 1 / sim.auto) {
          sim.tapClock -= 1 / sim.auto;
          runner.tap();
        }
      }
      gameT += dt;
      const beat = sched[i];
      runner.step(dt, runner.pos >= GAME_DISTANCE);
      if (gameT >= beat.end / TIME_SCALE) {
        if (runner.pos < GAME_DISTANCE) {
          misses++;
          warn.textContent = misses >= 2 ? 'שוב לא הגעת לקו. יוצא/ת מהמבחן.' : 'לא הגעת לקו בזמן. אזהרה!';
          if (misses >= 2) return true;
        } else {
          misses = 0;
          shuttles++;
          lastReal = beat.end;
          if (!told && lastReal >= targetReal) {
            told = true;
            warn.textContent = cutoff ? 'עברת את הרף! אפשר להמשיך או לעצור.' : 'ציון מלא בביפ (של המשחק). אפשר לעצור.';
          } else if (warn.textContent.startsWith('לא הגעת')) warn.textContent = '';
        }
        if (sim.stopAt && lastReal >= sim.stopAt) return true;
        i++;
        if (i >= sched.length) return true;
        const levelUp = sched[i].level !== beat.level;
        level = sched[i].level;
        tone(levelUp ? 1180 : 880, 0.18, { volume: 0.16 });
        if (levelUp) tone(1180, 0.18, { volume: 0.16, at: 0.22 });
        runner.pos = 0;
        dir = -dir;
      }
      return false;
    }

    function draw() {
      const beat = sched[i] ?? sched[sched.length - 1];
      const k = runner.pos / GAME_DISTANCE;
      dot.style.insetInlineStart = `calc(${(dir > 0 ? k : 1 - k) * 88 + 4}% - 14px)`;
      dot.classList.toggle('back', dir < 0);
      stage.textContent = `שלב ${beat.level} · מקצה ${beat.shuttle}`;
      clock.textContent = `${fmt(gameT * TIME_SCALE)}${cutoff ? ` · רף ${fmt(targetReal)}` : ''}`;
      count.textContent = `${shuttles} מקצים${misses ? ' · אזהרה' : ''}`;
      speedFill.style.width = `${Math.min(100, (runner.v / 7.3) * 100)}%`;
      staminaFill.style.width = `${runner.stamina * 100}%`;
      staminaFill.classList.toggle('low', runner.stamina < 0.3);
    }

    const onKey = (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        tap();
      }
    };
    document.addEventListener('keydown', onKey);
    step.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      tap();
    });
    step.addEventListener('click', (e) => e.detail === 0 && tap());
    stop.addEventListener('click', () => finish());

    tone(880, 0.25, { volume: 0.18 });
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let n = 0; n < sim.speed; n++) {
        if (tick(dt)) {
          draw();
          finish();
          return;
        }
      }
      draw();
    }, 40);
    onClose(() => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      if (import.meta.env.DEV) delete window.__beep;
    });
    if (import.meta.env.DEV) window.__beep = sim;
    step.focus();
  });
}
