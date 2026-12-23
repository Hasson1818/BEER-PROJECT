import { showScreen, browserWindow, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { runModule, rankList } from '../../pilot-path/shared/test-day.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { click } from '../../shared/engine/audio.js';
import { play } from '../../shared/engine/sound.js';
import { MONTHS, MONTH_NAMES, MONTH_EVENTS, EXAM_DATES, TRACKS, DOCS, CHANNELS, TASKS, BAGRUT, INSTITUTIONS, sekhem, BAG, CHAIN } from './content.js';
import { examModules, WRITING } from './exam.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
// Numbers with % or × inside Hebrew text: keep each one left-to-right (LRI … PDI), so 60% × 40% doesn't flip.
const ltr = (s) => `\u2066${s}\u2069`;
const pct = (v) => ltr(`${Math.round(v * 100)}%`);

/** The best answer on screen, for the local test bot only. */
export function hint(text) {
  if (import.meta.env.DEV) window.__testAnswer = text ?? null;
}

/** Wait for a click on a button (also resolves on Enter when it has focus, like any button). */
const clicked = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));

/** A one-of-many list inside `parent`, keys 1–n. Resolves to the index of the chosen item in `labels`. */
export function chooseOne(parent, labels, { wide = true, subs = [] } = {}) {
  return new Promise((resolve) => {
    const grid = el('div', 'kh-list ps-choose');
    const buttons = labels.map((label, k) => {
      const b = button('', `mt-choice${wide ? ' kh-wide' : ''}`);
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', label));
      if (subs[k]) b.append(el('small', 'td-sub', subs[k]));
      b.addEventListener('click', () => {
        fx.click();
        document.removeEventListener('keydown', onKey);
        resolve(k);
      });
      grid.append(b);
      return b;
    });
    const onKey = (e) => {
      // The list can be taken off the screen without a choice (the writing task's clock ran out): then just let go.
      if (!grid.isConnected) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= buttons.length) buttons[n - 1].click();
    };
    document.addEventListener('keydown', onKey);
    parent.append(grid);
  });
}

// ---------- The year on one strip ----------

/** Sixteen months, July of grade 11's summer to October a year later; `current` is highlighted. */
export function timeline(current) {
  const box = el('div', 'ps-timeline');
  const grid = el('div', 'ps-tl-grid');
  MONTHS.forEach((m, i) => {
    const cell = el('div', 'ps-tl-cell');
    if (i < current) cell.classList.add('past');
    if (i === current) cell.classList.add('now');
    if (MONTH_EVENTS[i]) cell.classList.add('event');
    if (i === 7) cell.classList.add('deadline');
    cell.append(el('span', '', m));
    if (MONTH_EVENTS[i]) cell.title = MONTH_EVENTS[i];
    grid.append(cell);
  });
  box.append(el('small', 'ps-tl-row', 'י״ב: יולי עד פברואר · אחר כך: מרץ עד אוקטובר'), grid);
  box.append(el('p', 'ps-tl-caption', `${MONTH_NAMES[current] ?? ''}: ${MONTH_EVENTS[current] ?? 'מחכים'}`));
  return box;
}

/**
 * The candidacy status on the phone (there is no invitation in psagot: everything shows up in the personal area).
 * Resolves to 'next' or 'cancel' (cancel is allowed at any stage until acceptance, official).
 */
export function statusPanel(ui, { time, title, lines = [], month, good = null, cancel = true, label = 'המשך' }) {
  return ui.panel('phone-wrap', (panel, close) => {
    panel.className = 'phone ps-phone';
    const screen = el('div', 'phone-screen');
    screen.append(el('div', 'phone-time', time));
    const head = el('div', 'ps-app-head');
    head.append(el('b', '', 'עתודה אקדמית · סטטוס מועמדות'), el('small', '', 'אזור אישי · מסך של המשחק'));
    const sms = el('div', `sms ps-status${good === true ? ' good' : good === false ? ' bad' : ''}`);
    sms.append(el('strong', 'sms-outcome', title));
    for (const line of lines) if (line) sms.append(el('p', 'sms-detail', line));
    screen.append(head, sms);
    if (month != null) screen.append(timeline(month));
    const row = el('div', 'actions');
    const ok = button(label, 'button');
    ok.addEventListener('click', () => {
      click();
      close('next');
    });
    row.append(ok);
    if (cancel) {
      const c = button('לבטל מועמדות', 'button secondary');
      c.addEventListener('click', () => {
        click();
        close('cancel');
      });
      row.append(c);
    }
    screen.append(row);
    panel.append(screen);
    play('sms', { volume: 0.8 });
    ok.focus();
  });
}

