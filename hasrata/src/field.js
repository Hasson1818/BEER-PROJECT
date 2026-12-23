import { screen, el, button, fx, sound, wait, clamp, lerp, dev, foot, loopWith, source } from './kit.js';

// "יד אחת נשק, יד אחת מצלמה": the documenter's epilogue. An exercise at dawn, drawn as silhouettes on a canvas. Holding the
// button films; the team sometimes needs both hands. No enemy, nobody gets hurt, and it is not a part of the screening.

const W = 1000;
const H = 562;
const TAU = Math.PI * 2;
const LENGTH = 33;
const SPEED = 92;
const WALL = { x: 566, top: 292, w: 250 };
const GROUND = 476;
export const MOMENTS = { sun: { from: 5.5, to: 12.5 }, wall: { from: 17, to: 25.5 }, top: { from: 26.5, to: 32 } };
const HELP = 2.4; // seconds with two free hands that the push takes

const ease = (v) => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
/** How far the team has walked at second t: a steady walk that stops at the wall. */
const walked = (t) => {
  const a = Math.min(t, 13);
  const b = clamp(t - 13, 0, 3);
  return SPEED * (a + b - (b * b) / 6);
};

// ---------- Silhouettes ----------

function limb(ctx, x, y, a, b, len, width) {
  const x1 = x + Math.sin(a) * len;
  const y1 = y + Math.cos(a) * len;
  const x2 = x1 + Math.sin(b) * len;
  const y2 = y1 + Math.cos(b) * len;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  return [x2, y2];
}

