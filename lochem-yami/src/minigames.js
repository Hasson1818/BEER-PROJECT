import { click } from '../../shared/engine/audio.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';

// The tasks of גיבוש לוחם ימי, drawn as panels on top of the 3D base. Every mechanic, number and threshold here
// is the game's own; what each task mirrors is written in content.js (FACTS) and in the README.
// In dev builds the right answers carry data-ok="1", for the test bot (.devtools/lochem-yami-bot.js).

const DEV = import.meta.env.DEV;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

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
const mark = (node, ok) => {
  if (DEV && ok) node.dataset.ok = '1';
};

/** A ticker in real time (a background tab slows timers down), dt in seconds, capped. Returns a stop function. */
function every(ms, fn) {
  let last = performance.now();
  const id = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last) / 1000);
    last = now;
    fn(dt);
  }, ms);
  return () => clearInterval(id);
}

/** Number keys 1..n press the visible buttons of `list()`. */
function numberKeys(cleanup, list) {
  const onKey = (e) => {
    if (e.repeat) return;
    const n = Number(e.key);
    if (!(n >= 1 && n <= 9)) return;
    const b = list()[n - 1];
    if (b && !b.disabled) {
      e.preventDefault();
      b.click();
    }
  };
  document.addEventListener('keydown', onKey);
  cleanup(() => document.removeEventListener('keydown', onKey));
}
function keyHint(text) {
  return el('p', 'ly-keys', text);
}

// ---------- Home ----------

/** The bag the evening before. Anything can go in; resolves to the set of packed ids. */
export function packBag(ui, items) {
  return ui.panel('ly-pack', (panel, close, cleanup) => {
    panel.append(
      el('p', 'eyebrow', 'ערב לפני הגיבוש · 22:10'),
      el('h2', '', 'מה נכנס לתיק?'),
      el('p', '', 'שני ימים ולילה באוהל בחיפה. לחצו על מה שלוקחים (או מקש המספר). לחיצה נוספת מוציאה.'),
    );
    const grid = el('div', 'bag-grid');
    const packed = new Set();
    const list = [];
    items.forEach((item, i) => {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', 'ly-icon', item.icon), el('span', '', item.label));
      if (i < 9) b.append(el('span', 'ly-num', String(i + 1)));
      b.dataset.id = item.id;
      mark(b, item.need);
      b.addEventListener('click', () => {
        click();
        if (packed.has(item.id)) packed.delete(item.id);
        else packed.add(item.id);
        b.classList.toggle('packed', packed.has(item.id));
        check.textContent = packed.has(item.id) ? '✓' : '';
      });
      grid.append(b);
      list.push(b);
    });
    numberKeys(cleanup, () => list);
    const go = button('סוגרים את התיק');
    go.dataset.done = '1';
    go.addEventListener('click', () => close(packed));
    panel.append(grid, actions(go));
  });
}

/** Simple gears for the online questions (drawn by the game). */
function gearsSvg(count) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', count === 3 ? '0 0 300 110' : '0 0 220 120');
  svg.setAttribute('class', 'ly-gears');
  const gears = count === 3 ? [[60, 55, 38, 'A'], [150, 55, 38, 'B'], [240, 55, 38, 'C']] : [[60, 60, 30, 'קטן'], [150, 60, 52, 'גדול']];
  if (count === 2) gears[1][0] = 60 + 30 + 52 - 4;
  for (const [x, y, r, label] of gears) {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', x);
    c.setAttribute('cy', y);
    c.setAttribute('r', r);
    c.setAttribute('class', 'ly-gear');
    const t = document.createElementNS(ns, 'text');
    t.setAttribute('x', x);
    t.setAttribute('y', y + 6);
    t.setAttribute('text-anchor', 'middle');
    t.textContent = label;
    svg.append(c, t);
  }
  const arrow = document.createElementNS(ns, 'text');
  arrow.setAttribute('x', gears[0][0] - gears[0][2] + 4);
  arrow.setAttribute('y', 18);
  arrow.setAttribute('class', 'ly-arrow');
  arrow.textContent = '↻';
  svg.append(arrow);
  return svg;
}

/** The women's online screening: 6 questions in a browser window, one timer. Resolves to { score, answered }. */
export function onlineTest(ui, questions, seconds = 90) {
  return ui.panel('ly-online', (panel, close, cleanup) => {
    const bar = el('div', 'ly-url', 'mitgaisim · מיון מקוון ללוחמות ימיות');
    const body = el('div', 'ly-online-body');
    const time = el('p', 'note ly-time');
    panel.append(bar, body, time);
    let i = 0;
    let total = 0;
    let done = false;
    let left = seconds;
    let buttons = [];
    const finish = () => {
      if (done) return;
      done = true;
      close({ score: total / questions.length, answered: i });
    };
    const show = () => {
      body.innerHTML = '';
      if (i >= questions.length) return finish();
      const item = questions[i];
      body.append(el('p', 'eyebrow', `שאלה ${i + 1} מתוך ${questions.length} · ${item.kind}`), el('h2', '', item.q));
      if (item.gears) body.append(gearsSvg(item.gears));
      const grid = el('div', 'bag-grid ly-one');
      buttons = shuffle(item.choices).map((choice, k) => {
        const b = button('', 'bag-item');
        b.append(el('span', 'ly-num', String(k + 1)), el('span', '', choice.text));
        mark(b, choice.score === 1);
        b.addEventListener('click', () => {
          click();
          total += choice.score;
          i++;
          show();
        });
        grid.append(b);
        return b;
      });
      body.append(grid);
    };
    show();
    numberKeys(cleanup, () => buttons);
    time.textContent = `זמן: ${left} שנ׳`;
    cleanup(
      every(250, (dt) => {
        left -= dt;
        time.textContent = `זמן: ${Math.max(0, Math.ceil(left))} שנ׳ · הטיימר של המשחק`;
        if (left <= 0) finish();
      }),
    );
  });
}

