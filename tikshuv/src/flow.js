import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, prepareRoom } from '../../pilot-path/shared/home-screening.js';
import { scaleQuestionnaire, rankList } from '../../pilot-path/shared/test-day.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { FACTS, SMS_INVITE, GROUP_CHAT, ROLES, STATEMENTS, SCALE } from './content.js';
import { runTests } from './tests.js';
import { groupChat, identityCheck, rolesTalk, rankingScreen } from './screens.js';

// מיון אשכול מקצועות המחשב:
//   invite (an SMS three days before) → group (the WhatsApp group, the evening before) → morning (get the room
//   ready) → identify (ID on camera) → roles (the presentation) → tests (six timed sections) → personality →
//   ranking (the roles, by preference) → waiting (weeks) → results (בסמ״ח or not).

export const STEPS = ['invite', 'group', 'morning', 'identify', 'roles', 'tests', 'personality', 'ranking', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const NAMES = { flow: 'תרשימים', language: 'מחשבון', code: 'להב', binary: 'בינארי', info: 'שליפת מידע', english: 'אנגלית' };

/** The game's score of the day: the invented language counts double. */
export function dayScore(tests = {}) {
  const parts = Object.entries(tests).flatMap(([k, v]) => (k === 'language' ? [v, v] : [v]));
  return mean(parts);
}

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  game.setClock('יום ש׳ · בבית', 20 * 60 + 12);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  await ui.fadeIn();
  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  await ui.talk('אני', 'יום ג׳? זה עוד שלושה ימים.');
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  const who = await ui.talk('אני', 'רגע, מה הנתונים שלי?', ['אני בת', 'אני בן, בפרופיל לא קרבי', 'אני בן, בפרופיל קרבי']);
  state.who = ['f', 'm', 'mc'][who];
  if (state.who === 'mc') {
    const cs = await ui.talk('אני', 'לפי דף מגן/ת הסייבר, בפרופיל קרבי צריך גם דפ״ר 80 ו־10 יח״ל מחשבים. יש לי?', ['כן, אני בהרחבת מחשבים', 'לא']);
    state.cs10 = cs === 0;
  }
  const tzav = loadResults('tzav-rishon');
  state.dapar = tzav?.dapar ?? null;
  if (state.dapar != null && state.dapar < 60) ui.toast(`הדפ״ר שלך מהצו הראשון: ${state.dapar}. לפי אתרי הכנה הזימון הוא מ־60. במשחק ממשיכים בכל זאת.`, 4200);
  game.save('invite');
}

async function group(game) {
  const { ui } = game;
  await ui.interlude('יום ב׳ בערב…', 1600);
  game.setClock('יום ב׳ · בבית', 21 * 60 + 5);
  await phone(game, 'הודעות בקבוצה חדשה');
  await groupChat(game, { title: 'מיון מקצועות המחשב · מחזור דצמבר', messages: GROUP_CHAT });
  await ui.fact(FACTS.online.title, FACTS.online.points);
  await ui.talk('אני', 'מחר כל היום מול המצלמה. כדאי לישון.');
  game.save('group');
  await ui.interlude('יום ג׳. השעון מצלצל ב־07:30…', 2000);
}

async function morning(game) {
  const { ui, player, sky, world } = game;
  sky.setTime('day');
  world.setOutside('day');
  game.setClock('יום ג׳ · מיון מקצועות המחשב', 8 * 60 + 5);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  await ui.fadeIn();
  await ui.talk('אני', 'עוד 25 דקות. מצלמה, מיקרופון, חדר שקט.');
  await prepareRoom(game);
  game.setClock(undefined, 8 * 60 + 28);
  await sitAtDesk(game, 'שב/י ליד המחשב, 08:30');
  game.save('morning');
}

async function identify(game) {
  game.setClock(undefined, 8 * 60 + 32);
  game.ui.setObjective('אימות זהות', 'תעודת זהות מול המצלמה');
  await identityCheck(game);
  game.save('identify');
}

async function roles(game) {
  game.setClock(undefined, 8 * 60 + 45);
  game.ui.setObjective('הצגת התפקידים', 'כדאי להקשיב: בסוף מדרגים');
  await rolesTalk(game, ROLES);
  game.save('roles');
}

async function tests(game) {
  const { ui, state } = game;
  game.setClock(undefined, 9 * 60 + 20);
  ui.setObjective('המבחנים', 'שישה פרקים עם זמן');
  await ui.fact(FACTS.tests.title, FACTS.tests.points);
  const r = await runTests(game);
  state.tests = Object.fromEntries(Object.entries(r.results).map(([k, v]) => [k, v.score]));
  if ((state.tests.language ?? 0) >= 0.8) unlock('tikshuv-tracer');
  game.setClock(undefined, 12 * 60 + 10);
  game.save('tests');
}

