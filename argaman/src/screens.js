import { showScreen, browserWindow, el, button } from '../../pilot-path/shared/screens.js';
import { rankList } from '../../pilot-path/shared/test-day.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { SEARCH_ACTIONS, CONFERENCE, UNITS, AREAS, SORT_ITEMS, RULES, areaName } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DEV = import.meta.env.DEV;

const TAG_CLASS = { רשמי: 'off', עדות: 'tes', שמועה: 'rum', 'של המשחק': 'game' };

/** A small label chip: רשמי / עדות / שמועה / של המשחק. */
export function tag(label, text) {
  const chip = el('span', `ag-tag ${TAG_CLASS[label] ?? 'game'}`, label);
  if (!text) return chip;
  const row = el('p', 'ag-tagline');
  row.append(chip, el('span', '', text));
  return row;
}

/** Number keys 1..n click the n-th of `getButtons()` (a fixed mapping); returns the cleanup. */
function numberKeys(getButtons) {
  const onKey = (e) => {
    if (e.repeat) return;
    const n = Number(e.key);
    if (!(n >= 1)) return;
    const b = getButtons()[n - 1];
    if (b && !b.disabled && b.isConnected) {
      e.preventDefault();
      b.click();
    }
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** A line that types itself into `speechEl`; a new line cancels the one still typing. */
function makeSpeaker(whoEl, speechEl) {
  let token = 0;
  return async (line, speaker) => {
    const mine = ++token;
    whoEl.textContent = speaker;
    speechEl.textContent = '';
    for (let i = 2; i <= line.length + 1; i += 2) {
      if (mine !== token) return;
      speechEl.textContent = line.slice(0, i);
      if (i % 4 === 0) fx.key?.();
      await wait(16);
    }
  };
}

const clickOnce = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));

// ---------------------------------------------------------------------------------------------------------------
// Task 1: "מה זה בכלל?" One evening, three actions, a notebook with labels.
// ---------------------------------------------------------------------------------------------------------------

async function showView(view, data) {
  view.innerHTML = '';
  view.classList.remove('ag-view-empty');
  const box = el('div', `ag-v ag-v-${data.kind}`);
  view.append(box);
  if (data.kind === 'results') {
    box.append(el('p', 'ag-v-title', data.title));
    for (const item of data.items) {
      await wait(260);
      const r = el('div', 'ag-result');
      r.append(el('b', '', item.title), el('small', '', item.meta));
      if (item.answer) r.append(el('p', 'ag-result-answer', `תשובה: ${item.answer}`));
      box.append(r);
      fx.tick?.();
    }
  } else if (data.kind === 'page') {
    const top = el('div', 'ag-page-top');
    top.append(el('small', '', 'מתגייסים · תפקידים'), el('b', '', data.title));
    box.append(top);
    const dl = el('dl', 'ag-page-rows');
    box.append(dl);
    for (const [k, v] of data.rows) {
      await wait(220);
      dl.append(el('dt', '', k), el('dd', '', v));
    }
  } else if (data.kind === 'call') {
    box.append(el('p', 'ag-v-title', '📞 שיחה יוצאת · 00:00'));
    let sec = 0;
    for (const [who, line] of data.lines) {
      await wait(520);
      sec += 6;
      box.firstChild.textContent = `📞 בשיחה · 00:${String(sec).padStart(2, '0')}`;
      const p = el('p', `ag-line${who === 'אני' ? ' me' : ''}`);
      p.append(el('b', '', `${who}: `), el('span', '', line));
      box.append(p);
    }
  } else if (data.kind === 'chat') {
    box.append(el('p', 'ag-v-title', '💬 נועם'));
    for (const [who, line] of data.lines) {
      await wait(560);
      box.append(el('p', `ag-bubble${who === 'אני' ? ' me' : ''}`, line));
      fx.tick?.();
    }
  }
  if (data.foot) box.append(el('p', 'ag-foot', data.foot));
  view.scrollTop = 0;
}

