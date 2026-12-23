import { screen, paperScreen, el, button, fx, sound, wait, clamp, dev, foot, source, next, choose, picture, keys, loopWith } from './kit.js';
import { person, selfPreview } from './people.js';
import { workPicture } from './works.js';
import { folderStrip } from './folder.js';
import { TRACKS, PROFILE_NOTES, CRAFTS, FORM, CONTRADICTIONS, FACT_TABLE, craftOf, workOf } from './content.js';

// ---------- Who am I, and which camera ----------

const TRACK_ART = {
  film: `<rect width="320" height="170" fill="#e8e0cf"/><rect y="128" width="320" height="42" fill="#b9ab90"/><path d="M0 0h190c10 50 6 90-10 128H0z" fill="#d1c5ac"/>
    <g stroke="#3a4148" stroke-width="5" stroke-linecap="round"><path d="M262 60l-20 92M262 60l22 92M262 60v92"/></g><path d="M236 22l54-8 6 40-54 8z" fill="#2a2f34"/><path d="M236 22l-12 6 6 32 12 2z" fill="#ffd34d"/><path d="M224 28L96 62l18 60 116-62z" fill="#fff3c0" opacity=".55"/>
    <g stroke="#3a4148" stroke-width="6" stroke-linecap="round"><path d="M92 100l-22 54M92 100l22 54M92 100v54"/></g><rect x="58" y="62" width="68" height="40" rx="6" fill="#1f2327"/><rect x="124" y="70" width="26" height="24" rx="4" fill="#3a4148"/><circle cx="150" cy="82" r="13" fill="#59636e"/><circle cx="150" cy="82" r="7" fill="#9fc4dd"/><rect x="68" y="50" width="30" height="13" rx="6" fill="#3a4148"/><circle cx="70" cy="74" r="4" fill="#d8321f"/>
    <g transform="translate(176 126) rotate(-6)"><rect width="62" height="38" rx="3" fill="#22262a"/><path d="M0-3l62-12v11L0 8z" fill="#f5f2ea"/><path d="M8-4.500l10 9.500M24-7.600l10 9.500M40-10.700l10 9.500" stroke="#22262a" stroke-width="7"/><path d="M8 18h46M8 28h30" stroke="#f5f2ea" stroke-width="3"/></g>`,
  doc: `<rect width="320" height="170" fill="#e6b98a"/><circle cx="244" cy="70" r="26" fill="#fff0c4"/><path d="M0 104c70-34 120-14 180-22s90-16 140 0v88H0z" fill="#b78463"/><path d="M0 132c80-24 150-10 200-6s80-8 120-2v46H0z" fill="#7b523f"/>
    <g stroke-linecap="round" stroke-linejoin="round"><path d="M128 170l4-34h34l8 34" stroke="#4b5330" stroke-width="20" fill="none"/><path d="M118 84c2-18 14-26 30-26s30 10 32 28l4 54h-66z" fill="#68714a"/><path d="M124 78h48v52h-48z" fill="#474d30"/><path d="M130 100h14v18h-14zM152 100h14v18h-14z" fill="#59613c"/><circle cx="150" cy="40" r="18" fill="#c08a62"/><path d="M129 40c-4-36 46-38 44 0-12-10-32-10-44 0z" fill="#4a5132"/><path d="M178 76l26 14 6-28" stroke="#68714a" stroke-width="14" fill="none"/><path d="M122 78l-20 30 24 8" stroke="#5b6340" stroke-width="13" fill="none"/></g>
    <rect x="190" y="34" width="44" height="30" rx="5" fill="#1f2327"/><rect x="198" y="26" width="20" height="9" rx="3" fill="#1f2327"/><circle cx="222" cy="50" r="12" fill="#59636e"/><circle cx="222" cy="50" r="6" fill="#9fc4dd"/><circle cx="198" cy="42" r="3" fill="#d8321f"/><path d="M36 148h40M250 146h36" stroke="#5a3a2c" stroke-width="4" stroke-linecap="round"/>`,
};

