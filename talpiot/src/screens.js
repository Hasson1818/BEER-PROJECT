import { showScreen, browserWindow, el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { MONTHS, PHASES, TIMELINE_NOTE, MAJORS, ACHIEVEMENTS, REQUEST_REASONS, NPC_IDEAS, OWN_IDEAS, QUIET, BRAINSTORM_LABEL, WEIGHTS } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** DEV only: the bots speed up the timed screens with window.__tpSim.speed. */
const speed = () => (import.meta.env.DEV ? window.__tpSim?.speed ?? 1 : 1);

/** Resolve when `b` is clicked (or Enter on it). */
const clicked = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));

// ---------- The timeline of grade 12 ----------

/** The months strip with the parts of the screening; `now` is the part you are in. */
export function timeline(now) {
  const box = el('div', 'tp-timeline');
  const grid = el('div', 'tp-tl-grid');
  MONTHS.forEach((m, k) => {
    const cell = el('span', 'tp-tl-month', m);
    cell.style.gridColumn = String(k + 1);
    grid.append(cell);
  });
  PHASES.forEach((p, row) => {
    const bar = el('span', `tp-tl-bar${p.id === now ? ' on' : ''}${PHASES.findIndex((x) => x.id === now) > row ? ' past' : ''}`, p.label);
    bar.style.gridColumn = `${p.from + 1} / ${p.to + 2}`;
    bar.style.gridRow = String(row + 2);
    bar.title = p.src;
    grid.append(bar);
  });
  box.append(grid, el('p', 'tp-tl-note', TIMELINE_NOTE));
  return box;
}

/** A full-screen "where are we" card between the parts: the timeline, a title and a few lines. */
export function phaseCard(game, { now, eyebrow, title, lines = [], label = 'המשך' }) {
  return showScreen(game, 'tp-screen', async (root, close) => {
    const card = el('div', 'tp-card');
    card.append(el('p', 'pp-eyebrow', eyebrow ?? 'ציר הזמן · כיתה י״ב'), el('h2', 'pp-title', title), timeline(now));
    if (lines.length) {
      const list = el('ul', 'pp-list');
      for (const line of lines) list.append(el('li', '', line));
      card.append(list);
    }
    const go = button(label);
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(actions);
    root.append(card);
    go.focus({ preventScroll: true });
    await clicked(go);
    close();
  });
}

/** The opening card: what the stage is, the parts, and the keys. */
export function introScreen(game) {
  return showScreen(game, 'tp-screen', async (root, close) => {
    const card = el('div', 'tp-card');
    card.append(
      el('p', 'pp-eyebrow', 'תוכניות מצוינות · כולל טירונות קרבית'),
      el('h2', 'pp-title', 'מיון תלפיות'),
      el('p', 'pp-sub', 'תכנית של חיל האוויר ומפא״ת: תואר והכשרה של כ־40 חודשים, ואחריהם שירות קבע (לפי אתרי הכנה וויקיפדיה). למיון לא נרשמים: מאתרים אותך (רשמי).'),
      timeline('located'),
    );
    const steps = el('ol', 'pp-list tp-steps');
    for (const s of [
      'איתור אחרי הצו הראשון, או בקשה חריגה',
      'שאלון מגמות, ושלב מקדים קצר מהבית',
      'יום מבחנים: מתמטיקה, ופיזיקה או לוגיקה',
      'הסדנה, יומיים: משימה עיונית, סיעור רעיונות ודיון קבוצתי',
      'ראיון פסיכולוג (רק לחלק), מבדקי קצונה ותחקיר ביטחוני',
      'ועדה שמתכנסת בלעדיך, ורגע החתימה',
    ])
      steps.append(el('li', '', s));
    card.append(steps);
    const keys = el('div', 'pp-keys');
    for (const [caps, text] of [
      [['W', 'A', 'S', 'D'], 'תנועה בחדר (או הג׳ויסטיק)'],
      [['E'], 'פעולה: הטלפון, הכיסא, המחשב, הדלת'],
      [['1', '2', '3', '4'], 'בחירת תשובה (או לחיצה)'],
    ]) {
      const row = el('div', 'pp-key-item');
      const box = el('span', 'pp-caps');
      for (const c of caps) box.append(el('kbd', 'pp-kbd', c));
      row.append(box, el('span', '', text));
      keys.append(row);
    }
    card.append(keys, el('p', 'pp-note', 'מה רשמי, מה מאתרי הכנה ומה של המשחק: כתוב על כל כרטיס. השאלות, המשימות, הספים והשקלול הם של המשחק.'));
    const go = button('מתחילים');
    const actions = el('div', 'pp-actions');
    const menu = el('a', 'pp-btn secondary tp-link', 'לתפריט הראשי');
    menu.href = '../main-screen/';
    actions.append(go, menu);
    card.append(actions);
    root.append(card);
    go.focus({ preventScroll: true });
    await clicked(go);
    close();
  });
}

