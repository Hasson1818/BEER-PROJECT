import { SRC, STATIONS, KIT_ITEMS, PAKAL, NAMES } from './content.js';
import { click, beep, chime } from '../../shared/engine/audio.js';
import { play } from '../../shared/engine/sound.js';
import { drawBarcode } from '../../shared/engine/textures.js';

// The panels of יום הגיוס: the sticker sheet, the station mini-games, the computer form, the quartermaster
// (shoes, kitbag, signature), the completion check, the חוגר, the pocket check and the results.
// Every mini-game is the game's own. In dev, the open one is exposed as window.__bakumTask for the test bot.

const DEV = import.meta.env.DEV;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = 'button') {
  const b = el('button', className, text);
  b.type = 'button';
  return b;
}

function actions(...buttons) {
  const row = el('div', 'actions');
  row.append(...buttons);
  return row;
}

function expose(task) {
  if (DEV) window.__bakumTask = task;
  return () => {
    if (DEV && window.__bakumTask === task) window.__bakumTask = null;
  };
}

/** g('m text', 'f text') picks by the player's gender. */
export const gender = (state) => (m, f) => (state.who === 'f' ? f : m);

// ---------- Labels and fact cards ----------

const CHIP = { 'רשמי': 'official', 'אתר הכנה': 'prep', 'חדשות': 'news', 'חדשות · ישן': 'old', 'עדות': 'witness', 'אנציקלופדיה': 'old', 'של המשחק': 'game' };

export function chip(key) {
  const s = SRC[key] ?? SRC.game;
  const c = el('span', `bk-chip ${CHIP[s.label] ?? 'news'}`, s.date ? `${s.label} · ${s.date}` : s.label);
  if (s.who) c.title = s.who;
  return c;
}

function point(key, text) {
  const li = el('li');
  const head = el('div', 'bk-point-head');
  head.append(chip(key));
  const s = SRC[key];
  if (s?.who) head.append(el('span', 'bk-who', s.who));
  li.append(head, el('span', 'bk-point-text', text));
  return li;
}

/** A "did you know" card whose every line carries its source label and date. */
export function factCard(ui, card, eyebrow = 'ידעת?') {
  return ui.panel('fact bk-fact', (panel, close, cleanup) => {
    panel.append(el('div', 'icon', '!'), el('p', 'eyebrow', eyebrow), el('h2', '', card.title));
    const list = el('ul', 'bk-points');
    for (const [key, text] of card.points) list.append(point(key, text));
    const ok = button('הבנתי');
    ok.addEventListener('click', () => close());
    panel.append(list, actions(ok));
    const openedAt = performance.now();
    cleanup(
      ui.onKey((event) => {
        if (performance.now() - openedAt < 400 || event.repeat) return;
        if (['Enter', 'Space', 'KeyE'].includes(event.code)) {
          event.preventDefault();
          close();
        }
      }),
    );
  });
}

export function learnMenu(ui, cards) {
  return ui.panel('prefs bk-learn', (panel, close) => {
    panel.append(el('p', 'eyebrow', 'יום הגיוס · מקורות'), el('h2', '', 'מה עוד כדאי לדעת'));
    panel.append(el('p', '', 'כל כרטיס מראה מאיפה המידע ומאיזה תאריך. "של המשחק" הוא מה שהמשחק הוסיף.'));
    const grid = el('div', 'bag-grid');
    for (const card of cards) {
      const b = button(card.title, 'bag-item');
      b.addEventListener('click', async () => {
        click();
        await factCard(ui, card, 'יום הגיוס');
      });
      grid.append(b);
    }
    const done = button('סיימתי');
    done.addEventListener('click', () => close());
    panel.append(grid, actions(done));
  });
}

// ---------- Intro ----------

export function introPanel(ui) {
  return ui.panel('bk-intro', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'שלבים לכולם · השלב האחרון במסע'), el('h2', '', 'יום הגיוס'));
    panel.append(
      el('p', '', 'זה לא מיון. אין "עברת" או "נכשלת". זה היום שבו כל מי שסיים את המיונים עולה לאוטובוס לבקו״ם, עובר את שרשרת החיול תחנה אחרי תחנה, ויוצא ממנה חייל/ת: מדים, דיסקית ותעודת חוגר, ואוטובוס לטירונות.'),
      el('p', '', 'המטרה שלך: "שרשרת נקייה". המדבקה הנכונה בכל תחנה, אף תחנה לא חסרה בבדיקה, נעליים במידה, והפק״לים בכיס לפני האוטובוס.'),
    );
    const keys = el('ul', 'controls-help bk-keys');
    keys.innerHTML = '';
    for (const [k, t] of [
      [['W', 'A', 'S', 'D'], 'תנועה · Shift ריצה'],
      [['עכבר'], 'הסתכלות (במסך מגע: גרירה וג׳ויסטיק)'],
      [['E'], 'או לחיצה: לפנות לאנשים ולתחנות'],
      [['1–5'], 'בחירת תשובה'],
      [['Esc'], 'עצירה'],
    ]) {
      const li = el('li');
      for (const part of k) li.append(el('kbd', '', part));
      li.append(` ${t}`);
      keys.append(li);
    }
    panel.append(keys);
    const note = el('p', 'bk-note');
    note.append(chip('game'), ' סדר התחנות כאן הוא שחזור לפי מקורות מ־2014 עד 2026. הוא משתנה בין מחזורים.');
    panel.append(note);
    const go = button('מתחילים');
    go.addEventListener('click', () => close());
    panel.append(actions(go));
    cleanup(
      ui.onKey((event) => {
        if (event.code === 'Enter' && !event.repeat) close();
      }),
    );
  });
}

