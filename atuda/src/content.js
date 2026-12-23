// העתודה: בוחרים תוכנית. The nine programmes, their official gates, the questions and the people.
//
// Everything official comes from the report "מיוני העתודה האקדמית 2026" (research 23.12.2026); each line on screen carries
// its own label and date. What the programmes really ask is not published anywhere, so every test and interview question
// here is the game's own, and so are the scores, the pass lines, the people and the in-game dates.

export const TRUTH = 'השלב אמיתי. השאלות של המשחק.';
export const YEARLY = 'הספים מתעדכנים כל שנה. בדקו באתר מתגייסים.';
export const NO_ENGLISH = 'מדצמבר 2026 הפסיכומטרי בלי אנגלית. צה״ל עוד לא פרסם איך זה משפיע על הספים.';

/** The game's own candidate, when there is no result from the earlier stages (or the player prefers the example). */
export const EXAMPLE = { psy: 662, dapar: 80 };
export const SUBJECTS = ['מתמטיקה', 'פיזיקה', 'אנגלית'];

// ---------- The nine doors ----------
// psy / dapar: the official gate. `side`: the psychometric from which the second door works (אלונים only).
// `playable`: this programme has a screening in the game; the others are information only.

export const PROGRAMS = [
  {
    id: 'silon', name: 'סילון', icon: '✈️', color: '#2b5fa8', playable: true,
    study: 'אווירונאוטיקה וחלל', where: 'הטכניון', years: '4.5–5 שנים',
    psy: 650, dapar: 70, five: 'מתמטיקה, פיזיקה ואנגלית', source: 'רשמי, חוברת 2026–2027',
    form: 'אווירונאוטיקה וחלל · סילון',
    way: ['לדרג את סילון בטופס', 'מבחן מקצועי', 'ועדת קבלה', 'קבלה לטכניון'],
    waySource: 'רשמי, 24.3.2026',
    rule: 'מי שלא מדרג/ת את סילון בטופס, לא זכאי/ת להתמיין אליה.',
  },
  {
    id: 'brakim', name: 'ברקים', icon: '⚡', color: '#b5482a', playable: true,
    study: 'הנדסת מכונות', where: 'הטכניון או בן־גוריון', years: '',
    psy: 675, dapar: 70, five: 'מתמטיקה, פיזיקה ואנגלית', source: 'רשמי, חוברת 2026–2027',
    form: 'הנדסת מכונות · ברקים',
    way: ['טופס ותיק מסמכים', 'יום מבדקים', 'ראיון אישי', 'קבלה למוסד'],
    waySource: 'רשמי, 14.4.2026',
    rule: 'שולחים גם תיק מסמכים נפרד. עדיפות ראשונה נותנת "יתרון ברור".',
  },
  {
    id: 'galaxia', name: 'גלקסיה', icon: '🌌', color: '#4a3a8c', playable: true,
    study: 'פיזיקה', where: 'בן־גוריון', years: '4 שנים',
    psy: 650, dapar: 70, five: 'פיזיקה', source: 'רשמי, 10.4.2025 וחוברת 2026–2027',
    form: 'פיזיקה · גלקסיה',
    way: ['לסמן בשאלון', 'ראיון עם עתודאי/ת לפיזיקה', 'מאבחנת ופסיכולוג/ית', 'קבלה לבן־גוריון'],
    waySource: 'רשמי, 10.4.2025',
    rule: 'צריך לסמן את גלקסיה בשאלון העתודה. בלי זה אין זימון.',
  },
  {
    id: 'alonim', name: 'אלונים', icon: '🌳', color: '#2f6f4f', playable: true,
    study: 'הנדסת נתונים ובינה מלאכותית', where: 'הטכניון', years: '4.5 שנים',
    psy: 680, side: 600, dapar: null, daparText: 'לא מוזכר בדף החדש (בחוברת הקודמת: 70)', five: 'מתמטיקה', source: 'רשמי, 21.12.2026',
    psyText: '680, או 600 ועוד 75 במבחן הסיווג',
    form: 'הנדסת נתונים · אלונים',
    way: ['לתעדף בשאלון', '680, או 600 ומבחן סיווג', 'כנס מבחנים בזום', 'ראיון בזום'],
    waySource: 'רשמי, 21.12.2026',
    rule: 'צריך לתעדף את אלונים בשאלון העתודה.',
  },
  {
    id: 'raamim', name: 'רעמים', icon: '⛈️', color: '#7d6312', playable: false,
    study: 'הנדסת חשמל', where: 'בן־גוריון', years: '5 שנים',
    psy: 650, dapar: 70, five: null, source: 'רשמי, חוברת 2026–2027',
    info: 'זימון באפריל–אוגוסט, ואחריו ועדה של צה״ל ומכסה (רשמי, 11.10.2026). האוניברסיטה מוסיפה: ראיונות, מבחן פסיכוטכני ופסיכולוג/ית, וכ־30 מלש״בים בתוכנית (רשמי, ללא תאריך).',
  },
  {
    id: 'bio', name: 'ביו', icon: '🧬', color: '#4d7a2a', playable: false,
    study: 'מדעי המחשב וביולוגיה חישובית', where: 'האוניברסיטה העברית', years: '',
    psy: 720, dapar: 70, five: null, source: 'רשמי, חוברת 2026–2027',
    info: 'מבחנים אישיותיים וקוגניטיביים במהלך י״ב, ובסוף ראיון אישי (רשמי, חוברת 2026–2027). הבוגרים משרתים שש שנים (אתר התוכנית, ללא תאריך).',
  },
  {
    id: 'gvishim', name: 'גבישים', icon: '💎', color: '#1d7580', playable: false,
    study: 'הנדסת חומרים', where: 'הטכניון', years: '5 שנים',
    psy: 650, dapar: 70, five: null, source: 'רשמי, חוברת 2026–2027',
    info: 'ראיון קבלה, וצריך גם ציון גבוה במיון האישיותי (רשמי, חוברת 2026–2027).',
  },
  {
    id: 'avivim', name: 'אביבים', icon: '🌸', color: '#a83e6b', playable: false,
    study: 'תעשייה וניהול', where: 'הטכניון', years: '4.5 שנים',
    psy: 660, dapar: 70, five: null, source: 'רשמי, חוברת 2026–2027',
    info: 'ראיון אישיותי, ראיון פסיכולוגי, ועדה בטכניון וועדה סופית (רשמי, חוברת 2026–2027). צריך לדרג באחת משלוש העדיפויות הראשונות (רשמי, ללא תאריך).',
  },
  {
    id: 'bina', name: 'בינה', icon: '🦷', color: '#2c6f8f', playable: true,
    study: 'רפואת שיניים', where: 'האוניברסיטה העברית', years: '6 שנים',
    psy: 640, dapar: 60, five: null, fiveText: 'תעודת בגרות מלאה', source: 'רשמי, 19.5.2026 וחוברת 2026–2027',
    form: 'רפואת שיניים · בינה',
    way: ['שתי הרשמות: עתודה ואוניברסיטה', 'מבחן תפיסה מרחבית', 'יום ראיונות ושאלון', 'ציון משוקלל'],
    waySource: 'רשמי, 19.5.2026 ומחזור תשפ״ח',
    rule: 'צריך להירשם גם לאוניברסיטה, לא רק לעתודה.',
  },
];