// ---------- Forms on the laptop ----------

/** Toggle chips; returns { node, picked: Set }. */
function chips(items, { picked = [], exclusive } = {}) {
  const set = new Set(picked);
  const node = el('div', 'tp-chips');
  const refresh = () => {
    for (const b of node.children) {
      const on = set.has(b.dataset.id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.tp-chip-box').textContent = on ? '✓' : '';
    }
  };
  for (const it of items) {
    const b = button('', 'tp-chip');
    b.dataset.id = it.id;
    b.append(el('span', 'tp-chip-box', ''), el('span', '', it.label ?? it.text));
    b.addEventListener('click', () => {
      fx.click();
      if (set.has(it.id)) set.delete(it.id);
      else {
        if (exclusive === 'single') set.clear();
        if (exclusive && exclusive !== 'single') {
          if (it.id === exclusive) set.clear();
          else set.delete(exclusive);
        }
        set.add(it.id);
      }
      refresh();
    });
    node.append(b);
  }
  refresh();
  return { node, picked: set, refresh };
}

/** The online trends questionnaire. Resolves to { majors: [ids], achievements: [ids] }. */
export function trendsForm(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/talpiot/megamot');
    const page = el('div', 'mt-stage tp-form');
    page.append(el('div', 'mt-head'), el('p', 'kh-statement', 'שאלון מגמות והישגים · מיון תלפיות'), el('p', 'kh-note', 'סמנו את המגמות שאתם לומדים ואת ההישגים שלכם. אין כאן תשובה נכונה, והשאלון לא פוסל.'));
    page.firstChild.append(el('b', '', 'מדור המיון · תכנית תלפיות'));
    const majors = chips(MAJORS, { picked: ['math5'] });
    const ach = chips(ACHIEVEMENTS, { exclusive: 'none' });
    const send = button('שליחת השאלון');
    page.append(el('p', 'tp-label', 'מגמות'), majors.node, el('p', 'tp-label', 'הישגים'), ach.node);
    const actions = el('div', 'pp-actions');
    actions.append(send);
    page.append(actions);
    body.append(page);
    await clicked(send);
    page.innerHTML = '';
    page.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'השאלון נשלח.'));
    await wait(1200);
    close({ majors: [...majors.picked], achievements: [...ach.picked] });
  });
}

/**
 * The exceptional request ("בקשה חריגה"): a reason, science subjects, teachers' recommendations, and for a profile
 * below 72 the medical approvals. Resolves to { reason, math5, physics, recs, medical }.
 */
