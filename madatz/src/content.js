// מיון מדריכי/ות צניחה: the facts the stage shows, the info sheet, the bag, the lecture topics, the group exercise and
// the interview.
//
// Sources (report "מגדל, הרצאה ולילה בבסיס: כך נבחרים מדריכי צניחה", every source reopened on 12.12.2026):
// - Official role page (mitgaisim, read 12.12.2026): "לוחם", red beret, women and men, "התפקיד דורש מיון"; profile 82,
//   הדרכה 4, מדד תכנוני 5, Hebrew 7, trait minimums (פיקוד 3, עבודת צוות 2 ...); women: a physical screening at בה״ד 8
//   (Wingate) and then the screening at the unit; men: only the screening at the unit. After acceptance: basic
//   training at בא״ח צנחנים, a course that gives רובאי 06, a red-beret march in the middle, the mother unit at Tel Nof.
// - Official 15.01.2018 (old): men apply directly to the parachuting school (phone, mail or מיטב), no paratroopers
//   gibbush first; stations: group exercises ("התנהלות קבוצתית ויכולות הדרכה"), an interview with a psychologist and
//   a veteran instructor, a fitness test and a jump from a 12 m tower; then more medical tests at ירפ״א.
// - Official 08.02.2017 (old): the screening checks social skills, instruction, teamwork, expression and fear of
//   heights; a yearly screening at Wingate around January for women who passed the madag screening.
// - Official 23.11.2022 (the madag day): medics, talks, an 18 m beep test with a minimum bar, an interview, a decision
//   the same day.
// - Info sheet for candidates, a PDF created 01.08.2023 on a private forms site (not verified as official; same mail
//   address as the 2018 page): base "מרום" next to Tel Nof, report 17:00 at צומת תל נוף with shuttles, parents to the
//   gate, no hitchhiking; ID + two passport photos; a form filled by the family doctor is "a condition for the
//   screening"; beep test and a strength test (pull-ups, dips); sport clothes and shoes, no flip-flops, a T-shirt not a
//   tank top, a change of clothes, water and a sandwich, lunch on base; sleeping gear (a mattress and sleeping bag are
//   given) and toiletries; a 5-minute oral talk with no aids, two topics prepared, the examiner picks one, one free and
//   one from a list of 12; those who pass get a letter and a phone message for ירפ״א; blood and urine tests in advance.
// - News: mako 02.07.2011 (old, a 9 m tower with a harness, a 5-minute "instruction test"), mako 21.02.2012 (old, 55
//   trainees, 14 of them women), walla updated 25.07.2025 (in the war the training stopped and the women instructors
//   guarded medical companies in the south, then training resumed). Official 08.06.2017 (old): about 150 jumps,
//   free fall from 12,000 ft. Wikipedia (read 12.12.2026): the unit belongs to חטיבת המרום under מקחצ״ר.
// - Prep site (Xpert, undated): the women's beep bar is 5:16 minutes.
// Everything else (the people, the order of the stations, the group exercise, the questions and their scores, the
// strength and lecture mini-games, the tower details, the weights and the pass line) is the game's own.

