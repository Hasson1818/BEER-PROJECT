import { screen, el, button, fx, sound, wait, clamp, dev, foot, keys, picture, pencilRing, purposeNote } from './kit.js';
import { roomView, yardView, PLACES, WORLD } from './scene.js';

// "מסגרת ואור": a viewfinder that is dragged and resized over a wide drawn scene, and a standing point that turns the light.
// Three purpose notes. The light that ruins the first picture is exactly what the second one needs.

const RATIO = 3 / 2;
const MIN = 300;
const MAX = 1300;

export const STANDS = {
  front: { name: 'הגב לחלון', light: 'האור מלפנים' },
  side: { name: 'החלון בצד', light: 'האור מהצד' },
  back: { name: 'מול החלון', light: 'האור מאחור' },
};
const STAND_ORDER = ['front', 'side', 'back'];

const heightOf = (f) => f.w / RATIO;
const inside = (f, x, y, m = 0) => x >= f.x - m && x <= f.x + f.w + m && y >= f.y - m && y <= f.y + heightOf(f) + m;
/** How much of a box is inside the frame, 0..1. */
const share = (f, b) => {
  const w = Math.min(f.x + f.w, b.x2) - Math.max(f.x, b.x1);
  const h = Math.min(f.y + heightOf(f), b.y2) - Math.max(f.y, b.y1);
  return w > 0 && h > 0 ? (w * h) / ((b.x2 - b.x1) * (b.y2 - b.y1)) : 0;
};
const faceBox = (p) => ({ x1: p.face.x - p.face.w / 2, x2: p.face.x + p.face.w / 2, y1: p.face.y - 100, y2: p.face.y + 102 });

/** The map on the wall: only shows up in the list when it got into the picture. */
function mapCheck(f, place) {
  if (!place.map || share(f, place.map) < 0.04) return [];
  const m = place.map;
  return [{
    id: 'map', ok: false, text: 'המפה שעל הקיר נכנסה לתמונה. כל תמונה מבצעית נבדקת כדי שלא תחשוף מידע (חדשות, 12.12.2025).',
    at: [clamp((m.x1 + m.x2) / 2, f.x + f.w * 0.1, f.x + f.w * 0.9), clamp((m.y1 + m.y2) / 2, f.y + heightOf(f) * 0.12, f.y + heightOf(f) * 0.88)], name: 'המפה',
    fix: 'את המפה שעל הקיר. הייתי מזיז/ה את המסגרת, כדי שלא תיכנס',
  }];
}

function judgePortrait(f, stand) {
  const place = PLACES[stand];
  const { face } = place;
  const eyes = [face.x, face.y];
  if (share(f, faceBox(place)) < 0.75) {
    return [{ id: 'face', ok: false, weight: 1, text: 'הפנים חתוכות או מחוץ לתמונה. ביקשו דיוקן.', at: [f.x + f.w / 2, f.y + heightOf(f) / 2], name: 'הפנים שחסרות', fix: 'את המסגרת. בדיוקן, הפנים צריכות להיות בפנים' }];
  }
  const line = (face.y - f.y) / heightOf(f);
  const size = 206 / heightOf(f);
  return [
    stand === 'back'
      ? { id: 'light', ok: false, weight: 0.45, text: 'האור מאחור, אז הפנים חשוכות. לא רואים את העיניים.', at: eyes, name: 'הפנים החשוכות', fix: 'את האור. הפנים חשוכות, הייתי עומד/ת כשהחלון בצד' }
      : { id: 'light', ok: true, weight: 0.45, text: stand === 'side' ? 'האור מהצד: רואים את העיניים, ואת הצורה של הפנים.' : 'האור מלפנים: הפנים ברורות.', at: eyes, name: 'העיניים', fix: 'את העיניים צריך היה לראות, אז עמדתי ככה שהחלון יאיר אותן' },
    Math.abs(line - 1 / 3) <= 0.095
      ? { id: 'eyes', ok: true, weight: 0.3, text: 'העיניים על קו השליש העליון.', at: eyes, name: 'העיניים', fix: 'העיניים על קו השליש, אז נפגשים איתן קודם' }
      : { id: 'eyes', ok: false, weight: 0.3, text: line > 1 / 3 ? 'העיניים נמוכות בתמונה, ויש הרבה אוויר מעל הראש.' : 'העיניים כמעט נוגעות בקצה העליון.', at: eyes, name: 'העיניים', fix: 'את הגובה. העיניים צריכות להיות על קו השליש העליון' },
    size >= 0.32
      ? { id: 'size', ok: true, weight: 0.25, text: 'קרוב מספיק כדי לפגוש אותה.', at: eyes, name: 'הפנים', fix: 'התקרבתי, כי הפתק ביקש אותה ולא את החדר' }
      : { id: 'size', ok: false, weight: 0.25, text: 'רחוק מדי. היא קטנה, והחדר מספר סיפור אחר.', at: eyes, name: 'הפנים הקטנות', fix: 'את המרחק. הייתי מתקרב/ת עד שהפנים ממלאות שליש מהתמונה' },
    ...mapCheck(f, place),
  ];
}

