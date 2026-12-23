import { showScreen, el, button } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { person } from './people.js';
import { placementTest, PLACEMENT_NEED } from './placement.js';
import { spatialTest, drawStack, drawNet, drawShape } from './spatial.js';
import { CLAIMS, PHYSICS, PHYSICS_SCORE, DIAGNOSTICIAN, SPATIAL_PLACE, SPATIAL_LINE, engineeringSet, oddTable } from './content.js';
import { paperScreen, choose, mark, next, ribbon, rich, dev, wait, shuffle } from './screens.js';

// The rooms: the paper test of the second door, the Zoom conference (אלונים), the spatial test (בינה), the physics talk
// (גלקסיה) and the engineering day (סילון / ברקים). Every one of them plays differently, and all the tasks are the game's own.

const NS = 'http://www.w3.org/2000/svg';
/** Quick SVG from a string. */
function draw(viewBox, className, markup, label) {
  const node = document.createElementNS(NS, 'svg');
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('class', className);
  node.setAttribute('role', 'img');
  if (label) node.setAttribute('aria-label', label);
  node.innerHTML = markup;
  return node;
}
const seconds = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

// ---------- The second door: a short paper test ----------

/** 8 questions on paper, 3 minutes. Resolves to { right, score, passed, wrong: [questions] }. */
export function placementPaper(game, { attempt, date }) {
  return showScreen(game, 'at-screen at-exam-screen', async (root, close) => {
    const items = placementTest(attempt);
    const sheet = el('div', 'at-sheet-paper');
    const head = el('div', 'at-exam-head');
    const clock = el('b', 'at-exam-clock', '3:00');
    const calc = button('', 'at-calculator');
    calc.append(el('span', '', '🧮'), el('small', '', 'במבחן הזה אין'));
    calc.setAttribute('aria-label', 'מחשבון: במבחן הזה אין');
    calc.addEventListener('click', () => {
      fx.bad();
      calc.classList.remove('shake');
      void calc.offsetWidth;
      calc.classList.add('shake');
    });
    head.append(el('div', '', ''), clock, calc);
    head.firstChild.append(el('b', '', 'מבחן סיווג במתמטיקה · מקוצר'), el('small', '', `כיתה בטכניון · ${date}`));
    const body = el('div', 'at-exam-body');
    sheet.append(head, body);
    root.append(sheet);
    body.append(
      el('p', 'at-line', '8 שאלות ב־3 דקות. צריך 6 נכונות, שהן 75. כדאי דף וטיוטה.'),
      el('p', 'at-line', 'במציאות: 25 שאלות ב־3 שעות, בלי מחשבון ובלי דף נוסחאות (רשמי, נקרא 23.12.2026).'),
    );
    await next(body, 'להתחיל');

    let left = 180;
    let stop = null;
    const over = new Promise((r) => (stop = r));
    const timer = setInterval(() => {
      left--;
      clock.textContent = seconds(Math.max(0, left));
      clock.classList.toggle('low', left <= 30);
      if (left <= 0) stop('time');
    }, 1000);
    const wrong = [];
    let right = 0;
    const dots = el('div', 'at-dots');
    items.forEach(() => dots.append(el('i')));
    let timedOut = false;
    for (const [i, item] of items.entries()) {
      if (timedOut) {
        wrong.push(item);
        continue;
      }
      body.innerHTML = '';
      dots.children[i].className = 'now';
      body.append(dots, rich('p', 'at-exam-q', `${i + 1}. ${item.q}`));
      dev(item.options[item.answer]);
      const result = await Promise.race([choose(body, item.options, { className: item.long ? 'one' : 'two' }), over]);
      if (result === 'time') timedOut = true;
      const ok = result !== 'time' && result.index === item.answer;
      if (ok) right++;
      else wrong.push(item);
      dots.children[i].className = 'done'; // like in a real test: no hint about right or wrong until the end
    }
    clearInterval(timer);
    dev(null);
    // Leave no stray key handler of the last question behind.
    body.innerHTML = '';
    const score = Math.round((right / items.length) * 100);
    const passed = right >= PLACEMENT_NEED;
    body.append(el('p', 'at-line', timedOut ? 'הזמן נגמר. מניחים את העט.' : 'מוסרים את הדף.'));
    await next(body, 'לצאת, ולחכות למייל');
    body.append(
      el('p', 'at-line', 'כמה ימים אחר כך, במייל (רשמי: עד כ־10 ימים. אין ערעור):'),
      el('p', `at-big-number ${passed ? 'good' : 'bad'}`, String(score)),
      el('p', `at-verdict ${passed ? 'good' : 'bad'}`, `${right} מתוך 8 נכונות. ${passed ? 'צריך 75: עברת.' : 'צריך 75.'}`),
    );
    if (wrong.length) {
      const list = el('ul', 'at-why-list');
      for (const item of wrong) list.append(rich('li', '', `${item.q.length > 60 && item.long ? 'שלילת המשפט' : item.q} ← {${item.options[item.answer].replace(/[{}]/g, '')}}. ${item.why}`));
      const box = el('details', 'at-why');
      box.append(el('summary', '', `איך פותרים את ${wrong.length === 1 ? 'השאלה' : `${wrong.length} השאלות`} שפספסת`), list);
      body.append(box);
    }
    body.append(ribbon('הקיצור והזמן של המשחק.'));
    (passed ? fx.done : fx.fail)();
    await next(body);
    close({ right, score, passed });
  });
}

