import { el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { LABELS, topicCard } from './content.js';
// The numbered choices reuse the look of the shared test screens (mt-* classes).
import '../../pilot-path/shared/test-day.js';

// Small helpers for all the screens of this stage.

/** Waits; the local test bots can make every wait much shorter with window.__avFast. */
export const pause = (ms) => new Promise((r) => setTimeout(r, import.meta.env.DEV && window.__avFast ? ms / 14 : ms));
export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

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

/** Keeps a closing quotation mark on the same line as the ? or the . before it. */
export const glue = (text) => text.replace(/([?.!])״/g, '$1\u2060״');

export function choiceButton(text, k, extraClass = '') {
  const b = button('', `mt-choice av-choice ${extraClass}`.trim());
  b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', glue(text)));
  return b;
}

/** Numbered choices inside `parent`; resolves to the index. */
export function pick(parent, choices, { className = 'av-choices', data = [] } = {}) {
  return new Promise((resolve) => {
    const box = el('div', className);
    const buttons = choices.map((text, k) => {
      const b = choiceButton(text, k);
      if (data[k]) b.dataset.act = data[k];
      b.addEventListener('click', () => {
        fx.click();
        off();
        box.remove();
        resolve(k);
      });
      box.append(b);
      return b;
    });
    const off = numberKeys(() => buttons);
    parent.append(box);
    buttons[0]?.focus({ preventScroll: true });
  });
}

/** A click on one button, as a promise. */
export function click(parent, label, { className = 'pp-btn av-next', act } = {}) {
  const b = button(label, className);
  if (act) b.dataset.act = act;
  parent.append(b);
  b.focus({ preventScroll: true });
  return new Promise((resolve) => b.addEventListener('click', () => (fx.click(), resolve(b))));
}

/** The source label of a fact: who said it, and when. */
export function label(kind, date) {
  const chip = el('span', `av-label ${kind}`, LABELS[kind]);
  if (date) chip.append(el('small', '', date));
  return chip;
}

export function points(list) {
  const ul = el('ul', 'av-points');
  for (const [kind, date, text] of list) {
    const li = el('li');
    li.append(label(kind, date), el('span', '', text));
    ul.append(li);
  }
  return ul;
}

/** The notebook: everything he said, by subject. Opens over the current screen. */
export function notebook(root, lines, facts = []) {
  if (root.querySelector('.av-notebook')) return Promise.resolve();
  return new Promise((resolve) => {
    const layer = el('div', 'av-notebook');
    const page = el('div', 'av-page');
    page.append(el('h2', '', 'המחברת שלי'), el('p', 'av-page-sub', 'רק מה שליאור אמר בעצמו.'));
    const topics = [...new Set(lines.map((l) => l.topic))];
    if (!topics.length) page.append(el('p', '', 'עוד לא נכתב כאן כלום.'));
    for (const id of topics) {
      const box = el('section');
      box.append(el('h3', '', `${topicCard(id).icon} ${topicCard(id).label}`));
      for (const l of lines) {
        if (l.topic !== id || l.a.startsWith('(')) continue;
        const p = el('p');
        p.append(el('small', '', l.kind === 'quiet' || l.kind === 'awkward' ? '(שתיקה)' : l.q), el('span', '', `״${l.a}״`));
        box.append(p);
      }
      if (box.children.length > 1) page.append(box);
    }
    if (facts.length) {
      const box = el('section', 'av-page-facts');
      box.append(el('h3', '', '✎ נרשם'));
      for (const f of facts) box.append(el('p', '', f.text));
      page.append(box);
    }
    const shut = button('לסגור', 'pp-btn');
    shut.dataset.act = 'close-book';
    const done = () => {
      document.removeEventListener('keydown', onKey, true);
      layer.remove();
      resolve();
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      done();
    };
    document.addEventListener('keydown', onKey, true);
    shut.addEventListener('click', () => {
      fx.click();
      done();
    });
    page.append(shut);
    layer.append(page);
    layer.addEventListener('click', (e) => e.target === layer && done());
    root.append(layer);
    shut.focus({ preventScroll: true });
  });
}

/** The button that opens the notebook. On a phone only the icon is left. */
export function bookButton(open) {
  const b = button('', 'av-book');
  b.append(el('i', '', '📓'), el('span', '', 'המחברת'));
  b.setAttribute('aria-label', 'המחברת');
  b.addEventListener('click', () => {
    fx.click();
    open();
  });
  return b;
}
