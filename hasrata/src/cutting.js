import { screen, el, button, fx, sound, wait, clamp, dev, foot, keys, purposeNote, pencilRing } from './kit.js';
import { drawDrill, drillCanvas } from './drill.js';
import { playClips } from './video.js';

// "שולחן העריכה": nine clips of the same drill, five places, twenty seconds. And then the message that always comes: it has
// to be twelve. What is left plays back.

const SHAKY = 1.5;
export const CLIPS = [
  { id: 'look', name: 'המבט למעלה', size: 'close', t0: 17.9, sec: 4, role: 'look' },
  { id: 'open', name: 'מביאים את התורן', size: 'wide', t0: 1, sec: 4, role: 'open' },
  { id: 'boots', name: 'נעליים', junk: true, t0: 0, sec: 4, role: 'junk' },
  { id: 'knot', name: 'הקשר', size: 'close', t0: 13.4, sec: 4, role: 'detail' },
  { id: 'other', name: 'מרימים, מהצד השני', size: 'medium', side: 'b', t0: 7.4, sec: 4, role: 'work' },
  { id: 'flag', name: 'הדגל נפתח', size: 'wide', t0: 20.9, sec: 4, role: 'end' },
  { id: 'board', name: 'מביאים, ליד הלוח', size: 'wide', map: true, t0: 1.4, sec: 4, role: 'open' },
  { id: 'lift', name: 'מרימים יחד', size: 'medium', t0: 6, sec: 5.5, role: 'work', shaky: true },
  { id: 'face', name: 'פנים יפות', size: 'close', t0: 2, sec: 4, role: 'face' },
];
export const clipOf = (id) => CLIPS.find((c) => c.id === id);
const PLACES = 5;
const FIRST = 20;
const SECOND = 12;

/** One frame of a clip, u seconds after it starts. */
export function clipView(item, u) {
  const c = clipOf(item.id);
  const from = item.trim ? SHAKY : 0;
  const shaky = c.shaky && from + u < SHAKY;
  return { t: c.t0 + from + u, size: c.size, side: c.side ?? 'a', map: c.map, junk: c.junk, shake: shaky ? 1 : 0, clean: true };
}
const seconds = (item) => clipOf(item.id).sec - (item.trim ? SHAKY : 0);
const total = (cut) => cut.reduce((a, i) => a + seconds(i), 0);
const nice = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Looks at the finished film. Resolves to { checks, score }. */
export function judgeCut(cut) {
  const roles = cut.map((i) => clipOf(i.id).role);
  const at = (fn) => Math.max(0, cut.findIndex(fn));
  const checks = [];
  const add = (id, ok, weight, yes, no, strip) => checks.push({ id, ok, weight, text: ok ? yes : no, strip });
  add('begin', ['open', 'work'].includes(roles[0]), 0.16, 'ההתחלה ברורה: רואים מי ומה.', 'הסרט נפתח בלי להסביר איפה אנחנו ומה קורה.', 0);
  add('work', roles.includes('work'), 0.24, 'רואים את העבודה עצמה: מרימים יחד.', 'ההרמה חסרה. בלעדיה התורן פשוט מופיע.', at((i) => clipOf(i.id).role !== 'work'));
  add('end', roles.at(-1) === 'end', 0.22, 'הסוף הוא סוף: הדגל נפתח.', roles.includes('end') ? 'הדגל נפתח לפני הסוף, ואז הסרט ממשיך בלי סיבה.' : 'אין סוף. לא רואים שהתורן עומד.', cut.length - 1);
  const times = cut.filter((i) => !clipOf(i.id).junk).map((i) => clipOf(i.id).t0);
  if (roles.filter((r) => ['open', 'work', 'end'].includes(r)).length > 1) add('order', times.every((v, k) => !k || v > times[k - 1]), 0.1, 'הסדר הגיוני, מההתחלה לסוף.', 'הזמן קופץ אחורה, וזה מבלבל.', Math.max(1, times.findIndex((v, k) => k && v < times[k - 1])));
  const shaky = cut.find((i) => clipOf(i.id).shaky && !i.trim);
  if (shaky) add('shaky', false, 0.08, '', 'ההתחלה הרועדת נשארה בפנים.', cut.indexOf(shaky));
  const boots = cut.find((i) => clipOf(i.id).junk);
  if (boots) add('boots', false, 0.14, '', 'יש בסרט ארבע שניות של נעליים.', cut.indexOf(boots));
  const crossed = cut.find((i) => clipOf(i.id).side === 'b');
  if (crossed) add('line', false, 0.1, '', 'בקטע אחד הם התחלפו בצדדים, כי המצלמה עברה את הקו (Vimeo, 22.09.2025).', cut.indexOf(crossed));
  const map = cut.find((i) => clipOf(i.id).map);
  if (map) add('map', false, 0.2, '', 'רואים את המפה שעל הלוח. חומר כזה לא יוצא: כל תמונה מבצעית נבדקת (חדשות, 12.12.2025).', cut.indexOf(map));
  if (!shaky && !boots && !crossed && !map) add('clean', true, 0.28, 'נקי: בלי רעידות, בלי מפה ובלי קפיצה בין הצדדים.', '', cut.length - 1);
  const face = cut.find((i) => clipOf(i.id).role === 'face');
  if (face) add('face', false, 0.08, '', 'הפנים יפות, אבל לא קשורות לסיפור. זה "כי זה יפה".', cut.indexOf(face));
  const got = checks.reduce((a, c) => a + (c.ok ? c.weight : 0), 0);
  const lost = checks.reduce((a, c) => a + (!c.ok && ['map', 'boots', 'shaky', 'face'].includes(c.id) ? c.weight * 0.5 : 0), 0);
  return { checks, score: clamp(got - lost) };
}