// ---------- Picking the psychometric date ----------

export function examDateScreen(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://www.nite.org.il');
    const page = el('div', 'ps-page');
    page.append(
      el('p', 'pp-eyebrow', 'מאל״ו · הרשמה לבחינה · מסך של המשחק'),
      el('h2', 'pp-title', 'באיזה מועד ניגשים?'),
      el('p', 'pp-sub', 'סף פסגות: 675 (רשמי). רשמי (חוברת העתודה 2026–2027, עמ׳ 21): ספטמבר מומלץ, אפריל הוא המועד האחרון. רשמי (מאל״ו, נקרא 12.2026): מדצמבר 2026 הבחינה דו־תחומית. מועד אוקטובר: של המשחק.'),
    );
    page.append(timeline(0));
    const holder = el('div', 'mt-stage');
    page.append(holder);
    body.append(page);
    hint(EXAM_DATES[0].label);
    const k = await chooseOne(
      holder,
      EXAM_DATES.map((d) => d.label),
      { subs: EXAM_DATES.map((d) => d.note) },
    );
    hint(null);
    close(EXAM_DATES[k].id);
  });
}

// ---------- The psychometric test ----------

/** The writing task, short: pick the paragraph that argues best. Resolves to 0..1 (the game's own grading). */
function writingTask(stage, seconds = 90) {
  return new Promise((resolve) => {
    const topic = WRITING[Math.floor(Math.random() * WRITING.length)];
    const head = el('div', 'mt-head');
    const clock = el('span', 'mt-clock', `${seconds} שנ׳`);
    head.append(el('b', '', 'מטלת כתיבה (מקוצרת)'), el('span', '', 'שאלה 1 מתוך 1'), clock);
    const item = el('div', 'mt-item');
    item.append(
      el('p', 'mt-q', `הנושא: ${topic.topic}`),
      el('p', 'kh-note', 'במשחק לא כותבים: בוחרים את הפסקה שהכי מנמקת את עמדתה. במבחן האמיתי כותבים חיבור, והוא שווה 25% מהציון המילולי (מאל״ו).'),
    );
    stage.append(head, item);
    const options = shuffle([
      { text: topic.best, score: 1 },
      { text: topic.opinion, score: 0.35 },
      { text: topic.off, score: 0 },
    ]);
    hint(topic.best);
    let left = seconds;
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearInterval(timer);
      hint(null);
      resolve(v);
    };
    const timer = setInterval(() => {
      left--;
      clock.textContent = `${Math.max(0, left)} שנ׳`;
      clock.classList.toggle('low', left <= 10);
      if (left <= 0) finish(0);
    }, 1000);
    chooseOne(item, options.map((o) => o.text)).then((k) => finish(options[k].score));
  });
}

/**
 * The game's short psychometric test. `two`: the two-domain format (writing + verbal + quantitative), otherwise
 * verbal + quantitative + English. Resolves to { results: {id: {score}}, writing, practiced }.
 */