/**
 * Two questions on one screen: am I meant for combat, and which camera. A track that is not open gets a stamp, a reason,
 * and the other one is offered. Resolves to { combat, track, rerouted }.
 */
export function routeScreen(game, { profile = null } = {}) {
  return screen(game, 'hs-route-screen', async (root, close) => {
    const page = el('div', 'hs-route');
    page.append(el('h2', 'hs-title light', 'שני מיונים, שתי מצלמות'));
    const who = el('div', 'hs-who');
    who.append(el('b', '', 'מי אני?'));
    let combat = null;
    let rerouted = false;
    const whoButtons = [[false, 'לא מיועד/ת ללחימה'], [true, 'פרופיל קרבי, מיועד/ת ללחימה']].map(([value, text]) => {
      const b = button(text, 'hs-chip big');
      b.dataset.who = value ? 'combat' : 'support';
      b.addEventListener('click', () => {
        fx.click();
        combat = value;
        whoButtons.forEach((x) => x.classList.toggle('on', x === b));
        for (const node of cards.children) {
          node.disabled = false;
          node.classList.remove('stamped', 'glow');
          node.querySelector('.hs-stamp')?.remove();
        }
        say.hidden = true;
        ask.textContent = 'ולאן?';
        dev(combat ? 'doc' : 'film');
      });
      who.append(b);
      return b;
    });
    if (profile) who.append(el('small', '', `הפרופיל שלך מהצו הראשון במשחק: ${profile}`));
    const ask = el('b', 'hs-route-ask', 'קודם בוחרים מי אני. אחר כך לאן.');
    const cards = el('div', 'hs-route-cards');
    const say = el('div', 'hs-paper hs-route-say');
    say.hidden = true;
    const done = (track) => close({ combat, track, rerouted });
    for (const [id, t] of Object.entries(TRACKS)) {
      const b = button('', 'hs-route-card');
      b.dataset.track = id;
      b.disabled = true;
      const way = el('ol', '');
      for (const w of t.way) way.append(el('li', '', w));
      b.append(picture(TRACK_ART[id], { viewBox: '0 0 320 170', className: 'hs-track-art' }), el('strong', '', t.name), el('span', '', t.line), way, source(t.source));
      b.addEventListener('click', () => {
        fx.click();
        if ((id === 'doc') === combat) return void done(id);
        // Not open: the stamp, the reason, and the other card.
        fx.bad();
        rerouted = true;
        const otherId = id === 'doc' ? 'film' : 'doc';
        b.classList.add('stamped');
        b.disabled = true;
        b.append(el('i', 'hs-stamp', 'לא פתוח לך'));
        cards.querySelector(`[data-track="${otherId}"]`).classList.add('glow');
        say.innerHTML = '';
        say.hidden = false;
        say.append(el('p', 'hs-line', t.closed));
        const go = button(t.other, 'hs-btn');
        go.dataset.go = otherId;
        go.addEventListener('click', () => (fx.click(), done(otherId)));
        say.append(go);
        go.focus({ preventScroll: true });
        say.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      cards.append(b);
    }
    page.append(who, ask, cards, say, foot(PROFILE_NOTES.join(' ')));
    root.append(page);
    whoButtons[0].focus({ preventScroll: true });
  });
}

// ---------- Seven professions ----------

const CRAFT_ART = {
  stills: '<rect x="14" y="30" width="72" height="46" rx="8" fill="#23272b"/><rect x="34" y="20" width="26" height="12" rx="4" fill="#23272b"/><circle cx="50" cy="53" r="18" fill="#59636e"/><circle cx="50" cy="53" r="11" fill="#9fc4dd"/><circle cx="46" cy="49" r="3.500" fill="#fff"/><circle cx="76" cy="40" r="3.500" fill="#d8321f"/>',
  video: '<rect x="10" y="34" width="52" height="36" rx="6" fill="#23272b"/><path d="M62 46l26-14v40L62 58z" fill="#59636e"/><circle cx="26" cy="26" r="9" fill="#59636e"/><circle cx="46" cy="26" r="9" fill="#59636e"/><circle cx="20" cy="46" r="4" fill="#d8321f"/><path d="M28 62h26" stroke="#59636e" stroke-width="4"/>',
  edit: '<rect x="8" y="44" width="84" height="20" fill="#23272b"/><path d="M12 48h16v12H12zM32 48h16v12H32zM52 48h16v12H52zM72 48h16v12H72z" fill="#f0c23b"/><path d="M50 20v60" stroke="#d8321f" stroke-width="4"/><path d="M42 14h16l-8 10z" fill="#d8321f"/>',
  produce: '<rect x="20" y="16" width="60" height="70" rx="4" fill="#8a5a34"/><rect x="26" y="26" width="48" height="54" fill="#f6f3ea"/><rect x="38" y="10" width="24" height="12" rx="4" fill="#59636e"/><path d="M32 38l4 4 7-8M32 52l4 4 7-8M32 66l4 4 7-8" stroke="#1d6f5c" stroke-width="3.500" fill="none"/><path d="M48 40h20M48 54h20M48 68h14" stroke="#8d897c" stroke-width="3.500"/>',
  write: '<path d="M24 12h44l12 12v64H24z" fill="#f6f3ea"/><path d="M68 12v12h12" fill="#cfc8b6"/><path d="M34 34h36M34 44h36M34 54h28M34 64h36M34 74h20" stroke="#8d897c" stroke-width="3.500"/><path d="M60 78l22-34 8 5-22 34-9 3z" fill="#f0c23b"/><path d="M60 78l-1 8 9-3z" fill="#23272b"/>',
  graphic: '<rect x="16" y="14" width="48" height="66" fill="#1b3a8f"/><circle cx="48" cy="34" r="12" fill="#ff5a3c"/><path d="M16 80V54l28 26z" fill="#f0c23b"/><path d="M58 88l22-52 10 4-20 50-9 6z" fill="#59636e"/><path d="M58 88l3 8 9-6z" fill="#23272b"/>',
  after: '<g fill="none" stroke="#23272b" stroke-width="4" stroke-linejoin="round"><path d="M50 16l30 16v36L50 86 20 68V32z" fill="#9fc4dd"/><path d="M20 32l30 18 30-18M50 50v36"/></g><circle cx="50" cy="16" r="5" fill="#d8321f"/><circle cx="80" cy="68" r="5" fill="#d8321f"/><circle cx="20" cy="68" r="5" fill="#d8321f"/>',
};

/** The seven official professions. Three are played; the others open a short card. Resolves to the id. */
export function craftsBoard(game) {
  return screen(game, 'hs-crafts-screen', async (root, close, { onClose }) => {
    const page = el('div', 'hs-crafts');
    page.append(el('h2', 'hs-title light', 'שבעה מקצועות. בוחרים אחד'), el('p', 'hs-sub', 'התיק, התרגיל והריאיון תלויים בבחירה הזאת.'));
    const grid = el('div', 'hs-craft-grid');
    const say = el('div', 'hs-paper hs-craft-say');
    say.append(el('p', 'hs-line', 'שלושה מקצועות אפשר לעבור במשחק. האחרים נפתחים ככרטיס: מה שמים בתיק.'));
    CRAFTS.forEach((c, k) => {
      const b = button('', `hs-craft${c.play ? ' play' : ''}`);
      b.dataset.id = c.id;
      b.append(picture(CRAFT_ART[c.id], { viewBox: '0 0 100 100', className: 'hs-craft-art' }), el('strong', '', c.name), el('small', '', c.line), el('i', 'hs-key', String(k + 1)), el('em', '', c.play ? 'משוחק' : 'כרטיס מידע'));
      b.addEventListener('click', () => {
        fx.click();
        for (const n of grid.children) n.classList.toggle('on', n === b);
        say.innerHTML = '';
        say.append(el('b', 'hs-title small', c.name));
        if (c.play) {
          say.append(el('p', 'hs-line', `בתיק: רק עבודות ש${c.verb}. אחר כך יש תרגיל עין, ואז הוועדה.`));
          const go = button('זה המקצוע שלי', 'hs-btn');
          go.dataset.go = c.id;
          go.addEventListener('click', () => (fx.click(), close(c.id)));
          say.append(go);
          go.focus({ preventScroll: true });
        } else {
          for (const line of c.info) say.append(el('p', 'hs-line', line));
          say.append(source(c.source));
        }
        say.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      grid.append(b);
    });
    keys(onClose, (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= CRAFTS.length) grid.children[n - 1].click();
    });
    page.append(grid, say, foot('הרשימה רשמית (23.06.2025). אילו מקצועות משוחקים: של המשחק.'));
    root.append(page);
  });
}

// ---------- Waiting ----------

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const WEEK = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

/** A tear-off calendar that runs from the day the folder was sent. from: Date; days: how many pages. */
export function calendarWait(game, { from, days, folder, lines }) {
  return screen(game, 'hs-calendar-screen', async (root, close) => {
    const page = el('div', 'hs-calendar');
    const block = el('div', 'hs-tearoff');
    const card = el('div', 'hs-paper');
    card.append(el('p', 'hs-eyebrow', 'התיק נשלח'), el('h2', 'hs-title', 'ועכשיו מחכים'), folderStrip(folder));
    page.append(block, card);
    root.append(page);
    const leaf = (d) => {
      const n = el('div', 'hs-leaf');
      n.append(el('small', '', MONTHS[d.getMonth()]), el('b', '', String(d.getDate())), el('span', '', `יום ${WEEK[d.getDay()]}`));
      return n;
    };
    const at = (k) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + k);
    let top = leaf(at(0));
    block.append(top);
    await wait(800);
    for (let k = 1; k <= days; k++) {
      const under = leaf(at(k));
      block.prepend(under);
      top.classList.add('torn');
      if (k % 2) sound.paper();
      const old = top;
      setTimeout(() => old.remove(), 420);
      top = under;
      await wait(k < 4 || k > days - 2 ? 210 : 95);
    }
    for (const line of lines) card.append(el('p', 'hs-line', line));
    await next(card);
    close();
  });
}

// ---------- The morning of the Zoom ----------

/**
 * The camera check. The clock runs: whoever is not in by 09:00 is out. Resolves to { joined, missing: [what was not fixed] }.
 * start: minutes before nine.
 */
export function zoomLobby(game, { minutes = 8 }) {
  return screen(game, 'hs-lobby-screen', async (root, close, { onClose }) => {
    const page = el('div', 'hs-lobby');
    const on = { camera: false, mic: false, light: false };
    const view = el('div', 'hs-lobby-view');
    const pic = el('div', 'hs-lobby-pic');
    const meter = el('span', 'hs-mic');
    for (let i = 0; i < 7; i++) meter.append(el('i', ''));
    view.append(pic, meter);
    const card = el('div', 'hs-paper');
    const clock = el('b', 'hs-big-clock', '');
    card.append(el('p', 'hs-eyebrow', 'יום המיון · חדר ההמתנה'), clock, el('p', 'hs-line', 'רגע לפני שנכנסים: איך רואים ושומעים אותך?'));
    const list = el('div', 'hs-toggles');
    const say = el('p', 'hs-verdict', 'המצלמה שחורה. משהו מכסה אותה.');
    const draw = () => {
      pic.innerHTML = '';
      if (on.camera) pic.append(selfPreview(on.light ? 'front' : 'back'));
      else pic.append(el('span', 'hs-covered', 'אין תמונה'));
      meter.classList.toggle('live', on.mic);
      say.textContent = !on.camera ? 'המצלמה שחורה. משהו מכסה אותה.' : !on.light ? 'החלון מאחוריך, אז הפנים חשוכות. רואים רק צללית.' : !on.mic ? 'רואים אותך טוב. עכשיו שישמעו.' : 'רואים, שומעים. אפשר להיכנס.';
      say.className = `hs-verdict ${on.camera && on.light && on.mic ? 'good' : ''}`;
    };
    [['camera', 'להוריד את המדבקה מהמצלמה', 'המצלמה פתוחה'], ['light', 'לסגור את התריס שמאחוריי', 'התריס סגור'], ['mic', 'להפעיל את המיקרופון', 'המיקרופון פועל']].forEach(([id, text, ok], k) => {
      const b = button('', 'hs-toggle');
      b.dataset.id = id;
      const label = el('span', '', text);
      b.append(el('i', 'hs-key', String(k + 1)), label, el('em', '', ''));
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        if (on[id]) return;
        on[id] = true;
        fx.click();
        if (id === 'mic') fx.ok();
        b.classList.add('on');
        b.setAttribute('aria-pressed', 'true');
        label.textContent = ok;
        b.lastChild.textContent = '✓';
        draw();
      });
      list.append(b);
    });
    const join = button('להצטרף', 'hs-btn');
    card.append(list, say, join, foot('חדר ההמתנה והשעון של המשחק. רשמי (11.2021, ישן): מי שלא מתחבר בזמן למיון מקוון נחשב כמי שלא התייצב.'));
    page.append(view, card);
    root.append(page);
    draw();
    keys(onClose, (e) => {
      const n = Number(e.key);
      if (!e.repeat && n >= 1 && n <= 3) list.children[n - 1].click();
    });
    let left = minutes * 60;
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      stop();
      close(value);
    };
    const stop = loopWith(onClose, (dt) => {
      left -= dt * 12; // a real second is twelve seconds of the game's clock
      const s = Math.max(0, left);
      const m = 60 - Math.ceil(s / 60);
      clock.textContent = m >= 60 ? '09:00' : `08:${String(m).padStart(2, '0')}`;
      clock.classList.toggle('low', s < 120);
      if (left <= 0) finish({ joined: false, missing: [] });
    });
    join.addEventListener('click', () => {
      fx.zoomJoin();
      finish({ joined: true, missing: Object.keys(on).filter((k) => !on[k]) });
    });
  });
}

