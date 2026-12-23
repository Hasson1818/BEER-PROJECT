import { el } from '../../pilot-path/shared/screens.js';

// "הפסיכומטרי בקטן": the sections of the game's short psychometric test. NITE publishes the structure (from
// December 2026: a writing task, verbal and quantitative reasoning, equal weight, the writing task 25% of the
// verbal score, 200–800). Every question, the timing and the mapping to 200–800 are the game's own, and most of
// the quantitative items are generated anew each time.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

function numberChoices(right, spread = 4, step = 1) {
  const set = new Set([right]);
  for (let guard = 0; set.size < 4 && guard < 80; guard++) {
    const v = right + rand(-spread, spread) * step;
    if (v > 0) set.add(v);
  }
  for (let k = 1; set.size < 4; k++) set.add(right + (spread + k) * step);
  return shuffle([...set]).map(String);
}

/** Pick `n` different items from a pool, one at a time, without repeats inside the same section. */
function deck(pool) {
  let left = [];
  return () => {
    if (!left.length) left = shuffle(pool);
    return left.pop();
  };
}

// ---------- Verbal reasoning (the game's own items) ----------

const ANALOGIES = [
  ['עט : לכתוב', 'מספריים : לגזור', ['נייר : לקרוא', 'צבע : קיר', 'ספר : ספרייה']],
  ['רופא : מרפאה', 'מורה : כיתה', ['חולה : תרופה', 'טבח : מתכון', 'שחקן : תפקיד']],
  ['רעב : אוכל', 'צמא : מים', ['עייפות : ערב', 'קור : חורף', 'שמחה : צחוק']],
  ['מפתח : מנעול', 'סיסמה : חשבון', ['דלת : בית', 'מחשב : מקלדת', 'מכתב : דואר']],
  ['שעון : זמן', 'מדחום : טמפרטורה', ['סרגל : מחברת', 'מצפן : מפה', 'משקפיים : עיניים']],
  ['זרע : עץ', 'ביצה : תרנגולת', ['עלה : ענף', 'מים : צמח', 'אדמה : שורש']],
  ['קמצן : לחסוך', 'פטפטן : לדבר', ['עשיר : לקנות', 'שכן : לגור', 'אורח : לבקר']],
  ['יבש : צחיח', 'קר : קפוא', ['חם : שמש', 'רטוב : גשם', 'גבוה : נמוך']],
  ['לחישה : צעקה', 'טפטוף : מבול', ['שיר : זמר', 'ענן : שמיים', 'מילה : משפט']],
];

const VERBAL = [
  ['כל חברי המועדון לומדים פיזיקה. נועה לא לומדת פיזיקה. מה בהכרח נכון?', 'נועה לא חברה במועדון', ['נועה לומדת כימיה', 'רק חברי המועדון לומדים פיזיקה', 'במועדון אין אף חבר']],
  ['אם יורד גשם, המשחק נדחה. המשחק לא נדחה. מה בהכרח נכון?', 'לא ירד גשם', ['ירד גשם', 'המשחק בוטל', 'ירד גשם, אבל מעט']],
  ['חלק מהמהנדסים מתכנתים. כל המתכנתים יודעים אנגלית. מה בהכרח נכון?', 'חלק מהמהנדסים יודעים אנגלית', ['כל המהנדסים יודעים אנגלית', 'כל מי שיודע אנגלית הוא מתכנת', 'אף מהנדס לא יודע אנגלית']],
  ['כל מי שגר מעל דנה גר גם מעל רון. יעל גרה מעל דנה. מה בהכרח נכון?', 'יעל גרה מעל רון', ['רון גר מעל יעל', 'דנה גרה מעל רון', 'יעל ורון גרים באותה קומה']],
  ['המילה הקרובה ביותר במשמעותה ל"ארעי":', 'זמני', ['קבוע', 'מקרי', 'ארצי']],
  ['המילה ההפוכה במשמעותה ל"ממושך":', 'קצר', ['מתמשך', 'ארוך', 'כבד']],
  ['"למרות שהתאמן כל הקיץ, ___ בתחרות." מה משלים את המשפט?', 'הוא הפסיד', ['הוא ניצח בקלות', 'הוא התאמן הרבה', 'הקיץ היה חם']],
  ['המילה הקרובה ביותר במשמעותה ל"להתמיד":', 'להמשיך בעקביות', ['להתחיל מחדש', 'לוותר בזמן', 'למהר']],
];

function verbalItem(next) {
  const it = next();
  if (it.length === 3 && it[0].includes(' : ')) {
    const [pair, right, wrong] = it;
    const prompt = [el('p', 'mt-q', 'מצא/י את הזוג שהיחס בין המילים בו דומה ביותר ליחס בין:'), el('div', 'ps-pair', pair)];
    return { prompt, choices: shuffle([right, ...wrong]), answer: right };
  }
  const [q, right, wrong] = it;
  return { prompt: [el('p', 'mt-q', q)], choices: shuffle([right, ...wrong]), answer: right };
}