export const program = (id) => PROGRAMS.find((p) => p.id === id);

/** Is this door open for these numbers? 'open' | 'closed' | 'other' (the second door of אלונים). */
export function doorFor(p, me) {
  if (me.psy >= p.psy && (p.dapar == null || me.dapar >= p.dapar)) return 'open';
  if (p.side && me.psy >= p.side) return 'other';
  return 'closed';
}

/** One line that explains a door, in numbers. */
export function whyDoor(p, me) {
  const state = doorFor(p, me);
  if (state === 'other') return `${me.psy} נמוך מ־${p.psy}, אבל לא מ־${p.side}: עם 75 במבחן הסיווג נכנסים ל${p.name} מהדלת השנייה.`;
  if (state === 'open') return `${me.psy} מגיע ל־${p.psy}${p.dapar ? `, והדפ״ר ${me.dapar} מגיע ל־${p.dapar}` : ''}. ${p.name} פתוחה.`;
  if (me.psy < p.psy) return `${me.psy} נמוך מ־${p.side ?? p.psy}, אז ${p.name} סגורה כרגע.`;
  return `הדפ״ר ${me.dapar} נמוך מ־${p.dapar}, אז ${p.name} סגורה כרגע.`;
}

// ---------- Facts ----------

export const FACTS = {
  many: {
    title: 'עתודה זה לא דבר אחד',
    points: [
      'רשמי (9.7.2025): תוכניות העילית של העתודה דורשות מיון נוסף, מעל המיון האישיותי הכללי.',
      'רשמי (9.7.2025): 28.2 בכיתה י״ב הוא היום האחרון להירשם לעתודה ולשנות עדיפויות.',
      'רשמי (5.4.2026): הסף הכללי של העתודה הוא 590. לתוכניות העילית הוא לא מספיק.',
      'אם תוכנית עילית לא מתאימה או לא מקבלת, ממשיכים בעתודה לפי שאר העדיפויות (רשמי, 2025–2026).',
    ],
  },
  silon: {
    title: 'סילון: לא מתכוננים למבחן',
    points: [
      'רשמי (24.3.2026): "מעבר מבחן מקצועי. אין צורך להתכונן למבחן!"',
      'רשמי (24.3.2026): יש גם "ריאיון בוועדת הקבלה". הקבלה לטכניון היא תנאי הכרחי.',
      'לא נמצא מקור: מה יש במבחן, כמה זמן הוא נמשך ואיפה הוא מתקיים.',
    ],
  },
  brakim: {
    title: 'ברקים: תיק, ואז יום מבדקים',
    points: [
      'רשמי (14.4.2026): שולחים שני טפסים, גיליון ציונים של י״א, וציון או שובר פסיכומטרי.',
      'רשמי (14.4.2026): באפריל–אוגוסט נשלח זימון ליום מבדקים ולראיון אישי.',
      'לא נמצא מקור: מה יש ביום המבדקים. עדות מ־6.12.2017 (ישן): גם מי שהציון שלו נמוך יותר יכול להתקבל בזכות האישיות.',
    ],
  },
  galaxia: {
    title: 'גלקסיה: מראיין/ת שיודע/ת פיזיקה',
    points: [
      'רשמי (10.4.2025): את הראיון המקצועי והאישיותי עושים עתודאי/ת לפיזיקה ונציג/ה של המינהלת.',
      'רשמי (10.4.2025): אחר כך יש מבחנים, שיחה עם מאבחנת וראיון עם פסיכולוג/ית.',
      'לא נמצא מקור: שאלות אמיתיות מהראיון. גם הניקוד על תיקון אחרי רמז הוא של המשחק.',
    ],
  },
  alonim: {
    title: 'אלונים: הכול מהמסך בבית',
    points: [
      'רשמי (21.12.2026): כנס המבחנים והראיון האישי מתקיימים בזום.',
      'רשמי, ישן (21.10.2018): למחזור הראשון נבחרו 18 מתוך 150 מועמדים.',
      'לא נמצא מקור: מה יש בכנס, כמה זמן הוא נמשך ומי מראיין/ת.',
    ],
  },
  second: {
    title: 'מבחן הסיווג של הטכניון',
    points: [
      'רשמי (נקרא 23.12.2026): 25 שאלות אמריקאיות ב־3 שעות, בכיתות הטכניון. בלי מחשבון ובלי דף נוסחאות.',
      'רשמי (נקרא 23.12.2026): אפשר לגשת כמה פעמים, והציון הגבוה נחשב. אין ערעור.',
      'לא נמצא מקור: עד איזה מועד אלונים מקבלת את הציון.',
    ],
  },
  bina: {
    title: 'בינה: מועד אחד, ו־80/20',
    points: [
      'רשמי (מחזור תשפ״ח): המבחן המרחבי ב־18.6.2027, במועד אחד. כ־85% מבעלי הציונים הגבוהים ממשיכים.',
      'רשמי (מחזור תשפ״ח): ביום הראיונות הראיון שווה 80% והשאלון 20%. הציון הסופי: 75% היום הזה, 25% הנתונים הלימודיים.',
      'לא נמצא מקור: סוגי השאלות במבחן המרחבי, ומי משלם את דמי השלבים (500 ו־850 ש״ח) כשמגיעים מהעתודה.',
    ],
  },
  move: {
    title: 'לעבור מגמה באמצע?',
    points: ['רשמי (2024): ככלל, אין מעבר בין מגמות בזמן הלימודים, אלא במקרים חריגים.'],
  },
};