export function psychometricExam(game, { two, dateLabel }) {
  return showScreen(game, 'mt-screen ps-exam', async (root, close) => {
    const book = el('div', 'ps-booklet');
    const top = el('div', 'ps-book-head');
    top.append(el('b', '', 'הבחינה הפסיכומטרית · גרסה מקוצרת של המשחק'), el('span', '', `מועד ${dateLabel} · ${two ? 'דו־תחומי' : 'תלת־תחומי'}`));
    const body = el('div', 'ps-book-body');
    book.append(top, body);
    root.append(book);
    const modules = examModules(two);
    const parts = [...(two ? [{ id: 'writing', title: 'מטלת כתיבה' }] : []), ...modules];
    const strip = (index) => {
      const s = el('div', 'ht-strip');
      parts.forEach((m, k) => {
        const item = el('div', `ht-step${k < index ? ' done' : k === index ? ' on' : ''}`);
        item.append(el('i', '', k < index ? '✓' : String(k + 1)), el('span', '', m.title));
        s.append(item);
      });
      return s;
    };
    const note = 'השאלות, הזמנים והמיפוי לסולם 200–800 של המשחק. <b>לא פורסם אם הסף 675 של פסגות חל כמו שהוא על הציון הדו־תחומי.</b>';
    let writing = null;
    let index = 0;
    if (two) {
      body.innerHTML = '';
      body.append(strip(0));
      const holder = el('div', 'ht-holder');
      body.append(holder);
      await introCard(holder, {
        eyebrow: `פרק 1 מתוך ${parts.length}`,
        title: 'מטלת כתיבה',
        lines: ['רשמי (מאל״ו): הבחינה הדו־תחומית נפתחת במטלת כתיבה, והיא שווה 25% מהציון המילולי.', 'במשחק: נושא אחד ושלוש פסקאות. בוחרים את הפסקה המנומקת ביותר. 90 שניות.'],
        keys: [{ keys: ['1', '2', '3'], text: 'בחירת פסקה (או לחיצה)' }],
        practice: false,
        note,
      });
      holder.innerHTML = '';
      const stage = el('div', 'mt-stage');
      holder.append(stage);
      writing = await writingTask(stage);
      fx.done();
      index = 1;
    }
    const results = {};
    let practiced = 0;
    for (const mod of modules) {
      for (;;) {
        body.innerHTML = '';
        body.append(strip(index));
        const holder = el('div', 'ht-holder');
        body.append(holder);
        const choice = await introCard(holder, {
          eyebrow: `פרק ${index + 1} מתוך ${parts.length}`,
          title: mod.title,
          lines: mod.intro,
          keys: [{ keys: ['1', '2', '3', '4'], text: 'בחירת תשובה (או לחיצה)' }],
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
      index++;
    }
    hint(null);
    body.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', 'הבחינה הסתיימה'), el('p', 'pp-sub', 'הציון יגיע בעוד כמה שבועות.'));
    body.append(end);
    await wait(1500);
    close({ results, writing, practiced });
  });
}

// ---------- The atuda registration form ----------

const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * The atuda form: rank six tracks, attach two documents, pick how to send it, and say if you go on to other
 * screenings too. `lastMinute`: it is 28.2 at 22:30 and the clock runs (one game minute a second); at midnight the
 * registration closes. Resolves to { submitted, ranking, parallel, channel, mistakes }.
 */
export function atudaForm(game, { lastMinute, month, aprilPending }) {
  return showScreen(game, 'mt-screen', async (root, close, { onClose }) => {
    const { body } = browserWindow(root, 'https://www.mitgaisim.idf.il/atuda');
    const head = el('div', 'ps-form-head');
    head.append(el('p', 'pp-eyebrow', 'שאלון הרשמה לעתודה האקדמית · מסך של המשחק'), el('h2', 'pp-title', 'הרישום לעתודה'));
    const clock = el('div', `ps-deadline${lastMinute ? ' live' : ''}`);
    const page = el('div', 'ps-form');
    body.append(head, clock, page);
    let minutes = lastMinute ? 22 * 60 + 30 : null;
    const DEADLINE = 24 * 60;
    let closed = false;
    let mistakes = 0;
    let signalClosed;
    const closedP = new Promise((r) => (signalClosed = r));
    const update = () => {
      if (minutes == null) {
        clock.textContent = `${MONTH_NAMES[month] ?? 'נובמבר'} · הרישום פתוח עד 28.2 · אין לחץ, יש זמן`;
        return;
      }
      const left = Math.max(0, DEADLINE - minutes);
      clock.textContent = `28 בפברואר · ${hhmm(Math.min(minutes, DEADLINE))} · עוד ${left} דקות הרישום נסגר`;
      clock.classList.toggle('low', left <= 20);
    };
    const spend = (m) => {
      if (minutes == null) return;
      minutes += m;
      update();
      if (minutes >= DEADLINE) shut();
    };
    function shut() {
      if (closed) return;
      closed = true;
      clearInterval(timer);
      hint(null);
      page.innerHTML = '';
      page.append(el('div', 'mt-logo bad ps-x', '✗'), el('h2', 'pp-title', '00:00 · הרישום נסגר'), el('p', 'pp-sub', 'הטופס לא נשלח עד 28.2.'));
      const ok = button('סגירה');
      page.append(ok);
      ok.focus();
      clicked(ok).then(() => close({ submitted: false, mistakes }));
      signalClosed(true);
    }
    update();
    const timer = lastMinute ? setInterval(() => spend(1), 1000) : null;
    onClose(() => clearInterval(timer));
    const race = (p) => Promise.race([p, closedP.then(() => undefined)]);

    if (lastMinute) {
      page.append(el('div', 'ps-spinner'), el('p', 'pp-sub', 'האתר עמוס. נראה שכולם נזכרו ברגע האחרון… (של המשחק)'));
      await wait(2400);
      spend(20);
      if (closed) return;
      page.innerHTML = '';
    }

    // 1. The order of preferences.
    let ranking;
    for (;;) {
      page.innerHTML = '';
      page.append(el('p', 'ps-official', 'רשמי (אתר פסגות, ©2022): "בהרשמה יש לבחור בפסגות באחת מהעדיפויות הראשונות. יש לפצל בין העדיפויות הרצויות בפסגות (חשמל־פיזיקה/תוכנה מוגברת)".'));
      const holder = el('div', 'mt-stage');
      page.append(holder);
      ranking = await race(
        rankList(holder, {
          title: 'שלב 1 מתוך 2 · סדר העדיפויות',
          note: 'לוחצים על המגמות לפי הסדר: הראשונה היא העדיפות הראשונה. ארבע המגמות שאינן פסגות הן דוגמה של המשחק.',
          items: TRACKS.map((t) => ({ id: t.id, label: t.label, sub: t.sub })),
          confirm: 'המשך',
        }),
      );
      if (closed) return;
      spend(4);
      const psagot = ranking.filter((id) => TRACKS.find((t) => t.id === id)?.psagot);
      const inTop = ranking.slice(0, 2).filter((id) => psagot.includes(id)).length;
      if (inTop !== 1) break;
      // One psagot track at the top and the other far below: the official tip, once.
      page.innerHTML = '';
      const tip = el('div', 'ps-tip');
      tip.append(el('b', '', 'טיפ רשמי'), el('p', '', 'אפשר לפצל בין שתי המגמות של פסגות, ולדרג את שתיהן בעדיפויות הראשונות (אתר פסגות, ©2022).'));
      page.append(tip);
      const again = button('לסדר מחדש', 'pp-btn secondary');
      const keep = button('להמשיך כך');
      const actions = el('div', 'pp-actions');
      actions.append(again, keep);
      page.append(actions);
      keep.focus();
      const k = await race(Promise.race([clicked(keep).then(() => 0), clicked(again).then(() => 1)]));
      if (closed) return;
      if (k === 0) break;
    }

    // 2. Documents, channel, other screenings.
    for (;;) {
      page.innerHTML = '';
      page.append(el('p', 'kh-statement ps-left', 'שלב 2 מתוך 2 · מסמכים ושליחה'));
      const docs = new Set();
      const docRow = el('div', 'ps-docs');
      for (const d of DOCS) {
        const b = button('', 'bag-item ps-doc');
        const check = el('span', 'check', '');
        b.append(check, el('span', '', `📎 ${d.label}`));
        b.dataset.id = d.id;
        b.addEventListener('click', () => {
          fx.click();
          if (docs.has(d.id)) docs.delete(d.id);
          else docs.add(d.id);
          b.classList.toggle('packed', docs.has(d.id));
          check.textContent = docs.has(d.id) ? '✓' : '';
        });
        docRow.append(b);
      }
      page.append(el('p', 'ps-q', 'מה מצרפים?'), docRow);
      if (aprilPending) page.append(el('p', 'kh-note', 'עוד לא נבחנת: מצרפים אישור הרשמה למועד אפריל. רשמי: אפשר להירשם אם עתידים להיבחן באפריל.'));
      page.append(el('p', 'kh-note', 'סיכום ציוני י״א: לפי דף פסגות באתר מתגייסים (24.01.2023, ישן). אישור ההרשמה לפסיכומטרי: של המשחק. הקיוסק והמייל למיטב: רשמי.'));

      let channel = null;
      const chRow = el('div', 'kh-list ps-channels');
      for (const c of CHANNELS) {
        const b = button('', 'mt-choice kh-wide ps-channel');
        b.dataset.id = c.id;
        b.append(el('span', 'mt-text', c.label));
        b.addEventListener('click', () => {
          fx.click();
          channel = c;
          for (const x of chRow.children) x.classList.toggle('kh-on', x === b);
        });
        chRow.append(b);
      }
      page.append(el('p', 'ps-q', 'איך שולחים?'), chRow);

      let parallel = null;
      const parRow = el('div', 'kh-inline ps-parallel');
      [
        ['כן, ממשיך/ה גם למיונים אחרים', true],
        ['לא, רק העתודה', false],
      ].forEach(([label, v]) => {
        const b = button('', 'mt-choice');
        b.dataset.v = String(v);
        b.append(el('span', 'mt-text', label));
        b.addEventListener('click', () => {
          fx.click();
          parallel = v;
          for (const x of parRow.children) x.classList.toggle('kh-on', x === b);
        });
        parRow.append(b);
      });
      page.append(el('p', 'ps-q', 'ממשיכים במקביל למיונים אחרים (למשל אמ״ן או יחידות התנדבות)?'), parRow);

      const msg = el('p', 'ps-msg', '');
      const send = button('שליחת הטופס');
      const actions = el('div', 'pp-actions');
      actions.append(send);
      page.append(msg, actions);

      const check = () => {
        if (!channel || parallel == null) return 'צריך לבחור ערוץ שליחה ולענות על השאלה האחרונה.';
        if (!channel.ok) return channel.why;
        const missing = DOCS.filter((d) => d.need && !docs.has(d.id));
        if (missing.length) return `הטופס לא נשלח. חסר: ${missing.map((d) => d.label).join(', ')}.`;
        return null;
      };
      for (;;) {
        const r = await race(clicked(send).then(() => true));
        if (closed || !r) return;
        const problem = check();
        if (!problem) {
          clearInterval(timer);
          page.innerHTML = '';
          page.append(
            el('div', 'mt-logo good', '✓'),
            el('h2', 'pp-title', 'הטופס נשלח'),
            el('p', 'pp-sub', minutes != null ? `נשלח ב־${hhmm(minutes)}, ${DEADLINE - minutes} דקות לפני הסגירה.` : 'נשלח בזמן.'),
            el('p', 'kh-note', 'רשמי (מתגייסים): עד 28.2 אפשר לשנות העדפות.'),
          );
          const ok = button('סגירה');
          page.append(ok);
          ok.focus();
          await clicked(ok);
          close({ submitted: true, ranking, parallel, channel: channel.id, mistakes });
          return;
        }
        mistakes++;
        msg.textContent = problem;
        fx.bad?.();
        spend(channel && !channel.ok ? 5 : 10);
        if (closed) return;
      }
    }
  });
}

// ---------- The committee room, without you ----------

/**
 * A committee meets and you are not in the room: the data on the table, a meter for a weighted score, a stamp.
 * `checks`: [{ label, value, ok }]; `meter`: { value 0..1, bar 0..1, label }. Resolves when the player continues.
 */
export function committeeRoom(game, { place, title, checks = [], meter, passed, note }) {
  return showScreen(game, 'ps-screen ps-committee', async (root, close) => {
    const card = el('div', 'ps-card ps-room');
    card.append(el('p', 'pp-eyebrow', place), el('h2', 'pp-title', title));
    const scene = el('div', 'ps-scene');
    const members = el('div', 'ps-members');
    for (let i = 0; i < 3; i++) members.append(el('span', 'ps-member', '👤'));
    const table = el('div', 'ps-table');
    table.append(el('span', 'ps-folder', '📁'), el('span', 'ps-folder', '📄'), el('span', 'ps-folder', '🗂️'));
    const chair = el('div', 'ps-chair');
    chair.append(el('span', 'ps-chair-icon', '🪑'), el('small', '', 'הכיסא שלך: ריק. הוועדה מחליטה לפי הנתונים בתיק, בלעדיך.'));
    scene.append(members, table, chair);
    card.append(scene);
    const list = el('ul', 'ps-checks');
    card.append(list);
    root.append(card);
    await wait(500);
    for (const c of checks) {
      const li = el('li', c.ok ? 'ok' : 'no');
      li.append(el('span', '', c.label), el('b', '', String(c.value)), el('i', '', c.ok ? '✓' : '✗'));
      list.append(li);
      fx.tick?.();
      await wait(650);
    }
    if (meter) {
      const box = el('div', 'ps-meter');
      const bar = el('div', 'ps-meter-bar');
      const fill = el('i', '');
      const mark = el('span', 'ps-meter-mark');
      mark.style.insetInlineStart = `${meter.bar * 100}%`;
      bar.append(fill, mark);
      const label = el('p', 'ps-meter-label', `${meter.label} · הרף: ${pct(meter.bar)}`);
      box.append(label, bar);
      if (meter.parts) {
        const parts = el('p', 'kh-note', meter.parts.map(([name, v, w]) => `${name} ${ltr(`${Math.round(v * 100)}% × ${Math.round(w * 100)}%`)}`).join(' · '));
        box.append(parts);
      }
      card.append(box);
      await wait(100);
      fill.style.width = `${Math.max(2, Math.min(100, meter.value * 100))}%`;
      fill.classList.toggle('low', meter.value < meter.bar);
      await wait(1500);
      label.textContent = `${meter.label}: ${pct(meter.value)} · הרף: ${pct(meter.bar)}`;
    }
    const stamp = el('div', `ps-stamp ${passed ? 'ok' : 'no'}`, passed ? 'ממשיך/ה' : 'לא ממשיך/ה');
    card.append(stamp);
    fx[passed ? 'ok' : 'bad']?.();
    if (note) card.append(el('p', 'pp-note', note));
    const go = button('המשך');
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(actions);
    go.focus();
    await clicked(go);
    close();
  });
}

// ---------- Part B of the online screening: "שאלון משימות" ----------

export function tasksQuestionnaire(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'מיון אישיותי מקוון · חלק ב׳ · מסך של המשחק');
    const page = el('div', 'ps-page');
    page.append(el('p', 'pp-eyebrow', 'חלק ב׳ · שאלון משימות · מסך של המשחק'), el('h2', 'pp-title', 'מה עושים קודם?'), el('p', 'pp-sub', 'שלושה מצבים. אין זמן, ואין תשובה "יפה". השם "שאלון משימות" מאתר הכנה. התוכן של המשחק.'));
    const holder = el('div', 'mt-stage');
    page.append(holder);
    body.append(page);
    const scores = [];
    for (const [i, t] of TASKS.entries()) {
      holder.innerHTML = '';
      const head = el('div', 'mt-head');
      head.append(el('b', '', 'שאלון משימות'), el('span', '', `מצב ${i + 1} מתוך ${TASKS.length}`));
      holder.append(head, el('p', 'mt-q', t.q));
      const order = shuffle(t.choices);
      hint(t.choices[0].text);
      const k = await chooseOne(holder, order.map((c) => c.text));
      scores.push(order[k].score);
    }
    hint(null);
    holder.innerHTML = '';
    holder.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'המיון המקוון הסתיים. אין ציון, ואין "עברת".'));
    await wait(1400);
    close(scores.reduce((a, b) => a + b, 0) / scores.length);
  });
}