// ---------- אלונים: the Zoom conference ----------

const TILES = [['a', 'תמר'], ['b', 'עומר'], ['c', 'ליאור'], ['d', 'שירה'], ['e', 'נועם'], ['me', 'אני']];

/** The Zoom window: a strip of candidates, the shared screen and the bar at the bottom. */
function zoomWindow(root) {
  const win = el('div', 'at-zoom');
  const strip = el('div', 'at-tiles');
  for (const [look, name] of TILES) {
    const tile = el('div', `at-tile${look === 'me' ? ' me' : ''}`);
    tile.append(person(look), el('small', '', name));
    strip.append(tile);
  }
  const top = el('div', 'at-zoom-top');
  top.append(el('span', 'at-rec', '● כנס המבחנים של אלונים'), el('span', '', '148 משתתפים · של המשחק'));
  const share = el('div', 'at-share');
  const chat = el('p', 'at-chat');
  const bar = el('div', 'at-zoom-bar');
  for (const [icon, label] of [['🔇', 'מושתק/ת'], ['🎥', 'וידאו'], ['💬', 'צ׳אט'], ['✋', 'הרמת יד']]) {
    const b = el('span', '');
    b.append(el('i', '', icon), el('small', '', label));
    bar.append(b);
  }
  win.append(top, strip, share, chat, bar);
  root.append(win);
  return {
    share,
    say(name, text) {
      chat.innerHTML = '';
      chat.append(el('b', '', `${name}: `), text);
      [...strip.children].forEach((t) => t.classList.toggle('speaking', t.querySelector('small').textContent === name));
    },
  };
}

/** A bar chart whose axis can start at 90 or at 0. */
function accuracyChart() {
  const bars = [['השיטה הישנה', 92, '#8fa3bf'], ['השיטה החדשה', 94, '#2f9e6e']];
  const node = el('div', 'at-chart');
  const title = button('', 'at-spot at-chart-title');
  title.append(el('i', 'at-key', '1'), 'דיוק המודל, לפי שיטה');
  const axis = button('', 'at-spot at-chart-axis');
  axis.append(el('i', 'at-key', '2'), el('span', 'top', '95%'), el('span', 'bottom', '91%'));
  axis.setAttribute('aria-label', 'הציר: מ־91% עד 95%');
  const area = el('div', 'at-chart-area');
  const colors = button('', 'at-spot at-chart-legend');
  colors.append(el('i', 'at-key', '3'), 'הצבעים');
  const fills = bars.map(([name, value, color]) => {
    const col = el('div', 'at-chart-col');
    const fill = el('span', 'at-chart-fill');
    fill.style.background = color;
    fill.append(el('b', '', `${value}%`));
    col.append(fill, el('small', '', name));
    area.append(col);
    return [fill, value];
  });
  const source = button('', 'at-spot at-chart-source');
  source.append(el('i', 'at-key', '4'), 'מקור: 2,000 בדיקות, 2026');
  node.append(title, axis, area, colors, source);
  const set = (from, to) => {
    for (const [fill, value] of fills) fill.style.height = `${((value - from) / (to - from)) * 100}%`;
    axis.querySelector('.top').textContent = `${to}%`;
    axis.querySelector('.bottom').textContent = `${from}%`;
  };
  set(91, 95);
  return { node, spots: [title, axis, colors, source], set, area };
}

