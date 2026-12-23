import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone, noise } from '../../pilot-path/shared/fx.js';
import { HARNESS } from './content.js';

// המגדל (task D): a side view of a 12 m tower in a 2D canvas. The height is from the official page of 2018 ("מבחן
// קפיצה מגובה 12 מטרים"); a harness is mentioned only in 2011 (a 9 m tower). Everything else is the game's own: the
// stairs, the fear meter, the harness check with one wrong item, the "ready" and the jump command with a time
// window, one allowed hesitation, and the choice to step down after the second.

const TOP = 12;
const CLIMB_SPEED = 1.6; // m/s along the stairs
const FEAR_PER_METER = 0.055;
const BREATH = 0.24; // fear per second while breathing

/** Resolves to { jumped, hesitations, spotted, falseAlarms, early, quit, fearPeak }. */
export function towerJump(game, { fearStart = 0.15 } = {}) {
  return showScreen(game, 'mz-screen mz-tower-screen', async (root, close, { onClose }) => {
    const card = el('div', 'mz-card mz-tower');
    root.append(card);
    await introCard(card, {
      eyebrow: 'בסיס "מרום" · המגדל',
      title: 'קפיצה מגובה 12 מטר',
      lines: [
        'לפי דף רשמי מ־2018: "מבחן קפיצה מגובה 12 מטרים". ב־2011 דווח על מגדל של 9 מטר עם רתמה.',
        'עולים במדרגות. מד הפחד עולה עם הגובה. כשהוא מתמלא הרגליים נעצרות, ונושמים.',
        'למעלה בודקים עם המדריך את הרתמה: על כל פריט עונים תקין או לא תקין. קראו את הפירוט.',
        'בפתח: נושמים, אומרים "מוכן/ה", ומחכים לפקודה. קופצים רק אחרי "קפוץ!", ובזמן. היסוס אחד מותר. אחרי השני מחליטים אם להמשיך.',
        'הרתמה, מד הפחד, הפקודה וההיסוסים הם של המשחק.',
      ],
      keys: [
        { keys: ['↑'], text: 'החזקה: לעלות (או W, או הכפתור)' },
        { keys: ['רווח'], text: 'החזקה: נשימה' },
        { keys: ['Enter'], text: '"מוכן/ה" ואחר כך קפיצה' },
        { keys: ['1', '2'], text: 'ברתמה: תקין / לא תקין. אחרי שני היסוסים: עוד ניסיון / לרדת' },
      ],
      practice: false,
      startLabel: 'ניגשים למגדל',
    });
    card.innerHTML = '';

    const sim = { auto: null, speed: 1 }; // DEV: auto 'jump' | 'once' | 'quit'
    if (import.meta.env.DEV) window.__tower = sim;

    const hud = el('div', 'md-hud');
    const heightEl = el('b', '', 'גובה 0 מ׳');
    const statusEl = el('span', '', '');
    hud.append(heightEl, statusEl);
    const canvas = el('canvas', 'mz-tower-canvas');
    const fearRow = el('div', 'md-bar mz-fear');
    const fearBox = el('span');
    const fearFill = el('i');
    fearBox.append(fearFill);
    fearRow.append(el('small', '', 'פחד'), fearBox);
    const say = el('p', 'mz-tower-say', '');
    const panel = el('div', 'mz-harness');
    panel.hidden = true;
    const controls = el('div', 'mz-controls');
    const climbBtn = button('▲ לעלות', 'pp-btn mz-hold');
    const breatheBtn = button('נשימה', 'pp-btn secondary mz-hold');
    const actBtn = button('מוכן/ה', 'pp-btn mz-act');
    controls.append(breatheBtn, climbBtn, actBtn);
    card.append(hud, canvas, fearRow, say, panel, controls);

    const r = { jumped: false, hesitations: 0, spotted: false, falseAlarms: 0, early: 0, quit: false, fearPeak: 0 };
    let phase = 'climb';
    let fear = Math.max(0, Math.min(0.6, fearStart));
    let frozen = false;
    let s = 0; // metres along the stairs
    let walkT = 0;
    const held = { climb: false, breathe: false };
    // door state: 'idle' → 'count' (3·2·1 and a random wait) → 'window' (jump now) ; jump: { t }
    let door = 'idle';
    let doorT = 0;
    let commandAt = 0;
    let windowLen = 0;
    let jumpT = 0;
    let finished = false;
    let autoT = 0;
    let decidePick = null; // set while the "one more try / step down" panel is open

    // ---------- The stairs path (tower-local metres: x 0..4, y 0..12; the door is on the x = 0 side). ----------
    const PATH = [[3.4, 0], [0.6, 3], [3.4, 6], [0.6, 9], [3.4, TOP], [0.35, TOP]];
    const segLen = PATH.slice(1).map((p, k) => Math.hypot(p[0] - PATH[k][0], p[1] - PATH[k][1]));
    const total = segLen.reduce((a, b) => a + b, 0);
    function along(d) {
      let left = Math.max(0, Math.min(total, d));
      for (let k = 0; k < segLen.length; k++) {
        if (left <= segLen[k]) {
          const t = left / segLen[k];
          return [PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * t, PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * t];
        }
        left -= segLen[k];
      }
      return PATH[PATH.length - 1];
    }

    function setControls() {
      climbBtn.hidden = phase !== 'climb';
      breatheBtn.hidden = !(phase === 'climb' || phase === 'door');
      actBtn.hidden = phase !== 'door';
      if (phase === 'door') actBtn.textContent = door === 'idle' ? 'מוכן/ה' : 'קפיצה!';
    }

    // ---------- Harness check ----------
    async function harnessCheck() {
      phase = 'harness';
      setControls();
      say.textContent = 'סמל גיא: "לפני הפתח בודקים רתמה. אני מצביע, את/ה מסתכל/ת ועונה."';
      const bad = HARNESS[Math.floor(Math.random() * HARNESS.length)].id;
      panel.hidden = false;
      for (const item of HARNESS) {
        const wrong = item.id === bad;
        const answer = await new Promise((resolve) => {
          panel.innerHTML = '';
          panel.append(el('p', 'pp-eyebrow', `בדיקת רתמה · ${HARNESS.indexOf(item) + 1}/${HARNESS.length}`), el('h3', 'mz-h3', item.label));
          panel.append(el('p', 'mz-harness-desc', wrong ? item.bad : item.ok));
          const row = el('div', 'pp-actions mz-center');
          const ok = button('1 · תקין ✓', 'pp-btn');
          const no = button('2 · לא תקין ✗', 'pp-btn secondary');
          ok.dataset.answer = 'ok';
          no.dataset.answer = 'bad';
          row.append(ok, no);
          panel.append(row);
          const pick = (v) => {
            document.removeEventListener('keydown', onKey);
            fx.click();
            resolve(v);
          };
          const onKey = (e) => {
            if (e.key === '1') pick('ok');
            else if (e.key === '2') pick('bad');
          };
          document.addEventListener('keydown', onKey);
          ok.addEventListener('click', () => pick('ok'));
          no.addEventListener('click', () => pick('bad'));
          if (import.meta.env.DEV && sim.auto) setTimeout(() => pick(wrong ? 'bad' : 'ok'), 250);
        });
        if (wrong && answer === 'bad') {
          r.spotted = true;
          say.textContent = `סמל גיא: "נכון. ${item.label}: מתקנים." (הוא מתקן ובודק שוב)`;
        } else if (!wrong && answer === 'bad') {
          r.falseAlarms++;
          say.textContent = 'סמל גיא: "זה תקין. תסתכל/י שוב, בשקט."';
        } else if (wrong) say.textContent = `סמל גיא: "עצור. ${item.label}: ${item.bad} בודקים באמת, לא מהר."`;
        else say.textContent = 'סמל גיא: "בדוק."';
        await wait(sim.auto ? 250 : 1100);
      }
      panel.hidden = true;
      phase = 'door';
      door = 'idle';
      setControls();
      say.textContent = 'סמל גיא: "עומדים בפתח. מבט קדימה, לא למטה. כשאת/ה מוכן/ה, תגיד/י."';
    }

    function startCount() {
      door = 'count';
      doorT = 0;
      commandAt = 2.4 + 0.4 + Math.random() * 1.2;
      setControls();
      say.textContent = 'סמל גיא: "שלוש…"';
      tone(640, 0.08, { volume: 0.1 });
    }

    function act() {
      if (finished) return;
      if (phase !== 'door') return;
      if (door === 'idle') return startCount();
      if (door === 'count') {
        r.early++;
        fx.bad();
        door = 'idle';
        setControls();
        say.textContent = 'סמל גיא: "חכה לפקודה! קופצים רק כשאני אומר. מהתחלה."';
        return;
      }
      if (door === 'window') return jump();
    }

    function hesitate(text) {
      r.hesitations++;
      door = 'idle';
      fx.warning?.();
      if (r.hesitations === 1) {
        say.textContent = `${text} סמל גיא: "בסדר. זה קורה. נשימה, ועוד פעם."`;
        setControls();
        return;
      }
      if (r.hesitations === 2) return decide(text);
      // A third time: the instructor takes you down.
      say.textContent = `${text} סמל גיא: "יורדים במדרגות. זה בסדר."`;
      r.quit = true;
      end();
    }

    function decide(text) {
      phase = 'decide';
      setControls();
      say.textContent = `${text} סמל גיא: "פעמיים עצרת. מה עושים?"`;
      panel.hidden = false;
      panel.innerHTML = '';
      panel.append(el('h3', 'mz-h3', 'עוד ניסיון, או לרדת?'), el('p', 'mz-muted', 'של המשחק: לא ידוע אם בפועל סירוב לקפוץ פוסל.'));
      const row = el('div', 'pp-actions mz-center');
      const again = button('1 · עוד ניסיון אחד', 'pp-btn');
      const down = button('2 · לוותר ולרדת במדרגות', 'pp-btn secondary');
      again.dataset.decide = 'again';
      down.dataset.decide = 'quit';
      row.append(again, down);
      panel.append(row);
      const pick = (v) => {
        if (phase !== 'decide') return;
        decidePick = null;
        panel.hidden = true;
        fx.click();
        if (v === 'quit') {
          r.quit = true;
          say.textContent = 'יורדים במדרגות. המדריך שותק כל הדרך.';
          end();
        } else {
          phase = 'door';
          door = 'idle';
          setControls();
          say.textContent = 'סמל גיא: "יופי. נשימה ארוכה. כשאת/ה מוכן/ה."';
        }
      };
      again.addEventListener('click', () => pick('again'));
      down.addEventListener('click', () => pick('quit'));
      decidePick = pick; // keys 1 / 2 (the global Enter and Space handlers are off in this phase)
      if (import.meta.env.DEV && sim.auto) setTimeout(() => pick(sim.auto === 'quit' ? 'quit' : 'again'), 300);
      again.focus();
    }

    function jump() {
      phase = 'jump';
      door = 'jumped';
      r.jumped = true;
      jumpT = 0;
      setControls();
      say.textContent = 'קפצת!';
      noise(0.9, { volume: 0.12, filter: 'lowpass', freq: 900, sweep: 300 });
    }

    function end() {
      if (finished) return;
      finished = true;
      setControls();
      climbBtn.hidden = true;
      breatheBtn.hidden = true;
      actBtn.hidden = true;
      setTimeout(() => close(r), 1700);
    }

    // ---------- Input ----------
    const hold = (btn, key) => {
      const on = (e) => {
        e.preventDefault();
        held[key] = true;
      };
      const off = () => {
        held[key] = false;
      };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    hold(climbBtn, 'climb');
    hold(breatheBtn, 'breathe');
    actBtn.addEventListener('click', (e) => e.detail !== 0 && act());
    const onKeyDown = (e) => {
      // The decide panel (after the 2nd hesitation): keys 1 / 2, and Enter / Space reach its focused button.
      if (phase === 'decide') {
        if (decidePick && (e.key === '1' || e.key === '2')) decidePick(e.key === '1' ? 'again' : 'quit');
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        held.climb = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        held.breathe = true;
      } else if (e.key === 'Enter' && !e.repeat && phase === 'door') {
        e.preventDefault();
        act();
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') held.climb = false;
      else if (e.code === 'Space') held.breathe = false;
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // ---------- Simulation ----------
    function autopilot(dt) {
      if (!sim.auto) return;
      autoT += dt;
      if (phase === 'climb') {
        if (frozen || fear > 0.9) held.breathe = true;
        if (held.breathe && fear < 0.55) held.breathe = false;
        held.climb = !held.breathe;
      } else if (phase === 'door') {
        held.climb = false;
        const willJump = sim.auto === 'jump' || (sim.auto === 'once' && r.hesitations >= 1);
        if (door === 'idle') {
          held.breathe = fear > 0.42;
          if (!held.breathe && autoT > 0.6) {
            autoT = 0;
            startCount();
          }
        } else if (door === 'window' && willJump && doorT - commandAt > 0.25) act();
        else held.breathe = false;
      } else {
        held.climb = false;
        held.breathe = false;
      }
    }

    function step(dt) {
      if (finished && phase !== 'jump') return;
      autopilot(dt);
      const h = phase === 'climb' ? along(s)[1] : TOP;
      const floor = 0.08 + 0.22 * (h / TOP);
      if (held.breathe && phase !== 'jump') fear = Math.max(floor, fear - BREATH * dt);
      if (phase === 'climb') {
        if (frozen && fear <= 0.7) {
          frozen = false;
          say.textContent = 'אפשר להמשיך. לאט.';
        }
        if (held.climb && !frozen && !held.breathe) {
          const before = along(s)[1];
          s = Math.min(total, s + CLIMB_SPEED * dt);
          walkT += dt;
          const after = along(s)[1];
          fear += Math.max(0, after - before) * FEAR_PER_METER;
          if (fear >= 1) {
            fear = 1;
            frozen = true;
            // The climb button is disabled while frozen, so its pointerup may never arrive: let go here.
            held.climb = false;
            fx.bad();
            say.textContent = 'הרגליים לא זזות. נשימה (רווח, או "נשימה").';
          }
          if (s >= total) harnessCheck();
        } else if (h > 2) fear = Math.min(1, fear + 0.008 * (h / TOP) * dt);
      } else if (phase === 'door') {
        if (!held.breathe) fear = Math.min(1, fear + 0.02 * dt);
        if (door === 'count' || door === 'window') {
          doorT += dt;
          if (door === 'count') {
            const n = doorT < 0.8 ? 'שלוש…' : doorT < 1.6 ? 'שתיים…' : doorT < 2.4 ? 'אחת…' : '';
            if (n) say.textContent = `סמל גיא: "${n}"`;
            if (doorT >= commandAt) {
              if (fear > 0.85) {
                hesitate('"קפוץ!" אבל הגוף קפא.');
                return;
              }
              door = 'window';
              windowLen = 1.8 - fear;
              say.textContent = 'סמל גיא: "קפוץ!"';
              tone(980, 0.25, { volume: 0.2 });
              setControls();
            }
          } else if (doorT - commandAt > windowLen) hesitate('לא קפצת בזמן.');
        }
      } else if (phase === 'jump') {
        jumpT += dt;
        if (jumpT > 4.2 && !finished) {
          say.textContent = 'נחתת. 12 מטר.';
          fx.done();
          end();
        }
      }
      r.fearPeak = Math.max(r.fearPeak, fear);
    }

    // ---------- Drawing ----------
    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth || 600;
      const H = canvas.clientHeight || 320;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = H / 15.5;
      const ground = H - 0.9 * scale;
      const towerX = W - 6.4 * scale; // tower-local x = 0 here
      const X = (x) => towerX + x * scale;
      const Y = (y) => ground - y * scale;
      // sky and ground
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#6fa8d8');
      sky.addColorStop(0.75, '#cfe3ef');
      sky.addColorStop(1, '#e8dcc0');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9b48a';
      ctx.fillRect(0, ground, W, H - ground);
      ctx.fillStyle = '#b39d72';
      ctx.fillRect(0, ground, W, 3);
      // height marks
      ctx.fillStyle = 'rgba(20,30,40,.55)';
      ctx.font = `${Math.max(10, 0.55 * scale)}px Heebo, sans-serif`;
      ctx.textAlign = 'right';
      for (let m = 3; m <= TOP; m += 3) {
        ctx.fillRect(X(4.25), Y(m) - 0.5, 0.35 * scale, 1);
        ctx.fillText(`${m} מ׳`, W - 3, Y(m) + 4);
      }
      const stroke = (pts, color, w) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (const p of pts.slice(1)) ctx.lineTo(X(p[0]), Y(p[1]));
        ctx.stroke();
      };
      // tower: posts, braces, stairs, platform, roof
      const steel = '#5b6670';
      stroke([[0, 0], [0, TOP + 2.2]], steel, 4);
      stroke([[4, 0], [4, TOP + 2.2]], steel, 4);
      for (let y = 0; y < TOP; y += 3) {
        stroke([[0, y], [4, y + 3]], 'rgba(91,102,112,.55)', 1.5);
        stroke([[4, y], [0, y + 3]], 'rgba(91,102,112,.55)', 1.5);
        stroke([[0, y + 3], [4, y + 3]], steel, 2.5);
      }
      for (let k = 0; k < 4; k++) stroke([PATH[k], PATH[k + 1]], '#8a6a3a', 3);
      stroke([[-0.2, TOP], [4.2, TOP]], '#3e4850', 5);
      stroke([[1.4, TOP], [1.4, TOP + 1.1], [4, TOP + 1.1]], steel, 2); // railing, open on the door side
      stroke([[-0.4, TOP + 2.2], [4.4, TOP + 2.2]], '#3e4850', 4);
      // cable from above the door to an anchor on the left
      const cableA = [-0.2, TOP + 1.9];
      const anchorX = (8 - towerX) / scale; // tower-local x of a point 8 px from the left edge
      const cableB = [anchorX, 3.3];
      stroke([cableA, cableB], '#2b2b2b', 2);
      stroke([[cableB[0], 0], [cableB[0], cableB[1] + 0.3]], steel, 3);
      // instructor on the platform (from the harness check on)
      if (phase !== 'climb') figure(ctx, X(2.4), Y(TOP), scale, { color: '#2f4a2a', harness: false, pose: 'stand', flip: true });
      // the player
      let px;
      let py;
      let pose = 'stand';
      let rope = null;
      if (phase === 'climb') {
        [px, py] = along(s);
        pose = held.climb && !frozen && !held.breathe ? (Math.floor(walkT * 4) % 2 ? 'walkA' : 'walkB') : 'stand';
      } else if (phase === 'jump') {
        const fall = Math.min(1, jumpT / 0.7);
        const drop = 2.8 * fall * fall;
        const slide = Math.max(0, Math.min(1, (jumpT - 0.7) / 3.2));
        const ease = slide * slide * (3 - 2 * slide);
        const tx = cableA[0] + (cableB[0] - cableA[0]) * ease;
        const ty = cableA[1] + (cableB[1] - cableA[1]) * ease;
        px = tx + (jumpT < 0.7 ? -0.6 * fall : 0);
        py = Math.max(0, ty - 1.9 - drop);
        rope = [[tx, ty], [px, py + 1.6]];
        pose = jumpT < 0.7 ? 'fall' : py <= 0.01 ? 'stand' : 'hang';
      } else {
        px = phase === 'harness' ? 1.6 : 0.35;
        py = TOP;
        pose = door === 'window' ? 'lean' : 'stand';
      }
      if (rope) stroke(rope, '#d9822b', 2);
      else if (phase !== 'climb') stroke([[px, py + 1.6], [cableA[0], cableA[1]]], 'rgba(217,130,43,.8)', 1.5);
      figure(ctx, X(px), Y(py), scale, { color: '#1d2a36', harness: true, pose, shake: fear > 0.75 && phase !== 'jump' ? (fear - 0.75) * 6 : 0 });
    }

    function figure(ctx, x, y, scale, { color, harness, pose, flip = false, shake = 0 }) {
      const u = scale * 0.95; // about a metre
      const dx = shake ? (Math.random() - 0.5) * shake : 0;
      const f = flip ? -1 : 1;
      ctx.save();
      ctx.translate(x + dx, y);
      ctx.scale(f, 1);
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, u * 0.16);
      const hip = [0, -0.9 * u];
      const neck = [0, -1.55 * u];
      const lean = pose === 'lean' ? -0.2 * u : pose === 'fall' ? -0.35 * u : 0;
      const legs =
        pose === 'walkA'
          ? [[0.25 * u, 0], [-0.2 * u, 0]]
          : pose === 'walkB'
            ? [[-0.25 * u, 0], [0.2 * u, -0.15 * u]]
            : pose === 'hang' || pose === 'fall'
              ? [[-0.15 * u, 0.05 * u], [0.2 * u, 0.02 * u]]
              : [[-0.15 * u, 0], [0.15 * u, 0]];
      ctx.beginPath();
      for (const [lx, ly] of legs) {
        ctx.moveTo(hip[0], hip[1]);
        ctx.lineTo(lx, ly);
      }
      ctx.moveTo(hip[0], hip[1]);
      ctx.lineTo(neck[0] + lean, neck[1]);
      const arms = pose === 'hang' ? -2.1 : pose === 'fall' ? -1.9 : -1.05;
      ctx.moveTo(neck[0] + lean, neck[1] + 0.1 * u);
      ctx.lineTo(-0.35 * u + lean, arms * u);
      ctx.moveTo(neck[0] + lean, neck[1] + 0.1 * u);
      ctx.lineTo(0.35 * u + lean, arms * u);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(neck[0] + lean, neck[1] - 0.25 * u, 0.22 * u, 0, Math.PI * 2);
      ctx.fill();
      if (harness) {
        ctx.strokeStyle = '#e07b1f';
        ctx.lineWidth = Math.max(1.5, u * 0.08);
        ctx.beginPath();
        ctx.moveTo(-0.18 * u, hip[1] + 0.05 * u);
        ctx.lineTo(0.18 * u + lean * 0.5, neck[1] + 0.25 * u);
        ctx.moveTo(-0.2 * u, hip[1]);
        ctx.lineTo(0.2 * u, hip[1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    function hudText() {
      const h = phase === 'climb' ? along(s)[1] : phase === 'jump' ? 0 : TOP;
      heightEl.textContent = phase === 'jump' ? 'בקפיצה' : `גובה ${h.toFixed(1)} מ׳`;
      statusEl.textContent = `היסוסים ${r.hesitations}${r.early ? ` · מוקדם ${r.early}` : ''}`;
      fearFill.style.width = `${fear * 100}%`;
      fearFill.style.background = fear > 0.85 ? '#e0644f' : fear > 0.6 ? '#f2c94c' : '#7fd18b';
      breatheBtn.classList.toggle('on', held.breathe);
      climbBtn.classList.toggle('on', held.climb);
      climbBtn.disabled = frozen;
      if (phase === 'climb' && !frozen && !say.textContent) say.textContent = 'החזיקו ▲ כדי לעלות. כשהפחד גבוה, החזיקו נשימה.';
    }

    setControls();
    say.textContent = 'החזיקו ▲ כדי לעלות. כשהפחד גבוה, החזיקו נשימה.';
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      for (let n = 0; n < sim.speed; n++) step(dt);
      hudText();
      draw();
    }, 33);
    onClose(() => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      if (import.meta.env.DEV) delete window.__tower;
    });
    climbBtn.focus();
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
