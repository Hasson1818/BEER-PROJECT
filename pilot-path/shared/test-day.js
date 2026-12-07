import { showScreen, browserWindow, el, button, introCard, typeInto } from './screens.js';
import { fx } from './fx.js';
import './test-day.css';
// The look of the test screens (mt-* and ht-* classes) comes with the יום המא״ה tests.
import '../../yom-hamaa/src/tests.js';

// An online test day in a browser window, shared by the home screenings (כלל חמ״ן, מקצועות המחשב, אשכול תעופה,
// דובר צה״ל): log in with an ID, a short explanation, then timed sections, each with an optional practice round.
//
// A section (module) is { id, title, intro: [lines], make() -> item, count, seconds }.
// An item is { prompt: [nodes], choices: [strings], answer: string, keepOrder?, big?, memorize?: { node, ms, label } }.
// With `memorize`, the node is shown alone for `ms` milliseconds and then hidden before the question appears.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The answer of the item on screen, for the local test bots only. */
function expose(answer) {
  if (!import.meta.env.DEV) return;
  window.__testAnswer = answer;
  window.__khAnswer = answer;
}

/** One section against the clock. Resolves to { score, answered, total }. */
export function runModule(stage, mod, { count, seconds, practice }) {
  return new Promise((resolve) => {
    let i = 0;
    let right = 0;
    let answered = 0;
    let left = seconds;
    const head = el('div', 'mt-head');
    const progress = el('span', '', '');
    const clock = el('span', 'mt-clock', '');
    head.append(el('b', '', practice ? `${mod.title} · תרגול` : mod.title), progress, clock);
    const body = el('div', 'mt-item');
    stage.append(head, body);
    let done = false;
    let buttons = [];
    let shown = 0; // which item is on screen, so a late memorize timer doesn't draw over the next one
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= buttons.length) buttons[n - 1].click();
    };
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      resolve({ score: right / count, answered, total: count });
    };
    const timer = setInterval(() => {
      left--;
      clock.textContent = `${Math.max(0, left)} שנ׳`;
      clock.classList.toggle('low', left <= 10);
      if (left <= 0) finish();
    }, 1000);
    clock.textContent = `${left} שנ׳`;
    document.addEventListener('keydown', onKey);

    const ask = (item) => {
      body.innerHTML = '';
      body.append(...item.prompt);
      const grid = el('div', `mt-choices${item.big ? ' big' : ''}`);
      buttons = item.choices.map((text, k) => {
        const b = button('', 'mt-choice');
        b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
        b.addEventListener('click', () => {
          if (done) return;
          answered++;
          const ok = text === item.answer;
          if (ok) right++;
          fx.click();
          if (practice) {
            b.classList.add(ok ? 'good' : 'bad');
            if (!ok) buttons.find((x) => x.querySelector('.mt-text').textContent === item.answer)?.classList.add('good');
            buttons.forEach((x) => (x.disabled = true));
            setTimeout(() => {
              i++;
              show();
            }, 1100);
          } else {
            i++;
            show();
          }
        });
        grid.append(b);
        return b;
      });
      body.append(grid);
    };

    const show = () => {
      if (done) return;
      if (i >= count) return finish();
      progress.textContent = `שאלה ${i + 1} מתוך ${count}`;
      const item = mod.make();
      expose(item.answer);
      const id = ++shown;
      if (!item.memorize) return ask(item);
      // Look, remember, and only then the question.
      buttons = [];
      body.innerHTML = '';
      const note = el('p', 'mt-q td-memo-note', item.memorize.label ?? 'לזכור! התמונה תיעלם בעוד רגע');
      const bar = el('div', 'kh-timebar');
      const fill = el('span', '');
      bar.append(fill);
      body.append(note, bar, item.memorize.node);
      fill.style.transition = 'none';
      fill.style.width = '100%';
      requestAnimationFrame(() => {
        fill.style.transition = `width ${item.memorize.ms}ms linear`;
        fill.style.width = '0%';
      });
      setTimeout(() => {
        if (id === shown && !done) ask(item);
      }, item.memorize.ms);
    };
    show();
  });
}

/**
 * The whole test day. Resolves to { results: {id: {score, answered, total}}, practiced }.
 * options: { url, logo, logoClass, title, sub, idText, brief: { title, lines }, modules, note, endTitle, endSub, keys }
 */
