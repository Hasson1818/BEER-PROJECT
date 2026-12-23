import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { FACTS, MONTH_NAMES, EXAM_DATES, TRACKS, STATEMENTS, SCALE, PSYCH, GRAD, INTERVIEW, CONSISTENCY_Q, INSTITUTIONS, SECURITY } from './content.js';
import { psychScore } from './exam.js';
import {
  hint,
  statusPanel,
  examDateScreen,
  psychometricExam,
  atudaForm,
  committeeRoom,
  tasksQuestionnaire,
  institutionScreen,
  depositLetter,
  packBag,
  enlistChain,
} from './screens.js';

// מיון פסגות (atuda booklets 2024–2027, the program site, mitgaisim 12.2026, NITE 12.2026):
//   intro (summer before grade 12; "פסגות ≠ 8200"; no invitation) → date (pick a psychometric date) → exam (the
//   test, if it is before the registration) → register (the atuda form, until 28.2) → retake (April: the last date)
//   → committeeA (without you: dapar 70, psychometric 675, psagot at the top) → personality (online, "no need to
//   prepare") → interview (a sorting psychologist and a graduate) → committeeB (without you) → institution (the
//   university, and the deposit you shouldn't pay) → security (a step on the program site, no details) → final
//   (by the end of September) → decision (accept / another track / cancel) → enlist (October) → results.

