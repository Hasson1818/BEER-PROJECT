import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { SECURITY } from '../../klal-haman/src/content.js';
import {
  FACTS,
  PROGRAMS,
  SMS_INVITE,
  STATEMENTS,
  SCALE,
  TRAINEE,
  GRADUATE,
  PARENTS,
  CONF_QUESTIONS,
  INTERVIEWERS,
  INTERVIEW,
  TRAIT_NAMES,
  PSYCH,
  PSYCH_QUESTIONS,
  PSYCH_CONSISTENCY,
  ASSESSOR,
  OFFICER,
  WEIGHTS,
  BARS,
} from './content.js';
import { runShachakim } from './tests.js';
import { gateScreen, reachoutScreen, timelineScreen, scoresScreen, waitScreen, formScreen, motivationScreen, dynamicsScreen, psychometricScreen, signScreen } from './screens.js';

// מיון חבצלות: a screening inside a screening. The way in is the שחקים test day, which hands out continuation
// scores to nine programmes; only a חבצלות one opens the rest (official page, read 12.12.2026):
//   gate (the שחקים thresholds) → reachout (only for דפ״ר 80–89, the game's rule) → invite → shachakim (the tests)
//   → questionnaire ("שאלון 300") → scores (continuation scores) → waiting → conference (with a parent; the form)
//   → dynamics → interview (a graduate and a locating officer) → psych → psychometric (650, by April)
//   → officer (Tel HaShomer) → security → answer (and the signature) → results.

