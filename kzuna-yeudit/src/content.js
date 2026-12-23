// מיון לקצונה ייעודית (the screening for the designated officer tracks, before enlistment): the facts the stage shows,
// the tracks and their contradicting pages, the questionnaire, the online group simulation and the interview.
//
// Sources (report "מיון מסלולי קצונה ייעודית 2026", every line re-read on 12–13.12.2026; the role pages marked * were
// opened again on 23.12.2026):
// - Official guide (mitgaisim, "המדריך המלא לקצונה ייעודית", 16.07.2023, updated 07.10.2026): men and women with officer
//   data who ranked the cluster high; a pre-army screening in the corps plus the general officer tests; step 1 is an
//   online questionnaire (biographical and personal, no knowledge tests), the tracks are ranked by corps at its end;
//   some are accepted by the questionnaire alone, the others get an online follow-up with group simulations of leading;
//   a waiver up to a week from the screening day, on the enlistment day and during the first training; one year of קבע
//   signed when entering the officers' course; basic training 02 of about a month, a professional course of about two
//   months, בה״ד 1 of about 11 weeks, a corps completion of about two months.
// - Official role pages: טנ״א* (08.10.2025), קשת* (03.07.2025), קשת second page* (12.06.2025), חץ* (12.06.2025),
//   logistics (02.08.2026), מתפ״ש (31.03.2025), תקשוב מבצעי* (11.08.2025), הגנת הגבולות* (04.10.2026). Five of them
//   describe one day: an opening lecture, a group screening (thinking, communication, teamwork, command) and an
//   interview (fit and motivation). None says whether the day is online.
//   The site contradicts itself: the badge of טנ״א says 64 and its text 45; one קשת page says 45–64 and another 64+.
//   The stage shows both numbers and never picks one.
// - Official, old (mitgaisim, 06.02.2017): a day at מחנה ידין, about six hours, groups of eight, assessed by a reservist
//   and a רס״ן; the answer by SMS about a month later, with the name of the corps.
// - Official, old, general (mitgaisim, 10.11.2021): online screenings are taken from a computer, with a working camera,
//   in a quiet corner, connecting a few minutes early; being late counts as not showing up, with no second chance.
// - The combat tracks with their own screening: קשר״ג (01.09.2025, article 12.12.2023, interview 18.08.2026), battalion
//   intelligence officer (06.01.2026; the name "תבור" only on a prep site), מטאור (22.07.2026; old page 16.02.2025).
// - News (סרוגים, 15.12.2025): the August 2026 placement reform.
// Everything else (the statements, the times, the scenario, the people, the questions, the scores, the pass lines and
// the placement rule) is the game's own.

const GUIDE = 'רשמי ("המדריך המלא לקצונה ייעודית", 16.07.2023, עודכן 07.10.2026)';