/** Resolves to { kind, cut: [{ id, trim }], dropped, checks, score }. */
export function cuttingTask(game) {
  return screen(game, 'hs-cut-screen', async (root, close, { onClose }) => {
    let open = true;
    onClose(() => (open = false));
    const cut = [];
    let selected = -1;
    let limit = FIRST;
    let first = null;
    let playing = 0;

    const page = el('div', 'hs-cut');
    const head = el('div', 'hs-cut-head');
    const monitor = el('div', 'hs-live');
    const canvas = drillCanvas(960);
    const caption = el('span', 'hs-caption', '');
    monitor.append(canvas, caption);
    const pool = el('div', 'hs-pool');
    const desk = el('div', 'hs-cut-desk');
    const meter = el('div', 'hs-cut-meter');
    const meterText = el('b', '', '');
    const meterBar = el('span', 'hs-meter-bar');
    const meterFill = el('i', '');
    const meterLimit = el('u', '');
    meterBar.append(meterFill, meterLimit);
    meter.append(meterText, meterBar);
    const track = el('ol', 'hs-track');
    const tools = el('div', 'hs-tools');
    const say = el('p', 'hs-cut-say', 'לחצו על קטע כדי לצפות בו ולהוסיף אותו. חמישה מקומות, 20 שניות.');
    const actions = el('div', 'hs-actions');
    const play = button('לנגן הכול', 'hs-btn ghost light');
    const send = button('להגיש את הגרסה', 'hs-btn');
    actions.append(send, play);
    const deskRow = el('div', 'hs-cut-row');
    deskRow.append(tools, actions);
    desk.append(meter, track, deskRow);
    head.append(purposeNote('סרטון לטקס: איך שניים מקימים תורן, מההתחלה עד הסוף.'), say);
    page.append(head, monitor, pool, desk, foot('הקטעים, הזמנים והניקוד של המשחק. מקלדת: 1–9 מוסיף קטע, חצים מזיזים אותו, T חותך התחלה, Backspace מוריד.'));
    root.append(page);
    drawDrill(canvas, clipView({ id: 'open' }, 2));

    /** Plays something on the monitor; a new play stops the old one. */
    async function show(items) {
      const id = ++playing;
      const cells = [...track.children];
      await playClips(canvas, items.map((i) => ({ view: (u) => clipView(i, u), seconds: seconds(i), label: clipOf(i.id).name })), {
        caption, speed: items.length > 1 ? 1.35 : 1.5, alive: () => open && playing === id,
        onClip: (k) => items.length > 1 && cells.forEach((c, n) => c.classList.toggle('now', n === k)),
      });
      if (playing === id) for (const c of track.children) c.classList.remove('now');
    }

    CLIPS.forEach((c, k) => {
      const b = button('', 'hs-clip');
      b.dataset.id = c.id;
      const thumb = drillCanvas(260);
      drawDrill(thumb, clipView({ id: c.id }, c.shaky ? 3 : 2.4));
      b.append(thumb, el('i', 'hs-key', String(k + 1)), el('span', '', c.name), el('small', '', `${nice(c.sec)} שנ׳`));
      b.addEventListener('click', () => {
        fx.click();
        const at = cut.findIndex((i) => i.id === c.id);
        if (at >= 0) selected = at;
        else if (first) say.textContent = 'בגרסה הקצרה רק מורידים. הקטע הזה כבר בחוץ.';
        else if (cut.length >= PLACES) say.textContent = 'חמשת המקומות תפוסים. אפשר להוריד קטע ולשים אחר.';
        else {
          cut.push({ id: c.id, trim: false });
          selected = cut.length - 1;
          say.textContent = c.shaky ? 'שימו לב: ההתחלה של הקטע הזה רועדת. אפשר לחתוך אותה.' : '';
        }
        draw();
        show([cut.find((i) => i.id === c.id) ?? { id: c.id }]);
      });
      pool.append(b);
    });

    const move = (from, to) => {
      if (from < 0 || to < 0 || to >= cut.length || from === to) return;
      const [item] = cut.splice(from, 1);
      cut.splice(to, 0, item);
      selected = to;
      sound.paper();
      draw();
    };
    const drop = () => {
      if (selected < 0) return;
      cut.splice(selected, 1);
      selected = Math.min(selected, cut.length - 1);
      sound.paper();
      draw();
    };
    const trim = () => {
      const item = cut[selected];
      if (!item || !clipOf(item.id).shaky) return;
      item.trim = !item.trim;
      fx.tick();
      say.textContent = item.trim ? 'ההתחלה הרועדת ירדה.' : 'ההתחלה הרועדת חזרה.';
      draw();
      show([item]);
    };

    function draw() {
      track.innerHTML = '';
      for (let k = 0; k < (first ? Math.max(cut.length, 1) : PLACES); k++) {
        const item = cut[k];
        const li = el('li', item ? `full${k === selected ? ' on' : ''}` : '');
        if (item) {
          const c = clipOf(item.id);
          li.style.flexGrow = seconds(item);
          const b = button('', 'hs-track-clip');
          const thumb = drillCanvas(200);
          drawDrill(thumb, clipView({ id: c.id }, c.shaky ? 3 : 2.4));
          b.append(thumb, el('i', '', String(k + 1)), el('span', '', c.name), el('small', '', `${nice(seconds(item))} שנ׳`));
          if (c.shaky && !item.trim) b.append(el('em', '', 'רועד'));
          b.setAttribute('aria-label', `מקום ${k + 1}: ${c.name}`);
          // Drag a clip and let go over another place: it moves there.
          let from = null;
          let over = -1;
          let moved = false;
          const mark = (at) => {
            over = at;
            [...track.children].forEach((n, x) => n.classList.toggle('target', x === at));
          };
          b.addEventListener('pointerdown', (e) => {
            if (e.button) return;
            from = e.clientX;
            moved = false;
            b.setPointerCapture(e.pointerId);
          });
          b.addEventListener('pointermove', (e) => {
            if (from == null || (!moved && Math.abs(e.clientX - from) < 14)) return;
            moved = true;
            const at = [...track.children].findIndex((n) => {
              const r = n.getBoundingClientRect();
              return e.clientX > r.left && e.clientX < r.right;
            });
            mark(at !== k && at < cut.length ? at : -1);
          });
          b.addEventListener('pointerup', () => {
            const to = over;
            from = null;
            mark(-1);
            if (to >= 0) move(k, to);
          });
          b.addEventListener('pointercancel', () => {
            from = null;
            mark(-1);
          });
          b.addEventListener('click', () => {
            if (moved) return;
            fx.click();
            selected = k;
            draw();
            show([item]);
          });
          li.append(b);
        } else li.append(el('span', 'hs-track-empty', String(k + 1)));
        track.append(li);
      }
      const sum = total(cut);
      meterText.textContent = `${nice(sum)} מתוך ${limit} שניות`;
      meterFill.style.width = `${Math.min(100, (sum / 24) * 100)}%`;
      meterFill.classList.toggle('over', sum > limit + 0.05);
      meterLimit.style.insetInlineStart = `${(limit / 24) * 100}%`;
      for (const b of pool.children) {
        const at = cut.findIndex((i) => i.id === b.dataset.id);
        b.classList.toggle('used', at >= 0);
        b.classList.toggle('out', Boolean(first) && at < 0);
      }
      tools.innerHTML = '';
      const item = cut[selected];
      if (item) {
        const add = (id, label, fn, disabled = false) => {
          const b = button(label, 'hs-btn small ghost light');
          b.dataset.tool = id;
          b.disabled = disabled;
          b.addEventListener('click', fn);
          tools.append(b);
        };
        tools.append(el('span', '', clipOf(item.id).name));
        add('back', '◂ להקדים', () => move(selected, selected - 1), selected === 0);
        add('ahead', 'לאחר ▸', () => move(selected, selected + 1), selected === cut.length - 1);
        if (clipOf(item.id).shaky) add('trim', item.trim ? 'להחזיר את ההתחלה' : 'לחתוך את ההתחלה הרועדת', trim);
        add('drop', 'להוריד', drop);
      }
      play.disabled = !cut.length;
      send.disabled = first ? !cut.length || sum > SECOND + 0.05 : cut.length < PLACES || sum > FIRST + 0.05;
      if (!first && cut.length === PLACES && sum > FIRST + 0.05) say.textContent = 'קצת ארוך מדי. יש קטע עם התחלה רועדת שאפשר לחתוך, או להחליף קטע.';
    }

    play.addEventListener('click', () => (fx.click(), show([...cut])));
    keys(onClose, (e) => {
      if (!page.isConnected || document.querySelector('.hs-urgent')) return;
      if (/^[1-9]$/.test(e.key) && !e.repeat) pool.children[Number(e.key) - 1].click();
      else if (e.key === 'ArrowLeft') (e.preventDefault(), move(selected, selected - 1));
      else if (e.key === 'ArrowRight') (e.preventDefault(), move(selected, selected + 1));
      else if (e.key === 'Backspace' || e.key === 'Delete') (e.preventDefault(), drop());
      else if (e.code === 'KeyT') trim();
      else if (e.code === 'Space') (e.preventDefault(), play.click());
    });
    draw();
    dev('cut');

    await new Promise((r) => send.addEventListener('click', r, { once: true }));
    fx.click();
    first = cut.map((i) => ({ ...i }));
    playing++;

    // ---------- The message that always comes ----------
    limit = SECOND;
    fx.notify();
    const urgent = el('div', 'hs-urgent');
    const bubble = el('div', 'hs-urgent-card');
    bubble.append(el('small', '', 'הודעה מהמפיקה · של המשחק'), el('b', '', 'צריך 12 שניות, לא 20.'), el('p', '', 'הטקס מתחיל עוד רבע שעה. מה יורד?'));
    const ok = button('מורידים', 'hs-btn');
    bubble.append(ok);
    urgent.append(bubble);
    root.append(urgent);
    ok.focus();
    await new Promise((r) => ok.addEventListener('click', r, { once: true }));
    fx.click();
    urgent.remove();
    say.textContent = 'בוחרים קטע ומורידים, עד 12 שניות. מה הסיפור לא יכול בלעדיו?';
    send.textContent = 'להגיש את הגרסה הקצרה';
    selected = 0;
    draw();
    await new Promise((r) => send.addEventListener('click', r, { once: true }));
    fx.click();
    dev(null);
    playing++;
    page.remove();

    // ---------- The film ----------
    const result = judgeCut(cut);
    const dropped = first.filter((i) => !cut.some((c) => c.id === i.id)).map((i) => i.id);
    const end = el('div', 'hs-screening');
    const theatre = el('div', 'hs-live');
    const big = drillCanvas(960);
    const title = el('span', 'hs-caption', '');
    theatre.append(big, title);
    const strip = cutStrip(cut);
    const card = el('div', 'hs-paper hs-screening-card');
    card.append(el('p', 'hs-eyebrow', 'הקרנה'), el('h2', 'hs-title', `הסרט שלך, ${nice(total(cut))} שניות`));
    end.append(theatre, strip, card);
    root.append(end);
    const film = () => playClips(big, cut.map((i) => ({ view: (u) => clipView(i, u), seconds: seconds(i), label: '' })), { speed: 1.25, alive: () => open, onClip: (k) => [...strip.children].forEach((c, n) => c.classList.toggle('on', n === k)) });
    await film();
    [...strip.children].forEach((c) => c.classList.remove('on'));
    const list = el('ul', 'hs-checks');
    card.append(list);
    for (const c of result.checks) {
      const li = el('li', c.ok ? 'yes' : 'no');
      li.append(el('i', '', c.ok ? '✓' : '✕'), el('span', '', c.text));
      list.append(li);
      if (!c.ok && strip.children[c.strip]) strip.children[c.strip].append(pencilRing({ x: 50, y: 44, w: 94, h: 90 }));
      await wait(280);
    }
    const kind = result.score >= 0.8 ? 'good' : result.score >= 0.5 ? 'mid' : 'bad';
    card.append(el('p', `hs-verdict ${kind}`, { good: 'גם ב־12 שניות יש התחלה, עבודה וסוף.', mid: 'אפשר להבין, אבל משהו חשוב ירד או נשאר סתם.', bad: 'מי שיראה את זה בטקס לא יבין מה קרה.' }[kind]));
    (kind === 'good' ? fx.done : kind === 'mid' ? fx.ok : fx.bad)();
    const row = el('div', 'hs-actions');
    const cont = button('לשלוח לוועדה', 'hs-btn');
    const again = button('להקרין שוב', 'hs-btn ghost');
    row.append(cont, again);
    card.append(row);
    let busy = false;
    again.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      await film();
      busy = false;
    });
    cont.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'nearest' });
    await new Promise((r) => cont.addEventListener('click', r, { once: true }));
    fx.click();
    close({ kind: 'edit', cut, dropped, ...result });
  });
}

/** The finished film as a strip of pictures. */
export function cutStrip(cut) {
  const strip = el('div', 'hs-film');
  cut.forEach((item, k) => {
    const cell = el('figure', 'hs-film-cell');
    const canvas = drillCanvas(360);
    drawDrill(canvas, clipView(item, clipOf(item.id).shaky && !item.trim ? 0.7 : 2.4));
    cell.append(canvas, el('figcaption', '', `${k + 1} · ${clipOf(item.id).name}`));
    strip.append(cell);
  });
  return strip;
}