export const STEPS = ['gate', 'reachout', 'invite', 'shachakim', 'questionnaire', 'scores', 'waiting', 'conference', 'dynamics', 'interview', 'psych', 'psychometric', 'officer', 'security', 'answer', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const clamp = (v) => Math.max(0, Math.min(1, v));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const sumEffects = (effects) => Object.values(effects ?? {}).reduce((a, b) => a + b, 0);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
// "x מתוך 5" rather than "x / 5": plain Hebrew, with no slash between two numbers for the bidi rules to reorder.
const five = (v) => (v == null ? '—' : `${(1 + 4 * v).toFixed(1)} מתוך 5`);

/** Dev only: tell the test bot which shown choice is the best and which the worst. */
function exposePick(order, value) {
  if (!import.meta.env.DEV) return;
  const ranked = [...order].sort((a, b) => value(b) - value(a));
  window.__hvPick = { best: ranked[0].text, worst: ranked[ranked.length - 1].text };
}
function clearPick() {
  if (import.meta.env.DEV) window.__hvPick = null;
}

/** The test-day score that becomes the continuation score for חבצלות (weights: the game's own). */
function testScore(state) {
  const t = state.tests ?? {};
  return clamp((t.math ?? 0.7) * 0.3 + (t.robot ?? 0.7) * 0.3 + (t.language ?? 0.7) * 0.25 + (t.pairs ?? 0.7) * 0.15);
}

/** Consistency and honesty: the questionnaire, the psychologist's question if there was one, and the "never angry". */
function honestyScore(state) {
  let v = state.consistency ?? 0.7;
  if (state.honestyAnswer != null) v = (v + state.honestyAnswer) / 2;
  if (state.lie) v -= 0.2;
  return clamp(v);
}

/** The weighted score of the parts done so far (the game's own weighting). */
function running(state) {
  const parts = { tests: state.testsScore ?? testScore(state), dynamics: state.dynamics, interview: state.interview, psych: state.psych };
  let sum = 0;
  let w = 0;
  for (const [k, v] of Object.entries(parts)) {
    if (v == null) continue;
    sum += v * WEIGHTS[k];
    w += WEIGHTS[k];
  }
  return w ? sum / w : 1;
}

function total(state) {
  return (
    (state.testsScore ?? testScore(state)) * WEIGHTS.tests +
    (state.dynamics ?? 0.6) * WEIGHTS.dynamics +
    (state.interview ?? 0.6) * WEIGHTS.interview +
    (state.psych ?? 0.6) * WEIGHTS.psych +
    (state.officer ?? 0.6) * WEIGHTS.officer +
    honestyScore(state) * WEIGHTS.consistency
  );
}

/** End the screening here: the results step explains why. */
function stop(game, outcome) {
  game.state.outcome = outcome;
  game.save('answer');
  game.jumpTo('results');
}

/**
 * After the dynamics, the interview and the psychologist the process stops when the running score is below the game's
 * bar, or when this part on its own was very weak (`own` below BARS.part). Without the second rule a strong test day
 * carried the worst possible dynamics or interview all the way to "accepted". Both bars are the game's own.
 */
function checkpoint(game, where, own) {
  const weakPart = own != null && own < BARS.part;
  if (!weakPart && running(game.state) >= BARS.checkpoint) return false;
  game.state.stopWhy = weakPart ? 'part' : 'running';
  stop(game, where);
  return true;
}

/** The first line of a checkpoint result: which of the two bars stopped the process. */
const stopLine = (s) => (s.stopWhy === 'part' ? 'השלב הזה לבדו היה חלש מדי: מתחת לרף של המשחק לשלב בודד.' : 'הציון המצטבר ירד מתחת לרף של המשחק.');

function atHome(game, label, minutes, time = 'day') {
  const { sky, world, player } = game;
  sky.setTime(time);
  world.setOutside(time);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

// ---------- 0. The gate ----------

/** The צו ראשון numbers, if there are any, as chips for the gate screen. */
function fromTzav() {
  const tzav = loadResults('tzav-rishon');
  if (!tzav) return { preset: {}, savedLine: null };
  const preset = {};
  const p = Number(tzav.profile);
  if (Number.isFinite(p)) preset.profile = p >= 72 ? 'combat' : p >= 45 ? 'noncombat' : p >= 25 ? 'rear' : 'under';
  if (tzav.dapar != null) preset.dapar = tzav.dapar >= 90 ? '90' : tzav.dapar >= 80 ? '80' : 'low';
  if (tzav.hebrew != null) preset.hebrew = tzav.hebrew >= 8 ? 'ok' : 'low';
  return { preset, savedLine: `מהצו הראשון שלך במשחק: פרופיל ${tzav.profile ?? '—'}, דפ״ר ${tzav.dapar ?? '—'}, עברית ${tzav.hebrew ?? '—'}. אפשר לשנות.` };
}

async function gate(game) {
  const { ui, state } = game;
  atHome(game, 'אוגוסט · בבית', 21 * 60 + 10, 'night');
  await ui.fadeIn();
  await ui.talk('אני', 'הצו הראשון מאחוריי. שמעתי על חבצלות: תואר, קצונה, מודיעין. אבל איך בכלל נכנסים?');
  await sitAtDesk(game, 'שב/י ליד המחשב ופתח/י את הדף הרשמי');
  const g = await gateScreen(game, fromTzav());
  Object.assign(state, { profile: g.profile, dapar: g.dapar, hebrew: g.hebrew, gate: g.verdict, why: g.why });
  await ui.fact(FACTS.gate.title, FACTS.gate.points);
  if (g.verdict === 'fail') {
    leaveDesk(game);
    stop(game, 'gate');
    return;
  }
  if (g.verdict === 'invite') {
    leaveDesk(game);
    await ui.talk('אני', 'לפי הדף אני עומד/ת בסף. עכשיו מחכים לזימון ליום שחקים.');
  }
  game.save('gate');
}

async function reachout(game) {
  const { ui, state } = game;
  if (state.dapar !== '80') return;
  await ui.talk('אני', 'דפ״ר 80–89: בטווח הרשמי. אבל לפי אתרי ההכנה "נהוג לומר" שצריך 90. עבר חודש, ואין זימון.');
  await ui.fact(FACTS.reachout.title, FACTS.reachout.points);
  const r = await reachoutScreen(game);
  state.reasons = r.reasons;
  state.reachStrong = r.strong;
  leaveDesk(game);
  if (!r.strong) {
    await ui.interlude('שלושה שבועות אחר כך…', 1800);
    atHome(game, 'ספטמבר · בבית', 17 * 60 + 20);
    await phone(game, 'מייל חדש');
    await smsPanel(ui, { from: 'תוכנית חבצלות', time: 'ספטמבר · 17:20', text: ['תודה על הפנייה.', 'בשלב זה לא נוכל לזמן אותך ליום מיון שחקים.'] });
    stop(game, 'reachout');
    return;
  }
  game.save('reachout');
}

// ---------- 1–2. The invitation and the שחקים test day ----------

async function invite(game) {
  const { ui, state } = game;
  await ui.interlude(state.dapar === '80' ? 'ארבעה ימים אחרי המייל…' : 'כמה שבועות אחר כך…', 1800);
  atHome(game, 'נובמבר · בבית', 18 * 60 + 5, 'night');
  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  await timelineScreen(game, 'shachakim');
  game.save('invite');
}

async function shachakim(game) {
  const { ui, state } = game;
  await ui.interlude('יום ה׳, 06:10. אוטובוס לתל אביב…', 1600);
  await leaveHome(game);
  game.setClock('נובמבר · יום שחקים', 7 * 60 + 20);
  await roomScene(game, { place: '"רמות", תל אביב (לפי אתר הכנה) · 07:20', bg: 'kh-entrance', who: { name: 'שומר', title: 'בכניסה', icon: '💂', art: 'kh-guard' } }, async (api) => {
    await api.say('בוקר טוב. יום שחקים? תעודה מזהה, בבקשה.');
    await api.ask('…', ['(מוציא/ה תעודה מהתיק)'], 'אני');
    await api.say('אולם המחשבים למעלה. טלפונים כבויים, בתיק.');
    api.setScene('מסדרון · 07:25', { name: 'מתמיינת', title: 'גם היא ליום שחקים', icon: '🧑‍🎓', art: 'kh-candidate' }, 'kh-corridor');
    await api.say('שמעתי שזה שמונה שעות. הבאתי שני כריכים ושוקולד.');
    const c = await api.ask('…', ['"את יודעת לאיזו תוכנית את רוצה?"', '(לשתוק ולחזור בראש על לוח הכפל)'], 'אני');
    if (c === 0) await api.say('חבצלות. אבל אומרים שבסוף היום מקבלים ציוני המשך לכמה תוכניות, אז נראה.');
  });
  game.setClock(undefined, 7 * 60 + 30);
  ui.setObjective('יום מבחני שחקים', 'ארבעה פרקים, ואחריהם שאלון 300');
  const r = await runShachakim(game);
  state.tests = Object.fromEntries(Object.entries(r.results).map(([k, v]) => [k, v.score]));
  state.practiced = r.practiced;
  game.setClock(undefined, 14 * 60 + 10);
  game.save('shachakim');
}

async function questionnaire(game) {
  const { ui, state } = game;
  ui.setObjective('שאלון 300', 'היגד אחרי היגד, כ־9 שניות לכל אחד');
  const q = await scaleQuestionnaire(game, {
    url: 'https://sorting.intelligence.idf.il/shachakim/300',
    title: 'שאלון 300',
    intro: 'לפי אתרי הכנה יש ביום גם "שאלון 300". מה בדיוק יש בו לא פורסם. במשחק: עשרה היגדים, וחלקם חוזרים בניסוח אחר. אין תשובה נכונה.',
    statements: STATEMENTS,
    scale: SCALE,
    doneText: 'השאלון נשלח. יום המבחנים הסתיים.',
  });
  state.consistency = q.consistency;
  state.skipped = q.skipped;
  // "Alone" and "in a group" both agreed with: the psychologist will ask about it (the game's own mechanism).
  state.aloneGroupClash = q.answers.q1 != null && q.answers.q6 != null && q.answers.q1 >= 2 && q.answers.q6 >= 2;
  state.lie = q.answers.q10 === 3;
  game.setClock(undefined, 15 * 60 + 30);
  await ui.talk('אני', 'שמונה שעות. הראש שלי מלא במעוינים, במשולשים וברובוטים.');
  game.save('questionnaire');
}

async function scores(game) {
  const { ui, state } = game;
  const hav = testScore(state);
  state.testsScore = hav;
  ui.setObjective('ציוני המשך', 'סוף יום מבחני שחקים');
  // The other eight programmes: near your own score, a little up or down (the game's own).
  state.otherScores ??= Object.fromEntries(PROGRAMS.filter((p) => p.id !== 'havatzalot').map((p) => [p.id, clamp(hav + Math.random() * 0.3 - 0.15)]));
  await scoresScreen(game, { scores: { havatzalot: hav, ...state.otherScores }, bar: BARS.havatzalot, general: BARS.general });
  await ui.fact(FACTS.scores.title, FACTS.scores.points);
  if (hav < BARS.havatzalot) {
    const other = Object.values(state.otherScores).some((v) => v >= BARS.general);
    stop(game, other ? 'other' : 'none');
    return;
  }
  await ui.talk('אני', 'יש ציון המשך לחבצלות. עכשיו מחכים לכנס.');
  game.save('scores');
}

// ---------- 3–4. Waiting, and the conference with a parent ----------

async function waiting(game) {
  const { ui, state } = game;
  await ui.interlude('בבית. שבוע עובר…', 1500);
  atHome(game, 'נובמבר · בבית', 16 * 60 + 30);
  ui.setObjective('מחכים להזמנה לכנס', 'שבועות אחרי יום שחקים');
  const w = await waitScreen(game);
  state.askedAgain = w.reachedOut;
  game.setClock('דצמבר · בבית', 10 * 60 + 12);
  await phone(game, 'הודעה חדשה');
  await smsPanel(ui, {
    from: 'תוכנית חבצלות',
    time: 'דצמבר · 10:12',
    text: ['הוזמנת לכנס ההסברה של תוכנית חבצלות.', 'יום ה׳, 17:00. היכרות עם התוכנית, מפגש עם חניכים ובוגרים, ושאלות.'],
  });
  const p = await ui.talk('אני', 'לפי אתר הכנה אחד, לכנס מגיעים עם הורה. מי בא איתי?', PARENTS.map((x) => x.name));
  state.parent = PARENTS[p].id;
  game.save('waiting');
}

async function conference(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.conference.title, FACTS.conference.points);
  await ui.interlude('יום ה׳, 16:00. נוסעים יחד לכנס…', 1600);
  await leaveHome(game, 'הדלת. מחכים לך ברכב');
  game.setClock('דצמבר · כנס הסברה', 17 * 60);
  const parent = PARENTS.find((x) => x.id === state.parent) ?? PARENTS[0];
  const people = { trainee: TRAINEE, graduate: GRADUATE };
  const asked = await roomScene(game, { place: 'אולם הכנס · 16:55', who: { name: parent.name, title: parent.seat, icon: parent.icon } }, async (api) => {
    await api.say('הרבה אנשים פה. תשאל/י שאלות, זה מראה שאכפת לך.');
    api.setScene('אולם הכנס · 17:05', { ...TRAINEE });
    await api.say(`שלום לכולם. אני ${TRAINEE.name}, ${TRAINEE.title}. נספר על התוכנית, ואחר כך שאלות.`);
    api.setScene('אולם הכנס · 17:20', { ...GRADUATE });
    await api.say(`ואני ${GRADUATE.name}, ${GRADUATE.title}. אני רוצה שתצאו מפה עם תמונה אמיתית, גם של הקשיים.`);
    const left = [...CONF_QUESTIONS];
    const picked = [];
    for (let round = 0; round < 2; round++) {
      const k = await api.ask(round ? 'עוד שאלה אחת. מה תשאל/י?' : 'זמן לשאלות. מה תשאל/י?', left.map((q) => q.q), 'אני');
      const q = left.splice(k, 1)[0];
      picked.push(q.id);
      api.setScene('אולם הכנס · שאלות', { ...people[q.by] });
      for (const line of q.answer) await api.say(line);
    }
    api.setScene('אולם הכנס · 18:30', { name: parent.name, title: parent.seat, icon: parent.icon });
    await api.say('עכשיו מחלקים טפסים. תקרא/י טוב לפני שאת/ה ממלא/ת.');
    return picked;
  });
  state.asked = asked;
  state.heardDoubt = asked.includes('changed');
  const order = await formScreen(game, { parent });
  state.form = order;
  state.formFirst = order[0] === 'havatzalot';
  state.motivation = await motivationScreen(game);
  if (!state.formFirst) {
    await ui.interlude('ינואר. החברים מהכנס מקבלים זימונים…', 1800);
    stop(game, 'form');
    return;
  }
  game.save('conference');
}

// ---------- 5. Group dynamics ----------

async function dynamics(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.dynamics.title, FACTS.dynamics.points);
  await ui.interlude('ינואר. זימון ליום הדינמיקה…', 1600);
  game.setClock('ינואר · דינמיקה קבוצתית', 8 * 60 + 55);
  await roomScene(game, { place: 'כיתה · 08:55', bg: 'kh-corridor', who: { name: 'הבוחנת', title: 'צוות המיון', icon: '🧑‍🏫' } }, async (api) => {
    await api.say('בוקר טוב. תעבדו בקבוצה. כל קבוצה מקבלת תרחיש וכרטיסי מידע. אנחנו רק מסתכלים ורושמים.');
  });
  const d = await dynamicsScreen(game, { hint: state.heardDoubt });
  state.dyn = { team: d.team, analysis: d.analysis, pressure: d.pressure, sorted: d.sorted, timeouts: d.timeouts };
  state.dynamics = d.score;
  state.doubt = d.doubt;
  if (d.doubt) unlock('havatzalot-doubt');
  if (checkpoint(game, 'dynamics', state.dynamics)) return;
  game.save('dynamics');
}