export function runTestDay(game, options) {
  const { url, logo, logoClass = '', title, sub, idText = '3290 …', brief, modules, note, endTitle = 'המבחנים נשלחו', endSub = '', keys } = options;
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, url);
    const page = el('div', 'mt-login');
    page.append(el('div', `mt-logo ${logoClass}`, logo), el('h1', 'pp-title', title), el('p', 'pp-sub', sub));
    const idOut = el('output', 'mt-input');
    page.append(el('p', 'pp-sub', 'תעודת זהות'), idOut);
    const go = button('כניסה');
    go.disabled = true;
    page.append(go);
    body.append(page);
    await wait(400);
    await typeInto(idOut, idText, { speed: 80, fx });
    go.disabled = false;
    go.focus();
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));

    if (brief) {
      body.innerHTML = '';
      const card = el('div', 'mt-login kh-brief');
      card.append(el('div', `mt-logo ${logoClass}`, '▶'), el('h2', 'pp-title', brief.title));
      const lines = el('div', 'kh-brief-lines td-brief-lines');
      card.append(lines);
      body.append(card);
      for (const line of brief.lines) {
        const p = el('p', '', '');
        lines.append(p);
        await typeInto(p, line, { speed: 16, fx });
        await wait(500);
      }
      const ok = button('הבנתי, להתחיל');
      card.append(ok);
      ok.focus();
      await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    }

    const results = {};
    let practiced = 0;
    for (const [index, mod] of modules.entries()) {
      for (;;) {
        body.innerHTML = '';
        const strip = el('div', 'ht-strip');
        modules.forEach((m, k) => {
          const item = el('div', `ht-step${k < index ? ' done' : k === index ? ' on' : ''}`);
          item.append(el('i', '', k < index ? '✓' : String(k + 1)), el('span', '', m.title));
          strip.append(item);
        });
        body.append(strip);
        const holder = el('div', 'ht-holder');
        body.append(holder);
        const choice = await introCard(holder, {
          eyebrow: `פרק ${index + 1} מתוך ${modules.length}`,
          title: mod.title,
          lines: mod.intro,
          keys: keys ?? [{ keys: ['1', '2', '3', '4'], text: 'בחירת תשובה (או לחיצה)' }],
          note,
        });
        holder.innerHTML = '';
        const stage = el('div', 'mt-stage');
        holder.append(stage);
        if (choice === 'practice') {
          practiced++;
          await runModule(stage, mod, { count: 2, seconds: 120, practice: true });
          continue;
        }
        results[mod.id] = await runModule(stage, mod, { count: mod.count, seconds: mod.seconds, practice: false });
        fx.done();
        break;
      }
    }
    body.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', endTitle), el('p', 'pp-sub', endSub));
    body.append(end);
    await wait(1800);
    close({ results, practiced });
  });
}

/**
 * A timed agree/disagree questionnaire, one statement at a time. Statements with the same `pair` ask the same thing
 * twice (`reverse` flips one), and the agreement between them is the game's consistency measure.
 * Resolves to { answers: {id: index|null}, consistency 0..1, skipped }.
 */
