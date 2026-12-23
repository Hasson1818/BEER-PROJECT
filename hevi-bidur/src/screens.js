import { showScreen, browserWindow, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
// The look of the choice buttons (mt-choice, mt-key, mt-text) comes with the shared test day.
import '../../pilot-path/shared/test-day.js';
import { TRACKS, SONGS, MONOLOGUES, DIALOGUES, VIDEO_SETUP, PLAN, PLAN_RULES, INCIDENTS, PROGRAM, PROGRAM_COUNT } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** The right answer of the choices on screen, for the local test bot only. */
const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};

const nextClick = (b) => new Promise((r) => b.addEventListener('click', () => (fx.click(), r()), { once: true }));

/** A list of choice buttons (mouse, touch, or the number keys). With `seconds` a bar runs out: resolves to null then. */
export function choose(parent, options, { seconds = 0, className = '' } = {}) {
  return new Promise((resolve) => {
    const box = el('div', `kh-list hb-choices ${className}`);
    let timer = null;
    const done = (value) => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      box.remove();
      resolve(value);
    };
    const onKey = (e) => {
      if (e.repeat) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) {
        fx.click();
        done(n - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    if (seconds) {
      const bar = el('div', 'kh-timebar');
      const fill = el('span', '');
      bar.append(fill);
      box.append(bar);
      fill.style.width = '100%';
      requestAnimationFrame(() => {
        fill.style.transition = `width ${seconds}s linear`;
        fill.style.width = '0%';
      });
      timer = setTimeout(() => done(null), seconds * 1000);
    }
    options.forEach((o, k) => {
      const b = button('', 'mt-choice kh-wide');
      if (o.id) b.dataset.id = o.id;
      const text = el('span', 'mt-text', o.text);
      if (o.sub) text.append(el('small', '', o.sub));
      b.append(el('span', 'mt-key', o.icon ?? String(k + 1)), text);
      b.addEventListener('click', () => {
        fx.click();
        done(k);
      });
      box.append(b);
    });
    parent.append(box);
  });
}

// ---------- Registration ----------

/** The (made-up) personal area on the laptop: pick a track. Resolves to the track id ('more' = only information). */
export function registerPage(game) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const { body } = browserWindow(root, 'האזור האישי · הדמיה של המשחק');
    const page = el('div', 'hb-register');
    page.append(
      el('p', 'pp-eyebrow', 'אשכול הווי ותקשורת · הרשמה למיון · אוגוסט'),
      el('h2', 'pp-title', 'לאיזה מקצוע נרשמים?'),
      el('p', 'pp-sub', 'לכל מקצוע משימות אחרות ביום המיון. בוחרים אחד.'),
    );
    const grid = el('div', 'hb-tracks');
    page.append(grid);
    body.append(page);
    const id = await new Promise((resolve) => {
      for (const [k, t] of TRACKS.entries()) {
        const b = button('', `hb-track hb-track-${t.id}`);
        b.dataset.id = t.id;
        b.append(el('span', 'hb-track-icon', t.icon), el('b', '', t.label), el('small', '', t.sub), el('i', 'mt-key', String(k + 1)));
        b.addEventListener('click', () => resolve(t.id));
        grid.append(b);
      }
      const onKey = (e) => {
        const n = Number(e.key);
        if (!e.repeat && n >= 1 && n <= TRACKS.length) grid.children[n - 1].click();
      };
      document.addEventListener('keydown', onKey);
      grid.addEventListener('click', (e) => {
        if (e.target.closest('.hb-track')) document.removeEventListener('keydown', onKey);
      });
    });
    fx.click();
    if (id !== 'more') {
      body.innerHTML = '';
      const ok = el('div', 'mt-login');
      const track = TRACKS.find((t) => t.id === id);
      ok.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', id === 'wind' ? 'כלי נשיפה: מסלול אחר' : `נרשמת: ${track.label}`), el('p', 'pp-sub', id === 'wind' ? 'בלהקה מנגנים גיטרה, בס, תופים וקלידים. לנגני נשיפה יש את תזמורת צה״ל.' : 'עכשיו מחכים למסרון.'));
      body.append(ok);
      await wait(1500);
    }
    close(id);
  });
}

// ---------- The questionnaire ----------

