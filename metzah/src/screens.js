import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
// The look of the choice buttons (mt-choice, mt-key, mt-text) and the pick lists comes with the shared test day.
import { rankList } from '../../pilot-path/shared/test-day.js';
import { BAG, QUESTIONNAIRE, CASE, CONTRADICTIONS, ACTIONS, NO_EVIDENCE, ROUNDS, REACTIONS, CANDIDATES, ASSESSORS, MP_ROLES } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Packing the bag the night before. Anything can go in; resolves to the set of packed ids. */
export function packBag(game) {
  return showScreen(game, 'mz-screen', (root, close) => {
    const card = el('div', 'mz-card');
    card.append(
      el('p', 'pp-eyebrow', 'ערב לפני יום המיון · 21:30'),
      el('h2', 'pp-title', 'מה נכנס לתיק?'),
      el('p', 'pp-sub', 'לחצו על מה שלוקחים. לחיצה נוספת מוציאה. מחר יום של כ־8 שעות.'),
    );
    const grid = el('div', 'bag-grid');
    const packed = new Set();
    for (const item of BAG) {
      const b = button('', 'bag-item mz-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'mz-icon', item.icon), el('span', '', item.label));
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
    const go = button('סוגרים את התיק');
    go.addEventListener('click', () => {
      fx.click();
      close(packed);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
  });
}

/** Station 1: the biographical questionnaire, one question at a time. Resolves to { [id]: index }. */
export function bioQuestionnaire(game) {
  return showScreen(game, 'mz-screen', async (root, close) => {
    const card = el('div', 'mz-card mz-form');
    root.append(card);
    await introCard(card, {
      eyebrow: 'תחנה 1 · 08:30',
      title: 'שאלון ביוגרפי',
      lines: [
        'רשמי (2023): שאלון שנועד להכיר אותך מעבר לנתונים.',
        'אין כאן תשובה נכונה. עונים מה שהכי קרוב אלייך.',
        'במשחק: שתיים מהתשובות יחזרו בריאיון, ושם בודקים אם הסיפור עקבי (השאלות של המשחק).',
      ],
      keys: [{ keys: ['1', '2', '3'], text: 'בחירת תשובה (או לחיצה)' }],
      practice: false,
      startLabel: 'מתחילים למלא',
    });
    const answers = {};
    for (const [i, item] of QUESTIONNAIRE.entries()) {
      card.innerHTML = '';
      const head = el('div', 'mz-form-head');
      head.append(el('b', '', 'שאלון ביוגרפי · מצ״ח'), el('span', '', `שאלה ${i + 1} מתוך ${QUESTIONNAIRE.length}`));
      const bar = el('div', 'pp-bar');
      const fill = el('i');
      fill.style.width = `${(i / QUESTIONNAIRE.length) * 100}%`;
      bar.append(fill);
      card.append(head, bar, el('p', 'mz-q', item.q));
      const list = el('div', 'kh-list mz-choices');
      card.append(list);
      answers[item.id] = await new Promise((resolve) => {
        const pick = (k) => {
          fx.click();
          document.removeEventListener('keydown', onKey);
          resolve(k);
        };
        const onKey = (e) => {
          if (e.repeat) return; // a held key must not answer the next questions too
          const n = Number(e.key);
          if (n >= 1 && n <= item.choices.length) pick(n - 1);
        };
        document.addEventListener('keydown', onKey);
        item.choices.forEach((text, k) => {
          const b = button('', 'mt-choice kh-wide');
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
          b.addEventListener('click', () => pick(k));
          list.append(b);
          if (k === 0) b.focus();
        });
      });
    }
    card.innerHTML = '';
    card.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'השאלון נאסף. עוברים לאולם לשיחת הפתיחה.'));
    await wait(1300);
    close(answers);
  });
}

const pairKey = (a, b) => [a, b].sort().join('|');
const LINE_TEXT = Object.fromEntries(CASE.docs.flatMap((d) => d.lines.map((l) => [l.id, { text: l.text, doc: d.title }])));

/** Which contradiction (if any) a marked pair of lines is. */
function matchPair(a, b) {
  const key = pairKey(a, b);
  return CONTRADICTIONS.find((c) => c.pairs.some(([x, y]) => pairKey(x, y) === key)) ?? null;
}

/**
 * Station 3, part 1: read the case file alone and mark pairs of lines that contradict each other (90 seconds).
 * No feedback until the end, like a real test. Resolves to { found: [contradiction ids], wrong, marks, score 0..1 }.
 */
export function caseFile(game) {
  return showScreen(game, 'mz-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-case');
    root.append(card);
    await introCard(card, {
      eyebrow: 'תחנה 3 · סימולציה · חלק א׳ · 10:30',
      title: 'קריאה אישית: סתירות בתיק',
      lines: [
        `לפני הדיון, כל אחד/ת מקבל/ת לבד את אותו תיק קצר. יש ${CASE.seconds} שניות.`,
        'מסמנים שתי שורות שסותרות זו את זו: לוחצים על שורה אחת, ואז על השורה שסותרת אותה.',
        `אפשר עד ${CASE.maxMarks} סימונים. סימון שגוי מוריד חצי נקודה. התוצאה מופיעה רק בסוף.`,
        'מה שתמצא/י כאן ישמש אותך בדיון הקבוצתי.',
      ],
      keys: [
        { keys: ['לחיצה'], text: 'שורה, ואז שורה שסותרת אותה' },
        { keys: ['Tab', 'Enter'], text: 'אותו דבר מהמקלדת' },
      ],
      note: 'התיק, העדויות והסתירות הם <b>של המשחק</b>. התרחיש של הסימולציה האמיתית לא פורסם.',
      practice: false,
      startLabel: 'פותחים את התיק',
    });
    card.innerHTML = '';

    const head = el('div', 'mz-case-head');
    const clock = el('span', 'mz-clock', '');
    const count = el('span', 'mz-count', '');
    head.append(el('b', '', CASE.title), count, clock);
    const brief = el('p', 'mz-brief', CASE.brief);
    const docs = el('div', 'mz-docs');
    const lineButtons = new Map();
    for (const doc of CASE.docs) {
      const box = el('section', `mz-doc mz-doc-${doc.id}`);
      box.append(el('h3', '', `${doc.icon} ${doc.title}`));
      for (const line of doc.lines) {
        const b = button('', 'mz-line');
        b.dataset.id = line.id;
        b.append(el('span', 'mz-line-text', line.text), el('span', 'mz-badges', ''));
        b.addEventListener('click', () => pickLine(line.id));
        lineButtons.set(line.id, b);
        box.append(b);
      }
      docs.append(box);
    }
    const tray = el('div', 'mz-tray');
    const trayTitle = el('p', 'mz-tray-title', '');
    const marksList = el('ol', 'mz-marks');
    const hint = el('p', 'mz-hint', 'בחר/י שורה ראשונה.');
    const finishBtn = button('סיימתי', 'pp-btn mz-finish');
    tray.append(trayTitle, marksList, hint, finishBtn);
    card.append(head, brief, docs, tray);

    let selected = null;
    let marks = [];
    let left = CASE.seconds;
    let done = false;

    function refresh() {
      count.textContent = `סימונים: ${marks.length}/${CASE.maxMarks}`;
      clock.textContent = `${left} שנ׳`;
      clock.classList.toggle('low', left <= 15);
      trayTitle.textContent = marks.length ? 'הסתירות שסימנת' : 'עוד לא סימנת סתירות';
      for (const [id, b] of lineButtons) {
        b.classList.toggle('selected', selected === id);
        const nums = marks.map((m, k) => (m.includes(id) ? k + 1 : 0)).filter(Boolean);
        b.classList.toggle('marked', nums.length > 0);
        b.querySelector('.mz-badges').textContent = nums.join(' ');
      }
      marksList.innerHTML = '';
      marks.forEach(([a, b], k) => {
        const li = el('li', 'mz-mark');
        li.append(el('span', '', `"${LINE_TEXT[a].text}" ↔ "${LINE_TEXT[b].text}"`));
        if (!done) {
          const x = button('הסר', 'mz-remove');
          x.setAttribute('aria-label', `להסיר את סימון ${k + 1}`);
          x.addEventListener('click', () => {
            fx.click();
            marks.splice(k, 1);
            refresh();
          });
          li.append(x);
        }
        marksList.append(li);
      });
    }

    function pickLine(id) {
      if (done) return;
      fx.click();
      if (selected === null) {
        selected = id;
        hint.textContent = 'עכשיו בחר/י את השורה שסותרת אותה (או לחץ/י שוב לביטול).';
      } else if (selected === id) {
        selected = null;
        hint.textContent = 'בחר/י שורה ראשונה.';
      } else {
        const key = pairKey(selected, id);
        if (marks.some(([a, b]) => pairKey(a, b) === key)) hint.textContent = 'את הזוג הזה כבר סימנת.';
        else if (marks.length >= CASE.maxMarks) hint.textContent = `אפשר עד ${CASE.maxMarks} סימונים. הסר/י אחד כדי להוסיף.`;
        else {
          marks.push([selected, id]);
          hint.textContent = 'נרשם. אפשר להמשיך לחפש, או ללחוץ "סיימתי".';
        }
        selected = null;
      }
      refresh();
    }

    const timer = setInterval(() => {
      left--;
      if (left <= 0) {
        left = 0;
        finish(true); // finish() draws the verdicts itself; another refresh() here would wipe them
        return;
      }
      refresh();
    }, 1000);
    onClose(() => {
      clearInterval(timer);
      if (import.meta.env.DEV) delete window.__metzahCase;
    });
    if (import.meta.env.DEV) window.__metzahCase = { pairs: CONTRADICTIONS.map((c) => c.pairs[0]), decoys: [['d1', 'g2'], ['d3', 'g4'], ['a1', 'g1']] };

    finishBtn.addEventListener('click', () => finish(false));

    function finish(timeUp) {
      if (done) return;
      done = true;
      clearInterval(timer);
      selected = null;
      const found = new Set();
      let wrong = 0;
      const verdicts = marks.map(([a, b]) => {
        const c = matchPair(a, b);
        if (c) found.add(c.id);
        else wrong++;
        return c;
      });
      const score = Math.max(0, Math.min(1, (found.size - 0.5 * wrong) / CONTRADICTIONS.length));
      refresh();
      for (const b of lineButtons.values()) b.disabled = true;
      [...marksList.children].forEach((li, k) => li.classList.add(verdicts[k] ? 'good' : 'bad'));
      [...marksList.children].forEach((li, k) => li.append(el('small', '', verdicts[k] ? ` ✓ ${verdicts[k].label}` : ' ✗ לא סתירה')));
      const missed = CONTRADICTIONS.filter((c) => !found.has(c.id));
      hint.textContent = `${timeUp ? 'הזמן נגמר. ' : ''}מצאת ${found.size} מתוך ${CONTRADICTIONS.length} סתירות${wrong ? `, ו־${wrong} סימונים שגויים` : ''}.`;
      if (missed.length) {
        const miss = el('ul', 'mz-missed');
        for (const c of missed) miss.append(el('li', '', `פספסת (${c.label}): ${c.say}.`));
        tray.insertBefore(miss, finishBtn);
      }
      fx[found.size === CONTRADICTIONS.length && !wrong ? 'done' : 'ok']?.();
      finishBtn.textContent = 'לדיון הקבוצתי';
      finishBtn.onclick = () => {
        fx.click();
        close({ found: [...found], wrong, marks: marks.length, score });
      };
      finishBtn.focus();
    }

    refresh();
    lineButtons.values().next().value?.focus();
  });
}