/** Resolves to { score 0..1, parts: [[name, value, ok]], missed: a task name or null }. */
export function zoomConference(game, { startAt = 0 } = {}) {
  return showScreen(game, 'at-screen at-zoom-screen', async (root, close) => {
    const zoom = zoomWindow(root);
    const { share } = zoom;
    fx.zoomJoin();
    const scores = [1, 1, 1];
    const task = (k, title, text) => {
      share.innerHTML = '';
      const head = el('div', 'at-task-head');
      head.append(el('b', '', `משימה ${k} מתוך 3 · ${title}`));
      const clock = el('span', 'at-task-clock');
      head.append(clock);
      share.append(head, el('p', 'at-task-q', text));
      return clock;
    };
    if (startAt < 1) {
      zoom.say('מנחה', 'שלום לכולם. משתפים מסך. עונים לבד, ומהר.');
      share.append(el('h2', 'at-title', 'כנס מבחנים'), el('p', 'at-task-q', 'שלוש משימות קצרות על נתונים. לכל אחת 45 שניות.'), el('p', 'at-ribbon', 'כנס המבחנים בזום אמיתי (רשמי, 21.12.2026). המשימות של המשחק.'));
      await next(share, 'מוכן/ה');
      // ---------- a. A chart that misleads ----------
      const clock = task(1, 'גרף', 'משהו בגרף הזה גורם להבדל להיראות ענק. לחצו עליו.');
      zoom.say('עומר', 'וואו, השיטה החדשה טובה פי שלושה!');
      const chart = accuracyChart();
      share.append(chart.node);
      const note = el('p', 'at-verdict');
      note.hidden = true;
      share.append(note);
      let tries = 0;
      dev('axis');
      scores[0] = await new Promise((resolve) => {
        let left = 45;
        const bar = el('div', 'at-timebar');
        const fill = el('i');
        bar.append(fill);
        clock.append(bar);
        const timer = setInterval(() => {
          left -= 0.1;
          fill.style.width = `${(left / 45) * 100}%`;
          bar.classList.toggle('low', left < 11);
          if (left <= 0) end(0);
        }, 100);
        const onKey = (e) => {
          const n = Number(e.key);
          if (!e.repeat && n >= 1 && n <= 4) chart.spots[n - 1].click();
        };
        document.addEventListener('keydown', onKey);
        const end = (score) => {
          clearInterval(timer);
          document.removeEventListener('keydown', onKey);
          chart.spots.forEach((s) => (s.disabled = true));
          resolve(score);
        };
        chart.spots.forEach((spot, k) =>
          spot.addEventListener('click', () => {
            if (k === 1) {
              fx.ok();
              spot.classList.add('good');
              return end(tries ? 0.5 : 1);
            }
            tries++;
            fx.bad();
            spot.classList.add('bad');
            spot.disabled = true;
            note.hidden = false;
            note.className = 'at-verdict bad';
            note.textContent = ['הכותרת אומרת בדיוק מה שמוצג.', '', 'הצבעים רק מפרידים בין השיטות.', 'מקור עם מספר בדיקות זה דווקא טוב.'][k] + ' נסו עוד פעם.';
            if (tries >= 2) end(0);
          }),
        );
        chart.area.addEventListener('click', () => {
          note.hidden = false;
          note.className = 'at-verdict';
          note.textContent = 'נכון, העמודות נראות רחוקות. אבל מה גורם לזה?';
        });
      });
      dev(null);
      chart.spots[1].classList.add('good');
      await wait(500);
      chart.set(0, 100);
      note.hidden = false;
      note.className = `at-verdict ${scores[0] ? 'good' : 'bad'}`;
      note.textContent = `${scores[0] ? 'נכון' : 'זה היה הציר'}: הוא התחיל ב־91% ולא באפס. מאפס רואים שההבדל הוא 2 נקודות האחוז.`;
      await next(share);
    }
    if (startAt < 2) {
      // ---------- b. One odd row ----------
      const { rows, odd, right } = oddTable();
      const clock = task(2, 'טבלה', 'בשורה אחת המהירות לא מתאימה למרחק ולזמן. לחצו עליה.');
      zoom.say('שירה', 'מהירות זה מרחק חלקי זמן, נכון?');
      const table = el('div', 'at-odd');
      const headRow = el('div', 'at-odd-row head');
      headRow.append(el('span', '', ''), el('span', '', 'מרחק (ק״מ)'), el('span', '', 'זמן (דקות)'), el('span', '', 'מהירות (קמ״ש)'));
      table.append(headRow);
      share.append(table);
      dev(String(odd));
      const result = await choose(
        table,
        rows.map((r) => {
          const node = el('span', 'at-odd-cells');
          node.append(el('span', '', String(r.km)), el('span', '', String(r.minutes)), el('span', '', String(r.speed)));
          return { node };
        }),
        { seconds: 45, className: 'rows', clock },
      );
      dev(null);
      scores[1] = result.index === odd ? 1 : 0;
      mark(result.buttons, result.index, odd);
      (scores[1] ? fx.ok : fx.bad)();
      const r = rows[odd];
      share.append(el('p', `at-verdict ${scores[1] ? 'good' : 'bad'}`, `${r.km} ק״מ ב־${r.minutes} דקות הם ${right} קמ״ש, ולא ${r.speed}.`));
      await next(share);
    }
    // ---------- c. Cause, or only a link ----------
    let good = 0;
    for (const [i, claim] of CLAIMS.entries()) {
      const clock = task(3, `סיבה או קשר · ${i + 1}/${CLAIMS.length}`, 'הנתונים נכונים. האם הם מוכיחים את המסקנה?');
      if (i === 0) zoom.say('ליאור', 'אז להזמין פחות כבאים?');
      if (i === 1) zoom.say('נועם', 'הגרלה, זה חשוב, לא?');
      if (i === 2) zoom.say('תמר', 'לא אכלתי כלום מהבוקר.');
      share.append(el('p', 'at-claim', claim.text));
      const options = ['מוכיחים סיבה', 'רק קשר'];
      const answer = claim.cause ? 0 : 1;
      dev(options[answer]);
      const { index, buttons } = await choose(share, options, { seconds: 20, className: 'two', clock });
      dev(null);
      const ok = index === answer;
      if (ok) good++;
      mark(buttons, index, answer);
      (ok ? fx.ok : fx.bad)();
      share.append(el('p', `at-verdict ${ok ? 'good' : 'bad'}`, claim.why));
      await next(share);
    }
    scores[2] = good / CLAIMS.length;
    fx.zoomLeave();
    const names = ['הגרף המטעה', 'השורה החריגה', 'סיבה או קשר'];
    const missed = scores.findIndex((s) => s < 1);
    close({
      score: (scores[0] + scores[1] + scores[2]) / 3,
      parts: names.map((n, k) => [n, k === 2 ? `${good} מתוך 3` : scores[k] === 1 ? 'מצאת' : scores[k] ? 'בניסיון שני' : 'לא מצאת', scores[k] === 1]),
      missed: missed < 0 ? null : names[missed],
    });
  });
}

