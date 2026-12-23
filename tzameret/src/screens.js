import { showScreen, el, button, typeInto } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { createRoom, createPerson } from './rooms.js';
import { svg } from './people.js';
import {
  gx,
  REGISTER,
  REGISTER_BLOCK,
  BIO_QUESTIONS,
  BIO_CARDS,
  BIO_PARTS,
  BIO_PERFECT,
  SUMMONS,
  TRAITS,
  PAIRS,
  TALKS,
  REASONS,
  BOARD,
  MIL_QUESTIONS,
  ORDER_ITEMS,
  RULES,
  ROUTES,
  FACTS,
  LABELS,
  cognitive,
  share,
} from './content.js';
import { wait, shuffle, clamp, expose, sound, numberKeys, source, cardOn, heading, nextButton, draggable, sceneLayout } from './talkbox.js';

// ---------- 1. Two registrations ----------

/** Put the three steps in their real order; then choose a priority and find out that it does not matter. */
export function registerScreen(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const card = cardOn(root);
    heading(card, 'האזור האישי · סוף י״א', 'נרשמים פעמיים', 'שלושה צעדים. לוחצים עליהם לפי הסדר.');
    const grid = el('div', 'tz-steps');
    const info = el('p', 'tz-info', '');
    card.append(grid, info);
    let at = 0;
    let wrong = 0;
    let tiles = shuffle(REGISTER);
    if (tiles.every((s, i) => s === REGISTER[i])) tiles = [tiles[2], tiles[0], tiles[1]]; // never in order from the start
    const buttons = tiles.map((step, i) => {
      const b = button('', 'tz-step');
      b.dataset.id = step.id;
      b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-step-icon', step.icon), el('b', '', step.title), el('span', '', step.sub), el('small', '', step.when));
      grid.append(b);
      return b;
    });
    const off = numberKeys(() => buttons);
    onClose(off);
    await new Promise((resolve) => {
      for (const b of buttons)
        b.addEventListener('click', () => {
          const id = b.dataset.id;
          if (b.classList.contains('done')) return;
          if (REGISTER[at].id !== id) {
            wrong++;
            fx.bad();
            info.className = 'tz-info warn';
            info.textContent = id === 'uni' ? REGISTER_BLOCK[`uni${at}`] : REGISTER_BLOCK[id];
            b.classList.remove('shake');
            void b.offsetWidth;
            b.classList.add('shake');
            return;
          }
          fx.click();
          b.classList.add('done');
          b.querySelector('.tz-key').textContent = '✓';
          b.style.order = at;
          info.className = 'tz-info good';
          info.textContent = REGISTER[at].done;
          at++;
          if (at === REGISTER.length) resolve();
        });
    });
    off();
    fx.done();
    await wait(700);
    info.remove();
    const q = el('div', 'tz-prio');
    q.append(el('p', 'tz-q', 'בשאלון יש שלוש עדיפויות. באיזה מקום לשים את צמרת?'));
    const row = el('div', 'tz-prio-row');
    q.append(row);
    card.append(q);
    q.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const priority = await new Promise((resolve) => {
      const list = [1, 2, 3].map((n) => {
        const b = button(`עדיפות ${n}`, 'tz-chipbtn');
        b.dataset.id = `p${n}`;
        b.addEventListener('click', () => {
          fx.click();
          offP();
          list.forEach((x) => (x.disabled = true));
          b.classList.add('on');
          resolve(n);
        });
        row.append(b);
        return b;
      });
      const offP = numberKeys(() => list);
      onClose(offP);
    });
    q.append(el('p', 'tz-verdict', priority === 1 ? 'אפשר. זה לא מעלה את הסיכוי.' : 'גם זה בסדר. זה לא מוריד את הסיכוי.'), source('register', who));
    await nextButton(card, 'המשך לנתונים');
    close({ priority, wrong });
  });
}

// ---------- 2. The numbers ----------

