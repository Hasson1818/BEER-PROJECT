import { showScreen, browserWindow, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { click as uiClick } from '../../shared/engine/audio.js';

// The screens of מיון אשכול תעופה that are not part of the test battery: the identity check, the role "videos",
// the short questionnaires, the ranking, the tower task (flight controller follow-up), the simulator console
// (simulator-instructor day) and the last panel of the stage.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const clicked = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));
const dev = import.meta.env.DEV;

/** The identity check on camera, as in the other online screenings. Resolves to true. */
export function identityCheck(game) {
  return showScreen(game, 'mt-screen tf-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/aviation-cluster/login');
    const page = el('div', 'mt-login');
    page.append(el('h2', 'pp-title', 'אימות זהות'), el('p', 'pp-sub', 'המערכת מבקשת להחזיק את תעודת הזהות מול המצלמה.'));
    const cam = el('div', 'tk-cam tf-cam');
    const face = el('div', 'tk-cam-face', '🙂');
    const card = el('div', 'tk-cam-id', '🪪');
    card.hidden = true;
    cam.append(face, card, el('span', 'tk-cam-rec', '● REC'));
    page.append(cam);
    const status = el('p', 'pp-sub', '');
    const hold = button('להרים את התעודה למצלמה');
    page.append(status, hold, el('p', 'kh-note', 'מצלמה פעילה: לפי אתר הכנה (07.2026). אף מקור רשמי לא מזכיר אותה.'));
    body.append(page);
    hold.focus();
    await clicked(hold);
    hold.remove();
    card.hidden = false;
    status.textContent = 'רגע… מזהים…';
    await wait(1200);
    status.textContent = 'הזהות אומתה. אפשר להתחיל.';
    card.hidden = true;
    page.append(el('div', 'mt-logo good tk-ok', '✓'));
    const go = button('המשך');
    page.append(go);
    go.focus();
    await clicked(go);
    close(true);
  });
}

/** The role "videos" from the SMS link: each one plays its three official lines. Resolves when all were watched. */
export function roleVideos(game, roles) {
  return showScreen(game, 'mt-screen tf-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/aviation-cluster/videos');
    const page = el('div', 'tf-videos-page');
    page.append(el('h2', 'pp-title', 'סרטוני הסבר על התפקידים'), el('p', 'pp-sub', 'לצפות בכל שלושת הסרטונים. אחריהם: השאלון האישי הקצר.'));
    const grid = el('div', 'tf-videos');
    const seen = new Set();
    const go = button('לשאלון האישי');
    go.disabled = true;
    for (const r of roles) {
      const card = el('div', 'tf-video');
      const screen = el('div', 'tf-video-screen');
      screen.append(el('span', 'tf-video-icon', r.icon), el('b', '', r.name));
      const bar = el('div', 'pp-bar');
      const fill = el('i');
      bar.append(fill);
      const play = button('▶ צפייה', 'pp-btn tf-play');
      const list = el('ul', 'tf-video-lines');
      card.append(screen, bar, play, list);
      play.addEventListener('click', async () => {
        if (play.disabled) return;
        play.disabled = true;
        fx.click();
        screen.classList.add('playing');
        for (let k = 0; k < r.lines.length; k++) {
          fill.style.width = `${((k + 1) / r.lines.length) * 100}%`;
          list.append(el('li', '', r.lines[k]));
          await wait(600);
        }
        screen.classList.remove('playing');
        screen.classList.add('seen');
        play.textContent = '✓ נצפה';
        list.append(el('li', 'tf-src', 'מקור: רשמי (דף התפקיד, נקרא 12.12.2026)'));
        seen.add(r.id);
        go.disabled = seen.size < roles.length;
        if (!go.disabled) go.focus();
      });
      grid.append(card);
    }
    page.append(grid, el('p', 'kh-note', 'הסרטונים האמיתיים לא פורסמו. במשחק כל "סרטון" הוא שלוש שורות מדף התפקיד הרשמי.'), go);
    body.append(page);
    grid.querySelector('.tf-play')?.focus();
    await clicked(go);
    close([...seen]);
  });
}

