import { screen, el, button, introCard, stageCard, go, expose, wait, speed, shuffle, arrowKeys, fx, T } from './kit.js';
import { tone, noise } from '../../pilot-path/shared/fx.js';

// The personal technical test: a table with loose parts. Three seconds to look, build one small assembly on the clock, take it
// apart, and put every part back where it lay. The tools and the order (build, dismantle, return) are from the one account of
// March 2025; the assembly itself, the names of its parts and the times are the game's.

const BUILD_SECONDS = 50;
const LOOK_SECONDS = 3;
const CELLS = 12; // 4×3 on a wide screen, 3×4 on a phone

const DEFS = `<defs>
  <linearGradient id="nb-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f3"/><stop offset=".5" stop-color="#b3bac0"/><stop offset="1" stop-color="#7d858c"/></linearGradient>
  <linearGradient id="nb-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f93b8"/><stop offset="1" stop-color="#2f5f82"/></linearGradient>
  <linearGradient id="nb-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d183"/><stop offset="1" stop-color="#b2812b"/></linearGradient>
</defs>`;

const thread = (x0, x1, y, h) => {
  let d = '';
  for (let x = x0; x < x1; x += 4) d += `M${x} ${y - h}l3 ${h * 2}`;
  return `<path d="${d}" stroke="#5e666d" stroke-width="1.1" fill="none"/>`;
};
const boltArt = (len) => `<rect x="${50 - len / 2 + 9}" y="29" width="${len - 9}" height="12" rx="2" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="1.4"/>${thread(50 - len / 2 + 22, 50 + len / 2 - 2, 35, 6)}
  <path d="M${50 - len / 2 - 5} 22h13a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3h-13l-3-6v-14z" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="1.6"/><path d="M${50 - len / 2 - 7} 31h17M${50 - len / 2 - 7} 40h17" stroke="#7d858c" stroke-width="1.2"/>`;

/** The seven parts: how each one looks on the table (viewBox 0 0 100 70). */
const PARTS = {
  plate: {
    name: 'לוחית בסיס',
    art: '<rect x="12" y="8" width="76" height="54" rx="7" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="2"/><path d="M12 22L26 8M88 48L74 62" stroke="#7d858c" stroke-width="1.6"/><circle cx="34" cy="21" r="5.5" fill="#3a2a1a"/><circle cx="34" cy="49" r="5.5" fill="#3a2a1a"/><rect x="66" y="23" width="8" height="24" rx="4" fill="#3a2a1a"/>',
  },
  bracket: {
    name: 'תושבת',
    art: '<path d="M14 18a5 5 0 0 1 5-5h62a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H66v12a5 5 0 0 1-5 5H39a5 5 0 0 1-5-5V41H19a5 5 0 0 1-5-5z" fill="url(#nb-blue)" stroke="#1d3f58" stroke-width="2"/><circle cx="28" cy="27" r="5" fill="#3a2a1a"/><circle cx="72" cy="27" r="5" fill="#3a2a1a"/><circle cx="50" cy="48" r="4.4" fill="#3a2a1a"/>',
  },
  long: { name: 'בורג ארוך', art: boltArt(74) },
  short: { name: 'בורג קצר', art: boltArt(38) },
  wing: {
    name: 'בורג כנף',
    art: '<rect x="45" y="34" width="10" height="27" rx="2" fill="url(#nb-brass)" stroke="#7a5516" stroke-width="1.4"/><path d="M45 40l10 3M45 46l10 3M45 52l10 3" stroke="#7a5516" stroke-width="1.2"/><path d="M50 34C40 34 24 26 27 14c2-8 17-4 23 9 6-13 21-17 23-9 3 12-13 20-23 20z" fill="url(#nb-brass)" stroke="#7a5516" stroke-width="1.8"/>',
  },
  cable: {
    name: 'כבל',
    art: '<path d="M17 48C10 20 42 8 52 24s-18 30-22 18 24-28 40-16 6 24 12 26" fill="none" stroke="#17181a" stroke-width="7" stroke-linecap="round"/><path d="M17 48C10 20 42 8 52 24s-18 30-22 18 24-28 40-16 6 24 12 26" fill="none" stroke="#565b61" stroke-width="1.6" stroke-linecap="round"/><circle cx="17" cy="53" r="6" fill="none" stroke="#d2553f" stroke-width="4"/><circle cx="83" cy="55" r="6" fill="none" stroke="#d2553f" stroke-width="4"/>',
  },
  wrench: {
    name: 'מפתח שוודי',
    art: '<g transform="rotate(-16 50 35)"><rect x="34" y="29" width="60" height="12" rx="6" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="1.8"/><circle cx="87" cy="35" r="2.6" fill="#3a2a1a"/><path d="M36 22c-8-7-22-6-28 3l12 3v8l-11 5c7 8 21 8 28 0l5-3V26z" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="1.8"/><rect x="23" y="37" width="12" height="5" rx="2" fill="#6b737a"/></g>',
  },
};
const IDS = Object.keys(PARTS);