/** What waits after getting in (official). */
export const AFTER = {
  alonim: ['טירונות 02 אחרי שנה א׳, וקורס קצינים אחרי הלימודים.', 'בתואר השני: מלגת קיום של 6,000 ₪ לחודש.', 'רשמי, 21.12.2026'],
  brakim: ['טירונות של 4 שבועות, וקורס קצינים בקיץ השני.', '32 חודשי חובה ועוד 3 שנות קבע. העומס בלימודים גבוה בכ־30%.', 'רשמי, 14.4.2026'],
  silon: ['טירונות, סדרת חילות, וקורס קצינים אחרי שנה ב׳.', 'שנתיים ושמונה חודשים ועוד 3 שנות קבע. כדי להישאר צריך ממוצע 85.', 'רשמי, 24.3.2026 ו־9.7.2026'],
  galaxia: ['קורס קצינים בחזרה לשירות, חובה ו־3 שנות קבע.', 'במהלך התואר עוברים סיווג ביטחוני.', 'רשמי, 10.4.2025'],
  bina: ['טירונות 02 בבה״ד 10 אחרי שנה א׳, וקורס קצינים אחרי שנה ב׳.', 'שירות חובה ו־3 שנות קבע, כרופאי שיניים.', 'רשמי, 19.5.2026'],
};

