import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { SKELETON_SLOTS } from './content.js';

// ההרצאה (task B, part 2). The info sheet (2023): a 5-minute oral talk with no aids, the examiner picks one of the two
// prepared topics. The game's own model: five parts with a planned minute each ("לחלק הבא" on time), eye contact with
// a bored audience (click a face before it falls asleep), and stumbles that come from little preparation, a weak
// skeleton or a short night. 5 minutes of talk pass in one minute.

const TALK = 300; // seconds of talk
const SPEED = 5; // talk seconds per real second
const FACES = 6;

/**
 * `topic`: the one the examiner picked; `prep` 0..1 for that topic; `skeleton` 0..1; `parts`: the skeleton cards in
 * order; `energy` 0..1. Resolves to { score, timing, eye, fluency, stumbles, finished }.
 */
export function lectureTest(game, { topic, prep = 0.5, skeleton = 0.6, parts = [], energy = 1 }) {
  return showScreen(game, 'mz-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-lecture');
    root.append(card);
    await introCard(card, {
      eyebrow: 'כיתה בבית הספר לצניחה · מול מדריכים וקבוצה',
      title: `ההרצאה: ${topic}`,
      lines: [
        'חמישה חלקים: פתיחה, שלוש נקודות וסיכום. לכל חלק בערך דקה. לוחצים "לחלק הבא" כשהשעון מגיע לסימן שלו. מוקדם מדי זה למהר, מאוחר מדי זה להתמרח.',
        'קשר עין: מי שמתחיל להשתעמם (😐) צריך מבט. לוחצים עליו, או על המספר שלו, לפני שהוא נרדם (😴).',
        'אם איבדת את החוט: "נשימה, וממשיכים".',
        'במשחק 5 הדקות עוברות בדקה. הציון של המשחק.',
      ],
      keys: [
        { keys: ['Enter'], text: 'לחלק הבא' },
        { keys: ['1', '–', '6'], text: 'מבט למישהו בקהל' },
        { keys: ['רווח'], text: 'נשימה, כשנתקעים' },
      ],
      practice: false,
      startLabel: 'מתחיל/ה',
    });
    card.innerHTML = '';

    const sim = { auto: null, speed: 1 }; // DEV: auto 'good' | 'bad'
    if (import.meta.env.DEV) window.__lecture = sim;

    const hud = el('div', 'md-hud');
    const clock = el('b', '', '0:00');
    hud.append(el('span', '', topic), clock);
    const line = el('div', 'mz-timeline');
    const needle = el('i', 'mz-needle');
    const segs = SKELETON_SLOTS.map((name) => {
      const s = el('span', 'mz-seg', name);
      line.append(s);
      return s;
    });
    line.append(needle);
    const bubble = el('p', 'mz-bubble', '');
    const crowd = el('div', 'mz-crowd');
    const faces = [];
    for (let k = 0; k < FACES; k++) {
      const b = button('', 'mz-face');
      b.append(el('span', 'mz-face-emoji', '🙂'), el('small', '', String(k + 1)));
      b.addEventListener('click', () => look(k));
      crowd.append(b);
      faces.push({ node: b, state: 'ok', since: 0 });
    }
    const warn = el('p', 'md-warn', '');
    const next = button('לחלק הבא ◂', 'pp-btn mz-next');
    const breathe = button('נשימה, וממשיכים', 'pp-btn secondary mz-breathe');
    breathe.hidden = true;
    const actions = el('div', 'pp-actions mz-center');
    actions.append(breathe, next);
    card.append(hud, line, bubble, el('p', 'mz-muted mz-center-text', 'הקהל'), crowd, warn, actions);

    let T = 0;
    let part = 0;
    let done = false;
    const timing = [];
    let saved = 0;
    let lost = 0;
    let nextBored = 8 + Math.random() * 4;
    // Stumbles: from preparation, the skeleton and the night (the game's own).
    const nStumbles = Math.max(0, Math.min(4, Math.round((1 - prep) * 3 + (skeleton < 0.6 ? 1 : 0) + (energy < 0.8 ? 1 : 0))));
    const stumbleAt = Array.from({ length: nStumbles }, (_, k) => 25 + ((k + 0.3 + Math.random() * 0.5) * (TALK - 60)) / Math.max(1, nStumbles)).sort((a, b) => a - b);
    let stumble = null; // { since }
    let stumbles = 0;
    let fluencyLoss = (1 - skeleton) * 0.2;

    function say() {
      const text = parts[part] ?? '';
      bubble.textContent = `${SKELETON_SLOTS[part] ?? ''}: ${text}`;
      segs.forEach((s, k) => {
        s.classList.toggle('now', k === part);
        s.classList.toggle('past', k < part);
      });
    }

    function look(k) {
      if (done) return;
      const f = faces[k];
      if (f.state === 'bored') {
        saved++;
        fx.click();
      } else if (f.state === 'asleep') {
        warn.textContent = 'החזרת אותו, אבל מאוחר.';
      } else return;
      f.state = 'ok';
      f.since = 0;
    }

    function nextPart() {
      if (done || stumble) return;
      const planned = (part + 1) * 60;
      const delta = T - planned;
      const score = Math.abs(delta) <= 20 ? 1 : Math.abs(delta) <= 40 ? 0.6 : 0.25;
      timing.push(score);
      warn.textContent = score === 1 ? 'בזמן.' : delta < 0 ? 'מהר מדי. הקהל לא הספיק.' : 'התמרחת. הקהל מסתכל על השעון.';
      tone(score === 1 ? 760 : 420, 0.08, { volume: 0.1 });
      part++;
      if (part >= SKELETON_SLOTS.length) return finish(true);
      say();
    }

    function finish(finished) {
      if (done) return;
      done = true;
      clearInterval(timer);
      offKey();
      while (timing.length < SKELETON_SLOTS.length) timing.push(0);
      for (const f of faces) if (f.state === 'bored') lost++; // the asleep ones were counted when they fell asleep
      const timingScore = timing.reduce((a, b) => a + b, 0) / timing.length;
      const eye = saved + lost ? saved / (saved + lost) : 1;
      const fluency = Math.max(0, Math.min(1, 1 - fluencyLoss));
      const score = 0.4 * timingScore + 0.3 * eye + 0.3 * fluency;
      next.disabled = true;
      breathe.hidden = true;
      bubble.textContent = finished ? 'תודה רבה. שאלות?' : 'נגמר הזמן באמצע.';
      warn.textContent = `עיתוי ${Math.round(timingScore * 100)}% · קשר עין ${Math.round(eye * 100)}% · שטף ${Math.round(fluency * 100)}% (של המשחק)`;
      fx[score >= 0.6 ? 'done' : 'bad']();
      setTimeout(() => close({ score, timing: timingScore, eye, fluency, stumbles, finished }), 2200);
    }

    function step(dt) {
      T += dt * SPEED;
      if (T >= TALK) return finish(false);
      // The audience.
      nextBored -= dt * SPEED;
      if (nextBored <= 0) {
        const ok = faces.filter((f) => f.state === 'ok');
        if (ok.length) {
          const f = ok[Math.floor(Math.random() * ok.length)];
          f.state = 'bored';
          f.since = 0;
        }
        nextBored = 7 + Math.random() * 6;
      }
      for (const f of faces) {
        if (f.state === 'bored') {
          f.since += dt * SPEED;
          if (f.since > 14) {
            f.state = 'asleep';
            lost++;
          }
        }
      }
      // Stumbles.
      if (!stumble && stumbleAt.length && T >= stumbleAt[0]) {
        stumbleAt.shift();
        stumble = { since: 0 };
        stumbles++;
        breathe.hidden = false;
        next.disabled = true;
        bubble.textContent = '…איבדת את החוט. מה רציתי להגיד?';
        fx.bad();
      }
      if (stumble) stumble.since += dt * SPEED;
      // DEV autopilot.
      if (sim.auto) {
        const good = sim.auto === 'good';
        if (stumble && (good || stumble.since > 12)) unstick();
        if (!stumble && T >= (part + 1) * (good ? 60 : 32) - (good ? 2 : 0)) nextPart();
        if (good) faces.forEach((f, k) => f.state === 'bored' && f.since > 1.5 && look(k));
      }
    }

    function unstick() {
      if (!stumble) return;
      fluencyLoss += 0.15 + (stumble.since > 8 ? 0.1 : 0);
      stumble = null;
      breathe.hidden = true;
      next.disabled = false;
      say();
      next.focus();
    }

    function draw() {
      const m = Math.floor(T / 60);
      clock.textContent = `${m}:${String(Math.floor(T % 60)).padStart(2, '0')} מתוך 5:00`;
      needle.style.insetInlineStart = `${(T / TALK) * 100}%`;
      for (const f of faces) {
        f.node.querySelector('.mz-face-emoji').textContent = f.state === 'ok' ? '🙂' : f.state === 'bored' ? '😐' : '😴';
        f.node.classList.toggle('bored', f.state === 'bored');
        f.node.classList.toggle('asleep', f.state === 'asleep');
      }
    }

    const onKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        nextPart();
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        unstick();
      } else {
        const n = Number(e.key);
        if (n >= 1 && n <= FACES) look(n - 1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const offKey = () => document.removeEventListener('keydown', onKeyDown);
    next.addEventListener('click', (e) => {
      if (e.detail === 0) return; // Enter on the focused button is handled by the key listener
      nextPart();
    });
    breathe.addEventListener('click', (e) => {
      if (e.detail === 0) return;
      unstick();
    });

    say();
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (let n = 0; n < sim.speed && !done; n++) step(dt);
      if (!done) draw();
    }, 40);
    onClose(() => {
      clearInterval(timer);
      offKey();
      if (import.meta.env.DEV) delete window.__lecture;
    });
    next.focus();
  });
}