// ---------- 6. The personal interview ----------

async function interview(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.interview.title, FACTS.interview.points);
  game.setClock('ינואר · ראיון אישי', 11 * 60 + 30);
  const traits = await roomScene(game, { place: 'חדר ראיון · 11:30', bg: 'kh-interview', who: { ...INTERVIEWERS.graduate } }, async (api) => {
    await api.say(`שלום. אני ${INTERVIEWERS.graduate.name}, בוגר התוכנית. היום קצין מודיעין.`);
    api.setScene('חדר ראיון · 11:31', { ...INTERVIEWERS.locator });
    await api.say(`ואני ${INTERVIEWERS.locator.name}, קצינת איתור. נשאל כמה שאלות. אין תשובה אחת נכונה.`);
    const sum = {};
    for (const item of INTERVIEW) {
      api.setScene('חדר ראיון', { ...INTERVIEWERS[item.by] });
      const order = shuffle(item.choices);
      exposePick(order, (c) => sumEffects(c.effects));
      const k = await api.ask(item.q, order.map((c) => c.text));
      for (const [t, v] of Object.entries(order[k].effects)) sum[t] = (sum[t] ?? 0) + v;
    }
    clearPick();
    api.setScene('חדר ראיון', { ...INTERVIEWERS.graduate });
    await api.say('תודה. היה מעניין. תקבל/י עדכון.');
    return sum;
  });
  const max = INTERVIEW.reduce((s, it) => s + Math.max(...it.choices.map((c) => sumEffects(c.effects))), 0);
  state.traits = traits;
  state.interview = clamp((sumEffects(traits) / max) * 0.85 + (state.motivation ?? 0.6) * 0.15);
  if (checkpoint(game, 'interview', state.interview)) return;
  game.save('interview');
}