/** The SMS form, one question at a time. Resolves to { [id]: index }. */
export function smsForm(game, questions) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-form');
    root.append(card);
    const answers = {};
    for (const [i, item] of questions.entries()) {
      card.innerHTML = '';
      const head = el('div', 'hb-round-head');
      head.append(el('b', '', 'השאלון מהמסרון'), el('span', 'hb-count', `${i + 1} מתוך ${questions.length}`));
      const bar = el('div', 'pp-bar');
      const fill = el('i');
      fill.style.width = `${(i / questions.length) * 100}%`;
      bar.append(fill);
      card.append(head, bar, el('p', 'hb-q', item.q));
      answers[item.id] = await choose(card, item.choices.map((text) => ({ text })));
    }
    card.innerHTML = '';
    card.append(el('div', 'mt-logo good', '✓'), el('p', 'hb-q', 'השאלון נשלח.'), el('p', 'pp-note', 'השאלות של המשחק. מה כתוב בשאלון האמיתי לא פורסם.'));
    await wait(1500);
    close(answers);
  });
}

// ---------- The bag ----------

/** Packing the bag. Anything can go in; resolves to the set of packed ids. */
export function packBag(game, items, sub) {
  return showScreen(game, 'hb-screen', (root, close) => {
    const card = el('div', 'hb-card');
    card.append(el('p', 'pp-eyebrow', 'ערב לפני יום המיון'), el('h2', 'pp-title', 'מה נכנס לתיק?'), el('p', 'pp-sub', sub));
    const grid = el('div', 'bag-grid');
    const packed = new Set();
    for (const item of items) {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'hb-icon', item.icon), el('span', '', item.label));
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
    const actions = el('div', 'pp-actions hb-center');
    actions.append(go);
    card.append(grid, actions);
    root.append(card);
  });
}

// ---------- Picking songs, monologues, pieces ----------

/**
 * A grid of cards, `count` of them to pick. items: [{ id, icon?, label, sub? }]. `slots` names the picks in order
 * (for example the fast song and the quiet one). Resolves to the ids in the order they were picked.
 */
export function pickCards(game, { eyebrow, title, lines = [], items, count = 1, slots = null, confirm = 'זהו, אלה', note }) {
  return showScreen(game, 'hb-screen', (root, close) => {
    const card = el('div', 'hb-card');
    card.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', title));
    for (const line of lines) card.append(el('p', 'pp-sub', line));
    const picked = [];
    const tray = el('p', 'hb-tray', '');
    const grid = el('div', 'hb-picks');
    const go = button(confirm);
    const refresh = () => {
      for (const b of grid.children) {
        const k = picked.indexOf(b.dataset.id);
        b.classList.toggle('on', k >= 0);
        b.setAttribute('aria-pressed', String(k >= 0));
        b.querySelector('.hb-pick-slot').textContent = k < 0 ? '' : slots ? slots[k] : count > 1 ? String(k + 1) : '✓';
      }
      go.disabled = picked.length !== count;
      const next = slots?.[picked.length];
      tray.textContent = picked.length === count ? 'אפשר להמשיך, או ללחוץ שוב כדי להחליף.' : next ? `עכשיו בוחרים: ${next}` : `נבחרו ${picked.length} מתוך ${count}`;
    };
    for (const it of items) {
      const b = button('', 'hb-pick');
      b.dataset.id = it.id;
      b.append(el('span', 'hb-pick-slot', ''));
      if (it.icon) b.append(el('span', 'hb-icon', it.icon));
      b.append(el('b', '', it.label));
      if (it.sub) b.append(el('small', '', it.sub));
      b.addEventListener('click', () => {
        fx.click();
        const k = picked.indexOf(it.id);
        if (k >= 0) picked.splice(k, 1);
        else {
          if (picked.length === count) picked.pop();
          picked.push(it.id);
        }
        refresh();
      });
      grid.append(b);
    }
    go.addEventListener('click', () => {
      fx.click();
      close([...picked]);
    });
    const actions = el('div', 'pp-actions hb-center');
    actions.append(go);
    card.append(tray, grid);
    if (note) card.append(el('p', 'pp-note', note));
    card.append(actions);
    root.append(card);
    refresh();
  });
}

