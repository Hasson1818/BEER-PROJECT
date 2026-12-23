import { showScreen, browserWindow, el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { person } from './people.js';
import { doorNode, flapBoard } from './doors.js';
import { TRUTH, YEARLY, NO_ENGLISH, EXAMPLE, SUBJECTS, PROGRAMS, MAJORS, PAPERS, UNI, doorFor } from './content.js';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** The good answer on screen, for the local test bot only. */
export const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};

/** Text with {formulas}: a formula stays left to right inside the Hebrew line. */
export function rich(tag, className, text) {
  const node = el(tag, className);
  for (const [i, part] of text.split(/[{}]/).entries()) {
    if (!part) continue;
    if (i % 2) {
      const f = el('bdi', 'at-math', part);
      f.dir = 'ltr';
      node.append(f);
    } else node.append(part);
  }
  return node;
}

/** The label that goes on every test and every interview. */
export const ribbon = (extra = '') => el('p', 'at-ribbon', extra ? `${TRUTH} ${extra}` : TRUTH);

/** A white card on a full screen. */
export function paperScreen(game, className, build) {
  return showScreen(game, `at-screen ${className}`, async (root, close, helpers) => {
    const card = el('div', 'at-paper');
    root.append(card);
    await build(card, close, { ...helpers, root });
  });
}

/** A button under what is already there; resolves when it is pressed (Enter works too). */
export function next(parent, label = 'המשך', { ghost = false } = {}) {
  const b = button(label, `at-btn${ghost ? ' ghost' : ''}`);
  parent.append(b);
  b.focus({ preventScroll: true });
  if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
  return new Promise((resolve) => b.addEventListener('click', () => (fx.click(), b.remove(), resolve()), { once: true }));
}

/**
 * Answer buttons (mouse, touch, or the number keys). options: strings, or { node } for a picture, or { text }.
 * `seconds` shows a bar that runs out (resolves to null). Resolves to { index, buttons } and leaves the buttons there.
 */