// ---------- The institution ----------

/** Pick your bagrut (if not yet), see the game's sekhem, and pick a university. Resolves to { bagrut, inst, sekhem, admitted }. */
export function institutionScreen(game, { psy, trackId, bagrut }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'רישום למוסד אקדמי · מסך של המשחק');
    const page = el('div', 'ps-page');
    page.append(el('p', 'pp-eyebrow', 'מרץ–אוגוסט · רישום למוסדות · מסך של המשחק'), el('h2', 'pp-title', 'לאן נרשמים?'));
    const holder = el('div', 'mt-stage');
    page.append(holder);
    body.append(page);
    if (bagrut == null) {
      holder.append(el('p', 'mt-q', 'מה ממוצע הבגרות המשוער שלך?'), el('p', 'kh-note', 'רשמי: הקבלה למוסדות לפי בגרות ופסיכומטרי.'));
      hint(BAGRUT[0].label);
      const k = await chooseOne(holder, BAGRUT.map((b) => b.label));
      bagrut = BAGRUT[k].value;
      holder.innerHTML = '';
    }
    const s = sekhem(psy, bagrut);
    const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
    const insts = track.insts.map((id) => ({ id, ...INSTITUTIONS[id] }));
    const meter = el('div', 'ps-meter');
    const bar = el('div', 'ps-meter-bar');
    const fill = el('i', '');
    bar.append(fill);
    meter.append(el('p', 'ps-meter-label', `הסכם שלך: ${s} (פסיכומטרי ${psy}, בגרות ${bagrut})`), bar, el('p', 'kh-note', 'סכם של המשחק: חצי פסיכומטרי וחצי בגרות, כל אחד בסולם 0–100. כל מוסד מחליט לפי בגרות ופסיכומטרי (רשמי), אבל הנוסחה והרף כאן של המשחק.'));
    holder.append(el('p', 'mt-q', `${track.label}: ${track.sub}`), meter);
    requestAnimationFrame(() => (fill.style.width = `${s}%`));
    const best = [...insts].sort((a, b) => b.bar - a.bar).find((i) => s >= i.bar) ?? insts[0];
    hint(best.name);
    const k = await chooseOne(
      holder,
      insts.map((i) => i.name),
      { subs: insts.map((i) => `הרף במשחק: ${i.bar}`) },
    );
    hint(null);
    const inst = insts[k];
    const admitted = s >= inst.bar;
    holder.innerHTML = '';
    holder.append(
      el('div', `mt-logo ${admitted ? 'good' : 'bad ps-x'}`, admitted ? '✓' : '✗'),
      el('p', 'kh-statement', admitted ? `${inst.name}: התקבלת (סוף אוגוסט)` : `${inst.name}: לא התקבלת`),
      el('p', 'pp-sub ps-center', `הסכם ${s}, הרף במשחק ${inst.bar}.`),
    );
    const ok = button('המשך');
    holder.append(ok);
    ok.focus();
    await clicked(ok);
    close({ bagrut, inst: inst.id, sekhem: s, bar: inst.bar, admitted });
  });
}

