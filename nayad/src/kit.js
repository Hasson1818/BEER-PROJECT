import { showScreen, el as rawEl, button as rawButton, introCard as rawIntro } from '../../pilot-path/shared/screens.js';
import { roomScene as rawRoom } from '../../pilot-path/shared/room-scene.js';
import { fx } from '../../pilot-path/shared/fx.js';
// The look of the numbered choices and the clocks (mt-*, kh-*) comes with the shared test screens.
import '../../pilot-path/shared/test-day.js';

// Small helpers of this stage: the player's gender in the texts, cards, numbered choices, keyboard and timing.

/** 'm' | 'f': how the game talks to the player. Texts write both forms as {אתה|את}. */
let who = 'm';
export const setWho = (value) => (who = value === 'f' ? 'f' : 'm');

export const T = (text) => (typeof text === 'string' ? text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m, f) => (who === 'f' ? f : m)) : text);

/** T() on every string inside arrays and plain objects. */
export function tx(value) {
  if (typeof value === 'string') return T(value);
  if (Array.isArray(value)) return value.map(tx);
  if (value && typeof value === 'object' && value.constructor === Object) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tx(v)]));
  return value;
}

export const el = (tag, className, text) => rawEl(tag, className, text === undefined ? undefined : T(text));
export const button = (text, className) => rawButton(T(text), className);
export const introCard = (parent, options) => rawIntro(parent, { practice: false, ...tx(options) });

/** The shared room scene, with the texts in the player's gender. */
export const roomScene = (game, scene, script) =>
  rawRoom(game, tx(scene), (api) =>
    script({
      ...api,
      setScene: (place, person, bg) => api.setScene(T(place), tx(person), bg),
      say: (line, from) => api.say(T(line), from),
      ask: (line, options, from) => api.ask(T(line), tx(options), from),
    }),
  );

/** DEV only: what the test bot reads (never shown to the player). */
export function expose(key, value) {
  if (import.meta.env.DEV) window[key] = value;
}

/** DEV only: the bot can run the clocks faster. */
export const speed = () => (import.meta.env.DEV && window.__nySpeed) || 1;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms / speed()));

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
export const pick1 = (list) => list[Math.floor(Math.random() * list.length)];

/** A full-screen page of this stage. */
export const screen = (game, className, build) => showScreen(game, `ny-screen ${className ?? ''}`.trim(), build);