export const songItems = () => SONGS.map((s) => ({ id: s, label: s }));
export const monologueItems = () => MONOLOGUES.map((m) => ({ id: m.id, icon: m.icon, label: m.title, sub: m.who }));

// ---------- The video ----------

/** Setting up the shot at home. The preview shows (and does not say) what is wrong. Resolves to { score, picks }. */
export function videoSetup(game, { face = '🧑‍🎤' } = {}) {
  return showScreen(game, 'hb-screen', (root, close) => {
    const card = el('div', 'hb-card hb-video');
    card.append(
      el('p', 'pp-eyebrow', 'השלב המקוון · הסרטון'),
      el('h2', 'pp-title', 'מסדרים את הצילום'),
      el('p', 'pp-sub', 'הבוחנים יראו רק את מה שהטלפון רואה. תסתכלו על התמונה ועל פס הרעש, ותחליטו.'),
    );
    const picks = Object.fromEntries(VIDEO_SETUP.map((g) => [g.id, g.options[1].id]));
    const cam = el('div', 'hb-cam');
    const scene = el('div', 'hb-cam-scene');
    scene.append(el('span', 'hb-cam-window', ''), el('span', 'hb-cam-face', face), el('span', 'hb-cam-extra', '👦👧'));
    const meter = el('div', 'hb-noise');
    for (let k = 0; k < 14; k++) meter.append(el('i'));
    cam.append(el('span', 'hb-rec', '● תצוגה'), scene, meter);
    const groups = el('div', 'hb-groups');
    const refresh = () => {
      cam.className = `hb-cam ${VIDEO_SETUP.map((g) => `is-${picks[g.id]}`).join(' ')}`;
      const level = { quiet: 0.12, salon: 0.95, shower: 0.45 }[picks.room];
      [...meter.children].forEach((bar, k) => bar.style.setProperty('--n', String(Math.max(0.08, level * (0.45 + 0.55 * Math.abs(Math.sin(k * 1.9)))))));
      meter.setAttribute('aria-label', `רעש רקע: ${Math.round(level * 100)}%`);
      for (const b of groups.querySelectorAll('button')) {
        const on = picks[b.dataset.group] === b.dataset.id;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      }
    };
    for (const g of VIDEO_SETUP) {
      const box = el('div', 'hb-group');
      box.append(el('b', '', g.title));
      for (const o of g.options) {
        const b = button(o.label, 'hb-chip');
        b.dataset.group = g.id;
        b.dataset.id = o.id;
        b.addEventListener('click', () => {
          fx.click();
          picks[g.id] = o.id;
          refresh();
        });
        box.append(b);
      }
      groups.append(box);
    }
    const layout = el('div', 'hb-video-grid');
    layout.append(cam, groups);
    const go = button('מוכן/ה לצלם');
    go.addEventListener('click', () => {
      fx.click();
      const scores = VIDEO_SETUP.map((g) => g.options.find((o) => o.id === picks[g.id]).score);
      close({ score: scores.reduce((a, b) => a + b, 0) / scores.length, picks });
    });
    const actions = el('div', 'pp-actions hb-center');
    actions.append(go);
    card.append(layout, el('p', 'pp-note', 'רשמי (12.11.2026): מעלים סרטונים דרך הטופס. ההנחיות לצילום עצמו, והציון עליו, הם של המשחק.'), actions);
    root.append(card);
    refresh();
  });
}

/** After a take: send it or shoot again. Resolves to true for another take. */
export function takeReview(game, { takes, max }) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-form');
    const best = Math.max(...takes);
    card.append(el('p', 'pp-eyebrow', 'השלב המקוון · הסרטון'), el('h2', 'pp-title', `טייק ${takes.length} מתוך ${max}`));
    const row = el('div', 'hb-takes');
    takes.forEach((t, k) => {
      const box = el('div', `hb-take${t === best ? ' best' : ''}`);
      box.append(el('span', '', `טייק ${k + 1}`), el('b', '', `${Math.round(t * 100)}%`), el('small', '', t === best ? 'הכי טוב' : ''));
      row.append(box);
    });
    card.append(row, el('p', 'pp-sub', 'נשלח רק הטייק הכי טוב. שלושה טייקים לכל היותר (של המשחק).'));
    root.append(card);
    const options = [{ text: 'שולח/ת את הטייק הכי טוב', id: 'send' }];
    if (takes.length < max) options.push({ text: 'עוד טייק', id: 'again' });
    const k = await choose(card, options);
    close(k === 1);
  });
}