/** The sentence a proposal leans on: the first contradiction you found, in the order this round prefers. */
function evidenceFor(round, found) {
  const order = [['time', 'rider', 'key'], ['key', 'rider', 'time'], ['rider', 'key', 'time']][round] ?? ['time', 'key', 'rider'];
  const id = order.find((x) => found.includes(x));
  return id ? CONTRADICTIONS.find((c) => c.id === id).say : null;
}

const ACTION_ORDER = ['propose', 'summarize', 'support', 'takeover', 'silent', 'argue'];
// The game's own. Six options of one or two lines each take 20–30 s just to read, so 30 s per round was too tight.
const ROUND_SECONDS = 45;

/**
 * Station 3, part 2: the group discussion. Ten candidates (you and nine others), two assessors with clipboards, three
 * timed rounds, one action per round. Resolves to { team 0..1, dom 0..100, fit 0..1, actions: [key] }.
 */
export function discussion(game, { found = [] } = {}) {
  return showScreen(game, 'mz-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-talk');
    root.append(card);
    await introCard(card, {
      eyebrow: 'תחנה 3 · סימולציה · חלק ב׳ · 11:00',
      title: 'דיון קבוצתי: עשרה סביב שולחן',
      lines: [
        'רשמי (2023): סימולציה בקבוצות של כעשרה מלש״בים, שבודקת עבודת צוות, דומיננטיות והתאמה לתכונות התפקיד.',
        'הקבוצה צריכה להחליט את מי מתשאלים קודם ומה שואלים. שלושה סבבים, ובכל סבב פעולה אחת שלך.',
        `יש ${ROUND_SECONDS} שניות לכל סבב. מי שלא בחר/ה בזמן, שתק/ה.`,
        'טיפ רשמי ממפקד המיון: לא בהכרח צריך להיות הכי אסרטיבי/ת והכי דומיננטי/ת בקבוצה.',
      ],
      keys: [{ keys: ['1', '–', '6'], text: 'בחירת פעולה (או לחיצה)' }],
      note: 'הדמויות, המשימה, המדדים והאזור הטוב בדומיננטיות (35–65) הם <b>של המשחק</b>.',
      practice: false,
      startLabel: 'מתיישבים',
    });
    card.innerHTML = '';

    const head = el('div', 'mz-talk-head');
    const roundTitle = el('b', '', '');
    const clock = el('span', 'mz-clock', '');
    head.append(roundTitle, clock);
    const timebar = el('div', 'kh-timebar');
    const timefill = el('span', '');
    timebar.append(timefill);

    // The table: nine others and you, with the two assessors at the side.
    const table = el('div', 'mz-table');
    const seats = new Map();
    const people = [...CANDIDATES.slice(0, 5), { id: 'me', name: 'את/ה' }, ...CANDIDATES.slice(5)];
    for (const [k, p] of people.entries()) {
      if (k === 5) table.append(el('div', 'mz-desk', '📂 התיק · עשרה עותקים · השולחן'));
      const seat = el('div', `mz-seat${p.id === 'me' ? ' me' : ''}`);
      seat.append(el('span', 'mz-seat-face', p.id === 'me' ? '🙋' : '🧑'), el('small', '', p.name));
      seats.set(p.name, seat);
      table.append(seat);
    }
    const watchers = el('div', 'mz-watchers');
    for (const a of ASSESSORS) {
      const w = el('div', 'mz-watcher');
      w.append(el('span', '', a.icon), el('small', '', a.name));
      seats.set(a.name, w);
      watchers.append(w);
    }
    const feed = el('div', 'mz-feed');
    feed.setAttribute('aria-live', 'polite');
    const actions = el('div', 'kh-list mz-actions');
    card.append(head, timebar, table, watchers, feed, actions);

    const speak = async (name, text, ms = 650) => {
      const line = el('p', `mz-say${name === 'את/ה' ? ' me' : ''}${name.startsWith('מאבח') ? ' watch' : ''}`);
      line.append(el('b', '', `${name}: `), el('span', '', text));
      feed.append(line);
      while (feed.children.length > 6) feed.firstChild.remove();
      feed.scrollTop = feed.scrollHeight;
      const seat = seats.get(name);
      seat?.classList.add('talking');
      await wait(ms);
      seat?.classList.remove('talking');
    };

    let timer = null;
    let offKey = null;
    onClose(() => {
      clearInterval(timer);
      offKey?.();
    });

    const picks = [];
    let team = 0;
    let fit = 0;
    let dom = 0;
    for (const [r, round] of ROUNDS.entries()) {
      roundTitle.textContent = round.title;
      actions.innerHTML = '';
      clock.textContent = '';
      timefill.style.transition = 'none';
      timefill.style.width = '100%';
      await speak(round.from, round.say, 700);
      for (const [name, text] of round.open) await speak(name, text, 600);

      const ev = evidenceFor(r, found);
      const choice = await new Promise((resolve) => {
        let left = ROUND_SECONDS;
        const pick = (key) => {
          clearInterval(timer);
          offKey?.();
          offKey = null;
          resolve(key);
        };
        const order = shuffle(ACTION_ORDER);
        order.forEach((key, k) => {
          const text = typeof round.text[key] === 'function' ? round.text[key](ev) : round.text[key];
          const b = button('', 'mt-choice kh-wide');
          b.dataset.act = key;
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
          b.addEventListener('click', () => {
            fx.click();
            pick(key);
          });
          actions.append(b);
          if (k === 0) b.focus();
        });
        const onKey = (e) => {
          if (e.repeat) return;
          const n = Number(e.key);
          if (n >= 1 && n <= order.length) pick(order[n - 1]);
        };
        document.addEventListener('keydown', onKey);
        offKey = () => document.removeEventListener('keydown', onKey);
        clock.textContent = `${left} שנ׳`;
        requestAnimationFrame(() => {
          timefill.style.transition = `width ${left}s linear`;
          timefill.style.width = '0%';
        });
        timer = setInterval(() => {
          left--;
          clock.textContent = `${Math.max(0, left)} שנ׳`;
          clock.classList.toggle('low', left <= 5);
          if (left <= 0) pick('silent');
        }, 1000);
      });
      const chosenText = [...actions.children].find((b) => b.dataset.act === choice)?.querySelector('.mt-text').textContent ?? '';
      actions.innerHTML = '';
      clock.textContent = '';
      picks.push(choice);
      const a = ACTIONS[choice];
      const weak = choice === 'propose' && !ev;
      team += weak ? NO_EVIDENCE.team : a.team;
      fit += weak ? NO_EVIDENCE.fit : a.fit;
      dom += a.dom;
      await speak('את/ה', choice === 'silent' ? '(שותק/ת)' : chosenText, 700);
      const lines = REACTIONS[weak ? 'proposeWeak' : choice];
      for (const [name, text] of lines[r] ?? lines[0]) await speak(name, text, 650);
    }
    roundTitle.textContent = 'הזמן נגמר';
    await speak('מאבחנת א׳', '"תודה. הזמן נגמר. תשאירו את הדפים על השולחן."', 500);
    const next = button('המשך');
    actions.append(next);
    next.focus();
    await new Promise((r) => next.addEventListener('click', () => (fx.click(), r())));
    const n = ROUNDS.length;
    close({ team: team / n, fit: fit / n, dom: Math.min(100, dom), actions: picks });
  });
}