export const FACTS = {
  invite: {
    title: 'מי מוזמן/ת למיון הזה',
    points: [
      `${GUIDE}: בנים ובנות עם נתוני קצונה, שדירגו את האשכול גבוה בשאלון ההעדפות. המיון הוא לפני הגיוס, ונפרד מיום המא״ה.`,
      'רשמי (דפי התפקיד, 2025–2026): כמעט בכל הדפים כתוב דפ״ר 60. בדף של התקשוב המבצעי לא כתוב דפ״ר.',
      'לא נמצא מקור: איך הזימון מגיע ומתי בשנה. המסרון הזה הוא של המשחק.',
    ],
  },
  gate: {
    title: 'אפשר להתקבל בלי שראו אותך',
    points: [
      `${GUIDE}: חלק מהמועמדים מתקבלים לפי השאלון בלבד. האחרים ממשיכים ל"מיון המשך מקוון" עם סימולציות קבוצתיות.`,
      'לא נמצא מקור: כמה מתקבלים ככה, ולפי מה מחליטים.',
      'של המשחק: ציון 85% ומעלה עם תשובות עקביות = התקבלת. פחות מ־50% = לא ממשיכים.',
    ],
  },
  online: {
    title: 'כללי מיון מקוון',
    points: [
      'רשמי, ישן (מתגייסים, 10.11.2021): מתחברים ממחשב ולא מטלפון, עם מצלמה תקינה, בפינה שקטה, וכמה דקות לפני הזמן.',
      'רשמי, ישן (שם): מי שמאחר/ת נחשב/ת כמי שלא התייצב/ה, ואי אפשר לעשות את המיון שוב.',
      'הכתבה כללית, על כל המיונים המקוונים. היא לא מזכירה את הקצונה הייעודית.',
    ],
  },
  day: {
    title: 'מה כתוב על יום המיון, ומה לא',
    points: [
      'רשמי (חמישה דפי תפקיד, 03.2025 עד 10.2026): יום אחד. הרצאת פתיחה, מיון קבוצתי שבוחן חשיבה, תקשורת בין־אישית, עבודת צוות ופיקודיות, וריאיון אישי.',
      `${GUIDE}: הסימולציות בוחנות "את יכולת ההנהגה וההובלה".`,
      'לא נמצא מקור: מה התרחיש, ואם היום מקוון או פרונטלי. במדריך כתוב "מיון המשך מקוון", ולכן במשחק הוא מקוון.',
      'של המשחק: הפלוגה, שש הבעיות, המשתתפים וכל הציונים.',
    ],
  },
  then: {
    title: 'ככה זה היה ב־2017',
    points: [
      'רשמי, ישן (מתגייסים, 06.02.2017): יום פרונטלי במחנה ידין, כשש שעות, בקבוצות של שמונה. בחנו איש מילואים וקצין בדרגת רס״ן.',
      'רשמי, ישן (שם): התשובה הגיעה במסרון כחודש אחרי המיון, ובה שם החיל.',
      'לא נמצא מקור: כמה זמן מחכים היום. "חודש" במשחק הוא לפי 2017.',
    ],
  },
  assign: {
    title: 'איך משבצים לחיל',
    points: [
      'רשמי (דף טנ״א, 08.10.2025): לפי מכלול הנתונים האישיים, ההעדפות, שיקולים מקצועיים וצורכי הצבא.',
      'של המשחק: ציון של 80% ומעלה נותן את העדיפות הראשונה. ציון נמוך יותר יכול לתת את השנייה או את השלישית.',
      'רשמי (שם): הסיכויים למי שעומד/ת בדרישות מוגדרים "גבוה". מספרים של מוזמנים ומתקבלים לא פורסמו.',
    ],
  },
  withdraw: {
    title: 'אפשר להתחרט',
    points: [
      `${GUIDE}: אפשר לוותר עד שבוע מיום המיון, ביום הגיוס, וגם במהלך ההכשרה הראשונית.`,
      `${GUIDE}: שנת קבע אחת, נוספת על שירות החובה. מתחייבים עליה בכניסה לקורס הקצינים.`,
    ],
  },
  road: {
    title: 'הדרך לקצונה',
    points: [
      `${GUIDE}: טירונות רובאי 02 של כחודש, קורס מקצועי של כחודשיים, קורס קצינים בבה״ד 1 והשלמה חילית של כחודשיים.`,
      'כמה זמן בבה״ד 1? במדריך כתוב כ־11 שבועות, ובדפי התפקיד 10 שבועות. שני המקורות רשמיים.',
      `${GUIDE}: הקבלה היא למסלול. כדי להיות קצין/ה צריך להצליח גם במבדקי הקצונה.`,
    ],
  },
  reform: {
    title: '2026: השיבוץ זז לי״א',
    points: [
      'חדשות (סרוגים, 15.12.2025): ממחזור הגיוס של אוגוסט 2026, מי שלא מיועד/ת ללחימה יידע/תדע את השיבוץ כבר בכיתה י״א, ויוכל/תוכל לגשת לפחות למיון אחד נוסף.',
      'לא נמצא מקור: איך זה משפיע על המיון לקצונה הייעודית.',
    ],
  },
};

/** The invitation (channel and wording are the game's: neither was published). */
export const SMS_INVITE = {
  from: 'מתגייסים · הודעות וזימונים',
  time: 'יום א׳ · 19:10',
  text: [
    'שלום! הנתונים שלך מתאימים למיון לקצונה הייעודית.',
    'שלב ראשון: שאלון מקוון. שאלות עלייך, בלי מבחני ידע. בסוף מדרגים מסלולים.',
    'אפשר למלא הערב מהבית.',
    '(נוסח ההודעה של המשחק)',
  ],
};

/** Asked only when there is no result of the צו ראשון stage. */
export const PROFILES = [
  { value: 82, label: '82 או 97' },
  { value: 72, label: '72' },
  { value: 64, label: '64' },
  { value: 45, label: '45' },
];

