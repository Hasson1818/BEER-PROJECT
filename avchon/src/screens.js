import { showScreen, browserWindow, el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { createRoom } from './figure.js';
import { FACTS, ROLES, PLACES, SECRECY, SIGN, TOPIC_CARDS, topicCard, PILES, GUESSES, BIASES, UNSAID, VERDICTS, TAMAR, CALL, gendered } from './content.js';
import { pause, shuffle, pick, click, points, label, numberKeys, notebook, bookButton } from './ui.js';

/** DEV only: what the test bot needs to know about the screen (never shown to the player). */
function expose(value) {
  if (import.meta.env.DEV) window.__testAnswer = value;
}

// ---------- Small drawings ----------

const ART = {
  // A desk with two chairs and an arrow: this time you sit on the other one.
  psy: `<svg viewBox="0 0 200 110" aria-hidden="true"><rect width="200" height="110" fill="#cdbf9f"/><rect y="86" width="200" height="24" fill="#a8946f"/><path d="M62 24 C82 8 118 8 138 24" fill="none" stroke="#1f4e79" stroke-width="5" stroke-linecap="round"/><path d="M130 12 L141 26 L123 28 Z" fill="#1f4e79"/><rect x="66" y="56" width="68" height="8" rx="2" fill="#7d5b3c"/><path d="M72 64 V92 M128 64 V92" stroke="#7d5b3c" stroke-width="5"/><path d="M34 34 V92 M34 66 H56 V92" stroke="#4d6a84" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M166 34 V92 M166 66 H144 V92" stroke="#c4785a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="88" y="49" width="24" height="7" fill="#fbf6e6"/></svg>`,
  // A table, two equal chairs, a lamp and a firefly. No bars, no uniforms, no faces.
  gahalat: `<svg viewBox="0 0 200 110" aria-hidden="true"><rect width="200" height="110" fill="#2c3a45"/><rect y="88" width="200" height="22" fill="#22303a"/><path d="M100 0 V22" stroke="#97a5ae" stroke-width="3"/><path d="M84 34 C84 18 116 18 116 34 Z" fill="#e9c46a"/><path d="M84 34 L40 88 H160 L116 34 Z" fill="#f6dd9a" opacity="0.22"/><rect x="66" y="58" width="68" height="7" rx="2" fill="#a87f59"/><path d="M72 65 V92 M128 65 V92" stroke="#a87f59" stroke-width="5"/><path d="M36 40 V92 M36 68 H56 V92 M164 40 V92 M164 68 H144 V92" stroke="#8fa58b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M90 58 V50 H98 V58 M106 58 V50 H114 V58" stroke="#dfeef0" stroke-width="3" fill="none"/><circle cx="28" cy="20" r="9" fill="#f6dd9a" opacity="0.25"/><circle cx="28" cy="20" r="3" fill="#ffe9a6"/></svg>`,
  // A telephone and a cup of tea by the window.
  casualty: `<svg viewBox="0 0 200 110" aria-hidden="true"><rect width="200" height="110" fill="#d9d3c4"/><rect x="24" y="12" width="60" height="56" rx="3" fill="#b9d3d6"/><path d="M54 12 V68 M24 40 H84" stroke="#f7f3e8" stroke-width="4"/><rect y="78" width="200" height="32" fill="#9a7a58"/><rect x="104" y="56" width="62" height="24" rx="8" fill="#3d5a52"/><path d="M98 50 C98 34 172 34 172 50 L164 56 H152 L150 48 H120 L118 56 H106 Z" fill="#4f7468"/><circle cx="135" cy="67" r="8" fill="#e9e4d6"/><path d="M40 62 H62 V74 C62 82 40 82 40 74 Z" fill="#c4785a"/><path d="M62 66 C72 64 72 76 62 76" stroke="#c4785a" stroke-width="4" fill="none"/></svg>`,
};
const art = (name) => {
  const box = el('div', 'av-art');
  box.innerHTML = ART[name].replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" '); // our own drawing
  return box;
};

// ---------- Facts with their labels ----------

/** A card of facts, each with who said it and when. Enter closes it. `extra`: another button before the main one. */
export function sourceCard(game, key, { button: text = 'הבנתי', extra = null, eyebrow = 'ידעת?' } = {}) {
  const fact = FACTS[key];
  return showScreen(game, 'av-screen', async (root, close) => {
    const card = el('div', 'av-card av-source');
    card.dataset.fact = key;
    card.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', fact.title));
    if (key === 'gahalat' || key === 'casualty') card.append(art(key));
    card.append(points(fact.points));
    const actions = el('div', 'pp-actions av-center');
    const ok = button(text);
    ok.dataset.act = 'ok';
    ok.addEventListener('click', () => (fx.click(), close('ok')));
    if (extra) {
      const b = button(extra, 'pp-btn secondary');
      b.dataset.act = 'extra';
      b.addEventListener('click', () => (fx.click(), close('extra')));
      actions.append(b);
    }
    actions.prepend(ok);
    card.append(actions);
    root.append(card);
    root.scrollTop = 0;
    ok.focus({ preventScroll: true });
  });
}

/** The three roles. Resolves to the id that was opened. `seen`: which cards were already read. */
export function rolesScreen(game, seen) {
  return showScreen(game, 'av-screen', (root, close, { onClose }) => {
    const card = el('div', 'av-card');
    card.append(el('p', 'pp-eyebrow', 'שלושה מערכים שמקשיבים'), el('h2', 'pp-title', 'מיוני אבחון וליווי'), el('p', 'pp-sub', 'לשלושתם יש מיון לפני הגיוס (רשמי). הזימון שלך הוא לראשון. את השניים האחרים אפשר לקרוא קודם.'));
    const grid = el('div', 'av-roles');
    const buttons = ROLES.map((r, k) => {
      const b = button('', `av-role${r.id === 'psy' ? ' main' : ''}`);
      b.dataset.id = r.id;
      const cta = el('em', '', seen.includes(r.id) ? 'נקרא ✓' : r.cta);
      b.append(art(r.id), el('span', 'mt-key', String(k + 1)), el('b', '', r.title), el('small', '', r.sub), cta);
      b.addEventListener('click', () => (fx.click(), close(r.id)));
      grid.append(b);
      return b;
    });
    onClose(numberKeys(() => buttons));
    card.append(grid);
    root.append(card);
  });
}

// ---------- The video call ----------

/** Where to sit. Resolves to the id of the place. */
export function placeScreen(game) {
  return showScreen(game, 'av-screen', (root, close, { onClose }) => {
    const card = el('div', 'av-card');
    card.append(el('p', 'pp-eyebrow', 'שתי דקות לפני ההרצאה'), el('h2', 'pp-title', 'איפה יושבים?'), el('p', 'pp-sub', 'ההנחיה הרשמית: חדר שקט, וקליטה טובה.'));
    const grid = el('div', 'av-places');
    const meter = (name, v) => {
      const row = el('span', 'av-meter');
      row.append(el('small', '', name));
      for (let i = 1; i <= 4; i++) row.append(el('i', i <= v ? 'on' : ''));
      return row;
    };
    const buttons = PLACES.map((p, k) => {
      const b = button('', 'av-place');
      b.dataset.id = p.id;
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'av-big', p.icon), el('b', '', p.title), el('small', '', p.line), meter('קליטה', p.net), meter('שקט', p.quiet));
      b.addEventListener('click', () => (fx.click(), close(p.id)));
      grid.append(b);
      return b;
    });
    onClose(numberKeys(() => buttons));
    card.append(grid);
    root.append(card);
  });
}