/** Number keys 1..n click the buttons in `getButtons()`; returns the remover. */
export function numberKeys(getButtons) {
  const onKey = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    const b = n >= 1 ? getButtons()[n - 1] : null;
    if (b && !b.disabled && b.isConnected) {
      e.preventDefault();
      b.click();
    }
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** The arrow keys move the focus to the nearest button in that direction (tables, grids). Returns the remover. */
export function arrowKeys(root, selector = 'button') {
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const onKey = (e) => {
    const dir = DIR[e.key];
    if (!dir) return;
    const list = [...root.querySelectorAll(selector)].filter((b) => !b.disabled && b.offsetParent !== null);
    if (!list.length) return;
    e.preventDefault();
    const from = list.includes(document.activeElement) ? document.activeElement : null;
    if (!from) return list[0].focus();
    const a = from.getBoundingClientRect();
    const [ax, ay] = [a.left + a.width / 2, a.top + a.height / 2];
    let best = null;
    let bestCost = Infinity;
    for (const b of list) {
      if (b === from) continue;
      const r = b.getBoundingClientRect();
      const dx = r.left + r.width / 2 - ax;
      const dy = r.top + r.height / 2 - ay;
      const along = dx * dir[0] + dy * dir[1];
      const side = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (along < 6) continue;
      const cost = along + side * 2.2;
      if (cost < bestCost) [best, bestCost] = [b, cost];
    }
    best?.focus();
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** A numbered choice button like the shared test screens. */
export function choiceButton(text, k, extraClass = '') {
  const b = button('', `mt-choice ny-choice ${extraClass}`.trim());
  b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
  return b;
}

/** Ask with numbered buttons inside `parent`; resolves to the index. `data`: optional data-act per choice. */
export function pick(parent, choices, { data = [], className = 'ny-choices', keep = false } = {}) {
  return new Promise((resolve) => {
    const grid = el('div', className);
    const buttons = choices.map((text, k) => {
      const b = choiceButton(text, k);
      if (data[k]) b.dataset.act = data[k];
      b.addEventListener('click', () => {
        fx.click();
        off();
        if (keep) buttons.forEach((x) => (x.disabled = true));
        else grid.remove();
        resolve(k);
      });
      grid.append(b);
      return b;
    });
    const off = numberKeys(() => buttons);
    parent.append(grid);
    buttons[0]?.focus({ preventScroll: true });
  });
}

/** One "continue" button; resolves on the click (Enter works, it gets the focus). */
export function go(parent, label = 'המשך ◂', act = 'go') {
  return new Promise((resolve) => {
    const b = button(label, 'pp-btn ny-go');
    b.dataset.act = act;
    b.addEventListener('click', () => {
      fx.click();
      b.remove();
      resolve();
    });
    parent.append(b);
    b.focus({ preventScroll: true });
  });
}

/** A button that is held down (a pointer or `codes` on the keyboard). `state.on` is the live value. */
export function holdButton(label, codes, className = 'pp-btn ny-hold') {
  const node = button(label, className);
  const state = { on: false, node, presses: 0, off() {} };
  const down = (e) => {
    e?.preventDefault?.();
    if (!state.on) state.presses++;
    state.on = true;
    node.classList.add('on');
  };
  const up = () => {
    state.on = false;
    node.classList.remove('on');
  };
  node.addEventListener('pointerdown', (e) => {
    try {
      node.setPointerCapture(e.pointerId);
    } catch {
      // A synthetic pointer (tests) can't be captured.
    }
    down(e);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, up);
  node.addEventListener('contextmenu', (e) => e.preventDefault());
  const onDown = (e) => {
    if (!codes.includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) down();
  };
  const onUp = (e) => {
    if (codes.includes(e.code)) up();
  };
  document.addEventListener('keydown', onDown);
  document.addEventListener('keyup', onUp);
  window.addEventListener('blur', up);
  state.off = () => {
    document.removeEventListener('keydown', onDown);
    document.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', up);
  };
  return state;
}

/** A labelled meter. */
export function meter(label, className = '') {
  const node = el('div', `ny-meter ${className}`.trim());
  const box = el('span');
  const fill = el('i');
  box.append(fill);
  node.append(el('small', '', label), box);
  return {
    node,
    set(v, kind = '') {
      fill.style.width = `${Math.round(clamp01(v) * 100)}%`;
      node.dataset.kind = kind;
    },
  };
}

/**
 * The frame of the 3D moments: a title row, the picture, and a panel under it with a line of text and the buttons.
 * Hidden until show(), so the intro card comes first.
 */
export function stageCard(root, { eyebrow, title }) {
  const card = el('div', 'ny-stage');
  const head = el('header', 'ny-head');
  const titles = el('div', 'ny-titles');
  titles.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', title));
  const rule = el('p', 'ny-rule', '');
  rule.hidden = true;
  const dots = el('div', 'ny-dots');
  dots.hidden = true;
  const side = el('div', 'ny-side');
  side.append(dots, rule);
  head.append(titles, side);
  const view = el('div', 'ny-viewport');
  const strip = el('ol', 'ny-strip');
  strip.hidden = true;
  const panel = el('div', 'ny-panel');
  const text = el('p', 'ny-say', '');
  text.setAttribute('aria-live', 'polite');
  panel.append(text);
  const parts = [head, view, strip, panel];
  parts.forEach((p) => (p.hidden = true));
  card.append(...parts);
  root.append(card);
  return {
    card,
    view,
    panel,
    show() {
      head.hidden = view.hidden = panel.hidden = false;
      card.classList.add('is-on');
    },
    say(line) {
      text.textContent = T(line);
    },
    rule(line, kind = '') {
      rule.hidden = !line;
      rule.textContent = T(line);
      rule.dataset.kind = kind;
    },
    /** Dots for the rounds; 0 hides them. */
    steps(count, done = 0) {
      dots.hidden = !count;
      dots.innerHTML = '';
      for (let i = 0; i < count; i++) dots.append(el('i', i < done ? 'done' : i === done ? 'on' : ''));
    },
    /** The order of the work, with the current step marked. null hides it. */
    strip(items, now = 0) {
      strip.hidden = !items;
      if (!items) return;
      strip.innerHTML = '';
      items.forEach((item, i) => {
        const li = el('li', i < now ? 'done' : i === now ? 'on' : '', item);
        strip.append(li);
        if (i === now) window.requestAnimationFrame(() => strip.scrollTo({ left: li.offsetLeft - strip.clientWidth / 2 + li.offsetWidth / 2 }));
      });
    },
  };
}

export { fx };