function judgeShadow(f, stand) {
  const place = PLACES[stand];
  const { face } = place;
  const faceIn = share(f, faceBox(place));
  const bodyIn = share(f, { x1: place.body.x1, x2: place.body.x2, y1: 420, y2: 900 });
  const at = [face.x, face.y];
  if (faceIn < 0.12) {
    return bodyIn > 0.3
      ? [
        { id: 'hidden', ok: true, weight: 0.7, text: 'הפנים מחוץ למסגרת, והידיים והציוד מספרים את הסיפור. גם זה פתרון.', at: [place.hands.x + 50, place.hands.y], name: 'הידיים והציוד', fix: 'הידיים והציוד אומרים לוחם. את הפנים השארתי בחוץ בכוונה' },
        { id: 'read', ok: true, weight: 0.3, text: 'רואים שזה לוחם, גם בלי פנים.', at: [face.x, 760], name: 'האפוד', fix: 'האפוד מספר מי זה, בלי לחשוף' },
        ...mapCheck(f, place),
      ]
      : [{ id: 'empty', ok: false, weight: 1, text: 'אין כאן לוחם. הסתרת את הפנים, ואיתן את כל הסיפור.', at: [f.x + f.w / 2, f.y + heightOf(f) / 2], name: 'המקום הריק', fix: 'את המסגרת. לוחם בלי פנים זה לא תמונה בלי לוחם' }];
  }
  const helmet = f.y <= 176;
  return [
    stand === 'back'
      ? { id: 'hidden', ok: true, weight: 0.6, text: 'צללית: רואים שזה לוחם, ולא רואים מי. האור שהרס את הדיוקן הוא כאן הפתרון.', at, name: 'הפנים השחורות', fix: 'בכוונה. ביקשו לוחם בלי לחשוף פנים, אז עמדתי מול החלון' }
      : { id: 'hidden', ok: false, weight: 0.6, text: 'רואים בדיוק מי זה. הפתק ביקש בלי לחשוף פנים.', at, name: 'הפנים', fix: 'את האור. הייתי עומד/ת מול החלון, ואז נשארת רק צללית' },
    helmet
      ? { id: 'read', ok: true, weight: 0.2, text: 'הקסדה שלמה בתמונה, אז הצורה ברורה.', at: [face.x, 200], name: 'הקסדה', fix: 'הקסדה בצורת חצי עיגול. מספיק קו אחד כדי להבין שזה לוחם' }
      : { id: 'read', ok: false, weight: 0.2, text: 'הקסדה חתוכה. בצללית הצורה היא כל מה שיש.', at: [face.x, Math.max(f.y + 20, 200)], name: 'הקסדה החתוכה', fix: 'את הגובה. הקסדה חתוכה, ובצללית הצורה היא הכול' },
    206 / heightOf(f) >= 0.3
      ? { id: 'size', ok: true, weight: 0.2, text: 'הלוחם ממלא את התמונה.', at: [face.x, 520], name: 'הלוחם', fix: 'התקרבתי, כי הנושא הוא הלוחם ולא החלון' }
      : { id: 'size', ok: false, weight: 0.2, text: 'רחוק מדי. זה נראה כמו תמונה של חלון.', at: [face.x, 520], name: 'הלוחם הקטן', fix: 'את המרחק. זה יצא תמונה של חלון' },
    ...mapCheck(f, place),
  ];
}

