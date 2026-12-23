import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';

// בוחן הכוח (task C, part 2): pull-ups, then dips, as a rhythm game. A marker sweeps a bar; press while it is inside
// the green window and that is a repetition. Tiredness shrinks the window and speeds the marker up; one miss and the
// repetition doesn't count, two in a row and you drop off the bar. The info sheet (2023) names the two exercises;
// every number here (the full-score counts, how far you can get) is the game's own.

/** Repetitions for a full score (the game's own). */
export const STRENGTH_REF = { m: { pull: 10, dips: 14 }, f: { pull: 4, dips: 8 } };

const EXERCISES = [
  { id: 'pull', name: 'מתח', sub: 'הסנטר מעל המוט' },
  { id: 'dips', name: 'מקבילים', sub: 'יורדים עד זווית ישרה ועולים' },
];

/** Resolves to { pull, dips } (counted repetitions). `trained`: the errand in the park; `energy` 0..1 from the night. */
export function strengthTest(game, { who = 'm', trained = false, energy = 1 }) {
  return showScreen(game, 'mz-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-strength');
    root.append(card);
    const ref = STRENGTH_REF[who] ?? STRENGTH_REF.m;
    await introCard(card, {
      eyebrow: 'בסיס "מרום" · בוקר · בוחן כוח',
      title: 'מתח ומקבילים',
      lines: [
        'סמן נע על הפס. כשהוא בתוך החלון הירוק לוחצים, וזו חזרה.',
        'עם העייפות החלון מצטמצם והסמן מאיץ. לחיצה מחוץ לחלון: החזרה לא נספרת. פעמיים ברצף: יורדים מהמוט.',
        `קודם מתח, אחר כך מקבילים. ציון מלא במשחק: ${ref.pull} במתח ו־${ref.dips} במקבילים (מספרים של המשחק).`,
      ],
      keys: [{ keys: ['רווח'], text: 'חזרה (או הכפתור הגדול)' }],
      practice: false,
      startLabel: 'עולים למוט',
    });
    card.innerHTML = '';

    const sim = { auto: null, speed: 1 }; // DEV: auto 'good' | 'weak', speed = steps per frame
    if (import.meta.env.DEV) window.__strength = sim;
    const timers = new Set();
    let offKey = () => {};
    onClose(() => {
      for (const t of timers) clearInterval(t);
      offKey();
      if (import.meta.env.DEV) delete window.__strength;
    });

    const counts = {};
    for (const ex of EXERCISES) counts[ex.id] = await runSet(ex, ref[ex.id]);
    await new Promise((r) => setTimeout(r, 900));
    close(counts);

    function runSet(ex, refReps) {
      return new Promise((resolve) => {
        card.innerHTML = '';
        const capacity = Math.max(2, Math.round(refReps * (0.9 + (trained ? 0.3 : 0)) * (0.7 + 0.3 * Math.max(0.4, Math.min(1, energy)))));
        const head = el('div', 'md-hud');
        const title = el('b', '', `${ex.name} · ${ex.sub}`);
        const countEl = el('span', 'mz-reps', '0');
        head.append(title, countEl);
        const canvas = el('canvas', 'mz-fig');
        const rhythm = el('div', 'mz-rhythm');
        const win = el('i', 'mz-window');
        const marker = el('b', 'mz-marker');
        rhythm.append(win, marker);
        const warn = el('p', 'md-warn', '');
        const press = button('חזרה!', 'pp-btn md-step');
        card.append(head, canvas, rhythm, warn, press);

        let p = 0;
        let dir = 1;
        let reps = 0;
        let misses = 0;
        let idle = 0;
        let anim = 0; // seconds left of the repetition animation
        let ended = false;
        const fatigue = () => Math.min(1, reps / capacity);
        const width = () => 0.34 * (1 - 0.7 * fatigue());
        const inside = () => Math.abs(p - 0.5) <= width() / 2;

        function end(text) {
          if (ended) return;
          ended = true;
          clearInterval(timer);
          timers.delete(timer);
          offKey();
          press.disabled = true;
          warn.textContent = text;
          fx[reps >= refReps ? 'done' : 'ok']?.();
          setTimeout(() => resolve(reps), 1300);
        }

        function attempt() {
          if (ended || anim > 0 || reps >= capacity) return;
          idle = 0;
          if (inside()) {
            reps++;
            misses = 0;
            anim = 0.55;
            tone(520 + reps * 20, 0.08, { volume: 0.12 });
            warn.textContent = reps === refReps ? 'ציון מלא! אפשר להמשיך.' : '';
            if (reps >= capacity) setTimeout(() => end(`השרירים נגמרו. ${reps} חזרות.`), 500);
          } else {
            misses++;
            fx.bad();
            warn.textContent = misses >= 2 ? '' : 'החזרה לא נספרה.';
            if (misses >= 2) end(`ירדת מהמוט. ${reps} חזרות.`);
          }
        }

        function step(dt) {
          if (ended) return;
          const speed = 1.1 * (1 + 1.2 * fatigue());
          p += dir * speed * dt;
          if (p > 1) {
            p = 2 - p;
            dir = -1;
          } else if (p < 0) {
            p = -p;
            dir = 1;
          }
          anim = Math.max(0, anim - dt);
          idle += dt;
          if (sim.auto && anim === 0) {
            const stopAt = sim.auto === 'weak' ? Math.ceil(refReps * 0.4) : Infinity;
            if (reps < stopAt && Math.abs(p - 0.5) < width() * 0.25) attempt();
          }
          if (idle > 6) end(`ירדת מהמוט. ${reps} חזרות.`);
        }

        function draw() {
          countEl.textContent = `${reps} חזרות · ציון מלא ${refReps}`;
          win.style.width = `${width() * 100}%`;
          win.style.insetInlineStart = `${(0.5 - width() / 2) * 100}%`;
          marker.style.insetInlineStart = `calc(${p * 100}% - 3px)`;
          marker.classList.toggle('in', inside());
          const t = anim > 0 ? 1 - anim / 0.55 : 0;
          const wave = Math.sin(Math.PI * t);
          drawFigure(canvas, ex.id, ex.id === 'pull' ? wave : 1 - wave);
        }

        const onKey = (e) => {
          if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            attempt();
          }
        };
        document.addEventListener('keydown', onKey);
        offKey = () => document.removeEventListener('keydown', onKey);
        press.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          attempt();
        });
        press.addEventListener('click', (e) => e.detail === 0 && attempt());

        let last = performance.now();
        const timer = setInterval(() => {
          const now = performance.now();
          const dt = Math.min(0.06, (now - last) / 1000);
          last = now;
          for (let n = 0; n < sim.speed && !ended; n++) step(dt);
          draw();
        }, 30);
        timers.add(timer);
        draw();
        press.focus();
      });
    }
  });
}