export const FACTS = {
  role: {
    title: 'מי מגיע/ה למיון',
    points: [
      'רשמי (דף התפקיד, נקרא 12.12.2026): מדריך/ת צניחה מוגדר/ת "לוחם", עם כומתה אדומה. פתוח לבנות ולבנים, ו"התפקיד דורש מיון".',
      'רשמי (שם): פרופיל 82 ומעלה, הדרכה 4, מדד תכנוני 5 ועברית 7. יש גם ציוני מינימום בתכונות, למשל פיקוד 3 ועבודת צוות 2.',
      'רשמי (שם): בנות עוברות קודם מיון פיזי בבה״ד 8 בווינגייט, ורק אחריו מיון תעסוקתי ביחידה. בנים עוברים רק את המיון התעסוקתי ביחידה.',
      'ישן (רשמי, 2017–2018): נדרשו גם גובה 1.63 מ׳ ומשקל 60 ק״ג לפחות. בדף הנוכחי זה כבר לא מופיע.',
    ],
  },
  direct: {
    title: 'המסלול הישיר לבנים',
    points: [
      'רשמי, 15.01.2018 (ישן): בנים לא צריכים לעבור קודם את גיבוש הצנחנים. פונים לבית הספר לצניחה בטלפון, במייל או דרך מוקד מיטב.',
      'רשמי, 2018: הבקשה נבדקת, ומי שמתאים מוזמן ליום מיון ביחידה.',
      'דף מידע למלש״ב (08.2023, לא מאתר רשמי): אותה כתובת מייל, עם הבטחה למענה תוך 48 שעות.',
      'לא ידוע אם הערוץ הזה עדיין פעיל ב־2026. במשחק הוא עובד.',
    ],
  },
  wingate: {
    title: 'המיון הפיזי בווינגייט',
    points: [
      'רשמי (דף התפקיד, נקרא 12.12.2026): לבנות, "מיון פיזי בבה״ד 8 (ווינגייט)" לפני המיון ביחידה.',
      'רשמי, 08.02.2017 (ישן): מיון חד־שנתי בסביבות ינואר, למי שעברה את המיון להדרכת ספורט (מדא״ג).',
      'רשמי, 23.11.2022 (יום המדא״ג): חובשים, הרצאות, מבחן ביפים על 18 מטר עם רף מינימלי, ריאיון והחלטה באותו יום.',
      'אתר הכנה (ללא תאריך): הרף לבנות הוא 5:16 דקות ברצף. במשחק זה הרף.',
      'של המשחק: נוסח הזימון, היום והשעה, היום המקוצר והשיחה מבית הספר לצניחה אחרי ווינגייט.',
    ],
  },
  stations: {
    title: 'מה בודקים במיון',
    points: [
      'רשמי, 15.01.2018 (ישן): בחינות שבודקות "התנהלות קבוצתית ויכולות הדרכה", ריאיון עם פסיכולוג ועם מדריך צניחה ותיק, מבחן כושר וקפיצה מגובה 12 מטרים.',
      'רשמי, 08.02.2017 (ישן): המיון בודק יכולות חברתיות, הדרכה, עבודת צוות, כושר ביטוי והתמודדות עם פחד מגבהים.',
      'של המשחק: סדר התחנות, החלוקה לערב ולבוקר, תוכן התרגיל הקבוצתי ושאלות הריאיון. אף מקור לא מתאר אותם.',
    ],
  },
  fitness: {
    title: 'מבחן הכושר',
    points: [
      'דף מידע למלש״ב (08.2023, לא מאתר רשמי): "בוחן ביפים ובוחן כוח (מתח, מקבילים)".',
      'דף מידע (2023): בגדי ספורט ונעלי ספורט, לא כפכפים או סנדלים. חולצת טריקו, לא גופייה.',
      'של המשחק: אין רפים מפורסמים. ציון הכושר, מספרי החזרות והקצב הם של המשחק. הזמן בביפ רץ פי 3 מהר.',
    ],
  },
  lecture: {
    title: 'ההרצאה',
    points: [
      'דף מידע למלש״ב (08.2023, לא מאתר רשמי): הרצאה בעל פה של 5 דקות, בלי חומרי עזר. מכינים שני נושאים, והבוחן בוחר אחד מהם.',
      'דף מידע (2023): נושא אחד חופשי (תחביב, תחום עניין). השני מרשימה של 12, למשל האדם על הירח, היסטוריה של הצניחה וחי וצומח במדבר יהודה.',
      'חדשות (mako, 02.07.2011, ישן): "מבחן הדרכה", הרצאה של 5 דקות מול קבוצה.',
      'של המשחק: הציון לפי עיתוי, קשר עין ושטף. במשחק 5 הדקות עוברות בדקה.',
    ],
  },
  tower: {
    title: 'המגדל',
    points: [
      'רשמי, 15.01.2018 (ישן): "מבחן קפיצה מגובה 12 מטרים".',
      'חדשות (mako, 02.07.2011, ישן): דווח על מגדל של 9 מטר וקפיצה עם רתמה. הדף הרשמי המאוחר יותר כותב 12.',
      'של המשחק: בדיקת הרתמה, מד הפחד, הפקודה, מספר ההיסוסים ומה קורה בוויתור. לא ידוע אם בפועל סירוב לקפוץ פוסל.',
    ],
  },
  irpa: {
    title: 'אחרי מרום: ירפ״א',
    points: [
      'דף מידע למלש״ב (08.2023, לא מאתר רשמי): מי שעבר מקבל זימון בדואר והודעה טלפונית להמשך המיון הרפואי בירפ״א.',
      'דף מידע (2023): הזמן קצר, ולכן עושים מראש בקופת החולים ספירת דם, כימיה עם ברזל ו־B12 ובדיקת שתן, ומביאים את התוצאות לירפ״א.',
      'רשמי, 2018 (ישן): ירפ״א היא יחידת הרפואה האווירית. שם הבדיקות הרפואיות הנוספות.',
      'של המשחק: אין כישלון רפואי אקראי, ומי שלא הביא תוצאות מקבל תור נוסף. בפועל זה מיון רפואי של ממש.',
    ],
  },
  after: {
    title: 'מה אחרי',
    points: [
      'רשמי (דף התפקיד, נקרא 12.12.2026): טירונות בבא״ח צנחנים, ואז מסלול שמזכה ברובאי 06. באמצע המסלול מסע כומתה אדומה, ובסופו יחידת האם בתל נוף.',
      'רשמי, 08.06.2017 (ישן): כ־150 צניחות במהלך התפקיד, וצניחה חופשית מ־12,000 רגל.',
      'חדשות (mako, 21.02.2012, ישן): באותה שנה התחילו את הקורס 55 חניכים, מהם 14 בנות.',
      'חדשות (וואלה, עודכן 25.07.2025): כשפרצה המלחמה ההכשרות בצניחה נעצרו, ומדריכות הצניחה הוצבו כמאבטחות של פלוגות רפואה בדרום. אחרי כמה חודשים ההכשרות חודשו.',
    ],
  },
  unit: {
    title: 'ידעת? זה לא חיל האוויר',
    points: [
      'ויקיפדיה (חטיבת המרום, נקרא 12.12.2026): יחידת הצניחה וההטסה שייכת לחטיבת המרום, שכפופה למקחצ״ר, כלומר לזרוע היבשה ולא לחיל האוויר.',
      'דף מידע (2023): הבסיס "מרום" צמוד לבסיס חיל האוויר תל נוף, והמיון הרפואי שאחריו הוא בירפ״א. כנראה מכאן הבלבול (הסקה של המשחק).',
    ],
  },
  madagRoute: {
    title: 'ומה עם המדא״ג?',
    points: [
      'הסקה של המשחק, לא מקור: ביום בווינגייט עברת גם את מה שבודקים במיון מדריכי הכושר הקרבי (ביפ, ריאיון).',
      'רשמי, 08.02.2017 (ישן): המיון בווינגייט למדריכות צניחה הוא למי שעברה את המיון להדרכת ספורט.',
      'הסקה של המשחק: ייתכן שמסלול המדא״ג עדיין פתוח לך.',
      'במשחק אפשר לנסות את מיון המדא״ג כשלב נפרד.',
    ],
  },
};