/** Two sliders and a live cognitive score, by the official formula. Resolves to { psy, bagrut, y, demo }. */
export function gatesScreen(game, { who, psy = 720, bagrut = 116, dapar = null, fromPsagot = false }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root);
    heading(card, 'האזור האישי · הנתונים', 'מה יש לך ביד?', fromPsagot ? 'הפסיכומטרי הגיע מהשלב של פסגות. אפשר לשנות.' : 'מזיזים את שני הפסים.');
    const slider = (label, id, min, max, step, value) => {
      const row = el('label', 'tz-slider');
      const input = el('input');
      Object.assign(input, { type: 'range', min, max, step, value, id });
      const out = el('output', '', String(value));
      row.append(el('span', '', label), out, input);
      card.append(row);
      return { input, out };
    };
    const a = slider('פסיכומטרי', 'tz-psy', 600, 780, 5, clamp(Math.round(psy / 5) * 5, 600, 780));
    const b = slider('ממוצע בגרות, עם הבונוסים', 'tz-bag', 100, 124, 1, bagrut);

    const LO = 22.5;
    const HI = 27;
    const x = (v) => `${clamp(((v - LO) / (HI - LO)) * 100, 1, 99)}%`;
    const gauge = el('div', 'tz-gauge');
    const last = el('div', 'tz-gauge-line');
    last.style.insetInlineStart = x(RULES.cutoff);
    last.append(el('small', '', 'הסף האחרון שפורסם: 24.750'));
    const me = el('div', 'tz-gauge-me');
    const meLabel = el('b', '');
    me.append(meLabel);
    gauge.append(last, me);
    const verdict = el('p', 'tz-verdict');
    const gates = el('div', 'tz-gates');
    card.append(el('p', 'tz-small', 'הציון הקוגניטיבי שלך:'), gauge, verdict, gates);
    const gate = (text) => {
      const g = el('span', 'tz-gate', text);
      gates.append(g);
      return g;
    };
    const gPsy = gate('');
    gate('אנגלית 120 ✓ (הנחה של המשחק)').classList.add('ok');
    if (dapar != null) gate(`דפ״ר ${dapar} · צריך 60 ${dapar >= RULES.gateDapar ? '✓' : '✗'}`).classList.add(dapar >= RULES.gateDapar ? 'ok' : 'no');
    let y = 0;
    const draw = () => {
      const p = Number(a.input.value);
      const g = Number(b.input.value);
      y = cognitive(p, g);
      a.out.textContent = p;
      b.out.textContent = g;
      me.style.insetInlineStart = x(y);
      meLabel.textContent = y.toFixed(2);
      const ok = p >= RULES.gatePsy;
      gPsy.className = `tz-gate ${ok ? 'ok' : 'no'}`;
      gPsy.textContent = `פסיכומטרי ${p} · צריך 680 ${ok ? '✓' : '✗'}`;
      const over = y >= RULES.cutoff + RULES.cutoffSpread;
      const near = Math.abs(y - RULES.cutoff) < RULES.cutoffSpread;
      me.className = `tz-gauge-me ${over ? 'ok' : near ? 'near' : 'no'}`;
      verdict.textContent = near ? 'ממש על הסף. מה יהיה השנה? יודעים רק בספטמבר.' : over ? 'מעל הסף של השנה שעברה. הסף של השנה נקבע רק בספטמבר.' : 'מתחת לסף של השנה שעברה. אפשר להמשיך, ובספטמבר לגלות.';
    };
    a.input.addEventListener('input', draw);
    b.input.addEventListener('input', draw);
    draw();
    // The sources stand under the button, so that the button is on the first screen of a phone as well.
    const place = el('div', '');
    card.append(place, source('gates', who), source('two', who), source('formula', who));
    for (;;) {
      const row = await nextButton(place, 'אלה הנתונים שלי');
      row.remove();
      const p = Number(a.input.value);
      const lowPsy = p < RULES.gatePsy;
      const lowDapar = dapar != null && dapar < RULES.gateDapar;
      if (!lowPsy && !lowDapar) {
        close({ psy: p, bagrut: Number(b.input.value), y, demo: null });
        return;
      }
      // Under a threshold: say it plainly.
      const stop = el('div', 'tz-stop');
      stop.append(
        el('h3', '', '✋ במציאות עוצרים כאן'),
        el('p', '', [lowPsy ? `פסיכומטרי ${p} נמוך מ־680.` : '', lowDapar ? `דפ״ר ${dapar} נמוך מ־60.` : ''].filter(Boolean).join(' ') + ' מי שמתחת לסף לא ממשיך/ה למיון.'),
        el('p', '', 'במשחק אפשר להמשיך כהדגמה, רק כדי לראות את התחנות.'),
      );
      const actions = el('div', 'pp-actions tz-actions');
      const back = button('לשנות את הנתונים', 'pp-btn secondary');
      back.dataset.act = 'back';
      const demo = button('להמשיך כהדגמה', 'pp-btn');
      demo.dataset.act = 'demo';
      if (lowPsy) actions.append(back);
      actions.append(demo);
      stop.append(actions);
      place.append(stop);
      stop.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const go = await new Promise((r) => {
        back.addEventListener('click', () => r(false));
        demo.addEventListener('click', () => r(true));
      });
      fx.click();
      stop.remove();
      if (go) {
        close({ psy: p, bagrut: Number(b.input.value), y, demo: lowPsy ? 'psy' : 'dapar' });
        return;
      }
    }
  });
}

/** Three weeks after קינן שפי, and no message. What does it mean? */
export function silencePhone(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root, 'narrow');
    heading(card, 'אחרי קינן שפי · יום המיון לקצונה של העתודה', 'שלושה שבועות בלי הודעה');
    const phone = el('div', 'tz-emptyphone');
    phone.append(el('span', '', '📵'), el('b', '', 'אין הודעות חדשות'));
    card.append(phone, el('p', 'tz-q', 'מה זה אומר?'));
    const grid = el('div', 'tz-choices');
    card.append(grid);
    const k = await new Promise((resolve) => {
      const list = ['כנראה נכשלתי', 'עברתי'].map((text, i) => {
        const b = button('', 'tz-choice');
        b.dataset.id = `k${i}`;
        b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-choice-text', text));
        b.addEventListener('click', () => {
          fx.click();
          off();
          resolve(i);
        });
        grid.append(b);
        return b;
      });
      const off = numberKeys(() => list);
    });
    grid.remove();
    card.append(el('p', 'tz-verdict', k === 1 ? 'נכון. כאן שקט הוא חדשות טובות.' : 'דווקא לא. כאן שקט הוא חדשות טובות.'), source('keinan', who));
    await nextButton(card, 'המשך');
    close(k);
  });
}

// ---------- 3. The biographical questionnaire ----------

