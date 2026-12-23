import { el, button } from '../../pilot-path/shared/screens.js';
import { fx, tone, noise } from '../../pilot-path/shared/fx.js';
import { SRC, gx } from './content.js';

// Small pieces shared by the screens: the scene layout (a picture on top, a conversation box below), the ten-minute
// clock, the bell, source lines, and number keys.

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** DEV only: what the test bot needs to know about the screen (never shown to the player). */
export function expose(key, value) {
  if (import.meta.env.DEV) window[key] = value;
}

export const sound = {
  bell() {
    for (let i = 0; i < 9; i++) {
      tone(1760, 0.1, { type: 'triangle', volume: 0.09, at: i * 0.085 });
      tone(2217, 0.08, { type: 'sine', volume: 0.05, at: i * 0.085 + 0.02 });
    }
    tone(1760, 0.9, { type: 'sine', volume: 0.06, at: 0.76 });
  },
  door() {
    noise(0.16, { freq: 320, q: 0.8, volume: 0.16, filter: 'lowpass' });
    tone(150, 0.12, { type: 'triangle', volume: 0.07, slide: 90, at: 0.05 });
  },
  steps(n = 5) {
    for (let i = 0; i < n; i++) noise(0.06, { at: i * 0.24, freq: 420, q: 1, volume: 0.08, filter: 'lowpass' });
  },
  pen() {
    for (let i = 0; i < 6; i++) noise(0.07, { at: i * 0.11, freq: 5200 + Math.random() * 900, q: 1.5, volume: 0.018 });
  },
  light() {
    tone(320, 0.07, { type: 'square', volume: 0.03 });
    tone(110, 0.5, { type: 'sine', volume: 0.05, at: 0.04 });
  },
  soft() {
    tone(440, 0.4, { type: 'sine', volume: 0.05 });
    tone(554, 0.5, { type: 'sine', volume: 0.04, at: 0.1 });
  },
};

/** Number keys 1..n click the buttons in `getButtons()`; returns the remover. */
export function numberKeys(getButtons) {
  const onKey = (e) => {
    if (e.repeat) return;
    const n = Number(e.key);
    const list = getButtons().filter((b) => b && !b.disabled && b.isConnected);
    if (n >= 1 && n <= list.length) {
      e.preventDefault();
      list[n - 1].click();
    }
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** Resolves on Enter / Space / click on `node`, or after `ms`. */
export function skippable(node, ms) {
  return new Promise((resolve) => {
    const opened = performance.now();
    const done = () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      node.removeEventListener('click', onClick);
      resolve();
    };
    const early = () => performance.now() - opened < 250;
    const onKey = (e) => {
      if (['Enter', ' '].includes(e.key) && !e.repeat && !early()) {
        e.preventDefault();
        done();
      }
    };
    const onClick = () => !early() && done();
    const timer = setTimeout(done, ms);
    document.addEventListener('keydown', onKey);
    node.addEventListener('click', onClick);
  });
}

/** A fact with its label, on one or two lines. */
export function source(key, who) {
  const [label, from, text] = SRC[key];
  const box = el('div', 'tz-src');
  const kind = /חדשות/.test(label) ? 'news' : /הכנה/.test(label) ? 'prep' : /עדות/.test(label) ? 'talk' : /לא נמצא/.test(label) ? 'none' : '';
  const head = el('div', 'tz-src-head');
  head.append(el('span', `tz-tag ${kind}`, label), el('small', '', from));
  box.append(head, el('p', '', gx(text, who)));
  return box;
}

export function gameTag(text = 'של המשחק') {
  return el('span', 'tz-tag game', text);
}

/** A card screen inside a tz-screen root. */
export function cardOn(root, className = '') {
  const card = el('div', `tz-card ${className}`.trim());
  root.append(card);
  return card;
}

export function heading(card, eyebrow, title, sub) {
  card.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', title));
  if (sub) card.append(el('p', 'pp-sub', sub));
}

/** A main button at the end of a card. Resolves on click (Enter works: it has the focus). */
export function nextButton(parent, label, { focus = true, act = 'next' } = {}) {
  const b = button(label, 'pp-btn tz-next');
  b.dataset.act = act;
  const row = el('div', 'pp-actions tz-actions');
  row.append(b);
  parent.append(row);
  if (focus) b.focus({ preventScroll: true });
  return new Promise((resolve) =>
    b.addEventListener('click', () => {
      fx.click();
      resolve(row);
    }),
  );
}

/** Drag `node` with a mouse or a finger; then `onDrop(x, y, dx)`. */
export function draggable(node, { onDrop, onMove, touch = true }) {
  let start = null;
  let moved = false;
  if (touch) node.style.touchAction = 'none';
  node.addEventListener('pointerdown', (e) => {
    if (e.button || (!touch && e.pointerType !== 'mouse')) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    moved = false;
  });
  const move = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 8) return;
    if (!moved) {
      moved = true;
      node.classList.add('dragging');
    }
    node.style.transform = `translate(${dx}px, ${dy}px) rotate(${clamp(dx / 30, -6, 6)}deg)`;
    onMove?.(e.clientX, e.clientY, dx);
  };
  const up = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    start = null;
    if (!moved) return;
    node.classList.remove('dragging');
    node.dataset.dragged = '1'; // the click that follows a drag is not a click
    setTimeout(() => delete node.dataset.dragged, 60);
    node.style.transform = '';
    // A cancelled drag (a call, a system gesture) puts the card back where it was.
    if (e.type === 'pointercancel') onMove?.(e.clientX, e.clientY, 0);
    else onDrop(e.clientX, e.clientY, dx);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  return () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}