/** The info sheet (the 2023 PDF), summarised in the game's words. Shown as a document on the laptop. */
export const SHEET = {
  title: 'מידע ליום מיון מדריכי/ות צניחה',
  label: 'דף מידע למלש״ב · נוצר 08.2023 · לא אומת כמסמך מאתר רשמי',
  sections: [
    {
      head: 'מקום ושעה',
      lines: [
        'בסיס "מרום", צמוד לבסיס תל נוף, בין צומת ביל״ו לגדרה. בית הספר לצניחה נמצא בתוכו.',
        'התייצבות ב־17:00 בצומת תל נוף. משם יש הסעות לבסיס.',
        'מי שמגיע/ה עם ההורים: ישר לשער, גם כן ב־17:00. אסור להגיע בטרמפים.',
      ],
    },
    {
      head: 'מסמכים',
      lines: ['תעודת זהות ושתי תמונות פספורט.', 'טופס רפואי שמילא/ה רופא/ת המשפחה. הגעה איתו היא "תנאי לקיום המיון".'],
    },
    {
      head: 'מבחן כושר',
      lines: [
        'בוחן ביפים ובוחן כוח (מתח, מקבילים).',
        'בגדי ספורט ונעלי ספורט. לא כפכפים ולא סנדלים. חולצת טריקו, לא גופייה.',
        'בגדים להחלפה, בקבוק מים וכריך. ארוחת צהריים בבסיס.',
      ],
    },
    {
      head: 'לינה',
      lines: ['להביא ציוד שינה (מקבלים מזרון ושק״ש) וכלי רחצה.'],
    },
    {
      head: 'הרצאה',
      lines: [
        'מכינים שני נושאים ומציגים בעל פה במשך 5 דקות, בלי חומרי עזר. הבוחן בוחר על איזה מהשניים תרצה/י.',
        'נושא אחד חופשי: תחביב, תחום עניין או כל נושא אחר. נושא שני מתוך רשימה של 12 נושאים.',
      ],
    },
    {
      head: 'אחרי המיון',
      lines: [
        'מי שעבר/ה מקבל/ת זימון בדואר והודעה טלפונית להמשך המיון הרפואי בירפ״א.',
        'הזמן בין המיונים קצר. לכן לעשות מראש בקופת החולים: ספירת דם, כימיה עם ברזל ו־B12 ובדיקת שתן. את התוצאות מביאים לירפ״א.',
      ],
    },
  ],
  footer: 'הטקסט מסוכם במילים של המשחק. המקור: קובץ PDF של דף מידע למלש״ב (נוצר 01.08.2023), שמאוחסן באתר טפסים פרטי.',
};