/**
 * A video call on the laptop. `others`: small tiles of more people. script({ say, ask, trouble, tag, figure }) runs it.
 */
export function videoCall(game, { person, title, others = [], me }, script) {
  return showScreen(game, 'av-screen av-call-screen', async (root, close, { onClose }) => {
    const { window: win, body } = browserWindow(root, `https://zoom.example/${title}`);
    win.classList.add('av-call-window');
    const call = el('div', 'av-call');
    const main = el('div', 'av-tile av-tile-main');
    const figure = createRoom(main, { look: person.look, crop: 'call' });
    onClose(() => figure.destroy());
    figure.pose('listen', { snap: true });
    main.append(el('span', 'av-tile-name', `${person.name} · ${person.title}`));
    const side = el('div', 'av-tiles');
    const mine = el('div', 'av-tile av-tile-me');
    mine.append(el('i', '', '🙂'), el('span', 'av-tile-name', me));
    side.append(mine);
    others.forEach(([letter, hue]) => {
      const t = el('div', 'av-tile');
      const face = el('i', 'av-letter', letter);
      face.style.background = `hsl(${hue} 38% 46%)`;
      t.append(face);
      side.append(t);
    });
    const talkBox = el('div', 'av-call-talk');
    const line = el('p', 'av-call-line', '');
    const zone = el('div', 'av-call-zone');
    talkBox.append(line, zone);
    call.append(main, side, talkBox);
    body.append(call);

    const type = async (text) => {
      figure.talk(true, 0.7);
      let skip = false;
      const onSkip = () => (skip = true);
      root.addEventListener('pointerdown', onSkip);
      for (let i = 1; i <= text.length && !skip; i += 2) {
        line.textContent = text.slice(0, i);
        await pause(26);
      }
      root.removeEventListener('pointerdown', onSkip);
      line.textContent = text;
      figure.talk(false);
    };
    const value = await script({
      figure,
      tag: (node) => zone.append(node),
      async say(text, { pose = 'listen', next = 'המשך ◂' } = {}) {
        figure.pose(pose);
        zone.innerHTML = '';
        await type(text);
        await click(zone, next);
        zone.innerHTML = '';
      },
      async ask(text, options, { pose = 'listen' } = {}) {
        figure.pose(pose);
        zone.innerHTML = '';
        await type(text);
        return pick(zone, options);
      },
      /** Something you forgot to take care of gets into the call. */
      async trouble({ icon, text }, again = 0) {
        zone.innerHTML = '';
        call.classList.add('shaken');
        fx.bad();
        const box = el('div', 'av-trouble');
        box.append(el('span', 'av-big', icon), el('p', '', Array.isArray(text) ? text[again] : text));
        zone.append(box);
        await click(box, 'סליחה. חזרתי', { act: 'sorry' });
        call.classList.remove('shaken');
        zone.innerHTML = '';
      },
    });
    close(value);
  });
}