/** The combat tracks that have a screening of their own (shown to profile 72 and up). */
export const COMBAT = [
  {
    id: 'kesharg',
    icon: '📡',
    name: 'קשר״ג/ית',
    sub: 'קצין/ת תקשוב קרבי',
    lines: [
      'רשמי (דף התפקיד, 01.09.2025): פרופיל 72 ומעלה, דפ״ר 60, נשים וגברים.',
      'רשמי (שם): מיון של יומיים עם לינה בבה״ד 7. כושר, תרגילים קבוצתיים, מבחנים קוגניטיביים וריאיון.',
      'רשמי (כתבה, 12.12.2023): מביאים תעודה מזהה, שאלון רפואי ודף זימון.',
      'לא נמצא מקור: ספי הכושר.',
    ],
  },
  {
    id: 'kaman',
    icon: '🗺️',
    name: 'קמ״ן גדוד',
    sub: 'מודיעין השדה',
    link: '../klal-haman/?new=1',
    lines: [
      'רשמי (דף התפקיד, 06.01.2026): פרופיל 72 ומעלה. לפי הסימון בדף: גברים בלבד.',
      'רשמי (שם): קודם מיון כלל חמ״ן, אחריו מיון ייעודי, ובסוף ריאיון קבלה. ההכשרה 19 חודשים, עם מנטור.',
      'אתר הכנה (8200academy, לא מתוארך): קורא למסלול "תבור" וכותב שהוא מעורב. בדף הרשמי שני הדברים לא כתובים.',
    ],
  },
  {
    id: 'meteor',
    icon: '☄️',
    name: 'מטאור',
    sub: 'חיל התותחנים',
    lines: [
      'רשמי (דף התפקיד, 22.07.2026): דפ״ר 60, נשים וגברים. מבחנים, מיון מנהיגות וריאיון, וגיבוש פיזי שבוע אחרי הגיוס.',
      'הדפים לא מסכימים על הפרופיל: 82 ומעלה בתג של הדף העדכני, 72 ומעלה בדף הישן (רשמי, 16.02.2025).',
      'וגם לא על ההתחייבות: שנת קבע בעדכני, הארכה של שנה ו־4 חודשים בישן.',
    ],
  },
];

/**
 * The tracks of the unified screening. `split`: two official numbers that do not agree, shown side by side.
 * `fact` is the right answer when the interviewer asks what you read about your first choice.
 */
export const TRACKS = [
  {
    id: 'tana',
    icon: '🔧',
    name: 'טנ״א',
    sub: 'חיל הטכנולוגיה והאחזקה',
    role: 'מפקד/ת מחלקת טנ״א בגדוד',
    date: '08.10.2025',
    split: [
      ['התג בראש הדף', '64 ומעלה'],
      ['הטקסט באותו דף', '45 ומעלה'],
    ],
    lines: ['דפ״ר 60', 'ספי מא״ה, לבנות בלבד: הדרכה\u00a02, פיקוד\u00a02, ניהול וארגון\u00a02', 'סיכויי הקבלה לפי הדף: "גבוה"'],
    fact: 'מתחילים כמפקד/ת מחלקת טנ״א בגדוד, אחרי קורס מקצועי של כחודשיים.',
  },
  {
    id: 'matpash',
    icon: '🤝',
    name: 'מתפ״ש',
    sub: 'תיאום פעולות הממשלה בשטחים',
    role: 'קצין/ת תיאום וקישור',
    date: '31.03.2025',
    profile: '45 ומעלה',
    lines: ['דפ״ר 60', 'ספי מא״ה, לבנות בלבד: הדרכה\u00a02, פיקוד\u00a02', 'כשנה עד דרגת סג״ם'],
    fact: 'התפקיד הוא קצין/ת תיאום וקישור, וכשנה עד דרגת סג״ם.',
  },
  {
    id: 'tikshuv',
    icon: '📶',
    name: 'תקשוב מבצעי',
    sub: 'חיל התקשוב',
    role: 'מפקד/ת על מסגרות תקשוב ביחידות המבצעיות',
    date: '11.08.2025',
    profile: '45 ומעלה',
    lines: ['נשים, וגברים "בעלי פרופיל עורפי"', 'ספי מא״ה: הדרכה\u00a02, פיקוד\u00a02', 'דפ״ר: לא כתוב בדף'],
    fact: 'מפקדים שם על מסגרות תקשוב ביחידות המבצעיות, וההכשרה מתחילה בכ־13 שבועות.',
  },
  {
    id: 'keshet',
    icon: '🚚',
    name: 'קשת',
    sub: 'חיל הלוגיסטיקה',
    role: 'קצין/ת הובלה ותזקיקים בגדוד',
    date: '03.07.2025',
    split: [
      ['דף "מסלול קשת" · 03.07.2025', '45 עד 64'],
      ['דף קשת שני · 12.06.2025', '64 ומעלה'],
    ],
    lines: ['דפ״ר 60 בשני הדפים', 'טירונות 02', '14 חודשי הכשרה, כולל "סדרת מיון" של שבוע'],
    fact: 'קצין/ת הובלה ותזקיקים בגדוד, אחרי 14 חודשי הכשרה שיש בהם "סדרת מיון" של שבוע.',
  },
  {
    id: 'chetz',
    icon: '🏹',
    name: 'חץ',
    sub: 'חיל הלוגיסטיקה',
    role: 'קצין/ת לוגיסטיקה ביחידות צה״ל',
    date: '12.06.2025',
    profile: '72 ומעלה',
    lines: ['דפ״ר 60', 'טירונות 03, קצין/ה בתוך שנה', 'המיון עצמו לא מתואר בדף'],
    fact: 'מתחילים בטירונות 03, ולפי הדף אפשר להיות קצין/ה בתוך שנה.',
  },
  {
    id: 'hagana',
    icon: '🛰️',
    name: 'הגנת הגבולות',
    sub: 'מסלול חדש לקצינות איסוף',
    role: 'קצינת איסוף נייח',
    date: '04.10.2026',
    profile: '64 ומעלה',
    lines: ['דפ״ר 60', 'נשים בלבד, לפי הסימון בדף', 'פיקוד\u00a02, הדרכה\u00a02, ועוד חמישה ציונים של 3'],
    fact: 'מסלול חדש לנשים, לתפקידי האיסוף הנייח, תוך שנה מהגיוס.',
  },
];