// ---------- Knots ----------

function knotCard(knot) {
  const card = el('div', 'ly-knot');
  card.append(el('h3', '', `🪢 ${knot.name}`), el('p', 'ly-use', knot.use));
  const ol = el('ol', '');
  for (const s of knot.steps) ol.append(el('li', '', s));
  card.append(ol);
  return card;
}

/** The knot sheet after lunch: four knots to learn in the time there is. */
export function knotLesson(ui, knots, seconds = 60) {
  return ui.panel('ly-lesson', (panel, close, cleanup) => {
    panel.append(
      el('p', 'eyebrow', 'יום א׳ · אחרי ארוחת הצהריים · חבל ודף לכל אחד'),
      el('h2', '', 'ארבעה קשרים'),
      el('p', '', 'הקשרים יחזרו במשימות, בסדר אחר. במשחק לומדים מהדף, ובמשימה בוחרים את הצעדים לפי הסדר.'),
    );
    const grid = el('div', 'ly-knots');
    for (const k of knots) grid.append(knotCard(k));
    const time = el('p', 'note');
    const ok = button('למדתי');
    ok.addEventListener('click', () => close());
    panel.append(grid, time, actions(ok));
    let left = seconds;
    cleanup(
      every(250, (dt) => {
        left -= dt;
        time.textContent = `הדף נלקח בעוד ${Math.max(0, Math.ceil(left))} שנ׳`;
        if (left <= 0) close();
      }),
    );
    ok.focus();
  });
}

/**
 * Tie one knot by picking its steps in order. Calls onStep(ok) for every press and onDone(mistakes) at the end
 * (or after two mistakes, with failed = true). Returns the buttons for the number keys.
 */
function tieKnot(container, knot, { onStep, onDone, maxMistakes = 2 }) {
  container.innerHTML = '';
  const tied = el('ol', 'ly-tied');
  const grid = el('div', 'bag-grid ly-one');
  container.append(tied, grid);
  let next = 0;
  let mistakes = 0;
  let over = false;
  const order = shuffle(knot.steps.map((text, idx) => ({ text, idx })));
  const buttons = order.map(({ text, idx }, k) => {
    const b = button('', 'bag-item ly-step');
    b.append(el('span', 'ly-num', String(k + 1)), el('span', '', text));
    b.dataset.idx = String(idx);
    if (DEV) b.dataset.order = String(idx);
    b.addEventListener('click', () => {
      if (over || b.disabled) return;
      if (idx === next) {
        click();
        b.disabled = true;
        b.classList.add('packed');
        tied.append(el('li', '', text));
        next++;
        onStep?.(true);
        if (next >= knot.steps.length) {
          over = true;
          onDone(mistakes, false);
        }
      } else {
        fx.bad();
        mistakes++;
        b.classList.remove('wrong');
        void b.offsetWidth;
        b.classList.add('wrong');
        onStep?.(false);
        if (mistakes >= maxMistakes) {
          over = true;
          onDone(mistakes, true);
        }
      }
    });
    grid.append(b);
    return b;
  });
  return buttons;
}

/**
 * "המעגל הבוער": a bucket in the middle of a circle you may not enter. Every round another knot pulls it a step out.
 * Two wrong steps and the bucket falls back. One round a teammate gets stuck: help (team) or go on alone (time).
 * Resolves to { accuracy, rounds, dropped, perfect, helped }.
 */
export function burningCircle(ui, { knots, stuckName = 'שחר', seconds = 90 }) {
  return ui.panel('ly-circle', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'משימת צוות 1 · עדות: "הוצאת דלי ממרכז מעגל בוער, בקשר אחר בכל פעם"'), el('h2', '', 'המעגל הבוער'));
    const ring = el('div', 'ly-ring');
    const bucket = el('div', 'ly-bucket', '🪣');
    ring.append(bucket);
    for (let k = 0; k < 4; k++) ring.append(el('i', `ly-rope r${k}`));
    const status = el('p', 'ly-status');
    const work = el('div', 'ly-work');
    const time = el('p', 'note');
    panel.append(ring, status, work, time, keyHint('מקשים 1–4: הצעד הבא בקשר.'));
    const order = shuffle(knots);
    const stuckRound = 1 + Math.floor(Math.random() * 2);
    let round = 0;
    let good = 0;
    let bad = 0;
    let dropped = 0;
    let helped = null;
    let left = seconds;
    let done = false;
    let buttons = [];
    let paused = 0;
    const finish = () => {
      if (done) return;
      done = true;
      close({ accuracy: good / Math.max(1, good + bad * 1.5), rounds: round, dropped, perfect: bad === 0 && dropped === 0 && round >= order.length, helped });
    };
    const startRound = () => {
      if (round >= order.length) {
        status.textContent = 'הדלי בחוץ!';
        fx.done();
        setTimeout(finish, 700);
        return;
      }
      const knot = order[round];
      if (round === stuckRound && helped === null) {
        status.textContent = `${stuckName} נתקע/ה בצעדים של ה${knot.name}. החבל רפוי, והדלי נוטה לצד הזה.`;
        work.innerHTML = '';
        const help = button(`לעצור ולהראות ל${stuckName} לאט (עולה זמן)`, 'bag-item');
        const alone = button('להמשיך לבד ולמשוך חזק יותר', 'bag-item');
        mark(help, true);
        const grid = el('div', 'bag-grid ly-one');
        grid.append(help, alone);
        work.append(grid);
        buttons = [help, alone];
        help.addEventListener('click', () => {
          click();
          helped = true;
          paused = 4;
          status.textContent = `מראים ל${stuckName}: "הארנב יוצא מהבור, מקיף את העץ, וחוזר לבור." ${stuckName} מצליח/ה.`;
          work.innerHTML = '';
          buttons = [];
          setTimeout(startRound, 1400);
        });
        alone.addEventListener('click', () => {
          click();
          helped = false;
          status.textContent = `${stuckName} נשאר/ה מאחור. הדלי זז, אבל המגבש רושם משהו.`;
          setTimeout(startRound, 700);
        });
        return;
      }
      status.textContent = `סבב ${round + 1} מתוך ${order.length} · ${knot.name}: בחרו את הצעדים לפי הסדר`;
      buttons = tieKnot(work, knot, {
        onStep: (ok) => {
          if (ok) good++;
          else {
            bad++;
            bucket.classList.remove('shake');
            void bucket.offsetWidth;
            bucket.classList.add('shake');
          }
        },
        onDone: (mistakes, failed) => {
          if (failed) {
            dropped++;
            status.textContent = 'הדלי נפל בחזרה למרכז. ממשיכים לקשר הבא.';
          } else status.textContent = `✓ ${knot.name}. הדלי זז החוצה.`;
          round++;
          bucket.style.setProperty('--out', String(round - dropped));
          buttons = [];
          setTimeout(startRound, 800);
        },
      });
    };
    startRound();
    numberKeys(cleanup, () => buttons);
    cleanup(
      every(250, (dt) => {
        if (paused > 0) {
          paused -= dt;
          return;
        }
        left -= dt;
        time.textContent = `זמן: ${Math.max(0, Math.ceil(left))} שנ׳ (של המשחק)`;
        if (left <= 0) finish();
      }),
    );
  });
}