/** The promise of confidentiality. Resolves to whether the player asked what may be told. */
export function secrecyForm(game, name) {
  return showScreen(game, 'av-screen', async (root, close) => {
    const card = el('div', 'av-card av-form');
    const paper = el('div', 'av-paper');
    paper.append(el('h2', '', SECRECY.title), el('p', '', SECRECY.text));
    const line = el('div', 'av-sign-line');
    line.append(el('small', '', 'חתימה'));
    paper.append(line);
    card.append(paper, el('p', 'av-small', SECRECY.note));
    root.append(card);
    let asked = false;
    if ((await pick(card, ['לחתום ✍️', 'רגע. מה מותר לספר אחר כך?'], { data: ['sign', 'ask'] })) === 1) {
      asked = true;
      card.append(el('p', 'av-answer', SECRECY.ask));
      await pick(card, ['ברור. לחתום ✍️'], { data: ['sign'] });
    }
    line.innerHTML = '<small>חתימה</small><svg viewBox="0 0 220 60" aria-hidden="true"><path d="M206 34 C186 4 176 58 160 30 C150 12 140 50 128 34 C118 20 110 46 96 32 C84 20 76 50 62 34 C52 24 40 44 14 28" /></svg>';
    line.title = name;
    fx.done();
    await pause(1300);
    close(asked);
  });
}

// ---------- Waiting: the calendar ----------

const WEEK = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

