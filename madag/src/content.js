// יום מיון מדריכי/ות כושר קרבי (מדא״ג) בווינגייט: the facts the stage shows, the bag, and the interview.
//
// Sources (report "מיוני תומכי לחימה ולא קרביים", research 07.12.2026):
// - Official (mitgaisim, "המיון לתפקיד מדריכי הכושר הקרבי", 23.11.2022): one day at בה״ד 8 (the combat fitness
//   school) in the Wingate Institute: intake and a medical check by medics (a doctor on site for anything not right),
//   opening talks by the screening commander and the doctor, the beep test (18 m, a beep starts every shuttle, a
//   minimum bar; below it you don't go on), a personal psychological interview (instruction ability and motivation;
//   you can show sport or instruction experience), a decision from everything gathered that day, and an
//   "explanation day" for those who pass. Bring: the medical questionnaire signed by the family doctor, the call-up,
//   medical papers if any, water and food, something to write with, sport clothes; sleep at least 7 hours ("the day
//   is long and tiring"). A waiver can be signed up to a week after the day. After enlisting: basic training 02 and a
//   12–14 week course; the placement is given during the course. Marking the role "high wish" in the preference
//   questionnaire is a condition for the call-up.
// - Official role page ("אשכול אימון גופני", read 20.11.2026): "fitness tests (beep test) and a personal interview",
//   for men and women; profile 72, דפ״ר 30, Hebrew 7, and for women הדרכה 3 in יום המא״ה; labelled combat support.
// - Official (08.02.2017, old): the women's parachute-instructor screening starts with those who passed this one.
// - Prep sites (כושר קרבי Xpert, ateamkravi; undated): twice a year; for women about 40 shuttles; bring two
//   recommendations and certificates.
// Everything else (the people, the questions, the bag mini-game, the energy, the men's bar, the scoring) is the game's own.

export const FACTS = {
  invite: {
    title: 'מי מגיע/ה ליום המיון',
    points: [
      'רשמי (דף התפקיד, נקרא 20.11.2026): פרופיל 72, דפ״ר 30, עברית 7. לבנות גם ציון הדרכה 3 ביום המא״ה. פתוח לבנים ולבנות.',
      'רשמי (2022): תנאי לזימון הוא לסמן את התפקיד "ברצון גבוה" בשאלון ההעדפות, ולהביא שאלון רפואי חתום על ידי רופא המשפחה.',
      'לפי אתר הכנה: המיון מתקיים פעמיים בשנה.',
      'ידעת? באתר מתגייסים המיון מופיע תחת "תפקידי עורף", אבל דף התפקיד מתייג אותו "תומך לחימה".',
    ],
  },
  bag: {
    title: 'מה להביא',
    points: [
      'רשמי (2022): שאלון רפואי חתום, הזימון, אישורים רפואיים (אם יש), מים ואוכל, כלי כתיבה ובגדי ספורט.',
      'רשמי: לישון לפחות 7 שעות, כי "היום ארוך ומעייף".',
      'לפי אתר הכנה: כדאי להביא לריאיון שתי המלצות ותעודות הצטיינות.',
    ],
  },
  day: {
    title: 'מהלך היום בבה״ד 8',
    points: [
      'רשמי (2022): קליטה ובדיקה אצל חובשים. מי שמשהו אצלו לא תקין נבדק גם אצל רופא במקום.',
      'רשמי: שיחות פתיחה. מפקד המיון מסביר את מהלך היום, והרופא את התנאים הרפואיים.',
      'רשמי: מבחן הביפים, ריצה של 18 מטר. בכל מקצה צליל מזניק. יש רף מינימלי, ומי שלא עומד בו לא ממשיך ביום המיון.',
      'רשמי: ריאיון פסיכולוגי אישי שבודק יכולות הדרכה ומוטיבציה. אפשר להציג בו ניסיון בספורט או בהדרכה.',
    ],
  },
  beep: {
    title: 'הרף בביפ',
    points: [
      'הרף הרשמי לא פורסם. לפי אתר הכנה: לבנות כ־40 קטעים.',
      'במשחק: לבנות 40 קטעים, ולבנים 56 (מספר של המשחק). הזמן רץ פי 3 מהר, כדי שהמבחן לא ייקח עשר דקות.',
      'רווח (או הכפתור) לכל צעד. להגיע לקו לפני הצפצוף. פעמיים ברצף לא הגעת: יוצאים.',
    ],
  },
  after: {
    title: 'אחרי יום המיון',
    points: [
      'רשמי (2022): ההחלטה מתקבלת באותו יום, לפי כל מה שנאסף. מי שעבר מוזמן ל"יום הסברה".',
      'רשמי: אפשר לחתום על ויתור על המסלול עד שבוע מיום המיון.',
      'רשמי: אחרי הגיוס טירונות 02, ואז קורס של 12–14 שבועות בבה״ד 8. השיבוץ ליחידה נמסר במהלך הקורס.',
      'רשמי (2017, ישן): מיון מדריכות הצניחה מתחיל במי שעברו את המיון הזה, וממשיך בתל נוף ובירפ״א. מדריכת צניחה מוגדרת שם כתפקיד לחימה.',
    ],
  },
};

