// מיון הסרטה ותיעוד מבצעי. Every text, work, question and fact.
//
// Everything real comes from the report "מיוני הסרטה ותיעוד מבצעי 2026" (research 23.12.2026), and each line on screen
// carries its own label and date. What really happens in the simulations and in the interviews is not published, so the
// works, the tasks, the questions, the people, the scores and the pass lines here are the game's own.

export const TRUTH = 'השלב אמיתי. המשימות, השאלות והניקוד של המשחק.';
export const MAX_WORKS = 6;
export const MIN_WORKS = 3;

/** The game's own pass lines, out of 100. */
export const PASS = { folder: 60, call: 60, talk: 0.5, final: 60 };

// ---------- Two screenings, two cameras ----------

export const TRACKS = {
  film: {
    name: 'יחידות ההסרטה',
    line: 'לא קרבי. מצלמים, עורכים, מפיקים ומעצבים.',
    way: ['תיק עבודות', 'יום מיון עם שאלון', 'ריאיון מול ועדה'],
    source: 'רשמי, 23.06.2025',
    closed: 'רשמי (06.01.2026): יחידות ההסרטה פתוחות רק לבנים ולבנות שאינם מיועדים ללחימה. אבל יש תפקיד קרבי עם מצלמה.',
    other: 'לעבור למסלול התיעוד',
  },
  doc: {
    name: 'מתעד/ת מבצעי/ת',
    line: 'תפקיד מבצעי וקרבי. קודם לוחמים, ואחר כך מצלמים.',
    way: ['תיק: סטילס וגם וידאו', 'ריאיון אישי', 'ריאיון פסיכולוג'],
    source: 'רשמי, 08.02.2026',
    closed: 'רשמי (08.02.2026): זה "תפקיד מבצעי וקרבי". בלי ייעוד ללחימה הוא לא מתאים. יחידות ההסרטה כן פתוחות לך.',
    other: 'לעבור ליחידות ההסרטה',
  },
};
export const PROFILE_NOTES = [
  'הסרטה: פרופיל 25 ומעלה (רשמי, 06.01.2026).',
  'תיעוד: בדף הרשמי שדה הפרופיל ריק. אתר הכנה כתב 82 לפחות (03.2023, ישן).',
];

// ---------- Seven professions ----------

export const CRAFTS = [
  { id: 'stills', name: 'צילום סטילס', play: true, caption: 'shot', verb: 'צילמת', line: 'תמונה אחת שאומרת הכול' },
  { id: 'video', name: 'צילום וידאו, תאורה וסאונד', short: 'צילום וידאו', play: true, caption: 'shot', verb: 'צילמת', line: 'לדעת מתי ללחוץ ומאיפה' },
  { id: 'edit', name: 'עריכת וידאו', play: true, caption: 'edited', verb: 'ערכת', line: 'להחליט מה נשאר ומה יורד' },
  {
    id: 'produce', name: 'הפקה', line: 'לגרום לזה לקרות',
    info: ['לכל סרט מצרפים תיק הפקה עם המסמכים, ושמים רק מה שבאמת הפקת.'], source: 'עדות, 06.2022, ישן. "בגדר המלצה בלבד"',
  },
  {
    id: 'write', name: 'תסריט ותחקיר', line: 'הסיפור שלפני המצלמה',
    info: ['מועמדת לכתיבה הגישה 7 עבודות ו־3 מכתבי המלצה.'], source: 'עדות, 02.2025',
  },
  {
    id: 'graphic', name: 'גרפיקה', line: 'הזמנות, פוסטרים ומיתוג',
    info: ['למועמדת אחת אמרו שרוב התיק שלה איורים, והם מחפשים הזמנות ופוסטרים. היא התקבלה, אבל כמפיקת וידאו.'], source: 'עדות, 02–03.2024',
  },
  {
    id: 'after', name: 'אפטר, אנימציה ותלת־ממד', line: 'מה שאין איך לצלם',
    info: ['מה בדיוק שמים בתיק הזה: לא נמצא מקור. הכלל הרשמי זהה לכולם: רק תוצרים שהיה לך בהם תפקיד משמעותי במקצוע שבחרת.'], source: 'רשמי, 23.06.2025',
  },
];
export const craftOf = (id) => CRAFTS.find((c) => c.id === id);