export function choose(parent, options, { seconds = 0, className = '', clock = null } = {}) {
  return new Promise((resolve) => {
    const box = el('div', `at-choices ${className}`);
    let timer = null;
    const done = (index) => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      buttons.forEach((b) => (b.disabled = true));
      bar?.classList.add('stopped');
      resolve({ index, buttons, box });
    };
    const onKey = (e) => {
      if (!box.isConnected) return void document.removeEventListener('keydown', onKey); // the screen moved on without an answer
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= options.length) buttons[n - 1].click();
    };
    let bar = null;
    if (seconds) {
      bar = el('div', 'at-timebar');
      const fill = el('i');
      bar.append(fill);
      (clock ?? box).append(bar);
      let left = seconds;
      timer = setInterval(() => {
        left -= 0.1;
        fill.style.width = `${Math.max(0, (left / seconds) * 100)}%`;
        bar.classList.toggle('low', left < seconds * 0.25);
        if (left <= 0) done(null);
      }, 100);
    }
    const buttons = options.map((o, k) => {
      const b = button('', `at-choice${o.node ? ' picture' : ''}`);
      b.append(el('i', 'at-key', String(k + 1)));
      if (o.node) b.append(o.node);
      else b.append(rich('span', 'at-choice-text', o.text ?? o));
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

/** Colour the buttons after an answer. */
export function mark(buttons, picked, answer) {
  buttons[answer]?.classList.add('good');
  if (picked !== answer && picked != null) buttons[picked]?.classList.add('bad');
}

// ---------- The candidate's card ----------

/** Your numbers. They come from the earlier stages if there are any, and can be changed here. Resolves to { psy, dapar }. */
export function dataCard(game, { me, saved }) {
  return paperScreen(game, 'at-data-screen', async (card, close) => {
    const now = { ...me };
    card.append(el('p', 'at-eyebrow', 'כרטיס מועמד/ת'), el('h2', 'at-title', 'עם מה מגיעים לדלתות?'));
    const board = el('div', 'at-data-board');
    card.append(board);
    const from = el('p', 'at-line');
    const count = el('p', 'at-verdict');
    const draw = () => {
      board.innerHTML = '';
      board.append(flapBoard([['פסיכומטרי', now.psy], ['דפ״ר', now.dapar], ['5 יח״ל', SUBJECTS.join(' '), true]]));
      const states = PROGRAMS.map((p) => doorFor(p, now));
      const open = states.filter((s) => s === 'open').length;
      const other = states.includes('other');
      count.textContent = open || other ? `פתוחות עכשיו: ${open} מתוך 9${other ? ', ועוד אחת עם דלת נוספת' : ''}. אילו? את זה מגלים בלוח הדלתות.` : 'עם הנתונים האלה כל הדלתות סגורות. אפשר לשנות אותם, או לשחק עם נתוני הדוגמה.';
      count.classList.toggle('bad', !open && !other);
      const same = (d) => d && d.psy === now.psy && d.dapar === now.dapar;
      from.textContent = same(saved) ? 'הנתונים נלקחו מהשלבים שכבר סיימת במשחק.' : same(EXAMPLE) ? 'אלה נתוני הדוגמה של המשחק. אפשר לשים את הנתונים שלך.' : 'הנתונים שבחרת.';
    };
    const steppers = el('div', 'at-steppers');
    const stepper = (label, key, min, max, step) => {
      const box = el('div', 'at-stepper');
      const less = button('−', 'at-round');
      const more = button('+', 'at-round');
      less.setAttribute('aria-label', `${label}: פחות`);
      more.setAttribute('aria-label', `${label}: יותר`);
      const range = el('input');
      range.type = 'range';
      range.dir = 'ltr';
      Object.assign(range, { min, max, step: 1, value: now[key] });
      range.setAttribute('aria-label', label);
      range.dataset.key = key;
      const set = (v) => {
        now[key] = Math.max(min, Math.min(max, Math.round(v)));
        range.value = now[key];
        draw();
      };
      less.addEventListener('click', () => (fx.tick(), set(now[key] - step)));
      more.addEventListener('click', () => (fx.tick(), set(now[key] + step)));
      range.addEventListener('input', () => set(Number(range.value)));
      box.append(el('span', '', label), less, range, more);
      steppers.append(box);
      return set;
    };
    const setPsy = stepper('פסיכומטרי', 'psy', 200, 800, 5);
    const setDapar = stepper('דפ״ר', 'dapar', 10, 90, 10);
    card.append(from, steppers, count);
    const facts = el('ul', 'at-small-list');
    facts.append(el('li', '', NO_ENGLISH), el('li', '', 'מה שכבר עברת בשלב פסגות (פסיכומטרי, מיון אישיותי מקוון, יום חיול) לא חוזר כאן.'));
    card.append(facts);
    draw();
    const row = el('div', 'at-actions');
    const go = button('לראות את הדלתות', 'at-btn');
    row.append(go);
    const preset = (label, data) => {
      const b = button(label, 'at-btn ghost');
      b.addEventListener('click', () => {
        fx.click();
        setPsy(data.psy);
        setDapar(data.dapar);
      });
      row.append(b);
    };
    preset('נתוני הדוגמה', EXAMPLE);
    if (saved) preset('מהשלבים הקודמים', saved);
    card.append(row);
    go.focus();
    go.addEventListener('click', () => {
      fx.click();
      close(now);
    });
  });
}

// ---------- The form, on 28.2 ----------

/** Minutes to midnight on the 28th of February. One real second is eight seconds of the game's own clock. */
function nightClock(onEnd) {
  const node = el('div', 'at-night-clock');
  const face = el('b', '', '23:48');
  node.append(el('small', '', '28.2 · הטופס נסגר בחצות'), face);
  let left = 12 * 60;
  const speed = 8;
  const timer = setInterval(() => {
    left -= speed;
    const t = Math.max(0, left);
    const minute = 24 * 60 - Math.ceil(t / 60);
    face.textContent = minute >= 24 * 60 ? '00:00' : `23:${String(minute - 23 * 60).padStart(2, '0')}`;
    node.classList.toggle('low', t < 180);
    if (t <= 0) {
      clearInterval(timer);
      onEnd();
    }
  }, 1000);
  return { node, stop: () => clearInterval(timer) };
}

/**
 * The atuda questionnaire: rank up to three choices before midnight. For בינה there is also the registration at the
 * university. Resolves to { sent, ranking: [ids], university, warned }.
 */
export function rankingForm(game, p) {
  return showScreen(game, 'at-screen at-form-screen', async (root, close, { onClose }) => {
    const { body } = browserWindow(root, 'שאלון העתודה · הדמיה של המשחק');
    const items = [{ id: p.id, label: p.form, icon: p.icon }, ...MAJORS.filter((m) => m.label !== p.study).map((m) => ({ ...m, icon: '🎓' }))];
    const ranking = [];
    let university = false;
    let warned = false;
    const finish = (sent) => {
      clock.stop();
      close({ sent, ranking: [...ranking], university, warned });
    };
    const clock = nightClock(() => finish(false));
    onClose(clock.stop);
    const page = el('div', 'at-form');
    const head = el('div', 'at-form-head');
    head.append(el('h2', 'at-title', 'סדר העדיפויות שלי'), clock.node);
    const slots = el('ol', 'at-slots');
    const list = el('div', 'at-form-items');
    const extra = el('div', 'at-form-extra');
    const note = el('p', 'at-verdict');
    note.hidden = true;
    const send = button('לשלוח את השאלון', 'at-btn');
    const draw = () => {
      slots.innerHTML = '';
      for (let k = 0; k < 3; k++) {
        const it = items.find((x) => x.id === ranking[k]);
        const li = el('li', it ? 'full' : '');
        li.append(el('i', '', String(k + 1)));
        if (it) {
          const b = button('', 'at-slot');
          b.append(el('span', '', `${it.icon} ${it.label}`), el('small', '', 'להוציא'));
          b.addEventListener('click', () => {
            fx.click();
            ranking.splice(k, 1);
            draw();
          });
          li.append(b);
        } else li.append(el('span', 'at-slot empty', k === 0 ? 'עדיפות ראשונה' : k === 1 ? 'עדיפות שנייה' : 'עדיפות שלישית'));
        slots.append(li);
      }
      for (const b of list.children) {
        b.classList.toggle('on', ranking.includes(b.dataset.id));
        b.disabled = ranking.includes(b.dataset.id) || ranking.length >= 3;
      }
      send.disabled = !ranking.length;
    };
    shuffle(items).forEach((it, k) => {
      const b = button('', 'at-choice');
      b.dataset.id = it.id;
      b.append(el('i', 'at-key', String(k + 1)), el('span', '', `${it.icon} ${it.label}`));
      b.addEventListener('click', () => {
        fx.click();
        ranking.push(it.id);
        draw();
      });
      list.append(b);
    });
    const onKey = (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= list.children.length) list.children[n - 1].click();
    };
    document.addEventListener('keydown', onKey);
    onClose(() => document.removeEventListener('keydown', onKey));
    if (p.id === 'bina') {
      const b = button('', 'at-check');
      b.dataset.id = 'university';
      const box = el('i', '', '');
      b.append(box, el('span', '', 'להירשם גם לאוניברסיטה העברית'));
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        fx.click();
        university = !university;
        b.classList.toggle('on', university);
        b.setAttribute('aria-pressed', String(university));
        box.textContent = university ? '✓' : '';
      });
      extra.append(el('small', '', 'טופס נפרד, באתר של האוניברסיטה:'), b);
    }
    page.append(
      head,
      el('p', 'at-line', 'לחיצה מוסיפה לרשימה. אפשר עד שלוש עדיפויות.'),
      slots, list, extra, note, send,
      el('p', 'at-ribbon', `28.2 הוא המועד האחרון (רשמי, 9.7.2025). הטופס, השעון והמגמות שלידו של המשחק. ${YEARLY}`),
    );
    body.append(page);
    draw();
    send.addEventListener('click', () => {
      fx.click();
      const missing = !ranking.includes(p.id) ? `אין בטופס ${p.name}` : p.id === 'bina' && !university ? 'סימנת רק עתודה, בלי האוניברסיטה' : null;
      if (missing && !warned) {
        warned = true;
        note.hidden = false;
        note.className = 'at-verdict bad';
        note.textContent = `רגע: ${missing}. לתקן, או לשלוח ככה? (האזהרה, פעם אחת, של המשחק.)`;
        send.textContent = 'לשלוח בכל זאת';
        fx.bad();
        return;
      }
      fx.done();
      finish(true);
    });
  });
}

