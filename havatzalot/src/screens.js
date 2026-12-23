import { showScreen, browserWindow, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { rankList } from '../../pilot-path/shared/test-day.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { GATE_ROWS, REASONS, TIMELINE, PROGRAMS, WHISPERS, MOTIVATION, DYN_INTRO, DYN_CARDS, DYN_NEW_CARD, KINDS, DYNAMICS } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const dev = import.meta.env.DEV;

/** A small label: רשמי / אתר הכנה / של המשחק … */
function tag(text, kind = '') {
  return el('span', `pp-tag hv-tag ${kind}`, text);
}

/** Wait for a click on `b` (or Enter while it has focus). */
const clicked = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));

/** One multiple-choice question in `parent`, keys 1–n. Resolves to the index in `choices`. */
export function choose(parent, question, choices, { row = false, extra = [] } = {}) {
  return new Promise((resolve) => {
    const box = el('div', 'hv-q');
    box.append(...extra, el('p', 'mt-q', question));
    const grid = el('div', row ? 'kh-scale td-scale-5' : 'kh-list');
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= choices.length) grid.children[n - 1].click();
    };
    choices.forEach((text, k) => {
      const b = button('', row ? 'mt-choice' : 'mt-choice kh-wide');
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
      b.addEventListener('click', () => {
        fx.click();
        document.removeEventListener('keydown', onKey);
        box.remove();
        resolve(k);
      });
      grid.append(b);
    });
    document.addEventListener('keydown', onKey);
    box.append(grid);
    parent.append(box);
  });
}

// ---------- Step 0: the gate ----------

/**
 * The official שחקים page (summarised) and the player's numbers. `preset` = { profile, dapar, hebrew } picks the
 * chips in advance (from the צו ראשון save). Resolves to { profile, dapar, hebrew, verdict: 'invite'|'reachout'|'fail', why }.
 */
export function gateScreen(game, { preset = {}, savedLine = null } = {}) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://www.mitgaisim.idf.il/roles/מסלול-שחקים');
    const page = el('div', 'hv-page');
    page.append(el('p', 'pp-eyebrow', 'סיכום הדף הרשמי · נקרא 12.12.2026'), el('h1', 'pp-title', 'מסלול שחקים · חבצלות'));
    const req = el('ul', 'hv-req');
    for (const [text, kind, label] of [
      ['פרופיל 25 ומעלה', 'official', 'רשמי'],
      ['דפ״ר 80–90 וציון עברית 8', 'official', 'רשמי'],
      ['פרופיל קרבי: רק "אחוזון עליון של דפ״רי ה־90"', 'official', 'רשמי'],
      ['חלון המיונים: אוגוסט–אפריל', 'official', 'רשמי'],
      ['דפ״ר 90 = זימון ישיר, 80–89 = פנייה יזומה', '', 'של המשחק'],
    ]) {
      const li = el('li', '', text);
      li.prepend(tag(label, kind));
      req.append(li);
    }
    page.append(req, el('h2', 'hv-h2', 'הנתונים שלך'));
    if (savedLine) page.append(el('p', 'kh-note', savedLine));
    const picked = { ...preset };
    const rows = el('div', 'hv-rows');
    for (const row of GATE_ROWS) {
      const line = el('div', 'hv-row');
      line.append(el('b', '', row.label));
      const chips = el('div', 'hv-chips');
      for (const opt of row.options) {
        const b = button(opt.label, 'hv-chip');
        b.dataset.row = row.id;
        b.dataset.value = opt.value;
        b.classList.toggle('on', picked[row.id] === opt.value);
        b.addEventListener('click', () => {
          fx.click();
          picked[row.id] = opt.value;
          for (const x of chips.children) x.classList.toggle('on', x === b);
          check.disabled = !GATE_ROWS.every((r) => picked[r.id]);
          verdictBox.innerHTML = '';
          go.hidden = true;
          check.hidden = false;
        });
        chips.append(b);
      }
      line.append(chips);
      rows.append(line);
    }
    const verdictBox = el('div', 'hv-verdict');
    const check = button('בדיקת תנאי הסף');
    check.disabled = !GATE_ROWS.every((r) => picked[r.id]);
    const go = button('המשך');
    go.hidden = true;
    const actions = el('div', 'pp-actions');
    actions.append(check, go);
    page.append(rows, el('p', 'kh-note', 'החלוקה של הפרופילים לארבע קבוצות היא פישוט של המשחק.'), verdictBox, actions);
    body.append(page);

    let result = null;
    check.addEventListener('click', () => {
      fx.click();
      const { profile, dapar, hebrew } = picked;
      const lines = [];
      const ok = (good, text) => lines.push([good, text]);
      ok(profile !== 'under', profile === 'under' ? 'פרופיל מתחת ל־25' : 'פרופיל 25 ומעלה');
      ok(hebrew === 'ok', hebrew === 'ok' ? 'ציון עברית 8 ומעלה' : 'ציון עברית מתחת ל־8');
      if (dapar === 'low') ok(false, 'דפ״ר מתחת ל־80');
      else if (profile === 'combat' && dapar !== '90') ok(false, 'פרופיל קרבי בלי דפ״ר 90');
      else ok(true, dapar === '90' ? 'דפ״ר 90' : 'דפ״ר 80–89: בטווח הרשמי');
      const failed = lines.some(([g]) => !g);
      let verdict;
      let why;
      if (failed) {
        verdict = 'fail';
        why = `לא עומד/ת בתנאי הסף של שחקים: ${lines.filter(([g]) => !g).map(([, t]) => t).join(' · ')}.`;
      } else if (dapar === '80') {
        verdict = 'reachout';
        why = 'בטווח הרשמי, אבל במשחק הזימון לא מגיע לבד. אפשר לפנות יזום.';
      } else {
        verdict = 'invite';
        why = profile === 'combat' ? 'פרופיל קרבי עם דפ״ר 90. במשחק: נניח שאת/ה באחוזון העליון.' : 'עומד/ת בתנאים. הזימון יגיע.';
      }
      verdictBox.innerHTML = '';
      const list = el('ul', 'hv-checks');
      for (const [g, t] of lines) list.append(el('li', g ? 'good' : 'bad', `${g ? '✓' : '✗'} ${t}`));
      verdictBox.append(list, el('p', `hv-why ${verdict}`, why));
      result = { ...picked, verdict, why };
      check.hidden = true;
      go.hidden = false;
      go.focus();
      fx[failed ? 'bad' : 'ok']();
    });
    await clicked(go);
    close(result);
  });
}