// ---------- The raft ----------

/**
 * Keep the raft level while the waves rock it (← / → or the buttons), and pass the bucket hand to hand when called,
 * only while it is level. Resolves to { score, level: share of time level, passed, dropped }.
 */
export function raftTask(ui, seconds = 30) {
  return ui.panel('ly-raft', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'משימת צוות 2 · רפסודה'), el('h2', '', 'לשמור על הרפסודה ישרה'));
    const sea = el('div', 'ly-sea');
    const raft = el('div', 'ly-raftbody', '🧍🧍🪣🧍🧍');
    sea.append(raft);
    const meter = el('div', 'ly-meter');
    const zone = el('i', 'ly-zone');
    const needle = el('b', 'ly-needle');
    meter.append(zone, needle);
    const call = el('p', 'ly-status', '');
    const left = button('⟵ משקל שמאלה', 'button secondary');
    const right = button('משקל ימינה ⟶', 'button secondary');
    const pass = button('להעביר את הדלי');
    pass.disabled = true;
    panel.append(sea, meter, call, actions(right, pass, left), keyHint('חיצים ← → (או A / D): להעביר משקל. רווח: להעביר את הדלי, רק כשהמחוג בירוק.'));
    let tilt = 0;
    let t = 0;
    let inZone = 0;
    let calls = 0;
    let passed = 0;
    let dropped = 0;
    let callLeft = 0;
    let nextCall = 4;
    let finished = false;
    const shift = (d) => {
      tilt = clamp(tilt + d, -1, 1);
      click();
    };
    const doPass = () => {
      if (callLeft <= 0) return;
      callLeft = 0;
      pass.disabled = true;
      panel.dataset.call = '0';
      if (Math.abs(tilt) < 0.35) {
        passed++;
        fx.ok();
        call.textContent = '✓ הדלי עבר יד ליד.';
      } else {
        dropped++;
        fx.splash();
        call.textContent = 'הרפסודה נטתה והדלי נפל למים.';
      }
    };
    // In the RTL layout "left" is the screen's left.
    left.addEventListener('click', () => shift(-0.16));
    right.addEventListener('click', () => shift(0.16));
    pass.addEventListener('click', doPass);
    const onKey = (e) => {
      if (e.repeat && e.code === 'Space') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') shift(-0.16);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') shift(0.16);
      else if (e.code === 'Space') doPass();
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    cleanup(() => document.removeEventListener('keydown', onKey));
    cleanup(
      every(100, (dt) => {
        if (finished) return;
        t += dt;
        // The waves: a slow swell and gusts (the game's own).
        tilt = clamp(tilt + (Math.sin(t * 0.9) * 0.22 + Math.sin(t * 2.3 + 1) * 0.12 + (Math.random() - 0.5) * 0.25) * dt, -1, 1);
        if (Math.abs(tilt) < 0.35) inZone += dt;
        raft.style.transform = `rotate(${tilt * 22}deg)`;
        needle.style.insetInlineStart = `${50 - tilt * 48}%`;
        panel.dataset.tilt = tilt.toFixed(2);
        if (callLeft > 0) {
          callLeft -= dt;
          if (callLeft <= 0) {
            dropped++;
            pass.disabled = true;
            panel.dataset.call = '0';
            call.textContent = 'לא העברת בזמן. הדלי נפל.';
          }
        } else if (t >= nextCall) {
          calls++;
          nextCall = t + 5 + Math.random() * 2;
          callLeft = 3;
          pass.disabled = false;
          panel.dataset.call = '1';
          call.textContent = '"תעביר את הדלי!" (רק כשהמחוג בירוק)';
          tone(660, 0.12, { volume: 0.12 });
        }
        if (t >= seconds) {
          finished = true;
          const level = inZone / seconds;
          close({ score: clamp(0.6 * level + 0.4 * (passed / Math.max(1, calls))), level, passed, dropped });
        }
      }),
    );
  });
}

// ---------- Evening ----------