/** The week before: free afternoons (the game's own number) and the errands. `sheet`: asked for by the info sheet. */
export const AFTERNOONS = 4;
export const ERRANDS = [
  { id: 'doctor', icon: '🩺', label: 'רופא/ת המשפחה', sub: 'למלא את הטופס הרפואי (בלעדיו אין מיון)', sheet: true },
  { id: 'lab', icon: '🧪', label: 'קופת החולים', sub: 'ספירת דם, כימיה עם ברזל ו־B12, בדיקת שתן (לירפ״א)', sheet: true },
  { id: 'photos', icon: '📸', label: 'צילום תמונות פספורט', sub: 'שתי תמונות', sheet: true },
  { id: 'train', icon: '💪', label: 'אימון מתח ומקבילים בגינה', sub: 'של המשחק: יותר חזרות במבחן הכוח' },
  { id: 'rehearse', icon: '🗣️', label: 'להרצות מול המשפחה', sub: 'של המשחק: פחות גמגומים בהרצאה' },
];

/**
 * The bag (task A). `need`: the info sheet's list; `from`: an errand that has to be done first, otherwise the item
 * is missing or blank; the rest are traps with a note.
 */
export const BAG = [
  { id: 'id', label: 'תעודת זהות', icon: '🪪', need: true },
  { id: 'photos', label: 'שתי תמונות פספורט', icon: '🖼️', need: true, from: 'photos', missing: 'לא צילמת' },
  { id: 'form', label: 'הטופס מרופא/ת המשפחה', icon: '📋', need: true, from: 'doctor', missing: 'הטופס עדיין ריק' },
  { id: 'shoes', label: 'נעלי ספורט', icon: '👟', need: true },
  { id: 'tshirt', label: 'חולצת טריקו', icon: '👕', need: true },
  { id: 'change', label: 'בגדים להחלפה', icon: '🩳', need: true },
  { id: 'food', label: 'בקבוק מים וכריך', icon: '🥪', need: true },
  { id: 'sleep', label: 'ציוד שינה', icon: '🛌', need: true },
  { id: 'wash', label: 'כלי רחצה', icon: '🪥', need: true },
  { id: 'flipflops', label: 'כפכפים', icon: '🩴', note: 'בדף המידע: לא כפכפים ולא סנדלים.' },
  { id: 'tank', label: 'גופייה', icon: '🎽', note: 'בדף המידע: חולצת טריקו, לא גופייה.' },
  { id: 'notes', label: 'דפי ההרצאה', icon: '📝', note: 'ההרצאה בלי חומרי עזר.' },
  { id: 'blood', label: 'תוצאות בדיקות הדם', icon: '🧾', from: 'lab', missing: 'לא עשית בדיקות', note: 'התוצאות הן לירפ״א, לא ליום הזה. לא נורא, רק משקל.' },
  { id: 'mattress', label: 'מזרון מתקפל', icon: '🧺', note: 'מזרון ושק״ש מקבלים בבסיס.' },
];