// ---------- בינה: the spatial test ----------

const KIND_NAMES = { stack: 'ספירת קוביות', net: 'פריסה', opposite: 'מה מול מה', rotation: 'סיבוב או ראי' };

/** Fold a net on the screen: flat, then up into a cube. */
async function foldShow(holder, cells, options = {}) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = still ? 1 : 26;
  for (let k = 1; k <= frames; k++) {
    const t = k / frames;
    holder.replaceChildren(drawNet(cells, { ...options, fold: t * t * (3 - 2 * t) }));
    if (!still) await wait(36);
  }
}

/** Six timed questions. Resolves to { right, parts }. */
export function spatialExam(game, { seed = (Math.random() * 1e9) | 0, seconds: limit = 35 } = {}) {
  return paperScreen(game, 'at-spatial-screen', async (card, close) => {
    const items = spatialTest(seed);
    card.append(
      el('p', 'at-eyebrow', 'יום שישי · 18.6.2027 · מועד אחד'),
      el('h2', 'at-title', 'מבחן תפיסה מרחבית'),
      el('p', 'at-line', `שש שאלות, ${limit} שניות לכל אחת. באולם יושבים יחד עתודאים ומועמדים רגילים (רשמי, 19.5.2026).`),
      ribbon('גם סוגי השאלות של המשחק.'),
    );
    await next(card, 'להתחיל');
    let right = 0;
    const tally = {};
    for (const [i, item] of items.entries()) {
      card.innerHTML = '';
      const head = el('div', 'at-task-head');
      const clock = el('span', 'at-task-clock');
      head.append(el('b', '', `${i + 1}/6 · ${KIND_NAMES[item.kind]}`), clock);
      card.append(head, el('p', 'at-task-q', item.q));
      const picture = el('div', 'at-spatial-picture');
      if (item.kind === 'stack') picture.append(drawStack(item.data.heights));
      if (item.kind === 'opposite') picture.append(drawNet(item.data.cells, { marks: item.data.marks }));
      if (item.kind === 'rotation') picture.append(drawShape(item.data.asked, { main: true }));
      if (picture.children.length) card.append(picture);
      const help = el('p', 'at-line at-help', item.help);
      card.append(help);
      let options = item.options;
      if (item.kind === 'net') options = item.options.map((cells) => ({ node: drawNet(cells) }));
      if (item.kind === 'rotation') options = item.options.map((cubes) => ({ node: drawShape(cubes) }));
      dev(String(item.answer));
      const { index, buttons } = await choose(card, options, { seconds: limit, clock, className: item.kind === 'net' || item.kind === 'rotation' ? 'pictures' : item.kind === 'opposite' ? 'four marks' : 'four' });
      dev(null);
      const ok = index === item.answer;
      if (ok) right++;
      (tally[item.kind] ??= []).push(ok);
      mark(buttons, index, item.answer);
      (ok ? fx.ok : fx.bad)();
      const lead = index == null ? 'הזמן נגמר. ' : ok ? 'נכון. ' : '';
      help.remove();
      let text = '';
      if (item.kind === 'stack') {
        picture.replaceChildren(drawStack(item.data.heights, true));
        const columns = item.data.heights.flat().filter(Boolean).sort((a, b) => b - a);
        text = `הגבהים: ${columns.join(' + ')} = ${item.data.total}. ${item.data.total - item.data.seen} מהן מוסתרות.`;
      } else if (item.kind === 'net') {
        const show = el('div', 'at-spatial-picture');
        card.querySelector('.at-choices').before(show);
        text = ok ? 'ככה היא נסגרת.' : 'זו הפריסה שנסגרת.';
        await foldShow(show, item.options[item.answer]);
      } else if (item.kind === 'opposite') {
        const hot = [item.data.star, item.data.across];
        text = `★ ו־${item.options[item.answer]} נמצאים זה מול זה.`;
        await foldShow(picture, item.data.cells, { marks: item.data.marks, hot });
      } else {
        buttons.forEach((b, k) => b.append(el('small', 'at-option-tag', { same: 'מסובבת', mirror: 'תמונת ראי', near: 'צורה אחרת' }[item.data.kinds[k]])));
        text = 'שתיים מהאחרות הן תמונת ראי, ובאחת קובייה אחת זזה.';
      }
      card.append(el('p', `at-verdict ${ok ? 'good' : 'bad'}`, lead + text));
      await next(card, i === items.length - 1 ? 'למסור את המבחן' : 'הבאה');
    }
    const parts = Object.entries(tally).map(([kind, list]) => [KIND_NAMES[kind], `${list.filter(Boolean).length} מתוך ${list.length}`, list.every(Boolean)]);
    close({ right, parts });
  });
}