function judgeForce(f) {
  const { force, horizon, lead } = PLACES.yard;
  const h = heightOf(f);
  const all = share(f, force);
  const line = (horizon - f.y) / h;
  const before = force.x1 - f.x;
  const after = f.x + f.w - force.x2;
  const mid = [(force.x1 + force.x2) / 2, (force.y1 + force.y2) / 2];
  const maps = mapCheck(f, PLACES.yard);
  return [
    all > 0.93
      ? { id: 'all', ok: true, weight: 0.25, text: 'כל הכוח בתמונה.', at: mid, name: 'הכוח', fix: 'כל הכוח בפנים, אז מבינים שזה צוות ולא אדם אחד' }
      : { id: 'all', ok: false, weight: 0.25, text: 'הכוח חתוך. לא רואים את כולם.', at: [clamp(mid[0], f.x + f.w * 0.1, f.x + f.w * 0.9), clamp(mid[1], f.y + h * 0.1, f.y + h * 0.9)], name: 'הכוח החתוך', fix: 'את המסגרת. חתכתי חלק מהכוח' },
    line > 0.42 && line < 0.58
      ? { id: 'horizon', ok: false, weight: 0.25, text: 'האופק באמצע, והתמונה נחתכת לשני חצאים.', at: [f.x + f.w * 0.25, horizon], name: 'קו האופק', fix: 'את האופק. הוא חותך את התמונה באמצע, הייתי מוריד/ה אותו לשליש' }
      : { id: 'horizon', ok: line > 0.1 && line < 0.9, weight: 0.25, text: line > 0.1 && line < 0.9 ? 'האופק לא באמצע. ברור מה חשוב: השמיים או הדרך.' : 'האופק יצא מהתמונה, וקשה להבין איפה אנחנו.', at: [f.x + f.w * 0.25, clamp(horizon, f.y + h * 0.1, f.y + h * 0.9)], name: 'קו האופק', fix: 'שמתי את האופק בשליש, כדי שהדרך תקבל מקום' },
    before >= Math.max(after * 1.3, f.w * 0.14)
      ? { id: 'lead', ok: true, weight: 0.25, text: 'יש מקום לפני כיוון ההליכה. רואים שהם יוצאים לאנשהו (הכלל הזה: של המשחק).', at: [clamp(lead.x, f.x + 40, f.x + f.w - 40), lead.y], name: 'המקום שלפניהם', fix: 'השארתי מקום לפניהם. ככה מרגישים שהם יוצאים, ולא שהם נעצרים' }
      : { id: 'lead', ok: false, weight: 0.25, text: 'הם הולכים אל קצה התמונה. חסר מקום לפניהם (הכלל הזה: של המשחק).', at: [clamp(force.x1, f.x + f.w * 0.08, f.x + f.w * 0.9), 580], name: 'הראשון בטור', fix: 'את המקום שלפניהם. עכשיו הם נתקעים בקצה התמונה' },
    maps[0] ? { ...maps[0], weight: 0.25 } : { id: 'map', ok: true, quiet: true, weight: 0.25, text: 'המפה שעל הקיר נשארה בחוץ.', at: [f.x + f.w * 0.08, f.y + h * 0.3], name: 'הקצה של התמונה', fix: 'עצרתי את המסגרת לפני הקיר, כי יש עליו מפה' },
  ];
}