export function requestForm(game, { lowProfile }) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/talpiot/bakasha');
    const page = el('div', 'mt-stage tp-form');
    page.append(el('div', 'mt-head'), el('p', 'kh-statement', 'בקשה חריגה למדור המיון'), el('p', 'kh-note', 'רשמי: שם, ת״ז, נימוק, מקצועות המדע והציונים בהם, ורצוי גם המלצות מורים.'));
    page.firstChild.append(el('b', '', 'מדור המיון · תכנית תלפיות'));
    const reason = chips(REQUEST_REASONS, { exclusive: 'single' });
    const subjects = chips([
      { id: 'math5', label: 'מתמטיקה 5 יח״ל · ציון 96' },
      { id: 'physics', label: 'פיזיקה 5 יח״ל · ציון 93' },
      { id: 'cs', label: 'מדעי המחשב 5 יח״ל · ציון 98' },
    ]);
    const attach = chips([
      { id: 'recs', label: 'צירפתי המלצות מורים' },
      ...(lowProfile ? [{ id: 'medical', label: 'צירפתי אישורים רפואיים שאוכל לעבור אימון קרבי' }] : []),
    ]);
    page.append(el('p', 'tp-label', 'נימוק'), reason.node, el('p', 'tp-label', 'מקצועות מדע וציונים (סמנו מה שיש לכם)'), subjects.node, el('p', 'tp-label', 'צירופים'), attach.node);
    const warn = el('p', 'tp-warn', '');
    const send = button('שליחת הבקשה');
    const actions = el('div', 'pp-actions');
    actions.append(send);
    page.append(warn, actions);
    body.append(page);
    for (;;) {
      await clicked(send);
      if (reason.picked.size) break;
      warn.textContent = 'צריך לבחור נימוק.';
    }
    page.innerHTML = '';
    page.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'הבקשה נשלחה למדור המיון.'));
    await wait(1200);
    close({
      reason: [...reason.picked][0],
      math5: subjects.picked.has('math5'),
      physics: subjects.picked.has('physics'),
      recs: attach.picked.has('recs'),
      medical: attach.picked.has('medical'),
    });
  });
}

// ---------- Waiting for an answer: the phone, week by week ----------

/** Skip weeks on the phone until `weeks` have passed; then the message `sms` arrives. Resolves when it's read. */
export function waitingPhone(game, { title, weeks = 3, sms, fact }) {
  return showScreen(game, 'tp-screen', async (root, close) => {
    const phone = el('div', 'tp-phone');
    const head = el('div', 'tp-phone-head');
    head.append(el('b', '', title), el('small', '', 'אין הודעות חדשות'));
    const cal = el('div', 'tp-weeks');
    for (let i = 0; i < weeks; i++) cal.append(el('span', '', `שבוע ${i + 1}`));
    const feed = el('div', 'tp-phone-feed');
    if (fact) feed.append(el('p', 'tp-phone-fact', fact));
    const skip = button('לדלג שבוע ⏭');
    phone.append(head, cal, feed, skip);
    root.append(phone);
    skip.focus({ preventScroll: true });
    for (let i = 0; i < weeks; i++) {
      await clicked(skip);
      cal.children[i].classList.add('done');
      head.lastChild.textContent = i < weeks - 1 ? `עברו ${i + 1} שבועות… עדיין כלום` : 'הודעה חדשה!';
    }
    skip.remove();
    const bubble = el('div', 'sms tp-sms');
    bubble.append(el('b', '', sms.from));
    for (const line of sms.text) bubble.append(el('p', 'sms-detail', line));
    feed.append(bubble);
    fx.notify?.();
    const ok = button('פתיחה');
    phone.append(ok);
    ok.focus({ preventScroll: true });
    await clicked(ok);
    close();
  });
}

// ---------- The tension meter in the corridor ----------

/** A small meter drawn on top of a room scene. Returns { set(v) }. */
export function tensionMeter(label = 'מד מתח') {
  const room = [...document.querySelectorAll('.kh-room')].pop();
  const box = el('div', 'tp-meter');
  const fill = el('i');
  const bar = el('span');
  bar.append(fill);
  box.append(el('small', '', label), bar, el('small', 'tp-meter-note', 'של המשחק'));
  room?.append(box);
  return {
    set(v) {
      fill.style.width = `${Math.round(clamp01(v) * 100)}%`;
      fill.classList.toggle('low', v < 0.4);
    },
  };
}

// ---------- Task 2: explain the phenomenon ----------

/**
 * Put 4 reasoning cards in a logical chain; one card in each round doesn't belong. `seconds` per round.
 * Resolves to { score 0..1, rounds: [0..1] }.
 */