// ---------- The form (28.2) ----------

export const MAJORS = [
  { id: 'me', label: 'הנדסת מכונות' },
  { id: 'ee', label: 'הנדסת חשמל' },
  { id: 'cs', label: 'מדעי המחשב' },
  { id: 'ph', label: 'פיזיקה' },
];

/** The folder of ברקים. `need`: one of the four papers on the official list. The other papers are the game's own. */
export const PAPERS = [
  { id: 'a', icon: '📄', label: 'טופס הרשמה', sub: 'חלק א׳', need: true },
  { id: 'b', icon: '📄', label: 'טופס הרשמה', sub: 'חלק ב׳', need: true },
  { id: 'blank', icon: '📃', label: 'טופס הרשמה', sub: 'חלק ב׳ · ריק', why: 'הטופס הזה ריק' },
  { id: 'g11', icon: '📊', label: 'גיליון ציונים מסכם', sub: 'כיתה י״א', need: true },
  { id: 'g10', icon: '📊', label: 'גיליון ציונים מסכם', sub: 'כיתה י׳', why: 'ביקשו את הגיליון של י״א' },
  { id: 'psy', icon: '🧾', label: 'פסיכומטרי', sub: 'הציון הרשמי', need: true },
  { id: 'sim', icon: '🧾', label: 'פסיכומטרי', sub: 'סימולציה מקורס', why: 'סימולציה היא לא ציון' },
  { id: 'rec', icon: '✉️', label: 'מכתב המלצה', sub: 'מהמורה לפיזיקה', extra: true },
];

// ---------- The university has to agree too ----------
// Official bars (Technion, winter תשפ״ז): נתונים 91, מכונות 87, אווירונאוטיקה 87. The bar for physics was not found in the
// report, and the formula and the averages are the game's own.

export const UNI = {
  alonim: { name: 'הטכניון · הנדסת נתונים', bar: 91, source: 'הרף רשמי (חורף תשפ״ז)' },
  silon: { name: 'הטכניון · אווירונאוטיקה', bar: 87, source: 'הרף רשמי (חורף תשפ״ז)' },
  brakim: { name: 'הטכניון · הנדסת מכונות', bar: 87, source: 'הרף רשמי (חורף תשפ״ז)' },
  galaxia: { name: 'בן־גוריון · פיזיקה', bar: 87, source: 'הרף של המשחק. לא נמצא מקור' },
  bina: { name: 'האוניברסיטה העברית · רפואת שיניים', bar: null, source: '' },
};
export const BAGRUT = { base: 102, better: 112 };
export const sechem = (psy, bagrut) => Math.round((0.7 * bagrut + psy / 25 - 11.2) * 10) / 10;
/** The academic part (0..1) of the final score of בינה. The game's own scale. */
export const academic = (psy, bagrut) => Math.max(0, Math.min(1, ((psy - 600) / 200) * 0.5 + (bagrut - 90) / 30 * 0.6));

// ---------- The four questions of the engineering day (סילון / ברקים) ----------