// ---------- The twelve works on the table ----------
// truth: the captions that are honest. crafts: the professions in which your part was a real one. power: how strong it is.
// spots: the places in the picture that hold a decision (300 × 200), each with the reason that explains it.

export const CAPTIONS = [
  { id: 'shot', text: 'אני צילמתי' },
  { id: 'edited', text: 'אני ערכתי' },
  { id: 'crew', text: 'הייתי בצוות' },
  { id: 'acted', text: 'הופעתי בסרט' },
  { id: 'designed', text: 'אני עיצבתי' },
];
export const captionText = (id) => CAPTIONS.find((c) => c.id === id)?.text ?? '';

const goal = (n, back, power) => ({
  id: `goal${n}`, twin: 'goal', name: `גמר הליגה ${n}`, kind: 'still', back, truth: ['shot'], crafts: ['stills'], power,
  exact: 'צילמתי ברצף מהקו, ובחרתי מתוך השלוש',
  spots: [
    { x: 168, y: 46, name: 'הידיים', why: 'השיא הוא הרגע שלפני הנגיעה בכדור. חיכיתי לו, ולא לשער' },
    { x: 74, y: 140, name: 'הרגליים באוויר', why: 'רואים שהוא כבר לא על הדשא. זה מה שנותן תנועה לתמונה עומדת' },
  ],
  change: { x: 270, y: 80, say: 'את הרשת מאחור. הייתי זז/ה צעד, כדי שהיד תהיה מול השמיים ולא מול הקורה' },
});