export const STEPS = ['intro', 'date', 'exam', 'register', 'retake', 'committeeA', 'personality', 'interview', 'committeeB', 'institution', 'security', 'final', 'decision', 'enlist', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const clamp = (v) => Math.max(0, Math.min(1, v));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => `${Math.round((v ?? 0) * 100)}%`;
const trackName = (id) => TRACKS.find((t) => t.id === id)?.label ?? '—';
const isPsagot = (id) => Boolean(TRACKS.find((t) => t.id === id)?.psagot);

// The game's own bars (official: the thresholds 675 and 70 only).
const PSY_BAR = 675;
const DAPAR_BAR = 70;
const BAR_B = 0.55;
const BAR_FINAL = 0.7;

/** Day or night in the bedroom, with the month on the HUD. */
function setScene(game, { night = false, label, minutes }) {
  game.sky.setTime(night ? 'night' : 'day');
  game.world.setOutside(night ? 'night' : 'day');
  game.setClock(label, minutes);
}

/** Stand up from the laptop, and don't leave "open the laptop" on the HUD. */
function stand(game, text = 'מחכים לשלב הבא', sub = 'ההודעות מגיעות לטלפון') {
  leaveDesk(game);
  game.ui.setObjective(text, sub);
}

/** Leave the stage for the results screen with an outcome. */
function end(game, out) {
  game.state.out = out;
  game.save('enlist');
  game.jumpTo('results');
}

/** The status on the phone; "לבטל מועמדות" asks once more and ends the stage. Returns true if cancelled. */
async function status(game, opts) {
  const { ui } = game;
  await phone(game, 'עדכון באזור האישי');
  for (;;) {
    const r = await statusPanel(ui, opts);
    if (r !== 'cancel') return false;
    const k = await ui.talk('אני', 'לבטל את המועמדות לפסגות? (רשמי: אפשר לבטל בכל שלב עד הקבלה)', ['כן, לבטל', 'לא, ממשיכים']);
    if (k === 0) {
      end(game, 'cancel');
      return true;
    }
  }
}

function best(state) {
  return Math.max(0, ...(state.attempts ?? []).map((a) => a.score));
}

/** Walk out, sit the test in a hall, come back, and get the score some weeks later. */
async function takeExam(game, dateId) {
  const { ui, state, player } = game;
  const date = EXAM_DATES.find((d) => d.id === dateId);
  await ui.interlude(`${MONTH_NAMES[date.month]}. יום הבחינה…`, 1600);
  setScene(game, { label: `${MONTH_NAMES[date.month]} · יום הבחינה`, minutes: 7 * 60 + 40 });
  await leaveHome(game, 'יוצאים לבחינה');
  await roomScene(game, { place: 'אולם בחינה (אופייני, של המשחק) · 08:15', bg: 'kh-corridor', who: { name: 'בוחנת', title: 'משגיחה באולם', icon: '🧑‍🏫' } }, async (api) => {
    await api.say('בוקר טוב. תעודה מזהה, ולשבת לפי המספר. טלפונים כבויים בתיק, התיק ליד הקיר.');
    await api.say(date.two ? 'זו בחינה דו־תחומית: קודם מטלת כתיבה, ואחר כך פרקי חשיבה מילולית וכמותית. אין פרק אנגלית.' : 'שלושה תחומים: מילולי, כמותי ואנגלית. בהצלחה.');
  });
  const r = await psychometricExam(game, { two: date.two, dateLabel: date.label.split(' ')[0] });
  const score = psychScore(r.results, r.writing, date.two);
  state.attempts = [...(state.attempts ?? []), { date: date.id, two: date.two, score, writing: r.writing }];
  state.practiced = (state.practiced ?? 0) + r.practiced;
  await ui.interlude('כמה שבועות אחר כך…', 1500);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  setScene(game, { label: `${MONTH_NAMES[Math.min(15, date.month + 1)]} · בבית`, minutes: 16 * 60 + 30 });
  await phone(game, 'הודעה על הציון');
  await smsPanel(ui, {
    from: 'הציון בבחינה הפסיכומטרית · של המשחק',
    time: `${MONTH_NAMES[Math.min(15, date.month + 1)]} · 16:30`,
    text: [`הציון שלך: ${score}`, date.two ? 'מבנה דו־תחומי (מילולי וכמותי, 200–800).' : 'מבנה תלת־תחומי (200–800).', `סף פסגות: ${PSY_BAR} (רשמי).`],
  });
  if (score >= PSY_BAR) await ui.talk('אני', `${score}. מעל ${PSY_BAR}. עברתי את הסף.`);
  else await ui.talk('אני', `${score}. פחות מ־${PSY_BAR}.`);
  if (date.two && score >= PSY_BAR) await ui.talk('אני', '(רק רגע: לא פורסם אם 675 חל כמו שהוא גם על הציון הדו־תחומי. במשחק כן.)');
  return score;
}

// ---------- 0. The summer before grade 12 ----------

async function intro(game) {
  const { ui, player, state } = game;
  setScene(game, { night: true, label: 'יולי · הקיץ שבין י״א לי״ב', minutes: 21 * 60 + 10 });
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  await ui.fadeIn();
  await ui.talk('אני', 'עוד שנה מסיימים י״ב. כולם מדברים על זימונים למיונים, ולי לא הגיע כלום.');
  await phone(game, 'הודעה בקבוצה של השכבה');
  await ui.talk('יואב · וואטסאפ', '"שמעתם? פסגות זה של 8200. מחכים שיזמינו אותך, ואם לא הזמינו, לא הגעת."');
  const k = await ui.talk('אני', 'מה עונים לו?', ['"נכון, מחכים לזימון"', '"לא. פסגות זה מפא״ת, ונרשמים לבד דרך העתודה"', '"אין לי מושג. בודק/ת"']);
  state.mythRight = k === 1;
  if (k === 1) await ui.talk('אני', 'בדקתי בחוברת העתודה ובאתר של פסגות. פסגות היא תוכנית של מפא״ת, ואין בה זימון בכלל.');
  else await ui.talk('אני', 'רגע, בדקתי בחוברת העתודה ובאתר של פסגות. הוא טועה: פסגות היא תוכנית של מפא״ת, ואין בה זימון בכלל.');
  await ui.fact(FACTS.myth.title, FACTS.myth.points);
  await ui.fact(FACTS.gates.title, FACTS.gates.points);
  const tzav = loadResults('tzav-rishon');
  if (tzav?.dapar != null) {
    state.dapar = tzav.dapar;
    state.daparFrom = 'tzav';
    ui.toast(`הדפ״ר שלך מהצו הראשון במשחק: ${tzav.dapar}. הסף הרשמי: ${DAPAR_BAR}.`, 4200);
  } else {
    const d = await ui.talk('אני', 'מה היה הדפ״ר שלי בצו הראשון?', ['80–90', '70–79', 'מתחת ל־70']);
    state.dapar = [85, 74, 60][d];
    state.daparFrom = 'self';
  }
  if (state.dapar < DAPAR_BAR) await ui.talk('אני', `(הסף הרשמי הוא דפ״ר ${DAPAR_BAR}. במשחק אפשר להמשיך, אבל ועדה א׳ מסננת לפי הנתונים הצבאיים.)`);
  game.save('intro');
}

// ---------- 1. Which psychometric date ----------

async function date(game) {
  const { ui, state } = game;
  setScene(game, { night: true, label: 'יולי · בבית', minutes: 21 * 60 + 40 });
  await sitAtDesk(game, 'שב/י ליד המחשב: הרשמה לפסיכומטרי');
  await ui.fact(FACTS.psycho.title, FACTS.psycho.points);
  state.date = await examDateScreen(game);
  const d = EXAM_DATES.find((x) => x.id === state.date);
  stand(game);
  if (d.id === 'apr') await ui.talk('אני', 'אפריל. זה אחרי סגירת הרישום, אז נרשמים לעתודה לפני שנבחנים. ואם לא אגיע ל־675, אין מועד אחר.');
  else if (d.two) await ui.talk('אני', 'דצמבר: המבנה החדש, בלי אנגלית. ואם לא הולך, נשאר עוד אפריל.');
  else await ui.talk('אני', `${d.label.split(' ')[0]}. המבנה הישן, עם אנגלית. ואם לא הולך, יש עוד מועדים.`);
  game.save('date');
}

// ---------- 2. The test (when it is before the registration) ----------

async function exam(game) {
  const { ui, state } = game;
  if (!state.date) state.date = 'sep';
  if (state.date === 'apr') {
    ui.toast('הבחינה שלך באפריל. קודם הרישום לעתודה.', 2600);
    game.save('exam');
    return;
  }
  await takeExam(game, state.date);
  game.save('exam');
}

// ---------- 3. The atuda form ----------

async function register(game) {
  const { ui, state } = game;
  const month = state.date === 'dec' ? 6 : 4;
  setScene(game, { night: true, label: `${MONTH_NAMES[month]} · בבית`, minutes: 20 * 60 + 15 });
  await ui.fact(FACTS.timeline.title, FACTS.timeline.points);
  const when = await ui.talk('אני', `${MONTH_NAMES[month]}. שאלון ההרשמה לעתודה פתוח עד 28.2. מתי ממלאים?`, ['עכשיו', 'יש זמן. בסוף פברואר']);
  state.lastMinute = when === 1;
  if (state.lastMinute) {
    await ui.interlude('ינואר… פברואר… 28 בפברואר, 22:30. רגע, הטופס!', 2000);
    setScene(game, { night: true, label: '28 בפברואר · בבית', minutes: 22 * 60 + 30 });
  }
  await sitAtDesk(game, state.lastMinute ? 'מהר למחשב: הרישום נסגר בחצות' : 'שב/י ליד המחשב: טופס העתודה');
  const f = await atudaForm(game, { lastMinute: state.lastMinute, month, aprilPending: state.date === 'apr' && !(state.attempts ?? []).length });
  stand(game);
  if (!f.submitted) {
    await ui.talk('אני', 'חצות. הרישום נסגר. ככה זה, ברגע האחרון.');
    end(game, 'late');
    return;
  }
  state.ranking = f.ranking;
  state.parallel = f.parallel;
  state.formMistakes = f.mistakes;
  state.psagotTrack = f.ranking.find(isPsagot) ?? null;
  state.topPsagot = f.ranking.slice(0, 2).some(isPsagot);
  await ui.talk('אני', `נשלח. עדיפות ראשונה: ${trackName(f.ranking[0])}.`);
  await ui.fact(FACTS.register.title, FACTS.register.points);
  game.save('register');
}

// ---------- 4. April: the last date ----------

async function retake(game) {
  const { ui, state } = game;
  const first = !(state.attempts ?? []).length;
  if (first) {
    await takeExam(game, 'apr');
  } else if (best(state) < PSY_BAR) {
    const k = await ui.talk('אני', `הציון שלי ${best(state)}. הסף ${PSY_BAR}. יש עוד מועד אחד: אפריל, דו־תחומי. ניגשים שוב?`, ['ניגש/ת שוב באפריל', 'מוותר/ת על פסגות השנה']);
    if (k === 1) {
      end(game, 'psy');
      return;
    }
    await takeExam(game, 'apr');
  } else {
    game.save('retake');
    return;
  }
  if (best(state) < PSY_BAR) {
    await ui.talk('אני', 'אפריל היה המועד האחרון. פסגות לא פתוחה לי השנה.');
    end(game, 'psy');
    return;
  }
  game.save('retake');
}

// ---------- 5. Committee A, without you ----------

async function committeeA(game) {
  const { ui, state } = game;
  const after = (state.attempts ?? []).some((a) => a.date === 'apr');
  await ui.interlude(after ? 'אחרי ציוני אפריל. ועדה א׳ מתכנסת…' : 'מרץ. ועדה א׳ מתכנסת…', 1700);
  setScene(game, { label: after ? 'מאי · בבית' : 'מרץ · בבית', minutes: 17 * 60 + 5 });
  const psy = best(state);
  const dapar = state.dapar ?? 74;
  const rank = (state.ranking ?? []).findIndex(isPsagot);
  const checks = [
    { label: `דפ״ר (סף רשמי: ${DAPAR_BAR})`, value: dapar, ok: dapar >= DAPAR_BAR },
    { label: `פסיכומטרי (סף רשמי: ${PSY_BAR})`, value: psy, ok: psy >= PSY_BAR },
    { label: 'פסגות בשתי העדיפויות הראשונות (כלל של המשחק)', value: rank >= 0 ? `עדיפות ${rank + 1}` : 'לא דורגה', ok: rank >= 0 && rank < 2 },
  ];
  const passed = checks.every((c) => c.ok);
  await committeeRoom(game, {
    place: `${after ? 'מאי' : 'מרץ'} · מפא״ת · ועדת מיון שלב א׳`,
    title: 'ועדה א׳, בלעדיך',
    checks,
    passed,
    note: 'רשמי: הוועדה מסננת "בהתאם לנתונים הצבאיים ולציוני הפסיכומטרי". כלל העדיפויות כאן של המשחק, לפי ההנחיה "באחת מהעדיפויות הראשונות".',
  });
  await ui.fact(FACTS.committeeA.title, FACTS.committeeA.points);
  if (!passed) {
    await phone(game, 'עדכון באזור האישי');
    await statusPanel(ui, {
      time: `${after ? 'מאי' : 'מרץ'} · 17:05`,
      title: 'לא נמצאת מתאים/ה להמשך בפסגות',
      lines: ['המועמדות לעתודה במגמות האחרות ממשיכה.', 'הנוסח וערוץ ההודעה של המשחק.'],
      month: after ? 10 : 8,
      good: false,
      cancel: false,
      label: 'הבנתי',
    });
    end(game, dapar < DAPAR_BAR ? 'dapar' : psy < PSY_BAR ? 'psy' : 'rank');
    return;
  }
  const cancelled = await status(game, {
    time: `${after ? 'מאי' : 'מרץ'} · 17:05`,
    title: 'עברת את ועדה א׳',
    lines: ['השלב הבא: המיון האישיותי המקוון, ואחריו מיון פסגות (רשמי: "מיון נוסף").', 'הנוסח וערוץ ההודעה של המשחק.'],
    month: after ? 10 : 8,
    good: true,
  });
  if (cancelled) return;
  game.save('committeeA');
}

// ---------- 6. The online personality screening ----------

async function personality(game) {
  const { ui, state } = game;
  const after = (state.attempts ?? []).some((a) => a.date === 'apr');
  setScene(game, { night: true, label: `${after ? 'מאי' : 'אפריל'} · מיון אישיותי מקוון`, minutes: 19 * 60 });
  await sitAtDesk(game, 'שב/י ליד המחשב: המיון האישיותי');
  await ui.fact(FACTS.personality.title, FACTS.personality.points);
  const q = await scaleQuestionnaire(game, {
    url: 'מיון אישיותי מקוון · חלק א׳ · מסך של המשחק',
    title: 'שאלון אישי · עתודה אקדמית',
    intro: 'רשמי: "אין צורך להתכונן... המיונים יתבצעו באופן מקוון". במשחק: 14 היגדים, 8 שניות לכל אחד. חלק מההיגדים חוזרים בניסוח אחר.',
    statements: STATEMENTS,
    scale: SCALE,
    seconds: 8,
    doneText: 'חלק א׳ נשלח. עכשיו חלק ב׳.',
  });
  const tasks = await tasksQuestionnaire(game);
  // The game's own measure: consistency, the two axes (technological curiosity, coping with load), and the tasks.
  const max = SCALE.length - 1;
  const axis = (name) => mean(STATEMENTS.filter((s) => s.axis === name && q.answers[s.id] != null).map((s) => (s.reverse ? max - q.answers[s.id] : q.answers[s.id]) / max));
  const lie = q.answers.x1 === max;
  state.curious = axis('curious');
  state.load = axis('load');
  state.consistency = q.consistency;
  state.tasks = tasks;
  state.lie = lie;
  state.skipped = q.skipped;
  state.plan = q.answers.l1;
  state.personality = clamp(0.4 * q.consistency + 0.3 * mean([state.curious, state.load]) + 0.3 * tasks - (lie ? 0.1 : 0) - 0.03 * q.skipped);
  stand(game);
  await ui.talk('אני', 'זהו? אין ציון, אין "עברת". רק "המיון המקוון הסתיים".');
  game.save('personality');
}

// ---------- 7. The psagot interview: a sorting psychologist and a graduate ----------

async function interview(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.interview.title, FACTS.interview.points);
  await ui.interlude('יום מיון פסגות…', 1600);
  setScene(game, { label: 'מאי · מיון פסגות', minutes: 8 * 60 + 40 });
  await leaveHome(game, 'יוצאים לראיון');
  const place = 'מיון פסגות · חדר ראיון (המקום והפורמט לא פורסמו)';
  const result = await roomScene(game, { place, bg: 'kh-interview', who: { ...PSYCH } }, async (api) => {
    await api.say(`שלום, אני ${PSYCH.name}, פסיכולוגית. וזה ${GRAD.name}, בוגר התוכנית. נשאל אותך כל אחד בתורו. אין תשובה נכונה, יש תשובה שלך.`);
    const scores = [];
    const traits = {};
    for (const item of INTERVIEW) {
      const who = item.who === 'psych' ? PSYCH : GRAD;
      api.setScene(place, { ...who });
      const order = shuffle(item.choices);
      hint(item.choices[0].text);
      const k = await api.ask(item.q, order.map((c) => c.text));
      const c = order[k];
      scores.push(c.score);
      traits[c.trait] = Math.max(traits[c.trait] ?? 0, c.score);
      if (c.switchAsk) await api.say('צה״ל ככלל לא מאשר מעבר בין מגמות. (רשמי, חוברת העתודה 2026–2027, עמ׳ 19)');
    }
    // The question checked against the online questionnaire.
    api.setScene(place, { ...PSYCH });
    const plan = state.plan;
    let consistent = null;
    if (plan == null) {
      hint(null);
      await api.ask('בשאלון לא הספקת לענות על ההיגד על תכנון השבוע. אז איך את/ה מתארגן/ת בתקופת מבחנים?', ['כותב/ת לוח, ומשאיר/ה זמן פנוי למקרה שמשהו מתעכב']);
      scores.push(0.6);
    } else {
      const c = CONSISTENCY_Q[plan >= 2 ? 'planner' : 'reactive'];
      const options = shuffle([c.match, c.clash]);
      hint(c.match);
      const k = await api.ask(c.q, options);
      consistent = options[k] === c.match;
      scores.push(consistent ? 1 : 0);
      if (!consistent) await api.say('מעניין. בשאלון זה נראה אחרת. אני רושמת.');
    }
    hint(null);
    api.setScene(place, { ...GRAD });
    const q = await api.ask('יש לך שאלות אלינו?', ['איך נראה הקיץ בתוכנית?', 'לא, תודה']);
    if (q === 0) await api.say('לפי החוברת יש בקיץ סדרות: "מורשת וערכים", "צה״ל ואתגריו", והיכרות עם הגופים הטכנולוגיים. השאר תגלה/י בעצמך.');
    await api.say('תודה. התשובה תגיע אחרי ועדה ב׳.', PSYCH.name);
    return { score: mean(scores), traits, consistent };
  });
  state.interview = result.score;
  state.traits = result.traits;
  state.consistentAnswer = result.consistent;
  await ui.fact(FACTS.disputed.title, FACTS.disputed.points);
  game.save('interview');
}