/** Built with a random variant every time; the first variant is the one from the report. */
export function engineeringSet(rand = Math.random) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const n = pick([5, 4, 5, 6]);
  const kmh = pick([72, 36, 54, 90, 108]);
  const v = pick([2, 3]);
  const x = pick([2, 3]);
  const ms = kmh / 3.6;
  const speeds = [ms, kmh * 3.6, kmh / 2, kmh / 6].map((s) => Math.round(s * 10) / 10);
  return [
    {
      kind: 'gears', n, title: 'גלגלי שיניים',
      q: `${n} גלגלי שיניים בשורה. הראשון מסתובב עם כיוון השעון. לאן מסתובב האחרון?`,
      options: ['עם כיוון השעון', 'נגד כיוון השעון', 'הוא נתקע'],
      answer: n % 2 ? 0 : 1,
      why: `כל שני גלגלים שנוגעים זה בזה מסתובבים הפוך. הגלגל ה־${n} ${n % 2 ? 'מסתובב כמו הראשון' : 'הפוך מהראשון'}.`,
    },
    {
      kind: 'speed', kmh, ms, title: 'מד מהירות',
      q: `כמה זה ${kmh} קמ״ש במטרים לשנייה?`,
      options: [...new Set(speeds)].slice(0, 4).sort((a, b) => a - b).map(String),
      answerText: String(Math.round(ms * 10) / 10),
      why: `מחלקים ב־3.6: ‎${kmh} ÷ 3.6 = ${ms}.`,
    },
    {
      kind: 'energy', v, title: 'אנרגיה',
      q: v === 2 ? 'המהירות הוכפלה. פי כמה גדלה האנרגיה הקינטית?' : 'המהירות גדלה פי 3. פי כמה גדלה האנרגיה הקינטית?',
      options: [...new Set([v, v * v, v * 2, v * v * v])].sort((a, b) => a - b).map((k) => `פי ${k}`),
      answerText: `פי ${v * v}`,
      why: `האנרגיה תלויה במהירות בריבוע: ${v} × ${v} = ${v * v}.`,
    },
    {
      kind: 'spring', x, title: 'קפיץ',
      q: `מתחו קפיץ פי ${x} יותר. פי כמה גדל הכוח שהוא מפעיל? (בתחום הליניארי)`,
      options: ['אותו כוח', `פי ${x}`, `פי ${x * x}`, `פי ${x * x * x}`],
      answer: 1,
      why: 'בקפיץ הכוח גדל באותו יחס כמו המתיחה.',
    },
  ].map((item) => ({ ...item, answer: item.answer ?? item.options.indexOf(item.answerText) }));
}

// ---------- The physics talk (גלקסיה) ----------
// Each question: pick an answer, and then how to explain it. A wrong answer gets a hint and one more chance.

export const PHYSICS = [
  {
    id: 'up', scene: 'lift', move: 'up',
    q: 'עומדים על משקל במעלית שמאיצה כלפי מעלה. מה המשקל מראה?',
    options: ['יותר מהרגיל', 'כרגיל', 'פחות מהרגיל'], answer: 0,
    hint: 'איזה כוח צריך להיות גדול יותר כדי להאיץ למעלה?',
    why: [
      { text: 'הרצפה גם נושאת אותי וגם מאיצה אותי, אז היא דוחפת חזק יותר', score: 1 },
      { text: 'ככה מרגישים במעלית', score: 0.5 },
      { text: 'כוח הכבידה גדל כשעולים', score: 0 },
    ],
  },
  {
    id: 'steady', scene: 'lift', move: 'steady',
    q: 'ועכשיו היא עולה במהירות קבועה. מה המשקל מראה?',
    options: ['יותר מהרגיל', 'כרגיל', 'פחות מהרגיל'], answer: 1,
    hint: 'מה התאוצה עכשיו?',
    why: [
      { text: 'אין תאוצה, אז הכוחות מאזנים זה את זה', score: 1 },
      { text: 'כי כבר לא מרגישים כלום', score: 0.5 },
      { text: 'המנוע מבטל את המשקל', score: 0 },
    ],
  },
  {
    id: 'balloon', scene: 'car', move: 'go',
    q: 'בלון הליום קשור לרצפת מכונית סגורה שמאיצה קדימה. לאן הוא נוטה?',
    options: ['קדימה', 'אחורה', 'הוא נשאר ישר'], answer: 0,
    hint: 'לאן נדחף האוויר?',
    why: [
      { text: 'האוויר נדחק אחורה, הלחץ שם גדל, והוא דוחף את הבלון קדימה', score: 1 },
      { text: 'ראיתי את זה פעם בסרטון', score: 0.5 },
      { text: 'לבלון אין מסה', score: 0 },
    ],
  },
];
/** The game's own rule: right at once 1; right after the hint 0.9; wrong twice 0. The explanation moves it a little. */
export const PHYSICS_SCORE = { first: 1, hint: 0.9, stubborn: 0 };