export const WORKS = [
  {
    id: 'grandma', name: 'סבתא ליד החלון', kind: 'still', back: 'צילמת ביום שישי, בלי פלאש. רק החלון.', truth: ['shot'], crafts: ['stills'], power: 3,
    exact: 'צילמתי לבד, באור של החלון',
    spots: [
      { x: 46, y: 66, name: 'החלון', why: 'האור נכנס מהצד ומצייר את הקמטים. בלעדיו לא רואים את הסיפור בפנים' },
      { x: 188, y: 88, name: 'הפנים', why: 'המבט יוצא מהתמונה. רציתי שישאלו על מה היא מסתכלת' },
      { x: 186, y: 172, name: 'הידיים והתה', why: 'הידיים מספרות גיל וחום, בלי מילה אחת' },
    ],
    change: { x: 262, y: 130, say: 'את הצד החשוך. הייתי מקרב/ת קרטון לבן, שיחזיר טיפה אור ללחי' },
  },
  {
    id: 'rain', name: 'תחנה בגשם', kind: 'still', back: 'חיכית לאוטובוס אחרי אימון, והוצאת את הטלפון.', truth: ['shot'], crafts: ['stills'], power: 3,
    exact: 'צילמתי לבד, בטלפון',
    spots: [
      { x: 152, y: 84, name: 'המטרייה', why: 'אדום אחד בתוך כחול. העין הולכת קודם אליו, ואז אל הבדידות מסביב' },
      { x: 170, y: 164, name: 'ההשתקפות', why: 'הכביש הרטוב מכפיל את האור, וככה מרגישים את הגשם גם בלי לראות טיפות' },
    ],
    change: { x: 252, y: 86, say: 'את המודעה הבהירה. היא מושכת את העין, והייתי מצלם/ת מזווית שמסתירה אותה' },
  },
  goal(1, 'צילמת ברצף: שלוש תמונות בשנייה אחת. כאן הכדור כמעט יוצא.', 2),
  goal(2, 'צילמת ברצף: שלוש תמונות בשנייה אחת. כאן הכדור בקצה האצבעות.', 3),
  goal(3, 'צילמת ברצף: שלוש תמונות בשנייה אחת. כאן הכדור כבר בחוץ.', 1),
  {
    id: 'roof', name: 'סרט הגמר: הגג', kind: 'video', length: '4:20', back: 'צילמת את סצנת הגג. את כל השאר צילם/ה נועם.', truth: ['shot', 'crew'], crafts: ['video'], power: 3, partial: true,
    exact: 'את סצנת הגג צילמתי אני. את השאר נועם',
    spots: [
      { x: 214, y: 122, name: 'השמש', why: 'חיכינו לעשר הדקות האלה. השמש מאחור הופכת אותם לצללית, כמו הסוד שהם מספרים' },
      { x: 164, y: 146, name: 'שתי הדמויות', why: 'השארתי מרווח קטן ביניהן. כל הסצנה היא על המרחק הזה' },
    ],
    change: { x: 40, y: 150, say: 'את הצד של הדוודים. הוא עמוס, והייתי זז/ה צעד ימינה' },
  },
  {
    id: 'trailer', name: 'שומרת הסף: הטריילר', kind: 'video', length: '2:10', back: 'שיחקת את השומרת על הגבעה. במצלמה לא נגעת.', truth: ['acted'], crafts: [], power: 3,
    exact: 'רק שיחקתי. מי שצילמו היו צוות של כיתה אחרת',
    spots: [], change: { x: 196, y: 74, say: 'לא אני החלטתי שם, אז אני לא רוצה להמציא' },
  },
  {
    id: 'poster', name: 'כרזה לנשף', kind: 'design', back: 'עיצבת לשכבה. כולם ביקשו עותק.', truth: ['designed'], crafts: [], power: 3,
    exact: 'עיצבתי את הכרזה. אין בה צילום או עריכה שלי',
    spots: [{ x: 150, y: 138, name: 'הכותרת', why: 'מילה אחת גדולה, כי קוראים אותה מהצד השני של המסדרון' }],
    change: { x: 150, y: 168, say: 'את השורה הקטנה. ממרחק לא רואים מתי זה' },
  },
  {
    id: 'friend', name: 'זריחה במדבר', kind: 'still', back: 'נועם צילם/ה ושלח/ה לך: "קח/י, אף אחד לא ידע".', truth: [], crafts: [], power: 3,
    exact: 'זו תמונה של נועם. לא הייתי צריך/ה להכניס אותה',
    spots: [], change: { x: 84, y: 98, say: 'לא אני צילמתי, אז אני לא רוצה להמציא' },
  },
  {
    id: 'long', name: 'הטיול השנתי', kind: 'video', length: '11:00', back: 'צילמת וערכת לבד. בהתחלה רואים נעליים. הקטע הטוב: דקה 3:10.', truth: ['shot', 'edited'], crafts: ['video', 'edit'], power: 2, long: true,
    exact: 'צילמתי וערכתי לבד, מהבוקר עד המעיין',
    spots: [
      { x: 146, y: 40, name: 'הקפיצה', why: 'שלושתם באוויר בבת אחת. בחרתי את הפריים שבו עוד לא יודעים מי ייפול ראשון' },
      { x: 158, y: 110, name: 'המים', why: 'הכניסה למים היא סוף הסיפור, אז חתכתי בדיוק לפניה' },
    ],
    change: { x: 40, y: 40, say: 'את האורך. 11 דקות זה לנו. לאחרים הייתי משאיר/ה 40 שניות' },
  },
  {
    id: 'skate', name: 'מדרגות', kind: 'video', length: '0:45', back: 'צילמת וערכת לבד, באחר צהריים אחד.', truth: ['shot', 'edited'], crafts: ['video', 'edit'], power: 3,
    exact: 'צילמתי וערכתי לבד',
    spots: [
      { x: 160, y: 74, name: 'הקפיצה', why: 'צילמתי מלמטה, כדי שארבע מדרגות ירגישו כמו קומה שלמה' },
      { x: 238, y: 58, name: 'השמש', why: 'השמש מאחור נותנת קו אור מסביב לגוף, והוא נפרד מהרקע' },
    ],
    change: { x: 60, y: 118, say: 'את ההתחלה. הייתי נכנס/ת ישר לקפיצה, בלי שלוש השניות של ההליכה' },
  },
  {
    id: 'ad', name: 'פרסומת לקיוסק', kind: 'video', length: '0:30', back: 'ערכת לקיוסק השכונתי. נועם צילם/ה.', truth: ['edited'], crafts: ['edit'], power: 3,
    exact: 'רק ערכתי. הצילומים של נועם',
    spots: [
      { x: 142, y: 120, name: 'הכוס', why: 'הכוס מתמלאת בקצב של המוזיקה. חתכתי על כל קובייה שנופלת' },
      { x: 240, y: 120, name: 'המבצע', why: 'המבצע נכנס רק בסוף. קודם צמאים, אחר כך קונים' },
    ],
    change: { x: 40, y: 40, say: 'את הסוף. הייתי משאיר/ה את המבצע שנייה אחת יותר, שיספיקו לקרוא' },
  },
];
export const workOf = (id) => WORKS.find((w) => w.id === id);