/** Days go by until the answer. Resolves to 'answer' or 'waiver'. The waiver is possible in the first seven days only. */
export function calendarWait(game, { title, day, waiver = true, who }) {
  return showScreen(game, 'av-screen', async (root, close) => {
    const card = el('div', 'av-card av-cal-card');
    const status = el('p', 'pp-sub', '');
    status.setAttribute('aria-live', 'polite');
    const grid = el('div', 'av-cal');
    for (const w of WEEK) grid.append(el('b', '', w));
    const cells = [];
    for (let i = 0; i < 28; i++) {
      const c = el('span', i % 7 > 4 ? 'off' : '');
      c.append(el('i', '', i === 0 ? '🗓️' : String(i)));
      grid.append(c);
      cells.push(c);
    }
    cells[0].classList.add('start');
    cells[0].title = 'יום המיון';
    card.append(el('p', 'pp-eyebrow', 'מחכים'), el('h2', 'pp-title', title), status, grid);
    const actions = el('div', 'pp-actions av-center');
    const quit = button('לחתום על ויתור', 'pp-btn secondary');
    quit.dataset.act = 'waiver';
    const skip = button('לקפוץ לתשובה ◂');
    skip.dataset.act = 'skip';
    actions.append(skip);
    if (waiver) actions.append(quit);
    card.append(actions);
    root.append(card);

    let asking = false;
    let jump = false;
    let done = false;
    skip.addEventListener('click', () => {
      fx.click();
      jump = true;
    });
    quit.addEventListener('click', async () => {
      if (asking || done) return;
      fx.click();
      asking = true;
      actions.hidden = true;
      const box = el('div', 'av-confirm');
      box.append(el('p', '', 'לוותר על המיון? זו החלטה לגיטימית לגמרי, והיא שלך.'));
      card.append(box);
      const k = await pick(box, ['כן, {חותם|חותמת}', 'לא. {ממשיך|ממשיכה} לחכות'].map((t) => gendered(t, who)), { data: ['waive', 'stay'] });
      box.remove();
      actions.hidden = false;
      asking = false;
      if (k === 0) {
        done = true;
        close('waiver');
      }
    });

    for (let d = 1; d <= day && !done; d++) {
      while (asking) await pause(120);
      if (done) return;
      cells[d - 1].classList.remove('on');
      cells[d - 1].classList.add('past');
      cells[d].classList.add('on');
      const last = d > 7;
      status.textContent = waiver ? (last ? `יום ${d}. השבוע של הוויתור עבר. מחכים.` : `יום ${d}. אפשר עדיין לוותר (עד 7 ימים, רשמי).`) : `יום ${d}. מחכים.`;
      if (last && waiver) quit.remove();
      if (!jump) {
        fx.tick();
        await pause(d % 7 > 4 ? 180 : 430);
      }
    }
    if (done) return;
    done = true;
    cells[day].classList.add('mail');
    cells[day].querySelector('i').textContent = '📩';
    status.textContent = `יום ${day}. הטלפון רטט.`;
    fx.notify();
    await pause(1300);
    close('answer');
  });
}

// ---------- The bag ----------

export function packBag(game, items, sub) {
  return showScreen(game, 'av-screen', (root, close) => {
    const card = el('div', 'av-card');
    card.append(el('p', 'pp-eyebrow', 'ערב לפני היום השני'), el('h2', 'pp-title', 'מה נכנס לתיק?'), el('p', 'pp-sub', sub));
    const grid = el('div', 'bag-grid av-bag');
    const packed = new Set();
    for (const item of items) {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'av-icon', item.icon), el('span', '', item.label));
      b.dataset.id = item.id;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        fx.click();
        if (packed.has(item.id)) packed.delete(item.id);
        else packed.add(item.id);
        const on = packed.has(item.id);
        b.classList.toggle('packed', on);
        b.setAttribute('aria-pressed', String(on));
        check.textContent = on ? '✓' : '';
      });
      grid.append(b);
    }
    const go = button('לסגור את התיק');
    go.addEventListener('click', () => (fx.click(), close([...packed])));
    const actions = el('div', 'pp-actions av-center');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
  });
}