/** Task A: four questions, eight stories, 175 minutes. Resolves to { ratio, answers }. */
export function bioScreen(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const intro = cardOn(root, 'tz-intro');
    heading(intro, 'משימה א׳ · מרכז בחינות של מאל״ו · יוני', 'השאלון על החיים שלך');
    const rules = el('ol', 'tz-rules');
    for (const [icon, text] of [
      ['🗂️', 'לכל שאלה בוחרים סיפור אחד מהכרטיסים.'],
      ['✍️', 'אחר כך בונים את התשובה משלושה חלקים.'],
      ['🚫', 'רק מהתיכון והלאה. סיפור אחר לכל שאלה.'],
    ]) {
      const li = el('li');
      li.append(el('span', 'tz-rule-icon', icon), el('span', '', text));
      rules.append(li);
    }
    intro.append(rules, source('bio', who), source('typed', who), el('p', 'tz-small', 'כאן ארבע שאלות. השאלות, הסיפורים והניקוד הם של המשחק.'));
    await nextButton(intro, 'להתיישב מול המחשב');
    intro.remove();

    const card = cardOn(root, 'tz-exam');
    const head = el('div', 'tz-exam-head');
    const steps = el('div', 'tz-dots');
    const clock = el('div', 'tz-clock small', '');
    head.append(steps, clock);
    const question = el('h2', 'pp-title tz-question');
    const paper = el('div', 'tz-paper');
    const tray = el('div', 'tz-tray');
    card.append(head, question, paper, tray);

    let left = RULES.bioMinutes;
    let over = false;
    let expire = () => {};
    const showClock = () => {
      clock.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      clock.classList.toggle('low', left < 30);
    };
    showClock();
    const timer = setInterval(() => {
      left = Math.max(0, left - (RULES.bioMinutes / RULES.bioSeconds) * 0.25);
      showClock();
      if (left <= 0 && !over) {
        over = true;
        expire();
      }
    }, 250);
    let offKeys = () => {};
    const drags = [];
    onClose(() => {
      clearInterval(timer);
      offKeys();
      drags.forEach((f) => f());
      expose('__tzBio', null);
    });

    const used = {};
    const answers = [];
    for (const [n, q] of BIO_QUESTIONS.entries()) {
      steps.innerHTML = '';
      BIO_QUESTIONS.forEach((_, i) => steps.append(el('span', `tz-dot${i < n ? ' done' : i === n ? ' now' : ''}`, String(i + 1))));
      if (over) {
        answers.push({ q: q.id, card: null, parts: [], score: 0 });
        continue;
      }
      question.textContent = q.text;
      paper.className = 'tz-paper empty';
      paper.innerHTML = '';
      const hint = el('p', 'tz-paper-hint', matchMedia('(pointer: coarse)').matches ? 'בוחרים סיפור אחד: לחיצה על כרטיס.' : 'בוחרים סיפור אחד: לחיצה, או גרירה לדף.');
      paper.append(hint);
      tray.innerHTML = '';
      tray.className = 'tz-tray cards';
      card.classList.remove('writing');
      expose('__tzBio', { phase: 'card', q: q.id, best: q.best, ok: q.ok, used: { ...used } });

      const story = await new Promise((resolve) => {
        expire = () => resolve(null);
        const pickCard = (c, node) => {
          if (over) return;
          if (c.old) {
            fx.bad();
            paper.classList.add('warn');
            hint.textContent = 'לא מתקבל: זה קרה בכיתה ה׳. רשמי (מאל״ו, 03.06.2026): לא מספרים על אירועים מלפני התיכון.';
            node.classList.remove('shake');
            void node.offsetWidth;
            node.classList.add('shake');
            node.classList.add('no');
            return;
          }
          if (used[c.id] && !node.dataset.sure) {
            node.dataset.sure = '1';
            fx.bad();
            paper.classList.add('warn');
            hint.textContent = 'כבר סיפרת על זה. רשמי (מאל״ו, 03.06.2026): מקרה אחר לכל שאלה. לחיצה נוספת תבחר בו בכל זאת.';
            return;
          }
          fx.click();
          resolve(c);
        };
        const nodes = BIO_CARDS.map((c, i) => {
          const b = button('', `tz-story${used[c.id] ? ' used' : ''}`);
          b.dataset.id = c.id;
          b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-story-icon', c.icon), el('b', '', c.title), el('small', '', used[c.id] ? 'כבר סיפרת' : c.when));
          b.addEventListener('click', () => !b.dataset.dragged && pickCard(c, b));
          drags.push(
            draggable(b, {
              touch: false,
              onDrop: (x, y) => {
                const r = paper.getBoundingClientRect();
                if (x > r.left && x < r.right && y > r.top - 20 && y < r.bottom + 20) pickCard(c, b);
              },
            }),
          );
          tray.append(b);
          return b;
        });
        offKeys = numberKeys(() => nodes);
      });
      offKeys();
      if (!story) {
        answers.push({ q: q.id, card: null, parts: [], score: 0 });
        continue;
      }
      expose('__tzBio', { phase: 'typing' });
      const again = Boolean(used[story.id]);
      used[story.id] = true;

      // Build the answer: the first line is written; three more parts out of five.
      card.classList.add('writing');
      paper.className = 'tz-paper';
      paper.innerHTML = '';
      const first = el('p', 'tz-written');
      const slots = [0, 1, 2].map((i) => {
        const s = el('div', 'tz-slot');
        s.append(el('span', '', String(i + 1)));
        return s;
      });
      paper.append(first, ...slots);
      tray.innerHTML = '';
      tray.className = 'tz-tray parts';
      question.scrollIntoView({ block: 'nearest' });
      await typeInto(first, gx(story.what, who), { speed: 14, fx });
      const parts = [];
      const note = el('p', 'tz-small', 'מה עוד לכתוב? שלושה חלקים מתוך חמישה.');
      tray.append(note);
      expose('__tzBio', { phase: 'parts' });
      await new Promise((resolve) => {
        expire = resolve;
        const nodes = shuffle(BIO_PARTS).map((part, i) => {
          const b = button('', 'tz-part');
          b.dataset.id = part.id;
          b.append(el('span', 'tz-key', String(i + 1)), el('span', '', part.label));
          b.addEventListener('click', () => {
            if (parts.length >= 3 || over) return;
            fx.key();
            b.disabled = true;
            b.classList.add('on');
            const slot = slots[parts.length];
            parts.push(part.id);
            slot.classList.add('full');
            slot.innerHTML = '';
            const p = el('p', 'tz-written');
            slot.append(p);
            const text = part.id === 'perfect' ? BIO_PERFECT : gx(story[part.id], who);
            const last = parts.length === 3;
            typeInto(p, text, { speed: 12, fx }).then(() => last && resolve());
          });
          tray.append(b);
          return b;
        });
        // Keep each number on its button, also after some of them were used.
        const onKey = (e) => {
          const k = Number(e.key);
          if (k >= 1 && k <= nodes.length && !nodes[k - 1].disabled) nodes[k - 1].click();
        };
        document.addEventListener('keydown', onKey);
        offKeys = () => document.removeEventListener('keydown', onKey);
      });
      offKeys();
      const fit = q.best.includes(story.id) ? 1 : q.ok.includes(story.id) ? 0.6 : 0.2;
      let score = 0.4 * (again ? 0 : fit) + 0.2 * ['felt', 'did', 'learned'].filter((p) => parts.includes(p)).length;
      if (again) score = Math.min(score, 0.35);
      if (story.notMine) score = Math.min(score, 0.25);
      answers.push({ q: q.id, card: story.id, fit, again, notMine: Boolean(story.notMine), parts, score });
      if (!over) {
        expose('__tzBio', { phase: 'next' });
        tray.innerHTML = '';
        await nextButton(tray, n === BIO_QUESTIONS.length - 1 ? 'להגיש את השאלון' : 'לשאלה הבאה');
      }
    }
    clearInterval(timer);
    expose('__tzBio', null);
    const ratio = answers.reduce((a, x) => a + x.score, 0) / answers.length;
    card.remove();

    // Two raters read it. In real life nobody shows you this.
    const sum = cardOn(root, 'tz-readers');
    heading(sum, 'רק במשחק', over ? 'הזמן נגמר. שני מעריכים קוראים' : 'שני מעריכים קוראים', 'במציאות לא מראים לך את הבדיקה.');
    for (const a of answers) {
      const q = BIO_QUESTIONS.find((x) => x.id === a.q);
      const c = BIO_CARDS.find((x) => x.id === a.card);
      const row = el('div', 'tz-read');
      const words = el('div', '');
      words.append(el('b', '', q.text), el('small', '', c ? `${c.icon} ${c.title}` : 'בלי תשובה'));
      const marks = el('div', 'tz-marks');
      const mark = (ok, text) => marks.append(el('span', `tz-mark ${ok ? 'ok' : 'no'}`, `${ok ? '✓' : '✗'} ${text}`));
      if (c) {
        if (a.notMine) mark(false, 'זה לא קרה לך');
        else if (a.again) mark(false, 'סיפור שכבר סופר');
        else mark(a.fit === 1, a.fit === 1 ? 'סיפור מתאים' : 'הסיפור רק קרוב לשאלה');
        mark(a.parts.includes('felt'), 'רגש');
        mark(a.parts.includes('did'), 'מעשה');
        mark(a.parts.includes('learned'), 'לקח');
        if (a.parts.includes('perfect')) mark(false, 'סוף מושלם מדי');
      } else mark(false, 'נגמר הזמן');
      const s = Math.round(a.score * 10);
      const two = el('div', 'tz-two');
      two.append(el('span', '', String(clamp(s, 0, 10))), el('span', '', String(clamp(s + (a.score > 0.3 && a.score < 0.95 ? 1 : 0), 0, 10))));
      row.append(words, marks, two);
      sum.append(row);
    }
    sum.append(source('raters', who));
    fx.done();
    await nextButton(sum, 'לצאת מהמרכז');
    close({ ratio, answers, over });
  });
}

