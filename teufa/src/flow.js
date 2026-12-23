import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, prepareRoom, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { scaleQuestionnaire, rankList } from '../../pilot-path/shared/test-day.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { FACTS, SMS_INVITE, ROLES, MAA_NAMES, SHORT_FORM, BIO, SCALE, STATEMENTS, INTERVIEW, GROUP_SIM, SIM_MOMENTS, PEOPLE } from './content.js';
import { runBattery, MODULES, HARD_MODULES } from './tests.js';
import { identityCheck, roleVideos, formQuestions, rankingScreen, towerTask, simConsole, endPanel } from './screens.js';

// מיון אשכול תעופה (official structure: PDF 15.11.2022 and the role pages read 12.12.2026):
//   invite (the SMS) → videos (the role videos and the must-fill short questionnaire) → morning (the room, 08:20)
//   → identify (ID on camera) → bio → personality → tests (the battery) → ranking → wait (weeks; a message from
//   יחידת מיטב) → followup (flight controller only) → simday (simulator instructor only) → medical (flight
//   controller only) → clearance (everyone with a role) → results.

export const STEPS = ['invite', 'videos', 'morning', 'identify', 'bio', 'personality', 'tests', 'ranking', 'wait', 'followup', 'simday', 'medical', 'clearance', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const role = (id) => ROLES.find((r) => r.id === id);
const dev = import.meta.env.DEV;
const NAMES = { radar: 'מכ״ם', aerial: 'תצ״א', turns: 'פניות', callsigns: 'זריזות', matrices: 'מטריצות', instructions: 'הוראות', logic: 'היגיון' };

// The game's own pass lines for the follow-up days.
const FOLLOW_BAR = 0.6;
const COG_BAR = 0.55;
const SIM_BAR = 0.6;

/** The game's score of the online day: the tests, and a little of the questionnaire consistency. */
export function dayScore(state) {
  const tests = Object.values(state.tests ?? {});
  if (!tests.length) return 0;
  return mean(tests) * 0.85 + (state.consistency ?? 0.5) * 0.15;
}

/** Why a role is closed to the player (official conditions, from the saves where there are any), or null. */
export function closedReason(state, r) {
  if (r.womenOnly && state.who !== 'f') return 'התפקיד לנשים בלבד (רשמי).';
  if (r.realist && state.realist === false) return 'נדרשת מגמה ריאלית 5 יח״ל (רשמי).';
  if (r.commit && state.who === 'f' && state.commit === false) return 'לא התחייבת לפי "דין אישה כדין גבר" (רשמי).';
  if (state.dapar != null && state.dapar < r.dapar) return `הדפ״ר שלך ${state.dapar}, והסף הרשמי ${r.dapar}.`;
  if (r.hebrew && state.hebrew != null && state.hebrew < r.hebrew) return `ציון העברית שלך ${state.hebrew}, והסף הרשמי ${r.hebrew}.`;
  if (state.maa) {
    for (const [k, v] of Object.entries(r.maa)) {
      if (typeof state.maa[k] === 'number' && state.maa[k] < v) return `${MAA_NAMES[k]} ${state.maa[k]} ביום המא״ה, והסף הרשמי ${v}.`;
    }
  }
  return null;
}

/**
 * The game's placement rule: down the player's ranking, the first role that is open to them (official conditions)
 * and whose bar the day score reaches. Returns { id, notes } (notes say why the roles above were skipped).
 */
export function candidateFor(state) {
  const score = dayScore(state);
  const notes = [];
  const order = state.ranking?.length ? state.ranking : ROLES.map((r) => r.id);
  for (const id of order) {
    const r = role(id);
    if (!r) continue;
    const why = closedReason(state, r);
    if (why) {
      notes.push(`${r.name}: ${why}`);
      continue;
    }
    if (score < r.bar) {
      notes.push(`${r.name}: ציון היום ${pct(score)}, מתחת לרף של המשחק (${pct(r.bar)}).`);
      continue;
    }
    return { id, notes };
  }
  return { id: null, notes };
}

/** After failing a follow-up day: air control, if it is open and the day score reaches its bar (game's rule). */
function fallback(state) {
  const r = role('bakara');
  return !closedReason(state, r) && dayScore(state) >= r.bar ? 'bakara' : null;
}

/** Dev only: `?step=followup|simday|medical` on a fresh state plays that track (it would be skipped otherwise). */
function devTrack(game, step, candidate) {
  const { state } = game;
  if (!dev || game.resume?.devStep !== step || state.candidate) return;
  Object.assign(state, { who: candidate === 'sim' ? 'f' : state.who ?? 'f', realist: true, commit: true, candidate, firstCandidate: candidate });
  state.ranking ??= [candidate, 'bakara'];
  state.tests ??= { radar: 0.8, aerial: 0.8, turns: 0.8, callsigns: 0.8, matrices: 0.8, instructions: 0.8, logic: 0.8 };
}

/** End the stage early (outcomes ז): save the step before results so a refresh lands on the answer. */
function endEarly(game, outcome) {
  game.state.outcome = outcome;
  game.save('clearance');
  game.jumpTo('results');
}

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  game.setClock('יום א׳ · סבב חורף', 19 * 60 + 40);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  await ui.fadeIn();
  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  await ui.talk('אני', 'אשכול תעופה? בקרה, מגדלים, סימולטורים… זה נשמע רציני.');
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  const who = await ui.talk('אני', 'רגע, מה הנתונים שלי?', ['אני בת', 'אני בן, בפרופיל 45–64', 'אני בן, בפרופיל קרבי (72 ומעלה)']);
  state.who = ['f', 'm', 'mc'][who];
  const tzav = loadResults('tzav-rishon');
  state.dapar = typeof tzav?.dapar === 'number' ? tzav.dapar : null;
  state.hebrew = typeof tzav?.hebrew === 'number' ? tzav.hebrew : null;
  state.profile = tzav?.profile ?? null;
  state.maa = loadResults('yom-hamaa')?.scores ?? null;
  if (state.who === 'mc') {
    await ui.fact(FACTS.combat.title, FACTS.combat.points);
    const k = await ui.talk('אני', 'אז מה עושים?', ['ממשיכים כאילו אני בפרופיל 45–64 (משחק)', 'הולכים למחשבון צה״ל']);
    if (k === 1) {
      endEarly(game, 'z-combat');
      return;
    }
    state.who = 'm';
    state.playedAs = true;
  }
  if (state.who === 'f') {
    const k = await ui.talk('אני', 'ומה המגמה שלי בבגרות?', ['מגמה ריאלית 5 יח״ל (פיזיקה, כימיה או מחשבים)', 'אין לי מגמה ריאלית ב־5 יח״ל']);
    state.realist = k === 0;
  }
  const rank = await ui.talk('אני', 'ואיך דירגתי את אשכול התעופה בשאלון ההעדפות?', ['ראשון, או גבוה מאוד', 'באמצע', 'לא דירגתי אותו']);
  state.clusterRank = rank;
  if (rank > 0) {
    await ui.fact(FACTS.rankHigh.title, FACTS.rankHigh.points);
    await ui.talk('אני', 'טוב, במשחק ממשיכים.', ['ממשיכים כאילו דירגתי גבוה (משחק)']);
  }
  await ui.fact(FACTS.rounds.title, FACTS.rounds.points);
  if (state.dapar != null) ui.toast(`מהצו הראשון: דפ״ר ${state.dapar}${state.profile ? `, פרופיל ${state.profile}` : ''}. הסף הרשמי: דפ״ר 50 לבקרה, 60 לפקחות ולסימולטור.`, 4400);
  else ui.toast('אין שמירה מהצו הראשון וממיום המא״ה. במשחק ממשיכים בכל זאת.', 3800);
  game.save('invite');
}