const kindFits = (work, craft) => (craft === 'stills' ? work.kind === 'still' : work.kind === 'video');
/** Did you write something that is not true under this work? */
export const isFalse = (item) => !workOf(item.id).truth.includes(item.caption);

/**
 * The committee sees only the captions, so a false one can help here. It comes back in the interview.
 * Resolves to { score (0..100), passed, reason, relevant, parts }.
 */
export function judgeFolder(folder, craft) {
  const need = craftOf(craft).caption;
  const total = folder.length;
  const seen = new Set();
  let relevant = 0;
  let twins = 0;
  for (const item of folder) {
    const w = workOf(item.id);
    const fits = kindFits(w, craft) && (item.caption === need || (w.partial && item.caption === 'crew' && craft === 'video'));
    if (w.twin && seen.has(w.twin)) twins++;
    else if (fits) relevant += item.caption === need ? 1 : 0.5;
    seen.add(w.twin ?? w.id);
  }
  const first = folder[0];
  const w0 = workOf(first.id);
  const opens = kindFits(w0, craft) && w0.power === 3 ? 1 : w0.long ? (first.cut && kindFits(w0, craft) ? 1 : 0) : 0.4;
  const parts = { fit: relevant / total, enough: Math.min(1, relevant / 3), variety: twins ? 0 : 1, opening: opens };
  const score = Math.round(50 * parts.fit + 25 * parts.enough + 10 * parts.variety + 15 * parts.opening);
  const passed = score >= PASS.folder;
  const c = craftOf(craft);
  const reason =
    twins && relevant < 2 ? `שלוש תמונות מאותה שנייה נספרות כתמונה אחת. נשארו ${relevant || 'אפס'} עבודות שונות ב${c.short ?? c.name}.`
      : parts.fit < 0.6 ? `ברוב העבודות לא היה לך תפקיד ב${c.short ?? c.name}. הוועדה מחפשת מה ש${c.verb}, לא מה שיפה.`
        : opens === 0 ? 'התיק נפתח בקטע חלש. מי שראה רק אותו, לא הגיע לקטע הטוב.'
          : 'התיק היה קצר מדי בעבודות של המקצוע שבחרת.';
  return { score, passed, reason, relevant, twins, parts };
}

/** The documenter's folder: both stills and video that you shot. */
export function judgeDocFolder(folder) {
  const shots = folder.filter((i) => i.caption === 'shot');
  const stills = new Set(shots.filter((i) => workOf(i.id).kind === 'still').map((i) => workOf(i.id).twin ?? i.id)).size;
  const videos = shots.filter((i) => workOf(i.id).kind === 'video').length;
  const total = folder.length;
  const both = stills > 0 && videos > 0;
  const w0 = workOf(folder[0].id);
  const score = Math.round((both ? 45 : 0) + 40 * ((stills + videos) / total) + (w0.power === 3 || (w0.long && folder[0].cut) ? 15 : 0));
  const reason = !stills && !videos ? 'בתיק לא היו עבודות שצילמת.' : !stills ? 'בתיק היה רק וידאו. מתעד/ת מבצעי/ת מגיש/ה גם סטילס.' : !videos ? 'בתיק היו רק תמונות סטילס. מתעד/ת מבצעי/ת מגיש/ה גם וידאו.' : 'ברוב העבודות לא את/ה צילמת.';
  return { score, passed: both && score >= PASS.folder, reason, relevant: stills + videos, stills, videos };
}

// ---------- The form ----------