/** The opening call: the names are read out, and you answer when it is your turn. Resolves when done. */
export function rollCall(game, { craft, missing }) {
  return screen(game, 'hs-call-screen hs-rollcall', async (root, close) => {
    const page = el('div', 'hs-call');
    const tiles = el('div', 'hs-tiles grid');
    const people = [['host', 'מנחה'], ['guest1', 'גרפיקה'], ['guest2', 'הפקה'], ['guest3', 'עריכה'], ['guest4', 'תסריט']];
    const seats = people.map(([look, role]) => {
      const t = el('div', 'hs-tile');
      t.append(person(look), el('small', '', role));
      tiles.append(t);
      return t;
    });
    const me = el('div', 'hs-tile');
    if (missing.includes('camera')) me.append(el('span', 'hs-covered', 'אין תמונה'));
    else if (missing.includes('light')) me.append(selfPreview('back'));
    else me.append(person('me'));
    me.append(el('small', '', 'אני'));
    tiles.append(me);
    const box = el('div', 'hs-talk-box');
    const text = el('p', 'hs-talk-text', '');
    const answers = el('div', 'hs-answers');
    box.append(el('b', 'hs-speaker', 'המנחה'), text, answers);
    page.append(el('p', 'hs-call-place', 'שיחת פתיחה · זום'), tiles, box, foot('רשמי (23.06.2025): היום נפתח בשיחה, ואחריה שאלון. עדות (05.2023): הקראת שמות ואישור המקצוע. האנשים של המשחק.'));
    root.append(page);
    seats[0].classList.add('speaking');
    const say = (t) => (text.textContent = t);
    say('בוקר טוב לכולם. אני מקריאה שמות ומקצוע. מי ששומע/ת, עונה.');
    await wait(1500);
    for (const k of [1, 2, 3]) {
      say(`${people[k][1]}?`);
      seats[k].classList.add('speaking');
      fx.tick();
      await wait(620);
      seats[k].classList.remove('speaking');
      seats[k].classList.add('here');
    }
    const c = craftOf(craft);
    say(`${c.short ?? c.name}? זה אצלי הבחירה שלך. נכון?`);
    me.classList.add('speaking');
    if (missing.length) {
      const fix = missing.includes('mic') ? 'רואה שהשפתיים זזות, אבל לא שומעת. אפשר להפעיל מיקרופון?' : missing.includes('camera') ? 'לא רואה אותך. אפשר לפתוח מצלמה?' : 'רואה רק צללית. אפשר לסגור את החלון שמאחוריך?';
      say(fix);
      const b = button(missing.includes('mic') ? 'להפעיל מיקרופון' : missing.includes('camera') ? 'לפתוח מצלמה' : 'לסגור את התריס', 'hs-btn');
      answers.append(b);
      b.focus();
      await new Promise((r) => b.addEventListener('click', r, { once: true }));
      fx.click();
      b.remove();
      me.firstChild.replaceWith(person('me'));
      say('תודה. בפעם הבאה בודקים לפני.');
    }
    await next(answers, 'נכון, זה המקצוע שלי');
    say('מצוין. עכשיו כל אחד ואחת מקבלים קישור לשאלון. בהצלחה.');
    await next(answers, 'לשאלון');
    close();
  });
}