/** The desk with papers, and the folder that ברקים wants. Resolves to { complete, missing: [labels] }. */
export function folderDesk(game) {
  return showScreen(game, 'at-screen at-desk-screen', async (root, close, { onClose }) => {
    const desk = el('div', 'at-desk');
    const note = el('div', 'at-sticky');
    note.append(el('b', '', 'למינהלת ברקים'), el('span', '', 'טופס חלק א׳'), el('span', '', 'טופס חלק ב׳'), el('span', '', 'גיליון ציונים מסכם של י״א'), el('span', '', 'ציון פסיכומטרי או שובר'), el('small', '', 'רשמי, 14.4.2026'));
    const papers = el('div', 'at-papers');
    const folder = el('div', 'at-folder');
    const inside = el('div', 'at-folder-in');
    const send = button('לסגור את התיק ולשלוח', 'at-btn');
    const say = el('p', 'at-verdict');
    say.hidden = true;
    folder.append(el('b', '', '🗂️ התיק שלי'), inside, say, send);
    const picked = new Set();
    let warned = false;
    const order = shuffle(PAPERS);
    const draw = () => {
      for (const b of papers.children) b.classList.toggle('in', picked.has(b.dataset.id));
      inside.innerHTML = '';
      for (const p of order.filter((x) => picked.has(x.id))) inside.append(el('span', '', `${p.icon} ${p.label} · ${p.sub}`));
      if (!picked.size) inside.append(el('small', '', 'ריק. לחיצה על דף מכניסה אותו, ולחיצה נוספת מוציאה.'));
      send.disabled = !picked.size;
    };
    order.forEach((p, k) => {
      const b = button('', 'at-sheet');
      b.dataset.id = p.id;
      b.style.setProperty('--turn', `${((k * 37) % 9) - 4}deg`);
      b.append(el('i', 'at-key', String(k + 1)), el('span', 'at-sheet-icon', p.icon), el('b', '', p.label), el('small', '', p.sub));
      b.addEventListener('click', () => {
        fx.click();
        if (!picked.delete(p.id)) picked.add(p.id);
        draw();
      });
      papers.append(b);
    });
    const onKey = (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= papers.children.length) papers.children[n - 1].click();
    };
    document.addEventListener('keydown', onKey);
    onClose(() => document.removeEventListener('keydown', onKey));
    desk.append(el('h2', 'at-title', 'התיק של ברקים: מה נכנס?'), note, papers, folder);
    root.append(desk);
    draw();
    send.addEventListener('click', () => {
      fx.click();
      const missing = PAPERS.filter((p) => p.need && !picked.has(p.id));
      if (missing.length && !warned) {
        warned = true;
        const wrong = PAPERS.find((p) => p.why && picked.has(p.id));
        say.hidden = false;
        say.className = 'at-verdict bad';
        say.textContent = `${wrong ? `${wrong.why}. ` : ''}${missing.length === 1 ? 'חסר מסמך אחד' : `חסרים ${missing.length} מסמכים`} מהרשימה. לבדוק שוב, או לשלוח ככה?`;
        send.textContent = 'לשלוח בכל זאת';
        fx.bad();
        return;
      }
      close({ complete: !missing.length, missing: missing.map((p) => `${p.label} (${p.sub})`), extra: picked.has('rec') });
    });
  });
}