/** A stick figure on the pull-up bar or the dip bars. `lift` 0..1: 0 = hanging / down, 1 = chin over / arms straight. */
function drawFigure(canvas, kind, lift) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = canvas.clientWidth || 320;
  const H = canvas.clientHeight || 200;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const s = H / 200;
  const cx = W / 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // ground
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, H - 10 * s, W, 10 * s);
  const line = (pts, color = '#f1f5ee', w = 6) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w * s;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
    ctx.stroke();
  };
  const head = (x, y) => {
    ctx.fillStyle = '#f1f5ee';
    ctx.beginPath();
    ctx.arc(x, y, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  if (kind === 'pull') {
    const barY = 30 * s;
    line([[cx - 70 * s, barY], [cx + 70 * s, barY]], '#b8c0c8', 7);
    line([[cx - 70 * s, barY], [cx - 70 * s, H - 10 * s]], '#7d8790', 6);
    line([[cx + 70 * s, barY], [cx + 70 * s, H - 10 * s]], '#7d8790', 6);
    const sy = barY + (62 - 50 * lift) * s;
    const hip = sy + 58 * s;
    const elbowOut = 10 + 20 * lift;
    for (const side of [-1, 1]) {
      const hand = [cx + side * 22 * s, barY];
      const shoulder = [cx + side * 12 * s, sy];
      const elbow = [cx + side * elbowOut * s, (barY + sy) / 2 + 6 * lift * s];
      line([hand, elbow, shoulder]);
    }
    line([[cx, sy], [cx, hip]]);
    line([[cx, hip], [cx - 6 * s, hip + 30 * s], [cx + 8 * s, hip + 46 * s]]);
    line([[cx, hip], [cx + 6 * s, hip + 32 * s], [cx + 14 * s, hip + 46 * s]]);
    head(cx, sy - 18 * s);
  } else {
    const barY = 118 * s;
    line([[cx - 80 * s, barY], [cx + 80 * s, barY]], '#b8c0c8', 7);
    line([[cx - 60 * s, barY], [cx - 60 * s, H - 10 * s]], '#7d8790', 6);
    line([[cx + 60 * s, barY], [cx + 60 * s, H - 10 * s]], '#7d8790', 6);
    const sy = barY - (22 + 34 * lift) * s;
    const hip = sy + 56 * s;
    const hand = [cx, barY];
    const elbow = [cx + (18 - 16 * lift) * s, barY - (14 + 14 * lift) * s];
    line([hand, elbow, [cx, sy]]);
    line([[cx, sy], [cx + 4 * s, hip]]);
    line([[cx + 4 * s, hip], [cx - 4 * s, hip + 30 * s], [cx + 22 * s, hip + 36 * s]]);
    head(cx - 2 * s, sy - 18 * s);
  }
}
