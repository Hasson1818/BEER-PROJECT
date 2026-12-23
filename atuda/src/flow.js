import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { smsPanel } from '../../pilot-path/shared/panels.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  EXAMPLE, FACTS, AFTER, MAJORS, UNI, BAGRUT, PASS, PASS_BINA, FIRST_BONUS, YEARLY, SHAUL, SHAUL_SCALE,
  COMMON, ALONIM_Q, BROKEN, GALAXIA_Q, BINA_Q,
  program, doorFor, whyDoor, sechem, academic, rankQuestion,
} from './content.js';
import { doorsBoard, doorMoment } from './doors.js';
import { dataCard, rankingForm, folderDesk, courseAd, monthStrip, interviewScene, sechemMeter, weightedMeter, resultScreen, shuffle, dev } from './screens.js';
import { placementPaper, zoomConference, spatialExam, crowdLine, physicsTalk, engineeringDay } from './rooms.js';

// העתודה: בוחרים תוכנית (report of 23.12.2026). One programme per run:
//   intro (a friend's message, your numbers) → doors (nine doors: sort them, pick one) → rule (28.2: the form, and what this
//   programme wants on top of it) → second (אלונים below 680: the placement test) → summons (spring: the call, and a choice)
//   → exam (a different room for every programme) → interview → answer → uni (the university has to agree too) → results,
//   and from there straight back to the doors.

export const STEPS = ['intro', 'doors', 'rule', 'second', 'summons', 'exam', 'interview', 'answer', 'uni', 'results'];

const pct = (v) => `${Math.round(v * 100)}%`;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const engineering = (id) => id === 'silon' || id === 'brakim';

/** What belongs to one programme only: cleared when a door is picked, so the next run starts clean. */
const RUN_KEYS = ['program', 'ranking', 'rank', 'formFail', 'missingDocs', 'course', 'placement', 'bagrut', 'exam', 'examParts', 'examMissed', 'mistakes', 'interview', 'notes', 'moved', 'shaul', 'total', 'final', 'day', 'sechem', 'out'];

// ---------- Dev only ----------
const devParams = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
const devProgram = devParams?.get('program');
const seed = () => (import.meta.env.DEV && window.__atudaSeed != null ? window.__atudaSeed : undefined);

/** ?step=…&program=…: fill what the skipped steps would have set, with a good run. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const { state } = game;
  const id = state.program ?? (program(devProgram)?.playable ? devProgram : 'alonim');
  const me = state.me ?? { psy: id === 'brakim' ? 690 : EXAMPLE.psy, dapar: EXAMPLE.dapar };
  const fill = { me, sorted: game.resume.devStep !== 'doors', tried: {}, program: id, ranking: [id, 'me'], rank: 1, bagrut: BAGRUT.better, exam: 0.9, examParts: [], mistakes: 1, interview: 0.9, notes: [], shaul: 0.9, total: 90 };
  if (game.resume.devStep === 'results') fill.out = 'in';
  for (const [key, value] of Object.entries(fill)) if (state[key] === undefined) state[key] = value;
}

/** The run ends here: straight to the end card. */
function endAt(game, out) {
  game.state.out = out;
  game.save('uni'); // a refresh comes back to the end card
  game.jumpTo('results');
}