// ---------- 7. The psychologist ----------

async function psych(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.psych.title, FACTS.psych.points);
  await ui.interlude('פברואר. יום פסיכולוג…', 1600);
  game.setClock('פברואר · יום פסיכולוג', 10 * 60);
  const r = await roomScene(game, { place: 'חדר פסיכולוג · 10:00', bg: 'kh-small-room', who: { ...PSYCH } }, async (api) => {
    await api.say(`שלום, אני ${PSYCH.name}. בבוקר היו מבחני אישיות, ועכשיו רק נדבר. אין כאן תשובות נכונות.`);
    const sum = {};
    for (const item of PSYCH_QUESTIONS) {
      const order = shuffle(item.choices);
      exposePick(order, (c) => sumEffects(c.effects));
      const k = await api.ask(item.q, order.map((c) => c.text));
      for (const [t, v] of Object.entries(order[k].effects)) sum[t] = (sum[t] ?? 0) + v;
    }
    let honesty = null;
    if (state.aloneGroupClash) {
      const order = shuffle(PSYCH_CONSISTENCY.choices);
      exposePick(order, (c) => c.honesty);
      const k = await api.ask(PSYCH_CONSISTENCY.q, order.map((c) => c.text));
      honesty = order[k].honesty;
    }
    clearPick();
    await api.say('תודה. היה לי חשוב לשמוע.');
    return { ...sum, honesty };
  });
  state.psychTraits = r;
  state.honestyAnswer = r.honesty;
  state.psych = clamp(mean([((r.openness ?? 0) + 0.5) / 1.5, r.maturity ?? 0]));
  if (checkpoint(game, 'psych', state.psych)) return;
  game.save('psych');
}

