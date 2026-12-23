import { showScreen, browserWindow, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
// The look of the choice buttons (mt-choice, mt-key, mt-text) and kh-list comes with the shared test day.
import '../../pilot-path/shared/test-day.js';
// The live 3D video gallery of יום המא״ה: every participant sits in their own room.
import { zoomSession } from '../../yom-hamaa/src/zoom.js';
import { randomLook, soldierLook } from '../../shared/engine/people.js';
import {
  BIO,
  COMBAT,
  TRACKS,
  TRACK_NOTE,
  trackStatus,
  LOBBY,
  LECTURER,
  LECTURE,
  LECTURE_QUESTIONS,
  splitQuestion,
  INTERVIEWER,
  INTERVIEW,
  ASSESSORS,
  PEOPLE,
  SCENARIO,
  SLOTS,
  PROBLEMS,
  TASK_ORDER,
  CALL_ACTIONS,
  MOMENTS,
  BRIEF,
} from './content.js';

const DEV = import.meta.env.DEV;
/** The test bot sets window.__kzFast so nobody waits for the talking; the clocks of the tasks are not changed. */
const fast = () => (DEV && window.__kzFast ? 0.05 : 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pause = (ms) => wait(ms * fast());
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const byId = (list, id) => list.find((x) => x.id === id);
export const MIN_TRACKS = 3;

/** Number keys 1..n while `buttons()` are on screen. Returns the function that stops listening. */
function digitKeys(buttons) {
  const onKey = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    const list = buttons();
    if (n >= 1 && n <= list.length && !list[n - 1].disabled) {
      e.preventDefault();
      list[n - 1].click();
    }
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}

/** Numbered choices in `parent`; resolves to the index. */
function choose(parent, options) {
  return new Promise((resolve) => {
    const list = el('div', 'kh-list kz-choices');
    const buttons = options.map((text, k) => {
      const b = button('', 'mt-choice kh-wide');
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
      b.addEventListener('click', () => {
        off();
        fx.click();
        list.remove();
        resolve(k);
      });
      list.append(b);
      return b;
    });
    const off = digitKeys(() => buttons);
    parent.append(list);
    buttons[0].focus({ preventScroll: true });
  });
}

// ---------- The questionnaire: the biographical part ----------

/** Four questions about you, right after the timed statements. Resolves to { [id]: index }. */
export function bioForm(game) {
  return showScreen(game, 'mt-screen kz-screen', async (root, close) => {
    const { body } = browserWindow(root, 'שאלון מקוון · קצונה ייעודית · חלק ב׳');
    const page = el('div', 'kz-form');
    body.append(page);
    const answers = {};
    for (const [i, item] of BIO.entries()) {
      page.innerHTML = '';
      const head = el('div', 'mt-head');
      head.append(el('b', '', 'קצת עלייך'), el('span', '', `שאלה ${i + 1} מתוך ${BIO.length}`));
      page.append(head, el('p', 'kz-q', item.q));
      if (i === 0) page.append(el('p', 'kh-note', 'כדאי לזכור מה כתבת. מי שמראיין/ת קורא/ת את זה.'));
      answers[item.id] = await choose(page, item.choices.map((c) => c.text));
    }
    close(answers);
  });
}

// ---------- The ranking board ----------

/**
 * The tracks as cards with what the official pages say, and your own list with up/down buttons. Where two official
 * numbers disagree both are shown and nothing is decided. Resolves to { order: [ids], keva: boolean }.
 */
export function trackBoard(game, who) {
  return showScreen(game, 'mt-screen kz-screen', (root, close) => {
    const { body } = browserWindow(root, 'שאלון מקוון · קצונה ייעודית · דירוג המסלולים');
    const page = el('div', 'kz-board');
    const order = [];
    const status = Object.fromEntries(TRACKS.map((t) => [t.id, trackStatus(t, who)]));
    const live = el('p', 'kz-live', '');
    live.setAttribute('aria-live', 'polite');

    const head = el('div', 'kz-board-head');
    head.append(
      el('h2', 'pp-title', 'לאן היית רוצה?'),
      el('p', 'pp-sub', `בוחרים לפחות ${MIN_TRACKS} מסלולים ומסדרים לפי הרצון. בסימון ⚠️ האתר הרשמי כותב שני מספרים שונים. המשחק מראה את שניהם ולא מכריע.`),
    );

    const cards = el('div', 'kz-cards');
    const addButtons = new Map();
    for (const t of TRACKS) {
      const s = status[t.id];
      const card = el('article', `kz-track is-${s.kind}`);
      card.dataset.id = t.id;
      const title = el('div', 'kz-track-title');
      const names = el('div', 'kz-track-names');
      names.append(el('b', '', t.name), el('small', '', t.sub));
      title.append(el('span', 'kz-track-icon', t.icon), names);
      card.append(title, el('p', 'kz-role', t.role));
      if (t.split) {
        const split = el('div', 'kz-split');
        t.split.forEach(([where, value], k) => {
          if (k) split.append(el('span', 'kz-neq', '≠'));
          const box = el('div', 'kz-page');
          box.append(el('small', '', where), el('strong', '', value));
          split.append(box);
        });
        card.append(el('p', 'kz-split-title', '⚠️ פרופיל: האתר סותר את עצמו'), split);
      } else {
        const p = el('p', 'kz-profile');
        p.append('פרופיל: ', el('strong', '', t.profile));
        card.append(p);
      }
      const list = el('ul', 'kz-lines');
      for (const line of t.lines) list.append(el('li', '', line));
      card.append(list, el('p', 'kz-src', `רשמי · דף התפקיד, עודכן ${t.date}`));
      const pill = { open: `✓ פתוח לפרופיל ${who.profile}`, split: `⚠️ לא ברור לפרופיל ${who.profile}`, closed: '✗ לא פתוח לך לפי הדף' }[s.kind];
      card.append(el('p', 'kz-pill', pill));
      if (s.why) card.append(el('p', 'kz-why', s.why));
      const add = button('', 'kz-add');
      add.disabled = s.kind === 'closed';
      add.addEventListener('click', () => {
        const k = order.indexOf(t.id);
        if (k >= 0) order.splice(k, 1);
        else order.push(t.id);
        live.textContent = k >= 0 ? `${t.name} ירד מהרשימה.` : `${t.name} במקום ${order.length}.`;
        fx.click();
        refresh();
      });
      addButtons.set(t.id, add);
      card.append(add);
      cards.append(card);
    }

    const side = el('div', 'kz-mine');
    const mineTitle = el('h3', '', 'הדירוג שלך');
    const mine = el('ol', 'kz-list');
    const send = button('שולחים את הדירוג');
    side.append(mineTitle, mine, live, send);
    page.append(head, cards, side, el('p', 'kz-src kz-foot', TRACK_NOTE));
    body.append(page);

    function move(k, d) {
      const j = k + d;
      if (j < 0 || j >= order.length) return;
      [order[k], order[j]] = [order[j], order[k]];
      fx.tick();
      live.textContent = `${byId(TRACKS, order[j]).name} במקום ${j + 1}.`;
      refresh();
      mine.children[j]?.querySelector(d < 0 ? '.kz-up' : '.kz-down')?.focus();
    }

    function refresh() {
      mine.innerHTML = '';
      if (!order.length) mine.append(el('li', 'kz-empty', 'עוד לא בחרת. לוחצים "להוסיף לדירוג" בכרטיס.'));
      order.forEach((id, k) => {
        const t = byId(TRACKS, id);
        const li = el('li', '');
        li.dataset.id = id;
        const up = button('▲', 'kz-move kz-up');
        const down = button('▼', 'kz-move kz-down');
        up.setAttribute('aria-label', `להעלות את ${t.name}`);
        down.setAttribute('aria-label', `להוריד את ${t.name}`);
        up.disabled = k === 0;
        down.disabled = k === order.length - 1;
        up.addEventListener('click', () => move(k, -1));
        down.addEventListener('click', () => move(k, 1));
        li.append(el('span', 'kz-place', String(k + 1)), el('b', '', `${t.icon} ${t.name}${status[id].kind === 'split' ? ' ⚠️' : ''}`), up, down);
        mine.append(li);
      });
      for (const [id, b] of addButtons) {
        const k = order.indexOf(id);
        b.textContent = b.disabled ? 'לא פתוח לך' : k >= 0 ? `מקום ${k + 1} · להוריד` : '+ להוסיף לדירוג';
        b.classList.toggle('on', k >= 0);
      }
      send.disabled = order.length < MIN_TRACKS;
      send.textContent = send.disabled ? `עוד ${MIN_TRACKS - order.length} לפחות` : 'שולחים את הדירוג';
    }
    refresh();

    send.addEventListener('click', async () => {
      fx.click();
      page.innerHTML = '';
      page.className = 'kz-form';
      page.append(
        el('h2', 'pp-title', 'לפני ששולחים'),
        el('p', 'kz-q', 'ידוע לי שבכניסה לקורס הקצינים מתחייבים לשנת קבע, נוספת על שירות החובה.'),
        el('p', 'kh-note', 'רשמי (המדריך, 16.07.2023, עודכן 07.10.2026). התיבה הזו בשאלון היא של המשחק.'),
      );
      body.scrollTop = 0;
      const k = await choose(page, ['ידוע לי, ואני מסכים/ה', 'אני לא מוכן/ה לשנת קבע']);
      close({ order, keva: k === 0 });
    });
  });
}

// ---------- The combat tracks ----------

/** Three tracks that do not go through this screening. Resolves to the id you chose, or null to go on. */
export function combatCards(game, { sex }) {
  return showScreen(game, 'kz-screen', (root, close) => {
    const card = el('div', 'kz-card');
    card.append(
      el('p', 'pp-eyebrow', 'פרופיל 72 ומעלה'),
      el('h2', 'pp-title', 'שלושה מסלולים לוחמים, מיון אחר'),
      el('p', 'pp-sub', 'גם הם קצונה ייעודית, אבל לכל אחד מיון משלו. מי שבוחר/ת בהם לא עובר/ת את המיון של היום.'),
    );
    const grid = el('div', 'kz-cards kz-combat');
    for (const t of COMBAT) {
      const box = el('article', 'kz-track');
      box.dataset.id = t.id;
      const title = el('div', 'kz-track-title');
      const names = el('div', 'kz-track-names');
      names.append(el('b', '', t.name), el('small', '', t.sub));
      title.append(el('span', 'kz-track-icon', t.icon), names);
      const list = el('ul', 'kz-lines');
      for (const line of t.lines) list.append(el('li', '', line));
      const pick = button('זה מה שאני רוצה', 'kz-add');
      pick.addEventListener('click', () => {
        fx.click();
        close(t.id);
      });
      box.append(title, list);
      if (t.id === 'kaman' && sex === 'f') box.append(el('p', 'kz-why', 'לפי הדף הרשמי המסלול לא פתוח לבנות. אתר ההכנה כותב אחרת. כדאי לשאול במיטב.'));
      box.append(pick);
      grid.append(box);
    }
    const go = button('ממשיך/ה למיון הזה');
    go.addEventListener('click', () => {
      fx.click();
      close(null);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
    go.focus({ preventScroll: true });
  });
}

// ---------- Before the call ----------

/** The camera check: four choices and a preview of how you look. Resolves to { device, spot, light, when }. */
export function lobby(game, previous = {}) {
  return showScreen(game, 'kz-screen', (root, close) => {
    const card = el('div', 'kz-card kz-lobby');
    card.append(el('p', 'pp-eyebrow', 'מיון ההמשך · בעוד רבע שעה'), el('h2', 'pp-title', 'לפני שנכנסים לשיחה'), el('p', 'pp-sub', 'הקישור נפתח ב־17:00. איך מתחברים?'));
    const picked = { ...previous };
    const preview = el('div', 'kz-preview');
    preview.append(el('i', 'kz-window'), el('i', 'kz-lamp'), el('i', 'kz-head'), el('i', 'kz-body'), el('i', 'kz-family', '👦📺'));
    const note = el('p', 'kz-preview-note', '');
    const view = el('div', 'kz-preview-box');
    view.append(preview, note);
    const rows = el('div', 'kz-rows');
    const go = button('להתחבר');
    for (const row of LOBBY) {
      const box = el('fieldset', 'kz-row');
      box.append(el('legend', '', row.label));
      const opts = el('div', 'kz-opts');
      for (const o of row.options) {
        const b = button('', 'kz-opt');
        b.dataset.opt = `${row.id}:${o.id}`;
        b.append(el('span', '', o.icon), el('span', '', o.text));
        b.addEventListener('click', () => {
          fx.click();
          picked[row.id] = o.id;
          refresh();
        });
        opts.append(b);
      }
      box.append(opts);
      rows.append(box);
    }
    function refresh() {
      for (const b of rows.querySelectorAll('.kz-opt')) {
        const [row, id] = b.dataset.opt.split(':');
        const on = picked[row] === id;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      }
      preview.dataset.device = picked.device ?? '';
      preview.dataset.spot = picked.spot ?? '';
      preview.dataset.light = picked.light ?? '';
      note.textContent = picked.light === 'back' ? 'כמעט לא רואים את הפנים.' : picked.light === 'front' ? 'רואים אותך טוב.' : 'ככה יראו אותך.';
      go.disabled = LOBBY.some((r) => !picked[r.id]);
    }
    go.addEventListener('click', () => {
      fx.click();
      close(picked);
    });
    const actions = el('div', 'pp-actions');
    actions.append(go);
    const grid = el('div', 'kz-lobby-grid');
    grid.append(view, rows);
    card.append(grid, actions);
    root.append(card);
    refresh();
  });
}

// ---------- The call ----------

/** Reads the open gallery and adds what this stage needs on top of it: talking, waiting for a square or an action. */
function dressCall(api) {
  const root = [...document.querySelectorAll('.zg-screen')].pop();
  root.classList.add('kz-call');
  const grid = root.querySelector('.zg-grid');
  const caption = root.querySelector('.zg-caption');
  const controls = root.querySelector('.zg-choices');
  const tiles = new Map([...grid.children].map((t) => [t.dataset.id, t]));
  const person = (id) => api.rooms.find((r) => r.id === id);
  caption.setAttribute('aria-live', 'polite');
  PEOPLE.forEach((p, k) => {
    const tile = tiles.get(p.id);
    if (!tile) return;
    tile.append(el('span', 'kz-num', String(k + 1)));
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', p.name);
  });

  const call = {
    root,
    api,
    controls,
    tiles,
    talking(ids, on = true) {
      for (const id of ids) {
        tiles.get(id)?.classList.toggle('speaking', on);
        person(id)?.person?.setPose(on ? 'sit-talk' : 'sit');
      }
    },
    badge(id, text) {
      const tile = tiles.get(id);
      tile?.querySelector('.kz-badge')?.remove();
      if (text) tile?.append(el('span', 'kz-badge', text));
    },
    caption(text, who = '') {
      caption.innerHTML = '';
      if (who) caption.append(el('b', '', `${who}: `));
      caption.append(text);
    },
    /** One line, shown whole, for about as long as it takes to read it. */
    async say(id, text, { ms = 700 + text.length * 48 } = {}) {
      const p = byId(PEOPLE, id) ?? byId(ASSESSORS, id);
      call.talking([id]);
      call.caption(text, (p?.name ?? person(id)?.name ?? '').split(' · ')[0]);
      fx.tick();
      await pause(ms);
      call.talking([id], false);
    },
    /** One line, typed, that waits for the player. */
    async tell(id, text) {
      await call.type(id, text);
      const b = button('המשך ◂', 'kz-next');
      controls.append(b);
      b.focus({ preventScroll: true });
      await new Promise((r) => b.addEventListener('click', r));
      fx.click();
      b.remove();
    },
    async type(id, text) {
      call.talking([id]);
      const who = (person(id)?.name ?? '').split(' · ')[0];
      let skip = false;
      const onSkip = () => (skip = true);
      caption.addEventListener('click', onSkip);
      for (let i = 3; i < text.length && !skip && fast() === 1; i += 3) {
        call.caption(text.slice(0, i), who);
        await wait(36);
      }
      caption.removeEventListener('click', onSkip);
      call.caption(text, who);
      call.talking([id], false);
    },
    async ask(id, text, options) {
      await call.type(id, text);
      return choose(controls, options);
    },
    /**
     * Wait for a square (1–7, or a click) or an action (Q W E R), at most `seconds`.
     * Resolves to { type: 'tile' | 'act' | 'none', id }.
     */
    input({ seconds, tiles: withTiles = true, actions = null }) {
      return new Promise((resolve) => {
        controls.innerHTML = '';
        const bar = el('div', 'kh-timebar');
        const fill = el('span', '');
        bar.append(fill);
        controls.append(bar);
        const offs = [];
        const done = (value) => {
          clearTimeout(timer);
          for (const off of offs) off();
          controls.innerHTML = '';
          grid.classList.remove('kz-pick');
          if (value.type !== 'none') fx.click();
          resolve(value);
        };
        const timer = setTimeout(() => done({ type: 'none', id: null }), seconds * 1000);
        if (withTiles) {
          grid.classList.add('kz-pick');
          PEOPLE.forEach((p) => {
            const tile = tiles.get(p.id);
            tile.tabIndex = 0;
            const pick = () => done({ type: 'tile', id: p.id });
            const onEnter = (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                pick();
              }
            };
            tile.addEventListener('click', pick);
            tile.addEventListener('keydown', onEnter);
            offs.push(() => {
              tile.tabIndex = -1;
              tile.removeEventListener('click', pick);
              tile.removeEventListener('keydown', onEnter);
            });
          });
        }
        if (actions) {
          const row = el('div', 'kz-acts');
          for (const a of actions) {
            const b = button('', 'kz-act');
            b.dataset.act = a.id;
            b.append(el('kbd', 'pp-kbd', a.key), el('span', 'kz-act-icon', a.icon), el('span', '', a.text));
            b.addEventListener('click', () => done({ type: 'act', id: a.id }));
            row.append(b);
          }
          controls.append(row);
        }
        const onKey = (e) => {
          if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
          const a = actions?.find((x) => e.code === `Key${x.key}`);
          if (a) return done({ type: 'act', id: a.id });
          const n = Number(e.key);
          if (withTiles && n >= 1 && n <= PEOPLE.length) done({ type: 'tile', id: PEOPLE[n - 1].id });
        };
        document.addEventListener('keydown', onKey);
        offs.push(() => document.removeEventListener('keydown', onKey));
        requestAnimationFrame(() => {
          fill.style.transition = `width ${seconds}s linear`;
          fill.style.width = '0%';
        });
      });
    },
  };
  return call;
}

const LOOKS = {
  me: { shirt: '#4a6fa5', longHair: false },
  uri: { shirt: '#c0392b', longHair: false },
  tamar: { shirt: '#2f6d5c', longHair: true },
  yonatan: { shirt: '#3b5b8c', longHair: false },
  neta: { shirt: '#d9a441', longHair: true },
  lior: { shirt: '#5a4a7a', longHair: false },
  yael: { shirt: '#8a8f99', longHair: true },
  amit: { shirt: '#3f7f4f', longHair: false },
};
// One height for everybody: the camera of the gallery is fixed, and tall people lose the top of their head.
const member = (id, name) => ({ id, name, look: randomLook({ scale: 0.95, ...LOOKS[id] }) });
const officer = (p, long) => ({ ...p, look: soldierLook({ longHair: long, scale: 0.95 }) });

/** The opening lecture: three lines and up to two questions. Resolves to the ids of what you asked. */
export function lectureCall(game, { splitTrack }) {
  const members = [officer(LECTURER, true), member('me', 'את/ה')];
  return zoomSession(game, { title: 'קצונה ייעודית · הרצאת פתיחה', members }, async (api) => {
    const call = dressCall(api);
    call.root.classList.add('kz-duo');
    for (const line of LECTURE) await call.tell('rotem', line);
    const left = [...(splitTrack ? [splitQuestion(splitTrack)] : []), ...LECTURE_QUESTIONS];
    const asked = [];
    while (asked.length < 2) {
      const k = await call.ask('rotem', asked.length ? 'עוד שאלה אחת?' : 'יש זמן לשתי שאלות. מי רוצה?', [...left.map((q) => q.q), 'אין לי שאלות']);
      if (k >= left.length) break;
      const [q] = left.splice(k, 1);
      asked.push(q.id);
      await call.tell('rotem', q.a);
    }
    return asked;
  });
}

/** Alone, 60 seconds: when does each of the six problems have to be handled? Resolves to 0..1. */
function triage(api) {
  return api.card((card, done) => {
    card.classList.add('kz-task');
    let left = 60;
    const picks = {};
    const clock = el('span', 'mt-clock', '');
    const head = el('div', 'kz-task-head');
    head.append(el('h2', '', 'לבד: מה דחוף?'), clock);
    card.append(head, el('p', 'kz-brief', `${SCENARIO} מתי מטפלים בכל בעיה? הרמז נמצא במשפט עצמו.`));
    const list = el('div', 'kz-problems');
    const items = shuffle(PROBLEMS);
    const send = button('סיימתי');
    items.forEach((p) => {
      const row = el('div', 'kz-problem');
      row.dataset.id = p.id;
      const opts = el('div', 'kz-slots');
      SLOTS.forEach((name, k) => {
        const b = button(name, 'kz-slot');
        b.addEventListener('click', () => set(p.id, k));
        opts.append(b);
      });
      row.append(el('p', '', `${p.icon} ${p.text}`), opts);
      list.append(row);
    });
    card.append(list, el('p', 'kz-keys', 'מקשים: 1 עכשיו · 2 עוד היום · 3 מחר (לשורה המסומנת)'), send);

    function refresh() {
      const current = items.find((p) => picks[p.id] == null)?.id;
      for (const row of list.children) {
        row.classList.toggle('current', row.dataset.id === current);
        [...row.querySelectorAll('.kz-slot')].forEach((b, k) => {
          b.classList.toggle('on', picks[row.dataset.id] === k);
          b.setAttribute('aria-pressed', String(picks[row.dataset.id] === k));
        });
      }
      clock.textContent = `${left} שנ׳`;
      clock.classList.toggle('low', left <= 10);
      send.disabled = Boolean(current);
    }
    function set(id, k) {
      fx.click();
      picks[id] = k;
      refresh();
    }
    const onKey = (e) => {
      const n = Number(e.key);
      const current = items.find((p) => picks[p.id] == null);
      if (!e.repeat && current && n >= 1 && n <= SLOTS.length) set(current.id, n - 1);
    };
    document.addEventListener('keydown', onKey);
    const timer = setInterval(() => {
      left--;
      refresh();
      if (left <= 0) finish();
    }, 1000);
    let over = false;
    function finish() {
      if (over) return;
      over = true;
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      done(PROBLEMS.filter((p) => picks[p.id] === p.when).length / PROBLEMS.length);
    }
    send.addEventListener('click', () => {
      fx.click();
      finish();
    });
    if (DEV) window.__kzTriage = Object.fromEntries(PROBLEMS.map((p) => [p.id, p.when]));
    refresh();
  });
}

/** The introductions: heard once. One of them is on mute, and you only know it if you look. */
async function introductions(call, { missFirst }) {
  let unmuted = false;
  call.caption('סבב היכרות. כל אחד/ת אומר/ת משפט אחד. אין הקלטה, אז כדאי להקשיב.');
  await pause(2600);
  if (missFirst) {
    call.caption('נכנסת ב־17:00 בדיוק, והשיחה נטענה לאט. אורי ותמר כבר הציגו את עצמם.');
    await pause(3600);
  }
  for (const p of missFirst ? PEOPLE.slice(2) : PEOPLE) {
    if (!p.muted) {
      await call.say(p.id, p.line);
      continue;
    }
    call.talking([p.id]);
    call.badge(p.id, '🔇');
    call.caption('(השפתיים זזות. אין קול.)', p.name);
    const got = await call.input({ seconds: 7 });
    unmuted = got.type === 'tile' && got.id === p.id;
    if (unmuted) {
      call.badge(p.id, null);
      call.caption('נטע, את על השתק.', 'את/ה');
      await pause(1300);
      await call.say(p.id, `אוי, תודה! ${p.line}`);
    } else {
      call.talking([p.id], false);
      call.badge(p.id, null);
      call.caption('(סיימה לדבר. אף אחד לא אמר לה כלום.)', p.name);
      await pause(1900);
    }
  }
  return { unmuted };
}

/** Who takes what: a click on a square per task. Resolves to { owners: { task: person }, right }. */
async function divide(call) {
  const owners = {};
  let right = 0;
  for (const [n, id] of TASK_ORDER.entries()) {
    const task = byId(PROBLEMS, id);
    call.caption(`מי לוקח/ת את ${task.icon} ${task.task}? (${n + 1} מתוך ${TASK_ORDER.length})`, 'את/ה');
    if (DEV) window.__kzOwner = PEOPLE.find((p) => p.skill === id).id;
    const got = await call.input({ seconds: 12 });
    if (got.type === 'none') {
      call.caption('(עבר הזמן. אף אחד לא לקח.)');
      await pause(1300);
      continue;
    }
    owners[id] = got.id;
    const good = byId(PEOPLE, got.id).skill === id;
    if (good) right++;
    await call.say(got.id, good ? 'סגור, זה בדיוק התחום שלי.' : 'אני? טוב, אנסה.', { ms: 1400 });
  }
  if (DEV) window.__kzOwner = null;
  return { owners, right };
}

/** The live moments: something happens, and there are 12 seconds to do something about it. */
async function moments(call, { noise }) {
  const scores = {};
  const did = {};
  for (const m of MOMENTS) {
    if (m.onlyIf === 'noise' && !noise) continue;
    if (m.sign) call.badge(m.sign.id, m.sign.badge);
    for (const [id, text] of m.say) await call.say(id, text);
    call.talking(m.talking);
    call.caption(m.caption);
    if (DEV) window.__kzMoment = m.id;
    const got = await call.input({ seconds: 12, actions: CALL_ACTIONS });
    if (DEV) window.__kzMoment = null;
    call.talking(m.talking, false);
    if (m.sign) call.badge(m.sign.id, null);
    did[m.id] = got.type === 'tile' ? `tile:${got.id}` : got.id ?? 'none';
    if (got.type === 'tile') scores[m.id] = m.scores.tile[got.id] ?? m.scores.tile['*'] ?? 0;
    else scores[m.id] = m.scores[got.id ?? 'none'] ?? 0;
    const label = got.type === 'tile' ? `${byId(PEOPLE, got.id).name}, מה דעתך?` : got.id ? byId(CALL_ACTIONS, got.id).text.replace(/^ל/, 'בוחר/ת ל') : '(לא עשית כלום)';
    call.caption(label, 'את/ה');
    await pause(1100);
    const key = got.type === 'tile' ? got.id : got.id ?? 'none';
    const react = m.react[key] ?? (got.type === 'tile' ? m.react.tile : null) ?? m.react['*'];
    for (const [id, text] of react ?? []) await call.say(id, text);
  }
  return { scores, did };
}

/** One minute: five lines in the right order. Two cards do not belong. Resolves to 0..1. */
function briefing(api, owners) {
  return api.card((card, done) => {
    card.classList.add('kz-task');
    const named = Object.entries(owners).map(([task, id]) => `${byId(PEOPLE, id).name} על ${byId(PROBLEMS, task).short}`);
    const cards = BRIEF.map((b) => (b.id === 'who' ? { ...b, text: named.length ? `מי אחראי: ${named.join(', ')}.` : 'מי אחראי: עוד לא חילקנו, אז אני אחראי/ת על הכול.' } : b));
    const order = [];
    let left = 60;
    const clock = el('span', 'mt-clock', '');
    const head = el('div', 'kz-task-head');
    head.append(el('h2', '', 'התדריך שלך: דקה אחת'), clock);
    const out = el('ol', 'kz-brief-out');
    const pool = el('div', 'kz-brief-pool');
    const send = button('זה התדריך');
    card.append(head, el('p', 'kz-brief', 'חמש שורות לפי הסדר: מטרה, משימות, מי אחראי, זמנים, ומה אם משהו משתבש. שתי שורות מיותרות. לחיצה מוסיפה, ולחיצה על שורה בתדריך מורידה אותה.'), out, pool, send);
    const buttons = shuffle(cards).map((c, k) => {
      const b = button('', 'mt-choice kh-wide');
      b.dataset.id = c.id;
      b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', c.text));
      b.addEventListener('click', () => toggle(c.id));
      pool.append(b);
      return b;
    });
    function toggle(id) {
      fx.click();
      const at = order.indexOf(id);
      if (at >= 0) order.splice(at, 1);
      else if (order.length < 5) order.push(id);
      refresh();
    }
    function refresh() {
      out.innerHTML = '';
      for (let k = 0; k < 5; k++) {
        const c = cards.find((x) => x.id === order[k]);
        const li = el('li', c ? 'full' : '', c ? '' : '…');
        if (c) {
          const b = button(c.text, 'kz-line');
          b.title = 'להוריד מהתדריך';
          b.addEventListener('click', () => toggle(c.id));
          li.append(b);
        }
        out.append(li);
      }
      for (const b of buttons) b.classList.toggle('kh-on', order.includes(b.dataset.id));
      clock.textContent = `${left} שנ׳`;
      clock.classList.toggle('low', left <= 10);
      send.disabled = order.length < 5;
    }
    const off = digitKeys(() => buttons);
    const timer = setInterval(() => {
      left--;
      refresh();
      if (left <= 0) finish();
    }, 1000);
    let over = false;
    function finish() {
      if (over) return;
      over = true;
      clearInterval(timer);
      off();
      const right = BRIEF.filter((b) => !b.extra).map((b) => b.id);
      const extra = order.filter((id) => byId(BRIEF, id).extra).length;
      done(Math.max(0, right.filter((id, k) => order[k] === id).length / right.length - extra * 0.1));
    }
    send.addEventListener('click', () => {
      fx.click();
      finish();
    });
    refresh();
  });
}

/** What happened in the group, in plain words. In the real screening nobody tells you. */
function debrief(api, rows) {
  return api.card((card, done) => {
    card.classList.add('kz-task');
    card.append(el('h2', '', 'מה היה שם? (רק במשחק)'), el('p', 'kz-brief', 'במיון אמיתי לא תקבל/י פירוט כזה.'));
    const list = el('ul', 'kz-debrief');
    for (const [v, text] of rows) list.append(el('li', v >= 0.7 ? 'good' : v >= 0.4 ? 'mid' : 'bad', text));
    const go = button('המשך');
    go.addEventListener('click', () => {
      fx.click();
      done();
    });
    card.append(list, go);
    go.focus({ preventScroll: true });
  });
}

/** How to play the call, before it opens. */
function callIntro(game) {
  return showScreen(game, 'kz-screen', async (root, close) => {
    const card = el('div', 'kz-card');
    root.append(card);
    await introCard(card, {
      eyebrow: 'מיון קבוצתי · 17:20',
      title: 'שמונה בשיחה, שני בוחנים',
      lines: [
        'קודם דקה לבד: מה דחוף ומה לא.',
        'אחר כך סבב היכרות. מה שהם אומרים על עצמם יעזור לך לחלק משימות.',
        'בדיון דברים קורים בזמן אמת. אפשר לפעול, ואפשר גם לא.',
        'בסוף: תדריך של דקה.',
      ],
      keys: [
        { keys: ['1', '–', '7'], text: 'לפנות למישהו (או ללחוץ על הריבוע שלו/ה)' },
        { keys: ['Q', 'W', 'E', 'R'], text: 'להציע, לעשות סדר, להכריע, להשתיק את עצמי' },
      ],
      note: 'התרחיש, המשתתפים והציונים הם <b>של המשחק</b>. מה בודקים (חשיבה, תקשורת, צוות, פיקודיות) הוא רשמי.',
      practice: false,
      startLabel: 'נכנסים לקבוצה',
    });
    close();
  });
}

/**
 * The online group simulation. opts: { noise, dark, missFirst } from the lobby.
 * Resolves to { triage, unmuted, owners, right, scores, did, brief, thinking, comm, team, command, sim }.
 */
export async function simulationCall(game, { noise, dark, missFirst }) {
  await callIntro(game);
  const members = [...PEOPLE.map((p) => member(p.id, p.name)), member('me', 'את/ה'), officer(ASSESSORS[0], false), officer(ASSESSORS[1], true)];
  return zoomSession(game, { title: 'קצונה ייעודית · קבוצה 3', members }, async (api) => {
    const call = dressCall(api);
    if (dark) call.tiles.get('me').classList.add('kz-dark');
    call.caption('יש לכם דקה לעבוד לבד. אחר כך מדברים.', 'בוחן');
    const urgent = await triage(api);
    const { unmuted } = await introductions(call, { missFirst });
    await call.say('res', 'תודה. חלקו ביניכם את המשימות.');
    const { owners, right } = await divide(call);
    await call.say('maj', 'יפה. עכשיו תסגרו תוכנית. אנחנו רק מקשיבים.');
    const { scores, did } = await moments(call, { noise });
    call.caption('דקה לתדריך. מי שמוכן/ה.', 'בוחנת');
    const brief = await briefing(api, owners);

    const assign = right / TASK_ORDER.length;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const result = {
      triage: urgent,
      unmuted,
      owners,
      right,
      scores,
      did,
      brief,
      // The four official measures; how they are put together is the game's own.
      thinking: clamp(0.5 * urgent + 0.25 * scores.change + 0.25 * brief),
      comm: clamp(0.35 * (unmuted ? 1 : 0) + 0.35 * scores.hand + 0.3 * scores.overlap - (noise ? 0.2 * (1 - scores.noise) : 0) - (dark ? 0.05 : 0)),
      team: clamp(0.6 * assign + 0.2 * scores.hand + 0.2 * scores.overlap),
      command: clamp(0.4 * scores.stuck + 0.3 * scores.change + 0.3 * brief),
    };
    result.sim = (result.thinking + result.comm + result.team + result.command) / 4;
    const rows = [
      [urgent, `דחיפות: ${Math.round(urgent * PROBLEMS.length)} מתוך ${PROBLEMS.length} בעיות בזמן הנכון.`],
      [unmuted ? 1 : 0, unmuted ? 'נטע הייתה על השתק. שמת לב ואמרת לה.' : 'נטע הייתה על השתק ודיברה לעצמה. היא מתנדבת במד״א.'],
      [assign, `חלוקת משימות: ${right} מתוך ${TASK_ORDER.length} הגיעו למי שמבין/ה בזה.`],
      [scores.hand, scores.hand >= 0.7 ? 'יעל הרימה יד, ונתת לה לדבר.' : 'יעל הרימה יד. אף אחד לא נתן לה לדבר.'],
      ...(noise ? [[scores.noise, scores.noise === 1 ? 'היה אצלך רעש, והשתקת את עצמך.' : 'היה אצלך רעש, והמיקרופון נשאר פתוח.']] : []),
      [scores.stuck, scores.stuck === 1 ? 'שלושה מול שלושה, והכרעת.' : 'שלושה מול שלושה, ולא הכרעת.'],
      [brief, `תדריך: ${Math.round(Math.max(0, brief) * 5)} מתוך 5.`],
    ];
    await debrief(api, rows);
    return result;
  });
}

/** Which question about the group fits what you did in it. */
export function groupVariant({ did = {}, unmuted } = {}) {
  const acts = Object.values(did);
  if (acts.filter((a) => a === 'none').length >= 2) return 'quiet';
  if (['propose', 'decide'].includes(did.overlap) || ['propose', 'decide'].includes(did.hand)) return 'loud';
  return unmuted ? 'good' : 'missed';
}

/**
 * The personal interview, one on one in the same call. state: { order, bio, sim result }.
 * Resolves to { interview 0..1, story: boolean, knew: boolean, mayWaive }.
 */
export function interviewCall(game, { order, bio, group }) {
  const members = [officer(INTERVIEWER, true), member('me', 'את/ה')];
  return zoomSession(game, { title: 'קצונה ייעודית · ריאיון אישי', members }, async (api) => {
    const call = dressCall(api);
    call.root.classList.add('kz-duo');
    const scores = [];
    let mayWaive = false;
    const ask = async (q, choices) => {
      const list = shuffle(choices);
      if (DEV) window.__kzAsk = { q, best: choices.reduce((a, b) => (b.score > a.score ? b : a)).text, worst: choices.reduce((a, b) => (b.score < a.score ? b : a)).text };
      const k = await call.ask('inbal', q, list.map((c) => c.text));
      if (DEV) window.__kzAsk = null;
      scores.push(list[k].score);
      if (list[k].mayWaive) mayWaive = true;
      return list[k];
    };
    await call.tell('inbal', 'שלום. נדבר כמה דקות, רק שנינו. קראתי את השאלון שלך.');
    await ask(INTERVIEW.why.q, INTERVIEW.why.choices);

    const first = byId(TRACKS, order[0]);
    const other = byId(TRACKS, order[1]);
    const knew = await ask(`דירגת את ${first.name} במקום הראשון. מה קראת על המסלול?`, [
      { text: first.fact, score: 1 },
      { text: other.fact, score: 0.1, wrong: true },
      { text: 'לא הרבה. משהו עם אנשים ופיקוד.', score: 0.4 },
    ]);
    if (knew.wrong) await call.tell('inbal', `זה ${other.name}. ב${first.name}: ${first.fact} (רשמי, דף התפקיד, ${first.date})`);

    const role = byId(BIO, 'role');
    const wrote = bio?.role ?? 0;
    const story = await ask(
      wrote === 3 ? 'כתבת שלא היה לך תפקיד של אחריות. ספר/י לי על משהו שכן הובלת.' : `כתבת ש${role.say[wrote]}. ספר/י לי על רגע קשה שם.`,
      role.stories.map((text, k) => ({ text, score: k === wrote ? 1 : 0.2 })).filter((s, k) => k === wrote || k !== (wrote + 2) % 4),
    );
    if (story.score < 1) await call.tell('inbal', 'רגע. בשאלון כתבת משהו אחר. (רושמת)');

    const g = INTERVIEW.group[group];
    await ask(g.q, g.choices);
    await ask(INTERVIEW.keva.q, INTERVIEW.keva.choices);
    const third = byId(TRACKS, order[2]);
    await ask(INTERVIEW.third.q(third.name), INTERVIEW.third.choices);
    await call.tell('inbal', 'תודה. התשובה תגיע במסרון. אפשר לצאת מהשיחה.');
    return { interview: scores.reduce((a, b) => a + b, 0) / scores.length, story: story.score === 1, knew: knew.score === 1, mayWaive };
  });
}
