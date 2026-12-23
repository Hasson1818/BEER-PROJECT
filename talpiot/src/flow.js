import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { SECURITY } from '../../klal-haman/src/content.js';
import {
  FACTS,
  ROUTE,
  SMS_LOCATED,
  SMS_EARLY,
  SMS_TESTDAY,
  SMS_WORKSHOP,
  EARLY_STATEMENTS,
  WS_STATEMENTS,
  SCALE,
  GUARD,
  PROCTOR,
  PEER,
  PEER2,
  MODERATOR,
  PSYCHOLOGIST,
  EVALUATOR,
  INVESTIGATOR,
  AIRBASE_GUARD,
  CORRIDOR,
  PHENOMENA,
  EGG_TASK,
  DISCUSSION,
  DISCUSSION_MAX,
  PSYCH_Q,
  OFFICER,
  WEIGHTS,
  COMMITTEE_BAR,
} from './content.js';
import { runEarlyMath, runTalpiotTests } from './tests.js';
import { introScreen, phaseCard, trendsForm, requestForm, waitingPhone, tensionMeter, chainTask, brainstorm, committeeScreen, signingScreen } from './screens.js';

// מיון תלפיות (report "מיוני תלפיות 2026", 12.12.2026):
//   located (the SMS after the first order; or not located) → request (the exceptional request, only if not located)
//   → trends (the online questionnaire) → early (the early stage) → testday (stage A: math, physics or logic)
//   → waiting (weeks on the phone) → workshop1 (the corridor, explain-the-phenomenon, a personal questionnaire)
//   → workshop2 (as many uses as possible, the discussion where you were wrong) → psych (only some)
//   → officer (the freeze starts) → security (an Air Force base) → committee (without you) → signing → results.