/** Everyone who took the test, as a crowd of 100 dots in order; the top 85% go on. Resolves to true if you did. */
export function crowdLine(game, { right }) {
  return paperScreen(game, 'at-crowd-screen', async (card, close) => {
    const place = SPATIAL_PLACE[right];
    const passed = place >= SPATIAL_LINE;
    card.append(el('p', 'at-eyebrow', 'תוצאות המבחן המרחבי'), el('h2', 'at-title', 'איפה את/ה בין כל הנבחנים?'), el('p', 'at-line', 'כל נקודה היא אחוז אחד מהנבחנים, מהציון הנמוך לגבוה.'));
    const crowd = el('div', 'at-crowd');
    for (let k = 0; k < 100; k++) crowd.append(el('i', k < SPATIAL_LINE ? 'below' : ''));
    const legend = el('div', 'at-crowd-legend');
    legend.append(el('span', 'below', '15% למטה: לא ממשיכים'), el('span', '', 'כ־85% ממשיכים'));
    card.append(crowd, legend);
    await wait(500);
    // Walk up from the bottom to the place.
    for (let k = 0; k <= place; k += Math.max(1, Math.round(place / 14))) {
      crowd.querySelector('.me')?.classList.remove('me');
      crowd.children[k].classList.add('me');
      tone(300 + k * 6, 0.05, { type: 'triangle', volume: 0.05 });
      await wait(70);
    }
    crowd.querySelector('.me')?.classList.remove('me');
    crowd.children[place].classList.add('me');
    (passed ? fx.done : fx.fail)();
    card.append(
      el('p', `at-verdict ${passed ? 'good' : 'bad'}`, `${right} מתוך 6. ${passed ? `עברת ${place}% מהנבחנים. ממשיכים ליום הראיונות.` : 'מתחת לקו. המיון לרפואת שיניים נגמר כאן.'}`),
      el('p', 'at-ribbon', 'המבחן והאחוז (כ־85%) רשמיים, מחזור תשפ״ח. המיקום לפי מספר התשובות של המשחק.'),
    );
    await next(card);
    close(passed);
  });
}

// ---------- גלקסיה: the physics talk ----------

function liftScene() {
  const node = draw(
    '0 0 240 200',
    'at-physics at-lift',
    `<rect x="70" y="0" width="100" height="200" fill="#d8dde8"/><path d="M120 0v40" stroke="#667" stroke-width="3" class="cable"/>
     <g stroke="#b9c1d1" stroke-width="2">${[20, 60, 100, 140, 180].map((y) => `<path d="M70 ${y}h100"/>`).join('')}</g>
     <g class="cabin"><rect x="78" y="44" width="84" height="118" rx="6" fill="#fdfbf5" stroke="#39435c" stroke-width="4"/>
       <circle cx="120" cy="72" r="10" fill="#dba583"/><path d="M110 70c0-10 20-10 20 0-4-4-16-4-20 0z" fill="#2f221b"/>
       <path d="M108 86h24l3 32h-7l-2 20h-12l-2-20h-7z" fill="#4a3a8c"/>
       <rect x="98" y="140" width="44" height="14" rx="3" fill="#39435c"/><rect x="100" y="138" width="40" height="4" rx="2" fill="#8c97b3"/></g>
     <g class="dial"><circle cx="205" cy="120" r="28" fill="#fff" stroke="#39435c" stroke-width="4"/><path d="M185 130a22 22 0 0 1 40 0" fill="none" stroke="#c9d0de" stroke-width="5"/>
       <path class="needle" d="M205 124L205 100" stroke="#c23b22" stroke-width="4" stroke-linecap="round"/><circle cx="205" cy="124" r="4" fill="#39435c"/><text x="205" y="166" text-anchor="middle" class="t">המשקל</text></g>
     <g class="arrow"><path d="M36 150V70" stroke="#b5482a" stroke-width="7"/><path d="M36 52l-15 24h30z" fill="#b5482a"/></g><text x="36" y="172" text-anchor="middle" class="t arrow-label"></text>`,
    'אדם עומד על משקל במעלית',
  );
  return node;
}
function carScene() {
  return draw(
    '0 0 300 180',
    'at-physics at-car',
    `<path d="M0 150h300" stroke="#8b93a5" stroke-width="4"/><path class="road" d="M-60 162h420" stroke="#8b93a5" stroke-width="4" stroke-dasharray="26 22"/>
     <g class="body"><path d="M44 132V96c0-6 4-10 10-11l30-6 26-34c3-4 7-6 12-6h78c7 0 12 3 15 9l18 36 26 6c8 2 12 7 12 14v28z" fill="#e8edf6" stroke="#39435c" stroke-width="5" stroke-linejoin="round"/>
       <path d="M86 120h140" stroke="#aab4c8" stroke-width="3"/>
       <circle cx="206" cy="72" r="10" fill="#dba583"/><path d="M196 84h20l4 32h-28z" fill="#3f7f6a"/>
       <g class="balloon"><path d="M140 120V82" stroke="#39435c" stroke-width="2"/><ellipse cx="140" cy="66" rx="14" ry="17" fill="#d2433a"/><path d="M136 82h8l-4-4z" fill="#d2433a"/><ellipse cx="135" cy="60" rx="4" ry="6" fill="#fff" opacity=".4"/></g>
       <g class="wheel"><circle cx="92" cy="134" r="17" fill="#2b3040"/><circle cx="92" cy="134" r="7" fill="#aab4c8"/></g><g class="wheel"><circle cx="222" cy="134" r="17" fill="#2b3040"/><circle cx="222" cy="134" r="7" fill="#aab4c8"/></g></g>
     <g class="go"><path d="M196 18h54" stroke="#b5482a" stroke-width="6"/><path d="M270 18l-22-12v24z" fill="#b5482a"/></g><text x="150" y="24" text-anchor="middle" class="t">תאוצה קדימה</text>`,
    'בלון הליום קשור לרצפת מכונית סגורה',
  );
}