export function chainTask(game, { items, seconds }) {
  return showScreen(game, 'tp-screen', async (root, close, { onClose }) => {
    const card = el('div', 'tp-card tp-chain');
    root.append(card);
    card.append(
      el('p', 'pp-eyebrow', 'הסדנה · יום 1 · משימה עיונית'),
      el('h2', 'pp-title', 'הסבר את התופעה'),
      el('p', 'pp-sub', `${items.length} תופעות. בכל אחת: לבחור 4 כרטיסים לפי הסדר, מהסיבה ועד התוצאה. כרטיס אחד בכל סבב לא שייך.`),
      el('p', 'pp-note', 'התופעות והנימוקים של המשחק. לפי אתרי הכנה יש בסדנה מבחנים עיוניים, ו־Palladium (2024) מתאר בשנות ההקמה בקשה להסביר תופעות.'),
    );
    const start = button('להתחיל');
    card.append(start);
    start.focus({ preventScroll: true });
    await clicked(start);
    const rounds = [];
    let keyHandler = null;
    onClose(() => keyHandler && document.removeEventListener('keydown', keyHandler));
    for (const [r, item] of items.entries()) {
      card.innerHTML = '';
      const head = el('div', 'mt-head');
      const clock = el('span', 'mt-clock', '');
      head.append(el('b', '', `תופעה ${r + 1} מתוך ${items.length}`), clock);
      const q = el('p', 'kh-statement', item.q);
      const slots = el('ol', 'tp-slots');
      const pool = el('div', 'tp-cards');
      const send = button('זה ההסבר שלי');
      send.disabled = true;
      const clear = button('לנקות', 'pp-btn secondary');
      const actions = el('div', 'pp-actions');
      actions.append(clear, send);
      const keysNote = el('p', 'pp-note tp-keys-note', `מקשים: 1–${item.chain.length + 1} בוחרים כרטיס לפי הסדר מלמעלה (לחיצה שנייה מבטלת) · Enter שולח`);
      card.append(head, q, el('p', 'tp-label', 'השרשרת שלך'), slots, el('p', 'tp-label', 'הכרטיסים'), pool, actions, keysNote);
      const cards = shuffle([...item.chain, item.decoy]);
      const order = [];
      const draw = () => {
        slots.innerHTML = '';
        for (let k = 0; k < 4; k++) slots.append(el('li', order[k] ? 'filled' : '', order[k] ?? '…'));
        for (const b of pool.children) {
          const k = order.indexOf(b.dataset.text);
          b.classList.toggle('on', k >= 0);
          b.querySelector('.mt-key').textContent = k >= 0 ? String(k + 1) : '·';
        }
        send.disabled = order.length !== 4;
      };
      cards.forEach((text) => {
        const b = button('', 'mt-choice kh-wide tp-card-btn');
        b.dataset.text = text;
        b.append(el('span', 'mt-key', '·'), el('span', 'mt-text', text));
        b.addEventListener('click', () => {
          fx.click();
          const k = order.indexOf(text);
          if (k >= 0) order.splice(k, 1);
          else if (order.length < 4) order.push(text);
          draw();
        });
        pool.append(b);
      });
      draw();
      if (import.meta.env.DEV) window.__tpChain = [...item.chain];
      clear.addEventListener('click', () => {
        order.length = 0;
        draw();
      });
      keyHandler = (e) => {
        const n = Number(e.key);
        if (n >= 1 && n <= cards.length) {
          e.preventDefault();
          pool.children[n - 1].click();
        } else if (e.key === 'Enter' && !send.disabled && document.activeElement?.tagName !== 'BUTTON') {
          // Without preventDefault the same Enter also "clicks" the next button that gets the focus below,
          // and the solution screen is skipped.
          e.preventDefault();
          send.click();
        }
      };
      document.addEventListener('keydown', keyHandler);
      let left = seconds;
      clock.textContent = `${left} שנ׳`;
      const finished = await new Promise((resolve) => {
        const timer = setInterval(() => {
          left -= speed();
          clock.textContent = `${Math.max(0, Math.ceil(left))} שנ׳`;
          clock.classList.toggle('low', left <= 10);
          if (left <= 0) {
            clearInterval(timer);
            resolve(false);
          }
        }, 1000);
        send.addEventListener('click', () => {
          clearInterval(timer);
          fx.click();
          resolve(true);
        });
      });
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
      const right = item.chain.reduce((s, step, k) => s + (order[k] === step ? 1 : 0), 0) / 4;
      rounds.push(right);
      // Show the right chain for a moment.
      card.innerHTML = '';
      card.append(el('p', 'pp-eyebrow', finished ? 'ההסבר נשלח' : 'נגמר הזמן'), el('p', 'kh-statement', item.q));
      const sol = el('ol', 'tp-slots solved');
      item.chain.forEach((step, k) => sol.append(el('li', order[k] === step ? 'good' : 'filled', step)));
      card.append(sol, el('p', 'tp-label', `לא שייך: ${item.decoy}`), el('p', 'pp-sub', `${Math.round(right * 4)} מתוך 4 במקום הנכון.`));
      const next = button(r < items.length - 1 ? 'לתופעה הבאה' : 'סיום');
      card.append(next);
      next.focus({ preventScroll: true });
      await clicked(next);
    }
    if (import.meta.env.DEV) window.__tpChain = null;
    close({ score: rounds.reduce((a, b) => a + b, 0) / rounds.length, rounds });
  });
}

