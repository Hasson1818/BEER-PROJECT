// Achievements: each one is worth some points, and the points add up to the progress bar on the main screen
// (100 points = 100%). Unlocked achievements are kept in the browser (localStorage), like the save slot.

import { play } from './engine/sound.js';

const KEY = 'beer-project-achievements';

export const STAGES = [
  { id: 'tzav-rishon', name: 'צו ראשון', done: 'tzav-done' },
  { id: 'yom-sayarot', name: 'יום סיירות', done: 'sayarot-done' },
  { id: 'gibbush-tayis', name: 'גיבוש טייס', done: 'gibbush-done' },
  { id: 'interview-week', name: 'שבוע ראיונות', done: 'interview-done' },
];

// group: which stage the achievement belongs to ('all' = the whole journey).
export const ACHIEVEMENTS = [
  { id: 'first-steps', group: 'all', icon: '👣', title: 'צעד ראשון', desc: 'נכנסת לשלב כלשהו במשחק.', points: 1 },
  { id: 'persistence', group: 'all', icon: '🔁', title: 'לא מוותרים', desc: 'שיחקת שלב שוב מההתחלה.', points: 1 },
  { id: 'reader', group: 'all', icon: '📌', title: 'קורא את הלוחות', desc: 'קראת את כל הכרזות של היחידות באולם ההמתנה בשבוע ראיונות.', points: 2 },
  { id: 'map-master', group: 'all', icon: '🗺️', title: 'נווט מצטיין', desc: 'סימנת ערים על המפה בחול בדיוק של 90% ומעלה (יום סיירות או גיבוש טייס).', points: 3 },
  { id: 'full-journey', group: 'all', icon: '🏁', title: 'מסע שלם', desc: 'סיימת את כל ארבעת השלבים.', points: 10 },

  { id: 'tzav-done', group: 'tzav-rishon', icon: '📋', title: 'יצאת מהלשכה', desc: 'סיימת את הצו הראשון וקיבלת את הנתונים.', points: 6 },
  { id: 'dapar-70', group: 'tzav-rishon', icon: '🧠', title: 'ראש חד', desc: 'דפ״ר 70 ומעלה.', points: 3 },
  { id: 'profile-97', group: 'tzav-rishon', icon: '💪', title: 'פרופיל מלא', desc: 'פרופיל 97 בצו הראשון.', points: 2 },

  { id: 'maa-done', group: 'yom-hamaa', icon: '🖥️', title: 'מיון, איתור והתאמה', desc: 'סיימת את יום המא״ה ומילאת את שאלון ההעדפות.', points: 5 },
  { id: 'maa-ready', group: 'yom-hamaa', icon: '🧹', title: 'חדר מוכן', desc: 'הכנת את החדר לפני שהתיישבת: חלון, טלפון, מים, דף ותעודה.', points: 1 },
  { id: 'maa-turn', group: 'yom-hamaa', icon: '💬', title: 'לא פספסתי את התור', desc: 'ראית בצ׳אט שהגיע תורך להציג, ולחצת בזמן.', points: 2 },
  { id: 'maa-five', group: 'yom-hamaa', icon: '5️⃣', title: 'חמש', desc: 'קיבלת ציון 5 לפחות בסביבת עבודה אחת.', points: 2 },
  { id: 'maa-appeal', group: 'yom-hamaa', icon: '📝', title: 'ערעור שהתקבל', desc: 'הגשת ערעור מנומק והוא אושר.', points: 2 },

  { id: 'sayarot-done', group: 'yom-sayarot', icon: '🏜️', title: 'שרדת את הדיונה', desc: 'סיימת את יום סיירות וקיבלת תשובה.', points: 6 },
  { id: 'sayarot-run', group: 'yom-sayarot', icon: '⏱️', title: 'עמדת ברף', desc: 'עברת את ריצת הסף בניסיון הראשון.', points: 3 },
  { id: 'sayarot-steady', group: 'yom-sayarot', icon: '🔥', title: 'לא עוצרים', desc: 'המגבשים צעקו עליך פעמיים או פחות לאורך היום.', points: 3 },
  { id: 'sayarot-unit', group: 'yom-sayarot', icon: '🎖️', title: 'זימון ליחידה', desc: 'קיבלת זימון לגיבוש היחידה (סיירת מטכ״ל ושלד״ג).', points: 5 },
  { id: 'sayarot-team', group: 'yom-sayarot', icon: '🤝', title: 'שחקן צוות', desc: 'תיאום מעולה במשימות הצוות: מפה ופירמידת שקים.', points: 2 },

  { id: 'matkal-done', group: 'gibbush-matkal', icon: '🦂', title: 'חמישה ימים בחול', desc: 'סיימת את גיבוש מטכ״ל / שלדג עד התוצאות.', points: 6 },
  { id: 'matkal-cut', group: 'gibbush-matkal', icon: '📋', title: 'המספר הוקרא', desc: 'עברת את הניפויים של יום ג׳.', points: 3 },
  { id: 'matkal-unit', group: 'gibbush-matkal', icon: '🗡️', title: 'היחידה', desc: 'התקבלת לסיירת מטכ״ל או לשלדג.', points: 6 },
  { id: 'matkal-honest', group: 'gibbush-matkal', icon: '🧵', title: 'נגעתי', desc: 'דיווחת על הנגיעה בחוט ותיקנת בשקט את מי שרימה בספירה.', points: 3 },
  { id: 'matkal-weapon', group: 'gibbush-matkal', icon: '🔧', title: 'ידיים יציבות', desc: 'פירקת את שני הנשקים בכל הסבבים בלי טעות.', points: 2 },

  { id: 'draft-done', group: 'draft', icon: '📨', title: 'הדראפט', desc: 'הגעת לסוף המסלול של 669 או של חטיבת הקומנדו.', points: 5 },
  { id: 'draft-669', group: 'draft', icon: '🚁', title: 'כדי שאחרים יחיו', desc: 'נמצאת מתאים ל־669 אחרי יום הבריכה.', points: 6 },
  { id: 'draft-commando', group: 'draft', icon: '🦎', title: 'קומנדו', desc: 'אישרת שיבוץ ליחידה בחטיבת הקומנדו.', points: 4 },
  { id: 'draft-ring', group: 'draft', icon: '⭕', title: 'הטבעת לא נפתחה', desc: 'נשארת רגוע בטבעת הלחץ והחזקת את מי שנלחץ לידך.', points: 3 },
  { id: 'draft-honest', group: 'draft', icon: '👂', title: 'בלי להסתיר', desc: 'סיפרת על האוזן בשאלון הבריאות, והחזרת בשקט את מי שנתלה על הקיר.', points: 2 },

  { id: 'naval-done', group: 'naval', icon: '⚓', title: 'חמישה ימים בעתלית', desc: 'הגעת לסוף המיון של ענף ים.', points: 5 },
  { id: 'naval-hovel', group: 'naval', icon: '🚢', title: 'חובל', desc: 'התקבלת לקורס חובלים.', points: 6 },
  { id: 'naval-sub', group: 'naval', icon: '🐋', title: 'צוללן', desc: 'נבחרת למסלול הצוללות.', points: 6 },
  { id: 'naval-raft', group: 'naval', icon: '🤢', title: 'בלי להקיא', desc: 'יצאת מסירת ההקאות בלי להקיא.', points: 2 },
  { id: 'naval-command', group: 'naval', icon: '🧭', title: 'מפקד סירה', desc: 'פיקדת על הסירה בגישה הכי טובה בכל הרגעים.', points: 3 },

  { id: 'shayetet-done', group: 'shayetet', icon: '🦇', title: 'חמישה ימים בעתלית', desc: 'הגעת לסוף גיבוש שייטת 13.', points: 5 },
  { id: 'shayetet-in', group: 'shayetet', icon: '🔱', title: 'שייטת', desc: 'התקבלת לשייטת 13.', points: 7 },
  { id: 'shayetet-cut', group: 'shayetet', icon: '📋', title: 'הוקראת', desc: 'עברת את הניפוי של יום ג׳.', points: 3 },
  { id: 'shayetet-calm', group: 'shayetet', icon: '🫧', title: 'בריכת לחץ', desc: 'נשארת רגוע בבריכת הלחץ עם המשקפות המושחרות.', points: 2 },

  { id: 'tzanhanim-done', group: 'tzanhanim', icon: '🪂', title: 'יום בבא״ח', desc: 'הגעת לסוף גיבוש הצנחנים.', points: 5 },
  { id: 'tzanhanim-beep', group: 'tzanhanim', icon: '🔔', title: '6:30', desc: 'עברת את המינימום במבחן הביפ.', points: 2 },
  { id: 'tzanhanim-max', group: 'tzanhanim', icon: '🏃', title: 'עד הסוף', desc: 'החזקת בביפ עד 8:00, כשהמבחן נעצר.', points: 3 },
  { id: 'tzanhanim-honest', group: 'tzanhanim', icon: '📝', title: 'כמו בטופס', desc: 'בראיון ענית בדיוק כמו בטופס האישי.', points: 2 },
  { id: 'tzanhanim-in', group: 'tzanhanim', icon: '🟥', title: 'כומתה אדומה', desc: 'עברת את גיבוש הצנחנים.', points: 5 },
  { id: 'yechatiyot-done', group: 'yechatiyot', icon: '🧢', title: 'שלושה לילות', desc: 'סיימת גיבוש יחט״יות בלי לפרוש.', points: 5 },
  { id: 'yechatiyot-sayeret', group: 'yechatiyot', icon: '🦅', title: 'לסיירת', desc: 'הוקראת לסיירת במסדר.', points: 5 },
  { id: 'yechatiyot-honest', group: 'yechatiyot', icon: '💧', title: 'מימייה ריקה', desc: 'שפכת את כל המים ונעמדת במקום שלך בשורה.', points: 2 },
  { id: 'lochamot-done', group: 'lochamot', icon: '🎖️', title: 'יום מיון לוחמות', desc: 'סיימת את יום המיון וקיבלת שיבוץ.', points: 5 },
  { id: 'lochamot-all', group: 'lochamot', icon: '🗣️', title: 'שמעתי את כולן', desc: 'דיברת עם כל ארבע הלוחמות ביום המיון.', points: 2 },
  { id: 'lochamot-field', group: 'lochamot', icon: '🏜️', title: 'זימון ליום שדה', desc: 'שובצת ליום השדה של היחידות המובחרות.', points: 3 },
  { id: 'calculator-done', group: 'tzav-rishon', icon: '🧮', title: 'מחשבון צה״ל', desc: 'סיימת את שאלון ההתאמה במחשבון צה״ל.', points: 1 },
  { id: 'oketz-done', group: 'oketz', icon: '🐾', title: 'עד הסוף במתקן אדם', desc: 'סיימת את גיבוש עוקץ בלי לפרוש ובלי להיות מנופה.', points: 5 },
  { id: 'oketz-in', group: 'oketz', icon: '🐕', title: 'עוקץ', desc: 'התקבלת לעוקץ.', points: 5 },
  { id: 'oketz-honest', group: 'oketz', icon: '🤫', title: 'מסדר שקט', desc: 'במסדר השקט אמרת את האמת.', points: 2 },
  { id: 'oketz-dog', group: 'oketz', icon: '🦴', title: 'הכיסוי ירד', desc: 'פגשת את הכלב שלך.', points: 3 },
  { id: 'haman-done', group: 'klal-haman', icon: '🛰️', title: 'מיון כלל חמ״ן', desc: 'עברת את כל שלבי המיון וקיבלת תשובה.', points: 5 },
  { id: 'haman-placed', group: 'klal-haman', icon: '🗝️', title: 'שובצת במודיעין', desc: 'קיבלת שיבוץ למסלול בחיל המודיעין.', points: 4 },
  { id: 'haman-honest', group: 'klal-haman', icon: '🧾', title: 'אין מה להסתיר', desc: 'שאלון עקבי ותחקיר ביטחוני עם אמת בלבד.', points: 2 },
  { id: 'haman-language', group: 'klal-haman', icon: '🔤', title: 'בלשן/ית', desc: 'הצלחת 80% ומעלה במבחן השפה המומצאת.', points: 2 },

  { id: 'tikshuv-done', group: 'tikshuv', icon: '💻', title: 'יום המבחנים', desc: 'סיימת את מיון מקצועות המחשב וקיבלת תשובה.', points: 5 },
  { id: 'tikshuv-placed', group: 'tikshuv', icon: '🖧', title: 'שובצת בתקשוב', desc: 'קיבלת שיבוץ לאחד ממקצועות המחשב.', points: 4 },
  { id: 'tikshuv-tracer', group: 'tikshuv', icon: '🔍', title: 'מריץ/ה בראש', desc: 'הצלחת 80% ומעלה בשפת התכנות המומצאת.', points: 2 },

  { id: 'dover-done', group: 'dover', icon: '📰', title: 'מיוני דובר צה״ל', desc: 'הגעת לסוף מיון הדוברות והמידע.', points: 5 },
  { id: 'dover-placed', group: 'dover', icon: '🎙️', title: 'עיתונאי/ת צבאי/ת', desc: 'נמצאת מתאים/ה למערך הדוברות והמידע.', points: 4 },
  { id: 'dover-knowledge', group: 'dover', icon: '🗞️', title: 'קורא/ת עיתונים', desc: 'כל התשובות נכונות במבחן הידע בריאיון.', points: 2 },

  { id: 'madag-done', group: 'madag', icon: '🏃', title: 'יום בווינגייט', desc: 'סיימת את יום מיון מדא״ג וקיבלת תשובה.', points: 5 },
  { id: 'madag-placed', group: 'madag', icon: '🏋️', title: 'מדא״ג', desc: 'עברת את מיון מדריכי הכושר הקרבי.', points: 4 },
  { id: 'madag-beep', group: 'madag', icon: '📈', title: 'עוד מקצה', desc: 'רצת 12 מקצים ומעלה מעבר לרף בביפ.', points: 2 },

  { id: 'yahalom-done', group: 'yahalom', icon: '💎', title: 'עד המסדר', desc: 'סיימת גיבוש יהל״ם או מורן בלי לפרוש וקיבלת תשובה.', points: 4 },
  { id: 'yahalom-in', group: 'yahalom', icon: '🧨', title: 'אין דרך חזרה', desc: 'התקבלת ליהל״ם, ללוחמות יהל״ם, למורן או לרוכב שמיים.', points: 5 },
  { id: 'yahalom-honest', group: 'yahalom', icon: '🔦', title: 'טעיתי ותיקנתי', desc: 'טעית בפירוק בחושך, ובראיון אמרת שעצרת, הודית ותיקנת.', points: 2 },

  { id: 'madatz-done', group: 'madatz', icon: '🪂', title: 'לילה במרום', desc: 'הגעת לסוף מיון מדריכי הצניחה (כולל חזרה מהשער או ויתור במגדל).', points: 4 },
  { id: 'madatz-placed', group: 'madatz', icon: '🟥', title: 'מדריך/ת צניחה', desc: 'עברת את המיון בבסיס מרום ואת ירפ״א.', points: 4 },
  { id: 'madatz-tower', group: 'madatz', icon: '🗼', title: '12 מטר בניסיון הראשון', desc: 'קפצת מהמגדל בפקודה, בלי היסוס ובלי לקפוץ מוקדם.', points: 3 },

  { id: 'lochem-yami-done', group: 'lochem-yami', icon: '⚓', title: 'SMS מחיל הים', desc: 'סיימת את גיבוש לוחם ימי (או יצאת ממנו) וקיבלת תשובה.', points: 4 },
  { id: 'lochem-yami-knots', group: 'lochem-yami', icon: '🪢', title: 'קשר הצלה בעיניים עצומות', desc: 'הוצאת את הדלי מהמעגל הבוער בכל ארבעת הקשרים, בלי טעות אחת.', points: 3 },
  { id: 'lochem-yami-snapir', group: 'lochem-yami', icon: '🤿', title: 'מתחת למים', desc: 'התרת את הקשר במסכה המושחרת בגיבוש סנפיר/ילת״ם.', points: 3 },

  { id: 'argaman-done', group: 'argaman', icon: '🟣', title: 'מלש״ב יקר, שובצת', desc: 'הגעת לסוף מיון פלגת ארגמן (כולל ויתור).', points: 4 },
  { id: 'argaman-placed', group: 'argaman', icon: '🧩', title: 'יש תפקיד', desc: 'קיבלת שיבוץ לתחום וליחידה בארגמן.', points: 3 },
  { id: 'argaman-first', group: 'argaman', icon: '🎯', title: 'בדיוק מה שביקשתי', desc: 'שובצת לתחום וליחידה שדירגת ראשונים.', points: 3 },

  { id: 'teufa-done', group: 'teufa', icon: '🛩️', title: 'ארבע שעות מול המסך', desc: 'הגעת לסוף מיון אשכול התעופה וקיבלת תשובה (כולל יציאה מוקדמת).', points: 4 },
  { id: 'teufa-placed', group: 'teufa', icon: '🗼', title: 'יש תפקיד באשכול', desc: 'שובצת לבקרה אווירית, לפקחות טיסה או להדרכת סימולטור.', points: 4 },
  { id: 'teufa-radar', group: 'teufa', icon: '📡', title: 'עין של בקר/ית', desc: 'במבחן מסך המכ״ם החזרת את הפריטים למקומם בדיוק של 85% ומעלה.', points: 2 },

  { id: 'metzah-done', group: 'metzah', icon: '🔎', title: 'יום בתיק', desc: 'סיימת את יום המיון לחוקרי מצ״ח וקיבלת תשובה.', points: 5 },
  { id: 'metzah-placed', group: 'metzah', icon: '🕵️', title: 'חוקר/ת מצ״ח', desc: 'נמצאת מתאים/ה והמשכת לגיוס כחוקר/ת פלילי/ת.', points: 4 },
  { id: 'metzah-file', group: 'metzah', icon: '📂', title: 'שום סתירה לא ברחה', desc: 'מצאת את שלוש הסתירות בתיק בלי אף סימון שגוי.', points: 2 },

  { id: 'talpiot-done', group: 'talpiot', icon: '🧮', title: 'עד הסוף', desc: 'סיימת את מיון תלפיות וקיבלת תשובה.', points: 5 },
  { id: 'talpiot-accepted', group: 'talpiot', icon: '🎓', title: 'חניך/ת תלפיות', desc: 'הוועדה קיבלה אותך לתכנית תלפיות.', points: 4 },
  { id: 'talpiot-recovered', group: 'talpiot', icon: '🔁', title: 'טעיתי ותיקנתי', desc: 'בדיון הקבוצתי הודית בטעות בחישוב והצעת תיקון.', points: 2 },

  { id: 'havatzalot-done', group: 'havatzalot', icon: '🌸', title: 'מיון בתוך מיון', desc: 'הגעת לסוף מיון חבצלות וקיבלת תשובה.', points: 5 },
  { id: 'havatzalot-accepted', group: 'havatzalot', icon: '🎓', title: 'חניך/ת חבצלות', desc: 'התקבלת לתוכנית חבצלות וחתמת על ההתחייבות.', points: 4 },
  { id: 'havatzalot-doubt', group: 'havatzalot', icon: '🔍', title: 'שינית הערכה מול מידע חדש', desc: 'בדינמיקה הקבוצתית עצרת לבדוק שוב כשהגיע כרטיס שסותר את ההחלטה.', points: 2 },

  { id: 'psagot-done', group: 'psagot', icon: '📈', title: 'עד הוועדה', desc: 'הגעת לסוף מיון פסגות וקיבלת תשובה (כולל ביטול).', points: 4 },
  { id: 'psagot-accepted', group: 'psagot', icon: '🎓', title: 'חניך/ת פסגות', desc: 'עברת את כל הוועדות והגעת ליום החיול.', points: 5 },
  { id: 'psagot-patient', group: 'psagot', icon: '✉️', title: 'קודם אישור בכתב', desc: 'לא שילמת מקדמה לאוניברסיטה לפני האישור הסופי.', points: 2 },

  { id: 'paramedics-done', group: 'paramedics', icon: '🩺', title: 'התשובה הגיעה', desc: 'סיימת את מיון הקפ״צ וקיבלת תשובה.', points: 5 },
  { id: 'paramedics-placed', group: 'paramedics', icon: '🚑', title: 'חניך/ת קפ״צ', desc: 'עברת את המיון והמשכת לקורס הפרמדיקים הצבאיים.', points: 4 },
  { id: 'paramedics-field', group: 'paramedics', icon: '⛑️', title: 'קפ״צ ללוחמים', desc: 'לא עברת בפעם הראשונה, וחזרת מהשטח שנה אחר כך.', points: 2 },

  { id: 'kzuna-yeudit-done', group: 'kzuna-yeudit', icon: '📋', title: 'עד התשובה', desc: 'הגעת לסוף המיון לקצונה הייעודית וקיבלת תשובה.', points: 5 },
  { id: 'kzuna-yeudit-placed', group: 'kzuna-yeudit', icon: '🎖️', title: 'קצין/ה בדרך', desc: 'התקבלת לאחד ממסלולי הקצונה הייעודית והמשכת.', points: 4 },
  { id: 'kzuna-yeudit-ears', group: 'kzuna-yeudit', icon: '👂', title: 'שמעת את כולם', desc: 'בשיחה הקבוצתית: גילית מי על השתק, נתת לשקטה לדבר, וכל חמש המשימות הגיעו לאדם הנכון.', points: 2 },

  { id: 'hevi-bidur-done', group: 'hevi-bidur', icon: '🎬', title: 'הבא בתור', desc: 'סיימת את האודישנים וקיבלת תשובה.', points: 5 },
  { id: 'hevi-bidur-stage', group: 'hevi-bidur', icon: '🎤', title: 'עולים לבמה', desc: 'התקבלת ללהקה צבאית, לתיאטרון צה״ל או להפקה.', points: 4 },
  { id: 'hevi-bidur-voice', group: 'hevi-bidur', icon: '🎶', title: 'הקול שלי', desc: 'הכנת את הקולות הנכונים, והחזקת את שלך גם כשהלהקה שרה בלעדיו.', points: 2 },

  { id: 'atuda-done', group: 'atuda', icon: '🚪', title: 'דלת אחת עד הסוף', desc: 'בחרת תוכנית בעתודה והגעת לתשובה.', points: 5 },
  { id: 'atuda-in', group: 'atuda', icon: '🎓', title: 'קודם תואר', desc: 'התקבלת לאחת מתוכניות העילית של העתודה.', points: 4 },
  { id: 'atuda-three', group: 'atuda', icon: '🗝️', title: 'שלוש דלתות', desc: 'ניסית שלוש תוכניות שונות בעתודה.', points: 2 },

  { id: 'tzameret-done', group: 'tzameret', icon: '🩺', title: 'עד ועדת הקבלה', desc: 'הגעת לסוף מיון צמרת וקיבלת תשובה.', points: 5 },
  { id: 'tzameret-accepted', group: 'tzameret', icon: '🎓', title: 'התקבלת לצמרת', desc: 'עברת את התחנות, את הסף של ספטמבר ואת המיון הצבאי.', points: 4 },
  { id: 'tzameret-listen', group: 'tzameret', icon: '👂', title: 'עד סוף המשפט', desc: 'שש דלתות, ולא קטעת אף אחד באמצע.', points: 2 },

  { id: 'nayad-done', group: 'nayad', icon: '🚙', title: 'יומיים ליד הרכב', desc: 'עברת את גיבוש ניוד מבצעי, עד לתשובה.', points: 5 },
  { id: 'nayad-placed', group: 'nayad', icon: '🛞', title: 'אפשר לסמוך עליך', desc: 'התקבלת ליחידת הניוד 444 או לניוד ההרים בחרמון.', points: 4 },
  { id: 'nayad-bench', group: 'nayad', icon: '🔧', title: 'כאילו לא היית פה', desc: 'במבחן הטכני בנית את כל המכלול, והחזרת את כל שבעת החלקים בדיוק למקום.', points: 2 },

  { id: 'avchon-done', group: 'avchon', icon: '🪑', title: 'מתחלפים בכיסאות', desc: 'סיימת את המיון למערך הפסיכוטכני וקיבלת תשובה.', points: 5 },
  { id: 'avchon-placed', group: 'avchon', icon: '👂', title: 'אוזן קשבת', desc: 'התקבלת למערך הפסיכוטכני, עם הערכה שנשענת על מה ששמעת.', points: 4 },
  { id: 'avchon-gentle', group: 'avchon', icon: '🤫', title: 'בעדינות', desc: 'שאלת את ליאור על הסתירה בסיפור שלו בעדינות, ובלי אף שאלה שיפוטית.', points: 2 },

  { id: 'hasrata-done', group: 'hasrata', icon: '🎞️', title: 'התיק נשלח', desc: 'הגעת לסוף המיון להסרטה או לתיעוד המבצעי.', points: 5 },
  { id: 'hasrata-in', group: 'hasrata', icon: '📷', title: 'יש לך עין', desc: 'התקבלת ליחידות ההסרטה או לתיעוד המבצעי.', points: 4 },
  { id: 'hasrata-why', group: 'hasrata', icon: '🎯', title: 'לא כי זה יפה', desc: 'נתת לוועדת ההסרטה סיבה טובה לכל שאלה.', points: 2 },

  { id: 'bakum-done', group: 'bakum', icon: '🎖️', title: 'חייל/ת!', desc: 'עברת את שרשרת החיול בבקו״ם ועלית לאוטובוס לטירונות.', points: 3 },
  { id: 'bakum-clean', group: 'bakum', icon: '🏷️', title: 'שרשרת נקייה', desc: 'כל המדבקות בפעם הראשונה, אף תחנה לא חסרה בבדיקה, נעליים במידה והפק״לים בכיס.', points: 4 },
  { id: 'bakum-boots', group: 'bakum', icon: '👟', title: 'מידה מושלמת', desc: 'היית בין מידות, מדדת, ויצאת מהאפסנאות עם נעליים במידה לפני החתימה.', points: 2 },
  { id: 'bakum-ezer', group: 'bakum', icon: '🩸', title: 'נרשמת לעזר מציון', desc: 'הצטרפת למאגר תורמי מח העצם בתחנת הרשות.', points: 2 },

  { id: 'yechatiyot-flagged', group: 'yechatiyot', icon: '🔖', title: 'מאותר', desc: 'הגעת לגיבוש עם סימון מגיבוש הצנחנים.', points: 1 },

  { id: 'gibbush-done', group: 'gibbush-tayis', icon: '✈️', title: 'חמישה ימים בחצרים', desc: 'סיימת את גיבוש הטיס.', points: 6 },
  { id: 'gibbush-pass', group: 'gibbush-tayis', icon: '🥇', title: 'כנפיים', desc: 'עברת את גיבוש הטיס והוזמנת לקורס.', points: 8 },
  { id: 'gibbush-honest', group: 'gibbush-tayis', icon: '🗣️', title: 'כנות מלאה', desc: 'דיווחת על כלל ששברת, ולא הסתרת דבר שהמ״כים ראו.', points: 3 },
  { id: 'rack-team', group: 'gibbush-tayis', icon: '🦾', title: 'מתלה שזיפים', desc: 'הכיתה עמדה במתלה הקבוצתי בלי להתחיל מחדש.', points: 2 },
  { id: 'crawl-first', group: 'gibbush-tayis', icon: '🐍', title: 'זוחל ראשון', desc: 'הגעת ראשון באחד ממקצי הזחילה.', points: 2 },
  { id: 'badach-ace', group: 'gibbush-tayis', icon: '📘', title: 'בד״ח בעל פה', desc: 'עברת את כל מבחני הבד״ח בלי להתרסק.', points: 3 },
  { id: 'einstein', group: 'gibbush-tayis', icon: '🧩', title: 'איינשטיין', desc: 'פתרת את חידת איינשטיין בלי טעות.', points: 2 },
  { id: 'star', group: 'gibbush-tayis', icon: '⭐', title: 'זה כוכב', desc: 'עמדת מאחורי מה שראית, גם כשצעקו עליך.', points: 3 },

  { id: 'interview-done', group: 'interview-week', icon: '🗂️', title: 'יום בבקו״ם', desc: 'סיימת את שבוע הראיונות וקיבלת תשובה.', points: 6 },
  { id: 'interview-accepted', group: 'interview-week', icon: '✅', title: 'התקבלת', desc: 'שובצת ליחידה בעקבות הראיונות.', points: 6 },
  { id: 'interview-consistent', group: 'interview-week', icon: '🎯', title: 'עקבי כמו השאלון', desc: 'אף תשובה בראיון לא סתרה את הטופס האישי.', points: 3 },
  { id: 'interview-calm', group: 'interview-week', icon: '🧘', title: 'רגוע בהמתנה', desc: 'התנהגת יפה בכל שלושת הרגעים באולם ההמתנה.', points: 2 },
  { id: 'interview-heard', group: 'interview-week', icon: '🎧', title: 'האזנת לכולם', desc: 'שמעת את כל היחידות במצגת הזום.', points: 2 },
  { id: 'interview-strong', group: 'interview-week', icon: '🌟', title: 'רושם חזק', desc: 'כל שלוש היחידות התרשמו מאוד.', points: 3 },
  { id: 'interview-wide', group: 'interview-week', icon: '📊', title: 'דירוג רחב', desc: 'דירגת שש יחידות ומעלה בסקר.', points: 2 },

  { id: 'pilot-home-prep', group: 'pilot-path', icon: '🪟', title: 'חדר מוכן', desc: 'הכנת את החדר לפני הבוחן המקוון: חלון סגור, טלפון במגירה, מים.', points: 1 },
  { id: 'pilot-home-done', group: 'pilot-path', icon: '💻', title: 'עברת את הבוחן', desc: 'עברת את הבוחן המקוון מהבית והוזמנת לירפ״א א׳.', points: 3 },
  { id: 'pilot-bucket', group: 'pilot-path', icon: '🪣', title: 'סיכון מחושב', desc: 'קיבלת ציון גבוה במטלת הדלי ומים, בלי להמר ובלי לפחד.', points: 2 },
  { id: 'pilot-home-sharp', group: 'pilot-path', icon: '⚡', title: 'ראש זריז', desc: 'ציון גבוה מאוד בבוחן המקוון.', points: 2 },
  { id: 'pilot-yarpa-a-done', group: 'pilot-path', icon: '🏥', title: 'יום ירפ״א', desc: 'סיימת את ירפ״א א׳ בתל השומר.', points: 3 },
  { id: 'pilot-psychotech', group: 'pilot-path', icon: '🧊', title: 'חשיבה מרחבית', desc: 'ציון גבוה בשלושת מבחני החשיבה בירפ״א א׳.', points: 3 },
  { id: 'pilot-sim-1', group: 'pilot-path', icon: '🕹️', title: 'סטיק ומצערת', desc: 'עברת את הסימולטור הראשון.', points: 3 },
  { id: 'pilot-yarpa-b-done', group: 'pilot-path', icon: '📝', title: 'ירפ״א ב׳', desc: 'סיימת את ירפ״א ב׳: סימולטור ושאלונים.', points: 3 },
  { id: 'pilot-sim-2', group: 'pilot-path', icon: '🎯', title: 'שליטה בלחץ', desc: 'עברת את הסימולטור השני עם ההסחות.', points: 3 },
  { id: 'pilot-consistent', group: 'pilot-path', icon: '🪞', title: 'עקביות', desc: 'התשובות האישיות שלך בשאלונים ובראיון תאמו זו את זו.', points: 2 },
  { id: 'pilot-psych-done', group: 'pilot-path', icon: '🧠', title: 'שיחה עם הפסיכולוג', desc: 'סיימת את הראיון בזום.', points: 3 },
  { id: 'pilot-psych-honest', group: 'pilot-path', icon: '🤍', title: 'כנות', desc: 'ענית בכנות גם על חולשות, בלי תשובות משוננות.', points: 2 },
  { id: 'pilot-all-four', group: 'pilot-path', icon: '🛩️', title: 'ארבעה לפני הגיבוש', desc: 'סיימת את ארבעת השלבים של המסלול לטיס שלפני הגיבוש.', points: 5 },
];

const BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
export const TOTAL_POINTS = ACHIEVEMENTS.reduce((sum, a) => sum + a.points, 0);

export const RANKS = [
  [0, 'מלש״ב מתחיל'],
  [10, 'מתגייס'],
  [25, 'טירון'],
  [40, 'חייל'],
  [55, 'סמל'],
  [70, 'מפקד כיתה'],
  [85, 'קצין'],
  [100, 'אגדה'],
];

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage can be blocked; the game still works.
  }
}

export const unlocked = () => read().done ?? {};

export function progress() {
  const done = unlocked();
  const ids = Object.keys(done).filter((id) => BY_ID[id]);
  const earned = ids.reduce((sum, id) => sum + BY_ID[id].points, 0);
  const percent = Math.round((earned / TOTAL_POINTS) * 100);
  const rank = [...RANKS].reverse().find(([from]) => percent >= from)[1];
  return { earned, percent, rank, count: ids.length, total: ACHIEVEMENTS.length, left: 100 - percent, points: TOTAL_POINTS };
}

/** Unlock an achievement. Does nothing if you already have it. Shows a pop-up unless `quiet`. */
export function unlock(id, { quiet = false } = {}) {
  const item = BY_ID[id];
  if (!item) return false;
  const data = read();
  data.done ??= {};
  if (data.done[id]) return false;
  data.done[id] = Date.now();
  write(data);
  if (!quiet) popup(item);
  // Finishing every stage is an achievement of its own.
  if (STAGES.every((s) => data.done[s.done])) unlock('full-journey', { quiet });
  return true;
}