// ---------- ★ Planning the interview ----------

/** Six subjects in an order: the first click opens the interview. Resolves to the ids in order. */
export function planScreen(game, start = []) {
  return showScreen(game, 'av-screen', (root, close, { onClose }) => {
    const card = el('div', 'av-card av-plan-card');
    card.append(
      el('p', 'av-sign', SIGN),
      el('h2', 'pp-title', 'התוכנית שלך לריאיון'),
      el('p', 'pp-sub', 'עוד רגע נכנס אדם שלא מכיר אותך. באיזה נושא פותחים, ומה משאירים לסוף? לוחצים על הכרטיסים לפי הסדר.'),
    );
    const order = [...start];
    const rail = el('div', 'av-rail');
    const deck = el('div', 'av-deck');
    const ends = el('div', 'av-rail-ends');
    ends.append(el('span', '', 'פותחים כאן'), el('span', '', 'ומגיעים לכאן בסוף'));
    const go = button('זו התוכנית');
    go.dataset.act = 'plan';
    const clear = button('לסדר מחדש', 'pp-btn secondary');
    clear.dataset.act = 'clear';

    const cardButton = (id, n) => {
      const t = topicCard(id);
      const b = button('', 'av-topic');
      b.dataset.id = id;
      b.append(el('span', 'mt-key', n), el('span', 'av-big', t.icon), el('b', '', t.label));
      return b;
    };
    let deckButtons = [];
    function draw() {
      rail.innerHTML = '';
      for (let i = 0; i < 6; i++) {
        const slot = el('div', 'av-slot');
        if (order[i]) {
          const b = cardButton(order[i], String(i + 1));
          b.title = 'להוציא מהתוכנית';
          b.addEventListener('click', () => {
            fx.click();
            order.splice(i, 1);
            draw();
          });
          slot.append(b);
        } else slot.append(el('i', '', String(i + 1)));
        if (i === order.length) slot.classList.add('next');
        rail.append(slot);
      }
      deck.innerHTML = '';
      deckButtons = TOPIC_CARDS.filter((t) => !order.includes(t.id)).map((t, k) => {
        const b = cardButton(t.id, String(k + 1));
        b.addEventListener('click', () => {
          fx.click();
          order.push(t.id);
          draw();
        });
        deck.append(b);
        return b;
      });
      if (!deckButtons.length) deck.append(el('p', 'av-small', 'התוכנית מלאה. לחיצה על כרטיס מוציאה אותו.'));
      go.disabled = order.length !== 6;
      clear.disabled = !order.length;
      if (!go.disabled) go.focus({ preventScroll: true });
    }
    onClose(numberKeys(() => deckButtons));
    go.addEventListener('click', () => (fx.click(), close([...order])));
    clear.addEventListener('click', () => {
      fx.click();
      order.length = 0;
      draw();
    });
    const actions = el('div', 'pp-actions av-center');
    actions.append(go, clear);
    card.append(rail, ends, deck, actions, el('p', 'av-small', 'התוכנית היא רק התחלה. אם הוא יגיד משהו מעניין, אפשר ללכת אחריו. (הכרטיסים הם של המשחק. לא ידוע אם במיון האמיתי נותנים זמן לתכנן.)'));
    root.append(card);
    draw();
  });
}

// ---------- ★ Fact, guess or prejudice ----------