/** Rank five roles on a ship from an information sheet. No right answer; letting a teammate explain counts. */
export function rankRoles(ui, { roles, mate }) {
  return ui.panel('ly-rank', (panel, close, cleanup) => {
    panel.append(
      el('p', 'eyebrow', 'יום א׳ · ערב · עדות: "משימת דירוג של תפקידים לפי דף מידע"'),
      el('h2', '', 'דרגו את התפקידים על הספינה'),
      el('p', '', 'מהחשוב ביותר לפחות חשוב, לדעת הצוות. אין תשובה נכונה. דף המידע והתפקידים כלליים ושל המשחק.'),
    );
    const grid = el('div', 'bag-grid ly-one');
    const order = [];
    let explained = false;
    const list = roles.map((role, k) => {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', '', role.label));
      b.addEventListener('click', () => {
        click();
        const at = order.indexOf(role.id);
        if (at >= 0) order.splice(at, 1);
        else order.push(role.id);
        list.forEach((x, j) => {
          const n = order.indexOf(roles[j].id);
          x.classList.toggle('packed', n >= 0);
          x.querySelector('.check').textContent = n >= 0 ? String(n + 1) : '';
        });
        send.disabled = order.length < roles.length;
      });
      grid.append(b);
      return b;
    });
    const say = el('p', 'ly-status', '');
    const ask = button(`לתת ל${mate} לנמק לפני ששולחים`, 'button secondary');
    ask.addEventListener('click', () => {
      click();
      explained = true;
      ask.disabled = true;
      say.textContent = `${mate}: "אני שם את צוות הנזקים גבוה. אם יש הצפה, אף אחד אחר לא עובד." עוד שני חברים מוסיפים משהו.`;
    });
    const send = button('שליחה');
    send.disabled = true;
    send.addEventListener('click', () => close({ order: [...order], explained }));
    panel.append(grid, say, actions(send, ask));
    numberKeys(cleanup, () => list);
  });
}

/** The study sheet: a few pages to read before lights out. */
export function studySheet(ui, sheet, seconds = 50, eyebrow = 'לפני כיבוי אורות · לומדים כמחלקה') {
  return ui.panel('ly-study', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', eyebrow), el('h2', '', sheet.title));
    for (const [title, text] of sheet.pages) panel.append(el('h3', 'ly-h3', title), el('p', '', text));
    const time = el('p', 'note');
    const done = button('סגרתי את הדף');
    done.addEventListener('click', () => close());
    panel.append(el('p', 'note', 'הניסוח של הדף נכתב בשביל המשחק. על החומר יהיה מבחן.'), time, actions(done));
    let left = seconds;
    cleanup(
      every(250, (dt) => {
        left -= dt;
        time.textContent = `כיבוי אורות בעוד ${Math.max(0, Math.ceil(left))} שנ׳`;
        if (left <= 0) close();
      }),
    );
  });
}

// ---------- Day 2: the sea ----------

/**
 * The swim with a life vest: shore → boat → boat → shore. Strokes alternate (← and →). A teammate falls behind
 * on the way: go back to him or swim on. Resolves to { score, time, helped }.
 */
export function swim(ui, { mate = 'שחר' } = {}) {
  return ui.panel('ly-swim', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'יום ב׳ · משימת הים · עדות: "שוחים עם אפוד הצלה בין סירות"'), el('h2', '', 'חוף ← סירה ← סירה ← חוף'));
    const lane = el('div', 'ly-lane');
    const me = el('b', 'ly-swimmer', '🏊');
    lane.append(el('span', 'ly-mark m0', '🏖️'), el('span', 'ly-mark m1', '🚤'), el('span', 'ly-mark m2', '🚤'), el('span', 'ly-mark m3', '🏖️'), me);
    const status = el('p', 'ly-status', 'יד אחרי יד: שמאל, ימין, שמאל… אותה יד פעמיים מתיזה ולא מקדמת.');
    const leftArm = button('⟵ יד שמאל', 'button secondary');
    const rightArm = button('יד ימין ⟶', 'button secondary');
    const choice = el('div', 'bag-grid ly-one');
    panel.append(lane, status, choice, actions(rightArm, leftArm), keyHint('חיצים ← → (או A / D) לסירוגין.'));
    let pos = 0;
    let last = null;
    let t = 0;
    let helped = null;
    let wait = 0;
    let over = false;
    const stroke = (side) => {
      if (over || wait > 0 || choice.childElementCount) return;
      if (side === last) {
        pos = Math.max(0, pos - 0.004);
        fx.splash();
      } else {
        pos += 0.028;
        tone(side === 'l' ? 300 : 340, 0.05, { volume: 0.05 });
      }
      last = side;
      panel.dataset.last = side;
      if (pos >= 0.42 && helped === null) {
        status.textContent = `${mate} נשאר/ה מאחור ובולע/ת מים. האפוד מחזיק, אבל יש לחץ.`;
        const back = button(`לחזור ל${mate} ולשחות לידו עד הסירה`, 'bag-item');
        const on = button('להמשיך לסירה הבאה', 'bag-item');
        mark(back, true);
        back.addEventListener('click', () => {
          click();
          helped = true;
          wait = 3;
          choice.innerHTML = '';
          status.textContent = `שוחים יחד. ${mate} נרגע/ת. המגבש בסירה מסתכל.`;
        });
        on.addEventListener('click', () => {
          click();
          helped = false;
          choice.innerHTML = '';
          status.textContent = `ממשיכים. מישהו אחר חוזר ל${mate}.`;
        });
        choice.append(back, on);
      }
      if (pos >= 1) {
        over = true;
        fx.done();
        setTimeout(() => close({ score: clamp(1 - (t - 14) / 40), time: t, helped: Boolean(helped) }), 600);
      }
    };
    leftArm.addEventListener('click', () => stroke('l'));
    rightArm.addEventListener('click', () => stroke('r'));
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stroke('l');
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') stroke('r');
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    cleanup(() => document.removeEventListener('keydown', onKey));
    numberKeys(cleanup, () => [...choice.querySelectorAll('button')]);
    cleanup(
      every(100, (dt) => {
        if (over) return;
        t += dt;
        if (wait > 0) {
          wait -= dt;
          pos += dt * 0.012;
        }
        // A wave now and then pushes back a little.
        if (Math.random() < dt * 0.25) pos = Math.max(0, pos - 0.015);
        me.style.insetInlineStart = `calc(${4 + pos * 88}% - 14px)`;
        if (t > 75) {
          over = true;
          close({ score: 0.2, time: t, helped: Boolean(helped) });
        }
      }),
    );
  });
}