/** The letter from the university asking for a deposit. Resolves to true if you paid. */
export function depositLetter(game, { instName }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'mail · דואר נכנס');
    const page = el('div', 'ps-page');
    const letter = el('div', 'ps-letter');
    letter.append(
      el('b', '', `${instName} · מדור רישום`),
      el('p', '', 'שמחים לבשר שהתקבלת ללימודי הנדסה בשנת הלימודים הקרובה.'),
      el('p', '', 'כדי לשמור את מקומך, יש לשלם מקדמה על שכר הלימוד בסך 2,000 ₪ עד יום ראשון.'),
      el('small', '', 'המכתב וגובה המקדמה של המשחק.'),
    );
    page.append(el('p', 'pp-eyebrow', 'אוגוסט · עוד לפני הוועדה הסופית'), el('h2', 'pp-title', 'מכתב קבלה'), letter);
    const holder = el('div', 'mt-stage');
    page.append(holder);
    body.append(page);
    const PAY = 'לשלם עכשיו את המקדמה';
    const WAIT = 'לא לשלם. מחכים לאישור בכתב מצה״ל';
    const ASK = 'לבדוק קודם מה מותר';
    hint(WAIT);
    let k = await chooseOne(holder, [PAY, WAIT, ASK]);
    if (k === 2) {
      holder.innerHTML = '';
      holder.append(el('p', 'ps-official', 'רשמי (חוברת העתודה 2026–2027, עמ׳ 19): עד האישור הסופי "אין לשלם למוסד דבר מלבד דמי הרישום".'));
      k = await chooseOne(holder, [PAY, WAIT]);
    }
    hint(null);
    close(k === 0);
  });
}