// ---------- 8. The psychometric gate ----------

async function psychometric(game) {
  const { ui, state } = game;
  game.setClock('מרץ · בבית', 20 * 60);
  await ui.fact(FACTS.psychometric.title, FACTS.psychometric.points);
  await timelineScreen(game, 'psychometric');
  // The game's own estimate: from the invented math and the robot (520–720 before the date bonus).
  const base = 520 + 200 * mean([state.tests?.math ?? 0.7, state.tests?.robot ?? 0.7]);
  const r = await psychometricScreen(game, { base, bar: BARS.psychometric });
  state.psychometric = r;
  if (!r.passed) {
    stop(game, 'psychometric');
    return;
  }
  game.save('psychometric');
}

// ---------- 9–10. Officer tests and the security investigation ----------

async function officer(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.officer.title, FACTS.officer.points);
  await ui.interlude('מאי. נוסעים לתל השומר…', 1600);
  game.setClock('מאי · מבדקי קצונה', 8 * 60 + 10);
  const score = await roomScene(game, { place: 'שער בסיס תל השומר · 08:10', bg: 'kh-entrance', who: { name: 'שומרת', title: 'בשער', icon: '💂‍♀️', art: 'kh-guard' } }, async (api) => {
    await api.say('מבדקי קצונה? תעודה. ישר עד הסוף, ושם שמאלה.');
    api.setScene('מבדקי קצונה · כיתה · 08:40', { ...ASSESSOR }, 'kh-interview');
    await api.say('היום סימולציות פיקוד. אני נותנת מצב, ואת/ה מחליט/ה. אין זמן לחשוב שעה.');
    let sum = 0;
    for (const item of OFFICER) {
      const order = shuffle(item.choices);
      exposePick(order, (c) => c.score);
      const k = await api.ask(item.q, order.map((c) => c.text));
      sum += order[k].score;
    }
    clearPick();
    await api.say('תודה. סיימנו.');
    return sum;
  });
  const max = OFFICER.reduce((s, it) => s + Math.max(...it.choices.map((c) => c.score)), 0);
  state.officer = score / max;
  if (state.officer < BARS.officer) {
    stop(game, 'officer');
    return;
  }
  game.save('officer');
}