// ---------- The app at home: uniform sizes in advance ----------

export function appPanel(ui, state) {
  const sizes = state.sizes;
  return ui.panel('phone-wrap', (panel, close, cleanup) => {
    panel.className = 'phone bk-phone';
    const screen = el('div', 'phone-screen');
    screen.append(el('div', 'phone-time', '20:41'), el('p', 'eyebrow', 'אפליקציה · לפני הגיוס'), el('h3', 'bk-app-title', 'עדכון מידות מדים'));
    const card = el('div', 'sms');
    card.append(el('b', '', 'כרטיס המידות שלך (מהמדידה בבית)'), `חולצה ${sizes.shirt} · מכנסיים ${sizes.pants}`);
    screen.append(card);
    const chosen = {};
    const save = button('שמירה');
    save.disabled = true;
    const note = el('p', 'bag-note');
    for (const [key, label, options] of [
      ['shirt', 'חולצה', ['S', 'M', 'L', 'XL']],
      ['pants', 'מכנסיים', ['28', '30', '32', '34', '36']],
    ]) {
      screen.append(el('p', 'bk-app-label', label));
      const row = el('div', 'form-options bk-sizes');
      for (const o of options) {
        const b = button(o, 'form-option');
        b.addEventListener('click', () => {
          click();
          chosen[key] = o;
          row.querySelectorAll('.form-option').forEach((x) => x.classList.toggle('on', x === b));
          save.disabled = Object.keys(chosen).length < 2;
          note.textContent = '';
        });
        row.append(b);
      }
      screen.append(row);
    }
    save.addEventListener('click', () => {
      if (chosen.shirt !== sizes.shirt || chosen.pants !== sizes.pants) {
        note.textContent = 'זה לא מה שכתוב בכרטיס המידות. בדוק/י שוב.';
        return;
      }
      click();
      close(true);
    });
    const later = button('לא עכשיו', 'button secondary');
    later.addEventListener('click', () => close(false));
    screen.append(note, actions(save, later));
    panel.append(screen);
    cleanup(expose({ kind: 'app', fill: () => close(true), later: () => close(false) }));
  });
}

// ---------- The sticker sheet ----------

function barcode(seed, w = 120, h = 34) {
  const canvas = el('canvas', 'bk-barcode');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  drawBarcode(ctx, 4, 2, w - 8, h - 4, seed);
  return canvas;
}

const seedOf = (key) => [...key].reduce((s, c) => s + c.charCodeAt(0) * 17, 31);

function sticker(station, { used = false } = {}) {
  const b = button('', `bk-sticker${used ? ' used' : ''}`);
  b.dataset.key = station.key;
  b.append(barcode(seedOf(station.key)), el('span', 'bk-sticker-name', station.short));
  if (used) b.disabled = true;
  return b;
}

export function sheetPanel(ui, state) {
  const g = gender(state);
  return ui.panel('bk-sheet-panel', (panel, close) => {
    panel.append(el('p', 'eyebrow', 'דלפק המדבקות · אולם הקליטה'), el('h2', '', 'דף המדבקות שלך'));
    const sheet = el('div', 'bk-sheet');
    const head = el('div', 'bk-sheet-head');
    head.append(el('strong', '', NAMES[state.who]), el('span', '', `ת״ז ${state.idNumber}`));
    sheet.append(head);
    const grid = el('div', 'bk-sheet-grid');
    for (const key of state.sheetOrder) grid.append(sticker(STATIONS.find((s) => s.key === key)));
    sheet.append(grid);
    panel.append(sheet);
    panel.append(el('p', '', g('בכל תחנה מבקשים ממך מדבקה. תן את המדבקה של התחנה, לא אחרת. בסוף, בדיקת ההשלמה סורקת את הדף ובודקת שכל התחנות נרשמו.', 'בכל תחנה מבקשים ממך מדבקה. תני את המדבקה של התחנה, לא אחרת. בסוף, בדיקת ההשלמה סורקת את הדף ובודקת שכל התחנות נרשמו.')));
    const note = el('p', 'bk-note');
    note.append(chip('game'), ' שם התחנה כתוב על כל מדבקה רק במשחק, כדי שתוכל/י לבחור. הרשימה בפינת המסך מראה מה נרשם.');
    panel.append(note);
    const ok = button('לוקח/ת את הדף');
    ok.addEventListener('click', () => close());
    panel.append(actions(ok));
  });
}

/** "מדבקה?" Resolves to the key of the sticker the player hands over. */
export function stickerPick(ui, { place, who, used }) {
  return ui.panel('bk-sheet-panel', (panel, close) => {
    panel.append(el('p', 'eyebrow', place), el('h2', '', `${who}: "מדבקה?"`));
    panel.append(el('p', '', 'איזו מדבקה לתת? רק המדבקה של התחנה הזאת תירשם.'));
    const grid = el('div', 'bk-sheet-grid');
    for (const station of STATIONS) {
      const b = sticker(station, { used: used.has(station.key) });
      b.addEventListener('click', () => {
        click();
        off();
        close(station.key);
      });
      grid.append(b);
    }
    panel.append(grid);
    const off = expose({ kind: 'sticker', pick: (k) => panel.querySelector(`[data-key="${k}"]`)?.click() });
  });
}