export const TRACK_NOTE = 'רשמי (הדף הכללי של הלוגיסטיקה, 02.08.2026): לא כתוב בו פרופיל, וגם קשת וחץ לא מוזכרים בו בשמם.';

/**
 * What the official pages say about you: 'open', 'split' (the pages disagree about your profile) or 'closed'.
 * The game never settles a contradiction; a split track can be ranked.
 */
export function trackStatus(track, { sex, profile }) {
  const p = profile;
  switch (track.id) {
    case 'tana':
      if (p >= 64) return { kind: 'open', why: 'מתאים לשני המספרים בדף.' };
      return { kind: 'split', why: `לפי הטקסט ${p} מספיק. לפי התג לא.` };
    case 'keshet':
      if (p === 64) return { kind: 'open', why: 'מתאים לשני הדפים.' };
      if (p < 64) return { kind: 'split', why: `לפי הדף מיולי 2025 ${p} מתאים. לפי הדף מיוני 2025 לא.` };
      return { kind: 'split', why: `לפי הדף מיוני 2025 ${p} מתאים. לפי הדף מיולי 2025 לא.` };
    case 'tikshuv':
      if (sex === 'm' && p > 64) return { kind: 'closed', why: 'בדף כתוב: גברים בעלי פרופיל עורפי, ונשים.' };
      return { kind: 'open', why: '' };
    case 'chetz':
      return p >= 72 ? { kind: 'open', why: '' } : { kind: 'closed', why: 'בדף כתוב פרופיל 72 ומעלה.' };
    case 'hagana':
      if (sex !== 'f') return { kind: 'closed', why: 'לפי הדף: נשים בלבד.' };
      return p >= 64 ? { kind: 'open', why: '' } : { kind: 'closed', why: 'בדף כתוב פרופיל 64 ומעלה.' };
    default:
      return { kind: 'open', why: '' };
  }
}

/**
 * The timed statements (the game's own). `pair`: the same thing asked twice, `reverse` flipped. `polish`: strong
 * agreement looks too good to be true.
 */
export const SCALE = ['ממש לא', 'לא כל כך', 'די נכון', 'נכון מאוד'];
export const STATEMENTS = [
  { id: 'lead-a', pair: 'lead', text: 'כשקבוצה נתקעת, אני בדרך כלל מציע/ה מה לעשות.' },
  { id: 'duty-a', pair: 'duty', text: 'אני מסיים/ת מה שהתחלתי, גם כשזה משעמם.' },
  { id: 'crit-a', pair: 'crit', text: 'ביקורת עוזרת לי להשתפר.' },
  { id: 'polish-a', polish: true, text: 'מעולם לא איחרתי לשום מקום.' },
  { id: 'plan-a', pair: 'plan', text: 'אני מתכנן/ת לפני שאני מתחיל/ה.' },
  { id: 'lead-b', pair: 'lead', reverse: true, text: 'כשקבוצה נתקעת, אני מחכה שמישהו אחר יחליט.' },
  { id: 'crit-b', pair: 'crit', reverse: true, text: 'כשמעירים לי, אני נסגר/ת ומפסיק/ה להקשיב.' },
  { id: 'duty-b', pair: 'duty', reverse: true, text: 'קורה לי הרבה שאני עוזב/ת דברים באמצע.' },
  { id: 'polish-b', polish: true, text: 'אני אף פעם לא מתעצבן/ת.' },
  { id: 'plan-b', pair: 'plan', reverse: true, text: 'אני קודם מתחיל/ה, ורק אז חושב/ת על תוכנית.' },
];