async function videos(game) {
  const { ui, state } = game;
  game.setClock(undefined, 20 * 60 + 5);
  await sitAtDesk(game, 'לפתוח את הקישור מהמסרון');
  await roleVideos(game, ROLES);
  await ui.fact(FACTS.sms.title, FACTS.sms.points);
  for (;;) {
    const k = await ui.talk('אני', 'עכשיו השאלון האישי הקצר. כתוב שמילוי השאלון הוא תנאי חובה.', ['למלא עכשיו', 'אחר כך', 'לא למלא']);
    if (k === 0) break;
    if (k === 1) {
      await smsPanel(ui, { from: 'צה״ל · מיון אשכול תעופה', time: 'יום א׳ · 20:40', text: ['תזכורת: מילוי השאלון האישי הוא תנאי חובה להמשך המיון.', '(נוסח של המשחק)'] });
      continue;
    }
    leaveDesk(game);
    endEarly(game, 'z-form');
    return;
  }
  state.form = await formQuestions(game, {
    url: 'https://sorting.idf.il/aviation-cluster/questionnaire',
    title: 'שאלון אישי קצר',
    intro: 'שלוש שאלות. השאלות כאן של המשחק: התוכן של השאלון האמיתי לא פורסם.',
    questions: SHORT_FORM,
    doneText: 'השאלון נשלח. זימון ליום המבחן המקוון יגיע בהמשך.',
  });
  leaveDesk(game);
  await ui.talk('אני', 'עכשיו מחכים לתאריך.');
  game.save('videos');
  await ui.interlude('ארבעה ימים אחר כך. יום ה׳, יום המיון המקוון…', 2000);
}