/**
 * Six minutes to change into a dry uniform (the account). The game clock runs 6 times faster. Wearing something
 * before what has to be under it costs time. Resolves to { score, inTime, left (game seconds), errors }.
 */
export function dryChange(ui, { items, spareShoes = true }) {
  return ui.panel('ly-change', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'יום ב׳ · חוזרים במדים רטובים · עדות: "6 דקות, כולל גרביים ונעליים"'), el('h2', '', 'מדים יבשים ב־6:00'));
    const clock = el('div', 'ly-clock', '6:00');
    const worn = el('div', 'ly-worn');
    const status = el('p', 'ly-status', 'לחצו על הפריטים בסדר שבו לובשים אותם.');
    const grid = el('div', 'bag-grid');
    panel.append(clock, worn, status, grid, keyHint('מקשים 1–7. השעון של המשחק רץ פי 6.'));
    const fmt = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
    const on = new Set();
    let left = 360;
    let errors = 0;
    let over = false;
    const finish = (inTime) => {
      if (over) return;
      over = true;
      const score = inTime ? clamp(0.6 + 0.4 * (left / 360) - 0.06 * errors) : 0.2;
      if (inTime) fx.done();
      else fx.fail();
      status.textContent = inTime ? `סיימת עם ${fmt(left)} על השעון.` : 'הזמן נגמר. "כל הצוות, לקידור!" (העונש של המשחק)';
      setTimeout(() => close({ score, inTime, left: Math.max(0, left), errors }), 1200);
    };
    const list = shuffle(items).map((item, k) => {
      const wet = item.id === 'shoes' && !spareShoes;
      const b = button('', 'bag-item');
      b.append(el('span', 'ly-num', String(k + 1)), el('span', 'ly-icon', item.icon), el('span', '', wet ? 'נעליים רטובות (אין זוג שני)' : item.label));
      b.dataset.id = item.id;
      if (DEV) b.dataset.after = item.after ?? '';
      b.addEventListener('click', () => {
        if (over || on.has(item.id)) return;
        if (item.after && !on.has(item.after)) {
          errors++;
          left -= 20;
          fx.bad();
          status.textContent = `${item.why} (‎−20 שנ׳)`;
          b.classList.remove('wrong');
          void b.offsetWidth;
          b.classList.add('wrong');
          return;
        }
        click();
        on.add(item.id);
        if (wet) {
          left -= 30;
          status.textContent = 'נעליים רטובות נכנסות לאט (‎−30 שנ׳). בגלל זה ברשימה הרשמית יש שני זוגות.';
        }
        b.disabled = true;
        b.classList.add('packed');
        worn.append(el('span', '', item.icon));
        if (on.size === items.length) finish(left > 0);
      });
      grid.append(b);
      return b;
    });
    numberKeys(cleanup, () => list);
    cleanup(
      every(100, (dt) => {
        if (over) return;
        left -= dt * 6;
        clock.textContent = fmt(left);
        clock.classList.toggle('low', left < 60);
        if (left <= 0) finish(false);
      }),
    );
  });
}

/**
 * The ladder of lashed planks, against the clock: first how the team splits the work, then a knot for every rung.
 * Resolves to { score, plan, accuracy }.
 */
export function ladder(ui, { rungs, knots, seconds = 60 }) {
  return ui.panel('ly-ladder', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'משימת צוות · עדות: "סולם מקרשים קשורים על זמן"'), el('h2', '', 'סולם מקרשים'));
    const status = el('p', 'ly-status', 'ארבעה קרשים, חבלים, ושלושה שלבים לקשור. איך מתחלקים?');
    const work = el('div', 'ly-work');
    const time = el('p', 'note');
    panel.append(status, work, time);
    let plan = null;
    let r = 0;
    let good = 0;
    let bad = 0;
    let left = seconds;
    let over = false;
    let buttons = [];
    const finish = () => {
      if (over) return;
      over = true;
      const accuracy = good / Math.max(1, good + bad * 1.5);
      const done = r / rungs.length;
      close({ score: clamp(0.45 * (plan ?? 0.2) + 0.55 * accuracy * done), plan: plan ?? 0.2, accuracy });
    };
    const plans = [
      { text: 'שניים מחזיקים את הקרשים, שניים קושרים, ואני בודק/ת כל קשר', v: 1 },
      { text: 'כל אחד קושר שלב משלו, מהר', v: 0.5 },
      { text: 'מחכה שמישהו אחר יחליט', v: 0.2 },
    ];
    const grid = el('div', 'bag-grid ly-one');
    buttons = shuffle(plans).map((p) => {
      const b = button(p.text, 'bag-item');
      mark(b, p.v === 1);
      b.addEventListener('click', () => {
        click();
        plan = p.v;
        nextRung();
      });
      grid.append(b);
      return b;
    });
    work.append(grid);
    const nextRung = () => {
      if (r >= rungs.length) {
        status.textContent = 'הסולם עומד. מטפסים עליו אחד־אחד, והוא מחזיק.';
        fx.done();
        setTimeout(finish, 900);
        return;
      }
      const rung = rungs[r];
      const knot = knots.find((k) => k.id === rung.knot);
      status.textContent = `${rung.rung}: ${rung.text} (${knot.name})`;
      buttons = tieKnot(work, knot, {
        onStep: (ok) => (ok ? good++ : bad++),
        onDone: () => {
          r++;
          buttons = [];
          setTimeout(nextRung, 500);
        },
      });
    };
    numberKeys(cleanup, () => buttons);
    cleanup(
      every(250, (dt) => {
        left -= dt;
        time.textContent = `זמן: ${Math.max(0, Math.ceil(left))} שנ׳ (של המשחק)`;
        if (left <= 0) finish();
      }),
    );
  });
}