/** The biographical part (the game's own). `role` comes back in the interview with a story per answer. */
export const BIO = [
  {
    id: 'role',
    q: 'איפה הייתה לך אחריות על אחרים?',
    choices: [
      { text: 'הדרכה בתנועת נוער או מד״צים', score: 1 },
      { text: 'קפטן/ית של קבוצת ספורט', score: 1 },
      { text: 'אחראי/ת משמרת בעבודה', score: 1 },
      { text: 'לא היה לי תפקיד כזה', score: 0.5 },
    ],
    say: ['הדרכת בתנועת נוער', 'היית קפטן/ית של קבוצת ספורט', 'היית אחראי/ת משמרת בעבודה', 'לא היה לך תפקיד של אחריות'],
    stories: [
      'מספר/ת על חניכים שהפסיקו להגיע, ואיך החזרתי שניים מהם.',
      'מספר/ת על עונה שבה חצי מהקבוצה לא דיברה עם החצי השני.',
      'מספר/ת על משמרת שבה שני עובדים לא הגיעו, ומה עשיתי.',
      'אומר/ת שוב שלא היה לי תפקיד כזה, ומספר/ת על פרויקט בבית הספר.',
    ],
  },
  {
    id: 'volunteer',
    q: 'התנדבת בשנתיים האחרונות?',
    choices: [
      { text: 'כן, באופן קבוע', score: 1 },
      { text: 'מדי פעם', score: 0.75 },
      { text: 'לא', score: 0.45 },
    ],
  },
  {
    id: 'failure',
    q: 'פעם שהובלת משהו והוא נכשל. מה עשית?',
    choices: [
      { text: 'סיפרתי מה לא עבד, וניסיתי אחרת', score: 1 },
      { text: 'האחרים לא עשו את החלק שלהם', score: 0.3 },
      { text: 'לא זכור לי כישלון כזה', score: 0.4 },
    ],
  },
  {
    id: 'friends',
    q: 'מה חברים היו אומרים עלייך?',
    choices: [
      { text: 'אפשר לסמוך עליי', score: 1 },
      { text: 'מצחיק/ה, תמיד כיף', score: 0.8 },
      { text: 'תמיד צודק/ת', score: 0.4 },
    ],
  },
];

/** The pre-call check: every row is one choice. `bad` = "did not show up" by the 2021 rules. */
export const LOBBY = [
  {
    id: 'device',
    label: 'ממה מתחברים?',
    options: [
      { id: 'phone', icon: '📱', text: 'טלפון' },
      { id: 'computer', icon: '💻', text: 'מחשב' },
    ],
  },
  {
    id: 'spot',
    label: 'איפה יושבים?',
    options: [
      { id: 'salon', icon: '🛋️', text: 'בסלון, ליד כולם' },
      { id: 'room', icon: '🚪', text: 'בחדר, דלת סגורה' },
    ],
  },
  {
    id: 'light',
    label: 'מאיפה האור?',
    options: [
      { id: 'back', icon: '🪟', text: 'חלון מאחוריי' },
      { id: 'front', icon: '💡', text: 'מנורה מולי' },
    ],
  },
  {
    id: 'when',
    label: 'השיחה ב־17:00. מתי נכנסים?',
    options: [
      { id: 'early', icon: '🕓', text: '16:50' },
      { id: 'exact', icon: '🕔', text: '17:00 בדיוק' },
      { id: 'late', icon: '🕕', text: '17:06' },
    ],
  },
];

/** The people of the call (all the game's own). */
export const LECTURER = { id: 'rotem', name: 'רותם · קצינה' };
export const INTERVIEWER = { id: 'inbal', name: 'ענבל · מראיינת' };
export const ASSESSORS = [
  { id: 'res', name: 'בוחן · מילואים' },
  { id: 'maj', name: 'בוחנת · רס״ן' },
];

/** The seven others. `skill` is the task that suits them; you only know it if you listened. */
export const PEOPLE = [
  { id: 'uri', name: 'אורי', long: false, line: 'אני קפטן בכדורסל. אוהב להחליט מהר ולרוץ.', skill: null },
  { id: 'tamar', name: 'תמר', long: true, line: 'בחופשים אני עובדת במוסך של דוד שלי.', skill: 'truck' },
  { id: 'yonatan', name: 'יונתן', long: false, line: 'אני מתנדב במשטרה, בצוות של הכבישים.', skill: 'junction' },
  { id: 'neta', name: 'נטע', long: true, line: 'אני מתנדבת במד״א כבר שנה.', skill: 'sick', muted: true },
  { id: 'lior', name: 'ליאור', long: false, line: 'אני בנבחרת הדיבייט. אוהב להתווכח על הכול.', skill: null },
  { id: 'yael', name: 'יעל', long: true, line: 'אה… אני בחוג אלקטרוניקה. בונה מכשירי קשר.', skill: 'radio' },
  { id: 'amit', name: 'עמית', long: false, line: 'אני עושה את הקניות של התנועה. ספקים, כסף, הזמנות.', skill: 'fuel' },
];