// ---------- Step 0b: reaching out ----------

/** The mail to the programme: pick two of four lines. Resolves to { reasons: [ids], strong }. */
export function reachoutScreen(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://mail.example/compose');
    const page = el('div', 'hv-page hv-mail');
    const head = el('div', 'hv-mail-head');
    head.append(
      el('p', '', 'אל: תוכנית חבצלות · יחידת האיתור של חיל המודיעין · מיטב'),
      el('p', '', 'נושא: בקשה לזימון למיון חבצלות'),
    );
    page.append(el('p', 'pp-eyebrow', 'פנייה יזומה'), head, el('p', 'hv-letter', 'שלום, אני עומד/ת בתנאי הסף של שחקים (דפ״ר 80–89, עברית 8) ועוד לא קיבלתי זימון. שני דברים עליי:'));
    page.append(el('p', 'kh-note', 'בחרו שתי פסקאות. כמה מהן חזקות יותר מאחרות (כלל של המשחק).'));
    const list = el('div', 'hv-reasons');
    const chosen = [];
    const send = button('שליחה');
    send.disabled = true;
    for (const r of shuffle(REASONS)) {
      const b = button('', 'hv-reason');
      b.dataset.id = r.id;
      b.append(el('span', 'hv-box', ''), el('span', '', r.text));
      b.addEventListener('click', () => {
        fx.click();
        const k = chosen.indexOf(r.id);
        if (k >= 0) chosen.splice(k, 1);
        else {
          chosen.push(r.id);
          if (chosen.length > 2) chosen.shift();
        }
        for (const x of list.children) {
          const on = chosen.includes(x.dataset.id);
          x.classList.toggle('on', on);
          x.querySelector('.hv-box').textContent = on ? '✓' : '';
        }
        send.disabled = chosen.length !== 2;
      });
      list.append(b);
    }
    const actions = el('div', 'pp-actions');
    actions.append(send);
    page.append(list, el('p', 'hv-letter', 'תודה, ומחכה לתשובה.'), actions);
    body.append(page);
    await clicked(send);
    page.innerHTML = '';
    page.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'המייל נשלח. עכשיו מחכים.'));
    await wait(1300);
    close({ reasons: [...chosen], strong: chosen.every((id) => REASONS.find((r) => r.id === id).strong) });
  });
}