const partSvg = (id) => `<svg viewBox="0 0 100 70" aria-hidden="true">${PARTS[id].art}</svg>`;

/** Marks on the table itself. They stay when the parts are taken, and they are what a careful eye holds on to. */
const MARKS = [
  '<circle cx="50" cy="35" r="24" fill="none" stroke="#5b3516" stroke-opacity=".55" stroke-width="4"/><circle cx="51" cy="36" r="20" fill="none" stroke="#5b3516" stroke-opacity=".22" stroke-width="2"/>',
  '<rect x="8" y="24" width="64" height="17" fill="#d9d2b0" fill-opacity=".75" transform="rotate(-9 40 32)"/>',
  '<path d="M12 56L88 16M22 58L70 33" stroke="#e8c795" stroke-opacity=".75" stroke-width="2.4" fill="none"/>',
  '<circle cx="26" cy="20" r="4.5" fill="#2a180a"/><circle cx="74" cy="20" r="4.5" fill="#2a180a"/>',
  '<path d="M20 52c10-16 24 10 34-4s16 6 26-8" stroke="#27455f" stroke-opacity=".75" stroke-width="3" fill="none"/>',
];

// The mat with the picture of the finished assembly. viewBox 0 0 320 200.
const HOLES = { A: [104, 68], B: [216, 68], W: [160, 150] };
const PRINT = `<g fill="none" stroke="#e8f0dc" stroke-opacity=".62" stroke-width="2" stroke-dasharray="6 5">
  <rect x="50" y="26" width="220" height="152" rx="12"/>
  <path d="M74 52a10 10 0 0 1 10-10h152a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10h-40v66a10 10 0 0 1-10 10h-52a10 10 0 0 1-10-10V96H84a10 10 0 0 1-10-10z"/>
  <path d="M26 150C60 118 104 150 160 150s96 34 134-4"/>
  <circle cx="104" cy="68" r="15"/><circle cx="216" cy="68" r="15"/><circle cx="160" cy="150" r="15"/></g>
  <g fill="#f4f8ea" font-family="Heebo, sans-serif" font-size="12.5" font-weight="800" text-anchor="middle"><text x="104" y="20">בורג ארוך</text><text x="216" y="20">בורג קצר</text><text x="160" y="194">בורג כנף על הכבל</text></g>`;
