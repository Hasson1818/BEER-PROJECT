import { el } from '../../pilot-path/shared/screens.js';
import { runTestDay } from '../../pilot-path/shared/test-day.js';

// The computerized tests of מיון תלפיות. Prep sites (2026) say the test day is mostly math and physics at 5-unit
// level, physics only for those who study it, and "logic and physical intuition" for the rest. EVERY question here is
// the game's own, written for the game; the real questions were never published. The spring question is a nod to an
// old, unverified testimony (FXP) that mentioned "springs and harmonic motion", and it says so on screen.

const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/**
 * A question line: Hebrew text with math between $…$ kept left-to-right. Inside math, x^3 or x^{n+1} is a superscript.
 */
export function mathText(tag, className, text) {
  const node = el(tag, className);
  text.split('$').forEach((part, k) => {
    if (!part) return;
    if (k % 2 === 0) {
      node.append(part);
      return;
    }
    const m = document.createElement('bdi');
    m.dir = 'ltr';
    m.className = 'tp-m';
    let last = 0;
    for (const hit of part.matchAll(/\^(\{[^}]*\}|[\w−-]+)/g)) {
      m.append(part.slice(last, hit.index));
      const sup = document.createElement('sup');
      sup.textContent = hit[1].replace(/^\{|\}$/g, '');
      m.append(sup);
      last = hit.index + hit[0].length;
    }
    m.append(part.slice(last));
    node.append(m);
  });
  return node;
}

// ---------- The early stage: 3 short math questions ----------

const EARLY_MATH = [
  { q: 'פתרו את המשוואה $2^x = 32$. מהו $x$?', choices: ['5', '16', '4', '6'], answer: '5' },
  { q: 'מהי הנגזרת של $f(x) = x² + 3x$?', choices: ['2x + 3', 'x + 3', '2x', 'x² + 3'], answer: '2x + 3' },
  { q: 'הממוצע של 4, 8 ו־$x$ הוא 7. מהו $x$?', choices: ['9', '7', '6', '21'], answer: '9' },
  { q: 'מהו $log₁₀(1000)$?', choices: ['3', '100', '30', '10'], answer: '3' },
];

// ---------- The test day: math at 5-unit level, one question per topic ----------

const MATH = {
  derivative: [
    { q: 'לפונקציה $f(x) = x³ − 3x$ יש נקודת מינימום מקומי אחת. מהי?', choices: ['(1, −2)', '(−1, 2)', '(0, 0)', '(√3, 0)'], answer: '(1, −2)' },
    { q: 'מהו שיפוע המשיק לגרף $y = ln x$ בנקודה $x = 2$?', choices: ['1/2', '2', 'ln 2', '1'], answer: '1/2' },
  ],
  probability: [
    { q: 'מטילים שתי קוביות הוגנות. ידוע שסכום התוצאות הוא 8. מה ההסתברות שבשתי הקוביות יצא מספר זוגי?', choices: ['3/5', '1/2', '1/3', '5/36'], answer: '3/5' },
    { q: 'בשקית 3 כדורים אדומים ו־2 כחולים. מוציאים שניים בלי החזרה. ידוע שהראשון אדום. מה ההסתברות שגם השני אדום?', choices: ['1/2', '3/5', '2/5', '3/10'], answer: '1/2' },
  ],
  series: [
    { q: 'בסדרה הנדסית אינסופית יורדת, האיבר הראשון הוא 6 וסכום הסדרה הוא 9. מהי מנת הסדרה?', choices: ['1/3', '2/3', '1/2', '3/2'], answer: '1/3' },
    { q: 'בסדרה הנדסית $a₁ = 3$ ו־$a₄ = 24$. מהו $a₆$?', choices: ['96', '48', '72', '192'], answer: '96' },
  ],
  trig: [
    { q: 'מהם הפתרונות של $sin x = cos x$ בתחום $0 ≤ x < 2π$?', choices: ['π/4, 5π/4', 'π/4, 3π/4', 'π/2', 'π/4'], answer: 'π/4, 5π/4' },
    { q: 'נתון $sin α = 3/5$, ו־$α$ זווית חדה. מהו $cos 2α$?', choices: ['7/25', '24/25', '−7/25', '4/5'], answer: '7/25' },
  ],
  complex: [
    { q: 'נתון $z = 1 + i$. מהו $z^4$?', choices: ['−4', '4', '4i', '−4i'], answer: '−4' },
    { q: 'מהו הערך המוחלט של $z = 3 − 4i$?', choices: ['5', '7', '1', '25'], answer: '5' },
  ],
};

// ---------- Physics at 5-unit level (only for those who marked physics) ----------