// ---------- The months bar ----------

/** The year from August to enlistment, with "you are here" on `current`. */
export function timelineScreen(game, current) {
  return showScreen(game, 'hv-screen', async (root, close) => {
    const card = el('div', 'hv-card');
    card.append(el('p', 'pp-eyebrow', 'כיתה י״ב · לוח השנה של המיון'), el('h2', 'pp-title', 'איפה את/ה בתהליך'));
    const list = el('ol', 'hv-timeline');
    const at = TIMELINE.findIndex((t) => t.id === current);
    TIMELINE.forEach((t, k) => {
      const li = el('li', k < at ? 'past' : k === at ? 'now' : '');
      li.append(el('span', 'hv-month', t.month), el('span', 'hv-what', t.label), tag(t.src, t.src.startsWith('רשמי') ? 'official' : t.src.includes('הכנה') || t.src.includes('ויקיפדיה') ? 'prep' : ''));
      if (k === at) li.append(el('b', 'hv-here', 'את/ה כאן'));
      list.append(li);
    });
    card.append(list, el('p', 'kh-note', 'לפי אתר הכנה (28.07.2026), סדר השלבים וגיבוש הציון הסופי "יכולים להשתנות". מועדים בין יום שחקים לאפריל לא נמצאו, ולכן הם של המשחק.'));
    const go = button('המשך');
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(actions);
    root.append(card);
    go.focus();
    await clicked(go);
    close();
  });
}

// ---------- The continuation scores ----------

/** Nine programmes; `scores` = { id: 0..1 }, `bar` for חבצלות. Resolves when closed. */
export function scoresScreen(game, { scores, bar, general }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.intelligence.idf.il/shachakim/results');
    const page = el('div', 'hv-page');
    page.append(el('p', 'pp-eyebrow', 'יום מבחני שחקים · סיכום (במשחק)'), el('h1', 'pp-title', 'ציוני המשך'));
    const table = el('div', 'hv-scores');
    for (const p of PROGRAMS) {
      const v = scores[p.id] ?? 0;
      const row = el('div', `hv-score${p.id === 'havatzalot' ? ' main' : ''}`);
      const meter = el('span', 'hv-meter');
      const fill = el('i');
      meter.append(fill);
      const passed = v >= (p.id === 'havatzalot' ? bar : general);
      row.append(el('b', '', p.name), el('small', '', p.id === 'havatzalot' ? `ציון ${Math.round(v * 100)} · רף ${Math.round(bar * 100)}` : 'תוכנית בשחקים'), meter, el('span', `hv-pass ${passed ? 'good' : 'bad'}`, passed ? '✓ ציון המשך' : '—'));
      row.dataset.id = p.id;
      requestAnimationFrame(() => (fill.style.width = `${Math.round(v * 100)}%`));
      table.append(row);
    }
    page.append(table, el('p', 'kh-note', 'שמות התוכניות: רשמי (דף שחקים). המספרים, הרפים והתצוגה: של המשחק. במציאות לא מפרסמים איך מחושב ציון ההמשך.'));
    const go = button('המשך');
    const actions = el('div', 'pp-actions');
    actions.append(go);
    page.append(actions);
    body.append(page);
    go.focus();
    await clicked(go);
    close();
  });
}

// ---------- Waiting for the conference invitation ----------