export const STEPS = ['located', 'request', 'trends', 'early', 'testday', 'waiting', 'workshop1', 'workshop2', 'psych', 'officer', 'security', 'committee', 'signing', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(clamp01(v) * 100)}%`);

// The game's own pass lines (none of them is published).
const PASS = { test: 0.5, workshop: 0.5, officer: 0.5 };
const FROM = 'מדור המיון · תכנית תלפיות';

/** Jump to `step`, saving the one before it so a refresh resumes there. */
function goTo(game, step) {
  game.save(STEPS[STEPS.indexOf(step) - 1]);
  game.jumpTo(step);
}

/** Back in the bedroom (after a day out). */
function home(game, label, minutes, time = 'day') {
  const { sky, world, player } = game;
  sky.setTime(time);
  world.setOutside(time);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** The group axes from tasks 3 and 4, each 0..1 (the game's own scoring). */
export function groupScores(state) {
  const s = state.storm ?? { listen: 0, influence: 0 };
  const d = state.disc ?? { listen: 0, infl: 0, rec: 0 };
  const listening = 0.4 * s.listen + 0.6 * clamp01(d.listen / DISCUSSION_MAX.listen);
  const influence = 0.4 * s.influence + 0.6 * clamp01(d.infl / DISCUSSION_MAX.infl);
  const recovery = clamp01((d.rec + 1) / (DISCUSSION_MAX.rec + 1));
  return { listening, influence, recovery, group: (listening + influence + recovery) / 3 };
}

/** The parts the committee weighs (the game's own). */
export function committeeParts(state) {
  const g = groupScores(state);
  const talk = state.psychInvited && state.psych != null ? 0.5 * state.psych + 0.5 * (state.officer ?? 0) : state.officer ?? 0;
  const honesty = mean([state.earlyConsistency ?? 0.5, state.wsConsistency ?? 0.5, ...(state.psychInvited && state.psychCons != null ? [(state.psychCons + 1) / 2] : [])]);
  return { test: state.test ?? 0, theory: state.theory ?? 0, group: g.group, talk, honesty };
}

// ---------- 0. Located (or not) ----------

async function located(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('אוקטובר · י״ב', 19 * 60 + 35);
  await introScreen(game);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'כיתה י״ב, אוקטובר. הצו הראשון כבר מאחוריי. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  const tzav = loadResults('tzav-rishon');
  if (tzav?.profile != null && tzav?.dapar != null) await ui.talk('אני', `בצו הראשון שלי במשחק יצאו פרופיל ${tzav.profile} ודפ״ר ${tzav.dapar}.`);
  const k = await ui.talk('אני', 'ומה הנתונים שלי מהצו הראשון?', [
    'פרופיל 72 ומעלה, דפ״ר 90 ומעלה, 5 יח״ל מתמטיקה',
    'פרופיל 72 ומעלה, אבל דפ״ר מתחת ל־90 או פחות מ־5 יח״ל מתמטיקה',
    'פרופיל מתחת ל־72',
  ]);
  state.data = ['top', 'below', 'low'][k];
  state.located = k === 0;
  const tayis = loadResults('gibbush-tayis');
  if (tayis && !String(tayis.outcome ?? '').startsWith('עברת')) {
    await ui.talk('אני', 'רגע. בגיבוש הטיס במשחק לא עברתי. זה משנה משהו?');
    await ui.fact(FACTS.overlap.title, FACTS.overlap.points);
  }
  if (state.located) {
    await phone(game);
    await smsPanel(ui, SMS_LOCATED);
    await ui.talk('אני', 'לא נרשמתי לשום דבר. פשוט… אותרתי.');
    await ui.fact(FACTS.located.title, FACTS.located.points);
    await ui.fact(FACTS.bar.title, FACTS.bar.points);
    goTo(game, 'trends');
    return;
  }
  await ui.interlude('נובמבר. בשכבה מדברים על הודעה ממדור המיון של תלפיות…', 1800);
  game.setClock('נובמבר · י״ב', 20 * 60 + 10);
  await ui.talk('אני', 'לי לא הגיעה שום הודעה. כנראה לא אותרתי.');
  await ui.fact(FACTS.located.title, FACTS.located.points);
  await ui.fact(FACTS.bar.title, FACTS.bar.points);
  game.save('located');
}

// ---------- 0b. The exceptional request ----------

async function request(game) {
  const { ui, state } = game;
  const low = state.data === 'low';
  await ui.fact(FACTS.request.title, FACTS.request.points);
  const k = await ui.talk('אני', 'לפי האתר הרשמי, מי שמתחת לסף יכול להגיש בקשה חריגה. מגיש/ה?', ['כן, מגיש/ה בקשה חריגה', 'לא. ממשיך/ה במיונים הרגילים']);
  if (k === 1) {
    state.requested = false;
    state.outcome = 'not-located';
    goTo(game, 'results');
    return;
  }
  await sitAtDesk(game, 'שב/י ליד המחשב: הבקשה החריגה');
  const r = await requestForm(game, { lowProfile: low });
  leaveDesk(game);
  state.requested = true;
  state.request = r;
  state.physics = r.physics;
  // The game's own approval rule: 5 units of math and a recommendation; below profile 72 also the medical approval.
  state.approved = r.math5 && r.recs && (!low || r.medical);
  await ui.interlude('כמה שבועות אחר כך…', 1600);
  home(game, 'דצמבר · י״ב', 16 * 60 + 30);
  await phone(game, 'הודעה ממדור המיון');
  if (!state.approved) {
    await smsPanel(ui, { from: FROM, time: 'דצמבר · 16:30', text: ['בקשתך החריגה נבחנה.', 'לצערנו היא לא אושרה.'] });
    state.outcome = 'not-located';
    goTo(game, 'results');
    return;
  }
  await smsPanel(ui, { from: FROM, time: 'דצמבר · 16:30', text: ['בקשתך החריגה אושרה.', 'זומנת ליום מבחנים, שלב א׳ במיון תלפיות.', 'יום ה׳, 08:30. יש להביא תעודה מזהה.'] });
  state.located = true;
  state.viaRequest = true;
  await ui.talk('אני', 'אושר! לפי האתר הרשמי, מי שבקשתו אושרה מוזמן ישר ליום המבחנים.');
  goTo(game, 'testday');
}

// ---------- 1. The trends questionnaire ----------

async function trends(game) {
  const { ui, state } = game;
  game.setClock('אוקטובר · י״ב', 20 * 60);
  await sitAtDesk(game, 'שב/י ליד המחשב: שאלון המגמות');
  await ui.fact(FACTS.trends.title, FACTS.trends.points);
  const r = await trendsForm(game);
  leaveDesk(game);
  state.majors = r.majors;
  state.achievements = r.achievements;
  state.physics = r.majors.includes('physics');
  await ui.talk('אני', state.physics ? 'סימנתי פיזיקה. אז ביום המבחנים יהיה לי פרק פיזיקה.' : 'לא סימנתי פיזיקה. לפי אתרי הכנה, אקבל במקומה לוגיקה ואינטואיציה פיזיקלית.');
  game.save('trends');
}

// ---------- 2. The early stage ----------

async function early(game) {
  const { ui, state } = game;
  await ui.interlude('כמה שבועות אחר כך…', 1500);
  home(game, 'נובמבר · י״ב', 17 * 60 + 5);
  await phone(game, 'הודעה ממדור המיון');
  await smsPanel(ui, SMS_EARLY);
  await ui.fact(FACTS.early.title, FACTS.early.points);
  await ui.interlude('שבועיים אחר כך. השלב המקדים…', 1500);
  game.setClock('נובמבר · י״ב', 16 * 60);
  await sitAtDesk(game, 'שב/י ליד המחשב: השלב המקדים');
  const m = await runEarlyMath(game);
  state.earlyMath = m.results.math?.score ?? 0;
  const q = await scaleQuestionnaire(game, {
    url: 'https://sorting.idf.il/talpiot/early/personal',
    title: 'שאלון אישי קצר',
    intro: 'לפי אתרי הכנה: מבחני אישיות קצרים, "לא שאלון 300 השאלות". כאן 8 היגדים, וחלק מהם חוזרים בניסוח אחר. אין תשובה נכונה.',
    statements: EARLY_STATEMENTS,
    scale: SCALE,
  });
  state.earlyConsistency = q.consistency;
  leaveDesk(game);
  // The game's own bar: only a (nearly) empty math score stops you here.
  if (state.earlyMath === 0) {
    await ui.interlude('שבוע אחר כך…', 1400);
    await phone(game, 'הודעה ממדור המיון');
    await smsPanel(ui, { from: FROM, time: 'דצמבר · 15:10', text: ['תודה על השתתפותך בשלב המקדים.', 'לצערנו לא נמצאת מתאים/ה להמשך המיון.'] });
    state.outcome = 'early';
    goTo(game, 'results');
    return;
  }
  game.save('early');
}

// ---------- 3. The test day (stage A) ----------

async function testday(game) {
  const { ui, state } = game;
  if (!state.viaRequest) {
    await ui.interlude('כשבוע אחר כך…', 1300);
    home(game, 'דצמבר · י״ב', 16 * 60 + 30);
    await phone(game, 'הודעה ממדור המיון');
    await smsPanel(ui, SMS_TESTDAY);
  }
  await phaseCard(game, {
    now: 'testday',
    title: 'יום המבחנים (שלב א׳)',
    lines: ['לפי אתרי הכנה: מבחנים ממוחשבים במתמטיקה ובפיזיקה ברמת 5 יח״ל, מאוגוסט ועד אמצע דצמבר.', 'לפי אתר הכנה: השלב הזה לא מקפיא מיונים אחרים.'],
  });
  await ui.fact(FACTS.testday.title, FACTS.testday.points);
  home(game, 'דצמבר · יום ה׳', 7 * 60 + 15);
  await leaveHome(game);
  game.setClock(undefined, 8 * 60 + 20);
  await roomScene(game, { place: 'אולם מחשבים · כניסה · 08:20 (אופייני)', bg: 'kh-entrance', who: GUARD }, async (api) => {
    await api.say('בוקר טוב. יום המבחנים של תלפיות? תעודה, בבקשה. הטלפונים כבויים בתיק.');
    api.setScene('אולם המחשבים · 08:30 (אופייני: המקום לא פורסם)', PROCTOR, 'kh-corridor');
    await api.say('שבו ליד מחשב פנוי. לפני שמתחילים: השלב הזה לא מקפיא מיונים אחרים. מי שלא ממשיך, ממשיך לשאר המיונים כרגיל. (לפי אתר הכנה.)');
    const c = await api.ask('שאלות?', ['"אפשר מחשבון?"', '"כמה זמן יש?"', '(אין שאלות)']);
    if (c === 0) await api.say('לא. דף טיוטה מותר. (אין מחשבון: כלל של המשחק.)');
    if (c === 1) await api.say('שני פרקים, שלוש דקות לכל אחד. (הזמנים של המשחק.)');
  });
  game.setClock(undefined, 8 * 60 + 35);
  const r = await runTalpiotTests(game, { physics: Boolean(state.physics) });
  state.testMath = r.results.math?.score ?? 0;
  state.testSci = r.results.sci?.score ?? 0;
  state.test = (state.testMath + state.testSci) / 2;
  game.setClock(undefined, 9 * 60 + 40);
  game.save('testday');
}

// ---------- 4. Waiting for the answer ----------

async function waiting(game) {
  const { ui, state } = game;
  home(game, 'דצמבר · בבית', 17 * 60);
  await ui.talk('אני', 'זהו. עכשיו רק לחכות. אין ציון, אין כלום.');
  state.passedTest = (state.test ?? 0) >= PASS.test;
  await waitingPhone(game, {
    title: 'מחכים לתשובה מיום המבחנים',
    weeks: 2,
    fact: 'ידעת? לפי ויקיפדיה האנגלית (16.10.2026), כ־300 מועמדים מגיעים לסדרת היומיים. זמן ההמתנה כאן של המשחק.',
    sms: state.passedTest ? SMS_WORKSHOP : { from: FROM, text: ['תודה על השתתפותך ביום המבחנים.', 'לצערנו לא נמצאת מתאים/ה להמשך מיון תלפיות.'] },
  });
  await ui.fact(FACTS.funnel.title, FACTS.funnel.points);
  if (!state.passedTest) {
    state.outcome = 'testday';
    goTo(game, 'results');
    return;
  }
  game.save('waiting');
}

// ---------- 5. The workshop, day 1 ----------

async function workshop1(game) {
  const { ui, state } = game;
  await phaseCard(game, {
    now: 'workshop',
    title: 'הסדנה (שלב ב׳): יומיים',
    lines: ['לפי אתר הכנה וויקיפדיה: דצמבר–ינואר. מבחנים עיוניים, משימות קבוצתיות ושאלונים אישיים.', 'לפי אתר הכנה: עדיין לא מקפיא מיונים אחרים.'],
  });
  await ui.fact(FACTS.workshop.title, FACTS.workshop.points);
  home(game, 'ינואר · יום א׳', 7 * 60 + 5, 'night');
  await leaveHome(game);
  game.setClock(undefined, 7 * 60 + 50);
  let tension = 0.85;
  await roomScene(game, { place: 'מסדרון · בוקר הסדנה · 07:50 (אופייני)', bg: 'kh-corridor', who: PEER }, async (api) => {
    const meter = tensionMeter();
    meter.set(tension);
    await api.say('מסדרון ארוך, כיסאות פלסטיק וקר. עוד כעשרים מועמדים מחכים שיקראו להם.', '');
    for (const line of CORRIDOR) {
      api.setScene('מסדרון · בוקר הסדנה (אופייני)', line.from === PEER2.name ? PEER2 : PEER);
      const order = shuffle(line.choices);
      const k = await api.ask(line.say, order.map((c) => c.text), line.from);
      tension = clamp01(tension - order[k].calm);
      meter.set(tension);
    }
    api.setScene('מסדרון · 08:20', MODERATOR);
    await api.say('"בוקר טוב. מתחילים במשימה עיונית, כל אחד לבד. אחר כך שאלון קצר."');
  });
  state.tension = tension;
  await ui.fact(FACTS.corridor.title, FACTS.corridor.points);
  // The game's own rule: the calmer you are, the more time you get per phenomenon.
  const seconds = Math.round(50 + 40 * (1 - tension));
  const c = await chainTask(game, { items: shuffle(PHENOMENA).slice(0, 3), seconds });
  state.theory = c.score;
  const q = await scaleQuestionnaire(game, {
    url: 'https://sorting.idf.il/talpiot/sadna/personal',
    title: 'שאלון אישי',
    intro: 'לפי אתרי הכנה: בסדנה יש גם שאלונים אישיים. כאן 6 היגדים. אין תשובה נכונה, אבל חלק מההיגדים חוזרים בניסוח אחר.',
    statements: WS_STATEMENTS,
    scale: SCALE,
  });
  state.wsConsistency = q.consistency;
  game.setClock(undefined, 15 * 60 + 30);
  game.save('workshop1');
}

// ---------- 6. The workshop, day 2 ----------

async function workshop2(game) {
  const { ui, state } = game;
  await ui.interlude('יום 2 של הסדנה, 08:00…', 1500);
  game.setClock('ינואר · יום ב׳', 8 * 60 + 10);
  state.storm = await brainstorm(game, { seconds: 90 });
  game.setClock(undefined, 10 * 60 + 30);
  const d = await roomScene(game, { place: 'כיתה · משימה קבוצתית · 10:30', bg: 'kh-interview', who: MODERATOR }, async (api) => {
    await api.say('שישה מועמדים סביב שולחן. שתי פסיכולוגיות יושבות בצד ורושמות.', '');
    await api.say(EGG_TASK);
    const acc = { listen: 0, infl: 0, rec: 0, admitted: false };
    for (const [i, round] of DISCUSSION.entries()) {
      if (i === 1) await api.say('"יש לי רעיון: מצנח מהשקית. חישבתי בראש שהוא יאט את הביצה לכ־2 מטר לשנייה."', 'אני');
      const who = round.from === 'עידו' ? { name: 'עידו', title: 'מועמד', icon: '🗣️' } : round.from === 'רותם' ? MODERATOR : PEER;
      api.setScene(`כיתה · משימה קבוצתית · סבב ${i + 1} מתוך ${DISCUSSION.length}`, who);
      const order = shuffle(round.choices);
      const k = await api.ask(round.say, order.map((c) => c.text), round.from);
      const c = order[k];
      acc.listen += c.listen ?? 0;
      acc.infl += c.infl ?? 0;
      acc.rec += c.rec ?? 0;
      if (round.mistake) {
        acc.admitted = (c.rec ?? 0) > 0;
        await api.say(acc.admitted ? '"יופי. בודקים שוב ומתקנים. ממשיכים."' : '(הדיון ממשיך בלעדיך. הפסיכולוגיות רושמות משהו.)', acc.admitted ? 'יונתן' : '');
      }
    }
    api.setScene('כיתה · סוף המשימה', MODERATOR);
    await api.say('"הזמן נגמר. תודה לכולם."');
    return acc;
  });
  state.disc = d;
  if (d.admitted) unlock('talpiot-recovered');
  const g = groupScores(state);
  state.group = g.group;
  // The game's own workshop score and bar.
  state.wsScore = 0.35 * (state.theory ?? 0) + 0.5 * g.group + 0.15 * (state.wsConsistency ?? 0.5);
  state.passedWorkshop = state.wsScore >= PASS.workshop;
  await ui.interlude('הביתה. שבועיים של שקט…', 1500);
  home(game, 'ינואר · בבית', 18 * 60);
  await phone(game, 'הודעה ממדור המיון');
  if (!state.passedWorkshop) {
    await smsPanel(ui, { from: FROM, time: 'ינואר · 18:00', text: ['תודה על השתתפותך בסדנה.', 'לצערנו לא נמצאת מתאים/ה להמשך מיון תלפיות.'] });
    state.outcome = 'workshop';
    goTo(game, 'results');
    return;
  }
  await smsPanel(ui, { from: FROM, time: 'ינואר · 18:00', text: ['עברת לשלב הבא במיון תלפיות.', 'הזימונים להמשך יישלחו בהודעות נפרדות.'] });
  game.save('workshop2');
}

// ---------- 7. The psychologist (only some) ----------

async function psych(game) {
  const { ui, state } = game;
  // The game's own rule: a borderline workshop score, or a 30% draw. (Bots set state.forcePsych.)
  state.psychInvited = Boolean(state.forcePsych) || (state.wsScore ?? 0) < PASS.workshop + 0.12 || Math.random() < 0.3;
  if (!state.psychInvited) {
    await ui.talk('אני', 'לא קיבלתי זימון לפסיכולוג. לפי אתרי הכנה, רק חלק מהמועמדים מוזמנים.');
    game.save('psych');
    return;
  }
  await phone(game, 'עוד הודעה');
  await smsPanel(ui, { from: FROM, time: 'ינואר · 09:15', text: ['זימון לראיון אישי עם פסיכולוג/ית.', 'יום ד׳, 11:00.'] });
  await ui.fact(FACTS.psych.title, FACTS.psych.points);
  home(game, 'ינואר · יום ד׳', 10 * 60 + 5);
  await leaveHome(game);
  const g = groupScores(state);
  const r = await roomScene(game, { place: 'חדר ראיון · 11:00 (אופייני)', bg: 'kh-interview', who: PSYCHOLOGIST }, async (api) => {
    await api.say(`שלום, אני ${PSYCHOLOGIST.name}. זו שיחה, לא מבחן. אין תשובה נכונה, רק תשובה שלך.`);
    const sum = { mot: 0, hon: 0, mat: 0, cons: 0, free: 0 };
    for (const item of PSYCH_Q) {
      const order = shuffle(item.choices);
      const k = await api.ask(item.q, order.map((c) => c.text));
      const c = order[k];
      if (item.claim) {
        // Checked against what happened in the discussion (the game's own rule).
        const truth = { listen: g.listening >= 0.5, infl: g.influence >= 0.5, rec: Boolean(state.disc?.admitted) };
        if (c.claim === 'none') sum.cons += g.influence < 0.5 && g.listening < 0.5 ? 1 : 0;
        else sum.cons += truth[c.claim] ? 1 : -1;
        await api.say(c.claim === 'none' ? 'אוקיי.' : 'מעניין. רשמתי.');
        continue;
      }
      for (const key of ['mot', 'hon', 'mat', 'free']) sum[key] += c[key] ?? 0;
    }
    await api.say('תודה. זה הכול להיום.');
    return sum;
  });
  state.psych = clamp01((r.mot + r.hon + r.mat + r.cons + r.free) / 5.7);
  state.psychCons = r.cons;
  game.save('psych');
}

// ---------- 8. Officer tests (the freeze starts here, by prep sites) ----------

async function officer(game) {
  const { ui, state } = game;
  await phaseCard(game, {
    now: 'officer',
    title: 'מבדקי קצונה',
    lines: [
      'לפי אתרי הכנה: מסוף ינואר עד תחילת מרץ.',
      'מעכשיו, לפי 8200academy, מוקפאים ממיונים אחרים, חוץ מטיס, עתודה וסיירות. המקורות סותרים, ובאתר הרשמי אין אזכור להקפאה.',
    ],
  });
  ui.announce('מעכשיו מוקפא/ת ממיונים אחרים', 'חוץ מטיס, עתודה וסיירות · לפי אתרי הכנה, ויש סתירה');
  state.frozen = true;
  await ui.fact(FACTS.officer.title, FACTS.officer.points);
  home(game, 'פברואר · יום ב׳', 7 * 60 + 40);
  await leaveHome(game);
  state.officer = await roomScene(game, { place: 'מבדקי קצונה · חדר הערכה (אופייני)', bg: 'kh-interview', who: EVALUATOR }, async (api) => {
    await api.say('שלושה תרחישים. תגיד/י מה היית עושה, לא מה נשמע טוב.');
    const scores = [];
    for (const item of OFFICER) {
      const order = shuffle(item.choices);
      const k = await api.ask(item.q, order.map((c) => c.text));
      scores.push(order[k].score);
    }
    await api.say('תודה. התשובות יגיעו ממדור המיון.');
    return mean(scores);
  });
  if (state.officer < PASS.officer) {
    await ui.interlude('כמה שבועות אחר כך…', 1400);
    home(game, 'מרץ · בבית', 17 * 60);
    await phone(game, 'הודעה ממדור המיון');
    await smsPanel(ui, { from: FROM, time: 'מרץ · 17:00', text: ['תודה על השתתפותך במבדקי הקצונה.', 'לא נמצאת מתאים/ה להמשך מיון תלפיות.', 'ההקפאה הוסרה, ואפשר להמשיך למיונים אחרים.'] });
    state.outcome = 'officer';
    goTo(game, 'results');
    return;
  }
  game.save('officer');
}

// ---------- 9. The security investigation ----------

async function security(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.security.title, FACTS.security.points);
  home(game, 'מרץ · יום ג׳', 7 * 60);
  await leaveHome(game);
  const honest = await roomScene(game, { place: 'בסיס של חיל האוויר · שער (אופייני)', bg: 'kh-entrance', who: AIRBASE_GUARD }, async (api) => {
    await api.say('תעודה? תחקיר ביטחוני של תלפיות? חכה/י פה, מלווים אותך פנימה.');
    api.setScene('חדר קטן · תחקיר ביטחוני', INVESTIGATOR, 'kh-small-room');
    await api.say('כמה שאלות. אין פה תשובה נכונה, יש תשובה אמיתית.');
    let ok = 0;
    for (const item of SECURITY) {
      await api.say(`(${item.truth})`, 'מה שאת/ה יודע/ת');
      const order = shuffle(item.choices);
      const k = await api.ask(item.q, order.map((c) => c.text));
      if (order[k].honest) ok++;
      await api.say('אוקיי. רשמתי.');
    }
    await api.say('זהו. את התשובה לא תקבל/י ממני.');
    return ok;
  });
  state.honest = honest;
  if (honest < SECURITY.length) {
    state.outcome = 'security';
    goTo(game, 'results');
    return;
  }
  game.save('security');
}

// ---------- 10–11. The committee (without you) and the answer ----------

async function committee(game) {
  const { ui, state } = game;
  await phaseCard(game, {
    now: 'committee',
    title: 'הוועדה מתכנסת, בלעדיך',
    lines: ['לפי אתרי הכנה: ועדת קבלה משקללת הכול, בלי נוכחות המועמדים.', 'מתי בדיוק ואיך מודיעים: לא נמצא. כאן זה של המשחק.'],
  });
  home(game, 'אפריל · בבית', 16 * 60 + 40);
  await ui.talk('אני', 'היום הוועדה. אני בבית, ואין לי מה לעשות חוץ מלחכות.');
  await ui.fact(FACTS.committee.title, FACTS.committee.points);
  state.total = await committeeScreen(game, { parts: committeeParts(state), bar: COMMITTEE_BAR });
  state.accepted = state.total >= COMMITTEE_BAR;
  await ui.interlude('כמה שבועות אחר כך…', 1500);
  home(game, 'מאי · בבית', 18 * 60 + 20);
  await phone(game, 'הודעה ממדור המיון');
  if (!state.accepted) {
    await smsPanel(ui, { from: FROM, time: 'מאי · 18:20', text: ['ועדת הקבלה דנה במועמדותך.', 'לצערנו לא נמצאת מתאים/ה לתכנית תלפיות.', 'ההקפאה הוסרה, ואפשר להמשיך למיונים אחרים.'] });
    state.outcome = 'committee';
    goTo(game, 'results');
    return;
  }
  await smsPanel(ui, { from: FROM, time: 'מאי · 18:20', text: ['ועדת הקבלה החליטה לקבל אותך לתכנית תלפיות.', 'פרטים על ההתחייבות והגיוס יישלחו בהמשך.'] });
  game.save('committee');
}

// ---------- 12. The signing moment ----------

async function signing(game) {
  const { ui, state } = game;
  await ui.talk('אני', 'התקבלתי. ועכשיו צריך להחליט באמת.');
  await ui.fact(FACTS.signing.title, FACTS.signing.points);
  const s = await signingScreen(game);
  state.decision = s.choice;
  state.defer = s.defer;
  state.outcome = s.choice === 'sign' ? 'accepted' : s.choice === 'defer' ? 'deferred' : 'quit';
  game.save('signing');
}

// ---------- 13. The results ----------

const DATA_LABEL = { top: 'פרופיל 72+, דפ״ר 90+, 5 יח״ל מתמטיקה', below: 'פרופיל 72+, מתחת לרף המשחק', low: 'פרופיל מתחת ל־72' };

function outcomeText(state) {
  const total = state.total;
  switch (state.outcome) {
    case 'not-located':
      return {
        headline: state.requested ? 'הבקשה החריגה לא אושרה' : 'לא אותרת למיון תלפיות',
        detail: [
          state.requested
            ? `במשחק: הבקשה מאושרת עם 5 יח״ל מתמטיקה והמלצת מורה${state.data === 'low' ? ', ובפרופיל נמוך גם אישור רפואי' : ''}. ${!state.request?.math5 ? 'לא סימנת 5 יח״ל מתמטיקה.' : !state.request?.recs ? 'לא צירפת המלצות.' : 'לא צירפת אישור רפואי.'}`
            : 'לא הגשת בקשה חריגה. לפי האתר הרשמי, מי שמתחת לסף יכול להגיש אותה למדור המיון.',
          'רשמי: מי שעבר צו ראשון ולא אותר מתבקש לפנות למיט״ב. כל שלב נערך פעם בשנה ולא חוזר.',
          'במשחק: ממשיכים במיונים ובשיבוץ הרגילים.',
        ],
      };
    case 'early':
      return { headline: 'נעצרת בשלב המקדים', detail: ['במשחק: אף תשובה נכונה בשאלות המתמטיקה. זה נדיר: לפי אתרי הכנה, רוב המועמדים עוברים את השלב הזה.', 'רשמי: כל שלב נערך פעם בשנה ולא חוזר.'] };
    case 'testday':
      return {
        headline: 'לא נמצאת מתאים/ה להמשך מיון תלפיות',
        detail: [`ציון יום המבחנים: ${pct(state.test)}. הרף של המשחק: 50%.`, 'לפי אתר הכנה: השלב הזה לא מקפיא. ממשיכים לשאר המיונים כרגיל.', 'רשמי: כל שלב נערך פעם בשנה ולא חוזר בתקופה אחרת.'],
      };
    case 'workshop': {
      const g = groupScores(state);
      const weakest = [['הקשבה', g.listening], ['השפעה', g.influence], ['התאוששות מטעות', g.recovery]].sort((a, b) => a[1] - b[1])[0];
      return {
        headline: 'לא המשכת אחרי הסדנה',
        detail: [`ציון הסדנה: ${pct(state.wsScore)}. הרף של המשחק: 50%.`, `החלק הכי חלש אצלך במשחק: ${weakest[0]}.`, 'לפי מתגייס (11.2026): בודקים גם הקשבה והתאוששות מטעות, לא רק מי מדבר הכי הרבה.'],
      };
    }
    case 'officer':
      return { headline: 'לא עברת את מבדקי הקצונה', detail: [`ציון הקצונה: ${pct(state.officer)}. הרף של המשחק: 50%.`, 'לפי אתר הכנה: מי שלא ממשיך משתחרר מההקפאה וממשיך למיונים אחרים, בהמלצת התוכנית.'] };
    case 'security':
      return { headline: 'לא עברת את התחקיר הביטחוני', detail: ['במשחק: הסתרת משהו בתחקיר. לא התשובה פסלה, אלא ההסתרה. זה כלל של המשחק.', 'ויקיפדיה האנגלית (16.10.2026): ההחלטה הסופית דורשת סיווג גבוה של חיל האוויר.'] };
    case 'committee':
      return { headline: 'הוועדה החליטה: לא', detail: [`הציון המשוקלל: ${pct(total)}. הרף של המשחק: ${Math.round(COMMITTEE_BAR * 100)}%.`, 'במשחק: ההקפאה הוסרה, וממשיכים למיונים אחרים.', 'הערכה של המשחק: מתוך כ־300 בסדנה מתקבל בערך אחד מכל ארבעה או חמישה.'] };
    case 'accepted':
      return { headline: `התקבלת! ${state.who === 'f' ? 'חניכת' : 'חניך'} תלפיות`, detail: ['המחזור מתגייס ביולי (רשמי).', `הציון המשוקלל במשחק: ${pct(total)}.`, ...ROUTE[state.who ?? 'm']] };
    case 'deferred':
      return { headline: 'התקבלת, וביקשת דחייה בשנה', detail: [`${state.defer ?? 'שנת שירות'}, ואחריה גיוס עם המחזור הבא.`, 'רשמי (שאלות נפוצות, ©2017): המקום נשמר לשנה הבאה. אפשר לדחות בשנה לשנת שירות, מכינה או ישיבה, אבל לא כדי להשלים תואר.'] };
    case 'quit':
      return { headline: 'ויתרת על המקום', detail: ['במשחק: חוזרים למסלול הרגיל של המיונים והשיבוץ.', 'התחייבות של כ־9 שנים היא החלטה גדולה. גם לוותר זו החלטה.'] };
    default:
      return { headline: 'סוף המיון', detail: [] };
  }
}

async function results(game) {
  const { ui, state } = game;
  const placed = state.outcome === 'accepted' || state.outcome === 'deferred';
  if (state.outcome === 'accepted') await phaseCard(game, { now: 'enlist', title: 'יולי: הגיוס', lines: ['רשמי: המחזור מתגייס ביולי.'] });
  home(game, 'בבית', 17 * 60 + 30);
  ui.setObjective('התשובה', 'מיון תלפיות');
  const { headline, detail } = outcomeText(state);
  const g = groupScores(state);
  const lines = [['הנתונים שבחרת (במשחק)', DATA_LABEL[state.data] ?? '—']];
  if (state.earlyMath != null) lines.push(['שלב מקדים · מתמטיקה', pct(state.earlyMath)]);
  if (state.test != null) lines.push(['יום המבחנים', `${pct(state.test)} · מתמטיקה ${pct(state.testMath)} · ${state.physics ? 'פיזיקה' : 'לוגיקה'} ${pct(state.testSci)}`]);
  if (state.theory != null) lines.push(['חשיבה עיונית', pct(state.theory)]);
  if (state.disc) lines.push(['סדנה קבוצתית', `${pct(g.group)} · הקשבה ${pct(g.listening)} · השפעה ${pct(g.influence)} · התאוששות ${pct(g.recovery)}`]);
  if (state.psychInvited != null && state.officer != null) lines.push(['ראיון פסיכולוג', state.psychInvited ? pct(state.psych) : 'לא הוזמנת (כלל של המשחק)']);
  if (state.officer != null) lines.push(['מבדקי קצונה', pct(state.officer)]);
  if (state.honest != null) lines.push(['תחקיר', `${state.honest} מתוך ${SECURITY.length} תשובות אמת`]);
  if (state.total != null) lines.push(['ציון משוקלל', `${pct(state.total)} (רף המשחק ${Math.round(COMMITTEE_BAR * 100)}%)`]);
  saveResults('talpiot', { outcome: headline, placed, total: state.total != null ? Math.round(state.total * 100) : null });
  unlock('talpiot-done');
  if (placed) unlock('talpiot-accepted');
  game.save('results');
  const choice = await answerPhone(ui, {
    from: placed ? 'תכנית תלפיות' : 'צה״ל · מיונים',
    time: placed ? 'מאי · אחרי הוועדה' : 'בבית',
    headline,
    detail,
    lines,
    note:
      state.total != null
        ? `השקלול (${WEIGHTS.map((w) => `${w.label} ${Math.round(w.w * 100)}%`).join(', ')}), הספים והשאלות הם של המשחק. במציאות לא מקבלים פירוט.`
        : 'השאלות, המשימות והספים (50% ביום המבחנים, בסדנה ובקצונה) הם של המשחק. במציאות לא מקבלים פירוט.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'calc', label: 'למחשבון צה״ל', secondary: true },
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

export const HANDLERS = { located, request, trends, early, testday, waiting, workshop1, workshop2, psych, officer, security, committee, signing, results };