/** A short form, one multiple-choice question at a time. Resolves to { id: chosen index }. */
export function formQuestions(game, { url, title, intro, questions, doneText = 'נשלח.' }) {
  return showScreen(game, 'mt-screen tf-screen', async (root, close) => {
    const { body } = browserWindow(root, url);
    const card = el('div', 'mt-stage kh-q tf-form');
    body.append(card);
    card.append(el('p', 'kh-statement', title), el('p', 'kh-note', intro));
    const go = button('להתחיל');
    card.append(go);
    go.focus();
    await clicked(go);
    const answers = {};
    for (const [i, q] of questions.entries()) {
      card.innerHTML = '';
      const head = el('div', 'mt-head');
      head.append(el('b', '', title), el('span', '', `שאלה ${i + 1} מתוך ${questions.length}`));
      const list = el('div', 'kh-list tf-form-list');
      card.append(head, el('p', 'kh-statement', q.q), list);
      answers[q.id] = await new Promise((resolve) => {
        const onKey = (e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= q.choices.length) done(n - 1);
        };
        document.addEventListener('keydown', onKey);
        function done(k) {
          document.removeEventListener('keydown', onKey);
          fx.click();
          resolve(k);
        }
        q.choices.forEach((c, k) => {
          const b = button('', 'mt-choice kh-wide');
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', c));
          b.addEventListener('click', () => done(k));
          list.append(b);
          if (k === 0) b.focus();
        });
      });
    }
    card.innerHTML = '';
    card.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', doneText));
    await wait(1000);
    close(answers);
  });
}

/** The ranking of the roles at the end of the day. Resolves to the ids in the chosen order. */
export function rankingScreen(game, roles, rankList, note) {
  return showScreen(game, 'mt-screen tf-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/aviation-cluster/ranking');
    const holder = el('div', 'mt-stage');
    body.append(holder);
    const order = await rankList(holder, {
      title: 'דירוג התפקידים',
      note,
      items: roles.map((r) => ({ id: r.id, label: `${r.icon} ${r.name}`, sub: r.after })),
      confirm: 'שליחת הדירוג',
    });
    body.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', 'המיון המקוון הסתיים'), el('p', 'pp-sub', 'התוצאות יישלחו בהמשך.'));
    body.append(end);
    await wait(1300);
    close(order);
  });
}

// ---------- The tower (flight controller follow-up; the game's own task) ----------

const TOWER_CALLS = ['עיט 4', 'נשר 2', 'ברק 7', 'רעם 3', 'שחף 5', 'דרור 1', 'כפיר 6', 'סופה 8', 'להב 9', 'ענן 2'];
const REQUESTS = {
  land: { icon: '🛬', text: 'מבקש נחיתה', rank: 1 },
  takeoff: { icon: '🛫', text: 'מבקש המראה', rank: 2 },
  taxi: { icon: '🚙', text: 'מבקש הסעה לחניה', rank: 3 },
};
export const TOWER_RULES = [
  'מסלול אחד: בכל פעם מאשרים מטוס אחד בלבד.',
  'מטוס בחירום קודם לכולם.',
  'נחיתה קודמת להמראה, והמראה קודמת להסעה לחניה.',
  'באותו סוג בקשה: לפי סדר הפנייה (מי שפנה קודם).',
];

/** Which request the rules say to approve now. */
export function nextByRules(queue) {
  return [...queue].sort((a, b) => (a.emergency ? 0 : REQUESTS[a.type].rank) - (b.emergency ? 0 : REQUESTS[b.type].rank) || a.order - b.order)[0];
}