/** Weeks go by. Resolves to { weeks, reachedOut }. */
export function waitScreen(game) {
  return showScreen(game, 'hv-screen', async (root, close) => {
    const phoneBox = el('div', 'hv-phone');
    root.append(phoneBox);
    let week = 1;
    let reachedOut = false;
    for (;;) {
      phoneBox.innerHTML = '';
      phoneBox.append(el('div', 'hv-phone-time', `שבוע ${week} אחרי יום שחקים`), el('p', 'hv-phone-empty', 'אין הודעות חדשות.'));
      if (week >= 2) phoneBox.append(el('p', 'kh-note', 'לפי שני אתרי הכנה (2025–2026): ההזמנה לא תמיד מגיעה לבד. אפשר "לפנות יזום".'));
      const waitB = button('לחכות עוד שבוע', 'pp-btn secondary');
      const ask = button('לפנות יזום לתוכנית');
      const actions = el('div', 'pp-actions');
      actions.append(waitB, ask);
      phoneBox.append(actions);
      const k = await Promise.race([clicked(waitB).then(() => 0), clicked(ask).then(() => 1)]);
      if (k === 1) {
        reachedOut = true;
        phoneBox.innerHTML = '';
        phoneBox.append(el('div', 'hv-phone-time', 'מייל לתוכנית'), el('p', 'hv-phone-empty', '"שלום, הייתי ביום שחקים וקיבלתי ציון המשך לחבצלות. מתי הכנס?" נשלח.'));
        await wait(1300);
        week++;
        break;
      }
      week++;
      if (week > 3) break;
    }
    close({ weeks: week, reachedOut });
  });
}

// ---------- The conference form (task 3) ----------

/** Rank the nine programmes while the parent whispers. Resolves to the ids in order. */
export function formScreen(game, { parent }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'טופס סוף הכנס');
    const holder = el('div', 'mt-stage hv-form');
    const whisper = el('div', 'hv-whisper');
    whisper.append(el('span', 'hv-whisper-face', parent.icon), el('p', '', `${parent.name} ${parent.whispers ?? 'לוחש/ת'}: "${WHISPERS.before}"`));
    holder.append(whisper);
    body.append(holder);
    const order = await rankList(holder, {
      title: 'סדרו את תשע התוכניות לפי מה שהכי רוצים',
      note: 'לוחצים לפי הסדר: הראשונה היא העדיפות הגבוהה. אפשר לסדר מחדש.',
      items: shuffle(PROGRAMS).map((p) => ({ id: p.id, label: p.name, sub: 'תוכנית בשחקים' })),
      confirm: 'הגשת הטופס',
    });
    whisper.querySelector('p').textContent = `${parent.name}: "${WHISPERS.after}"`;
    holder.append(el('p', 'kh-note', 'לפי אתר הכנה אחד (©2025): הסימון בטופס קובע את הזימון למיון הקבוצתי. לא אומת ברשמי.'));
    await wait(1500);
    close(order);
  });
}

/** The motivation questionnaire after the conference. Resolves to 0..1. */
export function motivationScreen(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'שאלון מוטיבציה');
    const page = el('div', 'mt-stage hv-page');
    page.append(el('p', 'kh-statement', 'שאלון מוטיבציה'), el('p', 'kh-note', 'לפי אתר הכנה יש שאלון כזה אחרי הכנס. השאלות כאן של המשחק.'));
    body.append(page);
    let sum = 0;
    for (const item of MOTIVATION) {
      const k = await choose(page, item.q, item.choices, { row: item.row });
      sum += item.scores[k];
    }
    page.innerHTML = '';
    page.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'השאלון נשלח. תודה שבאתם.'));
    await wait(1200);
    close(sum / MOTIVATION.length);
  });
}

// ---------- The group dynamics (task 4) ----------

const ROUND_SECONDS = 20; // real seconds a round lasts; the clock on screen shows the group's 8 minutes
const AXES = ['team', 'analysis', 'pressure'];
const TIMEOUT = { pressure: -0.5 };

/** The lowest and highest each axis can reach (from the data), so the result can be put on 0..1. */
function ranges() {
  const r = Object.fromEntries(AXES.map((a) => [a, { min: 0, max: 0 }]));
  for (const round of DYNAMICS) {
    for (const a of AXES) {
      const values = [...round.choices.map((c) => c[a] ?? 0), TIMEOUT[a] ?? 0];
      r[a].min += Math.min(...values);
      r[a].max += Math.max(...values);
    }
  }
  r.analysis.max += 1; // the card sorting
  return r;
}

/**
 * Five rounds around a table with six info cards (and one more in round 3). Choices are on a timer; letting it run
 * out is a choice too. Resolves to { team, analysis, pressure (0..1 each), score, sorted (0..1|null), doubt, timeouts }.
 */