/** The talk at the whiteboard. Resolves to { score, parts, mistakes, fixed }. */
export function physicsTalk(game) {
  return showScreen(game, 'at-screen at-board-screen', async (root, close) => {
    const room = el('div', 'at-board-room');
    const people = el('div', 'at-board-people');
    const seat = (look, role) => {
      const s = el('div', 'at-seat');
      s.append(person(look), el('small', '', role));
      people.append(s);
      return s;
    };
    const asker = seat('physicist', 'עתודאי/ת לפיזיקה');
    const writer = seat('clerk', 'נציג/ת המינהלת');
    const pad = el('ul', 'at-pad');
    pad.append(el('li', 'title', 'הפנקס של המינהלת'));
    people.append(pad);
    const board = el('div', 'at-board');
    const picture = el('div', 'at-board-picture');
    const speech = el('p', 'at-board-q', '');
    const area = el('div', 'at-board-area');
    board.append(picture, speech, area);
    room.append(people, board, ribbon());
    root.append(room);
    const say = (who, text) => {
      asker.classList.toggle('speaking', who === asker);
      writer.classList.toggle('speaking', who === writer);
      speech.textContent = text;
    };
    const jot = (text, good) => {
      pad.append(el('li', good ? 'good' : '', text));
      fx.key();
    };
    say(asker, 'שלום. אני גם עשיתי את המיון הזה. נפתור כמה שאלות בקול רם. אפשר לטעות: חשוב לי איך חושבים.');
    await next(area, 'בסדר');
    const parts = [];
    let sum = 0;
    let mistakes = 0;
    let fixed = 0;
    let scene = null;
    for (const [i, item] of PHYSICS.entries()) {
      if (!scene || item.scene === 'car') {
        scene = item.scene === 'lift' ? liftScene() : carScene();
        picture.replaceChildren(scene);
      }
      scene.classList.remove('up', 'steady', 'go');
      if (item.scene === 'lift') scene.querySelector('.arrow-label').textContent = item.move === 'up' ? 'תאוצה' : 'מהירות קבועה';
      if (item.scene === 'lift') scene.classList.toggle('constant', item.move === 'steady');
      say(asker, `${i + 1}. ${item.q}`);
      area.innerHTML = '';
      dev(item.options[item.answer]);
      const one = await choose(area, item.options, { className: 'three' });
      let base = PHYSICS_SCORE.first;
      let ok = one.index === item.answer;
      if (!ok) {
        mistakes++;
        one.buttons[one.index].classList.add('bad');
        say(asker, `בוא/י נחשוב. ${item.hint}`);
        jot(`שאלה ${i + 1}: קיבל/ה רמז`);
        fx.tick();
        one.box.remove();
        area.append(el('p', 'at-verdict', `קודם אמרת: "${item.options[one.index]}". אפשר לתקן, ואפשר להתעקש.`));
        const two = await choose(area, item.options, { className: 'three' });
        ok = two.index === item.answer;
        base = ok ? PHYSICS_SCORE.hint : PHYSICS_SCORE.stubborn;
        if (ok) fixed++;
        jot(ok ? 'תיקן/ה לבד אחרי הרמז ✓' : 'נשאר/ה עם הטעות', ok);
        mark(two.buttons, two.index, item.answer);
      } else {
        mark(one.buttons, one.index, item.answer);
        jot(`שאלה ${i + 1}: נכון מיד ✓`, true);
      }
      (ok ? fx.ok : fx.bad)();
      scene.classList.add(item.move);
      await wait(900);
      let why = 0;
      if (ok) {
        area.innerHTML = '';
        say(asker, 'נכון. ואיך תסביר/י את זה?');
        const order = shuffle(item.why);
        dev(item.why[0].text);
        const { index, buttons } = await choose(area, order.map((w) => w.text), { className: 'one' });
        why = order[index].score;
        mark(buttons, index, order.indexOf(item.why[0]));
        jot(why === 1 ? 'הסבר טוב' : why ? 'הסבר חלקי' : 'ההסבר לא נכון', why === 1);
      } else {
        area.append(el('p', 'at-verdict bad', `התשובה: ${item.options[item.answer]}. ${item.why[0].text}.`));
      }
      dev(null);
      // The answer is most of it; the explanation moves it by up to 0.3.
      const score = base * (0.7 + 0.3 * why);
      sum += score;
      parts.push([`שאלה ${i + 1}`, one.index === item.answer ? (why === 1 ? 'נכון, עם הסבר' : 'נכון, הסבר חלש') : ok ? 'תיקנת אחרי רמז' : 'נשארת עם הטעות', score > 0.75]);
      await next(area);
    }
    // One question of the diagnostician. It is a real stage; in the game it has no score.
    people.replaceChildren();
    const helper = seat('helper', 'מאבחנת');
    helper.classList.add('speaking');
    picture.replaceChildren(el('div', 'at-calm', '🪴'));
    speech.textContent = `עוד שיחה קצרה, איתי. ${DIAGNOSTICIAN.q}`;
    area.innerHTML = '';
    dev(DIAGNOSTICIAN.options[0]);
    await choose(area, DIAGNOSTICIAN.options, { className: 'one' });
    dev(null);
    area.innerHTML = '';
    speech.textContent = 'תודה. אין כאן תשובה נכונה, ובמשחק גם אין על זה ציון.';
    await next(area);
    close({ score: sum / PHYSICS.length, parts, mistakes, fixed });
  });
}