/** The ten minutes. `run(stopAt, rate)` counts down game-seconds until `stopAt`; `over` tells when it got there. */
export function createClock(onTick) {
  let left = 600;
  let rate = 0;
  let stopAt = 0;
  let last = performance.now();
  let waiters = [];
  const timer = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last) / 1000);
    last = now;
    if (!rate) return;
    left = Math.max(stopAt, left - rate * dt);
    onTick(left);
    if (left <= stopAt) {
      rate = 0;
      const list = waiters;
      waiters = [];
      list.forEach((fn) => fn());
    }
  }, 100);
  return {
    get left() {
      return left;
    },
    get running() {
      return rate > 0;
    },
    set(v) {
      left = v;
      onTick(left);
    },
    run(to, perSecond) {
      stopAt = to;
      rate = perSecond;
      last = performance.now();
    },
    pause() {
      rate = 0;
    },
    /** Calls `fn` when the clock reaches its stop; returns a remover. */
    onStop(fn) {
      if (left <= stopAt && !rate) {
        fn();
        return () => {};
      }
      waiters.push(fn);
      return () => (waiters = waiters.filter((w) => w !== fn));
    },
    /** Wind quickly to `to` (when a part ended early). */
    async wind(to, ms = 700) {
      rate = 0;
      const from = left;
      const t0 = performance.now();
      for (;;) {
        const k = Math.min(1, (performance.now() - t0) / ms);
        left = from + (to - from) * k;
        onTick(left);
        if (k >= 1) break;
        await wait(40);
      }
    },
    destroy() {
      clearInterval(timer);
      waiters = [];
    },
  };
}