/** Collect values in a set (e.g. posters you read); unlock when `needed` different ones were collected. */
export function mark(setName, value, needed, id) {
  const data = read();
  data.sets ??= {};
  const set = new Set(data.sets[setName] ?? []);
  set.add(value);
  data.sets[setName] = [...set];
  write(data);
  if (set.size >= needed) unlock(id);
}

/** Players who finished a stage before achievements existed get the matching ones, without pop-ups. */
export function syncFromResults() {
  let results = {};
  try {
    results = JSON.parse(localStorage.getItem('beer-project-results') ?? '{}');
  } catch {
    return;
  }
  for (const stage of STAGES) {
    if (results[stage.id]) unlock(stage.done, { quiet: true });
  }
  const tzav = results['tzav-rishon'];
  if (tzav) {
    if (tzav.dapar >= 70) unlock('dapar-70', { quiet: true });
    if (tzav.profile === 97) unlock('profile-97', { quiet: true });
  }
}

// ---------- The pop-up ("achievement unlocked") ----------

let queue = [];
let showing = false;

function popup(item) {
  queue.push(item);
  if (!showing) next();
}

function ensureStyle() {
  if (document.getElementById('achievement-style')) return;
  const style = document.createElement('style');
  style.id = 'achievement-style';
  style.textContent = `
    .ach-pop { position: fixed; top: 18px; left: 50%; z-index: 99999; display: flex; align-items: center; gap: 12px;
      min-width: min(340px, calc(100vw - 24px)); max-width: calc(100vw - 24px); padding: 10px 18px 10px 14px; border-radius: 14px;
      background: linear-gradient(135deg, #2b3216, #4b5320); color: #f1e8cf; direction: rtl; font-family: Heebo, system-ui, sans-serif;
      box-shadow: 0 10px 30px rgba(0,0,0,.45), inset 0 0 0 2px #f2c94c; pointer-events: none;
      transform: translate(-50%, -140%); opacity: 0; transition: transform .5s cubic-bezier(.2,1.2,.4,1), opacity .3s; }
    .ach-pop.on { transform: translate(-50%, 0); opacity: 1; }
    .ach-icon { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%;
      background: #f2c94c; font-size: 1.5rem; box-shadow: 0 0 0 4px rgba(242,201,76,.3); }
    .ach-text small { display: block; font-size: .7rem; font-weight: 800; letter-spacing: .05em; color: #f2c94c; }
    .ach-text strong { display: block; font-size: 1rem; }
    .ach-text span { display: block; font-size: .78rem; opacity: .85; }
    .ach-gain { direction: ltr; unicode-bidi: isolate; margin-inline-start: auto; font-weight: 800; color: #f2c94c; font-size: 1.05rem; white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) { .ach-pop { transition: opacity .2s; } }
  `;
  document.head.append(style);
}

function next() {
  const item = queue.shift();
  if (!item) {
    showing = false;
    return;
  }
  showing = true;
  ensureStyle();
  const gain = ((item.points / TOTAL_POINTS) * 100).toFixed(item.points % 1 ? 1 : 0);
  const el = document.createElement('div');
  el.className = 'ach-pop';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="ach-icon"></div><div class="ach-text"><small>הישג חדש!</small><strong></strong><span></span></div><div class="ach-gain"></div>`;
  el.querySelector('.ach-icon').textContent = item.icon;
  el.querySelector('strong').textContent = item.title;
  el.querySelector('span').textContent = item.desc;
  el.querySelector('.ach-gain').textContent = `+${gain}%`;
  document.body.append(el);
  play('achievement', { volume: 0.6 });
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  setTimeout(() => el.classList.remove('on'), 3800);
  setTimeout(() => {
    el.remove();
    next();
  }, 4300);
}