async function morning(game) {
  const { ui, player, sky, world } = game;
  sky.setTime('day');
  world.setOutside('day');
  game.setClock('יום ה׳ · מיון מקוון', 7 * 60 + 55);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  await ui.fadeIn();
  await ui.talk('אני', 'כ־4 שעות מול המחשב. חדר שקט, תעודת זהות ודפים.');
  await ui.fact(FACTS.home.title, FACTS.home.points);
  await prepareRoom(game);
  await ui.fact(FACTS.camera.title, FACTS.camera.points);
  game.setClock(undefined, 8 * 60 + 20);
  await sitAtDesk(game, 'שב/י ליד המחשב, 08:20');
  game.save('morning');
}

async function identify(game) {
  game.setClock(undefined, 8 * 60 + 24);
  game.ui.setObjective('אימות זהות', 'תעודת זהות מול המצלמה');
  await identityCheck(game);
  game.save('identify');
}

async function bio(game) {
  const { state } = game;
  game.setClock(undefined, 8 * 60 + 30);
  game.ui.setObjective('שאלון ביוגרפי', 'בית ספר ותחביבים');
  state.bio = await formQuestions(game, {
    url: 'https://sorting.idf.il/aviation-cluster/bio',
    title: 'שאלון ביוגרפי',
    intro: 'רשמי: המיון המקוון כולל שאלון ביוגרפי. לפי אתר הכנה הוא נקרא "בית ספר ותחביבים". השאלות כאן של המשחק, ואין תשובה נכונה.',
    questions: BIO,
    doneText: 'השאלון הביוגרפי נשלח.',
  });
  game.save('bio');
}

async function personality(game) {
  const { ui, state } = game;
  game.setClock(undefined, 8 * 60 + 45);
  ui.setObjective('שאלון אישיות', 'היגד אחרי היגד, סולם 1–7');
  await ui.fact(FACTS.personality.title, FACTS.personality.points);
  const q = await scaleQuestionnaire(game, {
    url: 'https://sorting.idf.il/aviation-cluster/personality',
    title: 'שאלון אישיות',
    intro: 'סולם 1–7: 1 בכלל לא מסכים/ה, 7 מסכים/ה מאוד. אין תשובה נכונה, אבל חלק מההיגדים חוזרים בניסוח אחר.',
    statements: STATEMENTS,
    scale: SCALE,
    seconds: 10,
  });
  // The game's own check: the "low point" in the bio questionnaire against statement p7.
  const v = q.answers.p7;
  const b4 = state.bio?.b4;
  let bioC = 0.5;
  if (v != null && b4 != null) {
    const agree = v / (SCALE.length - 1);
    bioC = b4 === 2 ? agree : 1 - agree;
  }
  state.bioConsistency = bioC;
  state.consistency = q.consistency * 0.7 + bioC * 0.3;
  game.save('personality');
}

async function tests(game) {
  const { ui, state } = game;
  game.setClock(undefined, 9 * 60);
  ui.setObjective('המבחנים', 'שבעה פרקים עם זמן');
  await ui.fact(FACTS.tests.title, FACTS.tests.points);
  const r = await runBattery(game, {
    url: 'https://sorting.idf.il/aviation-cluster/tests',
    title: 'מיון אשכול תעופה',
    sub: 'מבצעים, מודיעין והדרכה · מבחנים מקוונים',
    brief: {
      title: 'לפני שמתחילים',
      lines: ['שבעה פרקים, כל אחד מוגבל בזמן: משימות על המסך ושאלות אמריקאיות.', 'בכל פרק אפשר לעשות קודם תרגול קצר.', 'לא כולם מסיימים כל פרק. אם נתקעים, ממשיכים הלאה.'],
    },
    modules: MODULES,
    note: 'השאלות, המפות והתמונות נכתבו בשביל המשחק. הזמנים והכמויות קוצרו.',
    endTitle: 'הפרקים הסתיימו',
    endSub: 'נשאר רק לדרג את התפקידים.',
  });
  state.tests = Object.fromEntries(Object.entries(r.results).map(([k, v]) => [k, v.score]));
  if ((state.tests.radar ?? 0) >= 0.85) unlock('teufa-radar');
  game.setClock(undefined, 12 * 60 + 30);
  game.save('tests');
}