// ---------- 4. 48 hours ----------

/** The invitation mail with a running clock. Resolves to { late, laters, prep }. */
export function summonsScreen(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const card = cardOn(root, 'narrow tz-mail');
    card.append(el('p', 'pp-eyebrow', 'דואר נכנס · תחילת יולי'), el('h2', 'pp-title', 'הזמנה למרכז ההערכה'));
    const big = el('div', 'tz-hours');
    const time = el('b', '', '48:00');
    big.append(time, el('small', '', 'שעות ודקות שנשארו להרשמה'));
    const body = el('div', 'tz-mail-body');
    card.append(big, body);
    let left = 48 * 60;
    let expire = () => {};
    let running = true;
    const draw = () => {
      time.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      big.classList.toggle('low', left < 12 * 60);
    };
    const timer = setInterval(() => {
      if (!running) return;
      left = Math.max(0, left - ((48 * 60) / RULES.hoursSeconds) * 0.1);
      draw();
      if (left <= 0) {
        running = false;
        expire();
      }
    }, 100);
    onClose(() => clearInterval(timer));
    fx.notify();

    const wind = async (to) => {
      running = false;
      const from = left;
      for (let i = 1; i <= 24; i++) {
        left = from + ((to - from) * i) / 24;
        draw();
        await wait(45);
      }
      running = true;
    };
    let laters = 0;
    let late = false;
    for (;;) {
      body.innerHTML = '';
      const lines = laters ? SUMMONS.later : SUMMONS.mail;
      for (const line of lines) body.append(el('p', '', line));
      const actions = el('div', 'pp-actions tz-actions');
      const now = button('להירשם ולשלם עכשיו');
      now.dataset.act = 'now';
      const later = button('אחר כך', 'pp-btn secondary');
      later.dataset.act = 'later';
      actions.append(now, later);
      body.append(actions);
      const k = await new Promise((r) => {
        now.addEventListener('click', () => r('now'));
        later.addEventListener('click', () => r('later'));
        expire = () => r('expired');
      });
      if (k === 'now') {
        fx.click();
        break;
      }
      if (k === 'later') {
        fx.click();
        laters++;
        if (laters < 2) {
          body.innerHTML = '';
          body.append(el('p', 'tz-direction', 'הימים עוברים…'));
          await wind(19 * 60);
          fx.notify();
          continue;
        }
        body.innerHTML = '';
        body.append(el('p', 'tz-direction', 'הימים עוברים…'));
        await wind(0);
      }
      late = true;
      break;
    }
    running = false;
    clearInterval(timer);
    body.innerHTML = '';
    if (late) {
      fx.fail();
      left = 0;
      draw();
      body.append(el('p', 'tz-verdict bad', 'הקישור נסגר. 48 השעות עברו.'), source('h48', who));
      await nextButton(body, 'המשך');
      close({ late: true, laters, prep: null });
      return;
    }
    fx.ok();
    body.append(el('p', 'tz-verdict', '✓ נרשמת. גם הצהרת הבריאות נשלחה.'), source('h48', who), source('price', who));
    await nextButton(body, 'איך מתכוננים?');
    card.remove();

    const prepCard = cardOn(root);
    heading(prepCard, 'שלושה שבועות עד התחנות', 'איך מתכוננים?', 'בוחרים דרך אחת. ההשפעה שלה היא של המשחק.');
    const grid = el('div', 'tz-steps');
    prepCard.append(grid);
    const prep = await new Promise((resolve) => {
      const list = SUMMONS.preps.map((p, i) => {
        const b = button('', 'tz-step');
        b.dataset.id = p.id;
        b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-step-icon', p.icon), el('b', '', p.title), el('span', '', p.sub));
        b.addEventListener('click', () => {
          fx.click();
          off();
          list.forEach((x) => (x.disabled = true));
          b.classList.add('done');
          resolve(p);
        });
        grid.append(b);
        return b;
      });
      const off = numberKeys(() => list);
    });
    prepCard.append(el('p', 'tz-verdict', gx(prep.after, who)), source(prep.id === 'memorize' ? 'natural' : 'course', who));
    await nextButton(prepCard, 'ליום התחנות');
    close({ late: false, laters, prep: prep.id });
  });
}

