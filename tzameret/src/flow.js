import { HOME_SPOTS, phone, sitAtDesk, leaveDesk } from '../../pilot-path/shared/home-screening.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { RULES, BIO_CARDS, DOMAINS, ROUTES, SRC, cognitive, finalScore, gx } from './content.js';
import { registerScreen, gatesScreen, silencePhone, bioScreen, summonsScreen, shaulScreen, scoreScreen, cutoffScreen, eveningScreen, boardScreen, committeeScreen, otherWays, factCards } from './screens.js';
import { circuit } from './stations.js';

// מיון צמרת, the medical track of the atuda (mitgaisim 14.12.2026, the candidate guide "מעודכן 2027", NITE 2026):
//   invite (two registrations at the laptop) → gates (the numbers; under a threshold it is a demonstration; קינן שפי)
//   → bio (task A: the biographical questionnaire) → summons (48 hours; missing them ends it) → circuit (task B: six
//   stations of ten minutes) → shaul (task C: pairs of sentences) → score (under 180 ends it) → cutoff (September; under
//   it ends) → milday (task D: the Medical Corps day) → committee (a call or a mail) → results (and other ways).

export const STEPS = ['invite', 'gates', 'bio', 'summons', 'circuit', 'shaul', 'score', 'cutoff', 'milday', 'committee', 'results'];

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