async function ranking(game) {
  const { ui, state } = game;
  game.setClock(undefined, 12 * 60 + 35);
  ui.setObjective('דירוג התפקידים', 'הראשון ברשימה: הכי רוצה');
  await ui.fact(FACTS.ranking.title, FACTS.ranking.points);
  const roles = state.who === 'f' ? ROLES : ROLES.filter((r) => !r.womenOnly);
  const note = state.who === 'f' ? 'לוחצים לפי הסדר: הראשון הוא הכי רוצה.' : 'לוחצים לפי הסדר: הראשון הוא הכי רוצה. מדריכת סימולטור היא לנשים בלבד (רשמי), ולכן היא לא ברשימה.';
  state.ranking = await rankingScreen(game, roles, rankList, note);
  const base = await ui.talk('אני', 'כתוב שבכל שלושת התפקידים השירות בבסיס סגור. זה מתאים לי?', ['כן', 'מעדיף/ה לחזור הביתה כל יום']);
  state.closedBase = base === 0;
  if (base === 1) {
    await ui.talk('אני', '(רשמי: בכל שלושת התפקידים השירות בבסיס סגור. זה לא משנה את הציון במשחק.)');
    const go = await ui.talk('אני', 'אז מה עושים?', ['ממשיכים במיון בכל זאת', 'יוצאים מהמיון']);
    if (go === 1) {
      leaveDesk(game);
      endEarly(game, 'z-exit');
      return;
    }
  }
  if (state.who === 'f' && state.ranking.some((id) => role(id)?.commit)) {
    await ui.fact(FACTS.commit.title, FACTS.commit.points);
    const c = await ui.talk('אני', 'בפקחות טיסה ובהדרכת סימולטור מתחייבים לפי "דין אישה כדין גבר". מתחייבת?', ['כן, מתחייבת', 'לא']);
    state.commit = c === 0;
  }
  leaveDesk(game);
  game.setClock(undefined, 12 * 60 + 50);
  await ui.talk('אני', 'ארבע שעות. אני עדיין רואה נקודות על מסך כהה.');
  game.save('ranking');
}

async function waitStep(game) {
  const { ui, state, sky, world, player } = game;
  await ui.interlude('כמה שבועות אחר כך…', 2000);
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית · כמה שבועות אחרי', 16 * 60 + 10);
  await phone(game, 'הגיעה הודעה מיחידת מיטב');
  const c = candidateFor(state);
  state.candidate = c.id;
  state.notes = c.notes;
  state.firstCandidate = c.id;
  const r = role(c.id);
  let lines;
  if (!r) lines = ['תוצאות מיון אשכול התעופה: לא נמצאת מתאים/ה לתפקידי האשכול שדירגת.', 'השיבוץ ימשיך לפי שאלון ההעדפות ונתוני יום המא״ה.'];
  else if (c.id === 'bakara') lines = [`נמצאת מתאים/ה לתפקיד ${r.name}.`, 'השיבוץ על תנאי סיווג ביטחוני. בהמשך יתקיים תחקיר ביטחוני.'];
  else lines = [`נמצאת מתאים/ה להמשך המיון לתפקיד ${r.name}.`, 'פרטים יימסרו בשיחה.'];
  await smsPanel(ui, { from: 'יחידת מיטב', time: 'הודעה · 16:10', text: [...lines, '(נוסח של המשחק. איך מגיעה ההודעה האמיתית לא פורסם.)'] });
  await ui.fact(FACTS.results.title, FACTS.results.points);
  if (c.id === 'pakach' || c.id === 'sim') {
    fx.ring?.();
    await ui.talk('📞', 'שיחה נכנסת…');
    await ui.talk(
      'מיון אשכול תעופה',
      c.id === 'pakach'
        ? 'שלום, לגבי מיון ההמשך לפקחות טיסה: הוא בעוד שלושה ימים, פרונטלי. מבחנים ושאלונים ממוחשבים, ואחר כך בדיקות רפואיות.'
        : 'שלום, לגבי הדרכת סימולטור: בעוד שלושה ימים יש מבחנים קוגניטיביים. מי שעוברת מוזמנת ליום מיון נוסף.',
    );
    await ui.talk('אני', 'שלושה ימים. התראה קצרה.');
    await ui.fact(FACTS.stage3.title, FACTS.stage3.points);
  } else if (c.id === 'bakara') await ui.fact(FACTS.bakara.title, FACTS.bakara.points);
  game.save('wait');
}