// ---------- Acting ----------

/** The silence: hold, and let go when the audience leans in. Too short is a rush, too long and they think you forgot. */
function holdSilence(card, [lo, hi]) {
  return new Promise((resolve) => {
    const MAX = 4;
    const box = el('div', 'hb-silence');
    const text = el('p', 'hb-q', 'עכשיו השתיקה. לחיצה ארוכה, ולעזוב כשהקהל איתך.');
    const gauge = el('div', 'hb-gauge');
    const zone = el('i', 'hb-gauge-zone');
    const fill = el('i', 'hb-gauge-fill');
    zone.style.insetInlineStart = `${(lo / MAX) * 100}%`;
    zone.style.width = `${((hi - lo) / MAX) * 100}%`;
    gauge.append(zone, fill);
    const crowd = el('div', 'hb-crowd', '🙂🙂🙂🙂🙂');
    const pad = button('', 'hb-pad');
    pad.append(el('b', '', 'שתיקה'), el('small', '', 'להחזיק לחוץ (או רווח), ואז לעזוב'));
    box.append(text, crowd, gauge, pad);
    card.append(box);
    let since = null;
    let ended = false;
    let ticks = 0;
    if (import.meta.env.DEV) window.__hbGame = { kind: 'silence', lo, hi, held: () => (since === null ? 0 : (performance.now() - since) / 1000) };

    const down = (e) => {
      e.preventDefault();
      if (ended || since !== null || e.repeat) return;
      since = performance.now();
      pad.classList.add('down');
    };
    const up = () => {
      if (since === null || ended) return;
      finish((performance.now() - since) / 1000);
    };
    const onKeyDown = (e) => {
      if (e.code === 'Space') down(e);
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') up();
    };
    pad.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    const timer = setInterval(() => {
      if (since === null) return;
      const t = (performance.now() - since) / 1000;
      fill.style.width = `${Math.min(100, (t / MAX) * 100)}%`;
      crowd.textContent = t < lo ? '🙂🙂😮🙂🙂' : t <= hi ? '😮😮😮😮😮' : '😕🙄😕😕🙄';
      if (t > ticks * 0.8) {
        ticks++;
        tone(62, 0.16, { type: 'sine', volume: 0.2, slide: 48 });
      }
      if (t >= MAX) finish(t);
    }, 30);

    async function finish(t) {
      if (ended) return;
      ended = true;
      clearInterval(timer);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      if (import.meta.env.DEV) window.__hbGame = null;
      const miss = t < lo ? lo - t : t > hi ? t - hi : 0;
      const score = miss === 0 ? 1 : miss <= 0.4 ? 0.6 : 0.2;
      text.textContent = score === 1 ? 'אף אחד לא זז. זו שתיקה טובה.' : t < lo ? 'מהר מדי. הקהל לא הספיק להרגיש אותה.' : 'ארוך מדי. חשבו ששכחת את הטקסט.';
      pad.disabled = true;
      fx[score === 1 ? 'ok' : 'bad']();
      await wait(1500);
      box.remove();
      resolve(score);
    }
  });
}

/** One monologue: how to say the first line, the silence, how to say the last one. Resolves to the score, 0..1. */
export function monologue(game, m, { eyebrow }) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-acting');
    root.append(card);
    const frame = () => {
      card.innerHTML = '';
      card.append(el('p', 'pp-eyebrow', eyebrow), el('h2', 'pp-title', `${m.icon} ${m.title}`), el('p', 'pp-sub', m.who));
    };
    const parts = [];
    for (const [k, beat] of m.beats.entries()) {
      frame();
      const line = el('blockquote', 'hb-line', beat.line);
      card.append(line, el('p', 'hb-q hb-small', k ? 'והשורה האחרונה. איך?' : 'איך אומרים את זה?'));
      const options = shuffle(beat.options);
      dev(beat.options[0].text);
      const chosen = options[await choose(card, options)];
      dev(null);
      parts.push(chosen.score);
      const note = el('p', `hb-verdict ${chosen.score === 1 ? 'good' : 'bad'}`, chosen.score === 1 ? 'היד של הבוחן/ת עצרה. מקשיבים לך.' : 'הבוחן/ת רושם/ת משהו.');
      card.append(note);
      fx[chosen.score === 1 ? 'ok' : 'tick']();
      await wait(1200);
      if (!k) {
        note.remove();
        parts.push(await holdSilence(card, m.pause));
      }
    }
    const score = parts.reduce((a, b) => a + b, 0) / parts.length;
    const next = button('סוף הקטע');
    const row = el('div', 'pp-actions hb-center');
    row.append(next);
    card.append(el('p', 'pp-note', `${Math.round(score * 100)}% (הציון והטקסט של המשחק)`), row);
    next.focus();
    await nextClick(next);
    close(score);
  });
}

