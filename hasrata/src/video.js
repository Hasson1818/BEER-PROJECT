import { screen, el, button, fx, sound, wait, clamp, dev, foot, keys, loopWith, pencilRing, clockText } from './kit.js';
import { drawDrill, drillCanvas, DRILL_SECONDS, PHASES, SIZES, PASSER } from './drill.js';

// "שלושה שוטים": a 25 second drill that runs once, and three recordings of four seconds. Each recording has its own purpose
// note. Crossing the line between the two people makes them swap places when the takes are played one after the other.

export const TAKE = 4;
export const PURPOSES = [
  { id: 'where', text: 'איפה אנחנו, ומי כאן', hint: 'בהתחלה' },
  { id: 'work', text: 'מה עושים ביחד', hint: 'כשמרימים' },
  { id: 'detail', text: 'הפרט הקטן שהכול תלוי בו', hint: 'כשקושרים' },
];
const SIZE_ORDER = ['wide', 'medium', 'close'];
const overlap = (t, a, b) => Math.max(0, Math.min(t + TAKE, b) - Math.max(t, a));

/** How well one take does one job, 0..1, and what to say about it. */
function fit(take, purpose) {
  const { t, size } = take;
  let value;
  let text;
  if (purpose === 'where') {
    value = { wide: 1, medium: 0.4, close: 0 }[size];
    text = size === 'wide' ? 'רחב: רואים מקום, שני אנשים ותורן. מבינים הכול בשנייה.' : size === 'medium' ? 'בינוני: רואים אנשים, אבל לא איפה הם.' : 'תקריב: פנים או ידיים, בלי לדעת איפה אנחנו.';
  } else if (purpose === 'work') {
    const during = overlap(t, 5, 13) >= 2.5;
    value = during ? { wide: 0.6, medium: 1, close: 0.2 }[size] : { wide: 0.2, medium: 0.4, close: 0 }[size];
    text = during
      ? { medium: 'בינוני, בזמן ההרמה: רואים גם את הידיים וגם את המאמץ.', wide: 'רחב: רואים שהם מרימים, אבל המאמץ קטן בתמונה.', close: 'תקריב: רואים רק אחד מהם. "ביחד" זה שניים.' }[size]
      : 'ההרמה עצמה לא צולמה. זה היה הרגע של "ביחד".';
  } else {
    const during = overlap(t, 13, 18) >= 2.5;
    value = during ? { close: 1, medium: 0.4, wide: 0 }[size] : size === 'close' ? 0.4 : 0;
    text = during
      ? { close: 'תקריב על הקשר: ידיים, חבל ויתד. זה הפרט.', medium: 'בינוני: רואים אדם כורע, ולא את הקשר.', wide: 'רחב: הקשר הוא נקודה קטנה ליד הקרקע.' }[size]
      : size === 'close' ? 'תקריב על פנים. יפה, אבל הקשר הוא מה שמחזיק את התורן.' : 'הקשר לא צולם מקרוב.';
  }
  const blocked = take.side === 'a' && overlap(t, PASSER.from, PASSER.to) > 1;
  return { value: blocked ? value * 0.6 : value, text: blocked ? `${text} ומישהו עבר לפני העדשה.` : text, blocked };
}