async function personality(game) {
  const { state } = game;
  game.ui.setObjective('שאלון אישיות', 'היגד אחרי היגד, כ־9 שניות לכל אחד');
  const q = await scaleQuestionnaire(game, {
    url: 'https://sorting.idf.il/computer-professions/personality',
    title: 'שאלון אישיות',
    intro: 'לפי אתרי הכנה: היגדים וסולם הסכמה. אין תשובה נכונה, אבל חלק מההיגדים חוזרים בניסוח אחר.',
    statements: STATEMENTS,
    scale: SCALE,
  });
  state.consistency = q.consistency;
  state.longService = q.answers.p10;
  game.save('personality');
}

async function ranking(game) {
  const { ui, state } = game;
  game.setClock(undefined, 12 * 60 + 40);
  ui.setObjective('דירוג התפקידים', 'הראשון ברשימה: הכי רוצה');
  state.ranking = await rankingScreen(game, ROLES, rankList);
  leaveDesk(game);
  game.setClock(undefined, 12 * 60 + 55);
  await ui.talk('אני', 'ארבע וחצי שעות. הראש שלי מלא בטבלאות מעקב.');
  game.save('ranking');
}

/** The game's own placement rule: the first role in your ranking that your score reaches. */
export function placementFor(state) {
  const score = dayScore(state.tests);
  if (score < 0.45) return null;
  for (const id of state.ranking ?? ROLES.map((r) => r.id)) {
    const role = ROLES.find((r) => r.id === id);
    if (!role || score < role.min) continue;
    if ((id === 'cyber' || id === 'programmer') && state.dapar != null && state.dapar < 70) continue;
    if (id === 'cyber' && state.who === 'mc' && (!state.cs10 || (state.dapar != null && state.dapar < 80))) continue;
    return id;
  }
  return null;
}

async function results(game) {
  const { ui, state, sky, world, player } = game;
  await ui.interlude('כחודש אחר כך…', 2000);
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית · כחודש אחרי', 15 * 60 + 40);
  await phone(game, 'הודעה מאתר מתגייסים');
  const placed = placementFor(state);
  const role = ROLES.find((r) => r.id === placed);
  const score = dayScore(state.tests);
  let headline;
  let detail;
  if (role) {
    headline = `נמצאת מתאים/ה: ${role.name}`;
    detail = [...role.lines, 'השלב הבא: סיווג ביטחוני. אחריו הקורס בבסמ״ח, לפני הגיוס.'];
    if (state.ranking?.[0] !== placed) detail.unshift('זה לא התפקיד הראשון שדירגת. במשחק עוברים לתפקיד הבא בדירוג שהציון שלך מגיע אליו.');
  } else if (score >= 0.45) {
    headline = 'עברת את היום, אבל לא לתפקיד שדירגת';
    detail = ['במשחק: הציון שלך מגיע לתפקידים שלא דירגת, או שהדפ״ר מהצו הראשון לא מספיק לתפקיד.', 'השיבוץ ממשיך לפי שאלון ההעדפות ונתוני יום המא״ה.'];
  } else {
    headline = 'לא נמצאת מתאים/ה למקצועות המחשב';
    detail = ['השיבוץ ממשיך לפי שאלון ההעדפות ונתוני יום המא״ה.', 'אפשר לנסות שוב במשחק. טיפ: בפרק המחשבון לכתוב טבלת מעקב.'];
  }
  const testsLine = Object.entries(state.tests ?? {})
    .map(([k, v]) => `${NAMES[k] ?? k} ${Math.round(v * 100)}%`)
    .join(' · ');
  saveResults('tikshuv', { outcome: headline, role: placed, score: Math.round(score * 100) });
  unlock('tikshuv-done');
  if (role) unlock('tikshuv-placed');
  game.save('results');
  const choice = await answerPhone(ui, {
    from: role ? 'אגף התקשוב וההגנה בסייבר' : 'צה״ל · מיונים',
    time: 'כחודש אחרי · 15:40',
    headline,
    detail,
    lines: [
      ['מבחנים', testsLine || '—'],
      ['ציון היום (של המשחק)', `${Math.round(score * 100)}%`],
      ['הדירוג שלך', (state.ranking ?? []).map((id, i) => `${i + 1}. ${ROLES.find((r) => r.id === id)?.name}`).join(' · ') || '—'],
      ['עקביות בשאלון', `${Math.round((state.consistency ?? 0) * 100)}%`],
    ],
    note: 'הציון, סף המעבר (45%) וכלל השיבוץ (המחשבון שווה כפול, ואחר כך התפקיד הראשון בדירוג שהציון מגיע אליו) הם של המשחק.',
    buttons: [
      { id: 'calc', label: 'למחשבון צה״ל' },
      { id: 'again', label: 'לנסות שוב', secondary: true },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  await ui.fact(FACTS.after.title, FACTS.after.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, group, morning, identify, roles, tests, personality, ranking, results };