/** pose: { phase, walk (0..1), arms: [[a, b], [a, b]], lean, crouch, camera ('up' | 'chest'), dir }. */
function body(ctx, x, y, s, pose) {
  const { phase = 0, walk = 0, lean = 0.05, crouch = 0, arms, camera, dir = 1 } = pose;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const hip = -88 + crouch * 30 + Math.abs(Math.sin(phase)) * 3 * walk;
  for (const k of [0, 1]) {
    const p = phase + k * Math.PI;
    const a = Math.sin(p) * 0.46 * walk + crouch * 0.75 + (1 - walk) * (k ? 0.1 : -0.12);
    const b = a - Math.max(0, Math.cos(p)) * 0.75 * walk - crouch * 1.35 - 0.04;
    const [fx0, fy] = limb(ctx, k ? 5 : -5, hip, a, b, 42, 16);
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(fx0 - 2, fy);
    ctx.lineTo(fx0 + 13, fy + 1);
    ctx.stroke();
  }
  ctx.translate(0, hip);
  ctx.rotate(lean);
  ctx.beginPath(); // pack, vest and shoulders
  ctx.roundRect(-34, -66, 20, 48, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.quadraticCurveTo(-24, -40, -17, -64);
  ctx.quadraticCurveTo(0, -76, 17, -62);
  ctx.quadraticCurveTo(25, -30, 16, 4);
  ctx.closePath();
  ctx.fill();
  const swing = Math.sin(phase) * 0.35 * walk;
  const hands = (arms ?? [[0.5 + swing, 1.35], [0.25 - swing, 1.1]]).map(([a, b]) => limb(ctx, 4, -56, a, b, 27, 11));
  ctx.fillRect(-5, -80, 11, 16);
  ctx.beginPath();
  ctx.ellipse(3, -91, 10.5, 12.5, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath(); // helmet
  ctx.arc(1, -94, 15.5, Math.PI, 0);
  ctx.quadraticCurveTo(20, -88, 15, -87);
  ctx.lineTo(-14, -86);
  ctx.closePath();
  ctx.fill();
  if (camera) {
    const [cx, cy] = camera === 'up' ? [hands[0][0] + 4, hands[0][1] - 5] : [14, -38];
    ctx.beginPath();
    ctx.roundRect(cx - 9, cy - 9, 22, 16, 3);
    ctx.fill();
    ctx.fillRect(cx + 12, cy - 6, 8, 10);
    if (camera === 'up') {
      ctx.fillStyle = '#ff3b20';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 4, 2.600, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Every figure is drawn twice: a warm edge on the side of the sun, and the dark body on it. */
function figure(ctx, x, y, s, pose, tone = '#1a1013') {
  ctx.fillStyle = ctx.strokeStyle = '#ffb56a';
  body(ctx, x + 2.4, y - 1.6, s, pose);
  ctx.fillStyle = ctx.strokeStyle = tone;
  body(ctx, x, y, s, pose);
}

// ---------- One frame of the dawn ----------

const ridge = (ctx, offset, base, high, step, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + step; x += step) {
    const u = (x + offset) / 100;
    ctx.lineTo(x, base - high * (0.5 + 0.32 * Math.sin(u * 0.63) + 0.18 * Math.sin(u * 1.47 + 2)));
  }
  ctx.lineTo(W, H);
  ctx.fill();
};

/** view: { t, filming, help (0..1) }. */
export function drawDawn(canvas, view) {
  const ctx = canvas.getContext('2d');
  const { t, filming = false, help = 0 } = view;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const light = ease((t - 3) / 9);
  const sky = ctx.createLinearGradient(0, 0, 0, 440);
  const mix = (a, b) => `rgb(${a.map((v, k) => Math.round(lerp(v, b[k], light))).join(' ')})`;
  sky.addColorStop(0, mix([33, 41, 78], [92, 134, 178]));
  sky.addColorStop(0.55, mix([110, 72, 104], [240, 170, 128]));
  sky.addColorStop(1, mix([214, 110, 86], [255, 222, 158]));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Stars go out while the sun comes up.
  ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - light)})`;
  for (let k = 0; k < 34; k++) ctx.fillRect((k * 197) % W, (k * 71) % 210, k % 5 ? 1.6 : 2.6, k % 5 ? 1.6 : 2.6);
  const walk = walked(t);
  const sunY = lerp(430, 236, ease((t - 3.5) / 12));
  const sunX = 640 - walk * 0.035;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 330);
  glow.addColorStop(0, `rgba(255,240,190,${0.35 + 0.6 * light})`);
  glow.addColorStop(0.3, `rgba(255,196,110,${0.2 + 0.3 * light})`);
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, TAU);
  ctx.fill();
  ridge(ctx, walk * 0.12, 398, 92, 20, mix([120, 78, 104], [213, 146, 122]));
  ridge(ctx, walk * 0.3 + 500, 428, 70, 16, mix([84, 54, 80], [160, 100, 94]));
  ridge(ctx, walk * 0.55 + 900, 456, 44, 14, mix([54, 35, 54], [104, 63, 66]));
  // Low dust on the path.
  ctx.fillStyle = 'rgba(255,205,150,.16)';
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.ellipse(160 + k * 250 - ((walk * 0.8) % 250), GROUND - 6, 190, 15, 0, 0, TAU);
    ctx.fill();
  }

  // The training wall comes in with the path and stops.
  const wallX = WALL.x + walked(20) - walk;
  if (wallX < W + 40) {
    const wood = '#2b1a19';
    ctx.fillStyle = '#ffb56a';
    ctx.fillRect(wallX - 3, WALL.top - 3, WALL.w, 6);
    ctx.fillStyle = wood;
    ctx.fillRect(wallX, WALL.top, WALL.w, 15);
    ctx.fillRect(wallX, WALL.top, 17, GROUND - WALL.top + 4);
    ctx.strokeStyle = wood;
    ctx.lineWidth = 11;
    for (const x of [90, 170, 240]) {
      ctx.beginPath();
      ctx.moveTo(wallX + x, WALL.top + 8);
      ctx.lineTo(wallX + x, GROUND + 4);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wallX + 90, WALL.top + 20);
    ctx.lineTo(wallX + 170, GROUND);
    ctx.moveTo(wallX + 170, WALL.top + 20);
    ctx.lineTo(wallX + 240, GROUND);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,181,106,.4)';
    ctx.lineWidth = 2;
    for (let y = WALL.top + 34; y < GROUND; y += 30) {
      ctx.beginPath();
      ctx.moveTo(wallX, y);
      ctx.lineTo(wallX + 17, y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#1a1013';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, GROUND + 3 + 3 * Math.sin((x + walk) / 47) + 2 * Math.sin((x + walk) / 19));
  ctx.lineTo(W, H);
  ctx.fill();
  ctx.fillStyle = '#0f090b';
  for (let k = 0; k < 9; k++) {
    const x = ((k * 163 - walk * 1.15) % 1300 + 1300) % 1300 - 100;
    ctx.beginPath();
    ctx.ellipse(x, GROUND + 36 + (k % 3) * 15, 32 + (k % 4) * 12, 9, 0, 0, TAU);
    ctx.fill();
  }

  // The team. Four walk in a line; two climb first, the third one needs a push, and you are the last in the line.
  const going = t < 16 ? 1 - ease((t - 14.4) / 1.6) : 0;
  const S = 0.92;
  const climb = (from, startX, endX) => {
    const k = ease((t - from) / 1.7);
    const x = lerp(startX, endX, ease((t - from - 0.35) / 1.2));
    return { x, y: lerp(GROUND, WALL.top, k), k };
  };
  [[15.2, 512, 780], [16, 436, 706]].forEach(([from, x0, x1], n) => {
    const c = climb(from, x0, x1);
    const up = c.k > 0 && c.k < 1;
    const high = t > MOMENTS.top.from && n === 0;
    const reach = n === 1 && t > 17.4 && help < 1;
    const x = reach ? lerp(c.x, 624, ease((t - 17.4) / 0.8)) : c.x;
    figure(ctx, x, c.y, S, {
      phase: walk / 26 + n * 1.3, walk: up ? 0.6 : going, lean: reach ? 0.72 : up ? 0.3 : 0.06, crouch: reach ? 0.75 : up ? 0.7 : 0, dir: reach ? -1 : 1,
      arms: up ? [[2.4, 2.8], [2, 2.6]] : reach ? [[0.6, 0.1], [1.2, 0.6]] : high ? [[2.7, 3], [0.4, 1.2]] : undefined,
    });
  });
  // The third: hangs on the wall until somebody pushes.
  const jump = ease((t - 16.6) / 0.8);
  const done = help >= 1;
  const hang = lerp(GROUND, GROUND - 74, jump);
  const third = done ? { x: 630, y: WALL.top } : { x: lerp(360, WALL.x - 25, ease((t - 15) / 1.6)), y: lerp(hang, WALL.top + 60, help) + (jump >= 1 ? Math.sin(t * 5) * 2.500 : 0) };
  figure(ctx, third.x, third.y, S, {
    phase: jump > 0 && !done ? t * 5 : walk / 26 + 2.6, walk: jump > 0 && !done ? 0.35 : going, lean: jump > 0 && !done ? 0.12 : 0.05,
    arms: jump > 0.3 && !done ? [[2.75, 3], [2.95, 3.1]] : done && t > MOMENTS.top.from ? [[2.5, 2.9], [0.3, 1]] : undefined,
  });
  // You.
  const near = ease((t - 16.6) / 1.4);
  const pushing = t > 17.2 && !done && !filming;
  const step = pushing ? 1 : 0;
  const meX = lerp(246, 440, near) + step * 72;
  const wander = near > 0 && near < 1 ? 1 : 0;
  figure(ctx, meX, GROUND, S, {
    phase: walk / 26 + 3.9 + near * 6, walk: Math.max(going, wander), lean: pushing ? 0.18 : 0.05, crouch: pushing ? 0.16 + 0.1 * Math.sin(t * 6) : 0,
    camera: filming ? 'up' : 'chest', arms: filming ? [[1.75, 1.95], [1.5, 2.2]] : pushing ? [[2.35, 2.75], [2.1, 2.6]] : undefined,
  });
}

// ---------- The scene ----------

const CUES = [
  [0.4, 'מפקד/ת הצוות', 'זזים. שקט לאורך הציר.'],
  [5.5, 'אתם', 'השמש עולה מאחורי הטור. הצוות הולך בלעדיך טוב מאוד.'],
  [12.7, 'מפקד/ת הצוות', 'חומה לפנינו. אחד אחרי השני.'],
  [17, 'מהחומה', 'אני צריך/ה דחיפה! ידיים!'],
];

/** Resolves to { sun, top (seconds filmed), helped, share }. */
export function dawnDrill(game) {
  return screen(game, 'hs-field-screen', async (root, close, { onClose }) => {
    const intro = el('div', 'hs-paper');
    intro.append(
      el('p', 'hs-eyebrow', 'אפילוג · החודש השמיני בהכשרה'),
      el('h2', 'hs-title', 'יד אחת נשק, יד אחת מצלמה'),
      el('p', 'hs-tape', 'זה לא חלק מהמיון. זה מהתפקיד עצמו, ובמשחק זה תרגיל בלבד.'),
      el('p', 'hs-line', 'מחזיקים את הכפתור (או את הרווח) כדי לצלם. משחררים כשהצוות צריך אותך עם שתי ידיים.'),
      source('רשמי, 20.10.2026: הצילום חוזר "כשהמצב המבצעי אפשר"'),
      source('חדשות, 12.12.2025: לומדים לא לצלם בכל רגע'),
    );
    const go = button('יוצאים לתרגיל', 'hs-btn');
    intro.append(go);
    root.append(intro);
    go.focus({ preventScroll: true });
    await new Promise((r) => go.addEventListener('click', r, { once: true }));
    fx.click();
    intro.remove();

    const page = el('div', 'hs-field');
    const view = el('div', 'hs-live hs-dawn');
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.className = 'hs-canvas';
    const marks = el('div', 'hs-finder-marks');
    marks.append(el('span', 'tl'), el('span', 'tr'), el('span', 'bl'), el('span', 'br'));
    const rec = el('span', 'hs-rec', 'תרגיל');
    const cue = el('div', 'hs-cue');
    const who = el('b', '', '');
    const line = el('span', '', '');
    cue.append(who, line);
    const push = el('span', 'hs-push');
    push.append(el('i', ''));
    view.append(canvas, marks, rec, cue, push);
    const hold = button('', 'hs-hold');
    hold.append(el('i', ''), el('span', '', 'להחזיק: לצלם'));
    const hint = el('p', 'hs-hands', '');
    page.append(view, el('div', 'hs-hold-row'), foot('תרגיל בלבד. הסיפור, הזמנים והדמויות של המשחק.'));
    page.children[1].append(hold, hint);
    root.append(page);

    let filming = false;
    const set = (value) => {
      if (value === filming) return;
      filming = value;
      (value ? sound.record : sound.stop)();
      hold.classList.toggle('on', value);
      view.classList.toggle('filming', value);
      hint.textContent = value ? 'המצלמה למעלה. היד תפוסה.' : 'הידיים פנויות.';
      hint.classList.toggle('busy', value);
    };
    hint.textContent = 'הידיים פנויות.';
    const down = (e) => {
      e.preventDefault();
      set(true);
    };
    const up = () => set(false);
    hold.addEventListener('pointerdown', down);
    view.addEventListener('pointerdown', down);
    hold.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const keyDown = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) set(true);
    };
    const keyUp = (e) => e.code === 'Space' && set(false);
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    onClose(() => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
    });

    let t = 0;
    let help = 0;
    let helper = null;
    let total = 0;
    let shown = -1;
    let topSaid = false;
    const filmed = { sun: 0, top: 0 };
    const say = (name, text) => {
      who.textContent = name;
      line.textContent = text;
      cue.classList.remove('in');
      void cue.offsetWidth;
      cue.classList.add('in');
      fx.tick();
    };
    dev({ t: () => t, help: () => help });
    await new Promise((resolve) => {
      const stop = loopWith(onClose, (dt) => {
        t += dt;
        for (let k = CUES.length - 1; k > shown; k--) {
          if (t >= CUES[k][0]) {
            shown = k;
            say(CUES[k][1], CUES[k][2]);
            view.classList.toggle('urgent', k === 3);
            break;
          }
        }
        if (filming) {
          total += dt;
          for (const id of ['sun', 'top']) if (t >= MOMENTS[id].from && t <= MOMENTS[id].to) filmed[id] += dt;
        }
        if (t > MOMENTS.wall.from + 0.8 && help < 1) {
          const before = help;
          if (!filming) help = Math.min(1, help + dt / HELP);
          if (t > MOMENTS.wall.to - 1) {
            help = Math.min(1, Math.max(help, (t - MOMENTS.wall.to + 1) * 1.2));
            if (before < 1) helper ??= 'mate';
          }
          if (help >= 1) {
            helper ??= 'me';
            view.classList.remove('urgent');
            if (helper === 'me') {
              fx.ok();
              say('מלמעלה', 'למעלה! תודה.');
            } else say('מפקד/ת הצוות', 'משכנו מלמעלה. בפעם הבאה, ידיים.');
          }
        }
        if (!topSaid && t >= MOMENTS.top.from) {
          topSaid = true;
          say('מפקד/ת הצוות', 'כולם על החומה. עכשיו אפשר לצלם.');
        }
        push.classList.toggle('show', t > MOMENTS.wall.from + 0.8 && help < 1);
        push.firstChild.style.width = `${help * 100}%`;
        rec.textContent = filming ? '● REC' : 'תרגיל';
        drawDawn(canvas, { t, filming, help });
        if (t >= LENGTH) {
          stop();
          resolve();
        }
      });
    });
    dev(null);
    set(false);
    const out = { sun: filmed.sun, top: filmed.top, helped: helper === 'me', share: total / LENGTH };
    page.remove();

    // ---------- What came home ----------
    const card = el('div', 'hs-paper');
    card.append(el('p', 'hs-eyebrow', 'אחרי התרגיל'), el('h2', 'hs-title', out.helped ? 'ידעת מתי להניח את המצלמה' : 'הצוות חיכה לידיים שלך'));
    card.append(dawnStrip(out));
    const text = [
      out.sun >= 1.5 ? 'השמש מאחורי הטור: יש לך את זה.' : 'השמש מאחורי הטור לא צולמה. שם הצוות הסתדר, ואפשר היה.',
      out.helped ? 'בחומה אין צילום, וזה בסדר. היית שם עם שתי ידיים.' : 'בחומה המצלמה נשארה למעלה, ומישהו אחר משך. קודם הצוות.',
      out.top >= 1.5 ? 'כשהמצב אפשר, חזרת למצלמה.' : 'אחרי החומה היה רגע פנוי, והוא לא צולם.',
    ];
    for (const s of text) card.append(el('p', 'hs-line', s));
    if (out.share > 0.7) card.append(el('p', 'hs-verdict', 'המצלמה הייתה למעלה כמעט כל הזמן. חדשות (12.12.2025): לומדים לא לצלם בכל רגע.'));
    root.append(card);
    const end = button('לסיום', 'hs-btn');
    card.append(end);
    end.focus({ preventScroll: true });
    await wait(50);
    await new Promise((r) => end.addEventListener('click', r, { once: true }));
    fx.click();
    close(out);
  });
}

/** Three frames from the morning. What was not filmed stays black, and the wall is empty on purpose. */
export function dawnFrames(out) {
  const frame = (t, name, on, off, view = {}) => {
    const cell = el('figure', 'hs-film-cell');
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    canvas.className = 'hs-canvas';
    if (on) drawDawn(canvas, { t, ...view });
    else {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#15171a';
      ctx.fillRect(0, 0, 480, 270);
      ctx.fillStyle = '#d6d1c4';
      ctx.font = '700 27px Heebo, sans-serif';
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillText(off, 240, 145);
    }
    cell.append(canvas, el('figcaption', '', name));
    return cell;
  };
  return [
    frame(10.4, 'השמש והטור', out.sun >= 1.5, 'לא צולם'),
    frame(20, 'החומה', !out.helped, 'לא צולם. היו ידיים', { filming: true, help: 0.1 }),
    frame(29, 'כולם למעלה', out.top >= 1.5, 'לא צולם', { help: 1 }),
  ];
}
export function dawnStrip(out) {
  const strip = el('div', 'hs-film');
  strip.append(...dawnFrames(out));
  return strip;
}