/** Six sentences, built only from what the player really heard in this interview. */
export function buildSort(sim, story) {
  const heard = (id) => sim.opened.includes(id);
  const list = [];
  const told = sim.facts.filter((f) => f.id !== 'fun' && !f.id.startsWith('twist'));
  const prefer = ['work', 'school', 'home', 'friends', 'army'];
  told.sort((a, b) => prefer.indexOf(a.id) - prefer.indexOf(b.id));
  for (const f of (told.length > 3 ? shuffle(told) : told).slice(0, 2)) list.push({ id: f.id, text: f.text, pile: 'fact', why: 'שמעת את זה ממנו. זה גם כתוב במחברת.' });
  if (heard('fun')) list.push({ id: 'fun', text: story.topics.fun.fact, pile: 'fact', why: 'הוא סיפר את זה בעצמו: האימונים והמשמרות היו באותם ערבים.' });
  else if (sim.touched.includes('fun') && sim.touched.includes('work')) list.push({ id: 'fun', text: story.topics.fun.fact, pile: 'guess', why: 'הוא אמר רק שנמאס לו. את הקשר לעבודה השלמת בראש. הגיוני, אבל לא נשאל.' });
  else if (sim.touched.includes('fun')) list.push({ id: 'coach', text: 'הפסיק לשחק כדוריד כי לא הסתדר עם המאמן', pile: 'guess', why: 'הוא אמר רק שנמאס לו. למה? זו עוד שאלה שלא נשאלה.' });
  const guesses = shuffle(GUESSES);
  while (list.length < 4 && guesses.length) list.push({ ...guesses.pop(), pile: 'guess' });
  const fits = shuffle(BIASES.filter((b) => b.after && heard(b.after)));
  const any = shuffle(BIASES.filter((b) => !b.after));
  while (list.length < 6) list.push({ ...(fits.pop() ?? any.pop()), pile: 'bias' });
  return shuffle(list);
}

/** Resolves to { right, total, missed: [text] }. */
export function sortScreen(game, items, sim) {
  return showScreen(game, 'av-screen', async (root, close, { onClose }) => {
    const card = el('div', 'av-card av-sort');
    const count = el('p', 'pp-eyebrow', '');
    const book = bookButton(() => notebook(root, sim.lines, sim.facts));
    const head = el('div', 'av-sort-head');
    head.append(el('h2', 'pp-title', 'עובדה, השערה או דעה קדומה?'), book);
    const paper = el('div', 'av-sentence');
    const piles = el('div', 'av-piles');
    const why = el('div', 'av-why');
    why.setAttribute('aria-live', 'polite');
    card.append(el('p', 'av-sign', SIGN), head, count, paper, piles, why);
    root.append(card);
    const counts = { fact: 0, guess: 0, bias: 0 };
    let buttons = [];
    onClose(numberKeys(() => (root.querySelector('.av-notebook') ? [] : buttons)));
    let right = 0;
    const missed = [];
    for (const [i, item] of items.entries()) {
      count.textContent = `משפט ${i + 1} מתוך ${items.length}`;
      paper.className = 'av-sentence';
      void paper.offsetWidth;
      paper.classList.add('in');
      paper.textContent = item.text;
      why.innerHTML = '';
      why.append(el('p', 'av-small', 'לא בטוחים שהוא אמר את זה? המחברת פתוחה.'));
      root.scrollTo({ top: 0 });
      expose(item.pile);
      const chosen = await new Promise((resolve) => {
        piles.innerHTML = '';
        buttons = PILES.map((p, k) => {
          const b = button('', `av-pile ${p.id}`);
          b.dataset.pile = p.id;
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'av-big', p.icon), el('b', '', p.label), el('small', '', p.sub), el('em', '', counts[p.id] ? `${counts[p.id]} בערימה` : ''));
          b.addEventListener('click', () => (fx.click(), resolve(p.id)));
          piles.append(b);
          return b;
        });
      });
      const ok = chosen === item.pile;
      if (ok) right++;
      else missed.push(item.text);
      counts[item.pile]++;
      const answered = [...buttons];
      buttons = [];
      for (const b of answered) {
        b.disabled = true;
        if (b.dataset.pile === item.pile) b.classList.add('good');
        else if (b.dataset.pile === chosen) b.classList.add('bad');
      }
      fx[ok ? 'ok' : 'bad']();
      expose(null);
      why.innerHTML = '';
      const pileName = PILES.find((p) => p.id === item.pile).label;
      why.append(el('p', ok ? 'av-right' : 'av-wrong', ok ? `נכון. ${pileName}.` : `זו ${pileName}.`), el('p', '', item.why));
      requestAnimationFrame(() => why.scrollIntoView({ block: 'nearest' }));
      await click(why, i === items.length - 1 ? 'להערכה שלך ◂' : 'המשפט הבא ◂', { act: 'next-sentence' });
    }
    close({ right, total: items.length, missed });
  });
}