// ---------- The form, while the committee looks at your works ----------

const angle = (inner) => picture(inner, { viewBox: '0 0 120 90', className: 'hs-angle' });
/** The same person from below, from above and at eye level. */
const ANGLES = {
  low: () => angle('<rect width="120" height="90" fill="#9cc6de"/><path d="M0 90l120-8v8z" fill="#b99c6c"/><path d="M0 40L30 0H0zM120 30L96 0h24z" fill="#c9b48e"/><g stroke-linecap="round"><path d="M44 90l8-44M76 90l-8-44" stroke="#4b5330" stroke-width="17"/><path d="M48 52l4-28h16l4 28z" fill="#6b7446" stroke="#6b7446" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="13" r="6.500" fill="#c08a62"/><path d="M52.500 12c0-10 15-10 15 0z" fill="#4a5132"/></g><path d="M36 86h20M66 86h20" stroke="#2b2119" stroke-width="9" stroke-linecap="round"/>'),
  high: () => angle('<rect width="120" height="90" fill="#cdb284"/><g stroke="#b29766" stroke-width="2"><path d="M0 24h120M0 52h120M0 78h120M22 0v90M60 0v90M98 0v90"/></g><ellipse cx="66" cy="58" rx="20" ry="7" fill="#7f6536" opacity=".5"/><path d="M54 60l-4 7M66 60l5 7" stroke="#2b2119" stroke-width="7" stroke-linecap="round"/><ellipse cx="60" cy="50" rx="16" ry="12" fill="#6b7446"/><circle cx="60" cy="40" r="13" fill="#4a5132"/><path d="M51 49c5 5 13 5 18 0" stroke="#c08a62" stroke-width="5" stroke-linecap="round" fill="none"/>'),
  eye: () => angle('<rect width="120" height="90" fill="#dfe7e2"/><path d="M0 60c40-10 80-8 120 0v30H0z" fill="#8b9c78"/><path d="M28 90c2-22 12-30 32-30s30 8 32 30z" fill="#6b7446"/><path d="M53 50h14v14H53z" fill="#a9714b"/><ellipse cx="60" cy="36" rx="17" ry="21" fill="#c08a62"/><path d="M42 34c-2-26 38-26 36 0-10-8-26-8-36 0z" fill="#4a5132"/><circle cx="53" cy="37" r="2.200" fill="#22150e"/><circle cx="67" cy="37" r="2.200" fill="#22150e"/><path d="M54 48q6 4 12 0" stroke="#7d3b30" stroke-width="2" fill="none"/>'),
};