export const NOTES = [
  { id: 'guide', who: 'guide', text: 'דיוקן של מדריכה, שיראו את העיניים.', judge: judgePortrait, first: { x: 260, y: 170, w: 1080 }, stand: 'back' },
  { id: 'fighter', who: 'fighter', text: 'לוחם, בלי לחשוף פנים.', judge: judgeShadow, first: { x: 330, y: 60, w: 1080 } },
  { id: 'force', who: null, text: 'הכוח יוצא לתרגיל.', judge: judgeForce, first: { x: 60, y: 60, w: 1200 }, yard: true },
];

export function scoreOf(checks) {
  let got = 0;
  let all = 0;
  for (const c of checks) {
    if (c.weight == null) continue;
    all += c.weight;
    if (c.ok) got += c.weight;
  }
  const minus = checks.some((c) => c.id === 'map' && !c.ok && c.weight == null) ? 0.25 : 0;
  return clamp(got / (all || 1) - minus);
}
const VERDICTS = [[0.85, 'good', 'התמונה עושה מה שביקשו.'], [0.5, 'mid', 'כמעט. משהו אחד מושך לכיוון אחר.'], [-1, 'bad', 'יצאה תמונה, אבל לא זאת שביקשו.']];

const sceneOf = (shot) => (NOTES.find((n) => n.id === shot.note).yard ? yardView() : roomView({ stand: shot.stand, who: shot.note }));
/** The picture the player took, cropped from the scene. */
export function shotPicture(shot, className = 'hs-shot') {
  const f = shot.frame;
  return picture(sceneOf(shot), { viewBox: `${f.x} ${f.y} ${f.w} ${heightOf(f)}`, className, label: 'התמונה שצילמת' });
}
/** A place in the scene, in percent of the picture that was taken. */
export const placeInShot = (shot, [x, y]) => ({
  x: clamp(((x - shot.frame.x) / shot.frame.w) * 100, 9, 91),
  y: clamp(((y - shot.frame.y) / heightOf(shot.frame)) * 100, 11, 89),
});

// ---------- The print that comes out ----------

async function printCard(root, shot, note, { left, light }) {
  const layer = el('div', 'hs-print-layer');
  const card = el('div', 'hs-print');
  const photo = el('div', 'hs-print-photo');
  photo.append(shotPicture(shot));
  const thirds = el('span', 'hs-thirds');
  photo.append(thirds);
  const side = el('div', 'hs-print-side');
  card.append(photo, side);
  layer.append(card);
  root.append(layer);
  side.append(purposeNote(note.text, { eyebrow: 'הפתק ביקש' }));
  await wait(900);
  const list = el('ul', 'hs-checks');
  side.append(list);
  const marked = [];
  for (const c of shot.checks) {
    const li = el('li', c.ok ? 'yes' : 'no');
    li.append(el('i', '', c.ok ? '✓' : '✕'), el('span', '', c.text));
    list.append(li);
    const at = placeInShot(shot, c.at);
    // A mistake is always marked; what worked is marked only where there is room for another ring.
    if (!c.ok || (!c.quiet && marked.every((m) => Math.hypot(m.x - at.x, (m.y - at.y) * 0.7) > 26))) {
      marked.push(at);
      photo.append(pencilRing({ ...at, w: 26, h: 34, kind: c.ok ? 'ok' : 'red', delay: 60 }));
      sound.pencil();
    }
    await wait(420);
  }
  const [, kind, text] = VERDICTS.find(([min]) => shot.score >= min);
  side.append(el('p', `hs-verdict ${kind}`, text));
  if (light) side.append(el('p', 'hs-line small', light));
  (shot.score >= 0.85 ? fx.done : shot.score >= 0.5 ? fx.ok : fx.bad)();
  const row = el('div', 'hs-actions');
  side.append(row);
  const again = left > 0 && shot.score < 1 ? button('לצלם שוב', 'hs-btn ghost') : null;
  const keep = button(again ? 'להגיש את זאת' : 'המשך', 'hs-btn');
  row.append(keep);
  if (again) row.append(again);
  keep.focus({ preventScroll: true });
  row.scrollIntoView({ block: 'nearest' });
  const answer = await new Promise((resolve) => {
    keep.addEventListener('click', () => resolve('keep'));
    again?.addEventListener('click', () => resolve('again'));
  });
  fx.click();
  layer.remove();
  return answer;
}