function home(game, { time = 'day', label, minutes }) {
  const { sky, world, player } = game;
  sky.setTime(time);
  world.setOutside(time);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** Your numbers from the earlier stages, if there are any. A psychometric from psagot, a dapar from the tzav rishon. */
function savedNumbers() {
  const psy = loadResults('psagot')?.psychometric ?? null;
  const dapar = loadResults('tzav-rishon')?.dapar ?? null;
  if (psy == null && dapar == null) return null;
  return { psy: psy ?? EXAMPLE.psy, dapar: dapar ?? EXAMPLE.dapar };
}

// ---------- 1. One word, nine programmes ----------

async function intro(game) {
  const { ui, state } = game;
  home(game, { time: 'night', label: 'פברואר · י״ב', minutes: 19 * 60 + 40 });
  await ui.fadeIn();
  await phone(game, 'הודעה מתמר, מהשכבה');
  await smsPanel(ui, {
    from: 'תמר · השכבה',
    time: 'פברואר · 19:40',
    text: ['נרשמת כבר לעתודה? נסגר ב־28.2.', 'ומה זה כל אלה: אלונים, סילון, ברקים? זה לא אותו דבר?'],
    label: 'טוב ששאלת',
  });
  await ui.fact(FACTS.many.title, FACTS.many.points);
  await sitAtDesk(game, 'לבדוק במחשב');
  const saved = savedNumbers();
  state.me = await dataCard(game, { me: saved ?? EXAMPLE, saved });
  game.save('intro');
}

// ---------- 2. The board of doors ----------

async function doors(game) {
  const { state, ui } = game;
  state.me ??= { ...EXAMPLE };
  ui.setObjective('לוח הדלתות', 'תשע תוכניות, תשע דלתות');
  state.tried = { ...(loadResults('atuda')?.tried ?? {}), ...(state.tried ?? {}) };
  let id;
  for (;;) {
    const r = await doorsBoard(game, { me: state.me, sorted: Boolean(state.sorted), tried: state.tried });
    if (r.right != null) state.sortedRight = r.right;
    state.sorted = true;
    if (r.id !== 'data') {
      id = r.id;
      break;
    }
    state.me = await dataCard(game, { me: state.me, saved: savedNumbers() });
  }
  for (const key of RUN_KEYS) delete state[key];
  state.program = id;
  const p = program(id);
  if (doorFor(p, state.me) === 'closed') {
    leaveDesk(game);
    await doorMoment(game, p, { kind: 'closed', title: `${p.name}: הדלת לא נפתחת`, text: [whyDoor(p, state.me), `הסף: ${p.psyText ?? p.psy} (${p.source}).`], label: 'הבנתי' });
    return endAt(game, 'door');
  }
  game.save('doors');
}

// ---------- 3. The rule of the programme, until 28.2 ----------

async function rule(game) {
  const { state, ui } = game;
  const p = program(state.program);
  game.setClock('28 בפברואר', 23 * 60 + 48);
  ui.setObjective('השאלון נסגר בחצות', p.rule);
  const form = await rankingForm(game, p);
  state.ranking = form.ranking;
  state.rank = form.ranking.indexOf(p.id) + 1;
  const missing = !form.sent ? 'late' : !state.rank ? 'rank' : p.id === 'bina' && !form.university ? 'university' : null;
  if (missing) {
    state.formFail = missing;
    leaveDesk(game);
    return endAt(game, 'form');
  }
  if (p.id === 'brakim') {
    const folder = await folderDesk(game);
    if (!folder.complete) {
      state.formFail = 'folder';
      state.missingDocs = folder.missing;
      leaveDesk(game);
      return endAt(game, 'form');
    }
  }
  if (p.id === 'silon') state.course = await courseAd(game);
  leaveDesk(game);
  game.save('rule');
}

// ---------- 4. The second door (אלונים, 600–679) ----------

const TEST_DATES = ['25.3.2027', '7.6.2027']; // official dates of the placement test

async function second(game) {
  const { state, ui } = game;
  const p = program(state.program);
  if (p.id !== 'alonim' || doorFor(p, state.me) !== 'other') {
    game.save('second');
    return;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    await ui.interlude(attempt ? 'עוד ניסיון. נוסעים שוב לטכניון…' : 'מרץ. נוסעים לטכניון למבחן הסיווג…', 1500);
    const r = await placementPaper(game, { attempt, date: TEST_DATES[attempt] });
    state.placement = Math.max(state.placement ?? 0, r.score);
    if (r.passed) {
      await doorMoment(game, p, { kind: 'other', title: 'הדלת השנייה נפתחה', text: [`${state.me.psy} בפסיכומטרי ו־${r.score} במבחן הסיווג. אפשר להמשיך לכנס המבחנים.`, 'רשמי, 21.12.2026: 600 ועוד 75 במבחן הסיווג.'] });
      await ui.fact(FACTS.second.title, FACTS.second.points);
      game.save('second');
      return;
    }
    if (attempt === 0) await ui.talk('אני', 'רשמי: אפשר לגשת כמה פעמים, והציון הגבוה נחשב. יש עוד מועד ב־7.6.');
  }
  endAt(game, 'door');
}

// ---------- 5. The call ----------

const CALLS = {
  alonim: ['הוזמנת לכנס המבחנים של אלונים.', 'הכנס בזום. צריך מחשב, מצלמה וחדר שקט.'],
  silon: ['הוזמנת ליום המיון של סילון.', 'ביום הזה: מבחן מקצועי, ואחריו ועדת קבלה.'],
  brakim: ['התיק שלך התקבל. הוזמנת ליום המבדקים של ברקים.', 'ביום הזה: מבדקים, ואחריהם ראיון אישי.'],
  galaxia: ['הוזמנת לראיון של גלקסיה.', 'מראיינים: עתודאי/ת לפיזיקה ונציג/ת המינהלת.'],
  bina: ['המבחן המרחבי לרפואת שיניים: יום שישי, 18.6.2027.', 'זה המועד היחיד. אין מועד נוסף.'],
};

async function summons(game) {
  const { state, ui } = game;
  const p = program(state.program);
  const id = p.id;
  const bina = id === 'bina';
  await monthStrip(game, {
    from: 0,
    to: bina ? 3 : 2,
    title: 'עובר זמן',
    lines: [
      { text: 'מיון אישיותי מקוון: עברת. ככה זה נראה בשלב פסגות.', quiet: true },
      ...(id === 'galaxia' ? [{ text: 'מבחנים פסיכוטכניים ואישיותיים של גלקסיה: עברת.', quiet: true }] : []),
      ...(bina ? [{ text: 'ראיון של העתודה בזום: עברת.', quiet: true }] : []),
      { text: bina ? 'ועכשיו מחכים למבחן של האוניברסיטה.' : `ועכשיו מחכים ל${p.name}.` },
    ],
  });
  home(game, { label: bina ? 'מאי · בבית' : 'אפריל · בבית', minutes: 16 * 60 + 20 });
  await phone(game, `הודעה: ${p.name}`);
  await smsPanel(ui, { from: `תוכנית ${p.name}`, time: bina ? 'מאי · 16:20' : 'אפריל · 16:20', text: [...CALLS[id], '(נוסח ההודעה של המשחק)'], label: 'קראתי' });

  // The university's side: a number that is not enough yet, and a month to use.
  const value = sechem(state.me.psy, BAGRUT.base);
  const uni = UNI[id];
  const line = bina
    ? 'ובאזור האישי של האוניברסיטה: הנתונים הלימודיים הם 25% מהציון הסופי (רשמי). יש לי חודש פנוי. מה עושים איתו?'
    : `ובאזור האישי של האוניברסיטה: הסכם שלי ${value}, והרף ${uni.bar}. יש לי חודש פנוי. מה עושים איתו?`;
  dev('משפר/ת שתי בגרויות');
  const k = await ui.talk('אני', line, ['משפר/ת שתי בגרויות', 'מתכונן/ת רק ליום המיון', 'נח/ה. התוכנית כבר רוצה אותי']);
  dev(null);
  state.bagrut = k === 0 ? BAGRUT.better : BAGRUT.base;
  if (k === 0) await ui.talk('אני', bina ? 'גם הלימודים נספרים. ממוצע הבגרות עלה.' : `עכשיו הסכם הוא ${sechem(state.me.psy, BAGRUT.better)}. (הנוסחה של המשחק.)`);
  else if (k === 1) await ui.talk('אני', 'מה יש ביום הזה, אף אחד לא פרסם. אז אין כל כך למה להתכונן. (במשחק אין על זה בונוס.)');

  if (bina) {
    await phone(game, 'הודעה בקבוצה של החברים');
    await smsPanel(ui, { from: 'החברים', time: 'מאי · 21:05', text: ['סגרנו! טיול לאילת, 17–19.6. את/ה בפנים?', '(אירוע של המשחק)'], label: 'אוי' });
    dev('למבחן. הטיול הבא עליי');
    const go = await ui.talk('אני', '18.6 זה יום המבחן. לאן הולכים?', ['למבחן. הטיול הבא עליי', 'לטיול. בטח יש עוד מועד']);
    dev(null);
    if (go === 1) return endAt(game, 'noshow');
  }
  game.save('summons');
}

// ---------- 6. The room ----------

async function exam(game) {
  const { state, ui } = game;
  const id = state.program;
  let r;
  if (id === 'alonim') {
    home(game, { label: 'יום הכנס', minutes: 8 * 60 + 50 });
    await sitAtDesk(game, 'כנס המבחנים מתחיל בזום');
    r = await zoomConference(game);
    state.examMissed = r.missed;
    leaveDesk(game);
  } else if (id === 'bina') {
    await ui.interlude('18.6. נוסעים לאולם הבחינה…', 1300);
    const t = await spatialExam(game, { seed: seed() });
    r = { score: t.right / 6, parts: t.parts };
    state.exam = r.score;
    state.examParts = r.parts;
    if (!(await crowdLine(game, { right: t.right }))) return endAt(game, 'line');
  } else {
    home(game, { label: 'יום המיון', minutes: 7 * 60 + 30 });
    await leaveHome(game);
    r = id === 'galaxia' ? await physicsTalk(game) : await engineeringDay(game, { silon: id === 'silon' });
    state.mistakes = r.mistakes ?? 0;
  }
  state.exam = r.score;
  state.examParts = r.parts;
  await ui.fact(FACTS[id].title, FACTS[id].points);
  game.save('exam');
}

// ---------- 7. The interview ----------

const SCENES = {
  alonim: { look: 'zoom', place: 'ראיון אישי · זום', people: [{ look: 'zoom', role: 'מראיין/ת של אלונים' }], extra: 'מי מראיין/ת במציאות: לא נמצא מקור.' },
  silon: { look: 'table', place: 'ועדת הקבלה של סילון', people: [{ look: 'head', role: 'ראש הוועדה' }, { look: 'engineer', role: 'מהנדס/ת' }, { look: 'officer', role: 'נציג/ת הצבא' }], extra: 'הרכב הוועדה של המשחק.' },
  brakim: { look: 'table', place: 'ראיון אישי · ברקים', people: [{ look: 'engineer', role: 'מראיין/ת של ברקים' }] },
  galaxia: { look: 'chairs', place: 'ראיון עם פסיכולוג/ית', people: [{ look: 'psychologist', role: 'פסיכולוג/ית' }] },
  bina: { look: 'table', place: 'יום הראיונות · עין כרם', people: [{ look: 'officer', role: 'נציג/ת הצבא' }, { look: 'dentist', role: 'רופא/ת שיניים מהאוניברסיטה' }] },
};

function questionsFor(state) {
  const id = state.program;
  const { failed, load } = COMMON;
  const why = COMMON.why(id);
  if (id === 'alonim') {
    const stuck = { ...ALONIM_Q[1], q: state.examMissed ? `בכנס, במשימה "${state.examMissed}", לא הכול הלך. מה כותבים כשאין תשובה?` : 'נניח שאין לך תשובה למשימה בכנס. מה כותבים?' };
    return [why, ALONIM_Q[0], failed, stuck, load];
  }
  if (engineering(id)) {
    const first = state.ranking?.find((r) => r !== id);
    return [why, rankQuestion(state.rank, MAJORS.find((m) => m.id === first)?.label), failed, BROKEN, load];
  }
  if (id === 'galaxia') return [why, state.mistakes ? GALAXIA_Q.wrong : GALAXIA_Q.right, failed, GALAXIA_Q.group, load];
  return [why, BINA_Q[0], failed, BINA_Q[1], load];
}

async function interview(game) {
  const { state, ui } = game;
  const id = state.program;
  if (id === 'bina') await monthStrip(game, { from: 4, to: 5, title: '12–14.7.2027: יום הראיונות', lines: [{ text: 'מקבלים תאריך, ואי אפשר לשנות אותו (רשמי, מחזור תשפ״ח).' }, { text: 'קודם ראיון, ואחריו שאלון קצר (הסדר של המשחק).' }] });
  if (id === 'alonim') await ui.interlude('כעבור שבועיים. שוב זום, הפעם רק שניים…', 1400);
  const questions = questionsFor(state);
  const scene = SCENES[id];
  const n = scene.people.length;
  let points = 0;
  const notes = [];
  state.moved = false;
  await interviewScene(game, scene, async (api) => {
    let always = false;
    for (const [i, item] of questions.entries()) {
      const who = item.who ?? i % n;
      const order = shuffle(item.options);
      dev(item.options.reduce((a, b) => (b.score > a.score ? b : a)).text);
      const pick = order[await api.ask(item.q, order.map((o) => o.text), who)];
      dev(null);
      points += pick.score;
      notes.push([item.topic, pick.score]);
      api.note(`${item.topic}: ${pick.score === 2 ? 'טוב' : pick.score === 1 ? 'חלקי' : pick.score < 0 ? 'לא מתאים לטופס' : 'חלש'}`, pick.score === 2);
      await api.say(pick.say, who);
      if (pick.move) state.moved = true;
      if (pick.always) always = true;
      // "I always succeed" comes back at the end.
      if (always && i === questions.length - 1) {
        const back = COMMON.always;
        dev(back.options[0].text);
        const a = back.options[await api.ask(back.q, back.options.map((o) => o.text), 0)];
        dev(null);
        points += a.score;
        await api.say(a.say, 0);
      }
    }
  });
  if (state.moved) await ui.fact(FACTS.move.title, FACTS.move.points);
  state.interview = clamp01(points / (questions.length * 2));
  state.notes = notes;
  if (id === 'bina') {
    const r = await scaleQuestionnaire(game, {
      url: 'שאלון קצר · יום הראיונות · הדמיה של המשחק',
      title: 'השאלון',
      statements: SHAUL,
      scale: SHAUL_SCALE,
      seconds: 10,
      intro: 'חמישה היגדים, 10 שניות לכל אחד. שווה 20% מהיום הזה (רשמי). ההיגדים והניקוד של המשחק.',
    });
    // The game's own scale: the same answer to the same thing, no "I was never angry", nothing skipped.
    const honest = r.answers.s3 == null ? 0.5 : r.answers.s3 <= 1 ? 1 : 0.3;
    state.shaul = clamp01(0.6 * r.consistency + 0.4 * honest - 0.1 * r.skipped);
  }
  game.save('interview');
}

// ---------- 8. The programme's answer ----------

async function answer(game) {
  const { state, ui } = game;
  const p = program(state.program);
  if (p.id === 'bina') {
    game.save('answer'); // the university decides here, with the weights of the next step
    return;
  }
  const bonus = p.id === 'brakim' && state.rank === 1 ? FIRST_BONUS : 0;
  state.total = Math.min(100, Math.round(50 * state.exam + 50 * state.interview + bonus));
  const wanted = state.total >= PASS;
  await ui.interlude('כמה שבועות אחר כך…', 1300);
  home(game, { label: 'יולי · בבית', minutes: 17 * 60 + 5 });
  await phone(game, `תשובה מ${p.name}`);
  await smsPanel(ui, {
    from: `תוכנית ${p.name}`,
    time: 'יולי · 17:05',
    text: [
      wanted ? 'עברת את המיון שלנו. נשאר רק דבר אחד: הקבלה לאוניברסיטה.' : 'תודה שהגעת. הפעם לא נמשיך איתך לתוכנית.',
      `הציון: ${state.total} מתוך 100. הרף: ${PASS}.`,
      '(הציון, הרף וההודעה של המשחק. איך התוכניות מודיעות: לא נמצא מקור)',
    ],
  });
  if (!wanted) {
    const ok = sechem(state.me.psy, state.bagrut ?? BAGRUT.base) >= UNI[p.id].bar;
    return endAt(game, p.id === 'brakim' && ok ? 'mech' : p.id === 'silon' && ok ? 'again' : 'regular');
  }
  game.save('answer');
}

// ---------- 9. The university ----------

async function uni(game) {
  const { state } = game;
  const id = state.program;
  const bagrut = state.bagrut ?? BAGRUT.base;
  if (id === 'bina') {
    const acad = academic(state.me.psy, bagrut);
    state.day = 0.8 * state.interview + 0.2 * (state.shaul ?? 0.5);
    state.final = 0.75 * state.day + 0.25 * acad;
    const ok = await weightedMeter(game, { interview: state.interview, shaul: state.shaul ?? 0.5, acad, day: state.day, final: state.final, pass: PASS_BINA });
    state.out = ok ? 'in' : 'regular';
  } else {
    state.sechem = sechem(state.me.psy, bagrut);
    state.out = (await sechemMeter(game, { id, value: state.sechem, bagrut, psy: state.me.psy })) ? 'in' : 'uni';
  }
  game.save('uni');
}

// ---------- 10. The end card ----------

/** The headline and the real reason behind every ending. */
function ending(state, p) {
  const me = state.me;
  switch (state.out) {
    case 'in':
      return { headline: `התקבלת ל${p.name}`, detail: AFTER[p.id].slice(0, 2).map((t, k) => (k === 1 ? `${t} (${AFTER[p.id][2]})` : t)) };
    case 'door':
      return p.id === 'alonim' && state.placement != null
        ? { headline: 'הדלת סגורה', detail: [`${state.placement} במבחן הסיווג, גם בפעם השנייה. צריך 75 (רשמי, 21.12.2026).`, 'שאר העדיפויות בטופס ממשיכות כרגיל.'] }
        : { headline: 'הדלת סגורה', detail: [whyDoor(p, me), 'אפשר לבחור דלת אחרת, או לשנות את הנתונים בלוח הדלתות.'] };
    case 'form': {
      const why = {
        late: 'הגיעה חצות, והשאלון לא נשלח. 28.2 הוא היום האחרון (רשמי, 9.7.2025).',
        rank: p.id === 'silon' ? 'לא דירגת את סילון. ככה כתוב למי שלא מדרג/ת (רשמי, 24.3.2026): "לא תהיו זכאים להתמיין לתוכנית".' : `${p.name} לא הופיעה בטופס, אז אין זימון. ${p.rule} (${p.waySource})`,
        university: 'נרשמת לעתודה, ולא לאוניברסיטה. בלי הרישום השני אין מבחן מרחבי (רשמי, 19.5.2026).',
        folder: `בתיק היה חסר: ${(state.missingDocs ?? []).join(', ')}. במשחק, תיק חסר לא מקבל זימון. רשימת המסמכים רשמית (14.4.2026).`,
      }[state.formFail];
      return { headline: state.formFail === 'folder' ? 'התיק היה חסר' : 'הטופס לא פתח את הדלת', detail: [why] };
    }
    case 'noshow':
      return { headline: 'לא הופעת למבחן', detail: ['ב־18.6 היית באילת. המבחן המרחבי מתקיים במועד אחד בלבד.', 'רשמי (מחזור תשפ״ח): אי הגעה היא ויתור על המועמדות.'] };
    case 'line':
      return { headline: 'מתחת לקו', detail: ['במבחן המרחבי ממשיכים כ־85% מבעלי הציונים הגבוהים (רשמי, מחזור תשפ״ח). הפעם זה לא הספיק.', 'שאר העדיפויות בעתודה ממשיכות.'] };
    case 'uni':
      return { headline: `${p.name} רצתה אותך, האוניברסיטה לא`, detail: [`הסכם ${state.sechem}, והרף ${UNI[p.id].bar}.`, p.id === 'silon' ? 'רשמי (24.3.2026): קבלה לטכניון היא תנאי הכרחי.' : `הקבלה ללימודים היא חלק מהמיון (${p.waySource}). באביב היה חודש לשפר בגרויות.`] };
    case 'mech':
      return { headline: 'לא ברקים, כן הנדסת מכונות', detail: ['לא עברת את המיון, אבל הסכם מספיק ללימודים.', 'רשמי (14.4.2026): למועמדי ברקים יש עדיפות בהנדסת מכונות.', weakest(state)] };
    case 'again':
      return { headline: 'לא עכשיו. עוד הזדמנות אחרי שנה א׳', detail: ['לא התקבלת לסילון, אבל הסכם מספיק לפקולטה, דרך העתודה הרגילה.', 'רשמי (9.7.2026): אחרי השנה הראשונה יש "שער קבלה נוסף".', weakest(state)] };
    default:
      return { headline: 'ממשיכים בעתודה הרגילה', detail: [`לא התקבלת ל${p.name}. ההליך נמשך לפי שאר העדיפויות בטופס (רשמי, 2026).`, weakest(state)] };
  }
}

function weakest(state) {
  if (state.exam == null || state.interview == null) return '';
  if (state.exam < 0.65 && state.exam <= state.interview) return state.interview < 0.65 ? 'מה הוריד: גם המבחן וגם הראיון.' : 'מה הוריד: המבחן.';
  const low = (state.notes ?? []).filter(([, s]) => s < 2).sort((a, b) => a[1] - b[1])[0];
  return low ? `מה הוריד: הראיון, ובעיקר "${low[0]}".` : 'מה הוריד: הראיון.';
}

function gatesOf(state, p) {
  const out = state.out;
  const id = p.id;
  const order = ['door', 'form', ...(p.id === 'alonim' && state.me.psy < p.psy ? ['second'] : []), 'exam', 'talk', 'uni'];
  const names = { door: 'הדלת', form: 'הטופס', second: 'מבחן הסיווג', exam: 'המבחן', talk: 'הראיון', uni: 'האוניברסיטה' };
  const stopAt = out === 'door' ? (state.placement != null ? 'second' : 'door') : { form: 'form', noshow: 'exam', line: 'exam', regular: 'talk', mech: 'talk', again: 'talk', uni: 'uni' }[out];
  const at = stopAt ? order.indexOf(stopAt) : order.length;
  // The programme adds the test and the interview together, so each of them shows its own half (בינה: the test is a gate).
  const own = { exam: id === 'bina' || state.exam >= PASS / 100, talk: (id === 'bina' ? state.day : state.interview) >= PASS / 100 };
  const bothHalves = stopAt === 'talk';
  return order.map((key, k) => {
    if (bothHalves && key in own) return [names[key], own[key]];
    if (bothHalves && key === 'uni') return [names[key], id === 'bina' && own.talk ? false : null];
    return [names[key], k < at ? true : k === at ? false : null];
  });
}

async function results(game) {
  const { state, ui } = game;
  const p = program(state.program) ?? program('alonim');
  state.out ??= 'regular';
  const { headline, detail } = ending(state, p);
  const placed = state.out === 'in';
  const id = p.id;

  // What was tried stays between runs: the third different programme is an achievement.
  const tried = { ...(loadResults('atuda')?.tried ?? {}), ...(state.tried ?? {}) };
  tried[id] = placed || tried[id] === 'in' ? 'in' : 'out';
  state.tried = tried;
  saveResults('atuda', { outcome: state.out, headline, placed, program: id, exam: state.exam ?? null, interview: state.interview ?? null, total: state.total ?? null, sechem: state.sechem ?? null, final: state.final ?? null, tried });
  unlock('atuda-done');
  if (Object.keys(tried).length >= 3) unlock('atuda-three');
  if (placed) unlock('atuda-in');
  game.save('uni');
  ui.setObjective('סוף המיון', headline);

  const lines = [];
  if (state.placement != null) lines.push(['מבחן הסיווג', `${state.placement} · צריך 75`]);
  for (const [name, value] of state.examParts ?? []) lines.push([name, value]);
  if (state.interview != null && state.out !== 'line') lines.push(['הראיון', pct(state.interview)]);
  if (id === 'bina' && state.final != null) lines.push(['השאלון', pct(state.shaul ?? 0)], ['הציון הסופי', `${pct(state.final)} · רף ${pct(PASS_BINA)}`]);
  if (id === 'brakim' && state.total != null && state.rank === 1) lines.push(['עדיפות ראשונה', `+${FIRST_BONUS}`]);
  if (state.total != null) lines.push(['המיון של התוכנית', `${state.total} · רף ${PASS}`]);
  if (state.sechem != null) lines.push(['הסכם', `${state.sechem} · רף ${UNI[id].bar}`]);

  let choice;
  do {
    choice = await resultScreen(game, {
      program: p,
      state: placed ? 'open' : 'closed',
      headline,
      detail: detail.filter(Boolean),
      gates: gatesOf(state, p),
      lines,
      note: `הציונים, הרפים של המיון והסכם של המשחק. ${YEARLY}`,
      buttons: [
        ...(state.out === 'form' ? [{ id: 'form', label: 'לחזור לטופס' }] : []),
        { id: 'doors', label: 'לנסות תוכנית אחרת', secondary: state.out === 'form' },
        { id: 'facts', label: 'עוד עובדות', secondary: true },
        { id: 'again', label: 'לנסות שוב', secondary: true },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    });
    if (choice === 'facts') for (const key of [id, ...(id === 'alonim' ? ['second'] : ['bina', 'galaxia'].filter((k) => k !== id).slice(0, 1))]) await ui.fact(FACTS[key].title, FACTS[key].points);
  } while (choice === 'facts');

  if (choice === 'doors') {
    delete state.out;
    game.save('intro'); // a refresh comes back to the doors
    game.jumpTo('doors');
  } else if (choice === 'form') {
    unlock('persistence');
    for (const key of ['formFail', 'missingDocs', 'out']) delete state[key];
    game.save('doors');
    game.jumpTo('rule');
  } else if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { intro, doors, rule, second, summons, exam, interview, answer, uni, results };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