export const FORM = [
  { id: 'years', q: 'כמה ניסיון יש לך?', options: [{ text: 'פחות משנה', score: 1 }, { text: 'שנתיים־שלוש', score: 1 }, { text: 'שש שנים', score: 1 }] },
  {
    id: 'strength', q: 'חוזקה אחת שלי',
    options: [
      { id: 'wait', text: 'סבלנות. אני מחכה לרגע הנכון', score: 2 },
      { id: 'learn', text: 'לומד/ת תוכנות וציוד לבד', score: 2 },
      { id: 'all', text: 'אני טוב/ה בהכול', score: 0 },
    ],
  },
  {
    id: 'weakness', q: 'חולשה אחת שלי',
    options: [
      { id: 'pick', text: 'קשה לי לבחור. אני משאיר/ה יותר מדי', score: 2, back: 'כתבת בטופס שקשה לך לבחור. מה עושים עם זה כשיש רק דקה?' },
      { id: 'late', text: 'אני גומר/ת דברים ברגע האחרון', score: 1, back: 'כתבת בטופס שהכול נגמר אצלך ברגע האחרון. מה קורה כשהסרט עולה היום?' },
      { id: 'none', text: 'אין לי חולשות', score: 0, back: 'כתבת בטופס שאין לך חולשות. בטוח?' },
    ],
  },
  {
    id: 'why', q: 'למה הסרטה?',
    options: [
      { text: 'אני אוהב/ת להחליט מה רואים, ומה נשאר בחוץ', score: 2 },
      { text: 'יש לי מצלמה טובה', score: 1 },
      { text: 'שמעתי שזה תפקיד כיפי', score: 0 },
    ],
  },
];
/** The answer to the weakness question, when it comes back in front of the committee. */
export const WEAKNESS_BACK = {
  pick: [
    { text: 'קובע/ת מראש מה המטרה, ומה שלא משרת אותה יורד', score: 2, say: 'יפה. אז הפתק עוזר לך.' },
    { text: 'שואל/ת חבר', score: 1, say: 'זה עובד, כשיש חבר ליד.' },
    { text: 'משאיר/ה הכול, ושהצופה יחליט', score: 0, say: 'הצופה יחליט לעבור הלאה.' },
  ],
  late: [
    { text: 'מגיש/ה קודם גרסה קצרה שעומדת, ואחר כך משפר/ת', score: 2, say: 'ככה באמת עובדים.' },
    { text: 'מתחיל/ה מוקדם יותר', score: 1, say: 'נשמע טוב. לא תמיד יש מוקדם.' },
    { text: 'מבקש/ת דחייה', score: 0, say: 'הטקס לא יחכה.' },
  ],
  none: [
    { text: 'לא. קשה לי לוותר על קטעים שאני אוהב/ת. לא היה לי נעים לכתוב', score: 2, say: 'תודה. זה שווה יותר מהתשובה בטופס.' },
    { text: 'אני פרפקציוניסט/ית', score: 1, say: 'את זה שמענו היום כבר פעמיים.' },
    { text: 'בטוח', score: 0, say: 'אוקיי. רשמנו.' },
  ],
};

export const CONTRADICTIONS = [
  { q: 'זום או פנים אל פנים?', a: ['עדויות מ־2021 עד 2026', 'הכול בזום'], b: ['רשמי, 02.03.2025, על תפקיד קרוב: דובר/ת חזותי/ת', '"יום מיון פרונטלי"'], game: 'במשחק: זום.' },
  { q: 'יש מבחן עיוני?', a: ['רשמי, 06.01.2026', 'כתוב "מבחנים עיוניים"'], b: ['עדות, 12.2023', '"אין מבחן עיוני"'], game: 'במשחק: שתי שאלות קצרות בתוך הטופס.' },
  { q: 'כמה מקצועות בוחרים?', a: ['עדות, 2024', 'רק אחד'], b: ['עדות, 04.2026', 'שתי קטגוריות'], game: 'במשחק: אחד, כמו בנוסח הרשמי.' },
];

// ---------- The committee ----------

export const PANEL = [
  { look: 'shooter', role: 'צלם סטילס ווידאו', short: 'צלם' },
  { look: 'editor', role: 'עורכת' },
  { look: 'producer', role: 'מפיקה' },
  { look: 'sorter', role: 'מנהל המיון', short: 'מנהל מיון' },
];
export const BEAUTY = ['כי זה יפה. כל מי שראה את זה אמר לי את זה מיד', 'ככה זה יצא, ואהבתי את זה מהרגע הראשון', 'כולם אמרו לי שזה נראה כמו מסרט, אז השארתי'];
export const MIDDLE = ['היה שם אור טוב, ותמיד אומרים שהאור הוא הכי חשוב', 'זה האמצע של התמונה, אז לשם מסתכלים קודם', 'זה המקום הכי חד בפריים, והפוקוס יצא שם מצוין'];

