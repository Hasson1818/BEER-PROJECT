import { showScreen, el, button } from '../../pilot-path/shared/screens.js';
import { fx, noise, tone } from '../../pilot-path/shared/fx.js';

// Small parts that every screen of this stage uses: prints on a neutral grey studio wall, yellow purpose notes, and the red
// grease pencil that marks a place in a picture.

export { showScreen, el, button, fx };

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const pct = (v) => `${Math.round(v * 100)}%`;
export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** The good answer on screen, for the local test bot only. */
export const dev = (value) => {
  if (import.meta.env.DEV) window.__testAnswer = value;
};

export const sound = {
  shutter() {
    noise(0.03, { freq: 3800, q: 1.4, volume: 0.24 });
    noise(0.05, { freq: 1500, q: 1.2, volume: 0.2, at: 0.075 });
  },
  record() {
    tone(1180, 0.09, { type: 'square', volume: 0.05 });
    tone(1180, 0.09, { type: 'square', volume: 0.05, at: 0.13 });
  },
  stop() {
    tone(760, 0.16, { type: 'square', volume: 0.05 });
  },
  pencil() {
    noise(0.28, { freq: 2600, sweep: 1700, q: 1.6, volume: 0.07, attack: 0.03 });
  },
  paper() {
    noise(0.16, { freq: 1400, sweep: 3000, q: 0.8, volume: 0.09 });
  },
};

/** An SVG picture. `inner` is a string of shapes (our own drawings only). */
export function picture(inner, { viewBox = '0 0 300 200', className = '', label = '' } = {}) {
  const node = el('span', `hs-pic ${className}`);
  node.innerHTML = `<svg viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"'}>${inner}</svg>`;
  return node;
}

/** A full screen of this stage. */
export const screen = (game, className, build) => showScreen(game, `hs-screen ${className}`, build);

/** A white card on a full screen. */
export function paperScreen(game, className, build) {
  return screen(game, className, async (root, close, helpers) => {
    const card = el('div', 'hs-paper');
    root.append(card);
    await build(card, close, { ...helpers, root });
  });
}

/** The yellow note: what this picture (or this film) has to do. */
export function purposeNote(text, { eyebrow = 'פתק מטרה', count = '' } = {}) {
  const note = el('div', 'hs-note');
  const top = el('small', '', eyebrow);
  if (count) top.append(el('i', '', count));
  note.append(top, el('p', '', text));
  return note;
}

/** Where a fact comes from: רשמי / חדשות / עדות / אתר הכנה / מקצועי־אזרחי / של המשחק. */
export function source(text) {
  const kind = text.startsWith('רשמי') ? 'official' : text.startsWith('עדות') ? 'witness' : text.startsWith('חדשות') ? 'news' : text.startsWith('של המשחק') ? 'game' : 'other';
  return el('span', `hs-source ${kind}`, text);
}

export const foot = (text) => el('p', 'hs-foot', text);

/** A button under what is already there; resolves when it is pressed (Enter works too). */
export function next(parent, label = 'המשך', { ghost = false } = {}) {
  const b = button(label, `hs-btn${ghost ? ' ghost' : ''}`);
  parent.append(b);
  b.focus({ preventScroll: true });
  b.scrollIntoView({ block: 'nearest' });
  return new Promise((resolve) => b.addEventListener('click', () => (fx.click(), b.remove(), resolve()), { once: true }));
}

/** Answer buttons: mouse, touch or the number keys. options: strings or { text, node }. Resolves to { index, buttons, box }. */
export function choose(parent, options, { className = '' } = {}) {
  return new Promise((resolve) => {
    const box = el('div', `hs-choices ${className}`);
    const done = (index) => {
      document.removeEventListener('keydown', onKey);
      buttons.forEach((b) => (b.disabled = true));
      resolve({ index, buttons, box });
    };
    const onKey = (e) => {
      if (!box.isConnected) return void document.removeEventListener('keydown', onKey);
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= options.length) buttons[n - 1].click();
    };
    const buttons = options.map((o, k) => {
      const b = button('', `hs-choice${o.node ? ' picture' : ''}`);
      b.append(el('i', 'hs-key', String(k + 1)));
      if (o.node) b.append(o.node);
      if (o.text ?? !o.node) b.append(el('span', 'hs-choice-text', o.text ?? o));
      b.addEventListener('click', () => {
        fx.click();
        done(k);
      });
      box.append(b);
      return b;
    });
    document.addEventListener('keydown', onKey);
    parent.append(box);
  });
}

/** Adds a key listener that goes away with the screen (pass the screen's onClose). */
export function keys(onClose, handler) {
  const onKey = (e) => handler(e);
  document.addEventListener('keydown', onKey);
  onClose(() => document.removeEventListener('keydown', onKey));
}

/** A loop that goes away with the screen. handler(dt seconds, total seconds) */
export function loopWith(onClose, handler) {
  let last = performance.now();
  let total = 0;
  let id = 0;
  let on = true;
  const frame = (now) => {
    if (!on) return;
    const dt = clamp((now - last) / 1000, 0, 0.12);
    last = now;
    total += dt;
    handler(dt, total);
    if (on) id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
  const stop = () => {
    on = false;
    cancelAnimationFrame(id);
  };
  onClose(stop);
  return stop;
}

/** The red grease pencil: a hand-drawn ring around a place in a picture. x, y, w, h in percent of the parent. */
export function pencilRing({ x, y, w = 24, h = 24, label = '', kind = 'red', delay = 0 }) {
  const ring = el('span', `hs-ring ${kind}`);
  Object.assign(ring.style, { left: `${x - w / 2}%`, top: `${y - h / 2}%`, width: `${w}%`, height: `${h}%` });
  ring.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M61 6C30 1 5 22 5 50s22 45 48 44 43-23 42-47S74 4 44 9" pathLength="100"/></svg>';
  ring.querySelector('path').style.animationDelay = `${delay}ms`;
  if (label) ring.append(el('b', '', label));
  return ring;
}

export const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