// ---------- 8. Committee B ----------

async function committeeB(game) {
  const { ui, state } = game;
  await ui.interlude('כמה שבועות אחר כך. ועדה ב׳…', 1600);
  setScene(game, { label: 'יוני · בבית', minutes: 17 * 60 + 20 });
  const p = state.personality ?? 0.6;
  const i = state.interview ?? 0.6;
  // A whole percent, so the number on the meter and the number that decides are the same (69.5% is not "70%").
  const value = Math.round((0.4 * p + 0.6 * i) * 100) / 100;
  const passed = value >= BAR_B;
  await committeeRoom(game, {
    place: 'יוני · ועדת מיון שלב ב׳',
    title: 'ועדה ב׳, שוב בלעדיך',
    meter: { label: 'התאמה אישית (של המשחק)', value, bar: BAR_B, parts: [['שאלון', p, 0.4], ['ראיון', i, 0.6]] },
    passed,
    note: 'רשמי: שלב ב׳ בוחן התאמה אישית "ללימודים ולהכשרה המאומצים ולשירות המאתגר". השקלול והרף של המשחק.',
  });
  await ui.fact(FACTS.committeeB.title, FACTS.committeeB.points);
  if (!passed) {
    await phone(game, 'עדכון באזור האישי');
    await statusPanel(ui, {
      time: 'יוני · 17:20',
      title: 'לא נמצאת מתאים/ה להמשך בפסגות',
      lines: ['המועמדות לעתודה במגמות האחרות ממשיכה.'],
      month: 11,
      good: false,
      cancel: false,
      label: 'הבנתי',
    });
    end(game, 'B');
    return;
  }
  const cancelled = await status(game, {
    time: 'יוני · 17:20',
    title: 'עברת את ועדה ב׳',
    lines: ['השלבים הבאים: קבלה למוסד, סיווג ביטחוני וועדה סופית.'],
    month: 11,
    good: true,
  });
  if (cancelled) return;
  game.save('committeeB');
}