function towerRun(card, { practice }) {
  return new Promise((resolve) => {
    const decisions = practice ? 3 : 7;
    const emergencyAt = practice ? 1 : 3;
    const seconds = practice ? 25 : 12;
    const calls = shuffle(TOWER_CALLS);
    let callIndex = 0;
    let order = 0;
    let right = 0;
    let step = 0;
    let busy = false;
    let timer = null;
    const queue = [];

    const head = el('div', 'mt-head');
    const progress = el('span', '', '');
    const clock = el('span', 'mt-clock', '');
    head.append(el('b', '', practice ? 'מגדל הפיקוח · תרגול' : 'מגדל הפיקוח'), progress, clock);
    const runway = el('div', 'tf-runway');
    const runwayPlane = el('span', 'tf-runway-plane', '✈');
    // West end 09, east end 27 (as on the aerial photo); landings roll in from the east, on runway 27.
    runway.append(el('span', 'tf-runway-num', '09'), runwayPlane, el('span', 'tf-runway-num', '27'));
    const radio = el('ul', 'tf-radio');
    const list = el('div', 'tf-requests');
    const rules = el('p', 'kh-note tf-rules-line', 'חירום ← נחיתה ← המראה ← הסעה · באותו סוג: לפי סדר הפנייה');
    card.append(head, runway, radio, list, rules);

    const say = (text, cls = '') => {
      radio.prepend(el('li', cls, text));
      while (radio.children.length > 3) radio.lastChild.remove();
    };
    const add = (type, emergency = false) => {
      const call = calls[callIndex++ % calls.length];
      const r = { call, type, emergency, order: order++ };
      queue.push(r);
      say(emergency ? `${call}: מגדל, ${call}, חירום! תקלה במנוע, מבקש נחיתה מיידית.` : `${call}: מגדל, ${call}, ${REQUESTS[type].text}.`, emergency ? 'alert' : '');
      if (emergency) fx.warning?.();
    };
    const randomType = () => ['land', 'takeoff', 'taxi', 'takeoff', 'land'][Math.floor(Math.random() * 5)];

    if (practice) ['takeoff', 'land', 'taxi'].forEach((t) => add(t));
    else shuffle(['land', 'takeoff', 'takeoff', 'taxi']).forEach((t) => add(t));

    const onKey = (e) => {
      const n = Number(e.key);
      const bs = [...list.querySelectorAll('.tf-req')];
      if (n >= 1 && n <= bs.length) bs[n - 1].click();
    };
    document.addEventListener('keydown', onKey);

    function draw() {
      list.innerHTML = '';
      progress.textContent = `החלטה ${step + 1} מתוך ${decisions}`;
      queue.forEach((r, k) => {
        const b = button('', `tf-req${r.emergency ? ' emergency' : ''}`);
        b.dataset.call = r.call;
        b.append(
          el('span', 'mt-key', String(k + 1)),
          el('span', 'tf-req-icon', r.emergency ? '🚨' : REQUESTS[r.type].icon),
          el('b', '', r.call),
          el('span', 'tf-req-text', r.emergency ? 'חירום · נחיתה מיידית' : REQUESTS[r.type].text.replace('מבקש ', '')),
          el('small', 'tf-req-order', `פנה ${r.order + 1}`),
        );
        b.addEventListener('click', () => approve(r));
        list.append(b);
      });
      if (dev) window.__testAnswer = nextByRules(queue)?.call ?? null;
      let left = seconds;
      clock.textContent = `${left} שנ׳`;
      clock.classList.remove('low');
      clearInterval(timer);
      timer = setInterval(() => {
        left--;
        clock.textContent = `${Math.max(0, left)} שנ׳`;
        clock.classList.toggle('low', left <= 4);
        if (left <= 0) approve(null);
      }, 1000);
    }

    async function approve(r) {
      if (busy) return;
      busy = true;
      clearInterval(timer);
      const should = nextByRules(queue);
      const ok = r && r === should;
      if (ok) right++;
      if (r) {
        queue.splice(queue.indexOf(r), 1);
        say(`מגדל: ${r.call}, ${r.type === 'taxi' && !r.emergency ? 'הסעה לחניה מאושרת' : r.type === 'takeoff' ? 'מאושר להמריא' : 'מאושר לנחות'}.`, ok ? 'ok' : 'bad');
        runwayPlane.className = `tf-runway-plane go ${r.type === 'takeoff' ? 'up' : r.type === 'taxi' && !r.emergency ? 'taxi' : 'down'}`;
        void runwayPlane.offsetWidth;
      } else say('לא אושר אף מטוס בזמן.', 'bad');
      if (!ok) {
        fx.bad?.();
        if (practice || r) say(`לפי הכללים היה צריך לאשר קודם את ${should.call}.`, 'bad');
      } else fx.ok?.();
      list.querySelectorAll('button').forEach((b) => (b.disabled = true));
      await wait(practice ? 1300 : 650);
      runwayPlane.className = 'tf-runway-plane';
      step++;
      if (step >= decisions) {
        document.removeEventListener('keydown', onKey);
        if (dev) window.__testAnswer = null;
        resolve({ score: right / decisions, right, decisions });
        return;
      }
      if (step === emergencyAt) add('land', true);
      else if (Math.random() < 0.75 || queue.length < 2) add(randomType());
      if (!queue.length) add(randomType());
      busy = false;
      draw();
    }
    draw();
  });
}

/** The tower task with its explanation and a practice round. Resolves to { score, right, decisions }. */
export function towerTask(game) {
  return showScreen(game, 'tf-screen tf-room-screen', async (root, close) => {
    const card = el('div', 'tf-card');
    root.append(card);
    for (;;) {
      const choice = await introCard(card, {
        eyebrow: 'מיון המשך · פקח/ית טיסה',
        title: 'מגדל הפיקוח',
        lines: ['מטוסים פונים למגדל: נחיתה, המראה או הסעה לחניה. בכל החלטה מאשרים מטוס אחד.', ...TOWER_RULES, 'באמצע יגיע אירוע חירום. לכל החלטה יש 12 שניות.'],
        keys: [{ keys: ['1', '…', '6'], text: 'אישור מטוס (או לחיצה עליו)' }],
        note: '<b>המשימה הזאת של המשחק.</b> רשמית יש "מבחנים ושאלונים ממוחשבים", אבל התוכן לא פורסם.',
      });
      card.innerHTML = '';
      const result = await towerRun(card, { practice: choice === 'practice' });
      card.innerHTML = '';
      if (choice !== 'practice') {
        close(result);
        return;
      }
    }
  });
}

// ---------- The simulator console (simulator-instructor day; the game's own task) ----------