/** The MP basic-training questionnaire: rank the six roles (2021 article). Resolves to the ids in order. */
export function rankRoles(game, { girl = false } = {}) {
  return showScreen(game, 'mz-screen', async (root, close) => {
    const card = el('div', 'mz-card');
    card.append(
      el('p', 'pp-eyebrow', 'טירונות פש״ץ · שאלון תפקידים · לפי מקור רשמי מ־2021'),
      el('h2', 'pp-title', 'דרג/י את התפקידים'),
      el('p', 'pp-sub', 'לוחצים לפי סדר העדיפות: הלחיצה הראשונה היא העדיפות הראשונה. אורכי הקורסים מהכתבה הרשמית מ־2021 (ישנה).'),
    );
    root.append(card);
    const items = MP_ROLES.map((r) => ({ ...r, sub: girl && r.id === 'investigator' ? `${r.sub} · לכן לא פתוח לך` : r.sub }));
    const order = await rankList(card, { title: 'שישה תפקידים', items, confirm: 'שולחים את השאלון' });
    close(order);
  });
}

/** The game's own score for the dominance meter: best between 35 and 65. */
export function domScore(dom) {
  if (dom >= 35 && dom <= 65) return 1;
  if (dom < 20) return 0.15;
  if (dom < 35) return 0.7;
  if (dom <= 80) return 0.5;
  return 0.2;
}