/**
 * The questionnaire. In the corner: which of your works is open in front of the committee right now.
 * Resolves to { years, strength, weakness, why, angles (0..2), score (0..1) }.
 */
export function formScreen(game, { folder }) {
  return screen(game, 'hs-form-screen', async (root, close, { onClose }) => {
    const page = el('div', 'hs-form');
    const watch = el('aside', 'hs-watch');
    const eyeDot = el('span', 'hs-watch-dot', '●');
    const line = el('b', '', '');
    const thumb = el('div', 'hs-watch-pic');
    const talk = el('small', '', '');
    watch.append(el('div', 'hs-watch-text'), thumb);
    watch.firstChild.append(eyeDot, line, talk);
    const card = el('div', 'hs-paper hs-form-card');
    card.append(el('p', 'hs-eyebrow', 'שאלון פרטים אישיים · יום המיון'), el('h2', 'hs-title', 'ספרו לנו מי אתם'));
    const steps = el('div', 'hs-form-steps');
    const holder = el('div', 'hs-form-q');
    card.append(steps, holder, foot('עדות (2024): נתנו שעה למילוי. השאלות, הציון והמונה של הוועדה הם של המשחק. במציאות לא רואים אותו.'));
    page.append(watch, card);
    root.append(page);

    // The committee moves on by itself.
    let k = 0;
    let stop = false;
    const comments = ['מתעכבים עליה', 'מגדילים את התמונה', 'מישהו רושם משהו', 'חוזרים אחורה', 'קוראים את הכיתוב'];
    const watchOne = () => {
      const item = folder[k % folder.length];
      line.textContent = `הוועדה צופה בעבודה ${(k % folder.length) + 1} מתוך ${folder.length}`;
      talk.textContent = `${workOf(item.id).name} · ${comments[(k * 3 + folder.length) % comments.length]}`;
      thumb.innerHTML = '';
      thumb.append(workPicture(item.id, { cut: item.cut, className: 'hs-watch-print' }));
      watch.classList.remove('in');
      void watch.offsetWidth;
      watch.classList.add('in');
      k++;
    };
    watchOne();
    const timer = setInterval(() => !stop && watchOne(), 3600);
    onClose(() => {
      stop = true;
      clearInterval(timer);
    });

    const all = [
      ...FORM.map((f) => ({ ...f, kind: 'text' })),
      { id: 'angle1', kind: 'pictures', q: 'מאיפה צולמה התמונה הזאת?', node: ANGLES.low, options: ['מלמטה', 'מלמעלה', 'בגובה העיניים'], answer: 0, learn: 'מלמטה. הרגליים גדולות והראש קטן, אז האדם נראה גבוה וחזק.' },
      { id: 'angle2', kind: 'pictures', q: 'צריך להראות מישהו קטן ולבד. איזו זווית?', options: [{ node: ANGLES.high(), text: 'מלמעלה' }, { node: ANGLES.low(), text: 'מלמטה' }, { node: ANGLES.eye(), text: 'בגובה העיניים' }], answer: 0, learn: 'מלמעלה. הקרקע ממלאת את התמונה, והאדם מתכווץ בתוכה.' },
    ];
    all.forEach(() => steps.append(el('i', '')));
    const out = { angles: 0 };
    let points = 0;
    for (const [i, item] of all.entries()) {
      [...steps.children].forEach((s, n) => (s.className = n < i ? 'done' : n === i ? 'on' : ''));
      holder.innerHTML = '';
      holder.append(el('p', 'hs-form-ask', item.q));
      if (item.node) holder.append(item.node());
      if (item.kind === 'text') {
        const best = item.options.reduce((a, b) => (b.score > a.score ? b : a));
        dev(best.text);
        const { index } = await choose(holder, item.options.map((o) => o.text));
        const o = item.options[index];
        out[item.id] = { id: o.id ?? index, text: o.text, ...(o.back ? { back: o.back } : {}) };
        if (item.id !== 'years') points += o.score;
        for (let n = 0; n < 3; n++) setTimeout(() => fx.key(), n * 70);
        await wait(260);
      } else {
        dev(item.options[item.answer].text ?? item.options[item.answer]);
        const { index, buttons } = await choose(holder, item.options, { className: item.options[0].node ? 'pictures' : '' });
        const ok = index === item.answer;
        buttons[item.answer].classList.add('good');
        if (!ok) buttons[index].classList.add('bad');
        if (ok) {
          out.angles++;
          points += 2;
          fx.ok();
        } else fx.bad();
        holder.append(el('p', `hs-verdict ${ok ? 'good' : 'bad'}`, item.learn));
        await next(holder, i === all.length - 1 ? 'לשלוח את הטופס' : 'המשך');
      }
    }
    dev(null);
    out.score = clamp(points / 10);
    close(out);
  });
}

