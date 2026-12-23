// מיון פלגת ארגמן ("מיזם ארגמן"): the facts the stage shows, the units and areas, the tasks and the interview.
//
// Sources (report "מיון פלגת ארגמן 2026", research and re-check 12.12.2026):
// - Official (mitgaisim, role page "תומכי לחימה ביחידות המיוחדות בזרוע היבשה (פלגת ארגמן)", undated, read 12.12.2026):
//   the units (קומנדו: דובדבן, מגלן, אגוז; יהל״ם; אגד 214 (מורן); היחידה הרב-ממדית); roles in תקשוב, טיפול בכוח אדם
//   לוחם, לוגיסטיקה, הסעדה and מנהלה; "פרופיל 25 ומעלה (אשר לא מיועדים ללחימה)" (the brackets are about the
//   candidates); boys and girls must pass a screening; three steps: an exposure conference by the units'
//   representatives, then a personal questionnaire and a ranking of the roles and units, then a personal interview
//   with the units' representatives; placement by personal data, preferences, professional considerations and the
//   army's needs; basic training 02 and training by role; closed bases around the country. No דפ״ר, no מא״ה, no place,
//   no length, and the "where is the training" heading is empty.
// - Testimonies (Stips / askp, 2020–2026): a placement to "ארגמן" without a role comes first, sometimes without ranking
//   it in the preference questionnaire; a chance to waive until a date; an appeal through mitgaisim; the screening
//   comes after the placement and decides role and unit; fear of "טבח/נהג/פקיד"; a 69:71 poll on waiving.
// - Not in any source: place, length, tests, who interviews and what they ask, the answer channel, numbers. Everything
//   inside the conference, questionnaire and interview here is the game's own, and is labelled so on screen.
// - Left out on purpose: the "מדריך לחימה ביבשה" profession (launched 04.2026; its link to ארגמן is unverified),
//   a front-line medic role (one vague testimony), physical / written tests and group tasks (other tracks only).

const PAGE = 'מתגייסים, דף התפקיד, נקרא 12.12.2026';