const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** Matches the takes to the three notes in the best way. Resolves to { takes (in the order of the notes), checks, score }. */
export function judgeTakes(takes) {
  let best = null;
  for (const order of ORDERS) {
    const row = PURPOSES.map((p, k) => (takes[order[k]] ? { take: takes[order[k]], ...fit(takes[order[k]], p.id) } : { take: null, value: 0, text: 'לא נשארה הקלטה לפתק הזה.' }));
    const sum = row.reduce((a, r) => a + r.value, 0);
    if (!best || sum > best.sum) best = { sum, row };
  }
  const sides = new Set(takes.map((t) => t.side));
  const crossed = sides.size > 1;
  const major = takes.filter((t) => t.side === 'a').length >= 2 ? 'a' : 'b';
  const checks = best.row.map((r, k) => ({ id: PURPOSES[k].id, ok: r.value >= 0.75, value: r.value, text: r.text, strip: k, name: `הקלטה ${k + 1}`, crossed: crossed && r.take?.side !== major }));
  checks.push(crossed
    ? { id: 'line', ok: false, value: 0, text: 'עברת לצד השני של הקו שביניהם, אז בהקרנה הם מתחלפים בצדדים (Vimeo, 22.09.2025).', strip: checks.findIndex((c) => c.crossed) }
    : { id: 'line', ok: true, value: 1, text: 'נשארת בצד אחד של הקו שביניהם, אז ברור מי איפה (Vimeo, 22.09.2025).', strip: 0 });
  const score = clamp((best.sum / 3) * 0.82 + (crossed || takes.length < 2 ? 0 : 0.18));
  return { takes: best.row.map((r) => r.take), checks, score, crossed };
}

/** Plays clips one after the other on a canvas, with a caption over it. clips: [{ view(u), seconds, label }]. */
export async function playClips(canvas, clips, { caption, speed = 1, onClip, alive = () => true } = {}) {
  for (const [k, clip] of clips.entries()) {
    onClip?.(k);
    if (caption) caption.textContent = clip.label ?? '';
    fx.tick();
    const start = performance.now();
    for (;;) {
      if (!alive()) return;
      const u = ((performance.now() - start) / 1000) * speed;
      if (u >= clip.seconds) break;
      drawDrill(canvas, clip.view(u));
      await new Promise((r) => requestAnimationFrame(r));
    }
  }
}
export const takeView = (take, u) => ({ t: Math.min(take.t + u, DRILL_SECONDS - 0.05), size: take.size, side: take.side });

