// מיוני דובר צה״ל ("המיון לדוברות ומידע"): the facts the stage shows, the people and the questions.
//
// Sources (report "מיוני תומכי לחימה ולא קרביים", research 07.12.2026):
// - Official (mitgaisim, "המיון לדוברות ומידע", 23.06.2025): two screening windows (July–August, December–January),
//   three enlistment dates (August, April, December); stage 1 online: an exposure conference, then an SMS with a link
//   to a personal + professional questionnaire, on a computer only and without help, choosing the profession at the
//   end; stage 2 an in-person day: group dynamics (teamwork, cooperation, work under pressure) and a personal
//   interview with a multiple-choice general-knowledge test; results from מיט״ב to everyone; those who pass go on to a
//   security investigation. The page gives no place, length or acceptance rate.
// - Prep site (חוגר, updated 12.2026, quoting mitgaisim): military journalist: profile 25+, דפ״ר 70, Hebrew 7, not
//   open to those designated for combat; candidates call the chances "low". Tips: follow the news, practise short
//   writing, know why communications, take part in the dynamics without taking over.
// - News (ערוץ 7, 19.12.2023): the גל״צ cycle: 6,000 asked, 1,900 met the minimum, 250 passed the online test, 52
//   were accepted. News 22.12.2025 – 20.08.2026: the government decided to close גל״צ and screenings stopped; the
//   High Court struck the decision down in August 2026. Whether screenings resumed was not found.
// Everything else (the questions, the people, the group task, the scores and the pass lines) is the game's own.

export const FACTS = {
  invite: {
    title: 'מי יכול/ה להתמיין לדובר צה״ל',
    points: [
      'רשמי (מתגייסים, 23.06.2025): שני חלונות מיון בשנה, קיץ (יולי–אוגוסט) וחורף (דצמבר–ינואר), ושלושה מועדי גיוס: אוגוסט, אפריל ודצמבר.',
      'לפי אתר הכנה שמצטט את מתגייסים (12.2026): לעיתונאי/ת צבאי/ת נדרשים פרופיל 25 ומעלה, דפ״ר 70 ועברית 7. לא פתוח למיועדים ללחימה.',
      'לפי אותו אתר: המתגייסים מגדירים את סיכויי הקבלה כ"נמוכים". נתונים רשמיים על אחוזי קבלה לא נמצאו.',
    ],
  },
  online: {
    title: 'שלב 1: מקוון',
    points: [
      'רשמי (2025): כנס חשיפה מקוון שמציג את תפקידי המערך ואת שיטת המיון.',
      'רשמי: בסוף הכנס מגיע מסרון עם קישור לשאלון אישי בשני חלקים: פרטים אישיים ושאלות מקצועיות. ממלאים במחשב בלבד, "ללא עזרה". בסוף השאלון בוחרים את מקצוע הדוברות.',
      'רשמי: רק מי שעובר את השאלון ממשיך ליום המיון. מה בדיוק שואלים בחלק המקצועי לא פורסם. השאלות כאן הן של המשחק.',
      'אתרי הכנה מתארים גם שלב כתיבה נפרד, וזה סותר את הדף הרשמי מ־2025.',
    ],
  },
  day: {
    title: 'שלב 2: יום המיון',
    points: [
      'רשמי (2025): דינמיקה קבוצתית שבודקת התנהלות חברתית, עבודת צוות, שיתוף פעולה ועבודה תחת לחץ.',
      'רשמי: ריאיון אישי מול ממיינים ממערך הדוברות, ובתוכו מבחן ידע כללי אמריקאי.',
      'רשמי: הדף לא מציין איפה היום מתקיים וכמה זמן הוא נמשך. הבניין במשחק הוא "אופייני".',
      'טיפ מאתר הכנה: להשתתף בדינמיקה בלי להשתלט.',
    ],
  },
  after: {
    title: 'התשובה',
    points: [
      'רשמי (2025): מיט״ב שולחת תוצאות לכל המתמיינים. מי שעבר מוזמן לתחקיר ביטחוני.',
      'הדף הרשמי לא מפרט מה קורה אחרי התחקיר. השיבוץ לתפקיד מסוים במשחק הוא של המשחק.',
    ],
  },
  galatz: {
    title: 'ומה עם גלי צה״ל?',
    points: [
      'חדשות (ערוץ 7, 19.12.2023): במחזור של גל״צ 6,000 ביקשו להתמיין, 1,900 עמדו בתנאי הסף, 250 עברו את המבחן המקוון, ו־52 התקבלו.',
      'לפי אתר הכנה (2022): במיון של גל״צ היו מבחן ידע, מבחן קול מול קריין, "מסיבת עיתונאים", דינמיקה, ריאיון וקורס מסנן.',
      'חדשות: בדצמבר 2025 הממשלה החליטה לסגור את גל״צ והמיונים הופסקו. באוגוסט 2026 בג״ץ ביטל את ההחלטה. לא נמצא מידע אם המיונים חזרו.',
    ],
  },
};