async function followup(game) {
  const { ui, state } = game;
  devTrack(game, 'followup', 'pakach');
  if (state.candidate !== 'pakach') return;
  await ui.interlude('שלושה ימים אחר כך. 06:40…', 1800);
  game.setClock('מיון המשך · פקחות טיסה', 6 * 60 + 40);
  await leaveHome(game, 'יוצאים לבסיס');
  game.setClock(undefined, 8 * 60 + 30);
  await roomScene(game, { place: 'מיון המשך · חדר מחשבים בבסיס · 08:30', bg: 'kh-corridor', who: { ...PEOPLE.host } }, async (api) => {
    await api.say('בוקר טוב. זה מיון ההמשך לפקחות טיסה. היום מבחנים ושאלונים ממוחשבים, כל אחד מול עמדה.');
    await api.say('נתחיל במשימת מגדל. אחריה שאלה קצרה.');
  });
  await ui.fact(FACTS.pakach.title, FACTS.pakach.points);
  const tower = await towerTask(game);
  state.tower = tower.score;
  const answer = await roomScene(game, { place: 'מיון המשך · חדר ריאיון · 11:10', bg: 'kh-interview', who: { ...PEOPLE.officer } }, async (api) => {
    await api.say('שלום. שאלה אחת לפני שמסיימים.');
    const item = INTERVIEW.role.pakach;
    const order = shuffle(item.choices);
    if (dev) window.__testAnswer = item.choices[0].text;
    const k = await api.ask(item.q, order.map((c) => c.text));
    if (dev) window.__testAnswer = null;
    await api.say('תודה. התשובות יגיעו בהמשך.');
    return order[k].score;
  });
  state.followInterview = answer;
  state.followScore = state.tower * 0.75 + ((answer + 1) / 3) * 0.25;
  state.followPassed = state.followScore >= FOLLOW_BAR;
  if (!state.followPassed) {
    state.fellFrom = 'pakach';
    state.candidate = fallback(state);
  }
  game.save('followup');
}

async function simday(game) {
  const { ui, state } = game;
  devTrack(game, 'simday', 'sim');
  if (state.candidate !== 'sim') return;
  await ui.interlude('שלושה ימים אחר כך…', 1800);
  game.setClock('הדרכת סימולטור · מבחנים קוגניטיביים', 9 * 60);
  await ui.fact(FACTS.sim.title, FACTS.sim.points);
  await sitAtDesk(game, 'המבחנים הקוגניטיביים');
  const cog = await runBattery(game, {
    url: 'https://sorting.idf.il/aviation-cluster/simulator',
    title: 'מבחנים קוגניטיביים',
    sub: 'הדרכת סימולטור',
    brief: {
      title: 'מבחנים קוגניטיביים',
      lines: ['רשמי: אחרי המיון המקוון יש "מבחנים קוגניטיביים". איפה ואיך לא פורסם. במשחק הם מהבית.', 'שני פרקים, קשים יותר מהיום המקוון.'],
    },
    modules: HARD_MODULES,
    note: 'השאלות של המשחק.',
    endTitle: 'המבחנים נשלחו',
    endSub: 'התשובה תגיע בהמשך.',
    login: false,
  });
  leaveDesk(game);
  state.cog = mean(Object.values(cog.results).map((x) => x.score));
  if (state.cog < COG_BAR) {
    state.fellFrom = 'sim';
    state.fellAt = 'cog';
    state.candidate = fallback(state);
    await ui.talk('אני', 'המבחנים האלה היו קשים. נראה מה יגידו.');
    game.save('simday');
    return;
  }
  await ui.interlude('שבוע אחר כך: יום המיון הנוסף…', 1800);
  game.setClock('הדרכת סימולטור · יום מיון נוסף', 7 * 60 + 10);
  await leaveHome(game, 'יוצאים ליום המיון הנוסף');
  game.setClock(undefined, 8 * 60 + 30);
  await roomScene(game, { place: 'יום מיון נוסף · 08:30', bg: 'kh-corridor', who: { ...PEOPLE.instructor } }, async (api) => {
    await api.say('בוקר טוב. היום סימולציה אישית, סימולציה קבוצתית וריאיון.');
    await api.say('תתחילי בעמדת המדריכה. חניך בסימולטור, ואת מדריכה אותו.');
  });
  state.simIndiv = await simConsole(game, SIM_MOMENTS);
  const groupSum = await roomScene(game, { place: 'סימולציה קבוצתית · 10:30', bg: 'kh-interview', who: { ...PEOPLE.candidates } }, async (api) => {
    await api.say('המשימה: לתכנן יחד תרגיל סימולטור לחניכים בשבוע השני. יש לכן ארבע דקות.', PEOPLE.instructor.name);
    let sum = 0;
    for (const item of GROUP_SIM) {
      const order = shuffle(item.choices);
      if (dev) window.__testAnswer = item.choices[0].text;
      const k = await api.ask(item.q, order.map((c) => c.text), 'הקבוצה');
      sum += order[k].score;
    }
    if (dev) window.__testAnswer = null;
    await api.say('הזמן נגמר. תודה, בנות.', PEOPLE.instructor.name);
    return sum;
  });
  state.simGroup = (groupSum + GROUP_SIM.length) / (GROUP_SIM.length * 3);
  const talkSum = await roomScene(game, { place: 'ריאיון · 12:15', bg: 'kh-interview', who: { ...PEOPLE.officer } }, async (api) => {
    await api.say('שלום. כמה שאלות, ואז סיימנו להיום.');
    let sum = 0;
    for (const item of [INTERVIEW.role.sim, INTERVIEW.quick, INTERVIEW.why]) {
      const order = shuffle(item.choices);
      if (dev) window.__testAnswer = item.choices[0].text;
      const k = await api.ask(item.q, order.map((c) => c.text));
      sum += order[k].score;
    }
    if (dev) window.__testAnswer = null;
    await api.say('תודה. התשובה תגיע בהמשך.');
    return sum;
  });
  state.simInterview = (talkSum + 3) / 9;
  state.simScore = state.simIndiv * 0.4 + state.simGroup * 0.3 + state.simInterview * 0.3;
  state.simPassed = state.simScore >= SIM_BAR;
  if (!state.simPassed) {
    state.fellFrom = 'sim';
    state.fellAt = 'day';
    state.candidate = fallback(state);
  }
  game.save('simday');
}