export const DIAGNOSTICIAN = {
  q: 'לפני מבחן גדול, מה עוזר לך?',
  options: ['לישון טוב, ולעבור רק על מה שלא ברור', 'לדבר עם מישהו שכבר היה שם', 'עדיין מחפש/ת מה עוזר לי'],
};

// ---------- The Zoom conference (אלונים) ----------

export const CLAIMS = [
  { text: 'בערים שיש בהן יותר כבאים יש גם יותר שריפות. אז הכבאים גורמים לשריפות.', cause: false, why: 'עיר גדולה: גם יותר כבאים וגם יותר שריפות.' },
  { text: 'הגרילו 400 נבדקים לשתי קבוצות. מי שקיבל/ה תזכורת הגיע/ה יותר לתור. אז התזכורת עוזרת.', cause: true, why: 'ההגרלה עושה את הקבוצות דומות, ונשאר רק הבדל אחד: התזכורת.' },
  { text: 'מי שאוכל/ת ארוחת בוקר מקבל/ת ציונים גבוהים יותר. אז ארוחת בוקר מעלה ציונים.', cause: false, why: 'אולי מי שקם/ה מוקדם גם אוכל/ת וגם לומד/ת יותר. לא הייתה הגרלה.' },
];

/** A small delivery table with one row whose speed does not follow from the distance and the time. */
export function oddTable(rand = Math.random) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const rows = [];
  const seen = new Set();
  while (rows.length < 6) {
    const minutes = pick([30, 60, 90, 120]);
    const speed = pick([40, 50, 60, 80, 100]);
    const km = (speed * minutes) / 60;
    if (seen.has(km + '/' + minutes)) continue;
    seen.add(km + '/' + minutes);
    rows.push({ km, minutes, speed });
  }
  const odd = Math.floor(rand() * rows.length);
  const right = rows[odd].speed;
  rows[odd] = { ...rows[odd], speed: pick([40, 50, 60, 80, 100].filter((s) => Math.abs(s - right) >= 20)) };
  return { rows, odd, right };
}

// ---------- The questionnaire of בינה (20%) ----------

export const SHAUL = [
  { id: 's1', text: 'אני מתכנן/ת את השבוע מראש.', pair: 'plan' },
  { id: 's2', text: 'קל לי לדבר עם אנשים שאני לא מכיר/ה.' },
  { id: 's3', text: 'אף פעם לא כעסתי על אף אחד.', tooGood: true },
  { id: 's4', text: 'אני נזכר/ת במטלות ברגע האחרון.', pair: 'plan', reverse: true },
  { id: 's5', text: 'כשמישהו בלחץ, אני קודם מקשיב/ה.' },
];
export const SHAUL_SCALE = ['ממש לא', 'פחות', 'די נכון', 'מאוד נכון'];

// ---------- The interviews ----------
// score 0..2 (the first ranking question can also cost 2). `say`: what the interviewer answers.

const WHY = {
  alonim: 'אני אוהב/ת למצוא את הסיפור שמאחורי נתונים, ורוצה תפקיד שמחליטים בו לפי זה',
  silon: 'מסקרן אותי למה דברים עפים, ואני רוצה לעבוד על זה גם בשירות',
  brakim: 'אני מפרק/ת ובונה דברים מגיל קטן, ורוצה לתכנן ציוד שמשתמשים בו באמת',
  galaxia: 'על פיזיקה אני קורא/ת גם בלי מבחן, ואני רוצה תפקיד שצריך אותה',
  bina: 'אני רוצה לטפל באנשים, ולעשות את זה קודם בצבא',
};