const PHYSICS = {
  spring: [
    {
      q: 'משקולת של 1 ק״ג תלויה על קפיץ ומתנודדת. מחליפים אותה במשקולת של 4 ק״ג על אותו קפיץ. מה קורה לתדירות התנודה?',
      choices: ['קטנה פי 2', 'קטנה פי 4', 'גדלה פי 2', 'לא משתנה'],
      answer: 'קטנה פי 2',
      tag: 'מחווה לעדות ישנה שלא אומתה (FXP): "קפיצים ותנועה הרמונית". השאלה עצמה של המשחק.',
    },
  ],
  projectile: [
    { q: 'כדור נזרק במהירות 20 מ׳/ש׳ בזווית 60° מעל האופק. בלי התנגדות אוויר: מה מהירותו בנקודה הגבוהה ביותר?', choices: ['10 מ׳/ש׳', '0 מ׳/ש׳', '20 מ׳/ש׳', '17.3 מ׳/ש׳'], answer: '10 מ׳/ש׳' },
    { q: 'גוף נופל חופשית ממנוחה. כמה מטרים יעבור בשתי השניות הראשונות? ($g = 10$ מ׳/ש׳²)', choices: ['20 מ׳', '10 מ׳', '40 מ׳', '5 מ׳'], answer: '20 מ׳' },
  ],
  circuit: [
    { q: 'שני נגדים של 6 אוהם מחוברים במקביל לסוללה אידאלית של 12 וולט. איזה זרם יוצא מהסוללה?', choices: ['4 אמפר', '2 אמפר', '1 אמפר', '8 אמפר'], answer: '4 אמפר' },
  ],
  momentum: [
    { q: 'עגלה של 2 ק״ג נעה במהירות 3 מ׳/ש׳ ומתנגשת בעגלה עומדת של 1 ק״ג. העגלות נצמדות. מה המהירות המשותפת שלהן?', choices: ['2 מ׳/ש׳', '3 מ׳/ש׳', '1.5 מ׳/ש׳', '1 מ׳/ש׳'], answer: '2 מ׳/ש׳' },
  ],
  field: [
    {
      q: 'אלקטרון נכנס במהירות אופקית בין שני לוחות טעונים. השדה החשמלי ביניהם אחיד ומכוון כלפי מעלה. איך ייראה המסלול שלו בין הלוחות? (בלי כובד)',
      choices: ['קשת של פרבולה כלפי מטה', 'קשת של פרבולה כלפי מעלה', 'מעגל', 'קו ישר, בלי סטייה'],
      answer: 'קשת של פרבולה כלפי מטה',
    },
  ],
};

// ---------- Logic and physical intuition (for those who don't study physics), no formulas ----------

const LOGIC = {
  arrows: [{ q: 'מה ממשיך את הסדרה?', show: '↑   →→   ↓↓↓   ?', choices: ['←←←←', '↑↑↑↑', '→→→→', '←←←'], answer: '←←←←' }],
  syllogism: [
    { q: 'כל מי שעבר את יום המבחנים הוזמן לסדנה. נועה לא הוזמנה לסדנה. מה בטוח נכון?', choices: ['נועה לא עברה את יום המבחנים', 'נועה לא ניגשה ליום המבחנים', 'נועה עברה, אבל ויתרה', 'אי אפשר לדעת שום דבר'], answer: 'נועה לא עברה את יום המבחנים' },
  ],
  order: [
    { q: 'חמישה מועמדים עומדים בתור. רון ראשון. דנה לפני יואב, יואב לפני שירה, ותום אחרי שירה. מי בהכרח אחרון?', choices: ['תום', 'שירה', 'יואב', 'אי אפשר לדעת'], answer: 'תום' },
  ],
  intuition: [
    { q: 'על הירח אין אוויר. אסטרונאוט משחרר פטיש ונוצה מאותו גובה, באותו רגע. מה יקרה?', choices: ['שניהם יפגעו בקרקע יחד', 'הפטיש יפגע ראשון', 'הנוצה תפגע ראשונה', 'הנוצה תרחף ולא תיפול'], answer: 'שניהם יפגעו בקרקע יחד' },
    { q: 'קוביית קרח צפה בכוס מים שמלאה עד הקצה. הקרח נמס. מה יקרה?', choices: ['גובה המים לא ישתנה, והם לא יגלשו', 'המים יגלשו מהכוס', 'גובה המים ירד', 'תלוי בגודל הקובייה'], answer: 'גובה המים לא ישתנה, והם לא יגלשו' },
  ],
  gears: [
    { q: 'גלגל שיניים גדול (40 שיניים) מסובב גלגל קטן (10 שיניים) שמשולב בו. הגדול עושה סיבוב שלם אחד. כמה סיבובים עושה הקטן?', choices: ['4', '1', '1/4', '10'], answer: '4' },
    { q: 'מסובבים מהר דלי מלא מים במעגל אנכי, מעל הראש. מה קורה למים בנקודה הגבוהה, כשהדלי הפוך?', choices: ['נשארים בדלי', 'נשפכים', 'חצי מהם נשפך', 'נשפכים רק אם הדלי מלא'], answer: 'נשארים בדלי' },
  ],
};