async function security(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.security.title, FACTS.security.points);
  game.setClock('יוני · תחקיר ביטחוני', 10 * 60);
  state.honest = await roomScene(game, { place: 'חדר קטן · תחקיר ביטחוני · 10:00', bg: 'kh-small-room', who: { name: 'רז', title: 'מתחקר ביטחוני', icon: '🕵️', art: 'kh-raz' } }, async (api) => {
    await api.say('כמה שאלות. אין תשובה נכונה, יש תשובה אמיתית. בסדר?');
    let ok = 0;
    for (const item of SECURITY) {
      await api.say(`(${item.truth})`, 'מה שאת/ה יודע/ת');
      if (import.meta.env.DEV) window.__hvPick = { best: item.choices.find((c) => c.honest).text, worst: item.choices.find((c) => !c.honest).text };
      const k = await api.ask(item.q, item.choices.map((c) => c.text));
      if (item.choices[k].honest) ok++;
      await api.say('אוקיי. רשמתי.');
    }
    clearPick();
    await api.say('זהו. התשובה לא תגיע ממני.');
    return ok;
  });
  if (state.honest < SECURITY.length) {
    stop(game, 'security');
    return;
  }
  game.save('security');
}

// ---------- 11–12. The answer and the signature ----------

async function answer(game) {
  const { ui, state } = game;
  await ui.interlude('יוני. מחכים…', 1800);
  atHome(game, 'יוני · בבית', 12 * 60 + 40);
  await ui.fact(FACTS.answer.title, FACTS.answer.points);
  await phone(game, 'הודעה חדשה');
  state.total = total(state);
  if (state.total < BARS.final) {
    state.outcome = 'notSelected';
    game.save('answer');
    return;
  }
  await smsPanel(ui, { from: 'תוכנית חבצלות', time: 'יוני · 12:40', text: ['מזל טוב! נמצאת מתאים/ה לתוכנית חבצלות.', 'לפני שממשיכים: מסמך ההתחייבות.'], label: 'לקרוא' });
  const s = await signScreen(game);
  state.outcome = s === 'sign' ? 'accepted' : 'declined';
  game.save('answer');
}

// ---------- The end ----------