/** Three moments of a training sortie; pick the right line at the right time. Resolves to the mean score 0..1. */
export function simConsole(game, moments) {
  return showScreen(game, 'tf-screen tf-room-screen', async (root, close, { onClose }) => {
    const card = el('div', 'tf-card');
    root.append(card);
    await introCard(card, {
      eyebrow: 'יום המיון הנוסף · סימולציה אישית',
      title: 'עמדת המדריכה',
      lines: ['חניך/ה בסימולטור טיסה, ואת בעמדת המדריכה.', 'בשלושה רגעים בוחרים מה לומר. כל משפט מסומן בסוג שלו: תדריך, הכוונה או משוב.', 'חשוב מה אומרים, וגם מתי.'],
      keys: [{ keys: ['1', '2', '3'], text: 'בחירת משפט (או לחיצה)' }],
      practice: false,
      startLabel: 'מתחילים',
      note: '<b>הסימולציה הזאת של המשחק.</b> רשמית יש "סימולציות קבוצתיות ואישיות", אבל התוכן לא פורסם.',
    });
    card.innerHTML = '';
    const layout = el('div', 'tf-sim');
    const cockpit = el('div', 'tf-cockpit');
    const horizon = el('div', 'tf-horizon');
    horizon.append(el('div', 'tf-horizon-sky'), el('i', 'tf-horizon-mark'));
    const alt = el('span', '', '');
    const spd = el('span', '', '');
    const readout = el('div', 'tf-readout');
    readout.append(alt, spd);
    const lamp = el('div', 'tf-lamp', 'לחץ שמן');
    cockpit.append(horizon, readout, lamp);
    const desk = el('div', 'tf-console');
    const phase = el('p', 'pp-eyebrow', '');
    const status = el('p', 'tf-status', '');
    const choices = el('div', 'kh-choices');
    desk.append(phase, status, choices);
    layout.append(cockpit, desk);
    card.append(layout);

    let flying = false;
    let a = 0;
    const tick = setInterval(() => {
      a = flying ? Math.min(3500, a + 140 + Math.random() * 30) : Math.max(0, a - 400);
      alt.textContent = `גובה ${Math.round(a / 10) * 10} רגל`;
      spd.textContent = `מהירות ${flying ? 180 + Math.round(Math.random() * 6) : 0} קשר`;
    }, 200);
    onClose(() => clearInterval(tick));

    const scores = [];
    for (const [i, m] of moments.entries()) {
      phase.textContent = `רגע ${i + 1} מתוך ${moments.length} · ${m.phase}`;
      status.textContent = m.status;
      flying = i === 1;
      cockpit.classList.toggle('air', flying);
      lamp.classList.toggle('on', m.alert);
      if (m.alert) fx.warning?.();
      const order = shuffle(m.choices);
      const labels = order.map((c) => `${c.kind}: ${c.text}`);
      if (dev) window.__testAnswer = labels[order.indexOf(m.choices.reduce((x, y) => (y.score > x.score ? y : x)))];
      const k = await chooseLine(choices, labels);
      scores.push(order[k].score);
      await wait(500);
    }
    if (dev) window.__testAnswer = null;
    close(scores.reduce((x, y) => x + y, 0) / scores.length);
  });
}

function chooseLine(parent, labels) {
  parent.innerHTML = '';
  return new Promise((resolve) => {
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= labels.length) done(n - 1);
    };
    document.addEventListener('keydown', onKey);
    function done(k) {
      document.removeEventListener('keydown', onKey);
      fx.click();
      parent.querySelectorAll('button').forEach((b) => (b.disabled = true));
      resolve(k);
    }
    labels.forEach((label, k) => {
      const b = button('', 'mt-choice kh-wide');
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', label));
      b.addEventListener('click', () => done(k));
      parent.append(b);
    });
  });
}

// ---------- The last panel ----------

/** The end of the stage: a title, why, and the buttons. Resolves to the id of the button. */
export function endPanel(ui, { eyebrow, title, why = [], lines, buttons }) {
  return ui.panel('prefs tf-end', (panel, close) => {
    panel.append(el('p', 'eyebrow', eyebrow), el('h2', '', title));
    if (why.length) {
      const box = el('div', 'tf-why');
      box.append(el('b', '', 'למה:'));
      for (const line of why) box.append(el('p', '', line));
      panel.append(box);
    }
    const list = el('ul', 'path-list');
    for (const line of lines) list.append(el('li', '', line));
    panel.append(list);
    const row = el('div', 'actions');
    for (const b of buttons) {
      const node = button(b.label, b.secondary ? 'button secondary' : 'button');
      node.addEventListener('click', () => {
        uiClick();
        close(b.id);
      });
      row.append(node);
    }
    panel.append(row);
  });
}