// ---------- סילון / ברקים: the engineering day ----------

function gearPath(teeth, r) {
  const out = [];
  for (let k = 0; k < teeth * 4; k++) {
    // Four corners a tooth: a wide foot and a narrow tip, so two wheels fit into each other.
    const a = ((Math.floor(k / 4) + [-0.27, -0.13, 0.13, 0.27][k % 4]) / teeth) * Math.PI * 2;
    const rr = k % 4 === 1 || k % 4 === 2 ? r + 4 : r - 5;
    out.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return out.join(' ');
}

function engineeringPicture(item) {
  if (item.kind === 'gears') {
    const n = item.n;
    const r = 26;
    const w = n * 2 * r + 40;
    const half = 360 / 12 / 2;
    const gears = [...Array(n).keys()].map((k) => {
      const x = 20 + r + k * 2 * r;
      return `<g transform="translate(${x} 58)"><g class="gear ${k % 2 ? 'left' : 'right'}" style="--from:${k % 2 ? half : 0}deg"><polygon points="${gearPath(12, r)}" fill="${k === 0 ? '#c23b22' : k === n - 1 ? '#2b5fa8' : '#8c97a8'}" stroke="#39435c" stroke-width="2"/><circle r="7" fill="#fdfbf5" stroke="#39435c" stroke-width="2"/><path d="M0-${r - 9}v7" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>`;
    });
    const last = 20 + r + (n - 1) * 2 * r;
    return draw(`0 0 ${w} 122`, 'at-eng at-gears', `${gears.join('')}<path d="M${20 + r - 20} 16a30 30 0 0 1 40 0" fill="none" stroke="#c23b22" stroke-width="4"/><path d="M${20 + r + 28} 24l-14-2 9-11z" fill="#c23b22"/><text x="${last}" y="16" text-anchor="middle" class="t big">?</text><text x="${20 + r}" y="114" text-anchor="middle" class="t">ראשון</text><text x="${last}" y="114" text-anchor="middle" class="t">אחרון</text>`, `${n} גלגלי שיניים בשורה`);
  }
  if (item.kind === 'speed') {
    const at = (value, radius) => {
      const a = Math.PI + (value / 120) * Math.PI;
      return [130 + Math.cos(a) * radius, 112 + Math.sin(a) * radius];
    };
    const ticks = [0, 15, 30, 45, 60, 75, 90, 105, 120].map((v) => `<path d="M${at(v, 82)}L${at(v, v % 30 ? 75 : 70)}" stroke="#39435c" stroke-width="${v % 30 ? 2 : 3.5}"/>`);
    const numbers = [0, 30, 60, 90, 120].map((v) => `<text x="${at(v, 57)[0]}" y="${at(v, 57)[1] + (v % 120 ? 3 : -5)}" text-anchor="middle" class="t small">${v}</text>`);
    return draw(
      '0 0 340 130',
      'at-eng at-speed',
      `<path d="M40 112a90 90 0 0 1 180 0z" fill="#fff" stroke="#39435c" stroke-width="5"/>${ticks.join('')}${numbers.join('')}
       <g class="needle" style="--to:${-90 + (item.kmh / 120) * 180}deg"><path d="M130 112V36" stroke="#c23b22" stroke-width="4" stroke-linecap="round"/></g><circle cx="130" cy="112" r="8" fill="#39435c"/><text x="282" y="80" text-anchor="middle" class="t big">${item.kmh} קמ״ש</text>`,
      `מד מהירות: ${item.kmh} קמ״ש`,
    );
  }
  if (item.kind === 'energy') {
    const plane = (y, speed, cls) => `<g class="plane ${cls}" transform="translate(0 ${y})"><path d="M60 0l52-7c10-1 18 2 22 7-4 5-12 8-22 7L60 7l-22 4 6-9-6-14z" fill="#2b5fa8"/><path d="M84 0L66 22h10l24-22z" fill="#1d4680"/></g>${[...Array(speed).keys()].map((k) => `<path d="M${156 + k * 30} ${y}h16" stroke="#b5482a" stroke-width="5"/><path d="M${182 + k * 30} ${y}l-12-8v16z" fill="#b5482a"/>`).join('')}<text x="284" y="${y + 5}" text-anchor="middle" class="t">מהירות ${speed}</text>`;
    return draw('0 0 330 130', 'at-eng', `${plane(32, 1, '')}${plane(92, item.v, 'fast')}`, `שני מטוסים, אחד מהיר פי ${item.v}`);
  }
  // The spring: the dashed line is where it ends when nobody pulls, so the stretch itself can be compared.
  const rest = 30;
  const one = 20;
  const coil = (x, pull, force) => {
    const end = 18 + rest + pull * one;
    const turns = 7;
    let d = `M${x} 14`;
    for (let k = 0; k <= turns * 2; k++) d += `L${x + (k === turns * 2 ? 0 : k % 2 ? 11 : -11)} ${18 + (k / (turns * 2)) * (end - 18)}`;
    return `<path d="${d}" fill="none" stroke="#39435c" stroke-width="3" stroke-linejoin="round"/><path d="M${x} ${end}v14" stroke="#b5482a" stroke-width="5"/><path d="M${x} ${end + 24}l-8-12h16z" fill="#b5482a"/>
      <path d="M${x + 22} ${18 + rest}h8M${x + 26} ${18 + rest}V${end}M${x + 22} ${end}h8" stroke="#2b5fa8" stroke-width="2.500" fill="none"/><text x="${x + 62}" y="${(18 + rest + end) / 2 + 5}" text-anchor="middle" class="t">מתיחה ${pull}</text><text x="${x - 34}" y="${end + 17}" text-anchor="middle" class="t">${force}</text>`;
  };
  return draw('0 0 340 160', 'at-eng', `<path d="M20 12h300" stroke="#39435c" stroke-width="7"/><path d="M34 ${18 + rest}h272" stroke="#7c879b" stroke-width="1.500" stroke-dasharray="5 4"/>${coil(80, 1, 'כוח')}${coil(228, item.x, 'כוח ?')}`, `אותו קפיץ, נמתח פי ${item.x}`);
}

/** Four questions of engineering sense. Resolves to { score, parts }. */
export function engineeringDay(game, { silon }) {
  return paperScreen(game, 'at-eng-screen', async (card, close) => {
    const items = engineeringSet();
    const sign = el('div', `at-sign${silon ? '' : ' plain'}`);
    sign.append(el('b', '', silon ? 'אין צורך להתכונן למבחן!' : 'יום מבדקים וראיון אישי'), el('small', '', silon ? 'ככה כתוב בדף הרשמי של סילון, 24.3.2026' : 'רשמי, 14.4.2026. מה יש ביום הזה: לא נמצא מקור'));
    card.append(sign, el('h2', 'at-title', silon ? 'המבחן המקצועי' : 'יום המבדקים'), el('p', 'at-line', 'ארבע שאלות של היגיון הנדסי. בלי נוסחאות ארוכות, עם ציור לכל אחת.'), ribbon());
    await next(card, 'להתחיל');
    let right = 0;
    const parts = [];
    for (const [i, item] of items.entries()) {
      card.innerHTML = '';
      const head = el('div', 'at-task-head');
      const clock = el('span', 'at-task-clock');
      head.append(el('b', '', `${i + 1}/4 · ${item.title}`), clock);
      const picture = engineeringPicture(item);
      card.append(head, picture, el('p', 'at-task-q', item.q));
      dev(item.options[item.answer]);
      const { index, buttons } = await choose(card, item.options, { seconds: 40, clock, className: item.options.length === 3 ? 'three' : 'two' });
      dev(null);
      const ok = index === item.answer;
      if (ok) right++;
      mark(buttons, index, item.answer);
      picture.classList.add('run');
      (ok ? fx.ok : fx.bad)();
      parts.push([item.title, ok ? 'נכון' : index == null ? 'נגמר הזמן' : 'לא נכון', ok]);
      card.append(el('p', `at-verdict ${ok ? 'good' : 'bad'}`, `${index == null ? 'הזמן נגמר. ' : ''}${item.why}`));
      await next(card, i === items.length - 1 ? 'למסור' : 'הבאה');
    }
    close({ score: right / items.length, parts });
  });
}