export const SMS_INVITE = {
  from: 'מתגייסים · הודעות וזימונים',
  time: 'יום א׳ · 18:30',
  text: ['זימון ליום מיון מדריכי/ות כושר קרבי.', 'יום ה׳, 07:30, בה״ד 8, מכון וינגייט.', 'יש להביא שאלון רפואי חתום על ידי רופא/ת המשפחה.'],
};

/** The bag mini-game. `need`: the official list; `bonus`: the prep-site tip; the rest stays home. */
export const BAG = [
  { id: 'medical', label: 'שאלון רפואי חתום', icon: '📋', need: true },
  { id: 'callup', label: 'הזימון', icon: '✉️', need: true },
  { id: 'food', label: 'מים ואוכל', icon: '🥪', need: true },
  { id: 'pen', label: 'כלי כתיבה', icon: '✏️', need: true },
  { id: 'clothes', label: 'בגדי ספורט ונעלי ריצה', icon: '👟', need: true },
  { id: 'recs', label: 'שתי המלצות ותעודת הצטיינות', icon: '📜', bonus: true },
  { id: 'speaker', label: 'רמקול נייד', icon: '🔊' },
  { id: 'laptop', label: 'מחשב נייד', icon: '💻' },
  { id: 'flipflops', label: 'כפכפים', icon: '🩴' },
];

export const COMMANDER = { name: 'סרן שני', title: 'מפקדת המיון', icon: '🧢' };
export const DOCTOR = { name: 'ד״ר עמית', title: 'רופא', icon: '🩺' };
export const MEDIC = { name: 'ליאור', title: 'חובש', icon: '🧑‍⚕️' };
export const PSYCH = { name: 'מיכל', title: 'פסיכולוגית', icon: '🧠' };

/** The psychological interview (topics: instruction and motivation). Scores are the game's own. */
export const INTERVIEW = [
  {
    q: 'למה דווקא מדא״ג?',
    choices: [
      { text: 'מספר/ת על ספורט שאני עושה, ועל הרצון ללמד אחרים להתקדם.', score: 1 },
      { text: '"כי זה ליד הבית ואין שמירות."', score: 0.1 },
      { text: '"אני אוהב/ת להתאמן."', score: 0.5 },
    ],
  },
  {
    q: 'יצא לך פעם להדריך או ללמד מישהו?',
    choices: [
      { text: 'כן: הדרכתי בתנועת נוער / אימנתי ילדים. מספר/ת מה היה קשה.', score: 1 },
      { text: '"לא ממש, אבל אני רוצה ללמוד."', score: 0.6 },
      { text: '"לא, ואני לא אוהב/ת לדבר מול אנשים."', score: 0.1 },
    ],
  },
  {
    q: 'חניך בפלוגה לא מצליח לעבור את ריצת ה־3,000 ואומר שהוא מוותר. מה תעשה/י?',
    choices: [
      { text: 'אשב איתו, נבין מה קשה, ונבנה תוכנית קטנה שבוע אחרי שבוע.', score: 1 },
      { text: 'אגיד לו שזה תלוי רק בו.', score: 0.3 },
      { text: 'אוותר עליו ואתמקד באחרים.', score: 0.1 },
    ],
  },
  {
    q: 'ספר/י על פעם שנכשלת במשהו.',
    choices: [
      { text: 'דוגמה אמיתית, ומה עשיתי אחרי.', score: 1 },
      { text: '"אני לא באמת נכשל/ת."', score: 0.1 },
      { text: '"היה, אבל זה לא היה באשמתי."', score: 0.3 },
    ],
  },
];

/** The ordering task in the interview: how to teach a warm-up (the game's own simple teaching model). */
export const TEACH_ORDER = ['הסבר: מה עושים ולמה', 'הדגמה: מראים פעם אחת', 'תרגול: כולם עושים, ואני עובר/ת ביניהם', 'משוב: מה היה טוב ומה לשפר'];