export function dynamicsScreen(game, { hint }) {
  return showScreen(game, 'hv-screen hv-dyn-screen', async (root, close, { onClose }) => {
    const card = el('div', 'hv-card hv-dyn');
    root.append(card);
    await introCard(card, {
      eyebrow: 'כיתה · דינמיקה קבוצתית',
      title: 'הערכת מצב בלחץ זמן',
      lines: [
        DYN_INTRO,
        'על השולחן שישה כרטיסי מידע. בכל סבב בוחרים מה לעשות או להגיד. אם הזמן של הסבב נגמר, שתקת.',
        'אין תשובה נכונה אחת להחלטה עצמה. במשחק מקבלים נקודות על התהליך: צוות, ניתוח ועמידה בלחץ.',
        ...(hint ? ['בכנס שמעת על "תרבות הספק". אולי זה יעזור.'] : []),
      ],
      keys: [{ keys: ['1', '2', '3'], text: 'בחירה (או לחיצה)' }],
      practice: false,
      startLabel: 'מתחילים',
    });
    card.innerHTML = '';
    const top = el('div', 'hv-dyn-top');
    const clock = el('b', 'hv-dyn-clock', '08:00');
    const bar = el('div', 'kh-timebar');
    const fill = el('span');
    bar.append(fill);
    top.append(el('span', '', 'פסטיבל העמק: לפתוח מחר?'), clock);
    const cards = el('div', 'hv-cards');
    const addCard = (c, fresh = false) => {
      const box = el('div', `hv-info${fresh ? ' fresh' : ''}`);
      box.dataset.id = c.id;
      box.append(el('span', 'hv-info-icon', c.icon), el('span', 'hv-info-text', c.text));
      cards.append(box);
      return box;
    };
    for (const c of DYN_CARDS) addCard(c);
    const talk = el('div', 'hv-dyn-talk');
    const speaker = el('div', 'kh-speaker', '');
    const text = el('p', 'kh-text', '');
    const choices = el('div', 'kh-choices');
    talk.append(speaker, text, choices);
    card.append(top, bar, cards, talk);

    const sums = { team: 0, analysis: 0, pressure: 0 };
    let sorted = null;
    let doubt = false;
    let timeouts = 0;
    let timer = null;
    let offKey = null;
    onClose(() => {
      clearInterval(timer);
      offKey?.();
      if (dev) window.__hvPick = null;
    });

    /** One round: resolves to the chosen choice, or null when the time runs out. */
    const ask = (round, r) =>
      new Promise((resolve) => {
        speaker.textContent = round.from;
        text.textContent = round.say;
        choices.innerHTML = '';
        const order = shuffle(round.choices);
        if (dev) {
          const score = (c) => AXES.reduce((s, a) => s + (c[a] ?? 0), 0);
          const sortedByScore = [...order].sort((a, b) => score(b) - score(a));
          window.__hvPick = { best: sortedByScore[0].text, worst: sortedByScore[sortedByScore.length - 1].text };
        }
        const buttons = order.map((c, k) => {
          const b = button('', 'mt-choice kh-wide');
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', c.text));
          b.addEventListener('click', () => finish(c));
          choices.append(b);
          return b;
        });
        const onKey = (e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= buttons.length) buttons[n - 1].click();
        };
        document.addEventListener('keydown', onKey);
        offKey = () => document.removeEventListener('keydown', onKey);
        // On a phone the cards push the choices down: keep them on screen while the round's clock runs.
        talk.scrollIntoView?.({ block: 'nearest' });
        const from = 8 * 60 - r * 96; // the group's own clock: 8 minutes over five rounds
        let left = ROUND_SECONDS;
        const show = () => {
          const s = Math.max(0, Math.round(from - (ROUND_SECONDS - left) * (96 / ROUND_SECONDS)));
          clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
          clock.classList.toggle('low', left <= 5);
        };
        fill.style.transition = 'none';
        fill.style.width = '100%';
        requestAnimationFrame(() => {
          fill.style.transition = `width ${ROUND_SECONDS}s linear`;
          fill.style.width = '0%';
        });
        show();
        timer = setInterval(() => {
          left--;
          show();
          if (left <= 0) finish(null);
        }, 1000);
        let done = false;
        function finish(c) {
          if (done) return;
          done = true;
          clearInterval(timer);
          offKey();
          // Stop the bar where it is: the card sorting and the lines between rounds are not on the clock.
          fill.style.width = getComputedStyle(fill).width;
          fill.style.transition = 'none';
          fx.click();
          resolve(c);
        }
      });

    /** The sorting the group does when the player suggests it: fact, estimate or rumour for every card. */
    const sortCards = () =>
      new Promise((resolve) => {
        speaker.textContent = 'הקבוצה';
        text.textContent = 'כל אחד לוקח כרטיס. סמנו לכל כרטיס: עובדה, הערכה או שמועה.';
        choices.innerHTML = '';
        if (dev) window.__hvKinds = Object.fromEntries(DYN_CARDS.map((c) => [c.id, c.kind]));
        const marks = {};
        const ready = button('סיימנו למיין');
        ready.disabled = true;
        for (const box of cards.children) {
          const row = el('div', 'hv-kinds');
          for (const k of KINDS) {
            const b = button(k.label, 'hv-kind');
            b.dataset.kind = k.id;
            b.addEventListener('click', () => {
              fx.click();
              marks[box.dataset.id] = k.id;
              for (const x of row.children) x.classList.toggle('on', x === b);
              ready.disabled = Object.keys(marks).length < DYN_CARDS.length;
            });
            row.append(b);
          }
          box.append(row);
        }
        choices.append(ready);
        ready.addEventListener('click', () => {
          fx.click();
          let right = 0;
          for (const box of cards.children) {
            const c = DYN_CARDS.find((x) => x.id === box.dataset.id);
            const ok = marks[c.id] === c.kind;
            if (ok) right++;
            box.classList.add(ok ? 'good' : 'bad');
            box.querySelector('.hv-kinds')?.remove();
            box.append(el('small', 'hv-kind-tag', KINDS.find((k) => k.id === c.kind).label));
          }
          resolve(right / DYN_CARDS.length);
        });
      });

    const say = async (who, line, ms = 1400) => {
      speaker.textContent = who;
      text.textContent = line;
      choices.innerHTML = '';
      await wait(ms);
    };

    for (const [r, round] of DYNAMICS.entries()) {
      if (round.newCard) {
        const box = addCard(DYN_NEW_CARD, true);
        fx.notify();
        box.scrollIntoView?.({ block: 'nearest' });
      }
      const c = await ask(round, r);
      const effect = c ?? TIMEOUT;
      for (const a of AXES) sums[a] += effect[a] ?? 0;
      if (!c) {
        timeouts++;
        await say('אני', '(הזמן של הסבב עבר, ולא אמרת כלום.)', 1200);
        continue;
      }
      if (c.doubt) doubt = true;
      await say('אני', c.text, 900);
      if (c.sort) {
        sorted = await sortCards();
        sums.analysis += sorted;
        await say('הקבוצה', `מיינתם ${Math.round(sorted * DYN_CARDS.length)} מתוך ${DYN_CARDS.length} כרטיסים כמו המשחק. עכשיו ברור מה עובדה ומה לא.`, 1500);
      }
    }
    const R = ranges();
    const norm = Object.fromEntries(AXES.map((a) => [a, Math.max(0, Math.min(1, (sums[a] - R[a].min) / (R[a].max - R[a].min)))]));
    const score = (norm.team + norm.analysis + norm.pressure) / 3;
    clock.textContent = '00:00';
    await say('הבוחנת', '"הזמן נגמר. תודה. אין כאן תשובה נכונה אחת, הסתכלנו על הדרך."', 1600);
    close({ ...norm, score, sorted, doubt, timeouts });
  });
}