// ---------- Task 3: as many uses as possible ----------

/**
 * 90 seconds around a bicycle. The others throw ideas; you can add your own, build on the last one, or give the
 * quiet one room. Adding while she is trying to speak runs her over. Resolves to the counts and the two axes (0..1).
 */
export function brainstorm(game, { seconds = 90 } = {}) {
  return showScreen(game, 'tp-screen', async (root, close, { onClose }) => {
    const card = el('div', 'tp-card tp-storm');
    root.append(card);
    card.append(
      el('p', 'pp-eyebrow', 'הסדנה · יום 2 · משימה קבוצתית'),
      el('h2', 'pp-title', 'כמה שיותר שימושים'),
      el('p', 'pp-sub', 'במרכז השולחן: אופניים. יש לכם 90 שניות. כל אחד זורק רעיונות.'),
      el('p', 'tp-label-warn', BRAINSTORM_LABEL),
      el('p', 'pp-note', 'במשחק נספרים: מקוריות, בנייה על רעיונות של אחרים, ומתן מקום לשקטים. מי שדורס רעיונות של אחרים מאבד נקודות הקשבה. הניקוד של המשחק.'),
    );
    const start = button('מתחילים');
    card.append(start);
    start.focus({ preventScroll: true });
    await clicked(start);

    card.innerHTML = '';
    const head = el('div', 'mt-head');
    const clock = el('span', 'mt-clock', '');
    const tally = el('span', '', '');
    head.append(el('b', '', 'כמה שיותר שימושים · 🚲'), tally, clock);
    const banner = el('p', 'tp-label-warn small', BRAINSTORM_LABEL);
    const bike = el('div', 'tp-bike', '🚲');
    const feed = el('div', 'tp-feed');
    feed.setAttribute('aria-live', 'polite');
    const quiet = el('div', 'tp-quiet');
    quiet.hidden = true;
    const offer = el('div', 'tp-offer');
    offer.hidden = true;
    const bar = el('div', 'tp-storm-actions');
    const mine = button('💡 רעיון משלי');
    const buildOn = button('🔗 לבנות על הרעיון האחרון', 'pp-btn tp-alt');
    const room = button(`🤫 לתת מקום ל${QUIET.name}`, 'pp-btn tp-room');
    room.hidden = true;
    bar.append(mine, buildOn, room);
    const keysNote = el('p', 'pp-note tp-keys-note', 'מקשים: 1 רעיון משלי · 2 לבנות על הרעיון האחרון · 3 לתת מקום (כשמישהי מנסה לדבר)');
    card.append(head, banner, bike, quiet, feed, offer, bar, keysNote);

    const stats = { own: [], builds: 0, room: 0, chances: 0, trampled: 0 };
    let t = seconds;
    let nextIdea = 3;
    let lastNpc = null;
    let built = new Set();
    let quietUntil = 0;
    let quietAt = [70, 42, 16].map((x) => x * (seconds / 90));
    const npcLeft = shuffle(NPC_IDEAS);
    let ownLeft = shuffle(OWN_IDEAS);
    let done = false;

    const bubble = (who, text, cls = '') => {
      const b = el('div', `tp-bubble ${cls}`);
      b.append(el('small', '', who), el('span', '', text));
      feed.prepend(b);
      while (feed.children.length > 7) feed.lastChild.remove();
    };
    const refresh = () => {
      tally.textContent = `שלך: ${stats.own.length} · בנית: ${stats.builds} · נתת מקום: ${stats.room}`;
      buildOn.disabled = !lastNpc || built.has(lastNpc.text);
      buildOn.textContent = lastNpc && !built.has(lastNpc.text) ? `🔗 לבנות על "${lastNpc.text}"` : '🔗 לבנות על הרעיון האחרון';
      room.hidden = !(quietUntil > 0);
      quiet.hidden = room.hidden;
      if (import.meta.env.DEV) window.__tpStorm = { quiet: quietUntil > 0, canBuild: !buildOn.disabled, own: stats.own.length };
    };
    const trample = () => {
      if (quietUntil <= 0) return;
      stats.trampled++;
      quietUntil = 0;
      bubble(QUIET.name, '(שותקת שוב. אף אחד לא שמע אותה)', 'muted');
      fx.bad?.();
    };

    mine.addEventListener('click', () => {
      if (done) return;
      fx.click();
      offer.innerHTML = '';
      offer.hidden = false;
      if (ownLeft.length < 3) ownLeft = shuffle(OWN_IDEAS.filter((x) => !stats.own.includes(x)));
      const three = ownLeft.slice(0, 3);
      offer.append(el('small', '', 'איזה רעיון להגיד?'));
      three.forEach((idea, k) => {
        const b = button('', 'mt-choice kh-wide tp-idea');
        b.dataset.o = String(idea.o);
        b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', idea.text));
        b.addEventListener('click', () => {
          if (done) return;
          fx.click();
          trample();
          stats.own.push(idea);
          ownLeft = ownLeft.filter((x) => x !== idea);
          bubble('אני', idea.text, 'me');
          offer.hidden = true;
          refresh();
        });
        offer.append(b);
      });
      const cancel = button('לא עכשיו', 'pp-btn secondary');
      cancel.addEventListener('click', () => (offer.hidden = true));
      offer.append(cancel);
    });
    buildOn.addEventListener('click', () => {
      if (done || !lastNpc || built.has(lastNpc.text)) return;
      fx.click();
      trample();
      built.add(lastNpc.text);
      stats.builds++;
      bubble('אני', `"${lastNpc.build}"`, 'me build');
      refresh();
    });
    room.addEventListener('click', () => {
      if (done || quietUntil <= 0) return;
      fx.click();
      stats.room++;
      quietUntil = 0;
      bubble('אני', `"רגע, ${QUIET.name} רצתה להגיד משהו"`, 'me');
      bubble(QUIET.name, QUIET.idea, 'quiet-said');
      refresh();
    });
    const onKey = (e) => {
      if (done) return;
      const n = Number(e.key);
      if (!offer.hidden && n >= 1 && n <= 3) offer.querySelectorAll('.tp-idea')[n - 1]?.click();
      else if (offer.hidden && n >= 1 && n <= 3) {
        const b = [mine, buildOn, room][n - 1];
        if (!b.hidden && !b.disabled) b.click();
      } else if (e.key === 'Escape' && !offer.hidden) offer.hidden = true;
    };
    document.addEventListener('keydown', onKey);

    refresh();
    await new Promise((resolve) => {
      const timer = setInterval(() => {
        const dt = 0.1 * speed();
        t -= dt;
        clock.textContent = `${Math.max(0, Math.ceil(t))} שנ׳`;
        clock.classList.toggle('low', t <= 10);
        nextIdea -= dt;
        if (nextIdea <= 0 && npcLeft.length) {
          nextIdea = 7 + Math.random() * 3;
          lastNpc = npcLeft.pop();
          bubble(lastNpc.who, lastNpc.text);
          refresh();
        }
        if (quietAt.length && t <= quietAt[0]) {
          quietAt.shift();
          stats.chances++;
          quietUntil = 6;
          quiet.textContent = `${QUIET.name} פותחת את הפה ומנסה להגיד משהו…`;
          refresh();
        }
        if (quietUntil > 0) {
          quietUntil -= dt;
          if (quietUntil <= 0) {
            quietUntil = 0;
            bubble(QUIET.name, '(ויתרה. אף אחד לא שמע אותה)', 'muted');
            refresh();
          }
        }
        if (t <= 0) {
          clearInterval(timer);
          resolve();
        }
      }, 100);
      onClose(() => clearInterval(timer));
    });
    done = true;
    document.removeEventListener('keydown', onKey);
    if (import.meta.env.DEV) window.__tpStorm = null;
    const originality = stats.own.length ? (stats.own.reduce((s, x) => s + x.o, 0) / stats.own.length) * Math.min(1, stats.own.length / 3) : 0;
    const building = Math.min(1, stats.builds / 3);
    const roomShare = stats.chances ? stats.room / stats.chances : 1;
    const listen = clamp01(0.5 * roomShare + 0.3 * building + 0.2 - 0.25 * stats.trampled);
    const influence = clamp01(0.6 * originality + 0.4 * building);
    card.innerHTML = '';
    card.append(
      el('p', 'pp-eyebrow', 'נגמר הזמן'),
      el('h2', 'pp-title', '"תודה. עוזבים את האופניים."'),
      el('p', 'pp-sub', `אמרת ${stats.own.length} רעיונות משלך, בנית ${stats.builds} פעמים על רעיונות של אחרים, ונתת מקום ל${QUIET.name} ${stats.room} מתוך ${stats.chances} פעמים.${stats.trampled ? ` דרסת אותה ${stats.trampled} פעמים.` : ''}`),
      el('p', 'pp-note', 'הפסיכולוגים רושמים, אבל לא אומרים כלום. הספירה כאן רק במשחק.'),
    );
    const ok = button('המשך');
    card.append(ok);
    ok.focus({ preventScroll: true });
    await clicked(ok);
    close({ own: stats.own.length, originality, builds: stats.builds, room: stats.room, chances: stats.chances, trampled: stats.trampled, listen, influence });
  });
}