/** The scenario (entirely the game's own). `when`: 0 now · 1 later today · 2 tomorrow; the clue is in the text. */
export const SCENARIO = 'השעה 12:00. פלוגה (בדיונית) בשטח, ותרגיל מתחיל בעוד 36 שעות.';
export const SLOTS = ['עכשיו', 'עוד היום', 'מחר'];
export const PROBLEMS = [
  { id: 'truck', icon: '🚰', text: 'משאית המים תקועה. במחנה נשארו מים לשעה.', task: 'משאית המים שנתקעה', short: 'המים', when: 0 },
  { id: 'fuel', icon: '⛽', text: 'חסר דלק ליום השני של התרגיל.', task: 'הדלק ליום השני', short: 'הדלק', when: 2 },
  { id: 'plan', icon: '📝', text: 'המפקד מבקש תוכנית כתובה עד 18:00.', task: null, when: 1 },
  { id: 'sick', icon: '🤒', text: 'לחייל יש חום גבוה, והוא לבד באוהל.', task: 'החייל עם החום', short: 'החייל', when: 0 },
  { id: 'junction', icon: '🚦', text: 'המשטרה מקבלת בקשות לסגירת הצומת עד 17:00.', task: 'תיאום הצומת מול המשטרה', short: 'הצומת', when: 1 },
  { id: 'radio', icon: '📻', text: 'רשת הקשר לא יציבה. הבדיקה הבאה מחר בבוקר.', task: 'רשת הקשר', short: 'הקשר', when: 2 },
];

export const TASK_ORDER = ['truck', 'sick', 'junction', 'radio', 'fuel'];

/** What you can do in the call at any moment. The keys are physical keys, so they work on a Hebrew keyboard too. */
export const CALL_ACTIONS = [
  { id: 'propose', key: 'Q', icon: '💡', text: 'להציע כיוון' },
  { id: 'order', key: 'W', icon: '🤝', text: 'לעשות סדר: אחד אחד' },
  { id: 'decide', key: 'E', icon: '✅', text: 'להכריע ולקחת אחריות' },
  { id: 'mute', key: 'R', icon: '🔇', text: 'להשתיק את עצמי' },
];

/**
 * The live moments of the discussion (the game's own). `say`: who talks. `sign`: what appears on a square. `scores`: by
 * action, `tile` for a square that was clicked ('*' = any other square). `react`: the answer of the room.
 */