// ---------- The psychometric gate ----------

// The step happens in March, so the early date is one that already went by (the player sat it in December).
const DATES = [
  { id: 'past', label: 'כבר נבחנתי לפני המיון (יש ציון)', sit: 'הציון שכבר יש לך:', bonus: -10, retry: true },
  { id: 'early', label: 'נבחנתי במועד דצמבר', sit: 'מועד דצמבר: הציון', bonus: 0, retry: true },
  { id: 'april', label: 'אחכה למועד אפריל, האחרון (יותר זמן להתכונן)', sit: 'מועד אפריל: הציון', bonus: 20, retry: false },
];

/**
 * Pick a date, see the score, maybe once more in April. `base` is the game's own estimate from the math and robot
 * tests. Resolves to { date, score, attempts, passed }.
 */
export function psychometricScreen(game, { base, bar }) {
  return showScreen(game, 'hv-screen', async (root, close) => {
    const card = el('div', 'hv-card');
    card.append(el('p', 'pp-eyebrow', 'תנאי האוניברסיטה'), el('h2', 'pp-title', 'הפסיכומטרי: מעל 650 עד אפריל'));
    card.append(el('p', 'kh-note', 'הסף 650 רשמי. "עד מועד אפריל": ויקיפדיה ואתרי הכנה. הציון כאן מחושב מהמתמטיקה המומצאת ומהרובוט, ושמות המועדים הם של המשחק.'));
    const area = el('div', 'hv-psy');
    card.append(area);
    root.append(card);
    const k = await choose(area, 'מרץ. מתי נבחנת, או מתי תיבחן/י?', DATES.map((d) => d.label));
    const date = DATES[k];
    let attempts = 0;
    let score = 0;
    const sit = async (label, add) => {
      attempts++;
      area.innerHTML = '';
      const big = el('div', 'hv-psy-score', '200');
      area.append(el('p', 'kh-statement', label), big);
      const target = Math.max(200, Math.min(800, Math.round(base + add)));
      for (let v = 200; v < target; v += Math.max(7, Math.round((target - v) / 6))) {
        big.textContent = String(v);
        await wait(45);
      }
      big.textContent = String(target);
      big.classList.add(target > bar ? 'good' : 'bad');
      fx[target > bar ? 'done' : 'bad']();
      return target;
    };
    score = await sit(date.sit, date.bonus);
    let gaveUp = false;
    // The official bar is "above 650": exactly 650 is not enough, so the text says "not above", not "below".
    if (score <= bar && date.retry) {
      area.append(el('p', 'hv-why reachout', 'לא מעל 650. נשאר עוד מועד: אפריל.'));
      const again = await choose(area, 'מה עושים?', ['להיבחן שוב במועד אפריל', 'לוותר']);
      if (again === 0) score = await sit('מועד אפריל: הציון', date.bonus + 30);
      else gaveUp = true;
    }
    const passed = score > bar;
    const why = passed ? 'מעל 650. אפשר להמשיך.' : gaveUp ? 'לא מעל 650, וויתרת על מועד אפריל.' : 'לא מעל 650, ומועד אפריל היה האחרון.';
    area.append(el('p', `hv-why ${passed ? 'invite' : 'fail'}`, why));
    const go = button('המשך');
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(actions);
    go.focus();
    await clicked(go);
    close({ date: date.id, score, attempts, passed });
  });
}