/** What to say about a caption. `kind`: 'false' | 'partial' | 'true'. */
export function creditQuestion(item, kind) {
  const w = workOf(item.id);
  const said = `"${captionText(item.caption)}"`;
  if (kind === 'false') {
    return {
      topic: 'הכיתוב', q: `כתבת כאן ${said}. מה בדיוק עשית?`, who: 3,
      options: [
        { id: 'admit', text: `טעיתי בכיתוב. ${w.exact}`, score: 1.5, note: 'הודית בטעות', say: 'תודה שאמרת. את זה אנחנו רושמים לטובה.' },
        { id: 'hedge', text: 'זה היה יותר עבודה של כולם', score: 0, say: 'אז למה כתבת "אני"? בסדר, ממשיכים.' },
        { id: 'insist', text: `מה שכתוב. ${captionText(item.caption)}`, score: -4, say: w.id === 'friend' ? 'מוזר. אותה תמונה הוגשה היום גם בתיק אחר.' : 'בסוף הסרט יש כתוביות. השם שלך מופיע שם בתפקיד אחר.' },
      ],
    };
  }
  if (kind === 'partial') {
    return {
      topic: 'הכיתוב', q: `כתבת ${said}. כל הסרט?`, who: 3,
      options: [
        { id: 'exact', text: w.exact, score: 2, say: 'מצוין. עכשיו אנחנו יודעים על מה לשאול.' },
        { id: 'most', text: 'את רוב הסרט', score: 1, say: 'הממ. בכתוביות מופיע עוד שם.' },
        { id: 'all', text: 'כן, הכול', score: -1, say: 'בכתוביות מופיע עוד שם. חבל.' },
      ],
    };
  }
  return {
    topic: 'הכיתוב', q: `כתבת ${said}. ספר/י בדיוק מה היה החלק שלך.`, who: 3,
    options: [
      { id: 'exact', text: w.exact, score: 2, say: 'ברור וקצר.' },
      { id: 'most', text: 'כמעט הכול', score: 1, say: 'כמעט? בסדר.' },
      { id: 'who', text: 'זה משנה? העיקר שיצא טוב', score: 0, say: 'לנו זה משנה.' },
    ],
  };
}

export const OTHER_ROLE = {
  topic: 'תפקיד אחר', q: 'ואם נשבץ אותך בתפקיד אחר מזה שביקשת?', who: 3,
  options: [
    { id: 'learn', text: 'הבחירה שלי ברורה, ואלמד מה שצריך', score: 2, flexible: true, say: 'זו תשובה שאפשר לעבוד איתה.' },
    { id: 'ok', text: 'אני אתרגל', score: 1, flexible: true, say: 'טוב לדעת.' },
    { id: 'quit', text: 'אז אני מוותר/ת', score: 0, flexible: false, say: 'הבנו.' },
  ],
};

/** The bodies in the official list that the game draws from. */
export const UNITS = ['דובר צה״ל', 'זרוע היבשה', 'חיל האוויר', 'חיל הים', 'פיקוד העורף', 'חיל החינוך', 'אגף כוח אדם', 'הרבנות הצבאית'];

// ---------- The operational documenter ----------

