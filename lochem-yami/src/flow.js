import {
  FACTS,
  SMS_INVITE,
  SMS_INVITE_F,
  SMS_ONLINE,
  PACK,
  ONLINE,
  KNOTS,
  RAFT_ROPE,
  ROLES,
  STUDY,
  CHANGE,
  LADDER,
  QUIZ,
  INTERVIEW,
  OUTCOMES,
  SNAPIR_SHEET,
  ORAL,
  BOAT,
  BLIND,
} from './content.js';
import { SPOTS } from '../../naval/src/world.js';
import {
  introPanel,
  packBag,
  onlineTest,
  knotLesson,
  burningCircle,
  raftTask,
  rankRoles,
  studySheet,
  swim,
  dryChange,
  ladder,
  quiz,
  floodRoom,
  sociometric,
  breathHold,
  blindKnot,
  orderSteps,
  oralPick,
} from './minigames.js';
import { answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';

// גיבוש לוחם ימי (חוד ימי), condensed. By the official article (12.03.2024): intake, medics, uniforms and teams,
// team tasks on land and at sea (a raft), a personal interview; 36 hours with a night in a tent; an SMS within two
// weeks. The stations between come from the accounts (see content.js). The women's path starts with the online
// screening. The Snapir / Yaltam gibbush at the end is for those who passed "with excellence" (official).
//   home → arrive → day1 (knots, burning circle, raft, the pier) → evening (ranking, the act, the study sheet)
//   → night (tent, a night walk, 05:00) → day2 (swim, 6 minutes, ladder, test, flood room) → sign → interview
//   → results (SMS) → snapir (optional).

export const STEPS = ['home', 'arrive', 'day1', 'evening', 'night', 'day2', 'sign', 'interview', 'results', 'snapir'];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const avg = (list, empty = 0.5) => {
  const v = (list ?? []).filter((x) => typeof x === 'number');
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : empty;
};
const halt = () => new Promise(() => {});

// The game's measures, weights and lines. No source publishes any.
const KEYS = ['team', 'sea', 'study', 'grit', 'drive'];
const LABELS = { team: 'צוות', sea: 'ים', study: 'לימוד (קשרים, דף, מבחן)', grit: 'חוסן', drive: 'מוטיבציה' };
const WEIGHTS = { team: 0.3, sea: 0.25, study: 0.2, grit: 0.15, drive: 0.1 };
const PASS = 0.5;
const EXCELLENT = 0.75;
const EXCELLENT_TEAM = 0.7;
const SNAPIR_PASS = 0.55;
const UNIT_NAME = { stil: 'סטי״ל', dvora: 'דבורה', any: 'סטי״ל' };

function rec(state, key, value) {
  ((state.m ??= {})[key] ??= []).push(clamp(value));
}
function nudge(state, deltas) {
  state.d ??= {};
  for (const [k, v] of Object.entries(deltas)) state.d[k] = (state.d[k] ?? 0) + v;
}
export function score(state) {
  const out = {};
  for (const k of KEYS) out[k] = clamp(avg(state.m?.[k]) + (state.d?.[k] ?? 0));
  out.total = KEYS.reduce((sum, k) => sum + WEIGHTS[k] * out[k], 0);
  return out;
}
const isGirl = (state) => state.gender === 'f';

// ---------- Moving around the base ----------

function goTo(game, spot, label, sub = '', radius = 2.2) {
  game.ui.setObjective(label, sub);
  game.setTarget({ x: spot.x, z: spot.z, y: game.terrainHeight(spot.x, spot.z) + 2.3 });
  return game.waitZone((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < radius).then(() => game.setTarget(null));
}
function talkTo(game, id, label, sub = '') {
  const person = game.people.staff[id];
  game.ui.setObjective(label, sub);
  game.setTarget(() => ({ x: person.position.x, z: person.position.z, y: person.position.y + 2.3 }));
  return game.waitInteract(id).then(() => {
    game.setTarget(null);
    game.player.faceTowards(person.position.x, person.position.z, person.position.y + 1.5);
    person.faceTowards(game.player.x, game.player.z);
  });
}
function homeBackdrop(on) {
  document.getElementById('ly-home')?.classList.toggle('on', on);
}

// ---------- Home: who you are, the call-up, the bag (and the women's online screening) ----------

async function askProfile(game) {
  const { ui, state } = game;
  const tzav = loadResults('tzav-rishon');
  if (tzav?.profile != null) state.profile = tzav.profile;
  else {
    const k = await ui.talk('אני', 'מה הפרופיל שלי? (עוד לא עשיתי צו ראשון במשחק)', ['97', '82', '72', '64']);
    state.profile = [97, 82, 72, 64][k];
  }
  const kaba = loadResults('yom-hamaa')?.kaba;
  if (state.profile < 72) await ui.talk('אני', `פרופיל ${state.profile}. הרף הרשמי לגיבוש הוא פרופיל 72. במציאות לא הייתי מוזמן/ת. במשחק ממשיכים בכל זאת.`);
  if (kaba != null && kaba < 47) await ui.talk('אני', `קב״א ${kaba}. הרף הרשמי הוא 47. במשחק ממשיכים בכל זאת.`);
}

async function pack(game) {
  const { ui, state } = game;
  await ui.interlude('ערב לפני הגיבוש…', 1400);
  game.setClock(22 * 60 + 10);
  const packed = await packBag(ui, PACK);
  state.bag = [...packed];
  const missing = PACK.filter((p) => p.need && !packed.has(p.id));
  if (!missing.length) ui.toast('כל מה שברשימה הרשמית נמצא בתיק.', 2400);
  else ui.toast(`חסר בתיק: ${missing.map((p) => p.label).join(', ')}.`, 3600);
  await ui.fact(FACTS.pack.title, FACTS.pack.points);
}

async function home(game) {
  const { ui, state, sky, player, people } = game;
  homeBackdrop(true);
  sky.setTime('dusk');
  player.teleport(SPOTS.arrival.x, SPOTS.arrival.z, Math.PI);
  game.setDay('בבית');
  game.setClock(17 * 60 + 20);
  ui.setObjective('בבית', 'הזימון לגיבוש לוחם ימי');
  await ui.fadeIn();
  await introPanel(ui);
  const g = await ui.talk('אני', 'מי אני במשחק?', ['אני בן', 'אני בת']);
  state.gender = g === 1 ? 'f' : 'm';
  people.useSquad(state.gender);
  await askProfile(game);
  if (!isGirl(state)) {
    const five = await ui.talk('אני', 'בשאלון ההעדפות סימנתי 5 ללוחמה ו־5 ללוחם ימי?', ['כן, 5 ו־5', 'סימנתי פחות']);
    if (five === 1) await ui.talk('אני', 'לפי הכתבה הרשמית מזמנים רק מי שסימן 5 בשניהם. במשחק ממשיכים בכל זאת, כדי לראות את הגיבוש.');
    await ui.fact(FACTS.who.title, FACTS.who.points);
    await game.phone({ ...SMS_INVITE, label: 'הבנתי' });
    ui.toast('ערוץ הזימון ונוסח ההודעה של המשחק. הם לא פורסמו.', 3200);
    await pack(game);
    game.save('home');
    return;
  }
  // The women's path: the online screening first.
  await ui.fact(FACTS.women.title, FACTS.women.points);
  await game.phone(SMS_ONLINE);
  await ui.fact(FACTS.online.title, FACTS.online.points);
  const test = await onlineTest(ui, ONLINE, 90);
  state.online = test.score;
  await ui.interlude('כעבור כשבוע… (לפי עדות מ־18.07.2024)', 1800);
  if (test.score < 0.45) {
    await game.phone({ from: 'צה״ל · מיונים', time: 'יום ד׳ · 12:40', text: ['תוצאות המיון המקוון ללוחמות ימיות:', 'לא נמצאת מתאימה לגיבוש בשלב זה.'] });
    state.outcome = 'online';
    game.save('home');
    game.jumpTo('results');
    return;
  }
  if (test.score >= 0.85) {
    await game.phone({ from: 'צה״ל · מיונים', time: 'יום ד׳ · 12:40', text: ['תוצאות המיון המקוון ללוחמות ימיות:', 'זומנת לגיבוש סנפיר/ילת״ם.'] });
    const k = await ui.talk('אני', 'לפי הדפים הרשמיים, התוצאה קובעת לאיזה גיבוש ממשיכים. (במשחק אפשר לבחור.)', [
      'לגיבוש סנפיר/ילת״ם',
      'לגיבוש לוחמות ימיות קודם (בחירה של המשחק)',
    ]);
    if (k === 0) {
      state.route = 'snapir-f';
      await pack(game);
      game.save('home');
      game.jumpTo('snapir');
      return;
    }
  }
  await game.phone({ ...SMS_INVITE_F, label: 'הבנתי' });
  ui.toast('ערוץ הזימון ונוסח ההודעה של המשחק. הם לא פורסמו.', 3200);
  await pack(game);
  game.save('home');
}

// ---------- Arrival in Haifa ----------

async function arrive(game) {
  const { ui, state, people, player, sky } = game;
  const bag = new Set(state.bag ?? []);
  await ui.interlude('יום א׳ · רכבת לחיפה. יורדים בתחנת בת גלים בסביבות 08:00, והולכים יחד לבסיס (עדות).', 2600);
  homeBackdrop(false);
  sky.setTime('day');
  game.setDay('יום א׳');
  game.setClock(8 * 60 + 20);
  player.teleport(SPOTS.arrival.x, SPOTS.arrival.z, Math.PI);
  player.faceTowards(SPOTS.checkin.x, SPOTS.checkin.z - 2);
  people.squad.forEach((p, i) => p.place(SPOTS.arrival.x - 4 + i * 1.3, SPOTS.arrival.z - 3, Math.PI));
  await ui.fadeIn();
  await talkTo(game, 'head', 'לעמדת הקליטה', 'שולחן הקליטה, ליד השלט');
  const name = isGirl(state) ? 'גיבוש לוחמות ימיות' : 'גיבוש לוחם ימי';
  if (!bag.has('id') || !bag.has('callup')) await ui.talk(game.staff('head'), `${!bag.has('id') ? 'אין תעודה מזהה' : 'אין זימון'}? רגע, מחפשים אותך ברשימה… נמצא. בפעם הבאה להביא.`);
  await ui.talk(game.staff('head'), `ברוכים הבאים ל${name}. ${state.bib}, זה המספר שלך לשני הימים. הוא הולך על החולצה. לחובש.`);
  game.hud.setBib(state.bib);
  await talkTo(game, 'medic', 'לחובש', 'בדיקה לפני שמתחילים');
  if (!bag.has('medical')) await ui.talk(game.staff('medic'), 'בלי טופס רפואי? אז קודם רופא. (חיכית כמעט שעה. של המשחק.)');
  await ui.talk(game.staff('medic'), `${bag.has('meds') ? 'תרופות קבועות? טוב שהבאת, תשאיר/י אצלי רשימה. ' : ''}דופק תקין. לשתות הרבה. מי שמרגיש לא טוב בים, אומר מיד.`);
  const phone = await ui.talk(game.staff('head'), `טלפונים${bag.has('speaker') ? ' ורמקולים' : ''} לארגז. מקבלים אותם בסוף הגיבוש.`, ['מוסר/ת את הטלפון', 'משאיר/ה אותו בכיס, "למקרה"']);
  if (phone === 1) {
    nudge(state, { drive: -0.1 });
    await ui.talk(game.staff('head'), 'ראיתי. ארגז, עכשיו. רשמי: אסור להסתובב עם טלפון במהלך הגיבוש. (ההורדה בציון של המשחק.)');
  }
  if (bag.has('watch')) ui.toast('השעון היקר נשאר עליך כל הגיבוש, בים ובחול. ברשימה: בלי דברי ערך.', 3200);
  people.squad.forEach((p, i) => p.walkTo([{ x: SPOTS.briefing.x - 3 + i * 1.8, z: SPOTS.briefing.z + 2.5 }], { pose: 'stand', facing: Math.PI }));
  await goTo(game, { x: SPOTS.briefing.x, z: SPOTS.briefing.z + 4 }, 'לרחבה', 'מדים, ציוד וחלוקה לצוותים');
  await ui.conversation([
    [game.staff('guy'), `בוקר טוב. אני אלון, לוחם סטי״ל, ואני המגבש של הצוות שלכם. ${people.squad.map((p) => p.name).join(', ')}, ואת/ה: אתם צוות 3.`],
    [game.staff('guy'), 'קיבלתם מדים, חבל, מימייה ומעיל. תשמרו על הציוד. מי שמאבד חבל, מאבד את המשימה.'],
    [game.staff('guy'), 'שני ימים. רוב מה שתעשו פה הוא בצוות, ביבשה ובים. אנחנו מסתכלים איך אתם עובדים יחד, לא כמה מהר אתם רצים.'],
  ]);
  await ui.fact(FACTS.flow.title, FACTS.flow.points);
  await ui.fact(FACTS.where.title, FACTS.where.points);
  if (isGirl(state)) await ui.talk('אני', '(התוכן של גיבוש לוחמות ימיות לא פורסם. במשחק הוא באותו מבנה כמו גיבוש לוחם ימי.)');
  game.save('arrive');
}

// ---------- Day 1: knots, the burning circle, the raft, the pier ----------

async function day1(game) {
  const { ui, state, people, player, sky } = game;
  sky.setTime('day');
  game.setClock(12 * 60 + 40);
  const c = SPOTS.map;
  people.squad.forEach((p, i) => p.walkTo([{ x: c.x - 3 + i * 2, z: c.z + 5 }], { pose: 'stand', facing: Math.PI }));
  await goTo(game, { x: c.x, z: c.z + 5 }, 'אחרי ארוחת הצהריים', 'לחבלים, ליד המעגל הכתום', 2.6);
  player.faceTowards(c.x, c.z, 0.5);
  await ui.fact(FACTS.knots.title, FACTS.knots.points);
  await knotLesson(ui, KNOTS, 60);
  await ui.talk(game.staff('guy'), 'הדלי במרכז. המעגל "בוער": אסור להיכנס. רק חבלים. בכל סבב קשר אחר מהדף.');
  const stuck = people.squad.find((p) => p.info.trait === 'stuck')?.name ?? 'שחר';
  const circle = await burningCircle(ui, { knots: KNOTS, stuckName: stuck });
  state.circle = circle;
  rec(state, 'study', circle.accuracy);
  rec(state, 'team', circle.helped ? 1 : circle.helped === false ? 0.35 : 0.6);
  if (circle.perfect) unlock('lochem-yami-knots');
  ui.toast(circle.dropped ? `הדלי נפל ${circle.dropped} פעמים. המגבש רושם.` : 'הדלי בחוץ. אלון רושם משהו בלוח.', 2600);
  await ui.fact(FACTS.circle.title, FACTS.circle.points);
  // The raft.
  sky.setTime('afternoon');
  game.setClock(15 * 60);
  people.squad.forEach((p, i) => p.walkTo([{ x: SPOTS.raft.x - 3 + i * 2, z: -56 }], { pose: 'stand', facing: Math.PI }));
  await goTo(game, { x: SPOTS.raft.x, z: -57 }, 'לחוף', 'חביות, קרשים וחבלים: בונים רפסודה');
  await ui.fact(FACTS.raft.title, FACTS.raft.points);
  const rope = await ui.talk(game.staff('guy'), RAFT_ROPE.q, RAFT_ROPE.choices);
  rec(state, 'study', rope === RAFT_ROPE.answer ? 1 : 0.3);
  ui.toast(rope === RAFT_ROPE.answer ? 'קשר דייגים. החבל מחזיק.' : 'הקשר מחליק. נועם מתקן לקשר דייגים: "זה מחבר שני חבלים."', 3000);
  game.splash();
  const raft = await raftTask(ui, 30);
  state.raft = raft;
  rec(state, 'sea', raft.score);
  // The pier.
  game.setClock(16 * 60 + 30);
  await ui.interlude('מתייבשים קצת, והולכים למזח.', 1400);
  player.teleport(SPOTS.pier.x, -61, 0);
  const guide = people.staff.guide;
  guide.place(SPOTS.pier.x, -85, 0);
  await ui.fadeIn();
  await goTo(game, { x: SPOTS.pier.x, z: -82 }, 'לאורך המזח', 'עד הלוחם שליד הספינה', 2);
  player.faceTowards(SPOTS.ship.x, SPOTS.ship.z, 4);
  await ui.conversation([
    [game.staff('guide'), 'זה סער 6, הדגם החדש בשייטת. יש גם סער 5 וסער 4.5. בספינה ארבע מחלקות: התקפה, טקטי, השטה והגנה.'],
    [game.staff('guide'), 'בפלגות הבט״ש יש את הדבורות. הן "התגובה הראשונית" כשיש פעילות עוינת בים.'],
    [game.staff('guide'), 'בדבורה הצוות קטן, על ספינה קטנה. תסתכלו טוב על מה שיש פה, ובהצלחה מחר.'],
  ]);
  await ui.fact(FACTS.pier.title, FACTS.pier.points);
  await ui.fact(FACTS.stil.title, FACTS.stil.points);
  if (!isGirl(state)) await ui.fact(FACTS.dvora.title, FACTS.dvora.points);
  else await ui.fact(FACTS.first.title, FACTS.first.points);
  await ui.fact(FACTS.now.title, FACTS.now.points);
  game.save('day1');
}

// ---------- Evening: ranking, the act, the study sheet ----------

async function evening(game) {
  const { ui, state, people, player, sky, drills } = game;
  sky.setTime('dusk');
  game.setClock(19 * 60 + 15);
  player.teleport(SPOTS.hall.x, SPOTS.hall.z - 2, Math.PI);
  await ui.fadeIn();
  const leader = people.squad.find((p) => p.info.trait === 'leader')?.name ?? 'נועם';
  const rank = await rankRoles(ui, { roles: ROLES, mate: leader });
  rec(state, 'team', rank.explained ? 1 : 0.5);
  nudge(state, { study: 0.05 });
  // The act.
  sky.setTime('night');
  game.setClock(21 * 60);
  await ui.interlude('21:00 · "צוות 3, החוצה! לחול!"', 1600);
  player.teleport(SPOTS.briefing.x, SPOTS.briefing.z + 2, 0);
  await ui.fadeIn();
  await ui.talk(game.staff('guy'), 'קידור, ספרינטים לקונוס ושכיבות סמיכה. אני אגיד מתי לעצור.');
  const act = await drills.lapDrill('sprint', 35, game.staff('guy'), { stopAt: 2, title: 'האקט: ספרינטים לקונוס' });
  rec(state, 'grit', clamp(act.laps / Math.max(1, act.best)));
  game.hud.hideStamina();
  await ui.fact(FACTS.act.title, FACTS.act.points);
  const q = await ui.talk(game.staff('guy'), 'כולם בשורה. מי שרוצה לפרוש, שירים יד. אין בושה, האוטובוס מחכה.', ['ממשיך/ה לעמוד', '"אני צריך/ה דקה"', 'מרים/ה יד']);
  if (q === 0) nudge(state, { grit: 0.2 });
  else if (q === 1) nudge(state, { grit: 0.05 });
  else {
    const sure = await ui.talk(game.staff('guy'), 'בטוח/ה? מי שפורש עולה לאוטובוס, והגיבוש נגמר בשבילו.', ['לא. אני נשאר/ת', 'כן. אני פורש/ת']);
    if (sure === 1) {
      state.outcome = 'quit';
      game.save('evening');
      game.jumpTo('results');
      return;
    }
    nudge(state, { grit: 0.02 });
  }
  // The study sheet before lights out.
  game.setClock(22 * 60 + 30);
  player.teleport(SPOTS.hall.x, SPOTS.hall.z - 2, Math.PI);
  await ui.fadeIn();
  await ui.fact(FACTS.study.title, FACTS.study.points);
  await studySheet(ui, STUDY, 60);
  game.save('evening');
}

// ---------- Night in the tent ----------

async function night(game) {
  const { ui, state, player, sky } = game;
  const warm = (state.bag ?? []).includes('warm');
  await ui.interlude('23:15 · כיבוי אורות באוהל.', 1800);
  sky.setTime('night');
  game.setDay('לילה');
  game.setClock(2 * 60 + 10);
  player.teleport(SPOTS.camp.x, SPOTS.camp.z, Math.PI);
  await ui.fadeIn();
  ui.announce('השכמה!', '"צוות 3, נעליים ובחוץ!"');
  await ui.fact(FACTS.night.title, FACTS.night.points);
  if (!warm) await ui.talk('אני', 'קר. לא ארזתי בגדים חמים, והרוח מהים חודרת. (של המשחק.)');
  await goTo(game, { x: SPOTS.beach.x, z: -50 }, 'הליכה מהירה לחוף', 'ביחד, בקצב של הצוות');
  ui.toast('בחושך, על החול. אף אחד לא רץ קדימה.', 2200);
  await goTo(game, { x: SPOTS.camp.x, z: SPOTS.camp.z - 4 }, 'חזרה לאוהל', 'פחות משעה בסך הכול (עדות)');
  rec(state, 'grit', warm ? 1 : 0.7);
  await ui.interlude('05:00 · השכמה. מסדר.', 1800);
  sky.setTime('dawn');
  game.setDay('יום ב׳');
  game.setClock(5 * 60 + 10);
  player.teleport(SPOTS.briefing.x, SPOTS.briefing.z + 4, 0);
  await ui.fadeIn();
  await ui.talk(game.staff('guy'), 'בוקר. היום ים, עוד משימות, מבחן על הדף מאתמול, וחדר ההצפה. מי שלמד בלילה, ירוויח.');
  game.save('night');
}

// ---------- Day 2: swim, six minutes, ladder, test, flood room ----------

async function day2(game) {
  const { ui, state, people, player, sky } = game;
  const bag = new Set(state.bag ?? []);
  sky.setTime('dawn');
  game.setClock(6 * 60);
  await goTo(game, { x: SPOTS.boats.x + 4, z: -56 }, 'לחוף', 'אפודי הצלה ליד הסירות');
  await ui.fact(FACTS.swim.title, FACTS.swim.points);
  const stuck = people.squad.find((p) => p.info.trait === 'stuck')?.name ?? 'שחר';
  game.splash();
  const sw = await swim(ui, { mate: stuck });
  rec(state, 'sea', sw.score);
  rec(state, 'team', sw.helped ? 1 : 0.4);
  // Back to base in wet uniforms.
  game.setClock(7 * 60 + 10);
  await ui.interlude('חוזרים לבסיס במדים רטובים. "שש דקות. מדים יבשים, גרביים, נעליים. עכשיו!"', 2000);
  player.teleport(SPOTS.camp.x, SPOTS.camp.z - 3, Math.PI);
  await ui.fadeIn();
  const change = await dryChange(ui, { items: CHANGE, spareShoes: bag.has('shoes') });
  rec(state, 'grit', change.score);
  if (!change.inTime) ui.toast('הצוות בקידור. נועם: "בפעם הבאה, גרביים לפני נעליים."', 3000);
  // The ladder.
  sky.setTime('day');
  game.setClock(9 * 60);
  await goTo(game, { x: -5.5, z: 43.5 }, 'משימת צוות', 'הקרשים ליד האוהלים', 2.6);
  const lad = await ladder(ui, { rungs: LADDER, knots: KNOTS });
  rec(state, 'team', lad.plan);
  rec(state, 'study', lad.accuracy);
  // The test.
  game.setClock(11 * 60);
  player.teleport(SPOTS.hall.x, SPOTS.hall.z - 2, Math.PI);
  await ui.fadeIn();
  const test = await quiz(ui, { eyebrow: 'מבחן אמריקאי על דף הלימוד', questions: QUIZ, seconds: 70 });
  state.quiz = test;
  rec(state, 'study', test);
  rec(state, 'study', test);
  ui.toast(`ענית נכון על ${Math.round(test * QUIZ.length)} מתוך ${QUIZ.length}.`, 2400);
  // The flood room.
  game.setClock(13 * 60);
  await goTo(game, { x: SPOTS.dark.x, z: SPOTS.dark.z - 1.5 }, 'לחדר ההצפה', 'המכולה עם השלט האדום');
  await ui.fact(FACTS.flood.title, FACTS.flood.points);
  await ui.interlude('נכנסים ארבעה. הדלת נסגרת. מילת הקוד: "סער!"', 1600);
  const mates = people.squad.filter((p) => ['leader', 'helper'].includes(p.info.trait)).map((p) => p.name);
  const flood = await floodRoom(ui, { mates: mates.length === 2 ? mates : ['נועם', 'עדן'] });
  state.flood = flood;
  rec(state, 'sea', flood.score);
  rec(state, 'team', flood.orders ? 1 : 0.4);
  game.save('day2');
}

// ---------- The screening officers' lecture, and signing ----------

async function sign(game) {
  const { ui, state, player, sky } = game;
  sky.setTime('afternoon');
  game.setClock(14 * 60 + 30);
  game.people.staff.officer.place(SPOTS.hall.x + 2, SPOTS.hall.z - 1.5, Math.PI);
  player.teleport(SPOTS.hall.x, SPOTS.hall.z - 4, Math.PI);
  await ui.fadeIn();
  await talkTo(game, 'officer', 'להרצאה של קצינות המיון', 'ליד הכיתות');
  await ui.conversation([
    [game.staff('officer'), 'שלום לכולם. אנחנו קצינות המיון של זרוע הים. מי שעובר, משובץ לסטי״ל או לפלגות הבט״ש.'],
    [game.staff('officer'), 'מי שיעבור בהצטיינות יוזמן לגיבוש נוסף, של סנפיר וילת״ם. התשובה תגיע ב־SMS, עד שבועיים מהיום.'],
  ]);
  await ui.fact(FACTS.tracks.title, FACTS.tracks.points);
  await ui.fact(FACTS.sign.title, FACTS.sign.points);
  const k = await ui.talk(game.staff('officer'), 'מי שחותם ומתקבל, לא יכול לעזוב את חיל הים. חותם/ת?', ['חותם/ת', 'לא חותם/ת']);
  if (k === 1) {
    state.outcome = 'nosign';
    game.save('sign');
    game.jumpTo('results');
    return;
  }
  state.signed = true;
  game.save('sign');
}

// ---------- The interview, the sociometric questionnaire ----------

async function interview(game) {
  const { ui, state, people, player } = game;
  game.setClock(15 * 60 + 30);
  const officer = people.staff.officer;
  officer.place(SPOTS.committee.x, SPOTS.committee.z, Math.PI);
  player.teleport(SPOTS.committee.x, SPOTS.committee.z - 6, Math.PI);
  people.staff.head.place(SPOTS.committee.x + 4, SPOTS.committee.z - 2, -Math.PI / 2);
  await ui.fadeIn();
  await talkTo(game, 'officer', 'לראיון האישי', 'מול מפקדת הגיבוש');
  await ui.talk(game.staff('officer'), 'שב/י. נדבר קצת עליך, ועל מה שהיה פה. אין תשובות נכונות, יש תשובות שלך.');
  for (const item of INTERVIEW) {
    const order = item.choices.map((c, i) => ({ ...c, i })).sort(() => Math.random() - 0.5);
    const k = await ui.talk(game.staff('officer'), item.q, order.map((c) => c.text));
    const pick = order[k];
    nudge(state, pick.d);
    if (item.flood && pick.claimsOrders && state.flood && !state.flood.orders) {
      nudge(state, { team: -0.1 });
      await ui.talk(game.staff('officer'), 'מעניין. המגבש כתב משהו אחר. (במשחק: חוסר עקביות מוריד מעט.)');
    }
  }
  const prefs = isGirl(state) ? ['סטי״ל', 'מה שצריך'] : ['סטי״ל', 'דבורה', 'מה שצריך'];
  const ids = isGirl(state) ? ['stil', 'any'] : ['stil', 'dvora', 'any'];
  const p = await ui.talk(game.staff('officer'), 'אם תתקבל/י, מה תעדיף/י?', prefs);
  state.pref = ids[p];
  await ui.talk(game.staff('officer'), 'תודה. רשמתי. (של המשחק: ההעדפה קובעת את השיבוץ בתוצאה.)');
  await ui.fact(FACTS.socio.title, FACTS.socio.points);
  rec(state, 'team', await sociometric(ui, people.squad));
  await talkTo(game, 'head', 'שיחה קצרה עם מפקד הגיבוש');
  const h = await ui.talk(game.staff('head'), 'מה היה הכי קשה לך?', ['הים והקור. אבל הצוות עזר', 'הקשרים. בלילה חזרתי עליהם', 'כלום לא היה קשה']);
  nudge(state, [{ grit: 0.05 }, { study: 0.05 }, { drive: -0.05 }][h]);
  game.save('interview');
}

// ---------- Results: the SMS ----------

async function results(game) {
  const { ui, state, player, sky } = game;
  homeBackdrop(true);
  sky.setTime('day');
  player.teleport(SPOTS.arrival.x, SPOTS.arrival.z, Math.PI);
  game.setDay('בבית');
  const s = score(state);
  const fixed = ['online', 'quit', 'nosign'].includes(state.outcome);
  let key = state.outcome;
  if (!fixed) {
    if (s.total < PASS) key = 'fail';
    else if (!isGirl(state) && s.total >= EXCELLENT && s.team >= EXCELLENT_TEAM) key = 'excellent';
    else key = state.pref === 'dvora' && !isGirl(state) ? 'dvora' : 'stil';
  }
  state.outcome = key;
  const outcome = OUTCOMES[key];
  const assigned = state.pref === 'dvora' && !isGirl(state) ? 'dvora' : 'stil';
  if (key === 'online') await ui.interlude('בבית…', 1200);
  else if (key === 'quit') await ui.interlude('אוטובוס הביתה…', 1600);
  else await ui.interlude('עד שבועיים מיום הגיבוש… (רשמי)', 2000);
  game.setClock(16 * 60 + 5);
  await ui.fact(FACTS.sms.title, FACTS.sms.points);
  if (key === 'fail' || key === 'quit' || key === 'nosign' || key === 'online') await ui.fact(FACTS.unknown.title, FACTS.unknown.points);
  saveResults('lochem-yami', { outcome: outcome.title, gender: state.gender, unit: outcome.unit, invitedSnapir: key === 'excellent', scores: s, profile: state.profile ?? null });
  unlock('lochem-yami-done');
  game.save('results');
  const pct = (v) => `${Math.round(clamp(v) * 100)}%`;
  const played = !['online'].includes(key) && state.m;
  const lines = played ? [...KEYS.map((k) => [LABELS[k], pct(s[k])]), ['ציון הגיבוש', pct(s.total)]] : key === 'online' ? [['המיון המקוון', pct(state.online ?? 0)]] : [];
  const buttons =
    key === 'excellent'
      ? [
          { id: 'snapir', label: 'לגיבוש סנפיר/ילת״ם' },
          { id: 'waive', label: `לוותר ולקבל ${UNIT_NAME[assigned]}`, secondary: true },
          { id: 'again', label: 'לנסות שוב', secondary: true },
          { id: 'menu', label: 'לתפריט הראשי', secondary: true },
        ]
      : [
          { id: 'again', label: 'לנסות שוב' },
          { id: 'calc', label: 'למחשבון צה״ל', secondary: true },
          { id: 'menu', label: 'לתפריט הראשי', secondary: true },
        ];
  const why = whyLines(state, s, key);
  const choice = await answerPhone(ui, {
    from: 'צה״ל · מיונים',
    time: key === 'online' ? 'כעבור כשבוע' : 'עד שבועיים מיום הגיבוש',
    headline: outcome.title,
    detail: [...outcome.detail, ...why],
    lines,
    note: `המדדים, המשקלים (צוות 30%, ים 25%, לימוד 20%, חוסן 15%, מוטיבציה 10%) והספים (עבר ${Math.round(PASS * 100)}%, הצטיינות ${Math.round(EXCELLENT * 100)}% וצוות ${Math.round(EXCELLENT_TEAM * 100)}%) של המשחק. במציאות לא מקבלים פירוט.`,
    buttons,
  });
  if (choice === 'snapir') {
    state.route = 'snapir-m';
    state.assigned = assigned;
    game.save('results');
    return;
  }
  if (choice === 'waive') {
    const unit = OUTCOMES[assigned];
    saveResults('lochem-yami', { outcome: unit.title, gender: state.gender, unit: unit.unit, invitedSnapir: true, scores: s, profile: state.profile ?? null });
    const again = await answerPhone(ui, {
      from: 'צה״ל · מיונים',
      time: 'שיבוץ',
      headline: unit.title,
      detail: [...unit.detail, 'ויתרת על גיבוש סנפיר/ילת״ם. (האפשרות לוותר כאן של המשחק.)'],
      buttons: [
        { id: 'again', label: 'לנסות שוב' },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    });
    leave(again);
    return halt();
  }
  leave(choice);
  return halt();
}

/** Short reasons for the result (the game's reading of its own measures). */
function whyLines(state, s, key) {
  if (key === 'quit' || key === 'nosign' || key === 'online') return [];
  const out = [];
  const best = KEYS.reduce((a, b) => (s[a] >= s[b] ? a : b));
  const worst = KEYS.reduce((a, b) => (s[a] <= s[b] ? a : b));
  out.push(`במשחק: החזק ביותר אצלך: ${LABELS[best]} (${Math.round(s[best] * 100)}%). החלש ביותר: ${LABELS[worst]} (${Math.round(s[worst] * 100)}%).`);
  if (state.flood && !state.flood.orders) out.push('בחדר ההצפה לא חילקת את הקיר בין החברים.');
  if (state.circle?.helped === false) out.push('במעגל הבוער לא עצרת לעזור לחבר שנתקע.');
  if (key === 'fail' && (state.quiz ?? 1) < 0.5) out.push('במבחן על הדף ענית נכון על פחות מחצי.');
  if (key === 'excellent') out.push(`ציון הגיבוש ${Math.round(s.total * 100)}%, וצוות ${Math.round(s.team * 100)}%.`);
  return out;
}

function leave(choice) {
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

// ---------- The Snapir / Yaltam gibbush (optional) ----------

async function snapir(game) {
  const { ui, state, player, sky, people } = game;
  if (!state.route?.startsWith('snapir')) return;
  const girlDirect = state.route === 'snapir-f';
  await ui.interlude('גיבוש סנפיר/ילת״ם · יומיים, לפחות חצי מהזמן בים (לפי אתר הכנה)', 2600);
  homeBackdrop(false);
  sky.setTime('day');
  game.setDay('סנפיר/ילת״ם');
  game.setClock(8 * 60 + 30);
  player.teleport(SPOTS.boats.x + 5, SPOTS.boats.z + 10, 0);
  if (state.bib) game.hud.setBib(state.bib);
  people.squad.forEach((p, i) => p.place(SPOTS.boats.x + 2 + i * 1.4, SPOTS.boats.z + 7, Math.PI));
  await ui.fadeIn();
  await ui.fact(FACTS.snapirGib.title, FACTS.snapirGib.points);
  await talkTo(game, 'snapir', 'למגבש של סנפיר', 'ליד הסירות');
  await ui.talk(game.staff('snapir'), 'כאן חצי מהזמן בים. דף קשרים ודף חומר, ובסוף כל אחד מציג את החומר. מתחילים.');
  await studySheet(ui, SNAPIR_SHEET, 40, 'גיבוש סנפיר/ילת״ם · דף החומר');
  await goTo(game, { x: SPOTS.boats.x, z: -58 }, 'לקו המים', 'מסכות ושנורקלים');
  const breath = await breathHold(ui, 8);
  await ui.interlude('מסכה מושחרת. חבל קשור בקשר הצלה, מתחת למים.', 1600);
  const blind = await blindKnot(ui, BLIND, 16);
  if (blind.done) unlock('lochem-yami-snapir');
  const boat = await orderSteps(ui, { eyebrow: 'על החוף · אתר הכנה: "הרכבת סירת גומי מפורקת"', title: 'להרכיב את הסירה', steps: BOAT });
  ui.toast('הסדר במשחק הוא סדר הרכבה כללי של סירת גומי, לא נוהל של היחידה.', 3000);
  const oral = await oralPick(ui, ORAL);
  const total = 0.25 * breath + 0.3 * blind.score + 0.2 * boat + 0.25 * oral;
  state.snapirScore = total;
  const want = await ui.talk(game.staff('snapir'), 'שאלה אחרונה: איזו יחידה את/ה מעדיף/ה, סנפיר או ילת״ם?', ['סנפיר', 'ילת״ם']);
  state.snapirPref = want === 1 ? 'yaltam' : 'snapir';
  await ui.interlude('אחרי הגיבוש: בדיקות במרכז לרפואה ימית ותחקיר ביטחוני (רשמי).', 2200);
  homeBackdrop(true);
  await ui.fact(FACTS.snapir.title, FACTS.snapir.points);
  await ui.fact(FACTS.yaltam.title, FACTS.yaltam.points);
  const profile = state.profile ?? 97;
  let key;
  const extra = [];
  if (total < SNAPIR_PASS) {
    key = 'notSnapir';
    if (girlDirect) extra.push('של המשחק: את יכולה לנסות שוב, ולבחור בגיבוש לוחמות ימיות.');
    else extra.push(`של המשחק: חוזר לשיבוץ מגיבוש לוחם ימי: ${UNIT_NAME[state.assigned ?? 'stil']}.`);
  } else if (state.snapirPref === 'yaltam' && profile >= 82) key = 'yaltam';
  else {
    key = 'snapir';
    if (state.snapirPref === 'yaltam') extra.push(`ביקשת ילת״ם, אבל הפרופיל שלך ${profile}. בדף הרשמי של ילת״ם הרף הוא 82, ובסנפיר 72.`);
  }
  const outcome = OUTCOMES[key];
  saveResults('lochem-yami', {
    outcome: outcome.title,
    gender: state.gender,
    unit: outcome.unit ?? (girlDirect ? null : state.assigned ?? 'stil'),
    invitedSnapir: true,
    scores: { ...(state.m ? score(state) : {}), snapir: total },
    profile,
  });
  game.save('snapir');
  const pct = (v) => `${Math.round(clamp(v) * 100)}%`;
  const choice = await answerPhone(ui, {
    from: 'צה״ל · מיונים',
    time: 'אחרי גיבוש סנפיר/ילת״ם',
    headline: outcome.title,
    detail: [...outcome.detail, ...extra],
    lines: [
      ['עצירת נשימה', pct(breath)],
      ['קשר במסכה מושחרת', pct(blind.score)],
      ['הרכבת הסירה', pct(boat)],
      ['הצגת החומר', pct(oral)],
      ['ציון הגיבוש', pct(total)],
    ],
    note: `הספים (עבר ${Math.round(SNAPIR_PASS * 100)}%) והמשקלים של המשחק. אין מקור רשמי לתוכן גיבוש סנפיר/ילת״ם.`,
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'calc', label: 'למחשבון צה״ל', secondary: true },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  leave(choice);
  return halt();
}

export const HANDLERS = { home, arrive, day1, evening, night, day2, sign, interview, results, snapir };

function recover(game) {
  game.ui.releaseAll?.();
  game.player.positionLocked = false;
  game.player.autoRun = false;
  game.player.standUp?.(false);
  game.setTarget(null);
  game.onAction = null;
  game.hud.setDrill(null, '');
  game.drills.resetBody?.();
  document.querySelectorAll('.pp-screen').forEach((e) => e.remove());
}

export async function runFlow(game, startStep = 'home') {
  let i = STEPS.indexOf(startStep);
  game.jumpTo = (step) => {
    i = STEPS.indexOf(step) - 1;
  };
  for (; i < STEPS.length; i++) {
    const step = STEPS[i];
    game.state.step = step;
    try {
      await HANDLERS[step](game);
    } catch (error) {
      console.error(`step "${step}" failed`, error);
      recover(game);
      game.ui.toast('משהו השתבש בחלק הזה, ממשיכים הלאה', 3000);
      game.save(step);
    }
    game.state.stats = { ...(game.state.stats ?? {}), ...game.drills.stats };
  }
}
