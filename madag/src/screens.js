import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { schedule, createRunner, GAME_DISTANCE, TIME_SCALE, fmt } from '../../tzanhanim/src/beep-model.js';
import { BAG } from './content.js';

/** Packing the bag the night before. Anything can go in; resolves to the set of packed ids. */
export function packBag(game) {
  return showScreen(game, 'md-screen', (root, close) => {
    const card = el('div', 'md-card');
    card.append(
      el('p', 'pp-eyebrow', 'ערב לפני יום המיון · 21:40'),
      el('h2', 'pp-title', 'מה נכנס לתיק?'),
      el('p', 'pp-sub', 'לחצו על מה שלוקחים. אפשר להוציא שוב בלחיצה נוספת.'),
    );
    const grid = el('div', 'bag-grid');
    const packed = new Set();
    for (const item of BAG) {
      const b = button('', 'bag-item md-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'md-icon', item.icon), el('span', '', item.label));
      b.dataset.id = item.id;
      b.addEventListener('click', () => {
        fx.click();
        if (packed.has(item.id)) packed.delete(item.id);
        else packed.add(item.id);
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
    card.append(grid, actions);
    root.append(card);
  });
}

/**
 * The beep test in 2D: a runner between two lines. Space / the big button is a stride. Two missed lines in a row and
 * you are out (as in the 3D beep test in יום צנחנים). `target`: shuttles needed (the game's bar). `energy` 0..1 is
 * the stamina you start with (sleep, food). Resolves to { shuttles, level, real, passed }.
 */
export function beepTest(game, { target, energy = 1 }) {
  return showScreen(game, 'md-screen', async (root, close, { onClose }) => {
    const card = el('div', 'md-card md-beep');
    root.append(card);
    await introCard(card, {
      eyebrow: 'בה״ד 8 · מגרש',
      title: 'מבחן הביפים',
      lines: [
        'רצים בין שני קווים. צפצוף מזניק כל מקצה, ועם כל שלב המקצים מתקצרים.',
        'כל לחיצה היא צעד. ריצה מהירה מדי שורפת כוח, והמתנה על הקו מחזירה מעט.',
        `פעמיים ברצף לא הגעת לקו לפני הצפצוף: יוצאים. הרף שלך במשחק: ${target} מקצים.`,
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
    const lineA = el('div', 'md-line a');
    const lineB = el('div', 'md-line b');
    const dot = el('div', 'md-runner', '🏃');
    track.append(lineA, lineB, dot, el('span', 'md-meters', '18 מ׳'));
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
    const sim = { auto: 0, speed: 1, tapClock: 0 }; // DEV: autopilot strides per second, and steps per frame
    const tap = () => !done && runner.tap();

    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      const passed = shuttles >= target;
      warn.textContent = passed ? `${shuttles} מקצים. עברת את הרף.` : `${shuttles} מקצים. הרף היה ${target}.`;
      fx[passed ? 'done' : 'bad']();
      step.disabled = true;
      stop.disabled = true;
      setTimeout(() => close({ shuttles, level, real: lastReal, passed }), 1800);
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
      const endGame = beat.end / TIME_SCALE;
      runner.step(dt, runner.pos >= GAME_DISTANCE);
      if (gameT >= endGame) {
        if (runner.pos < GAME_DISTANCE) {
          misses++;
          warn.textContent = misses >= 2 ? 'שוב לא הגעת לקו. יוצא/ת מהמבחן.' : 'לא הגעת לקו בזמן. אזהרה!';
          if (misses >= 2) return true;
        } else {
          misses = 0;
          shuttles++;
          lastReal = beat.end;
          if (shuttles === target) warn.textContent = 'עברת את הרף! אפשר להמשיך או לעצור.';
          else if (warn.textContent.startsWith('לא הגעת')) warn.textContent = '';
        }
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
      clock.textContent = fmt(gameT * TIME_SCALE);
      count.textContent = `${shuttles} / ${target} מקצים${misses ? ' · אזהרה' : ''}`;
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
    step.addEventListener('click', (e) => e.detail === 0 && tap()); // keyboard "click" on the button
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