const KIND = { ok: 1, other: 0.2, off: 0.1 };
const TURN_SECONDS = 25;

/** The dialogues: the examiner reads one character, and in the middle you swap. Resolves to { score, ok, total }. */
export function scenePartner(game) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-acting');
    root.append(card);
    await introCard(card, {
      eyebrow: 'תיאטרון צה״ל · החדר',
      title: 'שני דיאלוגים, שתי הדמויות',
      lines: [
        'רשמי (12.11.2026): לומדים את שתי הדמויות בכל דיאלוג.',
        'הבוחן קורא דמות אחת. את/ה בוחר/ת את השורה של הדמות השנייה.',
        'באמצע הוא יגיד "תחליפו", ואז את/ה הדמות האחרת. שימו לב מי את/ה עכשיו.',
        `יש ${TURN_SECONDS} שניות לכל שורה.`,
      ],
      keys: [{ keys: ['1', '2', '3'], text: 'בחירת שורה (או לחיצה)' }],
      note: 'הדיאלוגים <b>של המשחק</b>. החלפת התפקיד באמצע היא הניחוש של המשחק, כי מה קורה בחדר לא פורסם.',
      practice: false,
      startLabel: 'עולים לבמה',
    });
    let sum = 0;
    let ok = 0;
    let total = 0;
    for (const d of DIALOGUES) {
      card.innerHTML = '';
      const ids = Object.keys(d.cast);
      const head = el('div', 'hb-round-head');
      head.append(el('b', '', d.title), el('span', 'hb-count', d.place));
      const cast = el('div', 'hb-cast');
      const seats = {};
      for (const id of ids) {
        const c = d.cast[id];
        const seat = el('div', 'hb-seat');
        seat.append(el('span', 'hb-seat-face', c.icon), el('b', '', c.name), el('small', '', c.about), el('i', '', ''));
        seats[id] = seat;
        cast.append(seat);
      }
      const feed = el('div', 'hb-feed');
      feed.setAttribute('aria-live', 'polite');
      const area = el('div', '');
      card.append(head, cast, feed, area);
      const say = (name, text, mine) => {
        const p = el('p', `hb-say${mine ? ' me' : ''}`);
        p.append(el('b', '', `${name}: `), el('span', '', text));
        feed.append(p);
        while (feed.children.length > 5) feed.firstChild.remove();
      };
      let me = null;
      for (const turn of d.turns) {
        if (turn.you !== me) {
          if (me !== null) {
            say('הבוחן', 'עצור. עכשיו תחליפו תפקידים.');
            feed.lastChild.classList.add('switch');
            tone(520, 0.12, { volume: 0.1 });
            tone(390, 0.18, { volume: 0.1, at: 0.12 });
            await wait(1100);
          }
          me = turn.you;
          for (const id of ids) {
            seats[id].classList.toggle('me', id === me);
            seats[id].querySelector('i').textContent = id === me ? 'את/ה עכשיו' : 'הבוחן';
          }
        }
        const other = ids.find((id) => id !== me);
        await wait(350);
        say(d.cast[other].name, turn.cue);
        dev(turn.options.find((o) => o.kind === 'ok').text);
        const options = shuffle(turn.options);
        area.append(el('p', 'hb-q hb-small', `מה ${d.cast[me].f ? 'אומרת' : 'אומר'} ${d.cast[me].name}?`));
        const k = await choose(area, options, { seconds: TURN_SECONDS });
        dev(null);
        area.innerHTML = '';
        total++;
        const o = k === null ? null : options[k];
        if (!o) {
          say(d.cast[me].name, '(שתיקה. הטקסט ברח)', true);
          fx.bad();
        } else {
          say(d.cast[me].name, o.text, true);
          sum += KIND[o.kind];
          if (o.kind === 'ok') ok++;
          else say('הבוחן', o.kind === 'other' ? `רגע, זו שורה של ${d.cast[other].name}.` : `${d.cast[me].name} לא ${d.cast[me].f ? 'הייתה אומרת' : 'היה אומר'} את זה.`);
          fx[o.kind === 'ok' ? 'ok' : 'bad']();
        }
        feed.scrollTop = feed.scrollHeight;
        await wait(o?.kind === 'ok' ? 700 : 1500);
      }
      const next = button(d === DIALOGUES.at(-1) ? 'סיימנו' : 'לדיאלוג הבא');
      const row = el('div', 'pp-actions hb-center');
      row.append(next);
      area.append(row);
      next.focus();
      await nextClick(next);
    }
    close({ score: sum / total, ok, total });
  });
}