// ---------- Quantitative reasoning (generated) ----------

const QUANT = [
  () => {
    const x = pick([40, 60, 80, 120, 200, 250]);
    const p = pick([10, 20, 25, 50]);
    const right = Math.round(x * (1 + p / 100));
    return { q: `מחיר של ${x} ₪ עלה ב־${p}%. מה המחיר החדש?`, right, spread: 3, step: 5 };
  },
  () => {
    const a = rand(1, 4);
    const b = rand(1, 4) + (a === 1 ? 1 : 0);
    const k = rand(3, 6);
    return { q: `היחס בין בנים לבנות בכיתה הוא ${a}:${b}. בכיתה ${(a + b) * k} תלמידים. כמה בנות?`, right: b * k, spread: 4 };
  },
  () => {
    const [v, d] = pick([[60, rand(2, 9) * 10], [90, pick([30, 45, 60, 75])], [120, pick([40, 60, 80, 100])]]);
    return { q: `רכבת נוסעת במהירות קבועה של ${v} קמ״ש. כמה דקות ייקח לה לעבור ${d} ק״מ?`, right: Math.round((d / v) * 60), spread: 3, step: 5 };
  },
  () => {
    const c = rand(2, 5);
    const x = rand(2, 9);
    const a = rand(1, 12);
    return { q: `${c}x + ${a} = ${c * x + a}. מה הערך של x?`, right: x, spread: 3, ltr: true };
  },
  () => {
    const m = rand(6, 15);
    const a = rand(2, m + 4);
    const b = rand(2, m + 4);
    const c = rand(2, m + 4);
    const d = 4 * m - a - b - c;
    if (d <= 0) return QUANT[3]();
    return { q: `הממוצע של ארבעה מספרים הוא ${m}. שלושה מהם הם ${a}, ${b} ו־${c}. מה המספר הרביעי?`, right: d, spread: 4 };
  },
  () => {
    const kind = rand(0, 2);
    if (kind === 0) {
      const a = rand(2, 5);
      const r = pick([2, 3]);
      const s = [a, a * r, a * r * r, a * r ** 3];
      return { q: `מה המספר הבא בסדרה: ${s.join(', ')}, ?`, right: a * r ** 4, spread: 3, step: a, ltr: true };
    }
    if (kind === 1) {
      const a = rand(2, 5);
      const s = [a];
      for (let i = 0; i < 4; i++) s.push(s[s.length - 1] * 2 - 1);
      return { q: `מה המספר הבא בסדרה: ${s.slice(0, 4).join(', ')}, ?`, right: s[4], spread: 3, ltr: true };
    }
    const a = rand(1, 9);
    const d = rand(2, 4);
    const s = [a, a + d, a + 3 * d, a + 6 * d];
    return { q: `מה המספר הבא בסדרה: ${s.join(', ')}, ?`, right: a + 10 * d, spread: 3, ltr: true };
  },
  () => {
    const side = rand(4, 10);
    return { q: `שטח של ריבוע הוא ${side * side} סמ״ר. מה ההיקף שלו, בס״מ?`, right: side * 4, spread: 3, step: 2 };
  },
  () => {
    const workers = pick([2, 3, 4]);
    const days = pick([6, 12, 18]);
    const more = workers * 2;
    return { q: `${workers} פועלים בונים קיר ב־${days} ימים. בכמה ימים יבנו אותו ${more} פועלים, באותו קצב?`, right: (workers * days) / more, spread: 3 };
  },
];

function quantItem() {
  const it = pick(QUANT)();
  const q = el('p', 'mt-q', it.q);
  if (it.ltr) q.classList.add('ps-ltr-nums');
  return { prompt: [q], choices: numberChoices(it.right, it.spread ?? 4, it.step ?? 1), answer: String(it.right) };
}

// ---------- English (the three-domain version only) ----------

const ENGLISH = [
  ['Choose the word closest in meaning to "rapid".', 'fast', ['heavy', 'quiet', 'early']],
  ['Choose the word closest in meaning to "reluctant".', 'unwilling', ['eager', 'careful', 'famous']],
  ['Choose the word opposite in meaning to "ancient".', 'modern', ['old', 'broken', 'large']],
  ['The results were ___ than we expected.', 'better', ['good', 'best', 'well']],
  ['"She hardly ever misses a class." Which sentence means the same?', 'She almost always attends class.', ['She often misses class.', 'She never attends class.', 'She is always late to class.']],
  ['"The lab will close early on Friday, so all experiments must end by noon." By when must experiments end on Friday?', 'By noon', ['By the evening', 'By Monday', 'There is no time limit']],
  ['Which sentence is correct?', 'He has lived here since 2020.', ['He have lived here since 2020.', 'He living here since 2020.', 'He has live here since 2020.']],
  ['Choose the word closest in meaning to "obtain".', 'get', ['lose', 'hide', 'spend']],
];