export const WINDOWS = [
  { id: 'summer', label: 'חלון הקיץ (יולי–אוגוסט)', clock: 'יום ד׳ · יולי' },
  { id: 'winter', label: 'חלון החורף (דצמבר–ינואר)', clock: 'יום ד׳ · דצמבר' },
];

/** The roles the conference presents (names from the prep site that quotes the official pages). */
export const ROLES = [
  { id: 'journalist', name: 'עיתונאי/ת צבאי/ת', lines: ['כתבות, ראיונות וסיקור של צה״ל.', 'לפי אתר הכנה: דפ״ר 70, עברית 7.'] },
  { id: 'spokes', name: 'מש״ק/ית דוברות', lines: ['עבודה מול כלי התקשורת ביחידות ובפיקודים.', 'הדרישות לא אחידות בין המקורות.'] },
  { id: 'social', name: 'רכז/ת רשתות חברתיות', lines: ['תוכן לרשתות של צה״ל.', 'לפי אתר הכנה, יחד עם מש״ק/ית דוברות.'] },
];

/** Comprehension questions after the conference (the game's own). */
export const CONFERENCE_QUIZ = [
  { q: 'מה מגיע מיד אחרי הכנס?', choices: ['מסרון עם קישור לשאלון', 'זימון ליום המיון', 'ריאיון בטלפון'], right: 0 },
  { q: 'איך ממלאים את השאלון?', choices: ['במחשב, לבד, בלי עזרה', 'בטלפון, עם חברים', 'בכתב יד, ושולחים בדואר'], right: 0 },
  { q: 'מה בודקת הדינמיקה הקבוצתית ביום המיון?', choices: ['עבודת צוות ועבודה תחת לחץ', 'מי מדבר הכי הרבה', 'כושר גופני'], right: 0 },
];

/** The personal part of the questionnaire: background, no right answer. */
export const PERSONAL = [
  { q: 'כתבת פעם בעיתון בית הספר, בבלוג או ברשתות?', choices: ['כן, באופן קבוע', 'קצת', 'לא'] },
  { q: 'איך את/ה מתעדכן/ת בחדשות?', choices: ['כל יום, מכמה מקורות', 'פעם בכמה ימים', 'כמעט לא'] },
];