// ---------- 6. שאו״ל ----------

/** Task C: eight pairs of sentences, then five bars. No score, no right or wrong. */
export function shaulScreen(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const card = cardOn(root, 'tz-shaul');
    heading(card, 'משימה ג׳ · שאו״ל', 'איזה משפט יותר אתם?'.replace('אתם', who === 'f' ? 'את' : 'אתה'));
    const dots = el('div', 'tz-dots');
    const row = el('div', 'tz-pair');
    card.append(dots, row, source('shaul', who));
    const count = {};
    const seen = {};
    let off = () => {};
    onClose(() => off());
    for (const [n, pair] of PAIRS.entries()) {
      dots.innerHTML = '';
      PAIRS.forEach((_, i) => dots.append(el('span', `tz-dot tiny${i < n ? ' done' : i === n ? ' now' : ''}`)));
      row.innerHTML = '';
      pair.forEach(([t]) => (seen[t] = (seen[t] ?? 0) + 1));
      await new Promise((resolve) => {
        const nodes = pair.map(([trait, text], i) => {
          const b = button('', 'tz-sentence');
          b.dataset.id = trait;
          b.append(el('span', 'tz-key', String(i + 1)), el('span', '', gx(text, who)));
          b.addEventListener('click', () => {
            if (row.classList.contains('picked')) return;
            fx.click();
            count[trait] = (count[trait] ?? 0) + 1;
            row.classList.add('picked');
            b.classList.add('on');
            setTimeout(() => {
              row.classList.remove('picked');
              resolve();
            }, 260);
          });
          row.append(b);
          return b;
        });
        off = numberKeys(() => nodes);
      });
      off();
    }
    card.innerHTML = '';
    heading(card, 'שאו״ל · סוף', 'ככה סימנת');
    const bars = el('div', 'tz-traits');
    for (const [id, name] of Object.entries(TRAITS)) {
      const r = el('div', 'tz-trait');
      const bar = el('div', 'tz-bar big');
      const fill = el('i');
      bar.append(fill);
      r.append(el('span', '', name), bar, el('b', '', `${count[id] ?? 0}/${seen[id]}`));
      bars.append(r);
      setTimeout(() => (fill.style.width = `${Math.round(((count[id] ?? 0) / seen[id]) * 100)}%`), 80);
    }
    card.append(bars, el('p', 'tz-small', 'אין כאן נכון ולא נכון, ואין ציון. מאל״ו לא מפרסם איך מחשבים. המשפטים הם של המשחק.'));
    await nextButton(card, 'סוף היום');
    close({ count, seen });
  });
}

// ---------- 7. The score ----------

export function scoreScreen(game, { who, mirkam, domains, bio }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root, 'tz-score');
    heading(card, 'דוא״ל ממאל״ו · אוגוסט', 'ציון המרק״ם');
    const W = 640;
    const X = (v) => 20 + ((250 - v) / 100) * (W - 40); // 150 on the right, like the reading direction
    const pic = svg('svg', { viewBox: `0 0 ${W} 210`, class: 'tz-curve' });
    const bell = (v) => 160 - 130 * Math.exp(-((v - 200) ** 2) / 800);
    let d = `M ${X(150)} 160`;
    for (let v = 150; v <= 250; v += 2) d += ` L ${X(v).toFixed(1)} ${bell(v).toFixed(1)}`;
    svg('path', { d: `${d} L ${X(250)} 160 Z`, class: 'tz-curve-all' }, pic);
    const under = svg('path', { class: 'tz-curve-under' }, pic);
    svg('path', { d: `M ${X(250)} 160 H ${X(150)}`, stroke: '#8fa6b4', 'stroke-width': 2 }, pic);
    for (const v of [150, 200, 250]) {
      const t = svg('text', { x: X(v), y: 182, 'text-anchor': 'middle', class: 'tz-axis' }, pic);
      t.textContent = v;
    }
    svg('path', { d: `M ${X(180)} 24 V 168`, class: 'tz-red' }, pic);
    const rt = svg('text', { x: X(180), y: 202, 'text-anchor': 'middle', class: 'tz-axis red' }, pic);
    rt.textContent = '180';
    const mark = svg('g', {}, pic);
    svg('path', { d: 'M 0 18 V 160', class: 'tz-me-line' }, mark);
    svg('circle', { cx: 0, cy: 16, r: 9, class: 'tz-me-dot' }, mark);
    const number = el('div', 'tz-bignum', '150');
    const verdict = el('p', 'tz-verdict', '');
    card.append(number, pic, verdict);
    await wait(500);
    // It runs, overshoots a little, and settles.
    const t0 = performance.now();
    const total = 2600;
    for (;;) {
      const k = Math.min(1, (performance.now() - t0) / total);
      const e = 1 - (1 - k) ** 3;
      const v = 150 + (mirkam - 150) * e + Math.sin(k * 26) * (1 - k) * 9;
      const c = clamp(v, 150, 250);
      number.textContent = Math.round(c);
      mark.setAttribute('transform', `translate(${X(c).toFixed(1)} 0)`);
      let u = `M ${X(150)} 160`;
      for (let x = 150; x <= c; x += 2) u += ` L ${X(x).toFixed(1)} ${bell(x).toFixed(1)}`;
      under.setAttribute('d', `${u} L ${X(c).toFixed(1)} ${bell(c).toFixed(1)} V 160 Z`);
      if (k >= 1) break;
      if (Math.random() < 0.35) tone(300 + c * 2, 0.03, { type: 'triangle', volume: 0.03 });
      await wait(33);
    }
    number.textContent = mirkam;
    const ok = mirkam >= RULES.mirkamPass;
    fx[ok ? 'done' : 'fail']();
    number.classList.add(ok ? 'ok' : 'no');
    verdict.textContent = `${ok ? 'מעל 180. ממשיכים.' : 'מתחת ל־180.'} לפי הסולם, כ־${Math.round(share(mirkam) * 100)}% מהנבחנים היו מתחתיך.`;
    const parts = el('div', 'tz-traits');
    for (const [name, v] of [['השאלון', bio], ['תקשורת', domains[0]], ['התמודדות והובלה', domains[1]], ['בגרות ושיקול דעת', domains[2]]]) {
      const r = el('div', 'tz-trait');
      const bar = el('div', 'tz-bar big');
      const fill = el('i');
      bar.append(fill);
      r.append(el('span', '', name), bar, el('b', '', `${Math.round(v * 100)}%`));
      parts.append(r);
      setTimeout(() => (fill.style.width = `${Math.round(v * 100)}%`), 60);
    }
    const place = el('div', '');
    card.append(parts, place, source(ok ? 'scale' : 'auto', who), el('p', 'tz-small', 'הפירוט וההמרה לציון הם של המשחק: 65% תחנות ו־35% שאלון. מ־2026 מאל״ו שולח שלושה ציונים נפרדים, ולא נמצא מקור איך צמרת משקללת אותם.'));
    await nextButton(place, ok ? 'לחכות לספטמבר' : 'המשך');
    close();
  });
}