// ---------- 9. The university ----------

async function institution(game) {
  const { ui, state } = game;
  setScene(game, { night: true, label: 'יולי · רישום למוסדות', minutes: 20 * 60 + 30 });
  await sitAtDesk(game, 'שב/י ליד המחשב: רישום למוסד');
  const r = await institutionScreen(game, { psy: best(state) || PSY_BAR, trackId: state.psagotTrack ?? 'psagot-ep', bagrut: state.bagrut });
  Object.assign(state, { bagrut: r.bagrut, inst: r.inst, sekhem: r.sekhem, instBar: r.bar, admitted: r.admitted });
  if (!r.admitted) {
    stand(game);
    await ui.fact(FACTS.institution.title, FACTS.institution.points);
    end(game, 'inst');
    return;
  }
  const paid = await depositLetter(game, { instName: INSTITUTIONS[r.inst].name });
  state.paid = paid;
  stand(game);
  if (paid) await ui.talk('אני', 'שילמתי. ליתר ביטחון.');
  else {
    await ui.talk('אני', 'לא משלם/ת כלום עד שיש אישור בכתב.');
    unlock('psagot-patient');
  }
  await ui.fact(FACTS.institution.title, FACTS.institution.points);
  if (paid) await ui.talk('אני', '(אוי. ההנחיה הרשמית: עד האישור הסופי לא משלמים דבר חוץ מדמי הרישום. במשחק זה לא פוסל, רק מסוכן.)');
  game.save('institution');
}