const OUTCOMES = {
  gate: (s) => ({
    headline: 'לא עומד/ת בתנאי שחקים',
    detail: [s.why, 'רשמי: פרופיל 25 ומעלה, דפ״ר 80–90 וציון עברית 8. מפרופיל קרבי רק "אחוזון עליון של דפ״רי ה־90".'],
    extra: { id: 'calc', label: 'למחשבון צה״ל' },
  }),
  reachout: () => ({
    headline: 'הפנייה היזומה לא הובילה לזימון',
    detail: ['במשחק: נימוק כמו "כי חבר עבר" לא משכנע. מה שעובד: מגמות, הישג ומוטיבציה אמיתית.', 'הכלל הזה, וזמן התשובה, הם של המשחק. ערוצי הפנייה: אתר הבוגרים.'],
  }),
  other: () => ({
    headline: 'קיבלת ציון המשך לתוכנית אחרת בשחקים',
    detail: ['ציון ההמשך לחבצלות לא הגיע לרף של המשחק, אבל לתוכנית אחרת כן.', 'מה קורה בתוכניות האחרות לא נכלל במחקר. במשחק השלב נגמר כאן.'],
    extra: { id: 'calc', label: 'למחשבון צה״ל' },
  }),
  none: () => ({
    headline: 'לא נמצאת מתאים/ה להמשך שחקים',
    detail: ['ציוני יום המבחנים לא הגיעו לאף רף של המשחק.', 'יש עוד מסלולים במודיעין. אפשר לנסות את מיון כלל חמ״ן במשחק.'],
    extra: { id: 'haman', label: 'למיון כלל חמ״ן' },
  }),
  form: (s) => ({
    headline: 'לא הגיע זימון למיון הקבוצתי',
    detail: [`בטופס הכנס סימנת ראשונה את ${PROGRAMS.find((p) => p.id === s.form?.[0])?.name ?? 'תוכנית אחרת'}, ולא את חבצלות.`, 'לפי אתר הכנה אחד (©2025): הסימון בטופס קובע את הזימון. לא אומת ברשמי.'],
  }),
  dynamics: (s) => ({
    headline: 'נעצרת אחרי הדינמיקה',
    detail: [stopLine(s), 'לפי אתר הכנה אחד (17.05.2026): "נכשלתם באחד? זהו. אין חזרות." במשחק: לשתף את הקבוצה, להפריד עובדה משמועה ולעדכן עמדה מול מידע חדש.'],
  }),
  interview: (s) => ({
    headline: 'נעצרת אחרי הראיון האישי',
    detail: [stopLine(s), 'לפי ויקיפדיה (עריכה 23.11.2026) נבדקות סקרנות ועניין באקטואליה, יכולת אקדמית, כישורים חברתיים ויכולת להוביל. במשחק: דוגמה אמיתית עדיפה על "תמיד הצליח לי".'],
  }),
  psych: (s) => ({
    headline: 'נעצרת אחרי יום הפסיכולוג',
    detail: [stopLine(s), 'במשחק: אצל הפסיכולוג עדיף לענות בפתיחות ובכנות, גם על מה שלא הסתדר.'],
  }),
  psychometric: (s) => ({
    headline: 'לא עמדת בתנאי האוניברסיטה',
    detail: [`פסיכומטרי ${s.psychometric?.score ?? '—'}. צריך מעל 650 (רשמי), עד מועד אפריל (ויקיפדיה ואתרי הכנה).`, 'שזה מסיים את התהליך: הסקה של המשחק, לא מקור מפורש.'],
  }),
  officer: () => ({
    headline: 'לא עברת את מבדקי הקצונה',
    detail: ['ציון הקצונה מתחת לרף של המשחק.', 'במשחק, בסימולציות הפיקוד: לקחת אחריות, להגיד מה חושבים בדרך הנכונה, ולהחליט גם כשהמפה חלקית.'],
  }),
  security: () => ({
    headline: 'נפסלת בתחקיר הביטחוני',
    detail: ['במשחק: הסתרת משהו בתחקיר. לא התשובה פסלה, אלא ההסתרה.', 'זה כלל של המשחק. במציאות לא מפרסמים לפי מה מחליטים.'],
  }),
  notSelected: (s) => ({
    headline: 'לא נבחרת לאחד מכ־60 המקומות',
    detail: [`עברת את כל השלבים, אבל הציון המשוקלל (${pct(s.total)}) לא הגיע לרף של המשחק (${pct(BARS.final)}).`, 'רשמי: מתקבלים כ־60 בשנה. כמה מתמיינים, לא פורסם.'],
  }),
  accepted: (s) => ({
    headline: 'התקבלת לחבצלות!',
    detail: ['חתמת על 3 שנות הכשרה ו־6 שנות קבע (רשמי).', `טירונות ${s.profile === 'rear' ? '02 (פרופיל עורפי, לפי אתר הבוגרים ואתר הכנה)' : '03 (רשמי)'}, ואז תואר באוניברסיטת תל אביב וקורס קצינים בבה״ד 1.`],
  }),
  declined: () => ({
    headline: 'התקבלת, וויתרת',
    detail: ['במשחק: חוזרים למסלול הרגיל של המיונים והשיבוץ.', 'כ־9 שנים זו החלטה גדולה. גם לוותר זו החלטה.'],
  }),
};