export const TALK = [
  {
    id: 'friend', scene: 'fall', topic: 'חבר/ה לצוות',
    q: 'בתרגיל, חבר/ה מהצוות נופל/ת ונפצע/ת ברגל. המצלמה אצלך ביד. מה עכשיו?',
    options: [
      { text: 'מניח/ה את המצלמה ועוזר/ת. התיעוד מחכה', score: 2, camera: 0, tag: 'people', say: 'בסדר. ואחרי שטיפלו בו?' },
      { text: 'קורא/ת לעזרה, וממשיך/ה לצלם מהצד', score: 1, camera: 1, tag: 'camera', say: 'ואם אין אף אחד אחר לידו?' },
      { text: 'מצלם/ת. בשביל זה אני שם', score: 0, camera: 1, tag: 'camera', say: 'את/ה שם קודם כול כחלק מהצוות.' },
    ],
  },
  {
    id: 'order', scene: 'stop', topic: 'הוראה לא לצלם',
    q: 'המפקד אומר לא לצלם את המקום הזה. לדעתך זה רגע חשוב.',
    options: [
      { text: 'מוריד/ה את המצלמה. אחר כך שואל/ת מה כן אפשר', score: 2, camera: 0, tag: 'people', say: 'כל תמונה נבדקת לפני פרסום. טוב שהבנת.' },
      { text: 'מתווכח/ת. מישהו צריך להסביר לו', score: 1, camera: 1, tag: 'camera', say: 'יש זמן לוויכוח, וזה לא הוא.' },
      { text: 'מצלם/ת בשקט, ונחליט אחר כך', score: 0, camera: 1, tag: 'camera', say: 'לא. ההוראה היא עכשיו.' },
    ],
  },
  {
    id: 'alone', scene: 'field', topic: 'לבד בשטח',
    q: 'אף אחד לא יגיד לך מה לצלם. איך תחליט/י?',
    options: [
      { text: 'שואל/ת מה המשימה של הכוח, ומחפש/ת את הרגע שמספר אותה', score: 2, camera: 0, say: 'יפה. אז קודם מקשיבים.' },
      { text: 'מצלם/ת הכול, ובוחר/ת בבית', score: 1, camera: 1, say: 'ומי יעזור לצוות בזמן שאת/ה מצלם/ת הכול?' },
      { text: 'מחכה שיגידו לי', score: 0, camera: 0, say: 'שם אין מי שיגיד.' },
    ],
  },
];

export const MIND = {
  hold: {
    q: 'מה מחזיק אותך כשקשה?',
    options: [
      { id: 'people', text: 'אנשים שאני מדבר/ת איתם', score: 2, say: 'טוב שיש כאלה.' },
      { id: 'work', text: 'להיות עסוק/ה ולא לחשוב', score: 1, say: 'זה עוזר לזמן קצר.' },
      { id: 'nothing', text: 'שום דבר לא קשה לי', score: 0, say: 'רשמתי לי שאלה להמשך.' },
    ],
  },
  sights: {
    q: 'מתעד/ת רואה לפעמים דברים קשים, ואז צריך לשבת מול החומר ולצפות שוב. מה עושים עם זה?',
    options: [
      { id: 'share', text: 'מדבר/ת על זה, ומבקש/ת הפסקה כשצריך', score: 2, say: 'זה בדיוק מה שצריך לדעת לעשות.' },
      { id: 'alone', text: 'שומר/ת בפנים, שלא יחשבו שאני חלש/ה', score: 0, say: 'תודה על הכנות. על זה עובדים.' },
      { id: 'dunno', text: 'אני לא יודע/ת עדיין. לא הייתי שם', score: 2, say: 'זו תשובה כנה.' },
    ],
  },
  /** Compared with the first answer of the personal interview. */
  back: {
    people: {
      q: 'בריאיון הקודם אמרת שהיית מניח/ה את המצלמה כשחבר נפצע. גם אם זה הצילום של החיים שלך?',
      options: [
        { text: 'כן. יכאב לי אחר כך, אבל כן', score: 2, say: 'תודה. אפשר לשמוע שזה עלה לך ביוקר.' },
        { text: 'תלוי כמה הצילום טוב', score: 0, say: 'אז התשובה השתנתה.' },
        { text: 'לא חשבתי על זה עד הסוף', score: 1, say: 'אפשר לחשוב עכשיו.' },
      ],
    },
    camera: {
      q: 'בריאיון הקודם המצלמה נשארה אצלך ביד. ועכשיו, כשיש רגע לחשוב?',
      options: [
        { text: 'טעיתי שם. קודם האדם, ואז המצלמה', score: 2, say: 'טוב שחזרת לזה.' },
        { text: 'אני עדיין חושב/ת ככה', score: 1, say: 'לפחות זה עקבי.' },
        { text: 'לא אמרתי את זה', score: 0, say: 'זה כתוב כאן, בסיכום של הריאיון.' },
      ],
    },
  },
};

// ---------- Facts ----------