// ---------- 10. Security clearance ----------

async function security(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.security.title, FACTS.security.points);
  setScene(game, { label: 'אוגוסט · שיחת סיווג', minutes: 10 * 60 });
  const honest = await roomScene(game, { place: 'שיחת סיווג ביטחוני (של המשחק: הפורמט לא פורסם)', bg: 'kh-small-room', who: { name: 'אלון', title: 'מראיין סיווג', icon: '🕵️' } }, async (api) => {
    await api.say('כמה שאלות. אין פה תשובה נכונה, יש תשובה אמיתית. בסדר?');
    let ok = 0;
    for (const item of SECURITY) {
      await api.say(`(${item.truth})`, 'מה שאת/ה יודע/ת');
      hint(item.choices.find((c) => c.honest).text);
      const k = await api.ask(item.q, item.choices.map((c) => c.text));
      if (item.choices[k].honest) ok++;
      await api.say('רשמתי.');
    }
    hint(null);
    await api.say('זהו. התשובה תגיע עם הוועדה הסופית.');
    return ok;
  });
  state.honest = honest;
  game.save('security');
}

// ---------- 11. The final committee, by the end of September ----------

async function final(game) {
  const { ui, state } = game;
  await ui.interlude('סוף ספטמבר. הוועדה הסופית…', 1700);
  setScene(game, { label: 'ספטמבר · בבית', minutes: 18 * 60 });
  const psy = best(state) || PSY_BAR;
  const psyN = clamp((psy - 600) / 200);
  const p = state.personality ?? 0.6;
  const i = state.interview ?? 0.6;
  const value = Math.round((0.35 * psyN + 0.25 * p + 0.4 * i) * 100) / 100;
  state.final = value;
  const cleared = (state.honest ?? SECURITY.length) >= SECURITY.length;
  const passed = cleared && value >= BAR_FINAL;
  await committeeRoom(game, {
    place: 'סוף ספטמבר · ועדת המיון הסופית',
    title: 'הוועדה הסופית "בוחנת את כלל הנתונים"',
    checks: [
      { label: 'קבלה למוסד', value: INSTITUTIONS[state.inst]?.name ?? '—', ok: true },
      { label: 'סיווג ביטחוני (כלל של המשחק: מי שמסתיר נפסל)', value: cleared ? 'אושר' : 'לא אושר', ok: cleared },
    ],
    meter: { label: 'ציון משוקלל (של המשחק)', value, bar: BAR_FINAL, parts: [['פסיכומטרי', psyN, 0.35], ['שאלון', p, 0.25], ['ראיון', i, 0.4]] },
    passed,
    note: 'פסיכומטרי בסולם של המשחק: 600 = 0%, 800 = 100%. אין אחוז קבלה רשמי.',
  });
  await ui.fact(FACTS.final.title, FACTS.final.points);
  if (!passed) {
    await phone(game, 'עדכון באזור האישי');
    await statusPanel(ui, {
      time: 'ספטמבר · 18:00',
      title: 'לא התקבלת לפסגות',
      lines: [cleared ? 'הציון המשוקלל לא הגיע לרף.' : 'הסיווג הביטחוני לא אושר.', 'ממשיכים בעתודה הרגילה, אם התקבלת אליה.'],
      month: 14,
      good: false,
      cancel: false,
      label: 'הבנתי',
    });
    end(game, cleared ? 'final' : 'sec');
    return;
  }
  game.save('final');
}