async function results(game) {
  const { ui, state } = game;
  atHome(game, 'בבית', 17 * 60 + 15);
  const outcome = state.outcome ?? 'notSelected';
  const o = OUTCOMES[outcome](state);
  ui.setObjective('סוף המיון', o.headline);
  const placed = outcome === 'accepted';
  const t = state.tests;
  const lines = [];
  if (state.gate) lines.push(['שער שחקים', state.gate === 'fail' ? 'לא עומד/ת' : state.gate === 'reachout' ? 'פנייה יזומה' : 'זימון ישיר']);
  if (t) lines.push(['יום שחקים', `מתמטיקה ${pct(t.math)} · רובוט ${pct(t.robot)} · שפה ${pct(t.language)} · זריזות ${pct(t.pairs)}`]);
  if (state.testsScore != null) lines.push(['ציון המשך לחבצלות', `${Math.round(state.testsScore * 100)} (רף ${Math.round(BARS.havatzalot * 100)})`]);
  if (state.consistency != null) lines.push(['עקביות בשאלון 300', pct(state.consistency)]);
  if (state.form) lines.push(['טופס הכנס', state.formFirst ? 'חבצלות ראשונה' : 'חבצלות לא ראשונה']);
  if (state.dyn) lines.push(['דינמיקה', `צוות ${pct(state.dyn.team)} · ניתוח ${pct(state.dyn.analysis)} · לחץ ${pct(state.dyn.pressure)}`]);
  if (state.interview != null) {
    const top = Object.entries(state.traits ?? {})
      .filter(([, v]) => v >= 0.7)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([k]) => TRAIT_NAMES[k])
      .join(', ');
    lines.push(['ראיון אישי', `${five(state.interview)}${top ? ` · בלט/ה ב: ${top}` : ''}`]);
  }
  if (state.psych != null) lines.push(['פסיכולוג', five(state.psych)]);
  if (state.psychometric) lines.push(['פסיכומטרי', `${state.psychometric.score} (${state.psychometric.attempts === 1 ? 'ניסיון אחד' : 'שני ניסיונות'})`]);
  if (state.officer != null) lines.push(['מבדקי קצונה', pct(state.officer)]);
  if (state.honest != null) lines.push(['תחקיר', `${state.honest} מתוך ${SECURITY.length} תשובות אמת`]);
  if (state.total != null) lines.push(['ציון משוקלל', `${pct(state.total)} (רף ${pct(BARS.final)})`]);

  saveResults('havatzalot', { outcome: o.headline, placed, total: state.total ?? null });
  unlock('havatzalot-done');
  if (placed) unlock('havatzalot-accepted');
  game.save('results');
  const buttons = [{ id: 'again', label: 'לנסות שוב' }];
  if (o.extra) buttons.push({ ...o.extra, secondary: true });
  buttons.push({ id: 'menu', label: 'לתפריט הראשי', secondary: true });
  const choice = await answerPhone(ui, {
    from: placed || outcome === 'declined' ? 'תוכנית חבצלות' : 'מיוני שחקים · חבצלות',
    time: 'סוף התהליך',
    headline: o.headline,
    detail: o.detail,
    lines,
    note: 'כל הציונים, הרפים והשקלול (שחקים 25%, דינמיקה 25%, ראיון 20%, פסיכולוג 15%, קצונה 10%, עקביות וכנות 5%) של המשחק. הספים (פרופיל, דפ״ר, עברית, 650) רשמיים. ערוץ התשובה לא נמצא באף מקור.',
    buttons,
  });
  await ui.fact(placed || outcome === 'declined' ? FACTS.track.title : FACTS.changes.title, placed || outcome === 'declined' ? FACTS.track.points : FACTS.changes.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else if (choice === 'haman') window.location.href = '../klal-haman/?new=1';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = {
  gate,
  reachout,
  invite,
  shachakim,
  questionnaire,
  scores,
  waiting,
  conference,
  dynamics,
  interview,
  psych,
  psychometric,
  officer,
  security,
  answer,
  results,
};