export const FACTS = {
  sms: {
    title: 'קודם שיבוץ, ורק אחר כך מיון',
    points: [
      'עדות (askp, 24.12.2021): שיבוץ "לפלוגת ארגמן" שבו כתוב "ללא אזכור לתפקיד ספציפי".',
      'עדות (Stips, 16.12.2025): "עוד לא קיבלתי את התפקיד אני צריכה לעבור מיון".',
      'כלומר: קודם מגיע שיבוץ לארגמן, ורק המיון קובע תפקיד ויחידה. הנוסח המלא של ההודעה לא פורסם. במשחק רק השורה הראשונה לקוחה מעדות, והשאר של המשחק.',
    ],
  },
  noranking: {
    title: 'גם בלי לדרג',
    points: [
      'עדות (Stips, 13.06.2024): מתגייסת כתבה שלא עשתה לזה מיונים ולא סימנה את זה בשאלון ההעדפות, ובכל זאת שובצה. מגיבה ענתה שקיבלה את אותו שיבוץ.',
      'עדות (Stips, 31.10.2024): "מלש״ב יקר, שובצת למיזם ארגמן בזרוע היבשה". הכותב לא הבין איך, כי השאלון שלו "בכלל לא קשור".',
      'זה לא אומר שכך זה תמיד. איך בוחרים את מי לשבץ לארגמן לא פורסם.',
    ],
  },
  who: {
    title: 'למי המסלול פתוח',
    points: [
      `רשמי (${PAGE}): "פרופיל 25 ומעלה (אשר לא מיועדים ללחימה)". הסוגריים מתייחסים למועמדים: המסלול למי שאינו מיועד ללחימה.`,
      'רשמי: "בנים נדרשים לעבור מיון" ו"בנות נדרשות לעבור מיון".',
      'הדף לא מציין דפ״ר, ציוני מא״ה, ציון עברית או גיל.',
    ],
  },
  what: {
    title: 'מה זה ארגמן',
    points: [
      `רשמי (${PAGE}): תומכי לחימה ביחידות המיוחדות של זרוע היבשה: קומנדו (דובדבן, מגלן ואגוז), יהל״ם, אגד 214 (מורן) והיחידה הרב־ממדית.`,
      'רשמי: "מגוון תפקידים בעולמות תקשוב, בטיפול בכוח אדם לוחם, בלוגיסטיקה, בהסעדה ובמנהלה".',
      `רשמי: לדף אין תאריך פרסום או עדכון, והוא עדיין באוויר (נקרא 12.12.2026).`,
      'עדות (Stips, 18.09.2025): "זה תומך לחימה בקומנדו".',
    ],
  },
  call: {
    title: 'שיחה שמסבירה',
    points: [
      'עדות ישנה (Stips, 02.01.2020): "התקשרו אליי והודיעו לי שזה תומכי לחימה ליחידות מיוחדות". באותו שרשור כמה מתגייסים כתבו שקיבלו זימון לאותו תאריך.',
      'במשחק את/ה מתקשר/ת למוקד. המוקד ונוסח השיחה של המשחק.',
    ],
  },
  fear: {
    title: 'הפחד הנפוץ',
    points: [
      'עדות (Stips, 10.12.2021): "לא כתוב כלום על זה בשום מקום". עדות (Stips, 10.04.2024): "אין שום מידע על זה ועל תהליך המיונים".',
      'עדות (askp, 24.12.2021): חשש להשתבץ כטבח, נהג או פקיד.',
      'שמועה (2024, בלי מקור): "טבחית מאבטחת מתקנים דברים כאלה". הדף הרשמי מונה חמישה תחומים, והסעדה היא רק אחד מהם.',
    ],
  },
  decline: {
    title: 'אפשר לוותר, עד תאריך',
    points: [
      'עדות (askp, 24.12.2021): "נתנו לי אפשרות לוותר".',
      'עדות (Stips, 29.03.2022): "יש לי אפשרות לוותר על זה עד ל5.4", כשבוע אחרי הפוסט.',
      'עדות (Stips, 01.11.2024): מגיב סיפר שביקש תפקיד אחר, ונאמר לו שאפשר לכתוב ערעור ולשלוח אותו דרך מתגייסים.',
      'הוויתור ידוע רק מעדויות. מה קורה אחרי ויתור לא פורסם.',
    ],
  },
  poll: {
    title: 'לוותר או לא?',
    points: [
      'עדות (askp, 12.10.2021): בסקר על שיבוץ לארגמן הצביעו 69 "לוותר" ו־71 "לא לוותר". כמעט תיקו.',
      'עדות (Stips, 13.02.2021): מישהי כתבה על חברה ש"ויתרה".',
    ],
  },
  process: {
    title: 'המיון: שלושה צעדים',
    points: [
      `רשמי (${PAGE}): "במהלך המיון יתקיים כנס חשיפה על ידי נציגי היחידות המיוחדות", עם "הסברים על היחידה, על המקצועות השונים, אופי השירות והתנאים".`,
      'רשמי: "לאחר ההרצאה תתבקשו למלא שאלון אישי ולדרג את התפקידים ואת היחידות בהם תוכלו להשתבץ".',
      'רשמי: ריאיון אישי מול נציגי היחידות, "על מנת לקבל התרשמות רחבה על התאמתכם לתפקידים השונים".',
      'הדף לא מזכיר מבחן כושר, מבחן כתוב או תרגיל קבוצתי. גם המקום, המשך והשעות לא פורסמו: במשחק הם של המשחק.',
    ],
  },
  placement: {
    title: 'איך מחליטים על השיבוץ',
    points: [
      `רשמי (${PAGE}): השיבוץ נקבע "על פי מכלול הנתונים האישיים שלכם, העדפותיכם, שיקולים מקצועיים וצורכי הצבא".`,
      'של המשחק: הכלל שהמשחק משתמש בו (התאמה מהשאלון, הדירוג שלך והגרלה של "צורכי הצבא") הוא המחשה בלבד. הכלל האמיתי לא פורסם.',
    ],
  },
  after: {
    title: 'אחרי השיבוץ',
    points: [
      `רשמי (${PAGE}): "טירונות 02 והכשרה המשתנה בהתאם לתפקיד".`,
      'רשמי: השירות "בבסיסים סגורים ברחבי הארץ".',
      'רשמי: תחת הכותרת "איפה תהיה ההכשרה" אין בדף שום טקסט.',
    ],
  },
  example: {
    title: 'דוגמה לשיבוץ',
    points: [
      'עדות ישנה ויחידה (askp, 02.04.2020): "עברתי את המיון בהצלחה", ושיבוץ כמגן צופן.',
      'באותו עמוד, בסקר, 9 הצביעו למגן צופן ו־3 לשנת י״ג (הכותב התלבט ביניהם).',
    ],
  },
  appeal: {
    title: 'ערעור',
    points: [
      'עדות (Stips, 01.11.2024): מגיב סיפר שהתקשר לבקש תפקיד אחר, ונאמר לו שאפשר לכתוב ערעור ולשלוח אותו דרך מתגייסים.',
      'עדות יחידה. איך ערעור כזה מטופל, ותוך כמה זמן, לא פורסם. במשחק השיבוץ לא משתנה.',
    ],
  },
  unknown: {
    title: 'מה לא פורסם',
    points: [
      'לא נמצאו באף מקור: מקום המיון, משך, שעות, מבחנים, מי מראיין ומה שואלים, ערוץ התשובה, זמן ההמתנה, מספר המתמיינים והמתקבלים, ומה קורה למי שלא נמצא מתאים.',
      'לכן בשלב הזה של המשחק: האולם, הנציגים, המשימות, ההיגדים, שאלות הריאיון, הציונים והסיכויים.',
      'עדות (Stips, 13.10.2026): שאלה על התפקיד במיזם ארגמן נשארה בלי תשובה. המידע עדיין חסר גם השנה.',
      'רשמי (טלגרם צה״ל, 23.04.2026): בבית הספר לקומנדו הושק מקצוע חדש, "מדריך לחימה ביבשה". הקשר שלו לארגמן לא אומת, ולכן הוא לא נכנס לשלב.',
    ],
  },
};