export const MOMENTS = [
  {
    id: 'overlap',
    say: [['uri', 'קודם כול המשאית! אני כבר—'], ['lior', 'לא, רגע, תקשיבו לי, קודם הצומת—']],
    caption: 'אורי וליאור מדברים ביחד. לא שומעים אף אחד מהם.',
    talking: ['uri', 'lior'],
    scores: { order: 1, propose: 0.4, decide: 0.4, mute: 0, none: 0, tile: { uri: 0.7, lior: 0.7, '*': 0.4 } },
    react: {
      order: [['uri', 'סבבה. ליאור, דבר, ואז אני.']],
      propose: [['lior', 'עוד מישהו מדבר? עכשיו אנחנו שלושה ביחד.']],
      decide: [['lior', 'רגע, עוד לא הספקתי להגיד כלום.']],
      mute: [['uri', '…אז מה אמרתי? לא חשוב.']],
      none: [['maj', '(מסתכלת על השעון ורושמת)']],
      tile: [['uri', 'אוקיי, אחד מדבר. עכשיו מבינים.']],
    },
  },
  {
    id: 'hand',
    say: [['lior', 'ולכן, אם מסתכלים על זה לעומק, יש לפחות ארבע סיבות. הסיבה הראשונה היא…']],
    caption: 'ליאור מדבר כבר דקה.',
    talking: ['lior'],
    sign: { id: 'yael', badge: '✋' },
    scores: { order: 0.7, propose: 0.3, decide: 0.2, mute: 0, none: 0, tile: { yael: 1, '*': 0.3 } },
    react: {
      yael: [['yael', 'תודה. רציתי להגיד: אם אין קשר, אף אחד לא ידע שהמשאית זזה.']],
      order: [['yael', 'אה, אפשר? אם אין קשר, אף אחד לא ידע שהמשאית זזה.']],
      propose: [['lior', 'שנייה, אני באמצע הסיבה השנייה.']],
      decide: [['lior', 'למה לקטוע? טוב. בסדר.']],
      mute: [['lior', '…והסיבה השלישית…']],
      none: [['yael', '(מורידה את היד)']],
      tile: [['lior', 'אוקיי, אז אני אסיים אחר כך.']],
    },
  },
  {
    id: 'noise',
    onlyIf: 'noise',
    say: [],
    caption: 'אח שלך נכנס לסלון ושואל בצעקה איפה השלט. כל השיחה שומעת.',
    talking: ['me'],
    sign: { id: 'me', badge: '🔊' },
    scores: { mute: 1, propose: 0, order: 0.2, decide: 0.1, none: 0, tile: { '*': 0 } },
    react: {
      mute: [['amit', 'תודה. עכשיו שומעים.']],
      '*': [['tamar', 'סליחה, לא שומעים כלום. יש רעש אצל מישהו.']],
    },
  },
  {
    id: 'stuck',
    say: [['tamar', 'שלושה בעד מכלית מהבסיס השכן, שלושה בעד לתקן את המשאית. נשארו ארבע דקות.']],
    caption: 'שלושה מול שלושה. כולם מסתכלים במצלמה.',
    talking: [],
    scores: { decide: 1, propose: 0.5, order: 0.4, mute: 0, none: 0, tile: { '*': 0.4 } },
    react: {
      decide: [['tamar', 'סגור. מכלית עכשיו, ובמקביל מתקנים. את/ה אחראי/ת.']],
      propose: [['lior', 'עוד הצעה? טוב, הולכים על זה, אין זמן.']],
      order: [['uri', 'כבר דיברנו כולם. צריך החלטה.']],
      mute: [['uri', 'אז אני מחליט: מכלית.']],
      none: [['uri', 'אף אחד? אז אני מחליט: מכלית.']],
      tile: [['uri', 'גם אני לא יודע. מישהו צריך להחליט.']],
    },
  },
  {
    id: 'change',
    say: [['maj', 'עדכון מהמפקד: התוכנית צריכה להיות אצלו ב־17:00, לא ב־18:00.']],
    caption: 'שעה פחות. צריך לשנות משהו.',
    talking: [],
    scores: { propose: 1, decide: 0.7, order: 0.3, mute: 0, none: 0, tile: { '*': 0.3 } },
    react: {
      propose: [['amit', 'הגיוני: כותבים רק מה שדחוף, והדלק נכנס מחר כנספח.']],
      decide: [['yonatan', 'קיבלנו. אבל מה מורידים מהתוכנית?']],
      order: [['lior', 'סדר יש. מה שאין זה זמן.']],
      mute: [['maj', '(רושמת)']],
      none: [['maj', '(רושמת)']],
      tile: [['yonatan', 'אני? אולי נקצר. לא יודע.']],
    },
  },
];

/** The one-minute briefing: five lines in order, and two that do not belong. `who` is filled with your own division. */
export const BRIEF = [
  { id: 'goal', text: 'המטרה: פלוגה מוכנה לתרגיל, בעוד 36 שעות.' },
  { id: 'tasks', text: 'המשימות: קודם החייל והמים, היום הצומת והתוכנית, מחר קשר ודלק.' },
  { id: 'who', text: '' },
  { id: 'times', text: 'לוח זמנים: תוכנית ב־17:00, ומחר בבוקר בודקים שוב.' },
  { id: 'fail', text: 'אם משהו משתבש: מתקשרים אליי, ומביאים מכלית מהבסיס השכן.' },
  { id: 'x1', text: 'בקיצור, יהיה בסדר. סמכו עליי.', extra: true },
  { id: 'x2', text: 'חשוב לי שתדעו שרוב הרעיונות היו שלי.', extra: true },
];