// ---------- The committee, without you ----------

/** A meeting room with an empty chair, and a weighting gauge you can't touch. `parts` = {id: 0..1}. */
export function committeeScreen(game, { parts, bar }) {
  return showScreen(game, 'tp-screen', async (root, close) => {
    const card = el('div', 'tp-card tp-committee');
    card.append(el('p', 'pp-eyebrow', 'בזמן הזה, בלעדיך · חדר ישיבות'), el('h2', 'pp-title', 'הוועדה מתכנסת'));
    const table = el('div', 'tp-table');
    for (let i = 0; i < 6; i++) table.append(el('span', 'tp-seat', '👤'));
    const empty = el('span', 'tp-seat empty', '🪑');
    table.append(empty);
    card.append(table, el('p', 'tp-empty-note', 'הכיסא שלך ריק. לפי אתרי הכנה, הוועדה מתכנסת בלי המועמדים.'));
    const gauge = el('div', 'tp-gauge');
    const rows = WEIGHTS.map((w) => {
      const row = el('div', 'tp-g-row');
      const fill = el('i');
      const track = el('span', 'tp-g-track');
      track.append(fill);
      const val = el('b', '', '');
      row.append(el('small', '', `${w.label} · ${Math.round(w.w * 100)}%`), track, val);
      gauge.append(row);
      return { w, fill, val };
    });
    const totalRow = el('div', 'tp-g-total');
    const totalFill = el('i');
    const totalTrack = el('span', 'tp-g-track big');
    const line = el('span', 'tp-g-line');
    line.style.insetInlineStart = `${bar * 100}%`;
    totalTrack.append(totalFill, line);
    const totalVal = el('b', '', '0%');
    totalRow.append(el('small', '', 'ציון משוקלל'), totalTrack, totalVal);
    card.append(gauge, totalRow, el('p', 'pp-note', `השקלול והרף (${Math.round(bar * 100)}%, הקו הצהוב) הם של המשחק.`));
    const knock = button('לבקש להיכנס', 'pp-btn secondary');
    const msg = el('p', 'tp-warn', '');
    knock.addEventListener('click', () => {
      fx.click();
      msg.textContent = 'הדלת סגורה. אין לך מה להוסיף עכשיו: הכול כבר בתיק.';
    });
    const actions = el('div', 'pp-actions');
    actions.append(knock);
    card.append(msg, actions);
    root.append(card);
    let total = 0;
    for (const r of rows) {
      const v = clamp01(parts[r.w.id] ?? 0);
      await wait(700 / speed());
      r.fill.style.width = `${v * 100}%`;
      r.val.textContent = `${Math.round(v * 100)}%`;
      total += v * r.w.w;
      totalFill.style.width = `${total * 100}%`;
      totalVal.textContent = `${Math.round(total * 100)}%`;
      fx.click();
    }
    totalFill.classList.toggle('over', total >= bar);
    await wait(900 / speed());
    const go = button('המשך');
    actions.append(go);
    go.focus({ preventScroll: true });
    await clicked(go);
    close(total);
  });
}