// ---------- Production ----------

/** Planning a show at a far base on a four-hour line, then two things that go wrong. Resolves to { score, plan, fixes, ok }. */
export function showPlanner(game) {
  return showScreen(game, 'hb-screen', async (root, close, { onClose }) => {
    const card = el('div', 'hb-card hb-plan');
    root.append(card);
    await introCard(card, {
      eyebrow: 'הפקה · החדר',
      title: 'הופעה בבסיס רחוק',
      lines: [
        'מקבלים דף הנחיות, ובונים לו״ז: לוחצים על המשימות לפי הסדר שבו הן קורות.',
        `יש ${PLAN.seconds} שניות. מה שלא שובץ, לא קורה.`,
        'אחר כך, כמו בכל הופעה, דברים משתבשים.',
      ],
      keys: [{ keys: ['1', '–', '6'], text: 'לשבץ משימה (או לחיצה). לחיצה על משימה בלו״ז מוציאה אותה' }],
      note: 'התרחיש, הזמנים, ההנחיות והציון הם <b>של המשחק</b>. מה בודקים ביום המיון להפקה לא פורסם.',
      practice: false,
      startLabel: 'פותחים את הדף',
    });
    card.innerHTML = '';
    const head = el('div', 'hb-round-head');
    const clock = el('span', 'hb-count', '');
    head.append(el('b', '', 'לו״ז ההופעה'), clock);
    const brief = el('ul', 'hb-brief');
    for (const line of PLAN.brief) brief.append(el('li', '', line));
    const strip = el('div', 'hb-strip');
    const list = el('ol', 'hb-plan-list');
    const bank = el('div', 'hb-bank');
    const go = button('סוגרים לו״ז');
    const actions = el('div', 'pp-actions hb-center');
    actions.append(go);
    card.append(head, brief, strip, list, el('p', 'hb-tray', 'לוחצים לפי הסדר:'), bank, actions);

    const order = [];
    const byId = Object.fromEntries(PLAN.tasks.map((t) => [t.id, t]));
    const times = () => {
      let t = PLAN.start;
      const out = {};
      for (const id of order) {
        out[id] = { start: t, end: t + byId[id].min };
        t = out[id].end;
      }
      return out;
    };
    const toggle = (id) => {
      if (closed) return;
      fx.click();
      const k = order.indexOf(id);
      if (k >= 0) order.splice(k, 1);
      else order.push(id);
      refresh();
    };
    const refresh = () => {
      const at = times();
      strip.innerHTML = '';
      list.innerHTML = '';
      for (const id of order) {
        const block = el('span', 'hb-block', byId[id].icon);
        block.style.width = `${(byId[id].min / (PLAN.show - PLAN.start)) * 100}%`;
        block.title = byId[id].label;
        strip.append(block);
        const li = el('li', '');
        const b = button('', 'hb-plan-item');
        b.dataset.id = id;
        b.append(el('time', '', `${hhmm(at[id].start)}–${hhmm(at[id].end)}`), el('span', '', `${byId[id].icon} ${byId[id].label}`), el('i', '', '✕'));
        b.setAttribute('aria-label', `להוציא מהלו״ז: ${byId[id].label}`);
        b.addEventListener('click', () => toggle(id));
        li.append(b);
        list.append(li);
      }
      for (const b of bank.children) b.disabled = order.includes(b.dataset.id);
    };
    for (const [k, t] of PLAN.tasks.entries()) {
      const b = button('', 'hb-chip');
      b.dataset.id = t.id;
      b.append(el('i', 'mt-key', String(k + 1)), el('span', '', `${t.icon} ${t.label}`), el('small', '', `${t.min} דק׳`));
      b.addEventListener('click', () => toggle(t.id));
      bank.append(b);
    }
    const onKey = (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= PLAN.tasks.length) toggle(PLAN.tasks[n - 1].id);
    };
    document.addEventListener('keydown', onKey);
    let closed = false;
    let left = PLAN.seconds;
    clock.textContent = `${left} שנ׳`;
    let ring = null;
    const timer = setInterval(() => {
      left--;
      clock.textContent = `${Math.max(0, left)} שנ׳`;
      clock.classList.toggle('low', left <= 15);
      if (left <= 0) ring?.();
    }, 1000);
    onClose(() => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
    });
    refresh();
    await new Promise((r) => {
      ring = r;
      go.addEventListener('click', r, { once: true });
    });
    closed = true;
    clearInterval(timer);
    document.removeEventListener('keydown', onKey);

    const at = times();
    const checks = PLAN_RULES.map((r) => ({ text: r.text, ok: r.needs.every((id) => at[id]) && r.ok(at) }));
    const plan = checks.filter((c) => c.ok).length / checks.length;
    card.innerHTML = '';
    card.append(el('p', 'pp-eyebrow', 'הלו״ז שלך מול ההנחיות'), el('h2', 'pp-title', `${checks.filter((c) => c.ok).length} מתוך ${checks.length}`));
    const ul = el('ul', 'hb-checks');
    for (const c of checks) ul.append(el('li', c.ok ? 'good' : 'bad', `${c.ok ? '✓' : '✗'} ${c.text}`));
    const next = button('יוצאים לדרך');
    const row = el('div', 'pp-actions hb-center');
    row.append(next);
    card.append(ul, row);
    fx[plan >= 0.8 ? 'done' : 'bad']();
    next.focus();
    await nextClick(next);

    const fixes = [];
    for (const incident of INCIDENTS) {
      card.innerHTML = '';
      fx.notify();
      card.append(el('p', 'pp-eyebrow', incident.title), el('h2', 'pp-title', 'משהו השתבש'), el('p', 'hb-q', incident.text));
      const options = shuffle(incident.options);
      dev(incident.options.reduce((a, b) => (b.score > a.score ? b : a)).text);
      const k = await choose(card, options, { seconds: incident.seconds });
      dev(null);
      const o = k === null ? { score: 0, react: 'לא החלטת בזמן. מישהו אחר החליט במקומך.' } : options[k];
      fixes.push(o.score);
      const on = button('המשך');
      const r = el('div', 'pp-actions hb-center');
      r.append(on);
      card.append(el('p', `hb-verdict ${o.score >= 0.8 ? 'good' : 'bad'}`, o.react), r);
      on.focus();
      await nextClick(on);
    }
    const fix = fixes.reduce((a, b) => a + b, 0) / fixes.length;
    close({ score: 0.55 * plan + 0.45 * fix, plan, fixes: fix, ok: checks.filter((c) => c.ok).length, total: checks.length });
  });
}

// ---------- The jazz programme (epilogue) ----------

/** Five pieces out of eight. Resolves to the ids. */
export function programBuilder(game) {
  return pickCards(game, {
    eyebrow: 'מינהל התרבות · פברואר · תוכנית ג׳אז',
    title: `בונים תוכנית של ${PROGRAM_COUNT} קטעים`,
    lines: ['במשחק את/ה נגן/ית ג׳אז. שלושה סוגי קטעים הם חובה לפי ההנחיות. קראת אותן?'],
    items: PROGRAM.map((p) => ({ id: p.id, icon: p.icon, label: p.label })),
    count: PROGRAM_COUNT,
    confirm: 'שולחים את התוכנית',
    note: 'הקטעים שאינם חובה הם דוגמאות של המשחק.',
  });
}