/** The professional part (the game's own items). `right` is the index of the best answer. */
export const HEADLINES = [
  {
    text: 'ביום שלישי סיימו 40 חיילות וחיילים קורס חובשים בבה״ד 10. בטקס הסיום הוענק לשלושה מהם אות חניך מצטיין, ובהם חובשת שהצילה בחופשה אדם שהתמוטט ברחוב.',
    choices: ['חובשת בחופשה הצילה אדם ברחוב, וקיבלה אות חניכה מצטיינת', 'טקס נערך בבה״ד 10', 'ביום שלישי היה טקס', 'מה קרה בקורס החובשים? לא תאמינו'],
    right: 0,
  },
  {
    text: 'בשבוע הבא ייפתח באילת מרכז מבקרים חדש של חיל הים. במרכז אפשר יהיה לעלות על ספינה שיצאה משירות ולראות תערוכה על ההיסטוריה של החיל. הכניסה חופשית.',
    choices: ['מרכז מבקרים חדש של חיל הים נפתח באילת, והכניסה חופשית', 'חיל הים: יש לו היסטוריה', 'באילת יש ים', 'ספינה ישנה'],
    right: 0,
  },
];

export const PYRAMID = {
  title: 'סדר/י את הידיעה כ"פירמידה הפוכה": הכי חשוב ראשון',
  note: 'לוחצים על המשפטים לפי הסדר שבו הם יופיעו בידיעה.',
  items: [
    { id: 'a', label: 'מחר בבוקר ייסגר כביש 90 לתנועה בין שתי צמתים, בגלל תרגיל של פיקוד העורף.' },
    { id: 'b', label: 'הכביש ייסגר בין 08:00 ל־12:00, והתנועה תוסט לכביש חלופי.' },
    { id: 'c', label: 'בפיקוד העורף ביקשו מהנהגים לתכנן את הנסיעה מראש.' },
    { id: 'd', label: 'התרגיל מתקיים פעמיים בשנה.' },
  ],
  right: ['a', 'b', 'c', 'd'],
};

export const LANGUAGE_FIX = {
  q: 'באיזה משפט יש שגיאת לשון?',
  choices: ['שתי החיילות הגיעו לבסיס בזמן.', 'שלושה חיילים קיבלו צל״ש.', 'שני הכתבות התפרסמו אתמול.', 'הקצינה מסרה את ההודעה בעצמה.'],
  right: 2,
};

/** The group task on the screening day: six items for an evening news edition, and a few minutes. */
export const NEWS_ITEMS = ['ידיעה מתפרצת: אזעקות בצפון, אין נפגעים', 'ראיון עם מפקדת קורס החובשים', 'תחזית: גשם בסוף השבוע', 'טקס סיום קורס טיס', 'כתבה על כלבי עוקץ', 'פינת ספורט'];

/** The dynamics, round by round. Each choice has a score for teamwork and one for taking over (the game's own). */
export const DYNAMICS = [
  {
    say: 'יש לכם 8 דקות לבנות מהדורת ערב של 6 ידיעות. מתחילים.',
    from: 'הממיינת',
    choices: [
      { text: 'מציע/ה: "בואו נתחיל מהידיעה הכי דחופה, ואז נסכים על השאר."', team: 1, over: 0 },
      { text: 'קם/ה ללוח ומתחיל/ה לכתוב את הסדר שלי, בלי לשאול.', team: 0.3, over: 1 },
      { text: 'מחכה שמישהו אחר יתחיל.', team: 0.3, over: 0 },
    ],
  },
  {
    say: 'שני מתמיינים מתווכחים אם לפתוח בטקס סיום קורס הטיס או באזעקות.',
    from: 'דניאל',
    choices: [
      { text: '"אפשר לשמוע את שניכם? מה הקהל צריך לדעת קודם?"', team: 1, over: 0 },
      { text: '"זה ברור שהאזעקות. סיימנו עם זה."', team: 0.5, over: 1 },
      { text: 'שותק/ת. לא נעים להתערב.', team: 0.2, over: 0 },
    ],
  },
  {
    say: 'הממיינת: "עדכון: עכשיו נכנסה ידיעה חדשה, ונשארו לכם שלוש דקות."',
    from: 'הממיינת',
    choices: [
      { text: '"אז מורידים את פינת הספורט, ומכניסים את החדשה אחרי האזעקות."', team: 1, over: 0.3 },
      { text: '"אין זמן! עושים כמו שאני אומר/ת."', team: 0.2, over: 1 },
      { text: '"אולי נבקש עוד זמן?"', team: 0.4, over: 0 },
    ],
  },
  {
    say: 'נועם, שלא דיבר כל הדינמיקה, מנסה להגיד משהו ואף אחד לא שומע.',
    from: 'נועם',
    choices: [
      { text: '"רגע, נועם רצה להגיד משהו."', team: 1, over: 0 },
      { text: 'ממשיך/ה לסכם, כי הזמן נגמר.', team: 0.3, over: 0.6 },
      { text: 'מסתכל/ת על השעון.', team: 0.2, over: 0 },
    ],
  },
];