// ---------- ★ The assessment ----------

export function buildReasons(sim) {
  const facts = shuffle(sim.facts).slice(0, 5).map((f) => ({ ...f, kind: 'fact' }));
  const heard = (id) => !id || sim.opened.includes(id);
  const biases = BIASES.filter((b) => heard(b.after));
  const best = [...shuffle(biases.filter((b) => b.after)), ...shuffle(biases.filter((b) => !b.after))].slice(0, 2).map((b) => ({ ...b, kind: 'bias' }));
  return shuffle([...facts, ...best, { ...shuffle(GUESSES)[0], kind: 'guess' }, { ...shuffle(UNSAID)[0], kind: 'unsaid' }]);
}

/**
 * Is he fit for combat? Any answer is fine: the game checks what it leans on. One reason that was never heard can be
 * replaced, once. Resolves to { verdict, reasons, good, bad, fixed, lied }.
 */
export function judgeScreen(game, reasons, sim, who) {
  return showScreen(game, 'av-screen', async (root, close, { onClose }) => {
    const card = el('div', 'av-card av-judge');
    const book = bookButton(() => notebook(root, sim.lines, sim.facts));
    const head = el('div', 'av-sort-head');
    head.append(el('h2', 'pp-title', 'ליאור מתאים ללוחמה?'), book);
    card.append(el('p', 'av-sign', SIGN), head);
    const intro = el('p', 'pp-sub', 'אין כאן תשובה אחת נכונה. בודקים על מה היא נשענת: צריך לצרף שלושה נימוקים.');
    const source = el('p', 'av-source-line');
    source.append(label('prep', '12.2026'), el('span', '', 'ששואלים את זה בסוף הסימולציה, כתוב רק באתר מכון נועם. הנימוקים והבדיקה הם של המשחק.'));
    card.append(intro, source);
    const verdicts = el('div', 'av-verdicts');
    let verdict = null;
    const picked = [];
    const go = button('להגיש');
    go.dataset.act = 'submit';
    const refresh = () => {
      for (const b of verdicts.children) {
        b.classList.toggle('on', b.dataset.id === verdict);
        b.setAttribute('aria-pressed', String(b.dataset.id === verdict));
      }
      for (const b of list.children) {
        const k = picked.indexOf(b.dataset.id);
        b.classList.toggle('on', k >= 0);
        b.setAttribute('aria-pressed', String(k >= 0));
        b.querySelector('.mt-key').textContent = k >= 0 ? '✓' : '';
      }
      tray.textContent = `נימוקים: ${picked.length} מתוך 3`;
      go.disabled = !verdict || picked.length !== 3;
    };
    for (const v of VERDICTS) {
      const b = button('', 'av-verdict');
      b.dataset.id = v.id;
      b.append(el('b', '', v.label), el('small', '', v.sub));
      b.addEventListener('click', () => {
        fx.click();
        verdict = v.id;
        refresh();
      });
      verdicts.append(b);
    }
    const tray = el('p', 'av-tray', '');
    const list = el('div', 'av-reasons');
    for (const r of reasons) {
      const b = button('', 'av-reason');
      b.dataset.id = r.id;
      b.dataset.kind = import.meta.env.DEV ? r.kind : '';
      b.append(el('span', 'mt-key', ''), el('span', '', r.text));
      b.addEventListener('click', () => {
        fx.click();
        const k = picked.indexOf(r.id);
        if (k >= 0) picked.splice(k, 1);
        else {
          if (picked.length === 3) picked.shift();
          picked.push(r.id);
        }
        refresh();
      });
      list.append(b);
    }
    const actions = el('div', 'pp-actions av-center');
    actions.append(go);
    card.append(verdicts, tray, list, actions);
    root.append(card);
    onClose(() => expose(null));
    refresh();

    let fixed = false;
    for (;;) {
      await new Promise((resolve) => go.addEventListener('click', resolve, { once: true }));
      fx.click();
      const chosen = picked.map((id) => reasons.find((r) => r.id === id));
      const weak = chosen.find((r) => r.kind !== 'fact');
      if (!weak) return close({ verdict, reasons: chosen, good: true, bad: null, fixed, lied: false });
      actions.hidden = true;
      card.classList.add('asked');
      const box = el('div', 'av-tamar');
      const text = el('p');
      text.append(el('b', '', `${TAMAR.name}, קצינת המיון (דמות של המשחק): `), `״${weak.text}. איפה שמעת את זה?״`);
      box.append(text);
      card.append(box);
      const show = () => requestAnimationFrame(() => box.scrollIntoView({ block: 'end' }));
      show();
      if (fixed) {
        // The second time there is nothing left to replace.
        box.append(el('p', '', weak.why));
        show();
        await click(box, 'המשך ◂', { act: 'judged' });
        return close({ verdict, reasons: chosen, good: false, bad: weak, fixed, lied: false });
      }
      const k = await pick(box, ['הוא אמר לי את זה', 'לא שמעתי את זה. {מחליף|מחליפה} נימוק'].map((t) => gendered(t, who)), { data: ['claim', 'replace'] });
      if (k === 0) {
        box.append(el('p', '', `״זה לא כתוב במחברת שלך.״ ${weak.why}`));
        show();
        await click(box, 'המשך ◂', { act: 'judged' });
        return close({ verdict, reasons: chosen, good: false, bad: weak, fixed, lied: true });
      }
      fixed = true;
      box.remove();
      card.classList.remove('asked');
      picked.splice(picked.indexOf(weak.id), 1);
      list.querySelector(`[data-id="${weak.id}"]`).disabled = true;
      intro.textContent = 'טוב שאמרת. החלפה אחת. הפעם רק דברים ששמעת.';
      intro.classList.add('av-answer');
      root.scrollTo({ top: 0 });
      actions.hidden = false;
      refresh();
    }
  });
}