export const FREE_TOPICS = ['הספורט שאני עושה', 'כלי הנגינה שלי', 'בישול לאנשים שאני אוהב/ת', 'טיול שעשיתי', 'איך בונים משחק מחשב'];

/** Seven of the twelve topics on the 2023 list; the other five are about people (the game shows no real names). */
export const LIST_TOPICS = [
  'האדם על הירח',
  'היסטוריה של הצניחה',
  'חי וצומח במדבר יהודה',
  'התחממות גלובלית',
  'תאונות דרכים בישראל',
  'האביב הערבי',
  'מלחמת לבנון',
];
export const LIST_NOTE = 'ברשימה המלאה 12 נושאים. חמשת האחרים הם על אישים מתולדות המדינה ומהספרות העברית.';

/** Evenings to prepare the two talks (the game's own number). */
export const PREP_EVENINGS = 5;

/** The skeleton of a 5-minute talk (the game's own simple model). `slot`: where it belongs; null: a trap. */
export const SKELETON_SLOTS = ['פתיחה', 'נקודה 1', 'נקודה 2', 'נקודה 3', 'סיכום'];
export const SKELETON_CARDS = [
  { id: 'hook', text: 'שאלה לקהל או תמונה במילים', slot: 'open' },
  { id: 'why', text: 'מה הנושא, ולמה הוא נוגע גם לכם', slot: 'mid' },
  { id: 'core', text: 'הרעיון המרכזי, עם דוגמה אחת', slot: 'mid' },
  { id: 'story', text: 'סיפור קצר או מספר אחד שזוכרים', slot: 'mid' },
  { id: 'close', text: 'משפט אחד שנשאר בראש', slot: 'close' },
  { id: 'read', text: 'לקרוא מהדף מילה במילה', slot: null },
  { id: 'dates', text: 'רשימה של 20 תאריכים', slot: null },
];

export const COMMANDER = { name: 'סרן רוני', title: 'מפקד המיון', icon: '🧢' };
export const VETERAN = { name: 'רס״ל יעל', title: 'מדריכת צניחה ותיקה', icon: '🪂' };
export const PSYCH = { name: 'נדב', title: 'פסיכולוג', icon: '🧠' };
export const EXAMINER = { name: 'סמל גיא', title: 'מדריך צניחה · בוחן', icon: '🎖️' };
export const GUARD = { name: 'שומר', title: 'בשער', icon: '💂' };
export const MEDIC = { name: 'חובשת', title: 'בה״ד 8', icon: '🧑‍⚕️' };
export const WINGATE_CMD = { name: 'סרן שני', title: 'מפקדת המיון בבה״ד 8', icon: '🧢' };
export const DOCTOR = { name: 'ד״ר אסף', title: 'רופא · ירפ״א', icon: '🩺' };
export const CLERK = { name: 'פקידת קבלה', title: 'ירפ״א', icon: '🗂️' };

export const SMS_GIRL = {
  from: 'מתגייסים · הודעות וזימונים',
  time: 'יום א׳ · 18:30',
  text: ['זימון למיון פיזי למדריכות צניחה.', 'בה״ד 8, מכון וינגייט. יום ה׳, 07:30.', 'להביא שאלון רפואי חתום, מים, אוכל ובגדי ספורט.'],
};

export const MAIL_REPLY = {
  from: 'בית הספר לצניחה · מייל',
  time: 'יומיים אחר כך · 10:12',
  text: ['קיבלנו את הפנייה שלך.', 'אתה מוזמן למיון התעסוקתי בבסיס "מרום".', 'דף המידע מצורף. לקרוא אותו עד הסוף.'],
};

export const CALL_GIRL = {
  from: 'בית הספר לצניחה',
  time: 'שבוע אחרי ווינגייט · 12:40',
  text: ['עברת את המיון הפיזי.', 'את מוזמנת למיון התעסוקתי בבסיס "מרום".', 'דף המידע נשלח אלייך. לקרוא אותו עד הסוף.'],
};