/** A multiple-choice test. A wrong pick with a note shows the note. Resolves to the share right (0..1). */
export function quiz(ui, { eyebrow, questions, seconds = null }) {
  return ui.panel('ly-quiz', (panel, close, cleanup) => {
    let right = 0;
    let i = 0;
    let done = false;
    let buttons = [];
    const body = el('div', '');
    const time = el('p', 'note');
    panel.append(body, time);
    const finish = () => {
      if (done) return;
      done = true;
      close(right / questions.length);
    };
    const show = () => {
      body.innerHTML = '';
      if (i >= questions.length) return finish();
      const item = questions[i];
      body.append(el('p', 'eyebrow', `${eyebrow} · שאלה ${i + 1} מתוך ${questions.length}`), el('h2', '', item.q));
      const grid = el('div', 'bag-grid ly-one');
      buttons = shuffle(item.choices.map((text, j) => ({ text, j }))).map(({ text, j }, k) => {
        const b = button('', 'bag-item');
        b.append(el('span', 'ly-num', String(k + 1)), el('span', '', text));
        mark(b, j === item.answer);
        b.addEventListener('click', () => {
          click();
          if (j === item.answer) right++;
          i++;
          const note = item.notes?.[j];
          if (note) {
            body.innerHTML = '';
            const ok = button('המשך');
            ok.addEventListener('click', show);
            body.append(el('p', 'eyebrow', 'הערה'), el('p', 'ly-note', note), actions(ok));
            buttons = [ok];
          } else show();
        });
        grid.append(b);
        return b;
      });
      body.append(grid);
    };
    show();
    numberKeys(cleanup, () => buttons);
    if (seconds) {
      let left = seconds;
      cleanup(
        every(250, (dt) => {
          left -= dt;
          time.textContent = `זמן למבחן: ${Math.max(0, Math.ceil(left))} שנ׳ (של המשחק)`;
          if (left <= 0) finish();
        }),
      );
    }
  });
}

// ---------- The flood room ----------

/**
 * A wall with eight holes. After the code word water bursts from them one after another. Click a hole once for a
 * wooden wedge (it still drips) and again to tie it with rope (sealed). Two teammates seal holes too, better once
 * you split the wall between them. Stop it before the water reaches the line.
 * Resolves to { score, orders, sealed, peak, flooded }.
 */
export function floodRoom(ui, { mates = ['נועם', 'עדן'], seconds = 50 } = {}) {
  return ui.panel('ly-flood', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'משימת צוות 4 · חדר ההצפה · מילת הקוד: "סער!" (של המשחק)'), el('h2', '', 'לסתום את הקיר'));
    const room = el('div', 'ly-room');
    const water = el('div', 'ly-water');
    const line = el('div', 'ly-line', 'קו הסכנה');
    const wall = el('div', 'ly-wall');
    room.append(water, line, wall);
    const status = el('p', 'ly-status', 'לחיצה אחת: טריז עץ (עדיין מטפטף). לחיצה שנייה: קושרים בחבל (סגור).');
    const orderBtn = button(`לחלק את הקיר: "${mates[0]} ימין! ${mates[1]} שמאל!"`, 'button secondary');
    mark(orderBtn, true);
    panel.append(room, status, actions(orderBtn), keyHint('מקשים 1–8: חור. רווח: לחלק את הקיר בין החברים.'));
    const holes = Array.from({ length: 8 }, (_, i) => {
      const b = button('', 'ly-hole');
      b.append(el('span', 'ly-num', String(i + 1)));
      b.dataset.state = 'dry';
      b.dataset.side = i % 4 < 2 ? 'right' : 'left';
      b.addEventListener('click', () => act(i, true));
      wall.append(b);
      return { b, state: 'dry', side: b.dataset.side, opensAt: 0 };
    });
    shuffle(holes).forEach((h, k) => {
      h.opensAt = 1 + k * 2.4;
    });
    let level = 0;
    let peak = 0;
    let t = 0;
    let orders = false;
    let over = false;
    const mateClock = [1.5, 2.6];
    const set = (h, state) => {
      h.state = state;
      h.b.dataset.state = state;
    };
    function act(i, byPlayer) {
      const h = holes[i];
      if (over) return;
      if (h.state === 'leak') {
        set(h, 'wedge');
        if (byPlayer) click();
      } else if (h.state === 'wedge') {
        set(h, 'sealed');
        if (byPlayer) fx.ok();
      }
    }
    orderBtn.addEventListener('click', () => {
      if (orders) return;
      orders = true;
      orderBtn.disabled = true;
      click();
      status.textContent = `${mates[0]} על הימין, ${mates[1]} על השמאל. את/ה סוגר/ת מה שנשאר.`;
    });
    const onKey = (e) => {
      if (e.repeat) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 8) act(n - 1, true);
      else if (e.code === 'Space') orderBtn.click();
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    cleanup(() => document.removeEventListener('keydown', onKey));
    const finish = (flooded) => {
      if (over) return;
      over = true;
      const sealed = holes.filter((h) => h.state === 'sealed').length;
      if (flooded) fx.fail();
      else fx.done();
      status.textContent = flooded ? 'המים הגיעו לקו. המגבש עוצר את המשימה ופותח את הניקוז.' : '✓ הקיר סגור. המים נעצרו.';
      const score = flooded ? 0.15 + 0.03 * sealed : clamp(1 - Math.max(0, peak - 0.3) * 0.9);
      setTimeout(() => close({ score, orders, sealed, peak, flooded }), 1300);
    };
    cleanup(
      every(100, (dt) => {
        if (over) return;
        t += dt;
        for (const h of holes) if (h.state === 'dry' && t >= h.opensAt) {
          set(h, 'leak');
          tone(180, 0.2, { volume: 0.06 });
        }
        // The two teammates: slower without a plan, and sometimes both go for the same hole.
        mateClock.forEach((c, m) => {
          mateClock[m] -= dt;
          if (mateClock[m] > 0) return;
          mateClock[m] = orders ? 2.1 : 3.4 + Math.random() * 1.5;
          const side = m === 0 ? 'right' : 'left';
          const mine = holes.filter((h) => (h.state === 'leak' || h.state === 'wedge') && (!orders || h.side === side));
          if (!mine.length) return;
          if (!orders && Math.random() < 0.35) return;
          const h = mine.find((x) => x.state === 'leak') ?? mine[0];
          act(holes.indexOf(h), false);
        });
        const leaks = holes.filter((h) => h.state === 'leak').length;
        const drips = holes.filter((h) => h.state === 'wedge').length;
        level = clamp(level + dt * (0.016 * leaks + 0.004 * drips));
        peak = Math.max(peak, level);
        water.style.height = `${level * 100}%`;
        panel.dataset.level = level.toFixed(2);
        if (level >= 0.8) finish(true);
        else if (holes.every((h) => h.state === 'sealed')) finish(false);
        else if (t > seconds) finish(level >= 0.6);
      }),
    );
  });
}