/** Back in the bedroom, by day or by night. */
function atHome(game, time, label, minutes) {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** Dev only (?step=…): fill what the skipped steps would have set, with a good day. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const fill = {
    who: 'm',
    priority: 1,
    psy: 720,
    bagrut: 116,
    y: cognitive(720, 116),
    demo: null,
    bio: 0.9,
    prep: 'course',
    stations: { ratio: 0.85, domains: [0.85, 0.8, 0.9], byStation: {}, order: [], early: 0, silences: 1, carried: 0, flags: {} },
    mirkam: 236,
    cutoff: RULES.cutoff,
    reasons: ['doctor', 'free', 'lead'],
    mil: { points: 11, pleasing: 0 },
    milPassed: true,
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
}

/** Leave for the results with an outcome. */
function end(game, outcome) {
  game.state.outcome = outcome;
  game.save('committee');
  game.jumpTo('results');
}

// ---------- Home: the registrations and the numbers ----------

async function invite(game) {
  const { ui, state } = game;
  atHome(game, 'night', 'סוף י״א · בבית', 20 * 60 + 10);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'אני רוצה ללמוד רפואה, ושמעתי שיש לזה דרך בצבא. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  await phone(game);
  await smsPanel(ui, {
    from: 'המורה לביולוגיה',
    time: 'סוף י״א · 20:15',
    text: [gx('חשבתי עליך. {תחפש|תחפשי} את "צמרת".', state.who), SRC.what[2], `(${SRC.what[0]}, ${SRC.what[1]})`],
    label: 'לפתוח את המחשב',
  });
  await sitAtDesk(game, 'להירשם');
  const r = await registerScreen(game, { who: state.who });
  state.priority = r.priority;
  game.save('invite');
}

async function gates(game) {
  const { state } = game;
  const psagot = loadResults('psagot')?.psychometric;
  const dapar = loadResults('tzav-rishon')?.dapar ?? null;
  const r = await gatesScreen(game, { who: state.who, psy: psagot ?? 720, dapar, fromPsagot: Boolean(psagot) });
  Object.assign(state, { psy: r.psy, bagrut: r.bagrut, y: r.y, demo: r.demo, dapar });
  await silencePhone(game, { who: state.who });
  leaveDesk(game);
  game.save('gates');
}

// ---------- The מרק״ם ----------

async function bio(game) {
  const { ui, state } = game;
  await ui.interlude('יוני. מרכז בחינות של מאל״ו…', 1500);
  game.setClock('יום השאלון', 8 * 60 + 30);
  const r = await bioScreen(game, { who: state.who });
  state.bio = r.ratio;
  state.bioAnswers = r.answers.map(({ q, card, parts, score }) => ({ q, card, parts, score }));
  game.save('bio');
}

async function summons(game) {
  const { ui, state } = game;
  await ui.interlude('תחילת יולי. בבית…', 1400);
  atHome(game, 'day', 'יולי · בבית', 17 * 60 + 40);
  await phone(game, 'דוא״ל חדש');
  const r = await summonsScreen(game, { who: state.who });
  state.prep = r.prep;
  state.laters = r.laters;
  if (r.late) {
    end(game, 'late');
    return;
  }
  game.save('summons');
}

async function stations(game) {
  const { ui, state } = game;
  await ui.interlude('יולי. באוטובוס לעין כרם, עם תעודה מזהה, בדיוק בשעה…', 2000);
  game.setClock('יום התחנות', 8 * 60);
  const r = await circuit(game, { who: state.who, prep: state.prep ?? 'course', cards: BIO_CARDS });
  state.stations = r;
  if (r.early === 0) unlock('tzameret-listen');
  game.save('circuit');
}

async function shaul(game) {
  const { state } = game;
  const r = await shaulScreen(game, { who: state.who });
  state.traits = r.count;
  game.save('shaul');
}

async function score(game) {
  const { ui, state } = game;
  await ui.interlude('כמה שבועות אחר כך…', 1500);
  const w = RULES.weights;
  const r = w.stations * state.stations.ratio + w.bio * state.bio;
  state.mirkam = Math.round(150 + 100 * r);
  await scoreScreen(game, { who: state.who, mirkam: state.mirkam, domains: state.stations.domains, bio: state.bio });
  if (state.mirkam < RULES.mirkamPass) {
    end(game, 'mirkam');
    return;
  }
  game.save('score');
}

async function cutoff(game) {
  const { state } = game;
  state.cutoff = RULES.cutoff + (Math.random() * 2 - 1) * RULES.cutoffSpread;
  const ok = await cutoffScreen(game, { who: state.who, y: state.y, cutoff: state.cutoff, demo: state.demo });
  if (!ok && !state.demo) {
    end(game, 'cutoff');
    return;
  }
  game.save('cutoff');
}

// ---------- The army's day and the committee ----------

async function milday(game) {
  const { ui, state } = game;
  const evening = await eveningScreen(game, { who: state.who });
  state.reasons = evening.reasons;
  state.talked = evening.talk;
  await ui.interlude('למחרת. הדסה עין כרם…', 1400);
  const r = await boardScreen(game, { who: state.who, reasons: evening.reasons, talked: evening.talk !== 'none' });
  state.mil = r;
  state.milPassed = r.points >= RULES.milPass && r.pleasing < RULES.milPleasing;
  game.save('milday');
}

async function committee(game) {
  const { ui, state } = game;
  state.final = finalScore(state.mirkam, state.y);
  if (state.demo) state.outcome = 'demo';
  else if (!state.milPassed) state.outcome = 'milday';
  else if (state.final >= RULES.finalPass) state.outcome = 'accepted';
  else if (state.final >= RULES.finalWait) state.outcome = 'waiting';
  else state.outcome = 'rejected';
  await ui.interlude('סוף ספטמבר…', 1300);
  await committeeScreen(game, { who: state.who, phone: state.outcome === 'accepted' });
  game.save('committee');
}

// ---------- The answer ----------

/** The weakest part of the מרק״ם, in one line. */
function weakest(state) {
  const parts = [['השאלון הביוגרפי', state.bio ?? 1], ...DOMAINS.map((name, i) => [`התחנות, ${name}`, state.stations?.domains?.[i] ?? 1])];
  return parts.sort((a, b) => a[1] - b[1])[0];
}

function mirkamAdvice(state) {
  const s = state.stations ?? {};
  if (s.early >= 2) return `קטעת אנשים באמצע משפט ${s.early} פעמים. לחכות עוד שתי שניות היה משנה.`;
  if (s.flags?.dad === 'promise' || s.flags?.friend === 'lie') return 'הבטחה שאי אפשר לקיים, או לא לומר אמת, תמיד מקבלות אפס במשחק.';
  if (s.flags?.memo) return 'התשובה ששיננת נשמעה כמו תשובה ששיננת.';
  if ((state.bio ?? 1) < 0.5) return 'בשאלון חסרו רגש, מעשה או לקח, או שהסיפור לא התאים.';
  return `החלק החלש: ${weakest(state)[0]}.`;
}

function ending(state) {
  const { outcome } = state;
  const f = state.who === 'f';
  if (outcome === 'accepted')
    return { headline: `התקבלת לצמרת!`, detail: ['ראש המסלול בטלפון: "מתראים באוקטובר."', `המרק״ם, הסף של ספטמבר והמיון הצבאי מאחוריך. ${f ? 'סטודנטית' : 'סטודנט'} לרפואה, ובהמשך ${f ? 'קצינה' : 'קצין'}.`] };
  if (outcome === 'waiting') return { headline: 'רשימת המתנה', detail: ['עברת את כל השלבים, והציון הסופי יצא קרוב מאוד לקו.', 'רשמי: הודעת המתנה מגיעה בדוא״ל ובאתר האוניברסיטה.'] };
  if (outcome === 'rejected') return { headline: 'הוועדה: לא הפעם', detail: ['עברת כל שלב לבד, אבל הציון הסופי נמוך מהקו של המשחק.', 'רשמי: עמידה בכל הספים לא מבטיחה קבלה.'] };
  if (outcome === 'mirkam') return { headline: `מרק״ם ${state.mirkam}: לא ממשיכים`, detail: ['רשמי: ציון מתחת ל־180 הוא דחייה אוטומטית מצמרת.', mirkamAdvice(state)] };
  if (outcome === 'cutoff') return { headline: 'ירדת בספטמבר', detail: [`הציון הקוגניטיבי ${state.y.toFixed(3)}, והסף נעצר על ${state.cutoff.toFixed(3)}.`, `זה קרה אחרי שכבר היה לך מרק״ם ${state.mirkam}. רשמי: ככה זה עובד גם במציאות.`] };
  if (outcome === 'late') return { headline: 'פספסת את 48 השעות', detail: ['ההזמנה לתחנות נסגרה, ובלי תחנות אין מרק״ם.', 'רשמי: מי שלא נרשם/ה בזמן לא נבחן/ת.'] };
  if (outcome === 'milday')
    return {
      headline: 'המיון הצבאי: לא עברת',
      detail: [
        state.mil.pleasing >= RULES.milPleasing ? `${state.mil.pleasing} תשובות נשמעו כמו "מה שהם רוצים לשמוע". לפי המדריך של צמרת, זה פוגע בך.` : `${state.mil.points} נקודות מתוך 12. הסף של המשחק: ${RULES.milPass}.`,
        `גם עם מרק״ם ${state.mirkam}. רשמי: בלי לעבור את היום הזה אי אפשר להמשיך.`,
      ],
    };
  return {
    headline: 'סוף ההדגמה',
    detail: [
      state.demo === 'dapar' ? `במציאות המסלול שלך נעצר כבר בהתחלה: דפ״ר ${state.dapar}, והסף הוא 60.` : `במציאות המסלול שלך נעצר כבר בהתחלה: פסיכומטרי ${state.psy}, והסף הוא 680.`,
      state.milPassed ? 'בהדגמה עברת את התחנות וגם את המיון הצבאי.' : 'בהדגמה עברת את התחנות, אבל לא את המיון הצבאי.',
      state.demo === 'psy' ? 'רשמי: אפשר להיבחן בפסיכומטרי שוב, והציון הגבוה קובע.' : '',
    ],
  };
}

const AXIS = {
  waiting: 'חסר מעט בציון הסופי. מרק״ם גבוה יותר היה מספיק.',
  rejected: 'חסר בציון הסופי. 60% ממנו הוא המרק״ם.',
  mirkam: 'הציר שנפל: האישיותי, המרק״ם.',
  cutoff: 'הציר שנפל: הקוגניטיבי. פסיכומטרי או בגרות.',
  late: 'שום ציר לא נפל. רק השעון.',
  milday: 'הציר שנפל: הצבאי.',
  demo: 'הציר שעוצר: הסף הראשון.',
};

function leave(choice) {
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

async function results(game) {
  const { ui, state } = game;
  // ?step=results in dev, without a committee.
  if (!state.outcome) {
    state.final = finalScore(state.mirkam, state.y);
    state.outcome = 'accepted';
  }
  const { outcome } = state;
  const accepted = outcome === 'accepted';
  atHome(game, 'day', outcome === 'late' ? 'יולי · בבית' : 'בבית', 18 * 60 + 5);
  await ui.fadeIn();
  const { headline, detail } = ending(state);
  ui.setObjective('סוף המסלול', headline);
  const saved = { outcome, accepted, demo: state.demo ?? null, mirkam: state.mirkam ?? null, final: state.final ?? null, military: state.milPassed ?? null };
  saveResults('tzameret', saved);
  unlock('tzameret-done');
  if (accepted) unlock('tzameret-accepted');
  game.save('committee'); // a refresh comes back to the answer

  if (accepted) await factCards(game, { eyebrow: 'אחרי הטלפון · מה באמת מחכה', title: 'הדרך של צמרת', keys: ['october', 'studies', 'summers', 'service', 'growing', 'profile'] });

  // Only what was reached before the answer came.
  const reached = ['late', 'mirkam', 'cutoff'].indexOf(outcome);
  const lines = [
    ['פסיכומטרי ובגרות', `${state.psy} · ${state.bagrut}`],
    ['ציון קוגניטיבי', `${state.y.toFixed(2)}${state.cutoff && (reached < 0 || reached > 1) ? ` · סף ${state.cutoff.toFixed(2)}` : ''}`],
    ['השאלון', pct(state.bio)],
  ];
  if (reached !== 0) {
    state.stations.domains.forEach((v, i) => lines.push([DOMAINS[i], pct(v)]));
    lines.push(['קטעת באמצע משפט', state.stations.early ? (state.stations.early === 1 ? 'פעם אחת' : `${state.stations.early} פעמים`) : 'אף פעם'], ['מרק״ם', `${state.mirkam} · סף 180`]);
  }
  if (reached < 0) lines.push(['המיון הצבאי', `${state.mil.points}/12 · סף ${RULES.milPass}`], ['תשובות לרצות', String(state.mil.pleasing)], ['ציון סופי', `${state.final.toFixed(2)} · קו ${RULES.finalPass.toFixed(2)}`]);

  if (state.demo && outcome !== 'demo') detail.push('הדגמה בלבד: במציאות המסלול שלך נעצר כבר בסף הראשון.');
  const choice = await answerPhone(ui, {
    from: accepted ? 'צמרת · רפואה צבאית' : 'צמרת · סטטוס מועמדות',
    time: outcome === 'late' ? 'יולי' : outcome === 'mirkam' ? 'אוגוסט' : 'ספטמבר',
    headline,
    detail,
    lines,
    note: 'הניקוד, ההמרה למרק״ם, הסף במיון הצבאי והקו הסופי הם של המשחק. הקו האמיתי של צמרת לא פורסם.',
    buttons: [
      ...(accepted ? [] : [{ id: 'other', label: 'יש דרך אחרת' }]),
      { id: 'again', label: 'לנסות שוב', secondary: !accepted },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  if (choice !== 'other') {
    leave(choice);
    return;
  }
  const route = await otherWays(game, { weak: AXIS[outcome] });
  saveResults('tzameret', { ...saved, route });
  const r = ROUTES.find((x) => x.id === route);
  ui.setObjective('דרך אחרת', r.title);
  const last = await answerPhone(ui, {
    from: 'צמרת · דרך אחרת',
    time: 'הצעד הבא',
    headline: `הדרך שלך: ${r.title}`,
    detail: [...r.points, route === 'again' ? AXIS[outcome] : ''],
    lines: [],
    note: `${r.tag[0]}: ${r.tag[1]}. כדאי לבדוק באתר לפני שנרשמים.`,
    buttons: [
      { id: 'again', label: 'לשחק שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  leave(last);
}

const STEP_HANDLERS = { invite, gates, bio, summons, circuit: stations, shaul, score, cutoff, milday, committee, results };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