/** A deck that hands out one question per topic, in a random order, and refills itself. */
function deck(topics) {
  let left = [];
  return () => {
    if (!left.length) left = shuffle(Object.values(topics).map((pool) => pool[Math.floor(Math.random() * pool.length)]));
    return left.pop();
  };
}

/** A choice with no Hebrew in it (−4, (1, −2), π/4, 5π/4, 2x + 3) is math: keep it left-to-right inside the RTL page. */
const ltr = (text) => (/[\u0590-\u05FF]/.test(text) ? text : `\u2066${text}\u2069`);

function render(item) {
  const prompt = [];
  if (item.tag) prompt.push(el('p', 'tp-tag-note', item.tag));
  if (item.show) {
    const show = el('div', 'tp-show');
    show.dir = 'ltr';
    show.textContent = item.show;
    prompt.push(show);
  }
  prompt.push(mathText('p', 'mt-q tp-q', item.q));
  return { prompt, choices: shuffle(item.choices.map(ltr)), answer: ltr(item.answer) };
}

const NOTE = 'כל השאלות נכתבו בשביל המשחק. אין מחשבון (כלל של המשחק). השאלות האמיתיות לא פורסמו.';

/** The early stage: the details form (log in) and three math questions. */
export function runEarlyMath(game) {
  const next = deck(Object.fromEntries(EARLY_MATH.map((x, i) => [i, [x]])));
  return runTestDay(game, {
    url: 'https://sorting.idf.il/talpiot/early',
    logo: 'ת',
    logoClass: 'tp-logo',
    title: 'השלב המקדים · מיון תלפיות',
    sub: 'טופס פרטים: תעודת זהות',
    idText: '3290 …',
    modules: [{ id: 'math', title: 'מבחן מתמטיקה מתקדם', intro: ['שלוש שאלות. לפי אתרי הכנה, רוב המועמדים עוברים את השלב הזה.', 'הזמן והכמות של המשחק.'], make: () => render(next()), count: 3, seconds: 120 }],
    note: NOTE,
    endTitle: 'נשלח',
    endSub: 'עוד שאלון אישי קצר.',
  });
}

/** The test day (stage A): math, then physics or "logic and physical intuition". */
export function runTalpiotTests(game, { physics }) {
  const math = deck(MATH);
  const second = deck(physics ? PHYSICS : LOGIC);
  return runTestDay(game, {
    url: 'https://sorting.idf.il/talpiot/test-day',
    logo: 'ת',
    logoClass: 'tp-logo',
    title: 'יום מבחנים · שלב א׳',
    sub: 'מיון תכנית תלפיות · אולם מחשבים (אופייני)',
    idText: 'מועמד/ת 0417',
    brief: {
      title: 'לפני שמתחילים',
      lines: [
        'המשגיחה: "שני פרקים, חמש שאלות בכל אחד. בלי מחשבון, דף טיוטה מותר."',
        physics ? '"סימנתם פיזיקה בשאלון המגמות, אז הפרק השני הוא פיזיקה."' : '"לא סימנתם פיזיקה, אז הפרק השני הוא לוגיקה ואינטואיציה פיזיקלית, בלי נוסחאות."',
        '"מי שלא מסיים, זה בסדר. תתקדמו."',
      ],
    },
    modules: [
      { id: 'math', title: 'מתמטיקה · 5 יח״ל', intro: ['נגזרת וקיצון, הסתברות, סדרות, טריגונומטריה ומספרים מרוכבים.', 'השאלות של המשחק, ברמה של 5 יח״ל.'], make: () => render(math()), count: 5, seconds: 180 },
      physics
        ? { id: 'sci', title: 'פיזיקה · 5 יח״ל', intro: ['קפיץ, זריקה, מעגל חשמלי, תנע ושדה חשמלי.', 'לפי אתרי הכנה: פיזיקה רק למי שלומד אותה.'], make: () => render(second()), count: 5, seconds: 180 }
        : { id: 'sci', title: 'לוגיקה ואינטואיציה פיזיקלית', intro: ['סדרות, חידות היגיון, ו"מה יקרה אם…" בלי נוסחאות.', 'לפי אתרי הכנה: למי שלא לומד פיזיקה.'], make: () => render(second()), count: 5, seconds: 180 },
    ],
    note: `<b>השלב הזה לא מקפיא מיונים אחרים (לפי אתר הכנה).</b> ${NOTE}`,
    endTitle: 'המבחנים נשלחו',
    endSub: 'התשובה תגיע בהודעה. השלב הזה לא מקפיא מיונים אחרים (לפי אתר הכנה).',
  });
}