/** Resolves to { used: [ids], notes, clarity, facts, rumours }. */
export function infoSearch(game) {
  return showScreen(game, 'mt-screen ag-screen', async (root, close, { onClose }) => {
    const { body } = browserWindow(root, 'ערב אחד · מה זה מיזם ארגמן?');
    const page = el('div', 'ag-search');
    const left = el('b', 'ag-left', '');
    const head = el('div', 'ag-search-head');
    head.append(
      el('p', 'pp-eyebrow', 'משימה 1 · בירור מידע'),
      el('h2', 'pp-title', 'מה זה בכלל?'),
      el('p', 'pp-sub', `יש לך ערב אחד ו־${RULES.actions} פעולות (מתוך 4). כל ממצא נכנס לפנקס עם תווית: רשמי, עדות או שמועה.`),
      left,
    );
    const actions = el('div', 'ag-actions');
    const view = el('div', 'ag-view ag-view-empty', 'בחר/י פעולה. (המקשים 1–4)');
    const pad = el('aside', 'ag-pad');
    const padList = el('ul', 'ag-pad-list');
    const padEmpty = el('li', 'ag-pad-empty', 'עוד ריק.');
    padList.append(padEmpty);
    pad.append(el('b', 'ag-pad-title', '📓 הפנקס'), padList);
    const main = el('div', 'ag-search-main');
    main.append(actions, view);
    const grid = el('div', 'ag-search-grid');
    grid.append(main, pad);
    const done = button('לסגור את המחשב בלי לחפש', 'pp-btn secondary');
    const row = el('div', 'pp-actions');
    row.append(done);
    page.append(head, grid, row);
    body.append(page);

    const used = [];
    const notes = [];
    let busy = false;
    const buttons = SEARCH_ACTIONS.map((a, k) => {
      const b = button('', 'mt-choice kh-wide ag-act');
      b.dataset.id = a.id;
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'ag-act-icon', a.icon), el('span', 'mt-text', a.label));
      b.addEventListener('click', () => use(a));
      actions.append(b);
      return b;
    });
    const refresh = () => {
      const n = RULES.actions - used.length;
      left.textContent = n > 1 ? `נשארו ${n} פעולות הערב` : n === 1 ? 'נשארה פעולה אחת הערב' : 'נגמר הערב. מחר יום חדש.';
      for (const b of buttons) {
        b.disabled = busy || used.includes(b.dataset.id) || n <= 0;
        b.classList.toggle('packed', used.includes(b.dataset.id));
      }
      done.disabled = busy;
      if (used.length) done.textContent = n > 0 ? 'מספיק, לסגור את המחשב' : 'לסגור את המחשב';
      if (n <= 0) done.className = 'pp-btn';
    };
    const addNote = (n) => {
      padEmpty.remove();
      const li = el('li', 'ag-note');
      li.append(tag(n.tag), el('span', '', n.text));
      padList.append(li);
      fx.click();
    };
    async function use(a) {
      if (busy || used.includes(a.id) || used.length >= RULES.actions) return;
      busy = true;
      used.push(a.id);
      fx.click();
      refresh();
      await showView(view, a.view);
      for (const n of a.notes) {
        await wait(300);
        notes.push(n);
        addNote(n);
      }
      busy = false;
      refresh();
      (used.length >= RULES.actions ? done : buttons.find((b) => !b.disabled) ?? done).focus();
    }
    refresh();
    const offKeys = numberKeys(() => (busy ? [] : buttons));
    onClose(offKeys);
    buttons[0].focus();
    await clickOnce(done);
    offKeys();

    const facts = notes.filter((n) => n.value > 0).length;
    const rumours = notes.filter((n) => n.value < 0).length;
    const clarity = notes.reduce((s, n) => s + n.value, 0);
    page.innerHTML = '';
    const sum = el('div', 'mt-login ag-summary');
    sum.append(
      el('div', `mt-logo ${clarity >= RULES.clarityFull ? 'good' : ''}`, clarity >= RULES.clarityFull ? '✓' : '?'),
      el('h2', 'pp-title', 'מה יודעים עכשיו'),
      el('p', 'pp-sub', `בפנקס: ${facts} עובדות (רשמי או עדות) · ${rumours} שמועות`),
      el('p', 'ag-big', `ציון בהירות: ${clarity}`),
      tag('של המשחק', 'ציון הבהירות הוא עובדות פחות שמועות. הוא ישפיע על הריאיון.'),
    );
    const go = button('המשך');
    sum.append(go);
    page.append(sum);
    go.focus();
    await clickOnce(go);
    close({ used, notes, clarity, facts, rumours });
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The decision: the personal area on the phone, the waiver deadline and the poll.
// ---------------------------------------------------------------------------------------------------------------

/** Resolves to { choice: 'stay' | 'waive', asked }. */
export function decidePanel(game, { deadline }) {
  return showScreen(game, 'ag-phone-screen', async (root, close, { onClose }) => {
    const phone = el('div', 'ag-phone');
    const head = el('div', 'ag-phone-head');
    head.append(el('b', '', 'האזור האישי · מתגייסים'), el('small', '', 'המחשה של המשחק'));
    const card = el('div', 'ag-status');
    const rows = [
      ['סטטוס', 'שובצת למיזם ארגמן בזרוע היבשה'],
      ['תפקיד', 'ייקבע במיון'],
      ['אפשר לוותר עד', deadline],
    ];
    for (const [k, v] of rows) {
      const r = el('div', 'ag-status-row');
      r.append(el('small', '', k), el('b', '', v));
      card.append(r);
    }
    const clock = el('p', 'ag-countdown', '');
    card.append(clock);
    card.append(tag('עדות', 'בעדויות 2021–2022: "אפשרות לוותר", ופעם אחת "עד ל5.4", כשבוע אחרי מועד הפוסט. התאריך והספירה כאן של המשחק.'));
    const ask = el('div', 'ag-phone-body');
    phone.append(head, card, ask);
    root.append(phone);

    // A countdown of about five days (the game's own), ticking.
    let left = 5 * 86400 + 6 * 3600 + 12 * 60 + 33;
    const tick = () => {
      const d = Math.floor(left / 86400);
      const h = String(Math.floor((left % 86400) / 3600)).padStart(2, '0');
      const m = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
      const s = String(left % 60).padStart(2, '0');
      clock.textContent = `⏳ נשארו ${d} ימים · ${h}:${m}:${s}`;
      left--;
    };
    tick();
    const timer = setInterval(tick, 1000);
    onClose(() => clearInterval(timer));

    let asked = false;
    for (;;) {
      ask.innerHTML = '';
      ask.append(el('p', 'ag-q', 'מה עושים עם השיבוץ?'));
      const options = [
        { id: 'stay', text: 'לא לוותר וללכת למיון' },
        { id: 'waive', text: 'לוותר על השיבוץ' },
        ...(asked ? [] : [{ id: 'ask', text: 'לשאול חברים קודם' }]),
      ];
      const list = el('div', 'kh-list');
      const btns = options.map((o, k) => {
        const b = button('', 'mt-choice kh-wide');
        b.dataset.id = o.id;
        b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', o.text));
        list.append(b);
        return b;
      });
      ask.append(list);
      btns[0].focus();
      const off = numberKeys(() => btns);
      const pick = await new Promise((r) => btns.forEach((b) => b.addEventListener('click', () => (fx.click(), r(b.dataset.id)))));
      off();
      if (pick === 'stay') {
        close({ choice: 'stay', asked });
        return;
      }
      if (pick === 'ask') {
        asked = true;
        await poll(ask);
        continue;
      }
      // Waive: one more look.
      ask.innerHTML = '';
      ask.append(el('p', 'ag-q', 'לוותר על השיבוץ לארגמן? לאן משובצים אחרי ויתור לא פורסם.'));
      const sure = el('div', 'kh-list');
      const yes = button('', 'mt-choice kh-wide');
      yes.append(el('span', 'mt-key', '1'), el('span', 'mt-text', 'כן, לוותר'));
      const no = button('', 'mt-choice kh-wide');
      no.append(el('span', 'mt-key', '2'), el('span', 'mt-text', 'לא, לחזור'));
      sure.append(yes, no);
      ask.append(sure);
      no.focus();
      const off2 = numberKeys(() => [yes, no]);
      const really = await new Promise((r) => {
        yes.addEventListener('click', () => (fx.click(), r(true)));
        no.addEventListener('click', () => (fx.click(), r(false)));
      });
      off2();
      if (really) {
        close({ choice: 'waive', asked });
        return;
      }
    }
  });
}

/** The friends' group poll: the real numbers of a 2021 poll, filling in. */
async function poll(parent) {
  parent.innerHTML = '';
  const box = el('div', 'ag-poll');
  box.append(el('p', 'ag-bubble', 'סקר בקבוצה: "שובצתי לארגמן בלי תפקיד. לוותר?"'));
  const bars = [
    ['לוותר', 69],
    ['לא לוותר', 71],
  ].map(([label, n]) => {
    const row = el('div', 'ag-poll-row');
    const fill = el('i');
    const track = el('span', 'ag-poll-track');
    track.append(fill);
    const count = el('b', '', '0');
    row.append(el('small', '', label), track, count);
    box.append(row);
    return { fill, count, n };
  });
  box.append(tag('עדות', 'אלה התוצאות של סקר אמיתי על אותה שאלה (askp, 12.10.2021). הקבוצה של המשחק.'));
  const back = button('חזרה להחלטה');
  box.append(back);
  parent.append(box);
  for (let t = 1; t <= 12; t++) {
    await wait(70);
    for (const b of bars) {
      const v = Math.round((b.n * t) / 12);
      b.count.textContent = String(v);
      b.fill.style.width = `${(v / 140) * 100}%`;
    }
  }
  back.focus();
  await clickOnce(back);
}

// ---------------------------------------------------------------------------------------------------------------
// The exposure conference in a hall.
// ---------------------------------------------------------------------------------------------------------------

/** Resolves to { asked: [question index] }. */
export function conferenceHall(game) {
  return showScreen(game, 'ag-hall-screen', async (root, close, { onClose }) => {
    const hall = el('div', 'ag-hall');
    const top = el('div', 'ag-hall-top');
    top.append(el('span', 'kh-place', 'יום המיון · אולם הכנס · 09:00'), tag('של המשחק', 'האולם, השעה והנציגים'));
    const board = el('div', 'ag-board');
    const presenter = el('div', 'ag-presenter');
    const speech = el('p', 'ag-speech', '');
    const who = el('b', '', 'נציגת היחידות');
    const talk = el('div', 'ag-talk');
    talk.append(who, speech);
    presenter.append(el('span', 'ag-avatar', '👩‍💼'), talk);
    const actions = el('div', 'ag-hall-actions');
    hall.append(top, board, presenter, actions, el('div', 'ag-seats'));
    root.append(hall);
    let offKeys = () => {};
    onClose(() => offKeys());

    const speak = makeSpeaker(who, speech);
    const say = (line, speaker = 'נציגת היחידות') => speak(line, speaker);
    const next = async (label = 'המשך') => {
      actions.innerHTML = '';
      const b = button(label);
      actions.append(b);
      b.focus();
      await clickOnce(b);
      actions.innerHTML = '';
    };

    // 1. Opening.
    board.innerHTML = '';
    const slide = el('div', 'ag-slide');
    slide.append(el('small', '', 'כנס חשיפה'), el('h2', '', 'היחידות המיוחדות בזרוע היבשה'), el('p', '', 'תומכי לחימה · פלגת ארגמן'));
    board.append(slide);
    for (const line of CONFERENCE.intro) {
      await say(line);
      await wait(350);
    }
    actions.append(tag('רשמי', 'בכנס מקבלים "הסברים על היחידה, על המקצועות השונים, אופי השירות והתנאים". הנוסח של הנציגים של המשחק.'));
    await wait(200);
    const b1 = button('המשך');
    actions.append(b1);
    b1.focus();
    await clickOnce(b1);
    actions.innerHTML = '';

    // 2. The units introduce themselves.
    board.innerHTML = '';
    board.append(el('p', 'ag-board-title', 'היחידות (לחצו על כל כרטיס, או 1–6)'));
    const grid = el('div', 'ag-units');
    board.append(grid);
    const seen = new Set();
    const go = button('המשך');
    go.disabled = true;
    const unitButtons = UNITS.map((u) => {
      const card = button('', 'ag-unit');
      card.append(el('span', 'ag-unit-mark', u.mark), el('b', '', u.name), el('small', 'ag-unit-sub', u.sub || 'זרוע היבשה'));
      card.addEventListener('click', async () => {
        if (seen.has(u.id)) return;
        fx.click();
        seen.add(u.id);
        card.classList.add('open');
        card.append(el('small', 'ag-unit-ok', '✓ הציגו את עצמם'));
        go.disabled = seen.size < UNITS.length;
        if (!go.disabled) go.focus();
        await say(`"שלום לכולם, אנחנו מ${u.name}. בריאיון נשמח לשמוע עליכם."`, `נציג/ה · ${u.name}`);
      });
      grid.append(card);
      return card;
    });
    say('"כל נציג יציג את היחידה שלו. בואו נכיר."');
    actions.append(tag('רשמי', 'היחידות לפי דף התפקיד: קומנדו (דובדבן, מגלן ואגוז), יהל״ם, אגד 214 (מורן) והיחידה הרב־ממדית. שישה כרטיסים נפרדים, ומה שהנציגים אומרים: של המשחק.'), go);
    offKeys = numberKeys(() => unitButtons);
    unitButtons[0].focus();
    await clickOnce(go);
    offKeys();
    actions.innerHTML = '';

    // 3. The five areas.
    board.innerHTML = '';
    board.append(el('p', 'ag-board-title', 'חמישה עולמות של תפקידים'));
    const areas = el('div', 'ag-areas');
    for (const a of AREAS) {
      const t = el('div', 'ag-area');
      t.append(el('span', 'ag-area-icon', a.icon), el('b', '', a.name));
      areas.append(t);
    }
    board.append(areas);
    await say(CONFERENCE.areasLine);
    actions.append(tag('רשמי', '"מגוון תפקידים בעולמות תקשוב, בטיפול בכוח אדם לוחם, בלוגיסטיקה, בהסעדה ובמנהלה".'));
    await next();

    // 4. Questions from the audience.
    const asked = [];
    for (;;) {
      await say('"שאלות?"');
      const left = CONFERENCE.qa.map((x, k) => ({ ...x, k })).filter((x) => !asked.includes(x.k));
      const list = el('div', 'kh-list ag-qa');
      const opts = [...left.map((x) => ({ text: x.q, k: x.k })), { text: asked.length ? 'אין לי עוד שאלות' : 'אין לי שאלות', k: -1 }];
      const btns = opts.map((o, i) => {
        const b = button('', 'mt-choice kh-wide');
        b.append(el('span', 'mt-key', String(i + 1)), el('span', 'mt-text', o.text));
        list.append(b);
        return b;
      });
      actions.append(list);
      btns[0].focus();
      offKeys = numberKeys(() => btns);
      const pick = await new Promise((r) => btns.forEach((b, i) => b.addEventListener('click', () => (fx.click(), r(opts[i].k)))));
      offKeys();
      actions.innerHTML = '';
      if (pick < 0) break;
      asked.push(pick);
      const item = CONFERENCE.qa[pick];
      await say(`(שואל/ת: "${item.q}")`, 'אני');
      await wait(300);
      await say(`"${item.a}"`);
      actions.append(tag('רשמי', item.tag));
      await wait(250);
      if (asked.length >= CONFERENCE.qa.length) {
        await next();
        break;
      }
      await next('עוד שאלה');
    }
    await say('"תודה. עכשיו הפסקה קצרה, ואחריה השאלון."');
    await wait(500);
    close({ asked });
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Task 2: "מה שמעתי בכנס" – sort everyday tasks into the five areas.
// ---------------------------------------------------------------------------------------------------------------

/** Resolves to { right, total, byArea: { areaId: 0..1 }, placed: { itemId: areaId } }. */
export function sortToAreas(game) {
  return showScreen(game, 'ag-hall-screen', async (root, close, { onClose }) => {
    const card = el('div', 'ag-card ag-sort');
    card.append(
      el('p', 'pp-eyebrow', 'אחרי הכנס · משימה 2'),
      el('h2', 'pp-title', 'מה שמעתי בכנס'),
      el('p', 'pp-sub', 'לכל משימה יומיומית: לאיזה עולם היא שייכת? לוחצים על משימה ואז על תחום, או המקשים 1–5 למשימה המסומנת.'),
      tag('של המשחק', 'דוגמאות המשימות והציון של המשחק. חמשת התחומים רשמיים.'),
    );
    const pool = el('div', 'ag-pool');
    const bins = el('div', 'ag-bins');
    const status = el('p', 'ag-sort-status', '');
    const check = button('בדיקה');
    check.disabled = true;
    const row = el('div', 'pp-actions');
    row.append(check);
    card.append(pool, bins, status, row);
    root.append(card);

    const items = [...SORT_ITEMS].sort(() => Math.random() - 0.5);
    const placed = {};
    let selected = null;
    let locked = false;
    const chips = {};
    for (const it of items) {
      const c = button(it.text, 'ag-chip');
      c.dataset.id = it.id;
      c.addEventListener('click', () => {
        if (locked) return;
        fx.click();
        if (placed[it.id]) delete placed[it.id];
        selected = it.id;
        render();
      });
      chips[it.id] = c;
    }
    const binEls = AREAS.map((a, k) => {
      const b = el('div', 'ag-bin');
      b.dataset.area = a.id;
      const headBtn = button('', 'ag-bin-head');
      headBtn.dataset.area = a.id;
      headBtn.append(el('span', 'mt-key', String(k + 1)), el('span', 'ag-area-icon', a.icon), el('b', '', a.name));
      headBtn.addEventListener('click', () => drop(a.id));
      const list = el('div', 'ag-bin-list');
      b.append(headBtn, list);
      bins.append(b);
      return { area: a.id, b, headBtn, list };
    });
    function drop(areaId) {
      if (locked || !selected) return;
      fx.click();
      placed[selected] = areaId;
      selected = items.find((it) => !placed[it.id])?.id ?? null;
      render();
    }
    function render() {
      pool.innerHTML = '';
      for (const it of items) if (!placed[it.id]) pool.append(chips[it.id]);
      for (const bin of binEls) {
        bin.list.innerHTML = '';
        for (const it of items) if (placed[it.id] === bin.area) bin.list.append(chips[it.id]);
        bin.headBtn.disabled = locked || !selected;
      }
      for (const it of items) chips[it.id].classList.toggle('on', it.id === selected);
      const n = Object.keys(placed).length;
      status.textContent = selected ? `המשימה המסומנת: "${SORT_ITEMS.find((x) => x.id === selected).text}" · ${n}/${items.length}` : `${n}/${items.length} משויכות`;
      check.disabled = locked || n < items.length;
      if (DEV) window.__testAnswer = selected ? SORT_ITEMS.find((x) => x.id === selected).area : null;
      if (!check.disabled) check.focus();
    }
    selected = items[0].id;
    render();
    const offKeys = numberKeys(() => (locked ? [] : binEls.map((x) => x.headBtn)));
    onClose(() => {
      offKeys();
      if (DEV) window.__testAnswer = null;
    });
    await clickOnce(check);
    locked = true;
    offKeys();
    if (DEV) window.__testAnswer = null;

    let right = 0;
    const byArea = {};
    for (const a of AREAS) byArea[a.id] = 0;
    for (const it of SORT_ITEMS) {
      const ok = placed[it.id] === it.area;
      const c = chips[it.id];
      c.disabled = true;
      c.classList.remove('on');
      c.classList.add(ok ? 'good' : 'bad');
      if (ok) {
        right++;
        byArea[it.area] += 1;
      } else c.append(el('small', 'ag-fix', ` → ${areaName(it.area)}`));
    }
    for (const a of AREAS) byArea[a.id] /= SORT_ITEMS.filter((x) => x.area === a.id).length;
    fx[right >= 8 ? 'done' : 'click']?.();
    status.textContent = `${right} מתוך ${SORT_ITEMS.length} במקום (ציון של המשחק).`;
    row.innerHTML = '';
    const go = button('המשך');
    row.append(go);
    go.focus();
    await clickOnce(go);
    close({ right, total: SORT_ITEMS.length, byArea, placed });
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The ranking: the areas, then the units.
// ---------------------------------------------------------------------------------------------------------------

/** Resolves to { areas: [ids], units: [ids] }. */
export function rankingScreen(game) {
  return showScreen(game, 'mt-screen ag-screen', async (root, close, { onClose }) => {
    const { body } = browserWindow(root, 'טאבלט באולם · דירוג תפקידים ויחידות');
    const holder = el('div', 'mt-stage');
    body.append(holder);
    // Number keys pick the n-th item of the list on screen; Enter sends when it is ready.
    const onKey = (e) => {
      if (e.repeat) return;
      const box = holder.querySelector('.td-rank');
      if (!box) return;
      if (e.key === 'Enter') {
        // Enter sends a finished list (and doesn't also "click" the item that has the focus).
        e.preventDefault();
        const send = box.querySelector('.pp-actions .pp-btn:not(.secondary)');
        if (send && !send.disabled) send.click();
        return;
      }
      const n = Number(e.key);
      const list = [...box.querySelectorAll('.kh-list .mt-choice')];
      if (n >= 1 && n <= list.length) {
        e.preventDefault();
        list[n - 1].click();
      }
    };
    document.addEventListener('keydown', onKey);
    onClose(() => document.removeEventListener('keydown', onKey));

    holder.append(tag('רשמי', '"תתבקשו... לדרג את התפקידים ואת היחידות בהם תוכלו להשתבץ".'));
    const areas = await rankList(holder, {
      title: 'דירוג 1 מתוך 2 · התחומים',
      note: 'לוחצים לפי הסדר (או 1–5): הראשון הוא הכי רוצה. אפשר לסדר מחדש.',
      items: AREAS.map((a) => ({ id: a.id, label: `${a.icon} ${a.name}` })),
      confirm: 'הלאה ליחידות',
    });
    const units = await rankList(holder, {
      title: 'דירוג 2 מתוך 2 · היחידות',
      note: 'לוחצים לפי הסדר (או 1–6). שש יחידות נפרדות בדירוג: פירוט של המשחק.',
      items: UNITS.map((u) => ({ id: u.id, label: u.name, sub: u.sub || undefined })),
      confirm: 'שליחת הדירוג',
    });
    holder.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', 'הדירוג נשלח'), el('p', 'pp-sub', '"תודה. עכשיו מחכים לריאיון."'));
    holder.append(end);
    await wait(1300);
    close({ areas, units });
  });
}