/** The SMS that starts it all. Only the first line comes from a testimony title (Stips, 31.10.2024). */
export const SMS_PLACED = {
  from: 'מתגייסים · שיבוצים',
  time: 'יום א׳ · 19:42',
  text: [
    'מלש״ב יקר, שובצת למיזם ארגמן בזרוע היבשה.',
    'פרטים על המשך התהליך יישלחו אליך בהמשך.',
  ],
  note: 'השורה הראשונה: נוסח מכותרת של עדות (Stips, 31.10.2024). השולח, השעה והשורה השנייה של המשחק.',
};

/** The five areas, exactly as listed on the official page. */
export const AREAS = [
  { id: 'tikshuv', name: 'תקשוב', icon: '📡' },
  { id: 'people', name: 'טיפול בכוח אדם לוחם', icon: '🤝' },
  { id: 'logistics', name: 'לוגיסטיקה', icon: '📦' },
  { id: 'food', name: 'הסעדה', icon: '🍲' },
  { id: 'admin', name: 'מנהלה', icon: '🗂️' },
];
export const areaName = (id) => AREAS.find((a) => a.id === id)?.name ?? '—';

/** The units on the official page. Six separate entries in the ranking is the game's own level of detail. */
export const UNITS = [
  { id: 'duvdevan', name: 'דובדבן', sub: 'קומנדו', mark: 'ד' },
  { id: 'maglan', name: 'מגלן', sub: 'קומנדו', mark: 'מ' },
  { id: 'egoz', name: 'אגוז', sub: 'קומנדו', mark: 'א' },
  { id: 'yahalom', name: 'יהל״ם', sub: '', mark: 'י' },
  { id: 'moran', name: 'מורן', sub: 'אגד 214', mark: '214' },
  { id: 'multi', name: 'היחידה הרב־ממדית', sub: '', mark: 'ר' },
];
export const unitName = (id) => UNITS.find((u) => u.id === id)?.name ?? '—';

/** "Short of people this cycle": the game's stand-in for "צורכי הצבא". */
export const NEEDS_AREAS = ['food', 'logistics', 'admin'];

/**
 * Task 1, "מה זה בכלל?": one evening, three of four actions. Each finding goes into the notebook with a label.
 * `value` feeds the game's clarity score: official / informative testimony +1, empty 0, rumour −1.
 */