// ---------- 8. The cutoff ----------

export function cutoffScreen(game, { who, y, cutoff, demo }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root);
    heading(card, 'ספטמבר · אחרי ציוני הבגרות', 'הסף הקוגניטיבי זז', 'עד היום אף אחד לא ידע איפה הוא יעצור.');
    const LO = Math.min(y, cutoff) - 0.7;
    const HI = Math.max(y, cutoff) + 0.7;
    const x = (v) => ((v - LO) / (HI - LO)) * 100;
    const field = el('div', 'tz-crowd');
    const dots = [];
    for (let i = 0; i < 90; i++) {
      const v = LO + Math.random() * (HI - LO);
      const dot = el('i');
      dot.style.insetInlineStart = `${x(v)}%`;
      dot.style.top = `${10 + Math.random() * 74}%`;
      field.append(dot);
      dots.push({ v, dot });
    }
    const me = el('div', 'tz-crowd-me');
    me.style.insetInlineStart = `${x(y)}%`;
    me.append(el('b', '', who === 'f' ? 'את' : 'אתה'), el('small', '', y.toFixed(3)));
    const line = el('div', 'tz-crowd-line');
    const lineText = el('small', '', '');
    line.append(lineText);
    field.append(me, line);
    const verdict = el('p', 'tz-verdict', ' ');
    card.append(field, verdict);
    const t0 = performance.now();
    const total = 4200;
    for (;;) {
      const k = Math.min(1, (performance.now() - t0) / total);
      const swing = Math.sin(k * 15) * (1 - k) ** 1.4 * (HI - LO) * 0.42;
      const v = clamp(cutoff + swing, LO, HI);
      line.style.insetInlineStart = `${x(v)}%`;
      lineText.textContent = v.toFixed(3);
      for (const c of dots) c.dot.classList.toggle('out', c.v < v);
      me.classList.toggle('out', y < v);
      if (k >= 1) break;
      if (Math.random() < 0.12) fx.tick();
      await wait(33);
    }
    const ok = y >= cutoff;
    fx[ok ? 'ok' : 'fail']();
    verdict.textContent = ok ? `הסף נעצר על ${cutoff.toFixed(3)}. נשארת מעליו.` : `הסף נעצר על ${cutoff.toFixed(3)}. ${y.toFixed(3)} מתחתיו.`;
    if (!ok && demo) card.append(el('p', 'tz-small', 'זו הדגמה, אז ממשיכים. במציאות המסלול כבר נעצר בסף הראשון.'));
    card.append(source('september', who), source('weight', who), el('p', 'tz-small', 'הסף כאן: 24.750 (הסף הרשמי של תשפ״ו), עם שינוי אקראי קטן של המשחק.'));
    await nextButton(card, 'המשך');
    close(ok);
  });
}

// ---------- 9. The Medical Corps day ----------

/** The evening before: one conversation, and three of seven reasons. */
export function eveningScreen(game, { who }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const card = cardOn(root);
    heading(card, 'ספטמבר · ערב לפני יום המיון של חיל הרפואה', 'עם מי לדבר על זה?');
    const grid = el('div', 'tz-steps four');
    card.append(grid);
    let off = () => {};
    onClose(() => off());
    const talk = await new Promise((resolve) => {
      const list = TALKS.map((p, i) => {
        const b = button('', 'tz-step');
        b.dataset.id = p.id;
        b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-step-icon', p.icon), el('b', '', p.title));
        b.addEventListener('click', () => {
          fx.click();
          list.forEach((x) => (x.disabled = true));
          b.classList.add('done');
          resolve(p);
        });
        grid.append(b);
        return b;
      });
      off = numberKeys(() => list);
    });
    off();
    card.append(el('p', 'tz-quote', gx(talk.line, who)), source('talk', who));
    await nextButton(card, 'ואז לחשוב לבד');
    card.innerHTML = '';
    heading(card, 'לפני השינה', 'למה בעצם צמרת?', 'שלוש סיבות. הכנות, לא היפות. הן יחזרו מחר בחדר.');
    const list = el('div', 'tz-reasons');
    card.append(list);
    const picked = [];
    const nodes = REASONS.map((r, i) => {
      const b = button('', 'tz-reason');
      b.dataset.id = r.id;
      b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-step-icon', r.icon), el('span', '', gx(r.label, who)));
      list.append(b);
      return b;
    });
    const count = el('p', 'tz-info', 'נבחרו 0 מתוך 3');
    card.append(count);
    const row = el('div', 'pp-actions tz-actions');
    const go = button('לישון');
    go.dataset.act = 'next';
    go.disabled = true;
    row.append(go);
    card.append(row);
    nodes.forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.id;
        const at = picked.indexOf(id);
        if (at >= 0) picked.splice(at, 1);
        else if (picked.length < 3) picked.push(id);
        else {
          fx.bad();
          count.textContent = 'כבר יש שלוש. לחיצה על סיבה מסומנת מוציאה אותה.';
          return;
        }
        fx.click();
        b.classList.toggle('on', picked.includes(id));
        count.textContent = `נבחרו ${picked.length} מתוך 3`;
        go.disabled = picked.length !== 3;
      }),
    );
    off = numberKeys(() => nodes);
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close({ talk: talk.id, reasons: picked });
  });
}

