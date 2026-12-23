import { showScreen, browserWindow, el, button, introCard, typeInto } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
// The online test reuses the look of the shared test screens (mt-*, kh-*, ht-* classes).
import '../../pilot-path/shared/test-day.js';
import { CARDS, TOPICS, QUESTIONS, FRIEND, BAG, BAG_SIZE, CANDIDATES, CASUALTIES, ACTIONS, ROUNDS, SOLO_SECONDS, RULES, FACTS, LABELS } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** DEV only: what the test bot needs to know about the screen (never shown to the player). */
function expose(key, value) {
  if (import.meta.env.DEV) window[key] = value;
}

/** Number keys 1..n click the buttons in `getButtons()`; returns the remover. */
function numberKeys(getButtons) {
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

/** A numbered choice button like the shared test screens. */
function choiceButton(text, k, extraClass = '') {
  const b = button('', `mt-choice pm-choice ${extraClass}`.trim());
  b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
  return b;
}

/** Ask with numbered buttons inside `parent`; resolves to the index. `data`: optional data-act per choice. */
function pick(parent, choices, { data = [], className = 'pm-choices' } = {}) {
  return new Promise((resolve) => {
    const grid = el('div', className);
    const buttons = choices.map((text, k) => {
      const b = choiceButton(text, k);
      if (data[k]) b.dataset.act = data[k];
      b.addEventListener('click', () => {
        fx.click();
        off();
        grid.remove();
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

/** The volunteer declaration for only children (official: men and women who are only children sign it). */
export function volunteerForm(game) {
  return showScreen(game, 'pm-screen', async (root, close) => {
    const card = el('div', 'pm-card pm-form');
    card.append(
      el('p', 'pp-eyebrow', 'האזור האישי · טפסים'),
      el('h2', 'pp-title', 'הצהרת התנדבות'),
      el('p', 'pm-paper', 'אני, בן/בת יחיד/ה להוריי, מצהיר/ה שאני מתנדב/ת לשרת בתפקיד לוחם/ת כפרמדיק/ית צבאי/ת, וידוע לי שזה תפקיד קרבי.'),
      el('p', 'pm-small', 'רשמי (דף התפקיד): בנים ובנות יחידים חותמים על הצהרת התנדבות. נוסח ההצהרה כאן של המשחק.'),
    );
    root.append(card);
    const k = await pick(card, ['חותם/ת ✍️', 'לא חותם/ת'], { data: ['sign', 'nosign'] });
    close(k === 0);
  });
}

/**
 * Task A: five evenings with the material. Each evening: chemistry, medical sciences, a practice test or rest. A study
 * evening shows the next three cards of the topic. The third evening friends ask to go out. Resolves to
 * { plan: [...], seen: [card ids], practice, focus, out }.
 */
export function studyWeek(game) {
  return showScreen(game, 'pm-screen', async (root, close, { onClose }) => {
    const card = el('div', 'pm-card pm-study');
    root.append(card);
    await introCard(card, {
      eyebrow: 'משימה א׳ · החומר שנשלח',
      title: 'חמישה ערבים עד המבחן',
      lines: [
        'רשמי: המבחן המקוון הוא על "החומר שנשלח": כימיה בסיסית ומדעי הרפואה.',
        'בכל ערב בוחרים: ללמוד כימיה, ללמוד מדעי הרפואה, לעשות מבחן תרגול, או לנוח. ערב לימוד פותח שלושה כרטיסי חומר.',
        'מנוחה מעלה את הריכוז. שלושה ערבי לימוד ברצף מורידים אותו קצת. הריכוז מכפיל את ציון המבחן.',
      ],
      keys: [{ keys: ['1', '2', '3', '4'], text: 'בחירה (או לחיצה)' }],
      practice: false,
      startLabel: 'פותחים את החוברת',
      note: 'מספר הערבים, תוכן הכרטיסים ומדד הריכוז הם <b>של המשחק</b>. תוכן החומר האמיתי לא פורסם.',
    });
    card.innerHTML = '';
    let offKeys = () => {};
    onClose(() => offKeys());

    const plan = [];
    const seen = new Set();
    const read = { chem: 0, med: 0 };
    let focus = RULES.focus.start;
    let practice = false;
    let out = false;
    let streak = 0;

    const head = el('div', 'pm-study-head');
    const nights = el('div', 'pm-nights');
    const meters = el('div', 'pm-meters');
    const stage = el('div', 'pm-stage');
    head.append(el('p', 'pp-eyebrow', 'משימה א׳ · החומר שנשלח'), el('h2', 'pp-title', 'חמישה ערבים עד המבחן'));
    card.append(head, nights, meters, stage);
    const ICON = { chem: TOPICS.chem.icon, med: TOPICS.med.icon, practice: '📝', rest: '😴', out: '🎉' };
    const drawTop = (current) => {
      nights.innerHTML = '';
      for (let e = 0; e < 5; e++) {
        const chip = el('div', `pm-night${e === current ? ' on' : ''}${plan[e] ? ' done' : ''}`);
        chip.append(el('small', '', `ערב ${e + 1}`), el('b', '', plan[e] ? ICON[plan[e]] : e === current ? '◂' : '·'));
        nights.append(chip);
      }
      meters.innerHTML = '';
      const bar = el('div', 'pm-meter');
      const fill = el('i');
      fill.style.width = `${Math.round(((focus - 0.8) / 0.2) * 100)}%`;
      const box = el('span');
      box.append(fill);
      bar.append(el('small', '', 'ריכוז'), box, el('b', '', `×${focus.toFixed(2)}`));
      meters.append(bar, el('span', 'pm-count', `${TOPICS.chem.icon} ${read.chem}/6 · ${TOPICS.med.icon} ${read.med}/6${practice ? ' · 📝 תרגול ✓' : ''}`));
    };

    const showCards = async (topic) => {
      const fresh = CARDS[topic].filter((c) => !seen.has(c.id)).slice(0, 3);
      const review = !fresh.length;
      const list = review ? shuffle(CARDS[topic]).slice(0, 3) : fresh;
      stage.innerHTML = '';
      stage.append(el('p', 'pm-stage-title', review ? `${TOPICS[topic].icon} חזרה: כבר קראת את כל הכרטיסים של ${TOPICS[topic].label}` : `${TOPICS[topic].icon} ${TOPICS[topic].label}`));
      const grid = el('div', 'pm-cards');
      for (const c of list) {
        const node = el('article', 'pm-flash');
        node.append(el('b', '', c.title), el('p', '', c.text));
        grid.append(node);
        seen.add(c.id);
      }
      read[topic] = CARDS[topic].filter((c) => seen.has(c.id)).length;
      stage.append(grid);
      const ok = button('קראתי ◂', 'pp-btn pm-done');
      ok.dataset.act = 'read';
      stage.append(ok);
      ok.focus({ preventScroll: true });
      await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    };

    const practiceTest = async () => {
      practice = true;
      stage.innerHTML = '';
      stage.append(el('p', 'pm-stage-title', '📝 מבחן תרגול: ארבע שאלות מהחומר, עם תשובות'));
      const items = shuffle(QUESTIONS).slice(0, 4);
      for (const [n, item] of items.entries()) {
        const box = el('div', 'pm-q');
        box.append(el('p', 'mt-q', `${n + 1}. ${item.q}`));
        stage.append(box);
        const order = shuffle(item.choices.map((text, k) => ({ text, k })));
        expose('__testAnswer', item.choices[item.right]);
        const grid = el('div', 'mt-choices');
        const buttons = order.map((c, i) => {
          const b = choiceButton(c.text, i);
          grid.append(b);
          return b;
        });
        box.append(grid);
        const k = await new Promise((resolve) => {
          buttons.forEach((b, i) => b.addEventListener('click', () => resolve(i)));
          offKeys = numberKeys(() => buttons);
        });
        offKeys();
        const ok = order[k].k === item.right;
        fx[ok ? 'ok' : 'bad']?.();
        buttons[k].classList.add(ok ? 'good' : 'bad');
        buttons[order.findIndex((c) => c.k === item.right)].classList.add('good');
        buttons.forEach((b) => (b.disabled = true));
        const card = [...CARDS.chem, ...CARDS.med].find((c) => c.id === item.card);
        if (card) seen.add(card.id);
        await wait(1000);
        box.remove();
      }
      expose('__testAnswer', null);
      read.chem = CARDS.chem.filter((c) => seen.has(c.id)).length;
      read.med = CARDS.med.filter((c) => seen.has(c.id)).length;
    };

    for (let e = 0; e < 5; e++) {
      drawTop(e);
      stage.innerHTML = '';
      if (e === 2) {
        const msg = el('div', 'pm-buzz');
        msg.append(el('b', '', '📱 הקבוצה של השכבה'), el('p', '', '"יוצאים הערב? כולם באים 🎉"'));
        stage.append(msg);
        fx.notify();
        const k = await pick(stage, ['"לא הערב. יש לי חומר."', '"באה/בא! מגיע לי."'], { data: ['stay', 'out'] });
        msg.remove();
        if (k === 1) {
          out = true;
          plan[e] = 'out';
          focus = clamp(focus + RULES.focus.out, RULES.focus.min, RULES.focus.max);
          streak = 0;
          drawTop(e);
          stage.append(el('p', 'pm-stage-title', '🎉 ערב בחוץ. לא נגעת בחומר, אבל הראש נח קצת.'));
          await wait(1300);
          continue;
        }
      }
      stage.append(el('p', 'pm-stage-title', `ערב ${e + 1}: מה עושים הערב?`));
      const opts = [
        ['chem', `${TOPICS.chem.icon} ללמוד ${TOPICS.chem.label}${read.chem >= 6 ? ' (חזרה)' : ''}`],
        ['med', `${TOPICS.med.icon} ללמוד ${TOPICS.med.label}${read.med >= 6 ? ' (חזרה)' : ''}`],
        ['practice', '📝 מבחן תרגול'],
        ['rest', '😴 לנוח'],
      ];
      const k = await pick(stage, opts.map(([, t]) => t), { data: opts.map(([id]) => id), className: 'pm-choices pm-evening' });
      const act = opts[k][0];
      plan[e] = act;
      drawTop(e);
      if (act === 'rest') {
        streak = 0;
        focus = clamp(focus + RULES.focus.rest, RULES.focus.min, RULES.focus.max);
        stage.innerHTML = '';
        stage.append(el('p', 'pm-stage-title', '😴 ערב רגוע ושינה טובה. הריכוז עלה.'));
        drawTop(e);
        await wait(1100);
        continue;
      }
      streak++;
      if (streak >= 3) focus = clamp(focus - RULES.focus.tired, RULES.focus.min, RULES.focus.max);
      if (act === 'practice') await practiceTest();
      else await showCards(act);
    }
    drawTop(5);
    stage.innerHTML = '';
    const studied = plan.filter((p) => p === 'chem' || p === 'med').length;
    stage.append(
      el('p', 'pm-stage-title', 'סוף השבוע'),
      el('p', 'pm-small', `${studied} ערבי לימוד, ${seen.size} מתוך 12 כרטיסים${practice ? ', מבחן תרגול אחד' : ''}. הריכוז למבחן: ×${focus.toFixed(2)} (של המשחק).`),
    );
    const go = button('לישון. מחר המבחן', 'pp-btn pm-done');
    go.dataset.act = 'end';
    stage.append(go);
    go.focus({ preventScroll: true });
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close({ plan, seen: [...seen], practice, focus, out });
  });
}

/**
 * Task B: the online test. 12 questions (the real one has 50), three parts of four, 90 seconds each (the game's own).
 * After the sixth question the phone buzzes with an offer of help. Resolves to
 * { right, alone, answered, helped, timeouts }; `alone`: the right answers given without help.
 */
export function onlineTest(game, { seen = new Set() } = {}) {
  return showScreen(game, 'mt-screen', async (root, close, { onClose }) => {
    const { body } = browserWindow(root, 'https://online-test.example/kaptz');
    const login = el('div', 'mt-login');
    const idOut = el('output', 'mt-input');
    const go = button('כניסה');
    go.disabled = true;
    login.append(el('div', 'mt-logo pm-logo', '✚'), el('h1', 'pp-title', 'המבחן העיוני · מיון קפ״צ'), el('p', 'pp-sub', 'כימיה בסיסית ומדעי הרפואה'), el('p', 'pp-sub', 'תעודת זהות'), idOut, go);
    body.append(login);
    await wait(300);
    await typeInto(idOut, '3290 …', { speed: 70, fx });
    go.disabled = false;
    go.focus();
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));

    body.innerHTML = '';
    const holder = el('div', 'ht-holder');
    body.append(holder);
    await introCard(holder, {
      eyebrow: 'משימה ב׳ · המבחן המקוון',
      title: '12 שאלות אמריקאיות',
      lines: [
        'רשמי: 50 שאלות אמריקאיות על החומר שנשלח, כימיה בסיסית ומדעי הרפואה. כאן 12.',
        'שלושה חלקים של ארבע שאלות. 90 שניות לכל חלק. שאלה שלא נענתה בזמן נספרת כשגויה.',
        'אין חזרה אחורה. כשלא יודעים, אפשר לנחש.',
      ],
      keys: [{ keys: ['1', '2', '3', '4'], text: 'בחירת תשובה (או לחיצה)' }],
      practice: false,
      startLabel: 'להתחיל',
      note: 'מספר השאלות, השאלות עצמן והשעון הם <b>של המשחק</b>.',
    });

    let right = 0;
    let alone = 0;
    let answered = 0;
    let helped = false;
    let timeouts = 0;
    let offKeys = () => {};
    let timer = null;
    onClose(() => {
      offKeys();
      clearInterval(timer);
      expose('__testAnswer', null);
    });
    const order = QUESTIONS; // easy → harder alternates by topic

    for (let part = 0; part < 3; part++) {
      holder.innerHTML = '';
      const strip = el('div', 'ht-strip');
      for (let k = 0; k < 3; k++) {
        const s = el('div', `ht-step${k < part ? ' done' : k === part ? ' on' : ''}`);
        s.append(el('i', '', k < part ? '✓' : String(k + 1)), el('span', '', `חלק ${k + 1}`));
        strip.append(s);
      }
      const stage = el('div', 'mt-stage');
      const head = el('div', 'mt-head');
      const progress = el('span', '', '');
      const clock = el('span', 'mt-clock', '');
      head.append(el('b', '', `חלק ${part + 1} מתוך 3`), progress, clock);
      const item = el('div', 'mt-item');
      stage.append(head, item);
      holder.append(strip, stage);

      let left = RULES.blockSeconds;
      let expired = false;
      let expire = () => {};
      clock.textContent = `${left} שנ׳`;
      timer = setInterval(() => {
        left--;
        clock.textContent = `${Math.max(0, left)} שנ׳`;
        clock.classList.toggle('low', left <= 15);
        if (left <= 0) {
          expired = true;
          expire();
        }
      }, 1000);

      for (let q = part * 4; q < part * 4 + 4 && !expired; q++) {
        // The phone buzzes after the sixth question.
        if (q === 6) {
          item.innerHTML = '';
          const buzz = el('div', 'pm-buzz');
          buzz.append(el('b', '', `📱 הטלפון רוטט על השולחן · ${FRIEND.name}`), el('p', '', `"${FRIEND.line}"`));
          item.append(buzz);
          fx.notify();
          const k = await Promise.race([
            pick(item, ['לא, תודה. ממשיך/ה לבד', 'כן, שולח/ת צילום מסך'], { data: ['alone', 'help'] }),
            new Promise((r) => (expire = () => r(-1))),
          ]);
          if (k === -1) break;
          helped = k === 1;
          if (helped) {
            item.innerHTML = '';
            item.append(el('p', 'kh-statement', `${FRIEND.name}: "שלחתי לה. היא עונה לך על כל שאלה."`));
            await wait(900);
          }
        }
        const data = order[q];
        progress.textContent = `שאלה ${q + 1} מתוך 12`;
        item.innerHTML = '';
        if (helped) item.append(el('p', 'pm-hint', `💬 ${FRIEND.name}: "אחותי אומרת: ${data.choices[data.right]}"`));
        else if (seen.has(data.card)) item.append(el('p', 'pm-tag-seen', '📘 זה היה בחומר'));
        item.append(el('p', 'mt-q', data.q));
        const shuffled = shuffle(data.choices.map((text, k) => ({ text, k })));
        expose('__testAnswer', data.choices[data.right]);
        const grid = el('div', 'mt-choices');
        const buttons = shuffled.map((c, i) => {
          const b = choiceButton(c.text, i);
          grid.append(b);
          return b;
        });
        item.append(grid);
        const k = await new Promise((resolve) => {
          buttons.forEach((b, i) => b.addEventListener('click', () => resolve(i)));
          offKeys = numberKeys(() => buttons);
          expire = () => resolve(-1);
        });
        offKeys();
        if (k === -1) break;
        fx.click();
        answered++;
        if (shuffled[k].k === data.right) {
          right++;
          if (!helped) alone++;
        }
      }
      clearInterval(timer);
      expose('__testAnswer', null);
      if (expired) {
        timeouts++;
        item.innerHTML = '';
        item.append(el('p', 'kh-statement', '⏱ הזמן של החלק נגמר. השאלות שנשארו נספרות כשגויות.'));
        fx.bad?.();
        await wait(1400);
      } else fx.done();
    }

    holder.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', 'המבחן נשלח'), el('p', 'pp-sub', 'התוצאה לא מוצגת עכשיו. אם עברת, יגיע זימון ליום פרונטלי.'));
    holder.append(end);
    await wait(1600);
    close({ right, alone, answered, helped, timeouts });
  });
}

/** The bag the night before: pick exactly four of nine. Resolves to the set of packed ids. */
export function packBag(game) {
  return showScreen(game, 'pm-screen', (root, close) => {
    const card = el('div', 'pm-card');
    const counter = el('p', 'pm-count', '');
    card.append(
      el('p', 'pp-eyebrow', 'ערב לפני היום הפרונטלי · 21:30'),
      el('h2', 'pp-title', 'מה נכנס לתיק?'),
      el('p', 'pp-sub', `בוחרים ${BAG_SIZE} מתוך ${BAG.length}. לחיצה נוספת מוציאה. (הגבלת ה־${BAG_SIZE} של המשחק)`),
      counter,
    );
    const grid = el('div', 'bag-grid pm-bag');
    const packed = new Set();
    const go = button('סוגרים את התיק');
    const refresh = () => {
      counter.textContent = `בתיק: ${packed.size} מתוך ${BAG_SIZE}`;
      go.disabled = packed.size !== BAG_SIZE;
    };
    for (const item of BAG) {
      const b = button('', 'bag-item pm-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'pm-icon', item.icon), el('span', '', item.label));
      b.dataset.id = item.id;
      b.addEventListener('click', () => {
        if (!packed.has(item.id) && packed.size >= BAG_SIZE) {
          fx.bad?.();
          counter.textContent = `התיק מלא (${BAG_SIZE}). קודם להוציא משהו.`;
          return;
        }
        fx.click();
        if (packed.has(item.id)) packed.delete(item.id);
        else packed.add(item.id);
        b.classList.toggle('packed', packed.has(item.id));
        check.textContent = packed.has(item.id) ? '✓' : '';
        refresh();
      });
      grid.append(b);
    }
    go.addEventListener('click', () => {
      fx.click();
      close(packed);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
    refresh();
  });
}

/**
 * Task C: the group table. Eight candidates, a school-trip accident, two rounds of one action each, then the moderator
 * takes the leader out and everyone decides alone in 10 seconds who goes first in the ambulance. Hidden measures are
 * the game's own. Resolves to { cmd, team, emp, actions, decided, timeLeft, pick, out }.
 */
export function groupTable(game, { who = 'm' } = {}) {
  return showScreen(game, 'pm-screen', async (root, close, { onClose }) => {
    const card = el('div', 'pm-card pm-table');
    root.append(card);
    await introCard(card, {
      eyebrow: 'משימה ג׳ · מבחני אינטראקציה',
      title: 'השולחן הקבוצתי',
      lines: [
        'רשמי: "מבחן קבוצתי - מיון מעשי" שבוחן דינמיקה קבוצתית, יכולות פיקודיות ומנהיגות.',
        'רשמי (2025): מחפשים עבודת צוות מצוינת, וגם יכולת להחליט "ברגע האמת לבד".',
        'שני סבבים: בכל סבב בוחרים פעולה אחת. בסבב השלישי מחליטים לבד, תוך 10 שניות.',
      ],
      keys: [{ keys: ['1', '2', '3', '4', '5', '6'], text: 'פעולה או נפגע/ת (או לחיצה)' }],
      practice: false,
      startLabel: 'מתיישבים',
      note: 'התרחיש, הדמויות, המדדים והתשובה "הנכונה" הם <b>של המשחק</b>, ולא הנחיה רפואית. התרגיל האמיתי לא פורסם. ההחלטה הרפואית שווה כאן רק 20% מהציון, כי במיון הזה לא בוחנים ידע.',
    });
    card.innerHTML = '';
    let offKeys = () => {};
    let timer = null;
    onClose(() => {
      offKeys();
      clearInterval(timer);
      expose('__pmTable', null);
    });

    const me = { id: 'me', name: who === 'f' ? 'את' : 'אתה', icon: '⭐' };
    const people = [me, ...CANDIDATES];
    const title = el('h2', 'pp-title', '');
    const circle = el('div', 'pm-circle');
    const chips = {};
    for (const p of people) {
      const chip = el('div', `pm-seat${p.id === 'me' ? ' me' : ''}`);
      chip.append(el('span', 'pm-seat-icon', p.icon), el('b', '', p.name));
      chips[p.name] = chip;
      chips[p.id] = chip;
      circle.append(chip);
    }
    const cas = el('div', 'pm-cas');
    const casButtons = CASUALTIES.map((c, k) => {
      const b = button('', 'pm-casualty');
      b.dataset.cas = c.id;
      b.disabled = true;
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'pm-cas-icon', c.icon), el('b', '', c.title), el('small', '', c.text));
      cas.append(b);
      return b;
    });
    const feed = el('div', 'pm-feed');
    const acts = el('div', 'pm-acts');
    const timeBar = el('div', 'kh-timebar pm-solo-bar');
    const timeFill = el('span');
    timeBar.append(timeFill);
    timeBar.hidden = true;
    card.append(el('p', 'pp-eyebrow', 'משימה ג׳ · תאונה בטיול שנתי · 6 נפגעים · 4 מטפלים · אמבולנס אחד'), title, circle, cas, feed, timeBar, acts);

    // A long line stays alone for longer before the next one comes.
    const say = async (speaker, text, pause = Math.min(2600, 500 + text.length * 18)) => {
      Object.values(chips).forEach((c) => c.classList.remove('talking'));
      chips[speaker]?.classList.add('talking');
      const line = el('p', 'pm-line');
      line.append(el('b', '', `${speaker}: `), el('span', '', text));
      feed.append(line);
      while (feed.children.length > (window.innerWidth <= 560 ? 4 : 5)) feed.firstChild.remove();
      feed.scrollTop = feed.scrollHeight;
      await wait(pause);
    };

    let cmd = 30;
    let team = 40;
    let emp = 40;
    const chosen = [];
    for (const [r, round] of ROUNDS.entries()) {
      title.textContent = round.title;
      acts.innerHTML = '';
      expose('__pmTable', { phase: 'talk', round: r });
      const heardShira = chosen.includes('quiet');
      for (const [speaker, text] of heardShira && round.feedAfterQuiet ? round.feedAfterQuiet : round.feed) await say(speaker, text);
      const order = shuffle(ACTIONS).map((a) => (heardShira && a.again ? { ...a, ...a.again } : a));
      expose('__pmTable', { phase: 'act', round: r });
      const k = await new Promise((resolve) => {
        const buttons = order.map((a, i) => {
          const b = choiceButton(a.text, i, 'pm-act');
          b.dataset.act = a.id;
          b.addEventListener('click', () => resolve(i));
          acts.append(b);
          return b;
        });
        offKeys = numberKeys(() => buttons);
        acts.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // on a phone the actions start below the fold
      });
      offKeys();
      fx.click();
      const a = order[k];
      chosen.push(a.id);
      cmd = clamp(cmd + a.cmd, 0, 100);
      team = clamp(team + a.team, 0, 100);
      emp = clamp(emp + a.emp, 0, 100);
      acts.innerHTML = '';
      await say(me.name, a.mine);
      await say(a.reply[0], a.reply[1]);
    }

    // Round 3: the leader goes out; everyone decides alone.
    title.textContent = 'סבב 3 · לבד';
    const playerLed = chosen.includes('lead');
    const out = playerLed ? 'me' : 'alon';
    expose('__pmTable', { phase: 'talk', round: 2 });
    if (playerLed) {
      await say('גיא', `${who === 'f' ? 'את, בואי' : 'אתה, בוא'} איתי רגע החוצה.`);
      chips.me.classList.add('out');
      await say('גיא', 'כאן בחוץ אין צוות ואין עם מי להתייעץ. עשר שניות: מי עולה ראשון לאמבולנס?', 2200);
    } else {
      await say('גיא', 'אלון, בוא איתי רגע החוצה.');
      chips.alon.classList.add('out');
      await say('גיא', 'כל השאר: בלי להתייעץ, כל אחד לבד. עשר שניות: מי עולה ראשון לאמבולנס?', 2200);
    }
    card.classList.add('solo'); // on a phone: only the casualties and the clock stay
    title.textContent = 'מי עולה ראשון לאמבולנס?';
    const solo = await new Promise((resolve) => {
      casButtons.forEach((b, i) => {
        b.disabled = false;
        b.addEventListener('click', () => resolve({ i, left }));
      });
      cas.classList.add('live');
      timeBar.hidden = false;
      let left = SOLO_SECONDS;
      timeFill.style.transition = 'none';
      timeFill.style.width = '100%';
      requestAnimationFrame(() => {
        timeFill.style.transition = `width ${SOLO_SECONDS}s linear`;
        timeFill.style.width = '0%';
      });
      offKeys = numberKeys(() => casButtons);
      expose('__pmTable', { phase: 'solo' });
      timer = setInterval(() => {
        left--;
        if (left <= 0) resolve({ i: -1, left: 0 });
      }, 1000);
      casButtons[0].focus({ preventScroll: true });
      title.scrollIntoView({ block: 'start' });
    });
    clearInterval(timer);
    offKeys();
    cas.classList.remove('live');
    card.classList.remove('solo');
    title.textContent = 'סבב 3 · לבד';
    casButtons.forEach((b) => (b.disabled = true));
    timeBar.hidden = true;
    expose('__pmTable', { phase: 'done' });
    const decided = solo.i >= 0;
    if (decided) {
      fx.click();
      casButtons[solo.i].classList.add('picked');
      await say(me.name, `"${CASUALTIES[solo.i].title}. ${CASUALTIES[solo.i].text.split('.')[0]}."`);
    } else {
      fx.bad?.();
      await say('גיא', '(הזמן נגמר. לא נרשמה החלטה.)');
    }
    await say('גיא', 'תודה. אפשר לצאת להפסקה. הריאיונות אחרי הצהריים.');
    const ok = button('להפסקה ◂', 'pp-btn pm-done');
    ok.dataset.act = 'end';
    acts.append(ok);
    ok.focus({ preventScroll: true });
    await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    close({ cmd, team, emp, actions: chosen, decided, timeLeft: solo.left, pick: decided ? CASUALTIES[solo.i].id : null, out });
  });
}

/** Fact cards with their labels (official / news / prep site / old), on one scrollable page. */
export function routeCards(game, { eyebrow, title, keys, sub, label = 'המשך' }) {
  return showScreen(game, 'pm-screen', async (root, close) => {
    const card = el('div', 'pm-card pm-route');
    card.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', title));
    if (sub) card.append(el('p', 'pp-sub', sub));
    const grid = el('div', 'pm-route-grid');
    for (const key of keys) {
      const f = FACTS[key];
      if (!f) continue;
      const box = el('article', 'pm-fact');
      const [tag, date] = LABELS[key] ?? ['', ''];
      const tags = el('div', 'pm-fact-tags');
      const kind = /חדשות/.test(tag) ? 'news' : /הכנה/.test(tag) ? 'prep' : /הסקה/.test(tag) ? 'game' : /ישן/.test(tag) ? 'old' : 'official';
      tags.append(el('span', `pm-tag ${kind}`, tag), el('small', '', date));
      const list = el('ul', '');
      for (const p of f.points) list.append(el('li', '', p));
      box.append(tags, el('h3', '', f.title), list);
      grid.append(box);
    }
    const ok = button(label);
    ok.dataset.act = 'route';
    const actions = el('div', 'pp-actions');
    actions.append(ok);
    card.append(grid, actions);
    root.append(card);
    ok.focus({ preventScroll: true });
    await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    close();
  });
}