// ---------- The enlistment day ----------

/** What goes with you. Anything can be taken; resolves to the set of ids. */
export function packBag(game) {
  return showScreen(game, 'ps-screen', (root, close) => {
    const card = el('div', 'ps-card');
    card.append(el('p', 'pp-eyebrow', 'אוקטובר · ערב לפני יום החיול'), el('h2', 'pp-title', 'מה לוקחים?'), el('p', 'pp-sub', 'לוחצים על מה שלוקחים. לחיצה נוספת מוציאה.'));
    const grid = el('div', 'bag-grid');
    const packed = new Set();
    for (const item of BAG) {
      const b = button('', 'bag-item ps-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'ps-icon', item.icon), el('span', '', item.label));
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
    const go = button('יוצאים');
    go.addEventListener('click', () => {
      fx.click();
      close(packed);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
    go.focus();
  });
}

/** "שרשרת החיול": the stations one by one. Resolves to { marrow }. */
export function enlistChain(game, packed) {
  return showScreen(game, 'ps-screen', async (root, close) => {
    const card = el('div', 'ps-card ps-chain');
    card.append(el('p', 'pp-eyebrow', 'יום החיול · אוקטובר'), el('h2', 'pp-title', 'שרשרת החיול'));
    const list = el('ol', 'ps-stations');
    const items = CHAIN.map((s) => {
      const li = el('li', '');
      li.append(el('span', 'ps-st-icon', s.icon), el('span', '', s.label));
      list.append(li);
      return li;
    });
    const line = el('p', 'ps-st-line', '');
    const holder = el('div', 'ps-st-actions');
    card.append(list, line, holder);
    root.append(card);
    if (packed.has('bag')) {
      line.textContent = 'רשמי: "אין צורך להביא תיק". את התיק הגדול סוחבים איתך כל היום.';
      const ok = button('הבנתי');
      holder.append(ok);
      ok.focus();
      await clicked(ok);
      holder.innerHTML = '';
    }
    let marrow = null;
    for (const [i, s] of CHAIN.entries()) {
      items.forEach((li, k) => {
        li.classList.toggle('done', k < i);
        li.classList.toggle('on', k === i);
      });
      let text = s.line;
      if (s.id === 'data' && !packed.has('id')) text += ' בלי תעודת זהות זה לוקח הרבה יותר זמן (במשחק: מחכים בצד שעתיים).';
      if (s.id === 'bank' && !packed.has('bank')) text = 'אין לך פרטי חשבון בנק. (במשחק: משלימים את זה אחר כך.)';
      if (s.id === 'sign' && !packed.has('pen')) text += ' אין עט? מישהו בתור מלווה לך.';
      if (s.id === 'barber' && packed.has('cap')) text += ' את הכובע אפשר להחזיר לתיק.';
      line.textContent = text;
      holder.innerHTML = '';
      if (s.ask) {
        const k = await chooseOne(holder, s.ask, { wide: false });
        marrow = k === 0;
        line.textContent = marrow ? 'נרשמת למאגר. תודה.' : 'בסדר גמור. זה בהסכמה בלבד.';
        await wait(900);
        continue;
      }
      const next = button(s.id === 'sign' ? 'לחתום' : s.skip ? 'לעקוף את התור' : 'לתחנה הבאה');
      holder.append(next);
      next.focus();
      await clicked(next);
    }
    items.forEach((li) => {
      li.classList.add('done');
      li.classList.remove('on');
    });
    line.textContent = 'סיימת את השרשרת. עכשיו: דחיית שירות, ולימודים.';
    holder.innerHTML = '';
    await wait(1200);
    close({ marrow });
  });
}