/** The temptation of סילון: a flashy ad for a course nobody needs. Resolves to true if the player bought it. */
export function courseAd(game) {
  return paperScreen(game, 'at-ad-screen', async (card, close) => {
    card.classList.add('at-ad');
    card.append(
      el('span', 'at-burst', 'רק היום!'),
      el('p', 'at-eyebrow', 'פרסומת · של המשחק'),
      el('h2', 'at-title', 'מרתון הכנה למבחן המקצועי של סילון'),
      el('p', 'at-line', 'שלושה ימים, חוברת, ו"שאלות שתמיד חוזרות". 1,490 ₪.'),
    );
    dev('לסגור את הפרסומת');
    const { index } = await choose(card, ['לסגור את הפרסומת', 'לקנות. ליתר ביטחון']);
    dev(null);
    card.querySelector('.at-choices').remove();
    const bought = index === 1;
    card.append(
      el('p', `at-verdict ${bought ? 'bad' : 'good'}`, bought ? 'קנית. במשחק אין על זה בונוס.' : 'נכון, ככה כתוב בדף הרשמי.'),
      el('p', 'at-quote', '"אין צורך להתכונן למבחן!"'),
      el('p', 'at-line', 'דף סילון באתר מתגייסים (רשמי, 24.3.2026).'),
    );
    await next(card, 'הבנתי');
    close(bought);
  });
}

// ---------- Time goes by ----------

const MONTHS = ['פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳'];