// ---------- 12. The answer, and the choice ----------

async function decision(game) {
  const { ui, state } = game;
  const other = (state.ranking ?? []).find((id) => !isPsagot(id));
  state.other = state.parallel && other ? other : null;
  await phone(game, 'עדכון באזור האישי');
  await statusPanel(ui, {
    time: 'ספטמבר · 18:00',
    title: 'התקבלת לפסגות!',
    lines: [`${trackName(state.psagotTrack ?? 'psagot-ep')} · ${INSTITUTIONS[state.inst]?.name ?? ''}`, 'יום החיול באוקטובר.'],
    month: 14,
    good: true,
    cancel: false,
    label: 'וואו. רגע…',
  });
  if (state.other) {
    await smsPanel(ui, { from: 'הודעה נוספת · אירוע של המשחק', time: 'ספטמבר · 18:04', text: [`התקבלת גם ל${trackName(state.other)}.`, 'רשמי: מי שמתקבל/ת ליותר ממסלול אחד, הבחירה "תהיה בידיכם".'] });
  }
  const options = ['לקבל את המקום בפסגות', ...(state.other ? [`לבחור ב${trackName(state.other)}`] : []), 'לבטל את המועמדות'];
  hint(options[0]);
  const k = await ui.talk('אני', 'מה עושים?', options);
  hint(null);
  if (k === options.length - 1) {
    end(game, 'cancel');
    return;
  }
  if (state.other && k === 1) {
    end(game, 'other');
    return;
  }
  state.accepted = true;
  await ui.talk('אני', 'מקבל/ת. ועכשיו: מה לוקחים ליום החיול?');
  game.save('decision');
}