/** What the sources do not agree about, side by side. */
export function contradictionCard(game) {
  return paperScreen(game, 'hs-contra-screen', async (card, close) => {
    card.append(el('p', 'hs-eyebrow', 'לפני שממשיכים'), el('h2', 'hs-title', 'המקורות לא מסכימים ביניהם'));
    for (const c of CONTRADICTIONS) {
      const row = el('div', 'hs-contra');
      row.append(el('b', '', c.q));
      const sides = el('div', 'hs-contra-sides');
      for (const [who, what] of [c.a, c.b]) {
        const s = el('div', '');
        s.append(el('strong', '', what), source(who));
        sides.append(s);
      }
      row.append(sides, el('small', '', c.game));
      card.append(row);
    }
    await next(card, 'הבנתי');
    close();
  });
}

// ---------- The table of facts ----------

export function factSheet(game) {
  return paperScreen(game, 'hs-facts-screen', async (card, close) => {
    card.append(el('p', 'hs-eyebrow', 'עוד עובדות'), el('h2', 'hs-title', 'מה ידוע, ומי אמר'));
    const list = el('ul', 'hs-facts');
    for (const [text, label, date] of FACT_TABLE) {
      const li = el('li');
      li.append(el('span', '', text), source(`${label}, ${date}`));
      list.append(li);
    }
    card.append(list, el('p', 'hs-line small', '"ישן" הוא מקור מלפני 2024. כל המקורות נקראו ב־23.12.2026. הקישורים בקובץ README של השלב.'));
    await next(card, 'חזרה לתוצאה');
    close();
  });
}