/** A strip of months with a marker that moves. `done`: what was already played in the psagot stage, in one line. */
export function monthStrip(game, { from, to, title, lines = [] }) {
  return paperScreen(game, 'at-months-screen', async (card, close) => {
    card.append(el('h2', 'at-title', title));
    const strip = el('div', 'at-months');
    MONTHS.forEach((m, k) => strip.append(el('span', k < from ? 'past' : '', m)));
    const pin = el('i', 'at-pin');
    pin.style.insetInlineStart = `${((from + 0.5) / MONTHS.length) * 100}%`;
    strip.append(pin);
    card.append(strip);
    const list = el('ul', 'at-done-list');
    card.append(list);
    await wait(350);
    pin.style.insetInlineStart = `${((to + 0.5) / MONTHS.length) * 100}%`;
    for (const line of lines) {
      const li = el('li', line.quiet ? 'quiet' : '', line.text);
      list.append(li);
      fx.tick();
      await wait(380);
    }
    [...strip.children].slice(0, to).forEach((n) => n.classList.add('past'));
    await next(card);
    close();
  });
}

// ---------- The interview ----------

/**
 * A drawn interview. `look`: 'zoom' | 'table' | 'chairs'; people: [{ look, role }]. script(api): api.say(text, who),
 * api.ask(text, options, who) → index, api.note(text) puts a line in the interviewer's notes.
 */
export function interviewScene(game, { look, place, people, extra = '' }, script) {
  return showScreen(game, `at-screen at-talk-screen at-talk-${look}`, async (root, close) => {
    const stage = el('div', 'at-talk');
    const back = el('div', 'at-talk-room');
    back.append(el('span', 'at-place', place));
    const line = el('div', 'at-talk-people');
    const seats = people.map((p) => {
      const seat = el('div', 'at-seat');
      seat.append(person(p.look), el('small', '', p.role));
      line.append(seat);
      return seat;
    });
    back.append(line);
    if (look === 'zoom') {
      const self = el('div', 'at-self');
      self.append(person('me'), el('small', '', 'אני'));
      back.append(self);
      const bar = el('div', 'at-zoom-bar');
      for (const [icon, label] of [['🎙️', 'מיקרופון'], ['🎥', 'וידאו'], ['💬', 'צ׳אט'], ['📞', 'יציאה']]) {
        const b = el('span', '');
        b.append(el('i', '', icon), el('small', '', label));
        bar.append(b);
      }
      back.append(bar);
    } else back.append(el('div', 'at-table'));
    const notes = el('ul', 'at-notes');
    notes.hidden = true;
    const box = el('div', 'at-talk-box');
    const speaker = el('b', 'at-speaker', '');
    const text = el('p', 'at-talk-text', '');
    const answers = el('div', '');
    box.append(speaker, text, answers);
    stage.append(back, notes, box, ribbon(extra));
    root.append(stage);

    const speak = (line, who) => {
      seats.forEach((s, k) => s.classList.toggle('speaking', k === who));
      speaker.textContent = people[who].role;
      text.textContent = line;
      answers.innerHTML = '';
    };
    const api = {
      async say(line, who = 0) {
        speak(line, who);
        await next(answers, 'המשך');
      },
      async ask(line, options, who = 0) {
        speak(line, who);
        const { index } = await choose(answers, options);
        return index;
      },
      note(line, good) {
        notes.hidden = false;
        notes.append(el('li', good ? 'good' : '', line));
        fx.key();
      },
      seats,
    };
    close(await script(api));
  });
}

// ---------- The university says yes or no ----------

/** The two parts of the sechem filling up to the bar. */
export function sechemMeter(game, { id, value, bagrut, psy }) {
  const uni = UNI[id];
  return paperScreen(game, 'at-uni-screen', async (card, close) => {
    const ok = value >= uni.bar;
    card.append(el('p', 'at-eyebrow', uni.name), el('h2', 'at-title', 'גם האוניברסיטה צריכה להגיד כן'));
    const meter = el('div', 'at-meter');
    const scale = (v) => `${Math.max(0, Math.min(100, ((v - 70) / 30) * 100))}%`;
    const fill = el('i', 'at-meter-fill');
    const bar = el('span', 'at-meter-bar');
    bar.style.insetInlineStart = scale(uni.bar);
    bar.append(el('b', '', `הרף ${uni.bar}`));
    meter.append(fill, bar);
    const number = el('p', 'at-big-number', '…');
    card.append(meter, number);
    await wait(500);
    fill.style.width = scale(value);
    fx.tick();
    await wait(1200);
    fill.classList.add(ok ? 'good' : 'bad');
    number.textContent = `הסכם שלך: ${value}`;
    (ok ? fx.done : fx.fail)();
    card.append(
      el('p', `at-verdict ${ok ? 'good' : 'bad'}`, ok ? 'התקבלת ללימודים.' : 'הסכם מתחת לרף. בלי קבלה לאוניברסיטה אין תוכנית.'),
      el('p', 'at-line', `פסיכומטרי ${psy}, ממוצע בגרות ${bagrut}.`),
      el('p', 'at-ribbon', `${uni.source}. הנוסחה והממוצע של המשחק.${id === 'silon' ? ' רשמי (24.3.2026): קבלה לטכניון היא תנאי הכרחי.' : ''}`),
    );
    await next(card);
    close(ok);
  });
}