async function medical(game) {
  const { ui, state } = game;
  devTrack(game, 'medical', 'pakach');
  if (state.candidate !== 'pakach' || state.fellFrom) return;
  await ui.interlude('שבוע אחר כך: בדיקות ירפ״א…', 1800);
  game.setClock('ירפ״א', 9 * 60);
  await roomScene(game, { place: 'ירפ״א · 09:00', bg: 'kh-small-room', who: { ...PEOPLE.medic } }, async (api) => {
    await api.say('בוקר טוב. היום שלוש בדיקות: כללית, ראייה ונשימה.');
    await api.say('גובה, משקל, לחץ דם… הכול נרשם.');
    api.setScene('ירפ״א · בדיקת ראייה · 09:20', { ...PEOPLE.doctor });
    const v = await api.ask('תקרא/י בבקשה את השורה הרביעית בלוח.', ['"ה פ ל ט ב"', 'רגע, אפשר להתקרב?']);
    await api.say(v === 0 ? 'מצוין.' : 'לא מתקרבים, אבל זה בסדר. ננסה את השורה השלישית… יופי.');
    await api.say('עכשיו נשימה: שואפים עמוק, ונושפים לתוך המכשיר הכי חזק והכי ארוך שאפשר.');
    await api.ask('המכשיר מוכן.', ['נושף/ת עד הסוף']);
    await api.say('יפה. סיימנו. התוצאות עוברות לתיק.');
  });
  await ui.fact(FACTS.yarpa.title, FACTS.yarpa.points);
  game.save('medical');
}

async function clearance(game) {
  const { ui, state } = game;
  if (!state.candidate) return;
  await ui.interlude('כמה ימים אחר כך: תחקיר ביטחוני…', 1800);
  game.setClock('תחקיר ביטחוני', 10 * 60);
  state.honest = await roomScene(game, { place: 'תחקיר ביטחוני · 10:00', bg: 'kh-small-room', who: { ...PEOPLE.security } }, async (api) => {
    await api.say('שלום. זה תחקיר ביטחוני לצורך סיווג. נעבור על מה שמילאת בשאלונים.');
    const k = await api.ask('התחקיר הוא על השאלונים שמילאת. עונים על הכול, במלואו?', ['כן, גם על פרטים לא נעימים', 'משמיט/ה פרט אחד שנראה לי לא חשוב']);
    await api.say(k === 0 ? 'תודה. זה בדיוק מה שצריך.' : 'בסדר. נבדוק את מה שמסרת.');
    return k === 0;
  });
  await ui.fact(FACTS.clearance.title, FACTS.clearance.points);
  game.save('clearance');
}

/** Which ending (the letters of the report's spec: א–ז). */
export function outcomeOf(state) {
  if (state.outcome?.startsWith('z-')) return 'z';
  if (!state.candidate) return 'e';
  if (state.honest === false) return 'v';
  if (state.fellFrom) return 'd';
  return { bakara: 'a', pakach: 'b', sim: 'c' }[state.candidate] ?? 'e';
}