export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Picture on top, box below. `who`: the player ('m' / 'f'), for the texts. */
export function sceneLayout(root, who) {
  root.classList.add('tz-scene');
  const hud = el('div', 'tz-hud');
  const stage = el('div', 'tz-stage');
  const over = el('div', 'tz-over');
  const box = el('div', 'tz-box');
  const boxIn = el('div', 'tz-box-in');
  box.append(boxIn);
  root.append(hud, stage, box);
  stage.append(over);
  const t = (s) => gx(s, who);

  /** Type `text` into `node` (18 ms a letter), with the person's mouth moving. A click on the box completes it. */
  async function type(node, text, person) {
    person?.talk(text.length * 0.024 + 0.25);
    let i = 0;
    let skip = false;
    const onClick = () => (skip = true);
    box.addEventListener('click', onClick);
    while (i < text.length && !skip) {
      i += 2;
      node.textContent = text.slice(0, i);
      await wait(34);
    }
    node.textContent = text;
    box.removeEventListener('click', onClick);
    person?.hush();
  }

  const api = {
    hud,
    stage,
    over,
    box: boxIn,
    t,
    type,
    clear() {
      boxIn.innerHTML = '';
    },
    /**
     * A line from a person and choices under it. With `more`, the person is not finished: the buttons are already there,
     * and answering before the rest was said is cutting them off. Resolves to { choice, early } or null when the clock stops.
     */
    async ask({ name, person, line, more, choices, clock = null, verb = 'מדבר', keep = false, press = false }) {
      boxIn.innerHTML = '';
      boxIn.classList.toggle('press', press);
      const p = el('p', 'tz-text');
      const a = el('span', '', '');
      const b = el('span', 'tz-more', more ? ` ${t(more)}` : '');
      p.append(a, b);
      const speaker = el('div', 'tz-speaker', name);
      const chip = el('span', 'tz-chip', '');
      speaker.append(chip);
      const grid = el('div', 'tz-choices');
      boxIn.append(speaker, p, grid);
      await type(a, t(line), person);
      const order = keep ? choices : shuffle(choices);
      let done = false;
      let finished = !more;
      return new Promise((resolve) => {
        let offKeys = () => {};
        let offClock = () => {};
        const end = (value) => {
          if (done) return;
          done = true;
          offKeys();
          offClock();
          person?.hush();
          expose('__tzAsk', null);
          resolve(value);
        };
        const buttons = order.map((c, i) => {
          const btn = button('', `tz-choice${c.glow ? ' glow' : ''}`);
          btn.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-choice-text', t(c.text)));
          if (c.glow) btn.append(el('span', 'tz-spark', '✨'));
          btn.dataset.id = c.id ?? String(i);
          btn.addEventListener('click', () => {
            fx.click();
            end({ choice: c, early: !finished });
          });
          grid.append(btn);
          return btn;
        });
        offKeys = numberKeys(() => buttons);
        if (clock) offClock = clock.onStop(() => end(null));
        expose('__tzAsk', { list: order.map((c, i) => ({ id: c.id, v: c.s ? c.s[0] + c.s[1] + c.s[2] : (c.v ?? 0) * 3, p: Boolean(c.p), breath: Boolean(c.breath), i })), get ready() { return finished; } });
        if (more) {
          chip.textContent = `עוד ${verb}…`;
          chip.classList.add('on');
          grid.classList.add('early');
          (async () => {
            await wait(1300);
            if (done) return;
            const rest = b.textContent;
            b.textContent = '';
            b.classList.add('on');
            // Typed inside a span that already has its room: the rest stays invisible.
            const seen = el('span', '', '');
            const hidden = el('span', 'tz-more', rest);
            b.append(seen, hidden);
            person?.talk(rest.length * 0.024 + 0.25);
            for (let i = 2; i < rest.length + 2 && !done; i += 2) {
              seen.textContent = rest.slice(0, i);
              hidden.textContent = rest.slice(i);
              await wait(38);
            }
            finished = true;
            chip.classList.remove('on');
            grid.classList.remove('early');
          })();
        }
      });
    },
    /** What the player said, and how the other person takes it. Goes on by itself; a click moves on faster. */
    async reply({ name, person, mine, text, hold = 0 }) {
      boxIn.innerHTML = '';
      boxIn.classList.remove('press');
      if (mine) boxIn.append(el('p', 'tz-mine', t(mine)));
      if (text) {
        const p = el('p', 'tz-text');
        boxIn.append(el('div', 'tz-speaker', name), p);
        await wait(mine ? 450 : 0);
        await type(p, t(text), person);
      }
      const n = t(text ?? mine ?? '').length;
      await skippable(root, 1200 + n * 34 + hold);
    },
    /** A stage direction, without a speaker. */
    async note(text, ms = null) {
      boxIn.innerHTML = '';
      boxIn.classList.remove('press');
      boxIn.append(el('p', 'tz-direction', t(text)));
      await skippable(root, ms ?? 900 + text.length * 36);
    },
  };
  return api;
}