export const INTERVIEWER = { name: 'הדס', title: 'ממיינת · מערך הדוברות', icon: '👩‍💼' };

export const INTERVIEW = [
  {
    q: 'למה דוברות? למה לא תפקיד אחר?',
    choices: [
      { text: 'מספר/ת על משהו שכתבתי או צילמתי, ולמה זה חשוב לי.', score: 1 },
      { text: '"כי זה נשמע מגניב ונוח."', score: 0.2 },
      { text: '"אמרו לי שזה תפקיד טוב."', score: 0.4 },
    ],
  },
  {
    q: 'ספר/י על פעם שקיבלת ביקורת על משהו שעשית.',
    choices: [
      { text: 'דוגמה אמיתית, ומה עשיתי אחרי הביקורת.', score: 1 },
      { text: '"אני לא מקבל/ת הרבה ביקורת."', score: 0.2 },
      { text: '"זה קרה, אבל הם לא צדקו."', score: 0.3 },
    ],
  },
  {
    q: 'מפקד מבקש ממך לפרסם ידיעה, ואת/ה לא בטוח/ה שהפרטים נכונים. מה את/ה עושה?',
    choices: [
      { text: 'בודק/ת את הפרטים מול מקור, ואומר/ת למפקד מה חסר לפני שמפרסמים.', score: 1 },
      { text: 'מפרסם/ת, כי זו פקודה.', score: 0.3 },
      { text: 'לא מפרסם/ת ולא אומר/ת כלום.', score: 0.1 },
    ],
  },
];

/** The multiple-choice general-knowledge test inside the interview. Stable facts only. */
export const KNOWLEDGE = [
  { q: 'כמה חברי כנסת יש?', choices: ['120', '100', '150', '61'], right: 0 },
  { q: 'מי ממנה את הרמטכ״ל?', choices: ['הממשלה, לפי המלצת שר הביטחון', 'נשיא המדינה', 'הכנסת', 'בית המשפט העליון'], right: 0 },
  { q: 'באיזו שנה הוכרזה מדינת ישראל?', choices: ['1948', '1967', '1956', '1973'], right: 0 },
  { q: 'איזו מדינה גובלת בישראל מצפון?', choices: ['לבנון', 'מצרים', 'ירדן', 'קפריסין'], right: 0 },
  { q: 'מה זה מידע "אוף דה רקורד"?', choices: ['מידע שנמסר לעיתונאי בתנאי שלא יפורסם', 'מידע שכבר פורסם', 'מידע שקרי', 'הקלטה של ראיון'], right: 0 },
  { q: 'מה תפקידה של הצנזורה הצבאית?', choices: ['לבדוק פרסומים בנושאי ביטחון לפני שהם מתפרסמים', 'לכתוב את הודעות הדובר', 'לבחור מי יתראיין', 'למיין מתגייסים'], right: 0 },
  { q: 'כל כמה שנים נערכות בחירות לכנסת, כשהכנסת מסיימת את כל תקופת כהונתה?', choices: ['4', '5', '3', '6'], right: 0 },
  { q: 'מי עומד בראש הרשות המבצעת בישראל?', choices: ['ראש הממשלה', 'נשיא המדינה', 'יושב ראש הכנסת', 'הרמטכ״ל'], right: 0 },
];