export const SEARCH_ACTIONS = [
  {
    id: 'google',
    icon: '🔎',
    label: 'לחפש בגוגל "מיזם ארגמן"',
    view: {
      kind: 'results',
      title: 'תוצאות חיפוש · מיזם ארגמן',
      items: [
        { title: 'מה זה מיזם ארגמן קומנדו?', meta: 'Stips · 20.12.2023 · בלי תשובות' },
        { title: 'יש פה מישהו שמשרת במיזם ארגמן?', meta: 'Stips · 28.10.2024 · בלי תשובות' },
        { title: 'מישהו מכיר את התפקיד מיזם…', meta: 'Stips · 18.09.2025', answer: '"זה תומך לחימה בקומנדו"' },
        { title: 'מה זה התפקיד מיזם ארגמן תומכי…', meta: 'Stips · 13.10.2026 · בלי תשובות' },
      ],
      foot: 'הכותרות לפי השרשורים שנמצאו במחקר. התצוגה של המשחק.',
    },
    notes: [
      { tag: 'עדות', text: 'בפורומים: הרבה שאלות על ארגמן, כמעט בלי תשובות (Stips, 2023–2026).', value: 0 },
      { tag: 'עדות', text: '"זה תומך לחימה בקומנדו" (Stips, 18.09.2025).', value: 1 },
    ],
  },
  {
    id: 'site',
    icon: '🌐',
    label: 'לפתוח את דף התפקיד באתר מתגייסים',
    view: {
      kind: 'page',
      title: 'תומכי לחימה ביחידות המיוחדות בזרוע היבשה (פלגת ארגמן)',
      rows: [
        ['היחידות', 'קומנדו (דובדבן, מגלן ואגוז), יהל״ם, אגד 214 (מורן) והיחידה הרב־ממדית'],
        ['התפקידים', '"מגוון תפקידים בעולמות תקשוב, בטיפול בכוח אדם לוחם, בלוגיסטיקה, בהסעדה ובמנהלה"'],
        ['האם התפקיד דורש מיון?', '"בנים נדרשים לעבור מיון" · "בנות נדרשות לעבור מיון"'],
        ['המיון', 'כנס חשיפה, שאלון אישי ודירוג, ריאיון אישי מול נציגי היחידות'],
        ['תנאי סף', '"פרופיל 25 ומעלה (אשר לא מיועדים ללחימה)"'],
        ['השירות', '"טירונות 02 והכשרה המשתנה בהתאם לתפקיד" · "בבסיסים סגורים ברחבי הארץ"'],
        ['איפה תהיה ההכשרה', '(אין טקסט)'],
      ],
      foot: 'רשמי: תמצית הדף כפי שנקרא ב־12.12.2026. לדף אין תאריך.',
    },
    notes: [
      { tag: 'רשמי', text: 'יחידות: קומנדו (דובדבן, מגלן, אגוז), יהל״ם, אגד 214 (מורן), היחידה הרב־ממדית.', value: 1, key: 'units' },
      { tag: 'רשמי', text: 'חמישה תחומים: תקשוב, טיפול בכוח אדם לוחם, לוגיסטיקה, הסעדה, מנהלה.', value: 1, key: 'areas' },
      { tag: 'רשמי', text: 'המיון: כנס חשיפה, שאלון ודירוג, ריאיון.', value: 1, key: 'process' },
      { tag: 'רשמי', text: 'בסיסים סגורים ברחבי הארץ. לא למיועדים ללחימה.', value: 1, key: 'bases' },
    ],
  },
  {
    id: 'call',
    icon: '📞',
    label: 'להתקשר למוקד ולשאול',
    view: {
      kind: 'call',
      lines: [
        ['מוקד', 'שלום, במה אפשר לעזור?'],
        ['אני', 'קיבלתי הודעה ששובצתי למיזם ארגמן. מה זה?'],
        ['מוקד', 'רגע, אני בודקת… זה תומכי לחימה ליחידות מיוחדות.'],
        ['אני', 'ואיזה תפקיד?'],
        ['מוקד', 'את התפקיד קובעים במיון. יגיע אליך זימון.'],
      ],
      foot: 'המוקד ונוסח השיחה של המשחק. התוכן לפי עדויות: 02.01.2020 ("תומכי לחימה ליחידות מיוחדות") ו־16.12.2025 (התפקיד נקבע במיון).',
    },
    notes: [
      { tag: 'עדות', text: '"תומכי לחימה ליחידות מיוחדות" (כך הוסבר בטלפון, Stips, 02.01.2020).', value: 1 },
      { tag: 'עדות', text: 'התפקיד נקבע רק במיון (Stips, 16.12.2025).', value: 1 },
    ],
  },
  {
    id: 'friend',
    icon: '💬',
    label: 'לשאול חבר/ה בוואטסאפ',
    view: {
      kind: 'chat',
      lines: [
        ['אני', 'שובצתי למשהו שנקרא ארגמן. שמעת על זה?'],
        ['נועם', 'אחי של חבר שלי היה שם. הוא אמר שזה טבחים, נהגים ופקידים 🤷'],
        ['נועם', 'ושמעתי שזה בדרום. ממש רחוק'],
      ],
      foot: 'השמועות כאן של המשחק. החשש מ"טבח/נהג/פקיד" חוזר בעדויות (askp, 24.12.2021), בלי מקור רשמי.',
    },
    notes: [
      { tag: 'שמועה', text: '"טבחים, נהגים ופקידים". חשש שחוזר בעדויות מ־2021, בלי מקור רשמי.', value: -1 },
      { tag: 'שמועה', text: '"שמעתי שזה בדרום". הדף הרשמי: "בסיסים סגורים ברחבי הארץ".', value: -1 },
    ],
  },
];

