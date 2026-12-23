import { HOME_SPOTS, groundTarget, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  FACTS,
  WINDOWS,
  SMS,
  CARDS,
  QUESTIONS,
  BAG,
  CASUALTIES,
  GUARD,
  CLERK,
  LECTURER,
  INTERVIEWER,
  MEDIC,
  UNIT_CMDR,
  LECTURE,
  LECTURE_QS,
  INTERVIEW,
  FIELD,
  RULES,
} from './content.js';
import { volunteerForm, studyWeek, onlineTest, packBag, groupTable, routeCards } from './screens.js';

// מיון קורס פרמדיקים צבאיים, קפ״צ (the live official role page, read 13.12.2026, and mitgaisim 13.01.2025):
//   invite (the SMS at home) → booklet (task A: five evenings with the material) → online (task B: the online test; under
//   the game's gate it ends here) → waiting (the call-up for the in-person day) → pack (the bag)
//   → arrival (the gate and the form) → lecture (a talk and questions) → group (task C: the group table, and ten seconds
//   alone) → interview (a קפ״צ commander) → results (the SMS, the waiver, the road ahead)
//   → fromthefield (optional epilogue for whoever did not pass: the course for serving combat soldiers, official 23.12.2025).

export const STEPS = ['invite', 'booklet', 'online', 'waiting', 'pack', 'arrival', 'lecture', 'group', 'interview', 'results', 'fromthefield'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};
const fact = (game, key) => game.ui.fact(FACTS[key].title, FACTS[key].points);
const monthOf = (state) => (WINDOWS.find((w) => w.id === state.window) ?? WINDOWS[0]).clock;