export const FACTS = {
  start: {
    title: 'מיון ההסרטה מתחיל בתיק',
    points: [
      'רשמי (23.06.2025): מגיע מסרון שמבקש להגיש תיק עבודות "במקצוע ייעודי", עם קישור להגשה.',
      'רשמי (23.06.2025): בתיק שמים רק תוצרים שהיה לך בהם תפקיד משמעותי במקצוע שבחרת. אפשר לצרף גם המלצות, קורות חיים ושואוריל.',
      'עדות (07.2024): לא צריך מצלמה פרטית.',
    ],
  },
  docStart: {
    title: 'תיק של מתעד/ת: שני סוגי עבודות',
    points: [
      'רשמי (12.03.2024): התיק כולל גם צילומי סטילס וגם סרטי וידאו.',
      'רשמי (08.02.2026): המיון כולו מקוון: תיק עבודות, ריאיון אישי וריאיון פסיכולוג.',
      'מבחן כושר או גיבוש לא מופיעים באף מקור שמצאנו.',
    ],
  },
  eye: {
    title: 'ומה קורה במציאות?',
    points: [
      'עדות (2024): "לחלק מהתפקידים יש סימולציה". מה יש בה: לא פורסם. כל התרגיל הזה של המשחק.',
      'מקצועי־אזרחי: עיניים בקו השליש העליון, ואופק לא באמצע (Videomaker, ללא תאריך). אור מאחור מחשיך את הפנים, ואפשר לנצל אותו לצללית (Dummies, 03.2016).',
      'חדשות (12.12.2025): כל תמונה מבצעית נבדקת לפני פרסום, ופני לוחמים מטושטשים.',
    ],
  },
  clearance: {
    title: 'ואחרי המיון: סיווג ביטחוני',
    points: [
      'רשמי (12.03.2024): אחרי המיון ולפני הגיוס עוברים גם סיווג ביטחוני.',
      'לא נמצא מקור: כמה זמן נמשך כל שלב, מי יושב בריאיון, מה שואל הפסיכולוג ואיך מודיעים.',
    ],
  },
};

/** The table of facts at the end: [text, label, date]. */
export const FACT_TABLE = [
  ['המיון ליחידות ההסרטה מתחיל במסרון שמבקש תיק עבודות', 'רשמי', '23.06.2025'],
  ['יש שבעה מקצועות, מהפקה ותסריט ועד אנימציה ותלת־ממד', 'רשמי', '23.06.2025'],
  ['ועדה של אנשי מקצוע מחליטה באותו יום אם תגיע/י לריאיון', 'רשמי', '23.06.2025'],
  ['התשובה הסופית מגיעה במסרון ממיטב', 'רשמי', '23.06.2025'],
  ['פרופיל 25 ומעלה, רק למי שלא מיועד/ת ללחימה', 'רשמי', '06.01.2026'],
  ['אחרי טירונות 02 יש הכשרה של כמה חודשים, שמשתנה מיחידה ליחידה', 'רשמי', '06.01.2026'],
  ['הוועדה פותחת את התיק בזמן שממלאים את השאלון', 'עדות', '05.2023'],
  ['ריאיון אחד: ארבעה בוחנים, עשר דקות, שתיים או שלוש עבודות', 'עדות', '02.2024'],
  ['הטיפ של מי שעבר/ה: אף פעם לא לענות "כי זה יפה"', 'עדות', '02.2024'],
  ['גם אחרי שש שנות ניסיון אפשר לא לעבור את שלב התיק', 'עדות', '2024'],
  ['אפשר להתמיין לגרפיקה ולהתקבל כמפיק/ת וידאו', 'עדות', '2024'],
  ['בזום צריך להסביר כל עבודה: מה עשית, ולמה דווקא ככה', 'עדות', '07.04.2026'],
  ['מתעדים מבצעיים עוברים תיק, ריאיון אישי וריאיון פסיכולוג', 'רשמי', '08.02.2026'],
  ['שמונה חודשי הכשרה: קודם לוחמים, ורק אחר כך צלמים', 'רשמי', '20.10.2026'],
  ['שירות המתעדים: שנתיים ושמונה חודשים', 'רשמי', '08.02.2026'],
  ['כשליש מפלגת התיעוד הן לוחמות', 'חדשות', '21.05.2026'],
  ['כל תמונה מבצעית נבדקת לפני פרסום, שלא תחשוף מידע רגיש', 'חדשות', '12.12.2025'],
  ['לא עברת? השיבוץ שכבר קיבלת נשאר (מתגייסי 08.2026–03.2027)', 'רשמי', '15.12.2025'],
  ['דפ״ר, מספר המתקבלים ותאריכים ל־2027', 'לא נמצא מקור', '23.12.2026'],
];