/** בינה: 80/20 inside 75/25, built up as one bar. */
export function weightedMeter(game, { interview, shaul, acad, day, final, pass }) {
  return paperScreen(game, 'at-uni-screen', async (card, close) => {
    const ok = final >= pass;
    card.append(el('p', 'at-eyebrow', 'רפואת שיניים · האוניברסיטה העברית'), el('h2', 'at-title', 'כך מחברים את הציון'));
    const pct = (v) => `${Math.round(v * 100)}`;
    const build = async (parts) => {
      const row = el('div', 'at-stack-bar');
      for (const [name, weight, value, color] of parts) {
        const seg = el('span', '');
        seg.style.flex = `${weight} 1 0`;
        seg.style.setProperty('--c', color);
        const fill = el('i');
        seg.append(fill, el('b', '', `${name}`), el('small', '', `${weight}% · ${pct(value)}`));
        row.append(seg);
        setTimeout(() => (fill.style.width = `${value * 100}%`), 150);
      }
      card.append(row);
      fx.tick();
      await wait(900);
    };
    card.append(el('p', 'at-line', 'יום הראיונות:'));
    await build([['ראיון', 80, interview, '#2c6f8f'], ['שאלון', 20, shaul, '#8a6fc0']]);
    card.append(el('p', 'at-line', `ציון היום: ${pct(day)}. ועכשיו עם הנתונים הלימודיים:`));
    await build([['יום הראיונות', 75, day, '#2c6f8f'], ['לימודים', 25, acad, '#c07a2c']]);
    (ok ? fx.done : fx.fail)();
    card.append(
      el('p', 'at-big-number', `הציון הסופי: ${pct(final)}`),
      el('p', `at-verdict ${ok ? 'good' : 'bad'}`, ok ? `מעל הרף של המשחק (${pct(pass)}).` : `מתחת לרף של המשחק (${pct(pass)}).`),
      el('p', 'at-ribbon', 'המשקלים רשמיים (מחזור תשפ״ח). הציונים, הסולם והרף של המשחק.'),
    );
    await next(card);
    close(ok);
  });
}

// ---------- The end card ----------

/** gates: [[name, true | false | null]] (null = did not get there). Resolves to the id of the clicked button. */
export function resultScreen(game, { program: p, state, headline, detail, gates, lines, note, buttons }) {
  return showScreen(game, 'at-screen at-hall-screen at-result-screen', async (root, close) => {
    const hall = el('div', 'at-hall at-result');
    const door = doorNode(p, { state: null });
    door.classList.add('big');
    const card = el('div', 'at-paper');
    card.append(el('p', 'at-eyebrow', `${p.icon} ${p.name} · ${p.study}`), el('h2', 'at-title sms-outcome', headline));
    const strip = el('ol', 'at-gates');
    for (const [name, ok] of gates) {
      const li = el('li', ok === true ? 'yes' : ok === false ? 'no' : 'skip');
      li.append(el('i', '', ok === true ? '✓' : ok === false ? '✕' : '·'), el('span', '', name));
      strip.append(li);
    }
    card.append(strip);
    for (const line of detail) card.append(el('p', 'at-line', line));
    if (lines.length) {
      const list = el('ul', 'at-score-list');
      for (const [name, value] of lines) {
        const li = el('li');
        li.append(el('span', '', name), el('strong', '', value));
        list.append(li);
      }
      card.append(el('p', 'at-eyebrow', 'איך היה לך (רק במשחק)'), list);
    }
    card.append(el('p', 'at-ribbon', note));
    const row = el('div', 'at-actions');
    for (const b of buttons) {
      const node = button(b.label, `at-btn${b.secondary ? ' ghost' : ''}`);
      node.dataset.id = b.id;
      node.addEventListener('click', () => {
        fx.click();
        close(b.id);
      });
      row.append(node);
    }
    card.append(row);
    hall.append(door, card);
    root.append(hall);
    await wait(600);
    door.setState(state, true);
    if (state === 'open') fx.done();
  });
}