// ---------- The end card ----------

/**
 * options: { eyebrow, headline, ok, detail, gates: [[name, true | false | null]], prints: [nodes], lines, note, buttons }.
 * Resolves to the id of the clicked button.
 */
export function resultScreen(game, { eyebrow, headline, ok, detail, gates, prints, lines, note, buttons }) {
  return screen(game, 'hs-result-screen', async (root, close) => {
    const page = el('div', 'hs-result');
    const wall = el('div', 'hs-wall');
    prints.forEach((node, k) => {
      const p = el('span', 'hs-pinned');
      p.style.setProperty('--turn', `${[-2.5, 1.8, -1.2, 2.6, -2, 1.4, -1.6][k % 7]}deg`);
      p.append(node);
      wall.append(p);
    });
    const card = el('div', 'hs-paper');
    card.append(el('p', 'hs-eyebrow', eyebrow), el('h2', `hs-title sms-outcome ${ok ? 'good' : 'bad'}`, headline));
    const strip = el('ol', 'hs-gates');
    for (const [name, state] of gates) {
      const li = el('li', state === true ? 'yes' : state === false ? 'no' : 'skip');
      li.append(el('i', '', state === true ? '✓' : state === false ? '✕' : '·'), el('span', '', name));
      strip.append(li);
    }
    card.append(strip);
    for (const line of detail) card.append(el('p', 'hs-line', line));
    if (lines.length) {
      const list = el('ul', 'hs-scores');
      for (const [name, value] of lines) {
        const li = el('li');
        li.append(el('span', '', name), el('strong', '', value));
        list.append(li);
      }
      card.append(el('p', 'hs-eyebrow', 'איך היה לך (רק במשחק)'), list);
    }
    const row = el('div', 'hs-actions');
    for (const b of buttons) {
      const node = button(b.label, `hs-btn${b.secondary ? ' ghost' : ''}`);
      node.dataset.id = b.id;
      node.addEventListener('click', () => (fx.click(), close(b.id)));
      row.append(node);
    }
    card.append(row, foot(note));
    page.append(wall, card);
    root.append(page);
    (ok ? fx.done : fx.fail)();
  });
}