const LAYER = {
  plate: '<rect x="50" y="26" width="220" height="152" rx="12" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="2.5"/><circle cx="104" cy="68" r="11" fill="#241a10"/><circle cx="216" cy="68" r="11" fill="#241a10"/><rect x="130" y="142" width="60" height="16" rx="8" fill="#241a10"/>',
  bracket:
    '<path d="M74 52a10 10 0 0 1 10-10h152a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10h-40v66a10 10 0 0 1-10 10h-52a10 10 0 0 1-10-10V96H84a10 10 0 0 1-10-10z" fill="url(#nb-blue)" stroke="#1d3f58" stroke-width="2.5"/><circle cx="104" cy="68" r="11" fill="#241a10"/><circle cx="216" cy="68" r="11" fill="#241a10"/><circle cx="160" cy="150" r="9" fill="#241a10"/>',
  cable:
    '<path d="M26 150C60 118 104 150 160 150s96 34 134-4" fill="none" stroke="#17181a" stroke-width="10" stroke-linecap="round"/><path d="M26 150C60 118 104 150 160 150s96 34 134-4" fill="none" stroke="#565b61" stroke-width="2"/><circle cx="24" cy="153" r="8" fill="none" stroke="#d2553f" stroke-width="5"/><circle cx="296" cy="143" r="8" fill="none" stroke="#d2553f" stroke-width="5"/>',
};
const hex = (x, y, r, turn = 0) => {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + turn;
    return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  return `<circle cx="${x}" cy="${y}" r="${r + 5}" fill="url(#nb-steel)" stroke="#4c5359" stroke-width="1.6"/><polygon points="${pts}" fill="#d5dade" stroke="#4c5359" stroke-width="2"/>`;
};
const boltOn = (id, tight) => {
  const [x, y] = id === 'long' ? HOLES.A : HOLES.B;
  const mark = tight ? `<path d="M${x - 5} ${y}l4 4 7-8" fill="none" stroke="#167043" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  return hex(x, y, 12, tight ? 0 : 0.35) + mark;
};
const wingOn = `<g transform="translate(110 112)"><path d="M50 38C40 38 22 32 25 22c3-8 19-3 25 9 6-12 22-17 25-9 3 10-15 16-25 16z" fill="url(#nb-brass)" stroke="#7a5516" stroke-width="2"/><circle cx="50" cy="38" r="8" fill="url(#nb-brass)" stroke="#7a5516" stroke-width="2"/></g>`;

/** Resolves to { built: 0..8, slips, left: seconds left, back: 0..7, moved: names of the parts that came back wrong }. */
export function benchTest(game) {
  return screen(game, 'ny-full ny-bench-screen', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום ב׳ · תחנה אישית', title: 'מבחן טכני' });
    await introCard(ui.card, {
      eyebrow: 'שולחן אחד, מגבש אחד, {ואתה|ואת}',
      title: 'לבנות. לפרק. להחזיר למקום.',
      lines: [
        'עדות, מרץ 2025: על השולחן ברגים, כבל, מפתח שוודי ומכלול מתכת. בונים בזמן קצוב, ואז מפרקים ומחזירים כל דבר למקומו.',
        `יש ${LOOK_SECONDS} שניות רק להסתכל. {תזכור|תזכרי} איפה מונח כל חלק: בסוף הוא חוזר בדיוק לשם.`,
        'ההחזרה שווה כמו הבנייה.',
      ],
      keys: [
        { keys: ['←', '↑', '↓', '→'], text: 'לזוז על השולחן' },
        { keys: ['Enter'], text: 'להרים ולהניח (או לחיצה, או גרירה)' },
      ],
      startLabel: 'לשולחן',
      note: 'צורת המכלול, שמות החלקים והזמנים הם <b>של המשחק</b>.',
    });
    ui.show();
    ui.view.classList.add('ny-bench');
    ui.view.innerHTML = `<svg width="0" height="0" class="ny-defs" aria-hidden="true">${DEFS}</svg>`;

    // ---------- The table ----------
    const table = el('div', 'ny-table');
    table.setAttribute('role', 'group');
    table.setAttribute('aria-label', 'השולחן');
    const places = shuffle([...Array(CELLS).keys()]);
    const home = Object.fromEntries(IDS.map((id, i) => [id, places[i]]));
    // Three marks under parts, two on empty spots: a mark alone doesn't say that something was there.
    const marks = {};
    shuffle(MARKS).forEach((art, i) => (marks[i < 3 ? places[i] : places[IDS.length + i - 3]] = art));
    const cells = Array.from({ length: CELLS }, (_, i) => {
      const b = button('', 'ny-cell');
      b.dataset.cell = i;
      if (marks[i]) b.insertAdjacentHTML('beforeend', `<svg class="ny-mark" viewBox="0 0 100 70" aria-hidden="true">${marks[i]}</svg>`);
      const slot = el('span', 'ny-part');
      b.append(slot);
      table.append(b);
      return { node: b, slot, part: null };
    });
    const setCell = (i, id) => {
      const c = cells[i];
      c.part = id;
      c.slot.innerHTML = id ? `${partSvg(id)}<small>${T(PARTS[id].name)}</small>` : '';
      c.node.dataset.part = id ?? '';
      c.node.setAttribute('aria-label', `${id ? PARTS[id].name : 'מקום ריק'}, ${i + 1}`);
    };
    IDS.forEach((id) => setCell(home[id], id));
    cells.forEach((c, i) => c.part || setCell(i, null));

    // ---------- The mat ----------
    const mat = el('div', 'ny-mat');
    const drawing = el('div', 'ny-mat-art');
    const whole = button('', 'ny-mat-all');
    whole.setAttribute('aria-label', 'המשטח');
    whole.dataset.slot = 'mat';
    mat.append(whole, drawing);
    const holeButtons = Object.entries(HOLES).map(([id, [x, y]]) => {
      const b = button('', 'ny-hole');
      b.style.left = `${(x / 320) * 100}%`;
      b.style.top = `${(y / 200) * 100}%`;
      b.dataset.slot = id;
      b.setAttribute('aria-label', { A: 'חור לבורג ארוך', B: 'חור לבורג קצר', W: 'חור לבורג כנף' }[id]);
      mat.append(b);
      return b;
    });
    const on = new Set();
    const tight = new Set();
    const drawMat = () => {
      drawing.innerHTML = `<svg viewBox="0 0 320 200" aria-hidden="true">${PRINT}${on.has('plate') ? LAYER.plate : ''}${on.has('bracket') ? LAYER.bracket : ''}${on.has('cable') ? LAYER.cable : ''}${on.has('long') ? boltOn('long', tight.has('long')) : ''}${on.has('short') ? boltOn('short', tight.has('short')) : ''}${on.has('wing') ? wingOn : ''}</svg>`;
    };
    drawMat();
    const board = el('div', 'ny-board');
    board.append(table, mat);
    ui.view.append(board);
    onClose(arrowKeys(ui.card, '.ny-board button, .ny-tray button, .ny-panel button'));
    onClose(() => expose('__ny', null));

    // ---------- Hand: tap, drag, keyboard ----------
    let hand = null; // { id, from: 'cell'|'tray', node }
    let onDrop = () => {};
    let canTake = () => false;
    const ghost = el('div', 'ny-ghost');
    root.append(ghost);
    const setHand = (next) => {
      hand?.node.classList.remove('is-held');
      hand = next;
      hand?.node.classList.add('is-held');
      board.classList.toggle('has-hand', Boolean(hand));
    };
    const target = (node) => node?.closest?.('[data-slot], .ny-cell, .ny-tray-spot') ?? null;
    let drag = null;
    const press = (e) => {
      if (e.button) return;
      const node = target(e.target);
      const id = node?.dataset.part;
      if (!node || !id || !canTake(node)) return;
      drag = { id, node, x: e.clientX, y: e.clientY, moved: false };
    };
    const move = (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
        drag.moved = true;
        setHand({ id: drag.id, node: drag.node });
        ghost.innerHTML = partSvg(drag.id);
        ghost.classList.add('is-on');
      }
      if (drag.moved) ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -62%)`;
    };
    let swallow = false;
    const release = (e) => {
      const d = drag;
      drag = null;
      ghost.classList.remove('is-on');
      if (!d?.moved) return;
      swallow = true; // the click that follows a drag isn't a tap
      setTimeout(() => (swallow = false), 0);
      const node = target(document.elementFromPoint(e.clientX, e.clientY));
      if (e.type === 'pointerup' && node && node !== d.node) onDrop(node);
      else setHand(null);
    };
    ui.view.addEventListener('pointerdown', press);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    onClose(() => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    });
    ui.view.addEventListener('click', (e) => {
      if (swallow) return;
      const node = target(e.target);
      if (!node) return;
      const id = node.dataset.part;
      if (hand && node === hand.node) return setHand(null);
      if (id && canTake(node)) {
        fx.click();
        setHand({ id, node });
        ui.say(T(`ביד: ${PARTS[id].name}. עכשיו {תבחר|תבחרי} לאן.`));
        return;
      }
      if (hand) onDrop(node);
    });

    // ---------- 1. Look ----------
    board.classList.add('is-looking');
    mat.inert = true;
    ui.rule(`רק להסתכל · ${LOOK_SECONDS}`, 'one');
    ui.say('ידיים מאחורי הגב. איפה מונח כל חלק?');
    expose('__ny', { kind: 'bench', phase: 'look' });
    for (let s = LOOK_SECONDS; s > 0; s--) {
      ui.rule(`רק להסתכל · ${s}`, 'one');
      tone(520, 0.07, { volume: 0.1 });
      await wait(1000);
    }
    board.classList.remove('is-looking');
    mat.inert = false;

    // ---------- 2. Build ----------
    const bar = el('div', 'kh-timebar ny-timebar');
    const fill = el('span');
    bar.append(fill);
    ui.panel.append(bar);
    ui.rule('לבנות לפי התמונה', 'you');
    ui.say('{תרים|תרימי} חלק מהשולחן, ו{תניח|תניחי} על התמונה. בסוף מהדקים את שני הברגים במפתח.');
    tone(880, 0.2, { volume: 0.16 });
    let slips = 0;
    const count = () => on.size + tight.size;
    const NEXT = () =>
      !on.has('plate') ? ['plate', 'mat'] : !on.has('bracket') ? ['bracket', 'mat'] : !on.has('long') ? ['long', 'A'] : !on.has('short') ? ['short', 'B'] : !on.has('cable') ? ['cable', 'mat'] : !on.has('wing') ? ['wing', 'W'] : !tight.has('long') ? ['wrench', 'A'] : ['wrench', 'B'];
    const show = () => expose('__ny', { kind: 'bench', phase: 'build', next: NEXT(), done: count() });
    show();
    const slip = (text) => {
      slips++;
      fx.bad();
      ui.say(text);
      mat.classList.remove('shake');
      void mat.offsetWidth;
      mat.classList.add('shake');
    };
    canTake = (node) => node.classList.contains('ny-cell');
    let finish = () => {};
    const built = new Promise((resolve) => (finish = resolve));
    const put = (id) => {
      on.add(id);
      setCell(Number(hand.node.dataset.cell), null);
      setHand(null);
      drawMat();
      noise(0.05, { freq: 1500, q: 1.2, volume: 0.2 });
      ui.say(
        {
          plate: 'הלוחית במקום.',
          bracket: 'התושבת יושבת על הלוחית, חור מול חור.',
          long: 'הבורג הארוך נכנס.',
          short: 'הבורג הקצר נכנס.',
          cable: 'הכבל בתעלה. מה מחזיק אותו?',
          wing: 'בורג הכנף מחזיק את הכבל. אותו מסובבים ביד.',
        }[id],
      );
      show();
    };
    onDrop = (node) => {
      const id = hand.id;
      const slot = node.dataset.slot;
      if (!slot) return setHand(null); // back to the table: nothing happened
      if (id === 'plate') return put('plate');
      if (!on.has('plate')) return slip('קודם הלוחית. כל השאר יושב עליה.');
      if (id === 'bracket') return put('bracket');
      if (id === 'cable') {
        if (!on.has('bracket')) return slip('הכבל עובר על התושבת. קודם התושבת.');
        if (on.has('wing')) return slip('בורג הכנף כבר סגור. הכבל לא נכנס תחתיו.');
        return put('cable');
      }
      if (slot === 'mat') return ui.say('לאיזה חור?');
      if (id === 'wrench') {
        const bolt = slot === 'A' ? 'long' : slot === 'B' ? 'short' : null;
        if (!bolt) return slip('בורג כנף מסובבים ביד, בלי מפתח.');
        if (!on.has(bolt)) return slip('אין פה עדיין בורג.');
        if (tight.has(bolt)) return ui.say('הבורג הזה כבר הדוק.');
        tight.add(bolt);
        noise(0.07, { freq: 1900, q: 5, volume: 0.24 });
        drawMat();
        ui.say(tight.size === 2 ? 'שני הברגים הדוקים.' : 'הדוק. נשאר עוד בורג.');
        show();
        if (count() === 8) finish();
        return;
      }
      if (!on.has('bracket')) return slip('עוד אין תושבת. הבורג לא מחזיק כלום.');
      const fits = { long: 'A', short: 'B', wing: 'W' }[id];
      if (slot !== fits) {
        return slip({ long: 'הארוך בולט החוצה. זה לא החור שלו.', short: 'הקצר לא מגיע לתבריג. זה לא החור שלו.', wing: 'בורג הכנף לא יושב פה.' }[id]);
      }
      if (id === 'wing' && !on.has('cable')) return slip('הכבל עוד בחוץ. קודם הכבל, ואז בורג הכנף.');
      put(id);
      if (count() === 8) finish();
    };
    let left = BUILD_SECONDS;
    let clock = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      if (!game.renderPaused || document.visibilityState !== 'hidden') left -= ((now - clock) / 1000) * speed();
      clock = now;
      fill.style.width = `${Math.max(0, left / BUILD_SECONDS) * 100}%`;
      bar.classList.toggle('is-late', left < 12);
      if (left <= 0) finish();
    }, 100);
    onClose(() => clearInterval(timer));
    cells[home.plate].node.focus({ preventScroll: true });
    await built;
    clearInterval(timer);
    canTake = () => false;
    setHand(null);
    const done = count();
    left = Math.max(0, Math.round(left));
    bar.remove();
    if (done === 8) {
      fx.done();
      ui.rule('המכלול בנוי', 'done');
      ui.say(`הכול מחובר והדוק, ${left ? `עם ${left} שניות על השעון` : 'ברגע האחרון'}. המגבש מרים, מנער ורושם.`);
    } else {
      fx.warning();
      ui.rule('נגמר הזמן', 'silent');
      ui.say(`"עצור{|י}. ידיים מהשולחן." ${done} מתוך 8 פעולות. ממשיכים מכאן.`);
    }
    await go(ui.panel, 'לפרק ◂');

    // ---------- 3. Take apart, and everything back ----------
    for (const id of ['wing', 'cable', 'short', 'long', 'bracket', 'plate']) {
      if (!on.delete(id)) continue;
      tight.delete(id);
      drawMat();
      noise(0.05, { freq: 1100, q: 1.4, volume: 0.16 });
      await wait(170);
    }
    cells.forEach((_, i) => setCell(i, null));
    const tray = el('div', 'ny-tray');
    const spots = shuffle(IDS).map((id) => {
      const b = button('', 'ny-tray-spot');
      b.dataset.home = id;
      tray.append(b);
      return b;
    });
    const setSpot = (b, id) => {
      b.dataset.part = id ?? '';
      b.innerHTML = id ? `${partSvg(id)}<small>${T(PARTS[id].name)}</small>` : '';
      b.setAttribute('aria-label', id ? PARTS[id].name : 'ריק');
      b.disabled = !id && !hand;
    };
    spots.forEach((b) => setSpot(b, b.dataset.home));
    mat.replaceWith(tray);
    ui.rule('להחזיר למקום', 'you');
    ui.say('כל חלק חוזר בדיוק למקום שבו שכב. בלי שעון. סימנים על השולחן יכולים לעזור.');
    const doneButton = button('הכול במקום ◂', 'pp-btn ny-go');
    doneButton.dataset.act = 'done';
    doneButton.disabled = true;
    ui.panel.append(doneButton);
    const show3 = () => {
      const rest = spots.filter((b) => b.dataset.part).map((b) => b.dataset.part);
      doneButton.disabled = rest.length > 0;
      expose('__ny', { kind: 'bench', phase: 'return', rest, home });
    };
    show3();
    canTake = () => true;
    onDrop = (node) => {
      const { id, node: from } = hand;
      const swap = node.dataset.part || null;
      const write = (n, part) => (n.classList.contains('ny-cell') ? setCell(Number(n.dataset.cell), part) : setSpot(n, part));
      if (node.classList.contains('ny-tray-spot') && from.classList.contains('ny-tray-spot')) return setHand(null);
      setHand(null);
      write(node, id);
      write(from, swap);
      noise(0.05, { freq: 420, q: 0.9, volume: 0.24, filter: 'lowpass' });
      ui.say(spots.some((b) => b.dataset.part) ? `${PARTS[id].name} על השולחן. הבא.` : 'הכול על השולחן. אפשר עוד לתקן, ואז לסיים.');
      show3();
    };
    // A part in the hand and a tap on another part: they change places.
    const plainTake = canTake;
    canTake = (node) => plainTake(node) && !(hand && hand.node !== node && node.classList.contains('ny-cell'));
    spots[0].focus({ preventScroll: true });
    await new Promise((resolve) => doneButton.addEventListener('click', resolve, { once: true }));
    doneButton.remove();
    canTake = () => false;
    onDrop = () => {};
    setHand(null);

    // ---------- 4. The check ----------
    const moved = [];
    tray.inert = true;
    board.classList.add('is-check');
    for (const id of IDS) {
      const at = cells.findIndex((c) => c.part === id);
      const ok = at === home[id];
      cells[at].node.classList.add(ok ? 'good' : 'bad');
      if (!ok) {
        moved.push(PARTS[id].name);
        const hint = el('span', 'ny-home', PARTS[id].name);
        cells[home[id]].node.append(hint);
      }
      tone(ok ? 760 : 250, 0.08, { volume: 0.12 });
      await wait(210);
    }
    const back = IDS.length - moved.length;
    (back >= 5 ? fx.done : fx.warning)();
    ui.rule(`${back} מתוך 7 חזרו למקום`, back >= 5 ? 'done' : 'you');
    ui.say(
      back === 7
        ? 'השולחן נראה כאילו לא היית פה. המגבש מסמן שורה אחת וסוגר את הדף.'
        : back >= 5
          ? `כמעט. לא במקום: ${moved.join(', ')}. התווית הצהובה מראה איפה זה היה.`
          : `${moved.length} חלקים לא במקום. התווית הצהובה מראה איפה כל אחד היה.`,
    );
    await go(ui.panel, 'לצאת מהחדר ◂');
    ghost.remove();
    close({ built: done, slips, left, back, moved });
  });
}