export const COMMON = {
  why: (id) => ({
    id: 'why', topic: 'מוטיבציה',
    q: 'למה דווקא התוכנית הזאת?',
    options: [
      { text: WHY[id], score: 2, say: 'זו סיבה. תודה.' },
      { text: id === 'bina' ? 'התנאים טובים, ויוצאים עם מקצוע' : 'המענק, וההמשך לתואר שני', score: 1, say: 'הגיוני. ומה עם התחום עצמו?' },
      { text: 'זו התוכנית הכי יוקרתית', score: 0, say: 'אומרים את זה בכל התוכניות.' },
    ],
  }),
  failed: {
    id: 'failed', topic: 'כנות',
    q: 'ספר/י על משהו שלא הצליח לך.',
    options: [
      { text: 'הובלתי פרויקט שנתקע. ביקשתי עזרה מאוחר מדי, ומאז אני מבקש/ת בזמן', score: 2, say: 'יפה שאת/ה יודע/ת לספר מה השתנה.' },
      { text: 'פרויקט אחד נכשל, באשמת הקבוצה', score: 0, say: 'ומה היה החלק שלך?' },
      { text: 'האמת? עד היום תמיד הצלחתי', score: 0, say: 'תמיד. רשמתי.', always: true },
    ],
  },
  load: {
    id: 'load', topic: 'עומס',
    q: 'העומס כאן גבוה. איך תסתדר/י?',
    options: [
      { text: 'לוח שבועי, לומדים בשלישייה, ואומרים מוקדם כשקשה', score: 2, say: 'זה נשמע כמו תוכנית.' },
      { text: 'אני אסתדר', score: 1, say: 'איך?' },
      { text: 'אם יהיה קשה, אעבור למגמה אחרת', score: 0, say: 'זה לא כל כך פשוט.', move: true },
    ],
  },
  always: {
    q: 'קודם אמרת שתמיד הצלחת. ומה יקרה במבחן הראשון שלא ילך?',
    options: [
      { text: 'בעצם, היו דברים שלא הלכו. פשוט קשה לי להגיד את זה', score: 1, say: 'תודה שאמרת.' },
      { text: 'זה לא יקרה', score: 0, say: 'הבנתי.' },
    ],
  },
};

export const ALONIM_Q = [
  {
    id: 'model', topic: 'חשיבה על נתונים',
    q: 'מודל צודק ב־99% מהמקרים. הוא טוב?',
    options: [
      { text: 'תלוי. אם האירוע נדיר, גם מודל שתמיד אומר "לא" יצדק ב־99%', score: 2, say: 'בדיוק. קודם שואלים כמה האירוע נפוץ.' },
      { text: 'כנראה. הייתי בודק/ת על עוד נתונים', score: 1, say: 'לבדוק זה טוב. אבל מה בודקים?' },
      { text: 'ברור. 99% זה כמעט מושלם', score: 0, say: 'מושלם במה?' },
    ],
  },
  {
    id: 'stuck', topic: 'יושר מקצועי',
    options: [
      { text: 'עד איפה הגעתי, ומה חסר לי', score: 2, say: 'ככה אפשר לעבוד איתך.' },
      { text: 'ניחוש, וכותבים שזה ניחוש', score: 1, say: 'לפחות כתוב שזה ניחוש.' },
      { text: 'משהו שנשמע טוב', score: 0, say: 'ומי שיקרא, איך יידע?' },
    ],
  },
];

export const BROKEN = {
  id: 'broken', topic: 'הנדסה',
  q: 'חלק שתכננת נשבר בניסוי, ומחר מציגים. מה עושים?',
  options: [
    { text: 'אומרים מה נשבר, ומציגים את מה שלמדנו', score: 2, say: 'ככה עובדים אצלנו.' },
    { text: 'עובדים כל הלילה ומנסים לתקן', score: 1, say: 'ואם גם זה יישבר?' },
    { text: 'מציגים את השרטוט, ולא מזכירים את הניסוי', score: 0, say: 'אנחנו שואלים תמיד על הניסוי.' },
  ],
};