// ---------- The signature ----------

/** 3 years of training and 6 of career service. Resolves to 'sign' or 'decline'. */
export function signScreen(game) {
  return showScreen(game, 'hv-screen', async (root, close) => {
    const doc = el('div', 'hv-card hv-doc');
    doc.append(el('p', 'pp-eyebrow', 'מסמך ההתחייבות (הנוסח של המשחק)'), el('h2', 'pp-title', 'תוכנית חבצלות'));
    const list = el('ul', 'hv-req');
    for (const [text, kind, label] of [
      ['3 שנות הכשרה: טירונות, תואר דו־חוגי באוניברסיטת תל אביב, קורס קצינים בבה״ד 1', 'official', 'רשמי'],
      ['ואחריהן 6 שנות שירות קבע', 'official', 'רשמי'],
      ['בסך הכול כ־9 שנים, "משפטית ומחייבת"', 'prep', 'אתר הכנה'],
    ]) {
      const li = el('li', '', text);
      li.prepend(tag(label, kind));
      list.append(li);
    }
    const line = el('div', 'hv-sign-line', '');
    doc.append(list, el('p', 'kh-note', 'מתי חותמים במציאות לא פורסם. במשחק זה הרגע שבו מחליטים.'), line);
    const sign = button('לחתום');
    const decline = button('לוותר ולחזור למסלול הרגיל', 'pp-btn secondary');
    const actions = el('div', 'pp-actions');
    actions.append(decline, sign);
    doc.append(actions);
    root.append(doc);
    sign.focus();
    const k = await Promise.race([clicked(sign).then(() => 'sign'), clicked(decline).then(() => 'decline')]);
    if (k === 'sign') {
      line.classList.add('signed');
      line.textContent = '✍️';
      fx.done();
      await wait(1100);
    }
    close(k);
  });
}