export const SMS_IRPA = {
  from: 'בית הספר לצניחה',
  time: 'אחרי המיון · 16:05',
  text: ['עברת את המיון התעסוקתי.', 'זימון להמשך המיון הרפואי בירפ״א נשלח אליך גם בדואר.', 'להביא את תוצאות הבדיקות מקופת החולים.'],
};

/** The group exercise (the game's own content; the station itself is from the 2018 page). score 0..1. */
export const GROUP_TASK =
  'משימה לצוות: בעוד 20 דקות מגיעה קבוצת תלמידים לראות צניחה. תכננו להם תדריך בטיחות של 5 דקות. כל אחד מכם מלמד את הצוות חלק אחד.';
export const TEAM = ['אורי', 'מאיה', 'נועם', 'טל', 'עדי'];
export const GROUP = [
  {
    who: 'הצוות',
    q: 'המדריכה מניחה את הדף על הרצפה והולכת לעמוד בצד. שקט. כולם מסתכלים אחד על השני.',
    choices: [
      { text: 'מציע/ה לחלק את החלקים ולקבוע מתי כל אחד מציג.', score: 1 },
      { text: 'שואל/ת כל אחד במה הוא טוב, ורק אז מחלקים.', score: 0.9 },
      { text: 'מחכה שמישהו אחר יתחיל.', score: 0.3 },
      { text: 'מכתיב/ה לכולם מה לעשות, בלי לשאול.', score: 0.15 },
    ],
  },
  {
    who: 'נועם',
    q: 'נועם שותק כבר עשר דקות. הוא קיבל את חלק "מה עושים אם מישהו מרגיש לא טוב" ונתקע.',
    choices: [
      { text: 'פונה אליו: "מה יש לך עד עכשיו? בוא נעבור על זה יחד דקה."', score: 1 },
      { text: 'ממשיך/ה. אין זמן, הוא יסתדר.', score: 0.2 },
      { text: 'לוקח/ת ממנו את החלק ועושה אותו לבד.', score: 0.25 },
    ],
  },
  {
    who: 'מאיה',
    q: 'מאיה ואורי מתווכחים אם להתחיל בסרטון או בהדגמה. הזמן רץ.',
    choices: [
      { text: 'מסכם/ת במשפט את שתי הדעות ומציע/ה: הדגמה קצרה, ואז שאלה לקהל.', score: 1 },
      { text: 'מציע/ה הצבעה מהירה וממשיכים.', score: 0.75 },
      { text: 'אומר/ת להם בקול רם להפסיק לריב.', score: 0.15 },
      { text: 'שותק/ת ומחכה שיסיימו.', score: 0.3 },
    ],
  },
  {
    who: 'הצוות',
    q: 'התור שלך ללמד את הצוות את החלק שלך: "איפה עומדים ולמה לא מתקרבים לאזור הנחיתה".',
    choices: [
      { text: 'מסביר/ה בקצרה, מצייר/ת בחול איפה עומדים, ושואל/ת מישהו לחזור על זה.', score: 1 },
      { text: 'מקריא/ה מהר את מה שכתבתי, כדי לחסוך זמן.', score: 0.3 },
      { text: 'מבקש/ת ממישהו אחר להציג במקומי.', score: 0.1 },
    ],
  },
  {
    who: 'רס״ל יעל',
    q: 'נגמר הזמן. המדריכה שואלת: "מי לדעתך תרם הכי הרבה לצוות היום?"',
    choices: [
      { text: 'מציין/ת מישהו אחר ונותן/ת דוגמה למה שהוא עשה.', score: 1 },
      { text: '"כולם היו מעולים."', score: 0.45 },
      { text: '"אני. בלעדיי לא היינו מסיימים."', score: 0.1 },
    ],
  },
];

/**
 * The interview with the psychologist and the veteran instructor (the game's own questions, built on the traits the
 * role page asks for). `t`: trait changes shown at the end; `fear`: changes where the fear meter starts on the tower.
 */