export const GALAXIA_Q = {
  wrong: {
    id: 'hint', topic: 'ללמוד מטעות',
    q: 'בראיון הפיזיקה טעית. איך זה הרגיש?',
    options: [
      { text: 'הרמז עזר לי לראות מה פספסתי', score: 2, say: 'את זה גם רשמו לי.' },
      { text: 'קצת התבאסתי, והמשכתי', score: 1, say: 'מובן.' },
      { text: 'השאלה לא הייתה הוגנת', score: 0, say: 'מה לא היה הוגן בה?' },
    ],
  },
  right: {
    id: 'hint', topic: 'ללמוד מטעות',
    q: 'בראיון הפיזיקה לא טעית. ומה קורה כשכן טועים?',
    options: [
      { text: 'מחפש/ת איזו הנחה שלי הייתה לא נכונה', score: 2, say: 'זו עבודה של פיזיקאי/ת.' },
      { text: 'מתבאס/ת, וממשיך/ה', score: 1, say: 'מובן.' },
      { text: 'זה כמעט לא קורה לי', score: 0, say: 'בתואר בפיזיקה זה קורה לכולם.' },
    ],
  },
  group: {
    id: 'group', topic: 'קבוצה',
    q: 'קבוצה לומדת יחד ארבע שנים. מי את/ה בקבוצה?',
    options: [
      { text: 'מי שמסכם/ת ומסביר/ה. בי״א עשיתי סיכום שבועי לחברים', score: 2, say: 'דוגמה טובה.' },
      { text: 'אני מסתדר/ת עם כולם', score: 1, say: 'ומה התפקיד שלך?' },
      { text: 'אני לומד/ת הכי טוב לבד', score: 0, say: 'ארבע שנים זה הרבה זמן לבד.' },
    ],
  },
};

export const BINA_Q = [
  {
    id: 'fear', topic: 'יחס למטופל/ת', who: 1,
    q: 'מטופל/ת פוחד/ת ומבקש/ת להפסיק באמצע. מה עושים?',
    options: [
      { text: 'עוצרים, מסבירים מה נשאר, ושואלים מה יעזור', score: 2, say: 'קודם עוצרים. נכון.' },
      { text: 'מרגיעים, וממשיכים מהר כדי שייגמר', score: 1, say: 'והוא ביקש להפסיק.' },
      { text: 'ממשיכים. טיפול שהתחיל צריך להיגמר', score: 0, say: 'גם כשביקשו להפסיק?' },
    ],
  },
  {
    id: 'army', topic: 'השירות', who: 0,
    q: 'למה רופא/ת שיניים בצבא, ולא אחרי הצבא?',
    options: [
      { text: 'אני רוצה לטפל בחיילים, וגם להיות קצין/ה שאחראי/ת עליהם', score: 2, say: 'זה בדיוק התפקיד.' },
      { text: 'ככה הלימודים והשירות מסתדרים יחד', score: 1, say: 'נכון. ומה עם השירות עצמו?' },
      { text: 'כדי לא לקבל תפקיד אחר', score: 0, say: 'תודה על הכנות.' },
    ],
  },
];

/** The ranking question of סילון / ברקים: the answer has to match the form (rank 1..3). */
export function rankQuestion(rank, otherLabel) {
  const place = rank > 1 ? rank : 2;
  return {
    id: 'rank', topic: 'כנות מול הטופס',
    q: 'דירגת אותנו ראשונים? למה?',
    options: [
      { text: 'כן, במקום הראשון. זה מה שאני רוצה ללמוד', score: rank === 1 ? 2 : -2, say: rank === 1 ? 'כן, ככה כתוב גם בטופס.' : `בטופס שלך אנחנו במקום ${rank}.` },
      { text: `לא, במקום ${place}. במקום הראשון שמתי ${otherLabel ?? 'מגמה אחרת'}, ואני יודע/ת להסביר למה`, score: rank === 1 ? -2 : 2, say: rank === 1 ? 'מוזר. בטופס אנחנו במקום הראשון.' : 'נכון, ככה כתוב. נעריך כנות.' },
      { text: 'לא זוכר/ת מה מילאתי', score: 0, say: 'אז תסתכל/י. הטופס מולי.' },
    ],
  };
}

// ---------- Weights and pass lines ----------

export const PASS = 65; // of 100, the game's own
export const FIRST_BONUS = 5; // ברקים at the first priority: the advantage is official, the five points are the game's
export const PASS_BINA = 0.65;
/** What share of the examinees is below you, for 0..6 right answers. The game's own; the 15% line is official ("כ־85%"). */
export const SPATIAL_PLACE = [3, 7, 12, 34, 58, 79, 95];
export const SPATIAL_LINE = 15;
