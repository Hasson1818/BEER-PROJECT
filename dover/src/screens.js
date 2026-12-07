import { showScreen, browserWindow, el, button, typeInto } from '../../pilot-path/shared/screens.js';
import { rankList } from '../../pilot-path/shared/test-day.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { ROLES, CONFERENCE_QUIZ, PERSONAL, HEADLINES, PYRAMID, LANGUAGE_FIX } from './content.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffleIdx = (n) => [...Array(n).keys()].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Ask one multiple-choice question in `parent`; resolves to the index of the original choice. */
function choose(parent, question, choices, { shuffle = true, extra = [] } = {}) {
  return new Promise((resolve) => {
    const box = el('div', 'dv-q');
    box.append(...extra, el('p', 'mt-q', question));
    const grid = el('div', 'kh-list');
    const order = shuffle ? shuffleIdx(choices.length) : [...choices.keys()];
    if (import.meta.env.DEV) window.__testAnswer = null;
    order.forEach((k, pos) => {
      const b = button('', 'mt-choice kh-wide');
      b.append(el('span', 'mt-key', String(pos + 1)), el('span', 'mt-text', choices[k]));
      b.addEventListener('click', () => {
        fx.click();
        document.removeEventListener('keydown', onKey);
        box.remove();
        resolve(k);
      });
      grid.append(b);
    });
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= choices.length) grid.children[n - 1].click();
    };
    document.addEventListener('keydown', onKey);
    box.append(grid);
    parent.append(box);
  });
}

/** The online exposure conference: an officer presents the roles and the method, then three quick questions. */
export function conference(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://meet.idf.il/dover-exposure');
    const page = el('div', 'dv-page');
    const live = el('div', 'dv-live');
    live.append(el('span', 'dv-dot', '●'), el('b', '', 'כנס חשיפה · מערך הדוברות'), el('small', '', '312 צופים'));
    const speaker = el('div', 'dv-speaker');
    speaker.append(el('span', 'dv-avatar', '👩‍✈️'), el('b', '', 'קצינה ממערך הדוברות'));
    const lines = el('div', 'kh-brief-lines');
    page.append(live, speaker, lines);
    body.append(page);
    for (const line of [
      '"ערב טוב לכולם. אני אספר לכם מה עושים אצלנו, ואיך ממיינים."',
      '"קודם שאלון אישי ומקצועי, מהבית. לבד, בלי עזרה. רק מי שעובר מוזמן ליום המיון."',
      '"ביום המיון: דינמיקה קבוצתית, וריאיון אישי שיש בו גם מבחן ידע כללי."',
    ]) {
      const p = el('p', '', '');
      lines.append(p);
      await typeInto(p, line, { speed: 14, fx });
      await wait(400);
    }
    const roles = el('div', 'dv-roles');
    for (const r of ROLES) {
      const card = el('div', 'dv-role');
      card.append(el('b', '', r.name));
      for (const line of r.lines) card.append(el('small', '', line));
      roles.append(card);
    }
    page.append(roles);
    const ok = button('המשך');
    page.append(ok);
    ok.focus();
    await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    page.innerHTML = '';
    page.append(el('h2', 'pp-title', 'בדקו את עצמכם'), el('p', 'pp-sub', 'שלוש שאלות קצרות על מה ששמעתם (של המשחק, לא חלק מהמיון).'));
    let right = 0;
    for (const item of CONFERENCE_QUIZ) {
      const k = await choose(page, item.q, item.choices);
      if (k === item.right) right++;
      fx[k === item.right ? 'done' : 'click']?.();
    }
    page.append(el('p', 'pp-sub', `${right} מתוך ${CONFERENCE_QUIZ.length}. "תודה שהשתתפתם. הקישור לשאלון יגיע במסרון."`));
    await wait(1600);
    close(right);
  });
}

/**
 * The online questionnaire: personal part, professional part (headline, inverted pyramid, a language error), and
 * the choice of profession. The phone buzzes once in the middle; picking it up is "help" (official: without help).
 * Resolves to { score 0..1, peeked, personal: [index] }.
 */
export function questionnaire(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/dover/questionnaire');
    const page = el('div', 'mt-stage dv-form');
    body.append(page);
    const head = (title, sub) => {
      page.innerHTML = '';
      page.append(el('div', 'mt-head', ''), el('p', 'kh-statement', title));
      if (sub) page.append(el('p', 'kh-note', sub));
      page.firstChild.append(el('b', '', 'השאלון לדוברות ומידע'));
    };

    head('חלק א׳ · פרטים אישיים', 'אין כאן תשובה נכונה.');
    const personal = [];
    for (const item of PERSONAL) personal.push(await choose(page, item.q, item.choices, { shuffle: false }));

    let points = 0;
    head('חלק ב׳ · שאלות מקצועיות', 'ממלאים לבד, בלי עזרה.');
    for (const [i, h] of HEADLINES.entries()) {
      const text = el('p', 'dv-article', h.text);
      const k = await choose(page, i ? 'ועוד אחת: איזו כותרת הכי מתאימה?' : 'איזו כותרת הכי מתאימה לידיעה?', h.choices, { extra: [text] });
      if (k === h.right) points++;
    }

    // The phone buzzes on the desk.
    page.innerHTML = '';
    page.append(el('p', 'kh-statement', '📱 הטלפון רוטט. אבא שלח: "צריך עזרה בשאלון? אני עיתונאי לשעבר 😉"'));
    const peek = await choose(page, 'מה עושים?', ['ממשיכים לבד. אחרי השאלון עונים לו', 'שולחים לו צילום מסך של השאלה הבאה'], { shuffle: false });
    const peeked = peek === 1;
    if (peeked) {
      page.innerHTML = '';
      page.append(el('p', 'kh-statement', 'בהוראות כתוב: "במחשב בלבד וללא עזרה". במשחק זה נרשם.'));
      await wait(1800);
    }

    head('סידור ידיעה', '');
    const order = await rankList(page, { ...PYRAMID, items: [...PYRAMID.items].sort(() => Math.random() - 0.5), confirm: 'זה הסדר' });
    const pyramid = order.reduce((s, id, k) => s + (PYRAMID.right[k] === id ? 1 : 0), 0) / PYRAMID.right.length;
    points += pyramid;

    head('לשון', '');
    const fix = await choose(page, LANGUAGE_FIX.q, LANGUAGE_FIX.choices);
    if (fix === LANGUAGE_FIX.right) points++;

    head('בחירת מקצוע', 'רשמי: בסוף השאלון בוחרים את מקצוע הדוברות.');
    await choose(page, 'לאיזה מקצוע את/ה מגיש/ה את השאלון?', ['דוברות ומידע'], { shuffle: false });

    page.innerHTML = '';
    page.append(el('div', 'mt-logo good', '✓'), el('p', 'kh-statement', 'השאלון נשלח. רק מי שעובר ממשיך ליום המיון.'));
    await wait(1500);
    const total = HEADLINES.length + 2;
    close({ score: Math.max(0, points / total - (peeked ? 0.25 : 0)), peeked, personal });
  });
}

export { choose };