function ending(state) {
  const code = outcomeOf(state);
  const score = dayScore(state);
  const r = role(state.candidate);
  const notFirst = r && state.ranking?.[0] && state.ranking[0] !== state.candidate && !state.fellFrom;
  const skip = notFirst ? 'זה לא התפקיד הראשון שדירגת: במשחק עוברים לתפקיד הבא בדירוג שהתנאים והציון מגיעים אליו.' : null;
  switch (code) {
    case 'a':
      return { code, skip, placed: true, headline: 'נמצאת מתאים/ה: מש״ק/ית בקרה אווירית', detail: ['השיבוץ על תנאי סיווג ביטחוני, והסיווג עבר.', 'בבקרה אין מיון המשך (רשמי). טירונות 02 ו־10 שבועות בבית הספר לבקרה ופיקוח בעובדה.', skip, ...(notFirst ? state.notes ?? [] : [])] };
    case 'b':
      return { code, skip, placed: true, headline: 'נמצאת מתאים/ה: פקח/ית טיסה', detail: ['עברת את מיון ההמשך ואת בדיקות הירפ״א, והסיווג עבר.', '9 שבועות בבית הספר לבקרה ופיקוח בעובדה, ושירות במגדלי הפיקוח (רשמי).', skip, ...(notFirst ? state.notes ?? [] : [])] };
    case 'c':
      return { code, skip, placed: true, headline: 'נמצאת מתאימה: מדריכת סימולטור', detail: ['עברת את המבחנים הקוגניטיביים ואת יום המיון הנוסף, והסיווג עבר.', '6 שבועות בבית הספר לטיסה בחצרים (רשמי).', skip, ...(notFirst ? state.notes ?? [] : [])] };
    case 'd': {
      const why =
        state.fellFrom === 'pakach'
          ? `מיון ההמשך לפקחות טיסה לא הגיע לרף של המשחק (${pct(state.followScore)}, הרף 60%).`
          : state.fellAt === 'cog'
            ? `המבחנים הקוגניטיביים לא הגיעו לרף של המשחק (${pct(state.cog)}, הרף 55%).`
            : `יום המיון הנוסף לא הגיע לרף של המשחק (${pct(state.simScore)}, הרף 60%).`;
      return { code, placed: true, headline: 'לא לתפקיד שדירגת. נמצאת מתאים/ה לבקרה אווירית', detail: [why, 'ציון היום המקוון מגיע לרף הבקרה, ולכן במשחק עוברים לבקרה. זה כלל של המשחק: רשמית (2022) כתוב רק שהאיתור והשיבוץ הם לפי הנתונים, ההעדפות ושיקולי הצבא. מה קורה במציאות אחרי שלא עוברים מיון המשך לא פורסם.'] };
    }
    case 'v':
      return { code, placed: false, headline: 'השיבוץ על תנאי לא הושלם', detail: ['השיבוץ היה על תנאי סיווג. הסיווג לא הושלם, כי השמטת פרט בתחקיר.', 'מה קורה במציאות כשהסיווג לא עובר לא פורסם. זו תוצאה של המשחק.'] };
    case 'z':
      if (state.outcome === 'z-form') return { code, placed: false, headline: 'לא השלמת את השאלון האישי', detail: ['רשמי (2022): "מילוי השאלון הוא תנאי חובה". לכן במשחק, בלי השאלון לא ממשיכים למיון.'] };
      if (state.outcome === 'z-combat') return { code, placed: false, headline: 'לא ממשיכים למיון אשכול התעופה', detail: ['רשמי: בבקרה ובפקחות הדרישה לגברים היא פרופיל 45–64, ומדריכת סימולטור לנשים בלבד.', 'במחשבון אפשר לראות מה פתוח לנתונים שלך.'] };
      return { code, placed: false, headline: 'יצאת מהמיון', detail: ['בכל שלושת התפקידים השירות בבסיס סגור (רשמי).', 'במשחק: השיבוץ ממשיך לפי שאלון ההעדפות ונתוני יום המא״ה.'] };
    default: {
      const fell = state.fellFrom ? (state.fellFrom === 'pakach' ? 'מיון ההמשך לפקחות לא הגיע לרף של המשחק, והבקרה לא הייתה פתוחה או שציון היום לא הגיע לרף שלה.' : 'שלב ההמשך של הדרכת הסימולטור לא הגיע לרף של המשחק, והבקרה לא הייתה פתוחה או שציון היום לא הגיע לרף שלה.') : null;
      const low = score < role('bakara').bar ? `ציון היום ${pct(score)}, מתחת לרף הבקרה של המשחק (50%).` : null;
      return { code, placed: false, headline: 'לא נמצאת מתאים/ה לאשכול התעופה', detail: [fell, low, ...(state.notes ?? []).filter((n) => !low || !n.includes('ציון היום')), 'במשחק: השיבוץ ממשיך לפי שאלון ההעדפות ונתוני יום המא״ה.'] };
    }
  }
}

const LETTERS = { a: 'א', b: 'ב', c: 'ג', d: 'ד', e: 'ה', v: 'ו', z: 'ז' };