/** The conference: what the presenter says (the game's own wording around the official content). */
export const CONFERENCE = {
  intro: [
    '"בוקר טוב. אנחנו נציגים של היחידות המיוחדות בזרוע היבשה."',
    '"נספר לכם על היחידות, על המקצועות השונים, על אופי השירות ועל התנאים."',
    '"אחרי ההרצאה: שאלון אישי ודירוג. ואחר כך ריאיון אישי איתנו."',
  ],
  areasLine: '"התפקידים שלכם יהיו באחד מחמישה עולמות. תקשיבו טוב: אחרי הכנס נבדוק מה הבנתם."',
  qa: [
    {
      q: 'אפשר לבחור יחידה?',
      a: 'תדרגו גם את התפקידים וגם את היחידות. השיבוץ לפי מכלול הנתונים שלכם, ההעדפות, שיקולים מקצועיים וצורכי הצבא.',
      tag: 'נוסח השיבוץ מדף התפקיד.',
    },
    {
      q: 'יש היום מבחן?',
      a: 'היום יש שאלון אישי, דירוג וריאיון אישי.',
      tag: 'שלושת הצעדים מדף התפקיד. מבחן כושר, מבחן כתוב או תרגיל קבוצתי לא מוזכרים בו.',
    },
    {
      q: 'איפה משרתים?',
      a: 'בבסיסים סגורים ברחבי הארץ. אחרי טירונות 02 יש הכשרה שמשתנה לפי התפקיד.',
      tag: 'דף התפקיד. איפה ההכשרה עצמה: לא כתוב.',
    },
  ],
};

/** Task 2, "מה שמעתי בכנס": everyday tasks to sort into the five areas. All examples are the game's own. */
export const SORT_ITEMS = [
  { id: 's1', text: 'לחבר קשר ומחשבים לפני אימון', area: 'tikshuv' },
  { id: 's2', text: 'לתקן תקלה ברשת המחשבים של הבסיס', area: 'tikshuv' },
  { id: 's3', text: 'לשבת עם לוחם שיש לו קושי בבית ולחפש פתרון', area: 'people' },
  { id: 's4', text: 'לוודא שכל לוחם קיבל את מה שמגיע לו', area: 'people' },
  { id: 's5', text: 'לנהל מחסן ציוד', area: 'logistics' },
  { id: 's6', text: 'להכין ציוד לפלוגה לפני יציאה לשטח', area: 'logistics' },
  { id: 's7', text: 'לבשל לפלוגה שחוזרת מהשטח', area: 'food' },
  { id: 's8', text: 'לתכנן תפריט שבועי למטבח הבסיס', area: 'food' },
  { id: 's9', text: 'לבנות לוח משמרות', area: 'admin' },
  { id: 's10', text: 'לסדר מסמכים, טפסים ורשימות נוכחות', area: 'admin' },
];

/** The personal questionnaire (the game's own statements). Two per area, two on closed bases (one reversed). */
export const SCALE = ['בכלל לא', 'מעט', 'בינוני', 'די הרבה', 'מאוד'];
export const STATEMENTS = [
  { id: 't1', area: 'tikshuv', text: 'אני נהנה/ית לחבר, לפרק ולתקן מחשבים ומכשירים.' },
  { id: 'p1', area: 'people', text: 'חברים פונים אליי כשיש להם בעיה.' },
  { id: 'l1', area: 'logistics', text: 'אני נהנה/ית לסדר דברים לפי רשימה.' },
  { id: 'f1', area: 'food', text: 'אני אוהב/ת לבשל, גם לכמות גדולה של אנשים.' },
  { id: 'a1', area: 'admin', text: 'אני מסודר/ת עם טפסים, מסמכים ותאריכים.' },
  { id: 'b1', base: true, pair: 'base', text: 'לא מפריע לי לשרת בבסיס סגור, רחוק מהבית.' },
  { id: 't2', area: 'tikshuv', text: 'כשמשהו לא עובד במחשב, אני זה/זאת שמנסה לפתור.' },
  { id: 'p2', area: 'people', text: 'קל לי להקשיב למישהו גם כשאין לי פתרון מיד.' },
  { id: 'l2', area: 'logistics', text: 'אני שם/ה לב מהר כשמשהו חסר או לא במקום.' },
  { id: 'f2', area: 'food', text: 'לא מפריע לי לעבוד בעמידה ובשעות לא רגילות.' },
  { id: 'a2', area: 'admin', text: 'אני נהנה/ית לתכנן לוחות זמנים לאחרים.' },
  { id: 'b2', base: true, pair: 'base', reverse: true, text: 'חשוב לי לחזור הביתה כל ערב.' },
];