/**
 * Task D: three people at one table. An answer they "want to hear" scores nothing and is remembered; an honest one brings
 * them closer. Nobody says the result. Resolves to { points, pleasing, log }.
 */
export function boardScreen(game, { who, reasons, talked }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const intro = cardOn(root, 'tz-intro');
    heading(intro, 'משימה ד׳ · הדסה עין כרם, משרדי צמרת', 'יום המיון של חיל הרפואה', 'שלושה אנשים, שולחן אחד, שש שאלות.');
    intro.append(source('milday', who), source('nosource', who));
    await nextButton(intro, 'להיכנס');
    intro.remove();

    const ui = sceneLayout(root, who);
    root.classList.add('in-room');
    ui.hud.append(el('div', 'tz-hud-label', 'חדר המיון · הדסה עין כרם'));
    const dots = el('div', 'tz-dots');
    ui.hud.append(dots);
    const room = createRoom({ kind: 'board', tint: '#e6e2d2' });
    ui.stage.prepend(room.node);
    room.camera();
    const seats = { staff: 418, commander: 600, consultant: 782 };
    const people = {};
    for (const [id, x] of Object.entries(seats)) {
      people[id] = room.add(createPerson(BOARD[id].look), { x, scale: 0.86 });
      people[id].setMood('neutral', { instant: true });
    }
    onClose(() => expose('__tzAsk', null));
    const all = Object.keys(people);
    const mood = (map) => all.forEach((id) => map[id] && people[id].setMood(map[id]));
    const own = REASONS.find((r) => r.id === reasons[0]) ?? REASONS[0];
    let points = 0;
    let pleasing = 0;
    const log = [];
    for (const [n, q] of MIL_QUESTIONS.entries()) {
      dots.innerHTML = '';
      MIL_QUESTIONS.forEach((_, i) => dots.append(el('span', `tz-dot tiny${i < n ? ' done' : i === n ? ' now' : ''}`)));
      const asker = people[q.from];
      const name = `${BOARD[q.from].name} · ${BOARD[q.from].title}`;
      room.light(0);
      mood({ staff: 'neutral', commander: 'neutral', consultant: 'neutral', [q.from]: 'interest' });
      const text = q.q.replace('{reason}', gx(own.label, who));
      if (q.order) {
        const order = await orderTask(ui, name, asker, text);
        const good = order[0] === 'soldier';
        const v = good ? (order[1] === 'brief' ? 2 : 1) : 0;
        points += v;
        log.push({ id: q.id, v });
        mood(v === 2 ? { commander: 'warm', staff: 'interest', consultant: 'interest' } : v === 1 ? { commander: 'neutral' } : { commander: 'skeptic', consultant: 'writing' });
        room.light(v === 2 ? 0.6 : v === 1 ? 0 : -0.5);
        await ui.reply({ name, person: asker, text: v === 2 ? 'החייל, הודעה קצרה, ואז החובש לבד. הבנתי.' : v === 1 ? 'החייל קודם. והמפקד מחכה בלי לדעת למה?' : 'והחייל?' });
        continue;
      }
      // The honest answers of questions 1 and 5 come from what was picked the evening before.
      const choices = q.choices.map((c, i) => ({ ...c, id: `${q.id}${i}`, text: c.best ? own[c.best] : c.text }));
      const { choice } = await ui.ask({ name, person: asker, line: text, choices });
      points += choice.v;
      if (choice.p) pleasing++;
      log.push({ id: q.id, v: choice.v, p: Boolean(choice.p) });
      if (choice.p) {
        // They have heard this one. A look, a note, and distance.
        mood({ staff: 'aside', commander: 'skeptic', consultant: 'writing', [q.from]: q.from === 'commander' ? 'skeptic' : 'closed' });
        room.light(-0.6);
        sound.pen();
        await ui.reply({ name, person: asker, mine: choice.text, text: ['אוקיי. הבנתי.', 'אהה.', 'טוב. נמשיך.', 'כן. שמענו.'][pleasing - 1] ?? 'הבנתי.' });
      } else if (choice.v === 2) {
        mood({ staff: 'interest', commander: 'interest', consultant: 'open', [q.from]: 'warm' });
        room.light(0.7);
        await ui.reply({ name, person: asker, mine: choice.text, text: { why: 'תודה. זה ברור.', job: 'בדיוק. וזה קורה מהר.', fear: 'כן. זה הרבה שנים.', doubt: 'טוב שהיה ספק.', friends: 'זה באמת מוזר. גם לי זה היה.' }[q.id] ?? 'תודה.' });
      } else {
        mood({ [q.from]: 'neutral' });
        room.light(choice.v ? 0 : -0.3);
        await ui.reply({ name, person: asker, mine: choice.text, text: q.id === 'job' ? 'זה חלק קטן מהתפקיד.' : 'הבנתי.' });
      }
      if (q.fact) {
        ui.box.innerHTML = '';
        ui.box.append(source(q.fact, who));
        await nextButton(ui.box, 'המשך');
      }
    }
    if (talked) points = Math.min(12, points + 1);
    room.light(0);
    mood({ staff: 'neutral', commander: 'neutral', consultant: 'neutral' });
    await ui.reply({ name: `${BOARD.commander.name} · ${BOARD.commander.title}`, person: people.commander, text: 'תודה שבאת. התשובה לא נאמרת כאן.', hold: 600 });
    ui.box.innerHTML = '';
    ui.box.append(el('p', 'tz-direction', 'בדרך החוצה. מה כתוב במדריך של צמרת על היום הזה?'), source('honest', who));
    await nextButton(ui.box, 'הביתה, לחכות');
    close({ points, pleasing, log });
  });
}