// ---------- Sociometric ----------

const SOCIO = [
  { q: 'מי מהצוות היית רוצה לידך בחדר הצפה אמיתי?', score: { leader: 1, helper: 1, stuck: 0.6, loud: 0.3 } },
  { q: 'מי עזר הכי הרבה לאחרים בגיבוש?', score: { helper: 1, leader: 0.8, stuck: 0.4, loud: 0.2 } },
];
/** Two questions about the squad (the game's questions). Resolves to 0..1: how fairly you judged what you saw. */
export function sociometric(ui, teammates) {
  const names = teammates.map((t) => t.info);
  return ui.panel('ly-socio', (panel, close, cleanup) => {
    const answers = [];
    let buttons = [];
    const show = (i) => {
      panel.innerHTML = '';
      panel.append(el('p', 'eyebrow', `שאלון סוציומטרי · שאלה ${i + 1} מתוך ${SOCIO.length}`), el('h2', '', SOCIO[i].q), el('p', '', 'עדות: בסוף ממלאים שאלון סוציומטרי. השאלות כאן של המשחק. ענו לפי מה שראיתם.'));
      const grid = el('div', 'bag-grid ly-one');
      buttons = names.map((info, k) => {
        const b = button('', 'bag-item');
        b.append(el('span', 'ly-num', String(k + 1)), el('span', '', info.note ? `${info.name} · ${info.note}` : info.name));
        mark(b, (SOCIO[i].score[info.trait] ?? 0) >= 1);
        b.addEventListener('click', () => {
          click();
          answers.push(SOCIO[i].score[info.trait] ?? 0.5);
          if (i + 1 < SOCIO.length) show(i + 1);
          else close(answers.reduce((a, b2) => a + b2, 0) / answers.length);
        });
        grid.append(b);
        return b;
      });
      panel.append(grid);
    };
    show(0);
    numberKeys(cleanup, () => buttons);
  });
}

// ---------- The Snapir / Yaltam gibbush ----------

/** Hold your breath: hold the button (or Space) until the bar is full. Two tries. Resolves to 0..1. */
export function breathHold(ui, seconds = 8) {
  return ui.panel('ly-breath', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'גיבוש סנפיר/ילת״ם · אתר הכנה: "עצירת נשימה"'), el('h2', '', 'עצירת נשימה'));
    const bar = el('div', 'nv-bar breath ly-bar');
    const fill = el('i');
    bar.append(el('span', '', 'אוויר'), fill);
    const status = el('p', 'ly-status', `להחזיק את הכפתור (או רווח) ${seconds} שניות, בלי לשחרר. שני ניסיונות.`);
    const hold = button('להחזיק נשימה');
    hold.classList.add('ly-hold');
    panel.append(bar, status, actions(hold), keyHint('רווח: להחזיק ולשחרר.'));
    let holding = false;
    let held = 0;
    let best = 0;
    let tries = 0;
    let over = false;
    const start = () => {
      if (over || holding) return;
      holding = true;
      held = 0;
      hold.classList.add('on');
    };
    const stop = () => {
      if (!holding || over) return;
      holding = false;
      hold.classList.remove('on');
      tries++;
      best = Math.max(best, held / seconds);
      if (best >= 1 || tries >= 2) end();
      else status.textContent = `שחררת אחרי ${held.toFixed(1)} שנ׳. עוד ניסיון אחד.`;
    };
    const end = () => {
      over = true;
      status.textContent = best >= 1 ? '✓ עצרת עד הסוף.' : `הכי טוב: ${(best * seconds).toFixed(1)} שנ׳.`;
      setTimeout(() => close(clamp(best)), 800);
    };
    hold.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      start();
    });
    hold.addEventListener('pointerup', stop);
    hold.addEventListener('pointerleave', stop);
    hold.addEventListener('pointercancel', stop);
    const down = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) start();
    };
    const up = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      stop();
    };
    document.addEventListener('keydown', down);
    document.addEventListener('keyup', up);
    cleanup(() => {
      document.removeEventListener('keydown', down);
      document.removeEventListener('keyup', up);
    });
    cleanup(
      every(100, (dt) => {
        if (over) return;
        if (holding) {
          held += dt;
          if (held >= seconds) {
            held = seconds;
            stop();
          }
        }
        fill.style.transform = `scaleX(${holding ? 1 - held / seconds : 1})`;
      }),
    );
  });
}

/**
 * The blacked-out mask: untie a bowline under water by feel, before the air runs out. The screen is dark; a short
 * tone (and a vibration on phones) marks each new feel. Resolves to { score, done }.
 */