// ---------- 13. The enlistment day, October ----------

async function enlist(game) {
  const { ui, state } = game;
  await ui.interlude('אוקטובר. הלילה שלפני יום החיול…', 1600);
  setScene(game, { night: true, label: 'אוקטובר · יום החיול', minutes: 21 * 60 + 30 });
  const packed = await packBag(game);
  state.packed = [...packed];
  await leaveHome(game, 'יוצאים ליום החיול');
  const r = await enlistChain(game, packed);
  state.marrow = r.marrow;
  await ui.fact(FACTS.enlist.title, FACTS.enlist.points);
  game.save('enlist');
}

// ---------- 14. Results ----------

const OUTCOMES = {
  psy: { headline: 'לא הגעת ל־675', detail: ['פסגות לא פתוחה לך השנה. המועמדות לעתודה במגמות אחרות ממשיכה.', 'רשמי: סף 675, ואפריל הוא המועד האחרון.'] },
  late: { headline: 'פספסת את הרישום', detail: ['הרישום לעתודה נסגר ב־28.2, והטופס לא נשלח.', 'רשמי (חוברת 2026–2027, עמ׳ 21): אפשר להתמיין לעתודה גם מתוך השירות הצבאי.'] },
  dapar: { headline: 'ועדה א׳: לא ממשיך/ה', detail: ['הדפ״ר נמוך מ־70, הסף הרשמי של פסגות.', 'המועמדות לעתודה במגמות אחרות ממשיכה.'] },
  rank: { headline: 'ועדה א׳: לא ממשיך/ה', detail: ['פסגות לא הייתה באחת משתי העדיפויות הראשונות.', 'רשמי: "בהרשמה יש לבחור בפסגות באחת מהעדיפויות הראשונות". הכלל "שתיים ראשונות" של המשחק.'] },
  B: { headline: 'ועדה ב׳: לא ממשיך/ה', detail: ['השאלון והראיון לא הגיעו לרף של המשחק (55%).', 'מה עוזר: עקביות בשאלון, ודוגמאות אמיתיות בראיון.'] },
  inst: { headline: 'לא התקבלת למוסד', detail: ['הקבלה למוסד היא שלב במיון (רשמי). בלי מוסד אין פסגות.', 'הנוסחה והרף של המשחק.'] },
  sec: { headline: 'נפסלת בסיווג', detail: ['במשחק: מי שמסתיר נתפס. לא התשובה עצמה פסלה, אלא ההסתרה.', 'זה כלל של המשחק. השלב עצמו מופיע באתר פסגות בלי פירוט.'] },
  final: { headline: 'ועדה סופית: לא התקבלת', detail: ['הציון המשוקלל של המשחק לא הגיע לרף (70%).', 'רשמי: הרישום לפסגות לא פוגע בעתודה הרגילה. ממשיכים בה, אם התקבלת אליה.'] },
  cancel: { headline: 'ביטלת את המועמדות', detail: ['רשמי (חוברת 2026–2027, עמ׳ 40): "בכל שלב עד לקבלה לתוכנית ניתן לבטל את המועמדות".', 'הרישום לפסגות לא פוגע במיונים אחרים.'] },
  other: { headline: 'בחרת מסלול אחר', detail: ['התקבלת לשני מסלולים (אירוע של המשחק) ובחרת בשני.', 'רשמי: מי שמתקבל/ת ליותר ממסלול אחד, הבחירה "תהיה בידיכם".'] },
};