export function scaleQuestionnaire(game, { url, title, statements, scale, seconds = 9, intro, doneText = 'השאלון נשלח.' }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, url);
    const card = el('div', 'mt-stage kh-q');
    body.append(card);
    if (intro) {
      card.append(el('p', 'kh-statement', title), el('p', 'kh-note', intro));
      const go = button('להתחיל');
      card.append(go);
      go.focus();
      await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    }
    const answers = {};
    let skipped = 0;
    const max = scale.length - 1;
    for (const [i, s] of statements.entries()) {
      card.innerHTML = '';
      const head = el('div', 'mt-head');
      const clock = el('span', 'mt-clock', '');
      head.append(el('b', '', title), el('span', '', `היגד ${i + 1} מתוך ${statements.length}`), clock);
      const bar = el('div', 'kh-timebar');
      const fill = el('span', '');
      bar.append(fill);
      const grid = el('div', `kh-scale td-scale-${scale.length}`);
      card.append(head, bar, el('p', 'kh-statement', s.text), grid);
      expose(null);
      answers[s.id] = await new Promise((resolve) => {
        let t = seconds;
        clock.textContent = `${t} שנ׳`;
        fill.style.transition = 'none';
        fill.style.width = '100%';
        requestAnimationFrame(() => {
          fill.style.transition = `width ${seconds}s linear`;
          fill.style.width = '0%';
        });
        const timer = setInterval(() => {
          t--;
          clock.textContent = `${Math.max(0, t)} שנ׳`;
          clock.classList.toggle('low', t <= 3);
          if (t <= 0) done(null);
        }, 1000);
        const onKey = (e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= scale.length) done(n - 1);
        };
        document.addEventListener('keydown', onKey);
        function done(v) {
          clearInterval(timer);
          document.removeEventListener('keydown', onKey);
          resolve(v);
        }
        scale.forEach((label, k) => {
          const b = button('', 'mt-choice');
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', label));
          b.addEventListener('click', () => {
            fx.click();
            done(k);
          });
          grid.append(b);
        });
      });
      if (answers[s.id] === null) skipped++;
    }
    const pairs = {};
    for (const s of statements) if (s.pair) (pairs[s.pair] ??= []).push(s);
    let agree = 0;
    let counted = 0;
    for (const [a, b] of Object.values(pairs)) {
      const va = answers[a.id];
      const vb = answers[b.id];
      if (va == null || vb == null) continue;
      const na = a.reverse ? max - va : va;
      const nb = b.reverse ? max - vb : vb;
      agree += 1 - Math.abs(na - nb) / max;
      counted++;
    }
    card.innerHTML = '';
    card.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', doneText));
    await wait(1400);
    close({ answers, consistency: counted ? agree / counted : 0.5, skipped });
  });
}

/**
 * Rank a list by clicking the items in order of preference (first click = first choice). Fills `parent` and
 * resolves to the ids in the chosen order when the player confirms.
 */
export function rankList(parent, { title, note, items, confirm = 'שליחה' }) {
  return new Promise((resolve) => {
    const box = el('div', 'td-rank');
    box.append(el('p', 'kh-statement', title));
    if (note) box.append(el('p', 'kh-note', note));
    const list = el('div', 'kh-list');
    const order = [];
    const send = button(confirm);
    send.disabled = true;
    const refresh = () => {
      for (const b of list.children) {
        const k = order.indexOf(b.dataset.id);
        b.classList.toggle('kh-on', k >= 0);
        b.querySelector('.mt-key').textContent = k >= 0 ? String(k + 1) : '·';
      }
      send.disabled = order.length !== items.length;
    };
    for (const it of items) {
      const b = button('', 'mt-choice kh-wide bag-item');
      b.dataset.id = it.id;
      b.append(el('span', 'mt-key', '·'), el('span', 'mt-text', it.label));
      if (it.sub) b.append(el('small', 'td-sub', it.sub));
      b.addEventListener('click', () => {
        fx.click();
        const k = order.indexOf(it.id);
        if (k >= 0) order.splice(k, 1);
        else order.push(it.id);
        b.classList.toggle('packed', order.includes(it.id));
        refresh();
      });
      list.append(b);
    }
    const reset = button('לסדר מחדש', 'pp-btn secondary');
    reset.addEventListener('click', () => {
      order.length = 0;
      for (const b of list.children) b.classList.remove('packed');
      refresh();
    });
    const actions = el('div', 'pp-actions');
    actions.append(reset, send);
    box.append(list, actions);
    parent.append(box);
    send.addEventListener('click', () => {
      fx.click();
      box.remove();
      resolve([...order]);
    });
  });
}

const STYLE_ID = 'td-style';
if (!document.getElementById(STYLE_ID)) {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .td-memo-note { color: #f2c94c; }
    .mt-item .kh-timebar { width: min(520px, 100%); }
    .td-brief-lines { max-width: 620px; }
    .kh-scale.td-scale-7 { grid-template-columns: repeat(7, minmax(0, 1fr)); }
    .kh-scale.td-scale-7 .mt-choice { flex-direction: column; gap: 2px; padding: 6px 4px; font-size: .8rem; }
    .kh-scale.td-scale-5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .kh-scale.td-scale-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .td-rank { display: grid; gap: 10px; width: min(640px, 100%); margin: 0 auto; }
    .td-rank .mt-choice { flex-wrap: wrap; }
    .td-sub { flex-basis: 100%; color: #9fb3d6; font-weight: 500; font-size: .82rem; text-align: center; }
    @media (max-width: 560px) {
      .kh-scale.td-scale-7 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .kh-scale.td-scale-5 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
  `;
  document.head.append(style);
}