export function blindKnot(ui, steps, air = 16) {
  return ui.panel('ly-blind', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'משימה 5 · מסכה מושחרת · אתר הכנה: "התרת קשר מתחת למים"'), el('h2', '', 'לא רואים כלום'));
    const bar = el('div', 'nv-bar breath ly-bar');
    const fill = el('i');
    bar.append(el('span', '', 'אוויר'), fill);
    const feel = el('p', 'ly-feel');
    const grid = el('div', 'bag-grid ly-one');
    panel.append(bar, feel, grid, keyHint('מקשים 1–3. כל טעות עולה אוויר.'));
    let i = 0;
    let left = air;
    let mistakes = 0;
    let over = false;
    let buttons = [];
    const finish = (done) => {
      if (over) return;
      over = true;
      feel.textContent = done ? 'החבל חופשי. עולים לנשום.' : 'נגמר האוויר. עולים, והקשר עדיין סגור.';
      if (done) fx.done();
      else fx.fail();
      setTimeout(() => close({ score: done ? clamp(0.55 + 0.45 * (left / air) - 0.1 * mistakes) : 0.15 * i, done }), 900);
    };
    const show = () => {
      if (i >= steps.length) return finish(true);
      const s = steps[i];
      feel.textContent = s.feel;
      tone(220 + i * 70, 0.18, { volume: 0.12 });
      navigator.vibrate?.(60);
      grid.innerHTML = '';
      buttons = shuffle(s.options.map((text, j) => ({ text, j }))).map(({ text, j }, k) => {
        const b = button('', 'bag-item');
        b.append(el('span', 'ly-num', String(k + 1)), el('span', '', text));
        mark(b, j === s.answer);
        b.addEventListener('click', () => {
          if (over) return;
          if (j === s.answer) {
            click();
            i++;
            show();
          } else {
            mistakes++;
            left -= 3;
            fx.bad();
            feel.textContent = `${s.feel} (לא זה. הקשר לא זז.)`;
          }
        });
        grid.append(b);
        return b;
      });
    };
    show();
    numberKeys(cleanup, () => buttons);
    cleanup(
      every(100, (dt) => {
        if (over) return;
        left -= dt;
        fill.style.transform = `scaleX(${clamp(left / air)})`;
        if (left <= 0) finish(false);
      }),
    );
  });
}

/** Put the steps of a job in order (the rubber boat). Resolves to 0..1 (fewer mistakes is better). */
export function orderSteps(ui, { eyebrow, title, steps }) {
  return ui.panel('ly-order', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', eyebrow), el('h2', '', title), el('p', '', 'לחצו על השלבים לפי הסדר.'));
    const knot = { steps };
    const work = el('div', 'ly-work');
    panel.append(work);
    let mistakes = 0;
    const buttons = tieKnot(work, knot, {
      maxMistakes: 99,
      onStep: (ok) => {
        if (!ok) mistakes++;
      },
      onDone: () => {
        fx.done();
        setTimeout(() => close(clamp(1 - 0.15 * mistakes)), 500);
      },
    });
    numberKeys(cleanup, () => buttons);
  });
}

/** The oral presentation, in short: pick the three true sentences out of six. Resolves to 0..1. */
export function oralPick(ui, statements) {
  return ui.panel('ly-oral', (panel, close, cleanup) => {
    panel.append(
      el('p', 'eyebrow', 'גיבוש סנפיר/ילת״ם · אתר הכנה: "מציגים את החומר בעל פה 2–3 דקות"'),
      el('h2', '', 'מה תגיד/י מול הצוות?'),
      el('p', '', 'בחרו שלושה משפטים נכונים מדף החומר. במשחק זה במקום ההצגה בעל פה.'),
    );
    const chosen = new Set();
    const grid = el('div', 'bag-grid ly-one');
    const list = shuffle(statements).map((s, k) => {
      const b = button('', 'bag-item');
      const check = el('span', 'check', '');
      b.append(check, el('span', '', s.text));
      mark(b, s.ok);
      b.addEventListener('click', () => {
        click();
        if (chosen.has(s)) chosen.delete(s);
        else if (chosen.size < 3) chosen.add(s);
        b.classList.toggle('packed', chosen.has(s));
        check.textContent = chosen.has(s) ? '✓' : '';
        go.disabled = chosen.size !== 3;
      });
      grid.append(b);
      return b;
    });
    const go = button('להציג');
    go.disabled = true;
    go.addEventListener('click', () => close([...chosen].filter((s) => s.ok).length / 3));
    panel.append(grid, actions(go));
    numberKeys(cleanup, () => list);
  });
}

// ---------- The opening card ----------

/** What the stage is and the keys. Resolves when the player starts. */
export function introPanel(ui) {
  return ui.panel('fact ly-intro', (panel, close, cleanup) => {
    panel.append(el('p', 'eyebrow', 'BEER PROJECT · חיל הים'), el('h2', '', 'גיבוש לוחם חוד ימי'));
    panel.append(el('p', '', 'שני ימים בבסיס ההדרכה של זרוע הים בחיפה: קשרים, רפסודה, ים, דף לימוד ומבחן, חדר הצפה, חתימה וראיון. לפי עדות, הכושר כאן הוא החלק הקל. הצוות, הים והלימוד מכריעים.'));
    const list = el('ul', '');
    const lines = [
      ['W A S D', 'הליכה בבסיס, ועכבר להסתכלות (בטלפון: ג׳ויסטיק וגרירה)'],
      ['E', 'פעולה ודיבור, או לחיצה על הכפתור "פעולה"'],
      ['1–9', 'בחירה בשיחות ובמשימות'],
      ['← →', 'איזון הרפסודה וחתירות בשחייה'],
      ['רווח', 'העברת הדלי, חלוקת הקיר בחדר ההצפה ועצירת נשימה'],
    ];
    for (const [k, text] of lines) {
      const li = el('li', '');
      li.append(el('kbd', '', k), ` ${text}`);
      list.append(li);
    }
    panel.append(list, el('p', 'note', 'כל עובדה במשחק מסומנת: רשמי, עדות, אתר הכנה או חדשות, עם תאריך. מה שלא פורסם מסומן "של המשחק".'));
    const go = button('מתחילים');
    go.addEventListener('click', () => close());
    panel.append(actions(go));
    const onKey = (e) => {
      if (e.code === 'Enter') {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', onKey);
    cleanup(() => document.removeEventListener('keydown', onKey));
    go.focus();
  });
}