export const INTERVIEWERS = [
  { name: 'מאיה', title: 'נציגת יחידה · דמות של המשחק', icon: '👩‍💼' },
  { name: 'עידו', title: 'נציג יחידה · דמות של המשחק', icon: '🧑‍💼' },
];

/**
 * The interview: five questions, the game's own (score +2 / 0 / −1 / −2, total 0..10).
 * Question 1 is built from what you actually did in task 1 (see flow.js).
 */
export const INTERVIEW_Q1 = {
  q: 'כשקיבלת את השיבוץ, מה עשית כדי להבין לאן שובצת?',
  byAction: {
    site: { text: 'קראתי את דף התפקיד באתר מתגייסים: חמישה תחומים, היחידות המיוחדות של זרוע היבשה, ושלושה צעדים במיון.', score: 2, low: 1 },
    call: { text: 'התקשרתי לשאול. אמרו לי שזה תומכי לחימה ליחידות מיוחדות, ושהתפקיד ייקבע במיון.', score: 1 },
    google: { text: 'חיפשתי בפורומים. מצאתי בעיקר שאלות בלי תשובות, ותשובה אחת: "תומך לחימה בקומנדו".', score: 0 },
    friend: { text: 'שאלתי חבר. הוא אמר שזה טבחים ונהגים, אז קצת נלחצתי.', score: -1 },
  },
  nothing: { text: 'לא עשיתי כלום. חיכיתי לכנס.', score: 0 },
};

export const INTERVIEW = [
  {
    id: 'bases',
    from: 1,
    q: 'השירות בבסיסים סגורים ברחבי הארץ. איך זה מסתדר לך?',
    choices: [
      { id: 'fine', text: 'מתאים לי. דיברתי על זה בבית.', score: 2 },
      { id: 'home', text: 'אני מעדיף/ה לחזור הביתה כל יום.', score: -1 },
      { id: 'unsure', text: 'לא חשבתי על זה.', score: 0 },
    ],
  },
  {
    id: 'support',
    from: 0,
    q: 'תעבוד/י לצד לוחמים, בלי להיות לוחם/ת. מה זה אומר בשבילך?',
    choices: [
      { id: 'enable', text: 'התפקיד שלי מאפשר להם להתאמן ולצאת לשטח.', score: 2 },
      { id: 'feel', text: 'אני רוצה להרגיש קצת לוחם/ת.', score: 0 },
      { id: 'whatever', text: 'לא משנה לי איפה.', score: -1 },
    ],
  },
  {
    id: 'routine',
    from: 1,
    q: 'ספר/י על משימה שחוזרת על עצמה, שעשית עד הסוף.',
    choices: [
      { id: 'example', text: 'שנה שלמה סידרתי את המחסן בחוג. כל שבוע ספירה. למדתי שסדר חוסך זמן לכולם.', score: 2 },
      { id: 'hate', text: 'אני לא אוהב/ת שגרה.', score: -1 },
      { id: 'general', text: 'אני תמיד מסיים/ת מה שאני מתחיל/ה.', score: 0 },
    ],
  },
  {
    id: 'last',
    from: 0,
    q: 'ומה אם תשובץ/י דווקא ל{last}, שדירגת אחרון?',
    choices: [
      { id: 'best', text: 'אשאל מה לומדים שם, ואתן את המקסימום.', score: 2 },
      { id: 'appeal', text: 'אנסה לערער.', score: 0 },
      { id: 'min', text: 'אעשה את המינימום.', score: -2 },
    ],
  },
];

/** The game's own numbers. */
export const RULES = {
  actions: 3, // task 1: three actions in one evening
  clarityFull: 2, // interview question 1: the full answer counts only with a clarity of 2+
  interviewPass: 4, // below 4 of 10: not found suitable
  fitLine: 0.5, // the first ranked area with a fit of 0.5+
  needsChance: 0.25, // "the army's needs" replace the area
  unitFirstChance: 0.7, // the first ranked unit, otherwise the second
};