/** Back in the bedroom, by day or by night. */
function atHome(game, time, label, minutes) {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** 0..1 for "command": best inside the good zone, a penalty for taking over, low when nobody heard you. */
function commandScore(cmd) {
  const { silent, low, high } = RULES.cmdZone;
  if (cmd > high) return Math.max(0.3, 0.7 - (cmd - high) / 50);
  if (cmd >= low) return 1;
  if (cmd >= silent) return 0.5 + (0.5 * (cmd - silent)) / (low - silent);
  return 0.2;
}

function groupScore(state) {
  const t = state.table;
  const parts = RULES.groupParts;
  const medical = CASUALTIES.find((c) => c.id === t.pick)?.score ?? 0;
  const raw =
    parts.cmd * commandScore(t.cmd) +
    parts.team * clamp01((t.team - 20) / 50) +
    parts.emp * clamp01((t.emp - 20) / 40) +
    parts.solo * (t.decided ? 1 : 0) +
    parts.medical * medical;
  return clamp01(raw - (state.hungry ?? 0));
}

/** What the player really did in the five evenings (an `id` of INTERVIEW.study). */
function studyTruth(study) {
  const nights = study.plan.map((act, k) => [act, k]).filter(([act]) => act === 'chem' || act === 'med');
  if (!nights.length || nights.every(([, k]) => k === 4)) return 'last';
  if (new Set(nights.map(([act]) => act)).size < 2) return 'one';
  return study.practice ? 'both-practice' : 'both';
}

/**
 * Dev only (?step=…): the steps before the chosen one were skipped, so fill what the later steps read (only the keys that
 * are missing) with a good day.
 */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const fill = {
    who: 'm',
    window: 'winter',
    study: { plan: ['chem', 'med', 'rest', 'chem', 'med'], seen: [...CARDS.chem, ...CARDS.med].map((c) => c.id), practice: false, focus: 0.94, out: false },
    test: { right: 11, alone: 11, answered: 12, helped: false, timeouts: 0 },
    online: (11 / 12) * 0.94,
    bag: BAG.filter((b) => b.need).map((b) => b.id),
    hungry: 0,
    asked: [],
    table: { cmd: 55, team: 70, emp: 45, actions: ['order', 'sum'], decided: true, timeLeft: 5, pick: 'c1', out: 'alon' },
    group: 0.9,
    interview: 0.9,
    redFlag: false,
    final: 0.88,
    passed: true,
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
}

// ---------- Home: the call-up, the material, the online test ----------

async function invite(game) {
  const { ui, state } = game;
  atHome(game, 'night', 'בבית', 19 * 60 + 30);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'סימנתי רפואה בשאלון ההעדפות. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  const w = await ui.talk('אני', 'יש שני חלונות מיון בשנה (רשמי, 13.01.2025). באיזה אני?', WINDOWS.map((x) => x.label));
  state.window = WINDOWS[w].id;
  game.setClock(`${monthOf(state)} · בבית`, 19 * 60 + 42);

  await phone(game);
  await smsPanel(ui, SMS.invite);
  await fact(game, 'invite');
  if (state.who === 'f') await fact(game, 'girls');

  // The thresholds of the role page, against what the player got in the earlier stages.
  const tzav = loadResults('tzav-rishon');
  const low = [];
  if (tzav?.profile != null && tzav.profile < 72) low.push(`פרופיל ${tzav.profile} (צריך 72)`);
  if (tzav?.dapar != null && tzav.dapar < 70) low.push(`דפ״ר ${tzav.dapar} (צריך 70)`);
  if (tzav?.hebrew != null && tzav.hebrew < 8) low.push(`עברית ${tzav.hebrew} (צריך 8)`);
  const maa = state.who === 'f' ? loadResults('yom-hamaa')?.scores : null;
  if (maa?.command != null && maa.command < 3) low.push(`פיקוד ${maa.command} (לבנות צריך 3)`);
  if (maa?.team != null && maa.team < 3) low.push(`עבודת צוות ${maa.team} (לבנות צריך 3)`);
  if (low.length) {
    state.demo = 'data';
    await ui.talk('אני', `לפי הנתונים שלי מהשלבים הקודמים: ${low.join(', ')}. במציאות לא הייתי מוזמן/ת למיון הזה. במשחק ממשיכים, כהדגמה.`);
  }

  const only = await ui.talk('אני', 'עוד שאלה מהאזור האישי: בן/בת יחיד/ה להורים?', ['לא', 'כן, בן/בת יחיד/ה']);
  if (only === 1) {
    const signed = await volunteerForm(game);
    if (!signed) {
      state.demo ??= 'volunteer';
      await ui.talk('אני', 'רשמי: בנים ובנות יחידים צריכים לחתום על הצהרת התנדבות. בלי החתימה, במציאות לא ממשיכים. במשחק ממשיכים, כהדגמה.');
    } else ui.toast('ההצהרה נשלחה.');
  }
  game.save('invite');
}

async function booklet(game) {
  const { ui, player, state } = game;
  await fact(game, 'process');
  game.setClock(`${monthOf(state)} · בבית`, 20 * 60);
  ui.setObjective('לשבת עם החומר', 'הכיסא מול השולחן');
  game.setTarget(groundTarget(HOME_SPOTS.chair, 1.2));
  await game.waitInteract('chair');
  game.setTarget(null);
  player.sit({ x: HOME_SPOTS.chair.x, z: HOME_SPOTS.chair.z, exit: { x: HOME_SPOTS.chair.x - 0.7, z: HOME_SPOTS.chair.z + 0.3 } }, 0);
  state.study = await studyWeek(game);
  player.standUp(false);
  await fact(game, 'material');
  game.save('booklet');
}

async function online(game) {
  const { ui, state } = game;
  await ui.interlude('למחרת, בערב. הקישור למבחן הגיע…', 1500);
  atHome(game, 'night', `${monthOf(state)} · בבית`, 18 * 60 + 5);
  await phone(game, 'הקישור למבחן');
  await smsPanel(ui, SMS.test);
  await sitAtDesk(game, 'להתחיל את המבחן');
  state.test = await onlineTest(game, { seen: new Set(state.study?.seen ?? []) });
  leaveDesk(game);
  state.online = (state.test.right / QUESTIONS.length) * (state.study?.focus ?? RULES.focus.start);
  if (state.test.right === QUESTIONS.length && !state.test.helped) ui.toast('נראה שהחומר ישב טוב.', 2400);
  await fact(game, 'online');
  if (state.online < RULES.gate) {
    state.stage = 'gate';
    game.save('interview'); // a refresh goes straight to the results
    game.jumpTo('results');
    return;
  }
  game.save('online');
}

async function waiting(game) {
  const { ui, state } = game;
  await ui.interlude('עוברים כמה שבועות…', 1700);
  atHome(game, 'day', `${monthOf(state)} · בבית`, 16 * 60 + 20);
  await phone(game, 'מסרון חדש');
  await smsPanel(ui, SMS.day);
  ui.toast('עברת את המבחן המקוון. עכשיו היום הפרונטלי.', 2800);
  game.save('waiting');
}

// ---------- The in-person day ----------

async function pack(game) {
  const { ui, state } = game;
  await ui.interlude('ערב לפני יום המיון…', 1400);
  atHome(game, 'night', 'יום א׳', 21 * 60 + 30);
  const packed = await packBag(game);
  state.bag = [...packed];
  const missing = BAG.filter((b) => b.need && !packed.has(b.id));
  const extra = BAG.filter((b) => !b.need && packed.has(b.id));
  // The game's own: a day of about nine hours without food or water costs a little in the group part.
  state.hungry = ['food', 'drink'].filter((id) => !packed.has(id)).length * RULES.hungry;
  if (!missing.length) ui.toast('יש הכול: זימון, תעודה, אוכל ושתייה.', 2800);
  else ui.toast(`נשאר בבית: ${missing.map((b) => b.label).join(', ')}.`, 3200);
  for (const b of extra) if (b.line) await ui.talk('אני', `${b.label}: ${b.line}`);
  if (extra.some((b) => b.note === 'nofit')) {
    state.sawNofit = true;
    await fact(game, 'nofit');
  }
  game.save('pack');
}

async function arrival(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  await ui.interlude('יום ב׳, 06:20. נוסעים למיון…', 1500);
  game.setClock('יום ב׳', 6 * 60 + 20);
  await leaveHome(game);
  game.setClock('יום המיון', 7 * 60 + 50);
  const forgot = [!bag.has('callup') && 'הזימון', !bag.has('id') && 'התעודה המזהה'].filter(Boolean);
  const parallel = await roomScene(game, { place: 'בסיס של חיל הרפואה · השער · 07:50', bg: 'kh-entrance', who: { ...GUARD } }, async (api) => {
    await api.say('בוקר טוב. מיון קפ״צ? זימון ותעודה מזהה, בבקשה.');
    if (forgot.length) {
      await api.ask('…', [`אוי. ${forgot.join(' ו')} נשאר${forgot.length > 1 ? 'ו' : ''} בבית`]);
      await api.say('אז צריך לברר מולם. תחכה/י בצד.');
      api.setScene('השער · 08:20', { ...CLERK }, 'kh-entrance');
      await api.say('מצאתי אותך ברשימה. אפשר להיכנס, אבל כולם כבר באמצע הטפסים.');
    } else await api.say('הכול בסדר. ישר ושמאלה, לאולם.');
    api.setScene(`מילוי טפסים · ${forgot.length ? '08:25' : '08:00'}`, { ...CLERK }, 'kh-corridor');
    await api.say('ברוכים הבאים ליום המיון של הקפ״צ. קודם טופס קצר, ואז הרצאה, עבודה בקבוצה וריאיון. מסיימים בערך בחמש.');
    const k = await api.ask('שאלה אחת מהטופס: יש לך זימון למיון אחר באותה תקופה?', ['לא, רק הקפ״צ', 'כן, לגיבוש']);
    if (k === 1) await api.say('הבנתי. אני רושמת, ומישהו יבדוק את זה מולך.');
    else await api.say('מצוין. אפשר להיכנס לאולם.');
    if (state.hungry) await api.say('(שכחתי אוכל או שתייה, ויש לפניי בערך תשע שעות. זה יורגש בעבודה בקבוצה.)', 'אני');
    return k === 1;
  });
  state.parallel = parallel;
  if (parallel) await fact(game, 'parallel');
  await fact(game, 'oldday');
  ui.setObjective('יום המיון של הקפ״צ', 'הרצאה · קבוצה · ריאיון');
  game.save('arrival');
}

async function lecture(game) {
  const { ui, state } = game;
  game.setClock('יום המיון', 9 * 60);
  const asked = await roomScene(game, { place: 'אולם ההרצאות · 09:00', bg: 'kh-interview', who: { ...LECTURER } }, async (api) => {
    for (const line of LECTURE) await api.say(line);
    const left = [...LECTURE_QS];
    const done = [];
    while (done.length < 2) {
      const k = await api.ask(done.length ? 'עוד שאלה אחת?' : 'מי רוצה לשאול?', [...left.map((x) => x.q), done.length ? 'אין לי עוד שאלות' : 'לא שואל/ת']);
      if (k >= left.length) break;
      const [item] = left.splice(k, 1);
      done.push(item);
      await api.say(item.a);
    }
    await api.say('יופי. הפסקה קצרה, ואז מתחלקים לקבוצות של שמונה.');
    return done.map((x) => x.id);
  });
  state.asked = asked;
  if (asked.length) ui.toast(`+מעורבות (של המשחק): שאלת ${asked.length === 1 ? 'שאלה אחת' : 'שתי שאלות'}.`, 2600);
  for (const id of asked) {
    const key = LECTURE_QS.find((x) => x.id === id).fact;
    if (key !== 'nofit' || !state.sawNofit) await fact(game, key);
  }
  await fact(game, 'seek');
  game.save('lecture');
}

async function group(game) {
  const { state } = game;
  game.setClock('יום המיון', 11 * 60);
  state.table = await groupTable(game, { who: state.who });
  state.group = groupScore(state);
  game.save('group');
}

/** Which version of the last question fits what happened at the table. */
function dynVariant(table) {
  if (table.cmd > RULES.cmdZone.high) return 'over';
  if (table.cmd <= RULES.cmdZone.silent) return 'silent';
  return table.decided ? 'middle' : 'late';
}

async function interview(game) {
  const { state } = game;
  game.setClock('יום המיון', 14 * 60 + 30);
  const result = await roomScene(game, { place: 'חדר ריאיון · 14:30', bg: 'kh-small-room', who: { ...INTERVIEWER } }, async (api) => {
    const scores = [];
    let redFlag = false;
    let admitted = false;
    const ask = async (item) => {
      const order = shuffle(item.choices);
      dev(item.choices.reduce((a, b) => (b.score > a.score ? b : a)).text);
      const k = await api.ask(item.q, order.map((c) => c.text));
      dev(null);
      return order[k];
    };
    await api.say(`שלום, אני ${INTERVIEWER.name}. הייתי מפקד קפ״צ, והיום אני במילואים. בוא/י נדבר.`);
    scores.push((await ask(INTERVIEW.why)).score);

    // The story about the studying, against the five evenings. Saying more than you did costs a lot.
    const truth = INTERVIEW.study.choices.find((c) => c.id === studyTruth(state.study));
    const stories = shuffle(INTERVIEW.study.choices);
    dev(truth.text);
    const told = stories[await api.ask(INTERVIEW.study.q, stories.map((c) => c.text))];
    dev(null);
    state.studyLie = told.rank > truth.rank;
    scores.push(state.studyLie ? 0.1 : told.score);
    if (state.studyLie) await api.say('(המראיין שואל שאלה קטנה על החומר, מחכה לתשובה, ורושם משהו.)', '');

    scores.push((await ask(INTERVIEW.command)).score);
    scores.push((await ask(INTERVIEW.care)).score);

    if (state.test?.helped) {
      await api.say('(המראיין מסתכל בדוח של המבחן המקוון. באמצע המבחן התשובות נעשו פתאום מושלמות.)', '');
      const c = await ask(INTERVIEW.helped);
      scores.push(c.score);
      redFlag = Boolean(c.red);
      admitted = !redFlag;
      await api.say(redFlag ? 'אוקיי. רשמתי.' : 'תודה על הכנות. את התשובות מהרגע שקיבלת עזרה אני לא סופר. את כל השאר כן.');
    } else scores.push((await ask(INTERVIEW.stuck)).score);

    const variant = dynVariant(state.table);
    scores.push((await ask({ q: INTERVIEW.dyn[variant], choices: INTERVIEW.dyn.choices[variant] })).score);
    if (state.who === 'f') scores.push((await ask(INTERVIEW.girls)).score);
    await api.say('תודה. התשובה תגיע במסרון. לפי הכתבה מ־2017, זה לוקח בערך חודש.');
    return { score: mean(scores), redFlag, admitted };
  });

  state.interview = clamp01(result.score + (state.asked?.length ?? 0) * RULES.question);
  state.redFlag = result.redFlag;
  state.admitted = result.admitted;
  // Admitted help: only the answers given alone count.
  if (result.admitted) state.online = (state.test.alone / QUESTIONS.length) * (state.study?.focus ?? 1);
  const w = RULES.weights;
  state.final = w.online * state.online + w.group * state.group + w.interview * state.interview;
  state.passed = state.final >= RULES.pass && !state.redFlag;
  game.save('interview');
}

// ---------- The answer ----------

/** Why the answer was "no", in one or two lines: the weakest part, by the game's own numbers. */
function reasons(state) {
  if (state.redFlag) return ['בריאיון שאלו אותך ישירות אם קיבלת עזרה במבחן, ואמרת שלא. במשחק זה דגל אדום: לא עוברים, בלי קשר לציון.'];
  const list = [`הציון המשוקלל: ${pct(state.final)}. הסף של המשחק: ${pct(RULES.pass)}.`];
  const weak = [
    ['online', state.online],
    ['group', state.group],
    ['interview', state.interview],
  ].sort((a, b) => a[1] - b[1])[0][0];
  const t = state.table ?? {};
  if (weak === 'online') {
    list.push(
      state.admitted
        ? `החלק החלש: המבחן המקוון. אחרי שהודית בעזרה נספרו רק ${state.test.alone} התשובות הנכונות שענית לבד.`
        : `החלק החלש: המבחן המקוון (${state.test?.right ?? 0} מתוך ${QUESTIONS.length}). ערב לימוד נוסף, או ערב מנוחה במקום ערב רצוף, היו עוזרים.`,
    );
  } else if (weak === 'group') {
    if (t.cmd > RULES.cmdZone.high) list.push('החלק החלש: השולחן הקבוצתי. לקחת את כל המקום, ואחרים כמעט לא דיברו.');
    else if (t.cmd <= RULES.cmdZone.silent) list.push('החלק החלש: השולחן הקבוצתי. כמעט לא שמעו אותך.');
    else if (!t.decided) list.push('החלק החלש: השולחן הקבוצתי. בסבב האחרון לא החלטת בזמן.');
    else list.push('החלק החלש: השולחן הקבוצתי. פחות הקשבה וסיכום, או החלטה פחות טובה בסוף.');
  } else list.push(state.studyLie ? 'החלק החלש: הריאיון. סיפרת על הלימוד יותר ממה שעשית, וזה נרשם.' : 'החלק החלש: הריאיון. חיפשו תשובות שמראות הקשבה, אחריות ולמידה מטעויות.');
  return list;
}

function demoLine(state) {
  if (state.demo === 'data') return 'הדגמה בלבד: לפי הנתונים שלך מהשלבים הקודמים, במציאות לא היה מגיע זימון.';
  if (state.demo === 'volunteer') return 'הדגמה בלבד: בלי הצהרת ההתנדבות, במציאות לא היית ממשיך/ה.';
  return '';
}

function leave(choice) {
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

async function results(game) {
  const { ui, state } = game;
  const gate = state.stage === 'gate';
  await ui.interlude(gate ? 'כמה ימים אחרי המבחן…' : 'עובר בערך חודש…', 1800);
  atHome(game, 'day', 'בבית', 16 * 60 + (gate ? 20 : 40));
  await phone(game, 'התשובה הגיעה');
  await smsPanel(ui, gate ? SMS.stop : state.passed ? SMS.fit : SMS.unfit);

  let outcome;
  let headline;
  let detail;
  let placed = false;
  if (gate) {
    outcome = 'gate';
    headline = 'המיון נגמר אחרי המבחן המקוון';
    detail = [
      `${state.test?.right ?? 0} תשובות נכונות מתוך ${QUESTIONS.length}, כפול ריכוז ×${(state.study?.focus ?? 1).toFixed(2)}: ${pct(state.online)}. הסף של המשחק: ${pct(RULES.gate)}.`,
      'רשמי: המבחן המקוון הוא השלב הראשון. לא פורסם אם יש בו סף, ומה הוא.',
    ];
  } else if (!state.passed) {
    outcome = state.redFlag ? 'redflag' : 'unfit';
    headline = 'לא נמצאת מתאים/ה לקפ״צ';
    detail = reasons(state);
  } else {
    await fact(game, 'answer');
    const k = await ui.talk('אני', 'עברתי. יש שבוע לחתום על ויתור. מה עושים?', ['ממשיך/ה לקורס', 'חותם/ת ויתור']);
    if (k === 1) {
      outcome = 'waiver';
      headline = 'נמצאת מתאים/ה, וחתמת ויתור';
      detail = ['השיבוץ ממשיך כרגיל, לפי הנתונים ושאלון ההעדפות (הסקה של המשחק, אין מקור ספציפי לקפ״צ).'];
    } else {
      outcome = 'placed';
      placed = true;
      headline = 'התקבלת: חניך/ת קפ״צ';
      detail = ['הדרך: קד״צ, טירונות, לימודים עיוניים, בתי חולים והשלמה. בסוף: פרמדיק/ית בתפקיד לוחם/ת (רשמי, דף התפקיד).'];
    }
  }
  if (state.demo) detail.push(demoLine(state));
  ui.setObjective('סוף המיון', headline);
  saveResults('paramedics', { outcome, placed, demo: state.demo ?? null, online: state.online ?? null, group: state.group ?? null, final: state.final ?? null });
  unlock('paramedics-done');
  if (placed) unlock('paramedics-placed');
  game.save('interview'); // a refresh comes back to the answer

  if (placed) {
    await routeCards(game, {
      eyebrow: 'אחרי ההודעה · מה באמת מחכה',
      title: 'הדרך של קפ״צ',
      sub: 'כל כרטיס עם המקור והתאריך שלו. במקומות שהמקורות לא מסכימים, זה כתוב.',
      keys: ['course', 'warchange', 'lotar', 'finalex', 'after', 'advance', 'dropout2017'],
    });
  }

  const failed = outcome === 'gate' || outcome === 'unfit' || outcome === 'redflag';
  const lines = [
    ['מבחן מקוון', state.admitted ? `${state.test.alone} לבד מתוך ${QUESTIONS.length}` : `${state.test?.right ?? 0} מתוך ${QUESTIONS.length} נכונות`],
    ['ריכוז', `×${(state.study?.focus ?? 1).toFixed(2)}`],
  ];
  if (gate) lines.push(['ציון המבחן', `${pct(state.online)} · סף ${pct(RULES.gate)}`]);
  else {
    const t = state.table ?? {};
    const casualty = CASUALTIES.find((c) => c.id === t.pick);
    lines.push(
      ['ציון המבחן', pct(state.online)],
      ['פיקוד בקבוצה', `${t.cmd ?? '—'} מתוך 100 · טוב: ${RULES.cmdZone.low} עד ${RULES.cmdZone.high}`],
      ['ההחלטה לבד', casualty ? casualty.title : 'לא החלטת בזמן'],
      ['שולחן קבוצתי', pct(state.group)],
      ['ריאיון', pct(state.interview)],
      ['משוקלל', `${pct(state.final)} · סף ${pct(RULES.pass)}`],
    );
  }
  const choice = await answerPhone(ui, {
    from: 'צה״ל · מיונים',
    time: gate ? 'כמה ימים אחרי המבחן' : 'חודש אחרי יום המיון',
    headline,
    detail,
    lines,
    note: gate
      ? 'המספרים, השאלות והסף הם של המשחק. במציאות יש 50 שאלות, וציון המעבר לא פורסם.'
      : 'הציונים, המשקלות (מבחן 35%, קבוצה 35%, ריאיון 30%) והסף הם של המשחק. במציאות לא פורסם איך מחליטים, רק שהסיכויים "נמוך" ושעובר "רק אחוז מצומצם".',
    buttons: [
      ...(failed ? [{ id: 'field', label: 'שנה אחר כך…' }] : []),
      { id: 'again', label: 'לנסות שוב', secondary: failed },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  if (choice === 'field') {
    state.toField = true;
    game.save('results');
    return;
  }
  if (failed) await fact(game, 'notfit');
  leave(choice);
}

// ---------- Epilogue: from the field ----------

async function fromthefield(game) {
  const { ui, state } = game;
  // Only from the answer phone ("שנה אחר כך…"), or with ?step=fromthefield in dev.
  if (!state.toField && game.resume?.devStep !== 'fromthefield') return;
  const f = state.who === 'f';
  await ui.interlude('שנה אחר כך. את/ה לוחם/ת בגדוד…', 2200);
  game.setClock('בגדוד', 2 * 60 + 10);
  ui.setObjective('אפילוג: שנה אחר כך', 'לילה של הגנה');

  document.body.classList.add('pm-field');
  const wants = await roomScene(game, { place: 'עמדת שמירה · 02:10 (תרחיש של המשחק)', who: { ...MEDIC } }, async (api) => {
    await api.say('ער/ה? יופי. תגיד/י, פעם סיפרת לי שניסית להתקבל לקפ״צ.');
    const k = await api.ask(`שמעתי שמתחיל קורס פרמדיקים ללוחמים. נראה לי ש${f ? 'את מתאימה' : 'אתה מתאים'}.`, ['"תודה רבה, אבל אין סיכוי."', '"תבדוק לי."']);
    if (k === 1) {
      await api.say('סגור. אני מדבר עם רופאת החטיבה.');
      return true;
    }
    await api.say('ככה בדיוק ענה גם לוחם אחד בכתבה, ואחרי המיונים הוא כבר חתם קבע. תחשוב/י על זה עד הבוקר.');
    const m = await api.ask('בוקר. נו, חשבת?', ['"טוב. תבדוק לי."', '"חשבתי. טוב לי בגדוד."']);
    await api.say(m === 0 ? 'ידעתי. אני מדבר עם רופאת החטיבה.' : 'סבבה לגמרי. גם זו תשובה.');
    return m === 0;
  });
  document.body.classList.remove('pm-field');

  let accepted = false;
  let score = null;
  if (wants) {
    game.setClock('בגדוד', 11 * 60);
    score = await roomScene(game, { place: 'מיון ביחידה · 11:00 (של המשחק)', bg: 'kh-small-room', who: { ...UNIT_CMDR } }, async (api) => {
      const got = [];
      await api.say('שלום. הפרמדיק שלכם המליץ עליך. שתי שאלות, ואז נחליט.');
      for (const item of FIELD.questions) {
        const choices = shuffle(item.choices.filter((c) => !c.ifOnline || (state.online ?? 0) >= 0.6));
        dev(choices.reduce((a, b) => (b.score > a.score ? b : a)).text);
        const k = await api.ask(item.q, choices.map((c) => c.text));
        dev(null);
        got.push(choices[k].score);
      }
      const v = mean(got);
      await api.say(v >= RULES.fieldPass ? 'מצוין. אני ממליצה עליך לקורס.' : 'תודה על הכנות. הפעם אני לא ממליצה. אפשר לבוא שוב.');
      return v;
    });
    accepted = score >= RULES.fieldPass;
  }
  if (accepted) unlock('paramedics-field');
  saveResults('paramedics', { ...(loadResults('paramedics') ?? {}), epilogue: wants ? (accepted ? 'accepted' : 'declined') : 'stayed' });
  game.save('results');

  await routeCards(game, {
    eyebrow: 'מה מזה אמיתי',
    title: 'הדלת מהשטח',
    sub: 'הסצנות והריאיון ביחידה הם של המשחק. הקורס ללוחמים אמיתי.',
    keys: ['incombat', 'ranks2026'],
  });
  const headline = accepted ? 'קפ״צ ללוחמים: התקבלת' : wants ? 'הפעם לא המליצו עליך' : 'נשארת בגדוד';
  ui.setObjective('סוף האפילוג', headline);
  const choice = await answerPhone(ui, {
    from: 'הגדוד · רפואה',
    time: 'שנה אחרי המיון הראשון',
    headline,
    detail: [
      accepted ? 'יש יותר מדרך אחת לאותו תפקיד.' : wants ? 'במשחק צריך שתי תשובות טובות בריאיון ביחידה.' : 'גם לוחם/ת בגדוד זו תשובה מצוינת.',
      'רשמי (23.12.2025): המסלול ללוחמים הופעל לראשונה ב־2025. לא נמצא אם נפתח שוב.',
      state.demo ? demoLine(state) : '',
    ],
    lines: score == null ? [] : [['ריאיון ביחידה', `${pct(score)} · סף ${pct(RULES.fieldPass)}`]],
    note: 'האפילוג, הריאיון ביחידה והסף הם של המשחק.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  leave(choice);
}

const STEP_HANDLERS = { invite, booklet, online, waiting, pack, arrival, lecture, group, interview, results, fromthefield };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