// ---------- Station: the photo for the חוגר ----------

export function cameraTask(ui) {
  return ui.panel('bk-camera', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'תחנה 1 · צילום לחוגר'), el('h2', '', 'התמונה שתלווה אותך'));
    panel.append(el('p', '', 'יישר/י את הראש למסגרת (חיצים או הכפתורים), חכה/י לעיניים פתוחות, ולחץ/י על "צילום" (רווח). יש ניסיון אחד.'));
    const view = el('div', 'bk-view');
    const marks = el('div', 'bk-height');
    for (let i = 0; i < 6; i++) marks.append(el('span', '', `${190 - i * 10}`));
    const heightNote = el('div', 'bk-height-note');
    heightNote.append(chip('mako14'), ' קו גובה: ב־2014 הצילום מדד בערך גם גובה');
    const oval = el('div', 'bk-oval');
    const face = el('div', 'bk-face');
    const eyes = el('div', 'bk-eyes');
    eyes.append(el('i'), el('i'));
    face.append(el('div', 'bk-hair'), eyes, el('div', 'bk-mouth'));
    view.append(marks, oval, face);
    const status = el('p', 'bk-status', '');
    const pad = el('div', 'bk-pad');
    const moves = { '◀': [-1, 0], '▲': [0, -1], '▼': [0, 1], '▶': [1, 0] };
    for (const [label, [dx, dy]] of Object.entries(moves)) {
      const b = button(label, 'bk-padbtn');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        nudge(dx, dy);
      });
      pad.append(b);
    }
    const shoot = button('📸 צילום');
    panel.append(view, heightNote, status, pad, actions(shoot));

    let x = (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 14);
    let y = (Math.random() - 0.5) * 30;
    let vx = 0;
    let vy = 0;
    let closed = false;
    let nextBlink = performance.now() + 900;
    let blinkUntil = 0;
    let done = false;
    const started = performance.now();
    function nudge(dx, dy) {
      if (done) return;
      x += dx * 7;
      y += dy * 7;
    }
    function render() {
      face.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      face.classList.toggle('blink', closed);
      const centered = Math.abs(x) < 12 && Math.abs(y) < 12;
      oval.classList.toggle('ok', centered);
      if (!done) status.textContent = `${centered ? 'במרכז ✓' : 'לא במרכז'} · ${closed ? 'עיניים עצומות' : 'עיניים פתוחות'}`;
    }
    const timer = setInterval(() => {
      const now = performance.now();
      vx = vx * 0.9 + (Math.random() - 0.5) * 0.9;
      vy = vy * 0.9 + (Math.random() - 0.5) * 0.6;
      x = Math.max(-60, Math.min(60, x + vx));
      y = Math.max(-40, Math.min(40, y + vy));
      if (now > nextBlink) {
        blinkUntil = now + 320;
        nextBlink = now + 1300 + Math.random() * 1500;
      }
      closed = now < blinkUntil;
      render();
      if (!done && now - started > 16000) take(true);
    }, 40);
    cleanup(() => clearInterval(timer));

    function take(auto = false) {
      if (done) return;
      done = true;
      clearInterval(timer);
      play('vending', { volume: 0.15 });
      panel.classList.add('flash');
      const centered = Math.abs(x) < 12 && Math.abs(y) < 12;
      const stars = 1 + (centered ? 1 : 0) + (closed ? 0 : 1);
      status.textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${auto ? 'הצלם לחץ בעצמו. ' : ''}${closed ? 'עצמת עיניים.' : centered ? 'יצא טוב.' : 'קצת לא במרכז.'}`;
      shoot.textContent = 'הבא';
      shoot.onclick = () => close({ stars, centered, eyes: !closed });
      pad.hidden = true;
    }
    shoot.addEventListener('click', () => {
      if (!done) take();
    });
    cleanup(
      ui.onKey((event) => {
        const map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (map[event.code]) {
          event.preventDefault();
          nudge(...map[event.code]);
        } else if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
          event.preventDefault();
          if (!done) take();
          else shoot.click();
        }
      }),
    );
    cleanup(
      expose({
        kind: 'camera',
        center() {
          x = 0;
          y = 0;
          vx = 0;
          vy = 0;
        },
        eyesOpen: () => !closed,
        shoot: () => take(),
        next: () => shoot.click(),
        done: () => done,
      }),
    );
    render();
  });
}

// ---------- Station: fingerprints (and the face image) ----------

const CAPTURES = ['ארבע אצבעות · יד ימין', 'ארבע אצבעות · יד שמאל', 'שני האגודלים'];

export function printsTask(ui, state) {
  const g = gender(state);
  return ui.panel('bk-prints', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'תחנה 2 · טביעות אצבע ותמונת פנים'), el('h2', '', 'סורק דיגיטלי'));
    const facePart = el('div', 'bk-faceshot');
    facePart.append(el('div', 'bk-mini-face'), el('p', '', g('על המסך מוצגת תמונת הפנים שלך. זה אתה?', 'על המסך מוצגת תמונת הפנים שלך. זו את?')));
    const yes = button(g('כן, זה אני', 'כן, זו אני'));
    facePart.append(actions(yes));
    panel.append(facePart);
    const part = el('div', 'bk-scan');
    part.hidden = true;
    const title = el('p', 'bk-scan-title', '');
    const glass = el('div', 'bk-glass', '');
    const meter = el('div', 'bk-meter');
    const fill = el('div', 'bk-meter-fill');
    const zone = el('div', 'bk-meter-zone');
    meter.append(zone, fill);
    const status = el('p', 'bk-status', 'לחיצה ארוכה על "להניח" (או רווח), ולשחרר כשהלחץ באזור הירוק.');
    const hold = button('להניח ✋', 'button bk-hold');
    part.append(title, glass, meter, status, actions(hold));
    panel.append(part);
    const note = el('p', 'bk-note');
    note.append(chip('game'), ' רצף הלכידות והמד הם של המשחק.');
    panel.append(note);

    let index = 0;
    let retries = 0;
    let pressing = false;
    let level = 0;
    let t0 = 0;
    let timer = null;
    const GOOD = [55, 82];
    function show() {
      title.textContent = `${index + 1}/3 · ${CAPTURES[index]}`;
      glass.textContent = index === 2 ? '👍👍' : index === 1 ? '🤚' : '✋';
      glass.className = 'bk-glass';
      fill.style.width = '0%';
    }
    yes.addEventListener('click', () => {
      click();
      facePart.hidden = true;
      part.hidden = false;
      show();
    });
    function start() {
      if (pressing || part.hidden) return;
      pressing = true;
      t0 = performance.now();
      timer = setInterval(() => {
        level = Math.min(130, ((performance.now() - t0) / 1300) * 100);
        fill.style.width = `${Math.min(100, (level / 130) * 100)}%`;
        fill.classList.toggle('hot', level > GOOD[1]);
      }, 30);
    }
    function release(forced) {
      if (!pressing && forced == null) return;
      pressing = false;
      clearInterval(timer);
      if (forced != null) level = forced;
      judge(level);
    }
    function judge(v) {
      if (v >= GOOD[0] && v <= GOOD[1]) {
        beep();
        glass.classList.add('ok');
        status.textContent = '✓ נקלט.';
        index++;
        if (index >= 3) {
          hold.disabled = true;
          setTimeout(() => close({ retries }), 650);
        } else setTimeout(show, 550);
      } else {
        retries++;
        glass.classList.add('bad');
        status.textContent = v < GOOD[0] ? 'חלש מדי, הטביעה לא נקלטה. שוב.' : 'לחצת חזק מדי, הטביעה מרוחה. שוב.';
        setTimeout(show, 600);
      }
    }
    hold.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      start();
    });
    hold.addEventListener('pointerup', () => release());
    hold.addEventListener('pointerleave', () => pressing && release());
    cleanup(
      ui.onKey((event) => {
        if (event.code !== 'Space' || event.repeat) return;
        event.preventDefault();
        if (!facePart.hidden) yes.click();
        else start();
      }),
    );
    const up = (event) => {
      if (event.code === 'Space') release();
    };
    document.addEventListener('keyup', up);
    cleanup(() => {
      document.removeEventListener('keyup', up);
      clearInterval(timer);
    });
    cleanup(
      expose({
        kind: 'prints',
        face: () => !facePart.hidden && yes.click(),
        capture: (v) => {
          pressing = true;
          release(v);
        },
        index: () => index,
      }),
    );
  });
}

// ---------- Station: panoramic dental x-ray (stand still) ----------

export function teethTask(ui, state) {
  const g = gender(state);
  return ui.panel('bk-teeth', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'תחנה 3 · צילום שיניים פנורמי'), el('h2', '', 'לא לזוז'));
    panel.append(el('p', '', g('נושכים את המחזיק ועומדים בלי לזוז בזמן שהמכונה מסתובבת. 6 שניות. אל תיגע במקשים ובמסך.', 'נושכים את המחזיק ועומדים בלי לזוז בזמן שהמכונה מסתובבת. 6 שניות. אל תיגעי במקשים ובמסך.')));
    const ring = el('div', 'bk-xray');
    const arm = el('div', 'bk-xray-arm');
    ring.append(el('div', 'bk-xray-head', '🙂'), arm);
    const bar = el('div', 'bk-meter');
    const fill = el('div', 'bk-meter-fill');
    bar.append(fill);
    const status = el('p', 'bk-status', '');
    const notify = el('div', 'bk-notify');
    notify.hidden = true;
    const peek = button('להציץ', 'button secondary');
    notify.append(el('span', '', '📱 הודעה חדשה: "נו? איך הולך?"'), peek);
    const go = button(g('נשכתי, מוכן', 'נשכתי, מוכנה'));
    panel.append(ring, bar, notify, status, actions(go));
    const note = el('p', 'bk-note');
    note.append(chip('mevaker'), ' צילומי שיניים נלקחים מכל מתגייס. ', chip('game'), ' "6 שניות בלי לזוז" הוא מיני־משחק של המשחק.');
    panel.append(note);

    let running = false;
    let restarts = 0;
    let t0 = 0;
    let timer = null;
    let shown = false;
    function stop(moved) {
      running = false;
      clearInterval(timer);
      ring.classList.remove('spin');
      notify.hidden = true;
      if (moved) {
        restarts++;
        status.textContent = 'זזת! המכונה עצרה. מתחילים מחדש.';
        go.hidden = false;
        go.textContent = 'שוב, הפעם בלי לזוז';
      }
    }
    function start() {
      go.hidden = true;
      status.textContent = 'המכונה מסתובבת…';
      fill.style.width = '0%';
      ring.classList.add('spin');
      shown = false;
      // Listen for movement only from the next tick, so the click that started it doesn't count.
      setTimeout(() => {
        running = true;
        t0 = performance.now();
        clearInterval(timer);
        timer = setInterval(() => {
          const p = (performance.now() - t0) / 6000;
          fill.style.width = `${Math.min(100, p * 100)}%`;
          if (p > 0.4 && !shown && restarts < 2) {
            shown = true;
            notify.hidden = false;
          }
          if (p >= 1) {
            stop(false);
            chime();
            status.textContent = '✓ הצילום הושלם.';
            setTimeout(() => close({ restarts }), 700);
          }
        }, 50);
      }, 30);
    }
    go.addEventListener('click', () => {
      if (go.hidden) return; // Already scanning (a second activation must not start a second timer).
      click();
      start();
    });
    // The key press that stopped the scan must not also restart it (the start handler below sees the same event).
    let stopEvent = null;
    const moved = (event) => {
      if (!running) return;
      if (event.type === 'keydown' && ['ShiftLeft', 'ShiftRight'].includes(event.code)) return;
      stopEvent = event;
      stop(true);
    };
    document.addEventListener('keydown', moved, true);
    panel.addEventListener('pointerdown', moved, true);
    // Keyboard players start the scan with Space or Enter (only while the start button is showing).
    cleanup(
      ui.onKey((event) => {
        if (event === stopEvent || running || go.hidden || event.repeat) return;
        if (event.code === 'Space' || event.code === 'Enter') {
          event.preventDefault();
          go.click();
        }
      }),
    );
    cleanup(() => {
      document.removeEventListener('keydown', moved, true);
      clearInterval(timer);
    });
    cleanup(expose({ kind: 'teeth', start: () => go.hidden || go.click(), running: () => running }));
  });
}

// ---------- Station: the computer room ----------

export function computerTask(ui, state) {
  const g = gender(state);
  const data = state.details;
  return ui.panel('bk-computer', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'תחנה 4 · חדר המחשבים'), el('h2', '', 'אימות פרטים'));
    panel.append(el('p', '', g('השווה כל שדה במסך לניירות שלך. שדה שלא תואם, לחץ "לתקן". כשהכול נכון, אשר.', 'השווי כל שדה במסך לניירות שלך. שדה שלא תואם, לחצי "לתקן". כשהכול נכון, אשרי.')));
    const wrap = el('div', 'bk-compare');
    const screen = el('div', 'bk-form');
    screen.append(el('p', 'bk-col-title', 'במסך'));
    const papers = el('div', 'bk-papers');
    papers.append(el('p', 'bk-col-title', 'הניירות שלך'));
    const idCard = el('div', 'bk-paper');
    idCard.append(el('b', '', 'תעודת זהות + ספח'), el('span', '', data.name.right), el('span', '', `מספר: ${data.id.right}`), el('span', '', data.address.right));
    const bank = el('div', 'bk-paper');
    bank.append(el('b', '', 'אישור ניהול חשבון'), el('span', '', data.bank.right));
    const phone = el('div', 'bk-paper');
    phone.append(el('b', '', 'הטלפון שלך'), el('span', 'ltr', data.phone.right), el('b', '', 'איש קשר לחירום'), el('span', '', data.contact.right));
    papers.append(idCard, bank, phone);
    const fixed = new Set();
    const msg = el('p', 'bk-status', '');
    const rows = {};
    for (const [key, label] of [
      ['name', 'שם'],
      ['id', 'מספר זהות'],
      ['address', 'כתובת'],
      ['phone', 'טלפון'],
      ['bank', 'בנק · סניף · חשבון'],
      ['contact', 'איש קשר לחירום'],
    ]) {
      const row = el('div', 'bk-row');
      const value = el('span', 'bk-value', data[key].shown);
      const fix = button('לתקן', 'bk-fix');
      fix.dataset.key = key;
      fix.addEventListener('click', () => {
        click();
        if (data[key].shown === data[key].right || fixed.has(key)) {
          msg.textContent = `"${label}" כבר תואם לניירות.`;
          return;
        }
        fixed.add(key);
        value.textContent = data[key].right;
        row.classList.add('fixed');
        msg.textContent = `תוקן: ${label}.`;
      });
      row.append(el('span', 'bk-label', label), value, fix);
      rows[key] = row;
      screen.append(row);
    }
    wrap.append(screen, papers);
    const ok = button(g('הפרטים נכונים, מאשר', 'הפרטים נכונים, מאשרת'));
    ok.addEventListener('click', () => {
      click();
      const left = Object.keys(data).filter((k) => data[k].shown !== data[k].right && !fixed.has(k));
      close({ left, fixed: [...fixed] });
    });
    panel.append(wrap, msg, actions(ok));
    const note = el('p', 'bk-note');
    note.append(chip('game'), ' כל הפרטים מומצאים. מספר השגיאות (0–2) מוגרל.');
    panel.append(note);
    cleanup(
      expose({
        kind: 'computer',
        wrong: () => Object.keys(data).filter((k) => data[k].shown !== data[k].right && !fixed.has(k)),
        fix: (k) => panel.querySelector(`.bk-fix[data-key="${k}"]`)?.click(),
        confirm: () => ok.click(),
      }),
    );
  });
}

// ---------- A form to sign (refusal of the blood spot, waiver) ----------

export function signForm(ui, { eyebrow, title, lines, label = 'לחתום' }) {
  return ui.panel('bk-signform', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', eyebrow), el('h2', '', title));
    const paper = el('div', 'bk-paper big');
    for (const line of lines) paper.append(el('p', '', line));
    const sig = el('div', 'bk-sig', '');
    paper.append(el('span', 'bk-sig-label', 'חתימה:'), sig);
    panel.append(paper);
    const go = button(label);
    let signed = false;
    go.addEventListener('click', () => {
      click();
      if (!signed) {
        signed = true;
        sig.classList.add('on');
        go.textContent = 'הגשה';
        return;
      }
      close(true);
    });
    panel.append(actions(go));
    cleanup(expose({ kind: 'sign', sign: () => go.click() }));
  });
}

// ---------- The completion check ----------

export function checkScreen(ui, state) {
  return ui.panel('bk-check', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'בדיקת השלמה · סריקת הדף'), el('h2', '', 'כל התחנות נרשמו?'));
    const list = el('ul', 'bk-checklist');
    const missing = STATIONS.filter((s) => !state.done[s.key]);
    const rows = STATIONS.map((s) => {
      const li = el('li', 'pending');
      li.append(el('span', '', `${s.icon} ${s.name}`), el('strong', '', '…'));
      list.append(li);
      return { li, s };
    });
    panel.append(list);
    const verdict = el('p', 'bk-verdict', '');
    const ok = button('הבנתי');
    ok.disabled = true;
    ok.addEventListener('click', () => close(missing.map((s) => s.key)));
    panel.append(verdict, actions(ok));
    let i = 0;
    const timer = setInterval(() => {
      const r = rows[i++];
      if (!r) {
        clearInterval(timer);
        if (missing.length) {
          verdict.className = 'bk-verdict bad';
          verdict.textContent = `חסר: ${missing.map((s) => s.name).join(', ')}. תחזור/י לתחנה. (כל חזרה: ${20} דקות, של המשחק)`;
        } else {
          verdict.className = 'bk-verdict good';
          verdict.textContent = 'כל התחנות נרשמו. אפשר להדפיס חוגר.';
          chime();
        }
        ok.disabled = false;
        return;
      }
      beep();
      const done = state.done[r.s.key];
      r.li.className = done ? 'ok' : 'bad';
      r.li.querySelector('strong').textContent = done ? '✓' : '✗';
    }, 160);
    cleanup(() => clearInterval(timer));
    cleanup(expose({ kind: 'check', ok: () => !ok.disabled && ok.click() }));
  });
}

// ---------- The חוגר ----------

function photoBox(stars, className = 'bk-photo') {
  const box = el('div', `${className} s${stars}`);
  const face = el('div', 'bk-face small');
  const eyes = el('div', 'bk-eyes');
  eyes.append(el('i'), el('i'));
  face.append(el('div', 'bk-hair'), eyes, el('div', 'bk-mouth'));
  box.append(face);
  return box;
}

export function hogerCard(ui, state, { label = 'לכיס' } = {}) {
  return ui.panel('bk-hoger-panel', (panel, close) => {
    panel.append(el('p', 'eyebrow', 'בדיקת השלמה · מדפסת'), el('h2', '', 'תעודת חוגר'));
    panel.append(hogerNode(state));
    const note = el('p', 'bk-note');
    note.append(chip('mako17'), ' החוגר ילווה אותך לפחות 3 שנים. ', chip('game'), ' המספר האישי כאן מומצא: לא נמצא מקור לפורמט.');
    panel.append(note);
    const ok = button(label);
    ok.addEventListener('click', () => close());
    panel.append(actions(ok));
  });
}

export function hogerNode(state) {
  const card = el('div', 'bk-hoger');
  const head = el('div', 'bk-hoger-head', 'צבא ההגנה לישראל · תעודת חוגר');
  const body = el('div', 'bk-hoger-body');
  const info = el('div', 'bk-hoger-info');
  info.append(el('strong', '', NAMES[state.who]), el('span', '', `מספר אישי: ${state.personal}`), el('span', '', `תמונה: ${'★'.repeat(state.photoStars ?? 1)}${'☆'.repeat(3 - (state.photoStars ?? 1))}`));
  body.append(photoBox(state.photoStars ?? 1), info);
  card.append(head, body);
  return card;
}

// ---------- The quartermaster: shoes ----------

export function shoeTask(ui, state, { both }) {
  const foot = state.foot;
  const small = Math.floor(foot);
  const big = Math.ceil(foot);
  const g = gender(state);
  return ui.panel('bk-shoes', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'אפסנאות · מדידת נעליים'), el('h2', '', 'אין חצאי מידות'));
    panel.append(el('p', '', `מידת הרגל שלך: ${foot} (בין מידות). ${both ? 'האפסנאי הביא את שתי המידות.' : `האפסנאי הביא מידה ${state.firstShoe}.`} נעל/י, לך/י על השטיח, ובדוק/י את מד הנוחות לפני שממשיכים.`));
    const pairs = el('div', 'form-options bk-pairs');
    const sizes = both ? [small, big] : [state.firstShoe];
    let size = sizes[0];
    let thick = false;
    let walked = false;
    let swaps = 0;
    const pairButtons = new Map();
    const renderPairs = () => {
      pairs.innerHTML = '';
      for (const s of sizes) {
        const b = button(`👟 ${s}`, 'form-option');
        b.classList.toggle('on', s === size);
        b.addEventListener('click', () => {
          click();
          size = s;
          walked = false;
          update();
          renderPairs();
        });
        pairButtons.set(s, b);
        pairs.append(b);
      }
      if (sizes.length === 1) {
        const other = button('לבקש מידה אחרת', 'form-option');
        other.addEventListener('click', () => {
          click();
          swaps++;
          sizes.push(size === small ? big : small);
          size = sizes[sizes.length - 1];
          walked = false;
          status.textContent = 'האפסנאי הלך למחסן והביא עוד זוג (5 דקות, של המשחק).';
          update();
          renderPairs();
        });
        pairs.append(other);
      }
    };
    const socks = el('div', 'form-options');
    const thin = button('גרב דקה', 'form-option on');
    const thickB = button('גרב עבה', 'form-option');
    for (const [b, v] of [
      [thin, false],
      [thickB, true],
    ]) {
      b.addEventListener('click', () => {
        click();
        thick = v;
        thin.classList.toggle('on', !v);
        thickB.classList.toggle('on', v);
        walked = false;
        update();
      });
    }
    socks.append(thin, thickB);
    const carpet = el('div', 'bk-carpet');
    for (let i = 0; i < 5; i++) carpet.append(el('i'));
    const meter = el('div', 'bk-meter comfort');
    const fill = el('div', 'bk-meter-fill');
    meter.append(fill);
    const status = el('p', 'bk-status', '');
    const walk = button('ללכת 5 צעדים על השטיח', 'button secondary');
    const done = button(g('זה במידה, אני לוקח', 'זה במידה, אני לוקחת'));
    done.disabled = true;
    panel.append(el('p', 'bk-app-label', 'זוגות על הדלפק'), pairs, el('p', 'bk-app-label', 'גרביים'), socks, carpet, meter, status, actions(walk, done));
    const note = el('p', 'bk-note');
    note.append(chip('gm'), ' אין חצאי מידות, ומחליפים לפני החתימה. ', chip('game'), ' מד הנוחות והגרב העבה הם של המשחק.');
    panel.append(note);
    function comfort() {
      if (size === small) return { v: 0.3, text: 'לחץ באצבעות. אחרי שבוע של הליכה זה יכאב.', cls: 'bad' };
      if (!thick) return { v: 0.62, text: 'העקב מחליק קצת עם גרב דקה.', cls: 'mid' };
      return { v: 0.92, text: 'נוח. עם גרב עבה הנעל יושבת טוב.', cls: 'good' };
    }
    function update() {
      fill.style.width = '0%';
      fill.className = 'bk-meter-fill';
      done.disabled = !walked;
      if (!walked) status.textContent = status.textContent.includes('מחסן') ? status.textContent : `נועל/ת מידה ${size}. עכשיו ללכת על השטיח.`;
    }
    let walking = false;
    walk.addEventListener('click', async () => {
      if (walking) return;
      walking = true;
      click();
      const steps = [...carpet.children];
      steps.forEach((s) => s.classList.remove('on'));
      for (const s of steps) {
        s.classList.add('on');
        play('steps', { volume: 0.25 });
        await wait(170);
      }
      const c = comfort();
      fill.style.width = `${Math.round(c.v * 100)}%`;
      fill.className = `bk-meter-fill ${c.cls}`;
      status.textContent = `מידה ${size}: ${c.text}`;
      walked = true;
      walking = false;
      done.disabled = false;
    });
    done.addEventListener('click', () => {
      click();
      close({ size, thick, right: size === big, swaps, comfort: comfort().v });
    });
    renderPairs();
    update();
    cleanup(
      expose({
        kind: 'shoes',
        set: (s) => pairButtons.get(s)?.click(),
        ask: () => pairs.querySelector('.form-option:last-child')?.click(),
        sizes: () => [...sizes],
        thick: (v) => (v ? thickB : thin).click(),
        walk: () => walk.click(),
        confirm: () => !done.disabled && done.click(),
        walked: () => walked,
      }),
    );
  });
}

// ---------- The quartermaster: kitbag and signature ----------

export function kitbagTask(ui, state) {
  return ui.panel('bk-kitbag', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'אפסנאות · קיטבג'), el('h2', '', 'לפי הרשימה'));
    panel.append(el('p', '', 'לחץ/י על פריט כדי להכניס אותו לקיטבג. מה שמופיע ×2 צריך פעמיים. בסוף חותמים, ואחרי החתימה אין החלפות.'));
    if (state.app) {
      const n = el('p', 'bk-note');
      n.append(chip('walla23'), ' אפשר לעדכן מידות מדים באפליקציה לפני הגיוס. ', chip('game'), ` במשחק המדים כבר מחכים לך: חולצה ${state.sizes.shirt}, מכנסיים ${state.sizes.pants}.`);
      panel.append(n);
    }
    const counts = Object.fromEntries(KIT_ITEMS.map((i) => [i.id, 0]));
    const grid = el('div', 'bag-grid bk-kit');
    const buttons = {};
    for (const item of KIT_ITEMS) {
      const vegan = state.vegan && (item.id === 'beret' || item.id === 'shoes');
      const label = `${item.label}${item.need > 1 ? ` ×${item.need}` : ''}${item.id === 'shoes' ? ` (${state.shoeSize})` : ''}${vegan ? ' · טבעוני' : ''}`;
      const b = button('', 'bag-item');
      b.dataset.id = item.id;
      const check = el('span', 'check', '');
      b.append(check, label);
      b.addEventListener('click', () => {
        click();
        if (counts[item.id] >= item.need) {
          note.textContent = `${item.label}: יש כבר ${item.need} בקיטבג.`;
          return;
        }
        counts[item.id]++;
        check.textContent = item.need > 1 ? String(counts[item.id]) : '✓';
        b.classList.toggle('packed', counts[item.id] >= item.need);
        b.classList.remove('wrong');
        note.textContent = '';
      });
      buttons[item.id] = b;
      grid.append(b);
    }
    const note = el('p', 'bag-note', '');
    const sign = button('לחתום על הציוד');
    let confirming = false;
    sign.addEventListener('click', () => {
      click();
      const missing = KIT_ITEMS.filter((i) => counts[i.id] < i.need);
      if (missing.length) {
        missing.forEach((i) => buttons[i.id].classList.add('wrong'));
        note.textContent = `חסר לפני החתימה: ${missing.map((i) => i.label).join(', ')}.`;
        return;
      }
      if (!confirming) {
        confirming = true;
        note.textContent = 'בטוח/ה? אחרי החתימה אי אפשר להחליף. לחיצה נוספת חותמת.';
        sign.textContent = 'כן, לחתום';
        return;
      }
      close(true);
    });
    panel.append(grid, note, actions(sign));
    cleanup(
      expose({
        kind: 'kitbag',
        fill: () => {
          for (const item of KIT_ITEMS) while (counts[item.id] < item.need) buttons[item.id].click();
        },
        sign: () => sign.click(),
      }),
    );
  });
}

// ---------- Pocket check before the bus ----------

export function pocketCheck(ui, state) {
  return ui.panel('bk-pocket', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'לפני האוטובוס · בדיקת פק״לים'), el('h2', '', 'מה בכיס?'));
    panel.append(el('p', '', 'המש״קית בודקת: כל פק״ל שאת/ה מראה, נבדק. לחץ/י על כל אחד כדי להוציא אותו.'));
    const grid = el('div', 'bag-grid');
    const where = {
      tag: 'על הצוואר',
      hoger: 'בכיס החולצה',
      list: state.listInBag ? null : 'בכיס המכנסיים',
      ruach: 'בכיס החולצה',
    };
    const shown = new Set();
    const missing = [];
    const note = el('p', 'bag-note', '');
    const go = button('לאוטובוס');
    go.disabled = true;
    for (const p of PAKAL) {
      const b = button('', 'bag-item');
      b.dataset.id = p.id;
      const check = el('span', 'check', '');
      b.append(check, p.label);
      b.addEventListener('click', () => {
        click();
        if (shown.has(p.id)) return;
        shown.add(p.id);
        if (where[p.id]) {
          check.textContent = '✓';
          b.classList.add('packed');
          note.textContent = `${p.label}: ${where[p.id]}.`;
        } else {
          missing.push(p.id);
          b.classList.add('wrong');
          check.textContent = '!';
          note.textContent = `${p.label}: לא בכיס. שמת אותה בתחתית הקיטבג. מחפשים… (10 דקות, של המשחק)`;
        }
        go.disabled = shown.size < PAKAL.length;
      });
      grid.append(b);
    }
    go.addEventListener('click', () => close({ missing }));
    panel.append(grid, note, actions(go));
    cleanup(
      expose({
        kind: 'pocket',
        showAll: () => grid.querySelectorAll('.bag-item').forEach((b) => b.click()),
        go: () => go.click(),
      }),
    );
  });
}

// ---------- Results ----------

export function resultsPanel(ui, state, { headline, tone, detail, lines, cards, note }) {
  return ui.panel('bk-result', (panel, close) => {
    panel.append(el('p', 'eyebrow', 'יום הגיוס · סיכום'));
    const stamp = el('div', `bk-stamp ${tone}`, headline);
    panel.append(stamp);
    for (const d of detail) panel.append(el('p', 'bk-detail', d));
    panel.append(hogerNode(state));
    if (cards.length) {
      const list = el('div', 'bk-cards');
      for (const c of cards) {
        const card = el('div', `bk-card ${c.tone}`);
        card.append(el('strong', '', c.title), el('span', '', c.text));
        if (c.src) {
          const s = el('span', 'bk-card-src');
          for (const key of [].concat(c.src)) s.append(chip(key), ' ');
          card.append(s);
        }
        list.append(card);
      }
      panel.append(list);
    }
    const ul = el('ul', 'summary-list');
    for (const [label, value] of lines) {
      const li = el('li');
      li.append(el('span', '', label), el('strong', '', value));
      ul.append(li);
    }
    panel.append(el('p', 'eyebrow', 'איך היה לך (רק במשחק)'), ul);
    const n = el('p', 'bk-note');
    n.append(chip('game'), ` ${note}`);
    panel.append(n);
    const again = button('לנסות שוב', 'button secondary');
    const menu = button('לתפריט הראשי');
    const learn = button('מה עוד כדאי לדעת', 'button secondary');
    again.addEventListener('click', () => close('again'));
    menu.addEventListener('click', () => close('menu'));
    learn.addEventListener('click', () => close('learn'));
    panel.append(actions(menu, again), actions(learn));
  });
}