/** The opening lecture. */
export const LECTURE = [
  'ערב טוב, אני רותם. היום יש שלושה חלקים: הרצאה קצרה, מיון קבוצתי וריאיון אישי. (רשמי, דפי התפקיד 2025–2026)',
  'בקבוצה מסתכלים על ארבעה דברים: חשיבה, תקשורת בין־אישית, עבודת צוות ופיקודיות. (רשמי, שם)',
  'הדירוג שלכם חשוב, אבל הוא לא הכול. משבצים גם לפי הנתונים, שיקולים מקצועיים וצורכי הצבא. (רשמי, דף טנ״א, 10.2025)',
];
export const LECTURE_QUESTIONS = [
  { id: 'keva', q: 'מתי חותמים על שנת הקבע?', a: 'בכניסה לקורס הקצינים. שנה אחת, נוספת על שירות החובה. (רשמי, המדריך, עודכן 10.2026)' },
  { id: 'time', q: 'כמה זמן עד שנהיים קצינים?', a: 'תלוי במסלול. בחץ כתוב "בתוך שנה", במתפ״ש ובהגנת הגבולות כשנה, ובקשת 14 חודשי הכשרה. (רשמי, דפי התפקיד 2025–2026)' },
  { id: 'first', q: 'ואם לא אקבל את העדיפות הראשונה?', a: 'אפשר לוותר עד שבוע מיום המיון, ביום הגיוס, וגם בהכשרה הראשונית. (רשמי, המדריך, עודכן 10.2026)' },
  { id: 'tests', q: 'אחרי המיון הזה יש עוד מבדקי קצונה?', a: 'כן. המיון הזה הוא למסלול. בהמשך צריך להצליח גם במבדקי הקצונה. (רשמי, המדריך, עודכן 10.2026)' },
];
export const splitQuestion = (track) => ({
  id: 'split',
  q: `באתר יש שני מספרים לפרופיל של ${track.name}. מה נכון?`,
  a: `באמת כתוב באתר גם "${track.split[0][1]}" וגם "${track.split[1][1]}". לא נמצא מקור שמכריע, אז גם אני לא אמציא. לא מוותרים בגלל זה: שואלים במיטב. (התשובה של המשחק)`,
});

/** The interview (questions, answers and scores are the game's own). */
export const INTERVIEW = {
  why: {
    q: 'למה קצונה דרך מסלול ייעודי, ולא לצאת לקצונה מהשטח?',
    choices: [
      { text: 'אני רוצה להוביל אנשים, והמקצוע של החיל מעניין אותי.', score: 1 },
      { text: 'זו הדרך הכי מהירה לדרגה.', score: 0.4 },
      { text: 'אמרו לי שזה טוב לקורות החיים.', score: 0.2 },
    ],
  },
  keva: {
    q: 'המסלול מחייב שנת קבע. מה דעתך?',
    choices: [
      { text: 'שקלתי את זה, ואני מוכן/ה.', score: 1 },
      { text: 'האמת, עוד לא חשבתי על זה עד הסוף.', score: 0.5 },
      { text: 'אחתום, ואם לא יתאים אמצא דרך לצאת.', score: 0.2 },
    ],
  },
  group: {
    quiet: {
      q: 'בקבוצה כמעט לא שמענו אותך. למה?',
      choices: [
        { text: 'חיכיתי שיהיה שקט, והוא לא הגיע. בפעם הבאה אפתח ראשון/ה.', score: 1 },
        { text: 'לא היה לי מה להוסיף.', score: 0.3 },
        { text: 'האחרים לא נתנו לי.', score: 0.1 },
      ],
    },
    loud: {
      q: 'היו רגעים שדיברת על חשבון אחרים. שמת לב?',
      choices: [
        { text: 'כן, ופספסתי מי שניסו לדבר. הייתי צריך/ה לשאול אותם קודם.', score: 1 },
        { text: 'ככה מובילים.', score: 0.3 },
        { text: 'אם הם רצו, שידברו חזק יותר.', score: 0.1 },
      ],
    },
    missed: {
      q: 'בסבב ההיכרות נטע דיברה ואף אחד לא שמע. שמת לב?',
      choices: [
        { text: 'שמתי לב מאוחר מדי. הייתי צריך/ה לעצור ולהגיד לה.', score: 1 },
        { text: 'לא. הייתי עסוק/ה במה שאני אגיד.', score: 0.5 },
        { text: 'זו אחריות שלה, לא שלי.', score: 0.1 },
      ],
    },
    good: {
      q: 'מתי הכי עזרת לקבוצה?',
      choices: [
        { text: 'כשחילקתי משימות לפי מה שכל אחד/ת אמר/ה על עצמו/ה.', score: 1 },
        { text: 'כל הזמן. בלעדיי לא היה קורה כלום.', score: 0.2 },
        { text: 'לא יודע/ת, לא חשבתי על זה.', score: 0.4 },
      ],
    },
  },
  third: {
    q: (name) => `ואם תשובץ/י דווקא ל${name}, השלישי ברשימה שלך?`,
    choices: [
      { text: 'אתן שם הכול. חשוב לי להיות קצין/ה טוב/ה, לא רק איפה.', score: 1 },
      { text: 'האמת? כנראה אוותר.', score: 0.4, mayWaive: true },
      { text: 'זה לא יהיה הוגן.', score: 0.1 },
    ],
  },
};