export const INTERVIEW = [
  {
    by: 'psych',
    q: 'למה דווקא מדריך/ת צניחה?',
    choices: [
      { text: 'ראיתי מדריכים בצניחה של מישהו קרוב, ורציתי להיות שם.', score: 1, t: { motivation: 2 } },
      { text: 'ראיתי את התפקיד בשאלון ההעדפות, ואז קראתי עליו הכול.', score: 0.8, t: { motivation: 1 } },
      { text: 'בשביל הכומתה האדומה.', score: 0.4, t: {} },
      { text: 'אמרו לי שזה קל יחסית.', score: 0, t: { motivation: -2 } },
    ],
  },
  {
    by: 'psych',
    q: 'ספר/י על פעם שלימדת מישהו משהו.',
    choices: [
      { text: 'דוגמה ממשית, ומה שיניתי כשהוא לא הבין בפעם הראשונה.', score: 1, t: { instruct: 2 } },
      { text: 'תשובה ארוכה וכללית על כמה שאני אוהב/ת לעזור.', score: 0.4, t: {} },
      { text: '"אני לא ממש מלמד/ת אנשים."', score: 0.1, t: { instruct: -1 } },
    ],
  },
  {
    by: 'veteran',
    q: 'חניך קופא בדלת המטוס. מה עושים?',
    choices: [
      { text: 'נשאר/ת רגוע/ה, נותן/ת הוראה קצרה וברורה, ופועל/ת לפי הנוהל ולפי המדריך הבכיר.', score: 1, t: { care: 2 } },
      { text: 'צועק/ת עליו שיזוז.', score: 0.2, t: { care: -1 } },
      { text: '"דוחפים אותו."', score: 0, t: { care: -3 }, safety: true },
    ],
  },
  {
    by: 'veteran',
    q: 'בבדיקת ציוד את/ה רואה שחבר/ה לצוות פספס/ה משהו. את/ה הכי צעיר/ה שם.',
    choices: [
      { text: 'עוצר/ת ואומר/ת מיד, גם אם זה לא נעים.', score: 1, t: { team: 2, mature: 1 } },
      { text: 'אומר/ת לו/לה אחר כך, בשקט.', score: 0.3, t: { team: -1 } },
      { text: 'שותק/ת. לא רוצה לריב.', score: 0, t: { team: -3 } },
    ],
  },
  {
    by: 'psych',
    q: 'מה מפחיד אותך?',
    choices: [
      { text: 'תשובה כנה, ואיך אני מתמודד/ת עם זה.', score: 1, t: { mature: 2 }, fear: -0.1 },
      { text: '"שום דבר."', score: 0.3, t: { mature: -1 } },
      { text: '"גבהים. אז אולי זה לא בשבילי."', score: 0.3, t: { mature: -1 }, fear: 0.2 },
    ],
  },
  {
    by: 'veteran',
    q: 'תעמוד/י מול לוחמים מבוגרים ממך ותיתן/י הוראות. איך יקשיבו לך?',
    choices: [
      { text: 'ידע מקצועי וסמכות רגועה. אני יודע/ת על מה אני מדבר/ת.', score: 1, t: { command: 2 } },
      { text: '"בצעקות."', score: 0.2, t: { command: -1 } },
      { text: '"אקווה שיקשיבו."', score: 0.25, t: { command: -1 } },
    ],
  },
];

export const TRAIT_NAMES = {
  motivation: 'מוטיבציה',
  instruct: 'הדרכה',
  care: 'טיפול באדם',
  team: 'עבודת צוות',
  mature: 'בשלות',
  command: 'פיקוד',
};

/** The harness check on the tower (the game's own; a harness is mentioned only in 2011). One item is wrong. */
export const HARNESS = [
  { id: 'legs', label: 'רצועות הרגליים', ok: 'שתיהן עברו באבזם ומהודקות. אצבע אחת נכנסת.', bad: 'רצועת הרגל השמאלית לא עברה באבזם.' },
  { id: 'chest', label: 'רצועת החזה', ok: 'סגורה. הלשונית נכנסה עד הסוף.', bad: 'הלשונית נכנסה רק עד חצי.' },
  { id: 'buckle', label: 'האבזם הראשי', ok: 'נעול, והקצה עבר בחזרה.', bad: 'הקצה לא עבר בחזרה דרך האבזם.' },
  { id: 'link', label: 'החיבור לכבל', ok: 'הקרבינה נעולה, השער סגור.', bad: 'השער של הקרבינה לא נעול.' },
];