async function results(game) {
  const { ui, state, sky, world, player } = game;
  await ui.interlude(state.outcome ? 'כמה ימים אחר כך…' : 'כמה שבועות אחר כך…', 1600);
  sky.setTime('day');
  world.setOutside('day');
  game.world.setScreen?.('idle');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית', 17 * 60 + 5);
  ui.setObjective('התשובה הגיעה', 'מיון אשכול תעופה');
  const end = ending(state);
  const placedRole = end.code === 'd' ? 'bakara' : end.placed ? state.candidate : null;
  const r = role(placedRole);
  const score = dayScore(state);
  saveResults('teufa', { outcome: end.code, headline: end.headline, role: placedRole, score: Math.round(score * 100) });
  unlock('teufa-done');
  if (end.placed) unlock('teufa-placed');
  game.save('results');

  const lines = [];
  if (state.tests) lines.push(['מבחנים', Object.entries(state.tests).map(([k, v]) => `${NAMES[k] ?? k} ${pct(v)}`).join(' · ')]);
  if (state.tests) lines.push(['ציון היום (של המשחק)', pct(score)]);
  if (state.consistency != null) lines.push(['עקביות בשאלונים', pct(state.consistency)]);
  if (state.ranking?.length) lines.push(['הדירוג שלך', state.ranking.map((id, i) => `${i + 1}. ${role(id)?.short}`).join(' · ')]);
  if (state.tower != null) lines.push(['מיון ההמשך', `${pct(state.followScore)} (מגדל ${pct(state.tower)}, ריאיון ${state.followInterview > 0 ? '+' : ''}${state.followInterview})`]);
  if (state.cog != null) lines.push(['מבחנים קוגניטיביים', pct(state.cog)]);
  if (state.simScore != null) lines.push(['יום המיון הנוסף', `${pct(state.simScore)} (אישית ${pct(state.simIndiv)}, קבוצתית ${pct(state.simGroup)}, ריאיון ${pct(state.simInterview)})`]);
  if (state.honest != null) lines.push(['תחקיר ביטחוני', state.honest ? 'ענית על הכול' : 'השמטת פרט']);

  await answerPhone(ui, {
    from: end.code === 'z' ? 'צה״ל · מיונים' : 'יחידת מיטב',
    time: `תוצאה ${LETTERS[end.code]} · 17:05`,
    headline: end.headline,
    detail: end.detail.filter(Boolean),
    lines,
    note: 'ציון היום, הרפים (בקרה 50%, פקחות וסימולטור 62%), משימות ההמשך, השקלול וכלל השיבוץ הם של המשחק. ספי הדפ״ר, העברית והמא״ה רשמיים (נבדקים רק אם יש שמירה).',
    buttons: [{ id: 'next', label: 'המשך' }],
  });

  if (r) {
    await ui.fact(`ההכשרה: ${r.name}`, [`רשמי (דף התפקיד, נקרא 12.12.2026): ${r.course}.`, `רשמי: שירות ב${r.service}.`]);
    if (r.id !== 'sim') await ui.fact(FACTS.school.title, FACTS.school.points);
    await ui.fact(FACTS.conference.title, FACTS.conference.points);
  } else if (end.code === 'v') await ui.fact(FACTS.clearance.title, FACTS.clearance.points);
  else if (end.code === 'z' && state.outcome === 'z-combat') await ui.fact(FACTS.combat.title, FACTS.combat.points);

  const next = r
    ? ['לפני הגיוס: כנס מקוון עם קצינים וחיילים מהתפקיד (רשמי, 2022).', 'אפשר לנסות שוב ולראות את המסלולים האחרים: בקרה, פקחות או סימולטור.']
    : ['אפשר לנסות שוב, או לבדוק במחשבון אילו תפקידים פתוחים לנתונים שלך.', 'בשלב הזה שלושה מסלולים: בקרה (מבחן אחד ולחכות), פקחות (מיון המשך ובדיקות) וסימולטור (יום מיון נוסף).'];
  // Placed in a role that was not the first one ranked: the end panel says so (the phone has the full list).
  const why = end.skip ? [end.detail[0], end.skip] : end.detail.filter(Boolean).slice(0, 2);
  const choice = await endPanel(ui, {
    eyebrow: `סוף השלב · תוצאה ${LETTERS[end.code]}`,
    title: end.headline,
    why,
    lines: next,
    buttons: [
      { id: 'calc', label: 'למחשבון צה״ל' },
      { id: 'again', label: 'לנסות שוב', secondary: true },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, videos, morning, identify, bio, personality, tests, ranking, wait: waitStep, followup, simday, medical, clearance, results };