/** Resolves to { kind, takes, checks, score, crossed }. */
export function videoTask(game) {
  return screen(game, 'hs-video-screen', async (root, close, { onClose }) => {
    let open = true;
    onClose(() => (open = false));

    // ---------- 1. The drill sheet ----------
    const intro = el('div', 'hs-paper hs-drill-sheet');
    intro.append(el('p', 'hs-eyebrow', 'שלושה שוטים'), el('h2', 'hs-title', 'התרגיל רץ פעם אחת. יש לך שלוש הקלטות'), el('p', 'hs-line', `שני אנשים מקימים תורן, ב־${DRILL_SECONDS} שניות. כל הקלטה נמשכת ${TAKE} שניות, ולכל אחת יש פתק מטרה. מצלמים בכל סדר שרוצים.`));
    const sample = el('div', 'hs-sizes');
    for (const size of SIZE_ORDER) {
      const cell = el('figure', '');
      const canvas = drillCanvas(320);
      cell.append(canvas, el('figcaption', '', SIZES[size]));
      sample.append(cell);
      drawDrill(canvas, { t: size === 'close' ? 15.4 : 9.6, size, side: 'b' });
    }
    const plan = el('ol', 'hs-phases');
    for (const p of PHASES) {
      const li = el('li', '');
      li.style.flexGrow = p.to - p.from;
      li.append(el('b', '', clockText(p.from)), el('span', '', p.name));
      plan.append(li);
    }
    const tasks = el('ol', 'hs-take-notes live');
    for (const p of PURPOSES) tasks.append(el('li', '', p.text));
    const go = button('מוכן/ה. להתחיל את התרגיל', 'hs-btn');
    intro.append(el('b', 'hs-ask', 'שלושת הפתקים'), tasks, el('b', 'hs-ask', 'מה יקרה ומתי'), plan, el('b', 'hs-ask', 'שלושת הגדלים'), sample, go, foot('התרגיל, הפתקים והניקוד של המשחק. מקלדת: 1–3 גודל, S לעבור צד, רווח להקליט.'));
    root.append(intro);
    go.focus({ preventScroll: true });
    await new Promise((r) => go.addEventListener('click', r, { once: true }));
    fx.click();
    intro.remove();

    // ---------- 2. The drill, once ----------
    const page = el('div', 'hs-shoot-page');
    const notes = el('ol', 'hs-take-notes live');
    for (const p of PURPOSES) notes.append(el('li', '', p.text));
    const view = el('div', 'hs-live');
    const canvas = drillCanvas(960);
    const rec = el('span', 'hs-rec', '');
    const bracket = el('div', 'hs-finder-marks');
    bracket.append(el('span', 'tl'), el('span', 'tr'), el('span', 'bl'), el('span', 'br'));
    const count = el('b', 'hs-countdown', '');
    view.append(canvas, bracket, rec, count);
    const bar = el('div', 'hs-drill-bar');
    const phases = el('div', 'hs-drill-phases');
    for (const p of PHASES) {
      const s = el('span', '', p.name);
      s.style.width = `${((p.to - p.from) / DRILL_SECONDS) * 100}%`;
      phases.append(s);
    }
    const head = el('i', 'hs-playhead');
    bar.append(phases, head);
    const controls = el('div', 'hs-video-controls');
    const sizes = el('div', 'hs-seg');
    SIZE_ORDER.forEach((size, k) => {
      const b = button('', '');
      b.dataset.size = size;
      b.append(el('i', 'hs-key', String(k + 1)), el('span', '', SIZES[size]));
      b.addEventListener('click', () => setSize(size));
      sizes.append(b);
    });
    const cross = button('לעבור לצד השני', 'hs-btn ghost light small');
    cross.dataset.cross = '1';
    const recButton = button('', 'hs-rec-btn');
    const left = el('b', '', '3');
    recButton.append(el('i', ''), el('span', '', 'להקליט'), left);
    controls.append(sizes, recButton, cross);
    page.append(notes, view, bar, controls);
    root.append(page);

    const takes = [];
    let size = 'wide';
    let side = 'a';
    let t = -2.4;
    let now = null;
    const drawControls = () => {
      for (const b of sizes.children) b.classList.toggle('on', b.dataset.size === size);
      for (const b of [...sizes.children, cross]) b.disabled = Boolean(now);
      recButton.disabled = Boolean(now) || takes.length >= 3 || t < 0;
      recButton.classList.toggle('on', Boolean(now));
      left.textContent = String(3 - takes.length);
      cross.textContent = side === 'a' ? 'לעבור לצד של האוהלים' : 'לעבור לצד של הגבעות';
    };
    function setSize(next) {
      if (now) return;
      size = next;
      fx.tick();
      drawControls();
    }
    cross.addEventListener('click', () => {
      if (now) return;
      side = side === 'a' ? 'b' : 'a';
      sound.paper();
      drawControls();
    });
    const record = () => {
      if (now || takes.length >= 3 || t < 0 || t > DRILL_SECONDS - 1.5) return;
      now = { t: Math.min(t, DRILL_SECONDS - TAKE), size, side };
      takes.push(now);
      sound.record();
      const mark = el('u', `s${side}`, SIZES[size]);
      Object.assign(mark.style, { insetInlineStart: `${(now.t / DRILL_SECONDS) * 100}%`, width: `${(TAKE / DRILL_SECONDS) * 100}%` });
      bar.append(mark);
      drawControls();
    };
    recButton.addEventListener('click', record);
    keys(onClose, (e) => {
      if (!page.isConnected) return;
      if (/^[123]$/.test(e.key)) setSize(SIZE_ORDER[Number(e.key) - 1]);
      else if (e.code === 'KeyS') cross.click();
      else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) record();
      }
    });
    drawControls();
    dev({ t: () => t, takes: () => takes.length, busy: () => Boolean(now) });
    await new Promise((resolve) => {
      const stop = loopWith(onClose, (dt) => {
        const before = t;
        t += dt;
        if (before < 0 && t >= 0) {
          count.textContent = '';
          fx.ok();
          drawControls();
        } else if (t < 0) count.textContent = String(Math.ceil(-t));
        if (now && t >= now.t + TAKE) {
          now = null;
          sound.stop();
          drawControls();
        }
        const shown = clamp(t, 0, DRILL_SECONDS - 0.05);
        drawDrill(canvas, { t: shown, size, side });
        head.style.insetInlineStart = `${(shown / DRILL_SECONDS) * 100}%`;
        view.classList.toggle('recording', Boolean(now));
        rec.textContent = now ? `● REC ${(t - now.t).toFixed(1)}` : t < 0 ? 'מתכוננים' : 'המתנה';
        if (t >= DRILL_SECONDS + 0.3 || (takes.length >= 3 && !now && t >= 0)) {
          stop();
          resolve();
        }
      });
    });
    dev(null);
    page.remove();

    // ---------- 3. The three takes, one after the other ----------
    const result = judgeTakes(takes);
    const end = el('div', 'hs-screening');
    const show = el('div', 'hs-live');
    const big = drillCanvas(960);
    const caption = el('span', 'hs-caption', '');
    show.append(big, caption);
    const strip = takesStrip(result.takes);
    const card = el('div', 'hs-paper hs-screening-card');
    card.append(el('p', 'hs-eyebrow', 'הקרנה'), el('h2', 'hs-title', takes.length ? 'שלושת השוטים, אחד אחרי השני' : 'לא הוקלט כלום'));
    end.append(show, strip, card);
    root.append(end);
    const clips = result.takes.map((take, k) => take && { view: (u) => takeView(take, u), seconds: TAKE, label: PURPOSES[k].text }).filter(Boolean);
    const cells = [...strip.children];
    const on = result.takes.map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
    if (clips.length) await playClips(big, clips, { caption, speed: 1.6, alive: () => open, onClip: (k) => cells.forEach((c, i) => c.classList.toggle('on', i === on[k])) });
    cells.forEach((c) => c.classList.remove('on'));
    const list = el('ul', 'hs-checks');
    card.append(list);
    for (const c of result.checks) {
      const li = el('li', c.ok ? 'yes' : 'no');
      li.append(el('i', '', c.ok ? '✓' : '✕'), el('span', '', c.text));
      list.append(li);
      if (!c.ok && cells[c.strip]) cells[c.strip].append(pencilRing({ x: 50, y: 44, w: 94, h: 90 }));
      await wait(300);
    }
    const kind = result.score >= 0.8 ? 'good' : result.score >= 0.5 ? 'mid' : 'bad';
    card.append(el('p', `hs-verdict ${kind}`, { good: 'שלוש הקלטות, שלוש מטרות. אפשר להבין את התרגיל בלי מילה.', mid: 'יש כאן סיפור, אבל חסר בו משהו.', bad: 'מי שלא היה שם לא יבין מה קרה.' }[kind]));
    (kind === 'good' ? fx.done : kind === 'mid' ? fx.ok : fx.bad)();
    const row = el('div', 'hs-actions');
    const cont = button('לשלוח לוועדה', 'hs-btn');
    const again = button('להקרין שוב', 'hs-btn ghost');
    row.append(cont);
    if (clips.length) row.append(again);
    card.append(row);
    let playing = false;
    again.addEventListener('click', async () => {
      if (playing) return;
      playing = true;
      await playClips(big, clips, { caption, speed: 1.6, alive: () => open });
      playing = false;
    });
    cont.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
    await new Promise((r) => cont.addEventListener('click', r, { once: true }));
    fx.click();
    close({ kind: 'video', ...result });
  });
}

/** The three takes side by side, as small pictures. */
export function takesStrip(takes) {
  const strip = el('div', 'hs-film');
  takes.forEach((take, k) => {
    const cell = el('figure', 'hs-film-cell');
    const canvas = drillCanvas(360);
    if (take) drawDrill(canvas, takeView(take, 2));
    else {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#15171a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    cell.append(canvas, el('figcaption', '', take ? `${k + 1} · ${SIZES[take.size]}` : `${k + 1} · אין`));
    strip.append(cell);
  });
  return strip;
}