// ---------- The signing moment ----------

/** The commitment: sign, defer a year (and why), or give the place up. Resolves to { choice, defer }. */
export function signingScreen(game) {
  return showScreen(game, 'tp-screen', async (root, close) => {
    const card = el('div', 'tp-card tp-sign');
    card.append(el('p', 'pp-eyebrow', 'רגע החתימה · העיתוי של המשחק'), el('h2', 'pp-title', 'התחייבות לשירות'));
    const doc = el('div', 'tp-doc');
    for (const line of [
      'כ־40 חודשי הכשרה: טירונות, תואר ראשון מהאוניברסיטה העברית וקורס קצינים. בסוף: דרגת סגן.',
      'אחריהם 6 שנות קבע. כ־9 שנים בסך הכול.',
      'מקור: אתר הכנה (חוגר, 02.12.2026) וויקיפדיה.',
    ])
      doc.append(el('p', '', line));
    card.append(doc);
    const msg = el('p', 'tp-warn', '');
    const list = el('div', 'kh-list');
    const options = [
      { id: 'sign', text: 'לחתום. מתגייסים ביולי' },
      { id: 'defer', text: 'לבקש דחייה בשנה: שנת שירות, מכינה או ישיבה' },
      { id: 'degree', text: 'לבקש דחייה כדי להשלים קודם תואר' },
      { id: 'quit', text: 'לוותר על המקום' },
    ];
    const pick = await new Promise((resolve) => {
      options.forEach((o, k) => {
        const b = button('', 'mt-choice kh-wide');
        b.dataset.id = o.id;
        b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', o.text));
        b.addEventListener('click', () => {
          fx.click();
          if (o.id === 'degree') {
            msg.textContent = 'לא אפשרי. לפי השאלות הנפוצות באתר הרשמי (©2017), דחייה לשם השלמת תואר לא אפשרית. אפשר לבחור שוב.';
            b.disabled = true;
            return;
          }
          document.removeEventListener('keydown', onKey);
          resolve(o.id);
        });
        list.append(b);
      });
      const onKey = (e) => {
        const n = Number(e.key);
        if (n >= 1 && n <= options.length) list.children[n - 1].click();
      };
      document.addEventListener('keydown', onKey);
      card.append(list, msg);
      root.append(card);
    });
    let defer = null;
    if (pick === 'defer') {
      card.innerHTML = '';
      card.append(el('p', 'pp-eyebrow', 'בקשת דחייה'), el('h2', 'pp-title', 'לאן בשנה הזאת?'), el('p', 'pp-sub', 'רשמי (שאלות נפוצות): הדחייה בשנה אחת, והמקום נשמר למחזור הבא.'));
      const grid = el('div', 'kh-list');
      card.append(grid);
      defer = await new Promise((resolve) => {
        const onKey = (e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= grid.children.length) grid.children[n - 1].click();
        };
        ['שנת שירות', 'מכינה קדם־צבאית', 'ישיבה'].forEach((label, k) => {
          const b = button('', 'mt-choice kh-wide');
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', label));
          b.addEventListener('click', () => {
            fx.click();
            document.removeEventListener('keydown', onKey);
            resolve(label);
          });
          grid.append(b);
        });
        document.addEventListener('keydown', onKey);
      });
    }
    close({ choice: pick, defer });
  });
}