// ---------- The task ----------

/** Three notes, two shots for each. Resolves to { kind, shots: [{ note, frame, stand, checks, score }], score }. */
export function stillsTask(game) {
  return screen(game, 'hs-stills-screen', async (root, close, { onClose }) => {
    const page = el('div', 'hs-stills');
    const head = el('div', 'hs-stills-head');
    const roomBox = el('div', 'hs-room');
    const scene = el('div', 'hs-room-pic');
    const frameNode = el('div', 'hs-frame');
    frameNode.append(el('i', 'v1'), el('i', 'v2'), el('i', 'h1'), el('i', 'h2'));
    const handle = el('span', 'hs-handle');
    frameNode.append(handle);
    roomBox.append(scene, frameNode);
    const finder = el('div', 'hs-finder');
    const finderPic = el('div', 'hs-finder-pic');
    const finderMarks = el('div', 'hs-finder-marks');
    finderMarks.append(el('span', 'tl'), el('span', 'tr'), el('span', 'bl'), el('span', 'br'), el('i', 'v1'), el('i', 'v2'), el('i', 'h1'), el('i', 'h2'));
    const readout = el('p', 'hs-readout');
    finder.append(finderPic, finderMarks, readout);
    const stands = el('div', 'hs-stands');
    const controls = el('div', 'hs-controls');
    const less = button('−', 'hs-round');
    less.setAttribute('aria-label', 'להתקרב');
    const more = button('+', 'hs-round');
    more.setAttribute('aria-label', 'להתרחק');
    const range = el('input');
    Object.assign(range, { type: 'range', min: MIN, max: MAX, step: 10, dir: 'rtl' });
    range.setAttribute('aria-label', 'גודל המסגרת');
    const shoot = button('', 'hs-shoot');
    shoot.setAttribute('aria-label', 'לצלם');
    shoot.append(el('i', ''));
    controls.append(el('span', 'hs-size-label', 'צר'), less, range, more, el('span', 'hs-size-label', 'רחב'), shoot);
    page.append(head, roomBox, finder, stands, controls, foot('גררו את המסגרת, שנו את הגודל וצלמו. מקלדת: חצים, + ו־−, רווח. בטלפון: גרירה וצביטה. כל התרגיל של המשחק.'));
    root.append(page);
    const flash = el('div', 'hs-flash');
    root.append(flash);

    const frame = { x: 0, y: 0, w: 800 };
    let stand = 'back';
    let note = null;
    let busy = true;

    const fit = () => {
      frame.w = clamp(frame.w, MIN, MAX);
      frame.x = clamp(frame.x, 0, WORLD.w - frame.w);
      frame.y = clamp(frame.y, 0, WORLD.h - heightOf(frame));
    };
    function draw() {
      fit();
      const h = heightOf(frame);
      Object.assign(frameNode.style, { left: `${(frame.x / WORLD.w) * 100}%`, top: `${(frame.y / WORLD.h) * 100}%`, width: `${(frame.w / WORLD.w) * 100}%`, height: `${(h / WORLD.h) * 100}%` });
      finderPic.firstElementChild?.firstElementChild?.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.w} ${h}`);
      range.value = frame.w;
      readout.textContent = note?.yard ? 'אור טוב · הכוח בתנועה' : STANDS[stand].light;
    }
    const resize = (w, cx = frame.x + frame.w / 2, cy = frame.y + heightOf(frame) / 2) => {
      const next = clamp(w, MIN, MAX);
      const fx0 = (cx - frame.x) / frame.w;
      const fy0 = (cy - frame.y) / heightOf(frame);
      frame.w = next;
      frame.x = cx - fx0 * frame.w;
      frame.y = cy - fy0 * heightOf(frame);
      draw();
    };
    function setScene() {
      const art = note.yard ? yardView() : roomView({ stand, who: note.who });
      scene.innerHTML = '';
      scene.append(picture(art, { viewBox: `0 0 ${WORLD.w} ${WORLD.h}`, className: 'hs-scene' }));
      finderPic.innerHTML = '';
      finderPic.append(picture(art.replaceAll(/\bs(\d+)([a-z])\b/g, 'f$1$2'), { viewBox: '0 0 1600 900', className: 'hs-scene' }));
      for (const b of stands.querySelectorAll('button')) {
        b.classList.toggle('on', b.dataset.id === stand);
        b.setAttribute('aria-pressed', String(b.dataset.id === stand));
      }
      draw();
    }
    function setStand(id) {
      if (busy || note.yard || id === stand) return;
      stand = id;
      fx.tick();
      roomBox.classList.remove('turn');
      void roomBox.offsetWidth;
      roomBox.classList.add('turn');
      setScene();
    }
    // Where to stand: three small plans of the room from above.
    STAND_ORDER.forEach((id, k) => {
      const b = button('', 'hs-stand');
      b.dataset.id = id;
      const cam = { front: [50, 26, 180], side: [18, 50, 90], back: [50, 80, 0] }[id];
      b.append(
        picture(`<rect x="3" y="3" width="94" height="94" rx="4" fill="#efe9dc" stroke="#6f6a5f" stroke-width="3"/><rect x="22" y="0" width="56" height="8" fill="#ffc531"/><path d="M26 8h48l10 34H16z" fill="#ffc531" opacity=".32"/><circle cx="50" cy="52" r="9" fill="#5c653a"/><g transform="translate(${cam[0]} ${cam[1]}) rotate(${cam[2]})"><path d="M0-3l17-24h-34z" fill="#d8321f" opacity=".28"/><rect x="-9" y="-5" width="18" height="13" rx="2" fill="#d8321f"/><rect x="-4" y="-9" width="8" height="6" fill="#d8321f"/></g>`, { viewBox: '0 0 100 100', className: 'hs-plan' }),
        el('b', '', STANDS[id].name),
        el('small', '', STANDS[id].light),
        el('i', 'hs-key', String(k + 1)),
      );
      b.addEventListener('click', () => setStand(id));
      stands.append(b);
    });
    const yardLine = el('p', 'hs-yard-line', 'כאן עומדים במקום אחד, בתוך המחסן. הכול תלוי במסגרת.');
    stands.append(yardLine);

    // ---------- Mouse, finger and pinch, on the room and on the viewfinder itself ----------
    const pointers = new Map();
    let mode = null;
    let pinch = 0;
    function attach(box, scaleOf, pan) {
      const local = (e) => {
        const r = box.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      };
      box.addEventListener('pointerdown', (e) => {
        if (busy || e.button) return;
        e.preventDefault();
        box.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
          const [a, b] = [...pointers.values()];
          pinch = Math.hypot(a.x - b.x, a.y - b.y);
          mode = 'pinch';
          return;
        }
        if (e.target === handle) mode = 'size';
        else {
          mode = 'move';
          if (!pan) {
            const p = local(e);
            const x = p.x * WORLD.w;
            const y = p.y * WORLD.h;
            if (!inside(frame, x, y)) {
              frame.x = x - frame.w / 2;
              frame.y = y - heightOf(frame) / 2;
              draw();
            }
          }
        }
      });
      box.addEventListener('pointermove', (e) => {
        const old = pointers.get(e.pointerId);
        if (!old || busy) return;
        const now = { x: e.clientX, y: e.clientY };
        pointers.set(e.pointerId, now);
        if (mode === 'pinch' && pointers.size >= 2) {
          const [a, b] = [...pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          // Fingers apart on the viewfinder = closer; on the plan of the room they stretch the frame itself.
          if (d > 10 && pinch > 10) resize(frame.w * (pan ? pinch / d : d / pinch));
          pinch = d;
          return;
        }
        const k = scaleOf(box);
        const dx = (now.x - old.x) * k;
        const dy = (now.y - old.y) * k;
        if (mode === 'size') {
          frame.w = clamp(frame.w + Math.max(dx, dy * RATIO), MIN, Math.min(MAX, WORLD.w - frame.x, (WORLD.h - frame.y) * RATIO));
        } else if (mode === 'move') {
          frame.x += pan ? -dx : dx;
          frame.y += pan ? -dy : dy;
        }
        draw();
      });
      const end = (e) => {
        pointers.delete(e.pointerId);
        mode = pointers.size ? 'move' : null;
      };
      box.addEventListener('pointerup', end);
      box.addEventListener('pointercancel', end);
      box.addEventListener('wheel', (e) => {
        if (busy) return;
        e.preventDefault();
        resize(frame.w * (e.deltaY > 0 ? 1.06 : 0.94));
      }, { passive: false });
    }
    attach(roomBox, (box) => WORLD.w / box.getBoundingClientRect().width, false);
    attach(finder, (box) => frame.w / box.getBoundingClientRect().width, true);
    range.addEventListener('input', () => !busy && resize(Number(range.value)));
    less.addEventListener('click', () => !busy && resize(frame.w * 0.9));
    more.addEventListener('click', () => !busy && resize(frame.w * 1.1));

    let release = null;
    shoot.addEventListener('click', () => release?.());
    keys(onClose, (e) => {
      if (busy) return;
      const step = frame.w * (e.shiftKey ? 0.1 : 0.03);
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        document.activeElement?.blur?.();
        frame.x += moves[e.key][0];
        frame.y += moves[e.key][1];
        draw();
      } else if (e.key === '+' || e.key === '=') resize(frame.w * 1.05);
      else if (e.key === '-' || e.key === '_' || e.key === '−') resize(frame.w * 0.95);
      else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) release?.();
      } else if (/^[123]$/.test(e.key)) setStand(STAND_ORDER[Number(e.key) - 1]);
    });

    const shots = [];
    for (const [i, n] of NOTES.entries()) {
      note = n;
      if (n.stand) stand = n.stand;
      Object.assign(frame, n.first);
      head.innerHTML = '';
      head.append(purposeNote(n.text, { count: `${i + 1} מתוך ${NOTES.length}` }));
      const left = el('p', 'hs-left');
      head.append(left);
      page.classList.toggle('yard', Boolean(n.yard));
      let best = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        left.textContent = attempt === 1 ? 'שני צילומים לכל פתק' : 'צילום אחרון לפתק הזה';
        busy = false;
        setScene();
        dev({ note: n.id, frame: () => ({ ...frame, h: heightOf(frame) }), stand: () => stand });
        await new Promise((resolve) => (release = resolve));
        release = null;
        busy = true;
        pointers.clear();
        dev(null);
        sound.shutter();
        flash.classList.remove('go');
        void flash.offsetWidth;
        flash.classList.add('go');
        const checks = n.judge(frame, stand);
        const shot = { note: n.id, frame: { ...frame }, stand, checks, score: scoreOf(checks) };
        await wait(260);
        const light = n.id === 'fighter' && stand === 'back' && shots[0] ? 'שימו לב: זה אותו חלון ואותו מקום שהיו טעות בדיוקן. המטרה השתנתה, אז גם התשובה.' : '';
        const answer = await printCard(root, shot, n, { left: 2 - attempt, light });
        best = shot; // the last one is the one that is handed in
        if (answer === 'keep') break;
      }
      shots.push(best);
    }
    close({ kind: 'stills', shots, score: shots.reduce((a, s) => a + s.score, 0) / shots.length });
  });
}