function englishItem(next) {
  const [q, right, wrong] = next();
  return { prompt: [el('p', 'mt-q ps-en', q)], choices: shuffle([right, ...wrong]), answer: right };
}

// ---------- The writing task (two-domain only): pick the argued paragraph ----------

export const WRITING = [
  {
    topic: 'האם בתי הספר צריכים לאסור טלפונים בכיתה?',
    best: 'אני בעד הגבלה, לא איסור מוחלט. הטלפון מסיח את הדעת ופוגע בריכוז, ולכן בזמן השיעור כדאי שיהיה בתיק. מצד שני, יש שיעורים שבהם הוא כלי עבודה, למשל לחיפוש מידע. לכן הפתרון הוא כלל ברור: הטלפון בתיק, אלא אם המורה מבקש/ת אחרת.',
    opinion: 'טלפונים בכיתה זה פשוט מעצבן. כולם יודעים שזה רע, ולכן צריך לאסור אותם וזהו. אין על מה להתווכח.',
    off: 'הטלפון הראשון הומצא לפני יותר ממאה שנה. היום יש לטלפונים מצלמות טובות מאוד, והמחיר שלהם עולה כל שנה.',
  },
  {
    topic: 'האם כדאי לקצר את חופשת הקיץ?',
    best: 'קיצור קטן של החופשה יכול לעזור. בחופשה ארוכה שוכחים חלק מהחומר, ובספטמבר מבזבזים שבועות על חזרה. מנגד, החופשה היא זמן לעבודה, להתנדבות ולמנוחה. לכן הייתי מקצר/ת בשבועיים בלבד, ומוסיף/ה חופשות קצרות במהלך השנה.',
    opinion: 'החופשה ארוכה מדי ומשעממת. צריך לקצר אותה, כי ככה אני מרגיש/ה.',
    off: 'בקיץ חם מאוד, ולכן הרבה אנשים נוסעים לחו״ל או הולכים לים. גם המזגנים עובדים יותר.',
  },
  {
    topic: 'עדיף ללמוד בקבוצה או לבד?',
    best: 'זה תלוי במטרה. כשלומדים חומר חדש, קבוצה עוזרת: מישהו מסביר את מה שלא הבנתי, וכשאני מסביר/ה לאחרים אני מבין/ה טוב יותר. אבל לפני מבחן צריך גם זמן לבד, כדי לתרגל בקצב שלי. לכן הכי טוב לשלב: קודם בקבוצה, ואחר כך לבד.',
    opinion: 'ללמוד בקבוצה זה הכי כיף, ולכן זה הכי טוב. מי שלומד לבד פשוט משתעמם.',
    off: 'בספרייה העירונית יש חדרי לימוד, ואפשר להזמין אותם מראש. יש שם גם מכונת קפה.',
  },
];

/** The sections for the chosen format. `two`: two-domain (December and April). */
export function examModules(two) {
  const verbal = deck([...ANALOGIES, ...VERBAL]);
  const english = deck(ENGLISH);
  const modules = [
    {
      id: 'verbal',
      title: 'חשיבה מילולית',
      intro: ['אנלוגיות, הסקת מסקנות ואוצר מילים. 6 שאלות.', 'בכל שאלה רק תשובה אחת נכונה. במשחק אין קנס על ניחוש.'],
      make: () => verbalItem(verbal),
      count: 6,
      seconds: 150,
    },
    {
      id: 'quant',
      title: 'חשיבה כמותית',
      intro: ['אחוזים, יחסים, מהירות, משוואות וסדרות. 6 שאלות.', 'כדאי לכתוב חישוב קצר על הטיוטה.'],
      make: quantItem,
      count: 6,
      seconds: 180,
    },
  ];
  if (!two) {
    modules.push({
      id: 'english',
      title: 'אנגלית',
      intro: ['אוצר מילים, משפטים וקטע קצר. 6 שאלות.', 'במבנה הדו־תחומי (מדצמבר 2026) אין פרק כזה: האנגלית עוברת לאמירנט.'],
      make: () => englishItem(english),
      count: 6,
      seconds: 150,
    });
  }
  return modules;
}

/**
 * The game's own score: two-domain = verbal (75% sections, 25% writing) and quantitative, equal weight (as NITE
 * describes the weights); three-domain = the average of the three. Then a gentle curve onto 200–800.
 */
export function psychScore(results, writing, two) {
  const r = (id) => results[id]?.score ?? 0;
  const f = two ? 0.5 * (0.75 * r('verbal') + 0.25 * (writing ?? 0)) + 0.5 * r('quant') : (r('verbal') + r('quant') + r('english')) / 3;
  return Math.round(200 + 600 * Math.pow(Math.max(0, Math.min(1, f)), 0.85));
}