// ---------- The quiet call ----------

/** One call at the casualty centre. No score, no clock, and it can be left at any moment. */
export function quietCall(game, who) {
  return showScreen(game, 'av-screen av-quiet-call', async (root, close) => {
    const card = el('div', 'av-card av-callcard');
    const leave = button('לסיים את השיחה', 'av-book');
    leave.dataset.act = 'hang';
    const head = el('div', 'av-sort-head');
    head.append(el('p', 'pp-eyebrow', 'שיחת טלפון אחת · בלי ניקוד ובלי שעון'), leave);
    const talk = el('div', 'av-talk');
    const zone = el('div', 'av-call-zone');
    const about = el('p', 'av-source-line');
    about.append(label('official', '07.2025'), el('span', '', 'מש״קי נפגעים אינם מודיעים למשפחות על פצועים או חללים. למוקד מתקשרים פצועים, נכי צה״ל ומשפחות.'));
    card.append(head, art('casualty'), el('p', 'av-small', CALL.who), talk, zone, about);
    root.append(card);
    let left = false;
    leave.addEventListener('click', () => {
      fx.click();
      left = true;
      close('left');
    });
    let k = 0;
    for (const line of CALL.lines) {
      const text = gendered(Array.isArray(line.say) ? line.say[k] : line.say, who);
      await pause(700);
      if (left) return;
      talk.append(el('p', 'av-them', text));
      talk.scrollTop = talk.scrollHeight;
      await pause(500);
      if (left) return;
      const options = line.choices.map((c) => gendered(c, who));
      k = await pick(zone, options);
      talk.append(el('p', 'av-us', options[k]));
      talk.scrollTop = talk.scrollHeight;
    }
    leave.remove();
    zone.append(el('p', 'av-answer', CALL.end));
    await click(zone, 'לחזור לשלושת המערכים', { act: 'call-end' });
    close('done');
  });
}