/** Three things at once: put them in order (tap one after another, or drag them up and down). */
async function orderTask(ui, name, person, text) {
  ui.box.innerHTML = '';
  ui.box.classList.remove('press');
  const p = el('p', 'tz-text');
  const list = el('div', 'tz-order');
  ui.box.append(el('div', 'tz-speaker', name), p);
  await ui.type(p, ui.t(text), person);
  ui.box.append(list);
  let order = shuffle(ORDER_ITEMS);
  const correct = order.map((o) => o.id).join() === 'soldier,brief,medic';
  if (correct) order = [order[2], order[0], order[1]]; // never start from the answer
  const drops = [];
  let from = null;
  const draw = () => {
    drops.splice(0).forEach((f) => f());
    list.innerHTML = '';
    order.forEach((item, i) => {
      const b = button('', 'tz-order-item');
      b.dataset.id = item.id;
      b.append(el('b', '', String(i + 1)), el('span', 'tz-step-icon', item.icon), el('span', '', item.text), el('span', 'tz-grip', '⠿'));
      if (from === i) b.classList.add('on');
      b.addEventListener('click', () => {
        if (b.dataset.dragged) return;
        fx.click();
        if (from === null) from = i;
        else {
          const [x] = order.splice(from, 1);
          order.splice(i, 0, x);
          from = null;
        }
        draw();
      });
      drops.push(
        draggable(b, {
          onDrop: (x, y) => {
            const nodes = [...list.querySelectorAll('.tz-order-item')];
            let to = nodes.findIndex((node) => y < node.getBoundingClientRect().bottom);
            if (to < 0) to = nodes.length - 1;
            const [m] = order.splice(i, 1);
            order.splice(to, 0, m);
            from = null;
            fx.click();
            draw();
          },
        }),
      );
      list.append(b);
    });
  };
  draw();
  const off = numberKeys(() => [...list.querySelectorAll('.tz-order-item')]);
  const foot = el('div', 'tz-order-foot');
  foot.append(el('p', 'tz-small', 'גוררים למקום, או לוחצים על פריט ואז על המקום החדש. סדר העדיפויות הוא של המשחק, לא הנחיה רפואית.'));
  ui.box.append(foot);
  expose('__tzPhase', 'order');
  await nextButton(foot, 'זה הסדר שלי', { focus: false, act: 'order' });
  expose('__tzPhase', null);
  off();
  drops.forEach((f) => f());
  return order.map((o) => o.id);
}

// ---------- 10. The committee ----------

/** You are not in the room. A phone and a mailbox: one of them lights up. */
export function committeeScreen(game, { who, phone }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root, 'tz-wait');
    heading(card, 'סוף ספטמבר · ועדת הקבלה', 'שם מחליטים. כאן מחכים');
    const row = el('div', 'tz-devices');
    const device = (icon, text) => {
      const d = button('', 'tz-device');
      d.disabled = true;
      d.append(el('span', '', icon), el('b', '', text));
      row.append(d);
      return d;
    };
    const tel = device('📞', 'הטלפון');
    const mail = device('✉️', 'הדוא״ל');
    const line = el('p', 'tz-direction', 'מי שהתקבל/ה מקבל/ת שיחה. מי שלא, הודעה.');
    card.append(row, line, source('phone', who), source('phone22', who));
    const days = ['יום ראשון. כלום.', 'יום שני. הטלפון רוטט. זו סבתא.', 'יום שלישי.'];
    for (const [i, d] of days.entries()) {
      await wait(i ? 1300 : 1500);
      line.textContent = d;
      if (i === 1) {
        tel.classList.add('buzz');
        fx.notify();
        setTimeout(() => tel.classList.remove('buzz'), 700);
      } else fx.tick();
    }
    await wait(1400);
    const lit = phone ? tel : mail;
    lit.disabled = false;
    lit.classList.add('lit');
    lit.dataset.act = 'answer';
    line.textContent = phone ? 'מספר לא מוכר מתקשר. לענות?' : 'הגיעה הודעה. לפתוח?';
    if (phone) fx.ring();
    else fx.notify();
    const again = phone ? setInterval(() => fx.ring(), 2200) : 0;
    lit.focus({ preventScroll: true });
    await new Promise((r) => lit.addEventListener('click', r));
    clearInterval(again);
    fx.click();
    close();
  });
}

// ---------- 11. After the answer ----------

/** Another way: four real routes. Resolves to the chosen id. */
export function otherWays(game, { weak }) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    const card = cardOn(root);
    heading(card, 'דרך אחרת', 'הדלת הזאת נסגרה. יש עוד ארבע', weak);
    const grid = el('div', 'tz-steps four');
    card.append(grid);
    const nodes = ROUTES.map((r, i) => {
      const b = button('', 'tz-step');
      b.dataset.id = r.id;
      b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-step-icon', r.icon), el('b', '', r.title));
      grid.append(b);
      return b;
    });
    const info = el('div', 'tz-route');
    card.append(info);
    const row = el('div', 'pp-actions tz-actions');
    const go = button('זו הדרך שלי');
    go.dataset.act = 'next';
    go.disabled = true;
    row.append(go);
    card.append(row);
    let pick = null;
    nodes.forEach((b, i) =>
      b.addEventListener('click', () => {
        fx.click();
        const r = ROUTES[i];
        pick = r.id;
        nodes.forEach((x) => x.classList.toggle('on', x === b));
        info.innerHTML = '';
        const head = el('div', 'tz-src-head');
        head.append(el('span', 'tz-tag', r.tag[0]), el('small', '', r.tag[1]));
        const list = el('ul', '');
        r.points.forEach((p) => list.append(el('li', '', p)));
        info.append(head, list);
        go.disabled = false;
        go.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }),
    );
    const off = numberKeys(() => nodes);
    onClose(off);
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close(pick);
  });
}

/** Fact cards with their labels, on one page. */
export function factCards(game, { eyebrow, title, keys, label = 'המשך' }) {
  return showScreen(game, 'tz-screen', async (root, close) => {
    const card = cardOn(root, 'wide');
    heading(card, eyebrow, title);
    const grid = el('div', 'tz-facts');
    for (const key of keys) {
      const f = FACTS[key];
      const [tag, from] = LABELS[key];
      const box = el('article', 'tz-fact');
      const head = el('div', 'tz-src-head');
      head.append(el('span', `tz-tag ${/חדשות/.test(tag) ? 'news' : /הכנה/.test(tag) ? 'prep' : ''}`, tag), el('small', '', from));
      const list = el('ul', '');
      f.points.forEach((p) => list.append(el('li', '', p)));
      box.append(head, el('h3', '', f.title), list);
      grid.append(box);
    }
    card.append(grid);
    await nextButton(card, label, { act: 'facts' });
    close();
  });
}