async function results(game) {
  const { ui, state, player } = game;
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  setScene(game, { label: 'בבית', minutes: 18 * 60 + 30 });
  const accepted = !state.out && state.accepted;
  const out = accepted ? null : (state.out ?? 'final');
  let headline;
  let detail;
  if (accepted) {
    headline = 'התקבלת לפסגות!';
    detail = [`${trackName(state.psagotTrack ?? 'psagot-ep')} · ${INSTITUTIONS[state.inst]?.name ?? ''}`, 'עברת את יום החיול. עכשיו: דחיית שירות, ארבע שנות לימודים, וקורס קצינים כחלק מובנה (רשמי).'];
    if (state.paid) detail.push('שילמת מקדמה לפני אישור בכתב. ההנחיה הרשמית: אין לשלם דבר מלבד דמי הרישום עד האישור הסופי.');
  } else {
    ({ headline, detail } = OUTCOMES[out]);
    detail = [...detail];
    if (out === 'inst') detail.unshift(`הסכם שלך ${state.sekhem}, והרף ב${INSTITUTIONS[state.inst]?.name ?? 'מוסד'} ${state.instBar} (של המשחק).`);
    if (out === 'dapar') detail.unshift(`הדפ״ר שלך: ${state.dapar}.`);
  }
  ui.setObjective('סוף המסלול', headline);
  const attempts = (state.attempts ?? []).map((a) => `${EXAM_DATES.find((d) => d.id === a.date)?.label.split(' ')[0]} (${a.two ? 'דו' : 'תלת'}־תחומי): ${a.score}`).join(' · ');
  const lines = [
    ['פסיכומטרי', attempts || '—'],
    ['דפ״ר', state.dapar != null ? `${state.dapar}${state.daparFrom === 'tzav' ? ' (מהצו הראשון)' : ''}` : '—'],
    ...(state.ranking ? [['עדיפויות', state.ranking.slice(0, 3).map((id, k) => `${k + 1}. ${trackName(id)}`).join(' · ')]] : []),
    ...(state.personality != null ? [['שאלון (של המשחק)', `${pct(state.personality)} · עקביות ${pct(state.consistency)}`]] : []),
    ...(state.interview != null ? [['ראיון (של המשחק)', pct(state.interview)]] : []),
    ...(state.sekhem != null ? [['סכם (של המשחק)', `${state.sekhem}`]] : []),
    ...(state.final != null ? [['משוקלל (של המשחק)', `${pct(state.final)} · רף ${pct(BAR_FINAL)}`]] : []),
  ];
  saveResults('psagot', { outcome: headline, accepted, out, psychometric: best(state) || null, track: accepted ? state.psagotTrack : null });
  unlock('psagot-done');
  if (accepted) unlock('psagot-accepted');
  game.save('results');
  const choice = await answerPhone(ui, {
    from: accepted ? 'מפא״ת · פסגות' : 'עתודה אקדמית · סטטוס מועמדות',
    time: accepted ? 'אוקטובר · יום החיול' : 'סוף המסלול',
    headline,
    detail,
    lines,
    note: 'הציונים, הרפים, השקלול, נוסחת הסכם והאירועים הם של המשחק. רשמי: הספים 675 ו־70, השלבים ולוח הזמנים. אין אחוז קבלה רשמי.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      { id: 'atuda', label: 'עוד תוכניות בעתודה', secondary: true },
      { id: 'calc', label: 'למחשבון צה״ל', secondary: true },
    ],
  });
  if (accepted) await ui.fact(FACTS.track.title, FACTS.track.points);
  else await ui.fact(FACTS.options.title, FACTS.options.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'atuda') window.location.href = '../atuda/?new=1';
  else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { intro, date, exam, register, retake, committeeA, personality, interview, committeeB, institution, security, final, decision, enlist, results };
