import { HOME_SPOTS, phone, sitAtDesk, leaveDesk } from '../../pilot-path/shared/home-screening.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { FACTS, SMS_INVITE, PROFILES, COMBAT, TRACKS, trackStatus, SCALE, STATEMENTS, BIO, TASK_ORDER } from './content.js';
import { bioForm, trackBoard, combatCards, lobby, lectureCall, simulationCall, interviewCall, groupVariant } from './screens.js';

// The screening for the designated officer tracks (official guide, 16.07.2023, updated 07.10.2026, + the role pages):
//   invite (how you ranked the cluster, the SMS) → paths (profile 72+: the combat tracks with their own screening)
//   → questionnaire (timed statements + four questions about you) → ranking (the tracks, by corps, and שנת קבע)
//   → gate (the quiet gate: accepted by the questionnaire alone, invited to the online follow-up, or out)
//   → prep (computer, room, light, being early) → lecture → simulation (eight in a call) → interview
//   → waiting (about a month, after 2017) → results (which corps, and a waiver).
// The report lists prep before the questionnaire. Here it comes right before the live call, because the 2021 rules it
// shows (camera, being late) only mean something when somebody is waiting on the other side.

export const STEPS = ['invite', 'paths', 'questionnaire', 'ranking', 'gate', 'prep', 'lecture', 'simulation', 'interview', 'waiting', 'results'];

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
/** Whole percents, so the number on the phone and the pass line always agree. */
const round2 = (v) => Math.round(v * 100) / 100;
const track = (id) => TRACKS.find((t) => t.id === id);

// The game's own lines and weights (nothing official was published about how it is decided).
const EARLY = 0.85;
const OUT = 0.5;
const PASS = 0.6;
const WEIGHTS = { quest: 0.3, sim: 0.4, interview: 0.3 };

/**
 * Dev only (?step=…): fill what the skipped steps would have set (only the keys that are missing) with a decent run.
 */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const sim = { triage: 1, unmuted: true, owners: {}, right: 5, scores: {}, did: {}, brief: 1, thinking: 0.9, comm: 0.9, team: 0.9, command: 0.9, sim: 0.9 };
  const fill = {
    sex: 'f',
    profile: 64,
    bio: { role: 0, volunteer: 1, failure: 0, friends: 0 },
    consistency: 0.9,
    quest: 0.78,
    order: ['tana', 'matpash', 'keshet'],
    gate: 'more',
    lobby: { device: 'computer', spot: 'room', light: 'front', when: 'early' },
    sim,
    interview: { interview: 0.9, story: true, knew: true, mayWaive: false },
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
  if (['waiting', 'results'].includes(game.resume.devStep)) decide(game);
}

/** The final score and the corps. Official: data, preferences, professional reasons, the army's needs. The rule is ours. */
function decide(game) {
  const { state } = game;
  const luck = import.meta.env.DEV && window.__kzunaLuck != null ? window.__kzunaLuck : Math.random();
  if (state.gate === 'early') {
    state.final = state.quest;
    state.passed = true;
    state.place = 0;
  } else {
    state.final = round2(WEIGHTS.quest * state.quest + WEIGHTS.sim * state.sim.sim + WEIGHTS.interview * state.interview.interview);
    state.passed = state.final >= PASS;
    if (state.final >= 0.8) state.place = 0;
    else if (state.final >= 0.7) state.place = luck < 0.6 ? 0 : 1;
    else state.place = luck < 0.5 ? 1 : 2;
  }
}

/** Back in the room at a given time of day. */
function atHome(game, time) {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
}

async function invite(game) {
  const { ui, state } = game;
  atHome(game, 'night');
  game.setClock('יום א׳', 19 * 60 + 5);
  await ui.fadeIn();
  state.sex = (await ui.talk('אני', 'שאלון ההעדפות כבר מאחוריי. מי אני במשחק?', ['אני בת', 'אני בן'])) === 0 ? 'f' : 'm';

  const tzav = loadResults('tzav-rishon');
  if (tzav?.profile != null) {
    state.profile = tzav.profile;
    if (tzav.profile < 45 || (tzav.dapar != null && tzav.dapar < 60)) {
      state.demo = 'data';
      if (tzav.profile < 45) state.profile = 64;
      await ui.talk(
        'אני',
        `בצו הראשון קיבלתי פרופיל ${tzav.profile} ודפ״ר ${tzav.dapar ?? '—'}. ברוב דפי התפקיד כתוב דפ״ר 60 ופרופיל 45 ומעלה, אז במציאות כנראה לא הייתי מוזמן/ת. ממשיכים כהדגמה${tzav.profile < 45 ? ', עם פרופיל 64' : ''}.`,
      );
    }
  } else {
    const k = await ui.talk('אני', 'ומה הפרופיל שלי? (עוד אין תוצאה מהצו הראשון, אז בוחרים כאן. הדפ״ר במשחק: 60 ומעלה.)', PROFILES.map((p) => p.label));
    state.profile = PROFILES[k].value;
  }

  const rank = await ui.talk('אני', 'איך דירגתי את האשכול של הקצונה הייעודית בשאלון ההעדפות?', ['גבוה. זה מה שאני רוצה', 'נמוך. סתם סימנתי']);
  if (rank === 1) {
    state.demo ??= 'low';
    await ui.talk('אני', 'לפי המדריך הרשמי, מוזמנים מי שדירגו גבוה. במציאות כנראה לא הייתי מקבל/ת זימון. ממשיכים כהדגמה.');
  }
  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  game.save('invite');
}

async function paths(game) {
  const { ui, state } = game;
  if (state.profile >= 72) {
    const pick = await combatCards(game, { sex: state.sex });
    if (pick) {
      const t = COMBAT.find((c) => c.id === pick);
      const lines = {
        kesharg: 'עדות (ריאיון באתר מתגייסים, 18.08.2026): קשר״גית שהתגייסה ב־08.2022 מספרת על נתונים, אחריהם גיבוש, ואז חתימה.',
        kaman: 'המיון שלו מתחיל בכלל חמ״ן. את השלב הזה אפשר לשחק כבר עכשיו.',
        meteor: 'חדשות (מעריב, 07.02.2026): גם לוחמות עוברות את מסלול מטאור.',
      };
      const choice = await answerPhone(ui, {
        from: 'ההחלטה שלך',
        time: 'יום א׳ · 19:40',
        headline: `${t.name}: מיון נפרד`,
        detail: ['המסלול הזה לא עובר דרך השאלון והסימולציה של היום. יש לו מיון משלו.', lines[pick], pick === 'kaman' && state.sex === 'f' ? 'לפי הדף הרשמי הוא לא פתוח לבנות. אתר ההכנה כותב אחרת. כדאי לשאול במיטב.' : ''],
        note: pick === 'kaman' ? '' : 'אין לזה עדיין שלב במשחק.',
        buttons: [
          { id: 'stay', label: 'בכל זאת, המיון הזה' },
          ...(t.link ? [{ id: 'link', label: 'לשלב כלל חמ״ן', secondary: true }] : []),
          { id: 'menu', label: 'לתפריט הראשי', secondary: true },
        ],
      });
      if (choice !== 'stay') {
        saveResults('kzuna-yeudit', { outcome: 'combat', combat: pick, placed: false });
        window.location.href = choice === 'link' ? t.link : '../main-screen/';
        await new Promise(() => {}); // the page is on its way out
      }
    }
  }
  game.save('paths');
}

async function questionnaire(game) {
  const { state } = game;
  await sitAtDesk(game, 'למלא את השאלון');
  const q = await scaleQuestionnaire(game, {
    url: 'שאלון מקוון · קצונה ייעודית · חלק א׳',
    title: 'כמה זה נכון עליי?',
    intro: 'רשמי (המדריך, עודכן 10.2026): שאלות ביוגרפיות ואישיות, בלי מבחני ידע. של המשחק: עשרה היגדים, 9 שניות לכל אחד. חלקם שואלים אותו דבר פעמיים, אז פשוט עונים בכנות.',
    statements: STATEMENTS,
    scale: SCALE,
    seconds: 9,
    doneText: 'חלק א׳ נשמר.',
  });
  const max = SCALE.length - 1;
  const paired = STATEMENTS.filter((s) => s.pair);
  const lean = paired.reduce((sum, s) => {
    const v = q.answers[s.id];
    return sum + (v == null ? 0 : (s.reverse ? max - v : v) / max);
  }, 0) / paired.length;
  const polished = STATEMENTS.filter((s) => s.polish && q.answers[s.id] === max).length;
  state.bio = await bioForm(game);
  const bio = BIO.reduce((sum, b) => sum + b.choices[state.bio[b.id]].score, 0) / BIO.length;
  state.consistency = q.consistency;
  state.skipped = q.skipped;
  state.polished = polished;
  // Consistency 30%, what you say you do 50%, the background 20%, and 8% off for every "too good to be true". Careful
  // honest answers land just under the early line; only strong and consistent ones skip the follow-up.
  state.quest = round2(Math.max(0, 0.3 * q.consistency + 0.5 * lean + 0.2 * bio - 0.08 * polished));
  game.save('questionnaire');
}

async function ranking(game) {
  const { ui, state } = game;
  const { order, keva } = await trackBoard(game, { sex: state.sex, profile: state.profile });
  state.order = order;
  if (!keva) {
    state.demo ??= 'keva';
    await ui.talk('אני', 'לפי המדריך הרשמי, שנת הקבע היא חלק מהמסלול. בלי זה אין קצונה ייעודית. ממשיכים כהדגמה.');
  }
  state.gate = state.quest >= EARLY && state.consistency >= 0.85 && !state.polished ? 'early' : state.quest < OUT ? 'out' : 'more';
  leaveDesk(game);
  game.save('ranking');
}

async function gate(game) {
  const { ui, state } = game;
  await ui.interlude('כמה ימים אחר כך… (כמה בדיוק: לא פורסם)', 1800);
  atHome(game, 'day');
  game.setClock('יום ד׳', 14 * 60 + 20);
  await phone(game, 'תשובה על השאלון');
  const text = {
    early: ['שלום! עברנו על השאלון שלך.', 'התקבלת למסלול הקצונה הייעודית לפי השאלון. לא צריך להגיע למיון ההמשך.', 'שם החיל יגיע במסרון נוסף.'],
    more: ['שלום! עברנו על השאלון שלך.', 'זומנת למיון המשך מקוון: הרצאה, מיון קבוצתי וריאיון.', 'היום ב־17:00. הקישור נשלח אלייך.'],
    out: ['שלום! עברנו על השאלון שלך.', 'לצערנו לא נמצאת מתאים/ה למסלול הקצונה הייעודית.'],
  }[state.gate];
  await smsPanel(ui, { from: 'מתגייסים · קצונה ייעודית', time: 'יום ד׳ · 14:20', text: [...text, '(נוסח ההודעה של המשחק)'] });
  await ui.fact(FACTS.gate.title, FACTS.gate.points);
  if (state.gate === 'early') {
    const k = await ui.talk('אני', 'התקבלתי, ואף אחד עוד לא ראה אותי. מה עכשיו?', ['רוצה לראות מה האחרים עוברים (לא ישנה את התשובה)', 'ישר לתשובה']);
    if (k === 1) {
      game.save('interview');
      game.jumpTo('waiting');
      return;
    }
  }
  if (state.gate === 'out') {
    game.save('waiting');
    game.jumpTo('results');
    return;
  }
  game.save('gate');
}

async function prep(game) {
  const { ui, state } = game;
  game.setClock('יום ד׳', 16 * 60 + 45);
  await sitAtDesk(game, 'להתכונן לשיחה');
  for (;;) {
    const picked = await lobby(game, state.lobby ?? {});
    state.lobby = picked;
    if (picked.device === 'computer' && picked.when !== 'late') break;
    const late = picked.when === 'late';
    game.setClock(undefined, 17 * 60 + 6);
    fx.fail();
    const choice = await answerPhone(ui, {
      from: 'מתגייסים · קצונה ייעודית',
      time: 'יום ד׳ · 17:06',
      headline: 'נרשמת כמי שלא התייצב/ה',
      detail: [
        late ? 'נכנסת ב־17:06. השיחה כבר התחילה, והקישור נסגר.' : 'התחברת מהטלפון. בכללים כתוב מחשב, והשיחה לא נפתחה לך (של המשחק).',
        'רשמי, ישן (מתגייסים, 10.11.2021): איחור נחשב אי־התייצבות, ואין מיון חוזר.',
      ],
      note: 'במציאות אין "לנסות שוב". הכפתור הזה הוא של המשחק.',
      buttons: [
        { id: 'retry', label: 'לנסות שוב' },
        { id: 'end', label: 'לסיים כאן', secondary: true },
      ],
    });
    state.noShows = (state.noShows ?? 0) + 1;
    if (choice === 'end') {
      if (state.gate === 'early') {
        // Already accepted by the questionnaire: this was only a look at what the others go through.
        leaveDesk(game);
        game.save('interview');
        game.jumpTo('waiting');
        return;
      }
      state.missed = late ? 'late' : 'phone';
      leaveDesk(game);
      game.save('waiting');
      game.jumpTo('results');
      return;
    }
    game.setClock(undefined, 16 * 60 + 45);
  }
  state.missed = null;
  await ui.fact(FACTS.online.title, FACTS.online.points);
  game.save('prep');
}

/** A refresh in the middle of the evening starts standing in the room; the call needs the chair and the screen. */
function openCall(game, minutes) {
  game.setClock('יום ד׳', minutes);
  game.world.setScreen('call');
  fx.zoomJoin?.();
}

async function lecture(game) {
  const { state } = game;
  openCall(game, 17 * 60);
  const split = state.order.map(track).find((t) => trackStatus(t, state).kind === 'split');
  state.asked = await lectureCall(game, { splitTrack: split });
  game.save('lecture');
}

async function simulation(game) {
  const { ui, state } = game;
  openCall(game, 17 * 60 + 20);
  state.sim = await simulationCall(game, { noise: state.lobby.spot === 'salon', dark: state.lobby.light === 'back', missFirst: state.lobby.when === 'exact' });
  if (state.sim.unmuted && state.sim.scores.hand === 1 && state.sim.right === TASK_ORDER.length) unlock('kzuna-yeudit-ears');
  await ui.fact(FACTS.day.title, FACTS.day.points);
  game.save('simulation');
}

async function interview(game) {
  const { state } = game;
  openCall(game, 19 * 60);
  state.interview = await interviewCall(game, { order: state.order, bio: state.bio, group: groupVariant(state.sim) });
  leaveDesk(game);
  game.save('interview');
}

async function waiting(game) {
  const { ui, state } = game;
  if (state.passed === undefined) decide(game);
  await ui.interlude('עובר כחודש… (לפי 2017. כמה מחכים היום: לא פורסם)', 2200);
  atHome(game, 'day');
  game.setClock('כחודש אחרי', 16 * 60 + 10);
  await phone(game, 'מסרון חדש');
  const corps = track(state.order[state.place]);
  await smsPanel(ui, {
    from: 'מתגייסים · קצונה ייעודית',
    time: 'כחודש אחרי · 16:10',
    text: state.passed
      ? ['שלום! סיימת את המיון לקצונה הייעודית.', `התקבלת למסלול: ${corps.name}, ${corps.sub}.`, 'אפשר לוותר עד שבוע מיום המיון, וגם ביום הגיוס.', '(נוסח ההודעה של המשחק)']
      : ['שלום! סיימת את המיון לקצונה הייעודית.', 'לצערנו לא נמצאת מתאים/ה למסלול.', '(נוסח ההודעה של המשחק)'],
  });
  await ui.fact(FACTS.then.title, FACTS.then.points);
  if (state.passed) await ui.fact(FACTS.assign.title, FACTS.assign.points);
  game.save('waiting');
}

/** The weakest part of the day in one line. */
function reason(state) {
  const parts = [
    ['השאלון', state.quest, state.consistency < 0.7 ? 'היגדים שאומרים אותו דבר קיבלו תשובות הפוכות.' : 'התשובות לא הראו הרבה אחריות והובלה.'],
    ['המיון הקבוצתי', state.sim?.sim, weakGroup(state.sim)],
    ['הריאיון', state.interview?.interview, state.interview?.story === false ? 'הסיפור לא תאם את מה שכתבת בשאלון.' : 'התשובות לא הראו למה דווקא המסלול הזה.'],
  ].filter(([, v]) => v != null);
  const [name, value, why] = parts.reduce((a, b) => (b[1] < a[1] ? b : a));
  return `הכי הוריד אותך: ${name} (${pct(value)}). ${why}`;
}

function weakGroup(sim) {
  if (!sim) return '';
  const why = {
    thinking: 'מה דחוף ומה לא היה מבולבל.',
    comm: 'היו כאלה שניסו לדבר, ואף אחד לא שמע אותם.',
    team: 'המשימות לא הגיעו למי שמבינים בהן.',
    command: 'ברגעים שצריך להחליט, לא באה החלטה.',
  };
  const low = Object.keys(why).reduce((a, b) => (sim[b] < sim[a] ? b : a));
  return why[low];
}

async function results(game) {
  const { ui, state } = game;
  const corps = state.passed ? track(state.order[state.place]) : null;
  let outcome;
  let headline;
  let detail;
  if (state.missed) {
    outcome = 'noshow';
    headline = 'לא התייצבת למיון';
    detail = [state.missed === 'late' ? 'נכנסת לשיחה באיחור.' : 'התחברת מהטלפון ולא מהמחשב.', 'רשמי, ישן (2021): איחור נחשב אי־התייצבות, ואי אפשר לעשות את המיון שוב.'];
  } else if (state.gate === 'out') {
    outcome = 'questionnaire';
    headline = 'לא נמצאת מתאים/ה, אחרי השאלון';
    detail = [
      `ציון השאלון: ${pct(state.quest)}. הסף של המשחק: 50%.`,
      state.consistency < 0.7 ? 'היגדים שאומרים אותו דבר קיבלו תשובות הפוכות.' : state.skipped > 2 ? `לא ענית בזמן על ${state.skipped} היגדים.` : 'התשובות לא הראו הרבה אחריות והובלה.',
      'השיבוץ ממשיך לפי שאלון ההעדפות (הסקה של המשחק, לא כתוב במקור).',
    ];
  } else if (!state.passed) {
    outcome = 'unfit';
    headline = 'לא נמצאת מתאים/ה, אחרי מיון ההמשך';
    detail = [`הציון המשוקלל: ${pct(state.final)}. הסף של המשחק: 60%.`, reason(state), 'השיבוץ ממשיך לפי שאלון ההעדפות (הסקה של המשחק, לא כתוב במקור).'];
  } else {
    const place = ['הראשונה', 'השנייה', 'השלישית'][state.place];
    const k = await ui.talk('אני', `${corps.name}. זו העדיפות ${place} שלי. מה עושים?${state.interview?.mayWaive && state.place > 0 ? ' (בריאיון אמרתי שכנראה אוותר.)' : ''}`, ['ממשיך/ה למסלול', 'חותם/ת ויתור']);
    await ui.fact(FACTS.withdraw.title, FACTS.withdraw.points);
    const split = trackStatus(corps, state).kind === 'split';
    if (k === 1) {
      outcome = 'waiver';
      headline = `התקבלת ל${corps.name}, וויתרת`;
      detail = ['חוזרים לשיבוץ הרגיל לפי שאלון ההעדפות (הסקה של המשחק).'];
    } else {
      outcome = 'placed';
      headline = state.gate === 'early' ? `התקבלת לפי השאלון: ${corps.name}` : `התקבלת: ${corps.name}`;
      detail = [`${corps.role} · העדיפות ${place} שלך.`, `רשמי (דף התפקיד, ${corps.date}): ${corps.fact}`];
      if (split) detail.push(`⚠️ הדפים הרשמיים לא מסכימים אם פרופיל ${state.profile} מתאים ל${corps.name}. במציאות בודקים את זה במיטב לפני שחותמים.`);
      await ui.fact(FACTS.road.title, FACTS.road.points);
    }
  }
  if (state.demo) detail.push({ data: 'הדגמה בלבד: עם הנתונים מהצו הראשון כנראה לא היה זימון.', low: 'הדגמה בלבד: מוזמנים רק מי שדירגו את האשכול גבוה.', keva: 'הדגמה בלבד: בלי שנת קבע אין קצונה ייעודית.' }[state.demo]);
  detail = detail.filter(Boolean);
  if (state.demo && state.passed) headline += ' (הדגמה)';

  const placed = outcome === 'placed';
  saveResults('kzuna-yeudit', { outcome, placed, track: corps?.id ?? null, early: state.gate === 'early', demo: state.demo ?? null, final: state.final ?? null });
  unlock('kzuna-yeudit-done');
  if (placed && !state.demo) unlock('kzuna-yeudit-placed');
  ui.setObjective('סוף המיון', headline);
  game.save('waiting'); // a refresh comes back to this screen

  const lines = [['שאלון', `${pct(state.quest)} · עקביות ${pct(state.consistency)}`]];
  if (state.sim && !state.missed) {
    lines.push(['חשיבה', pct(state.sim.thinking)], ['תקשורת', pct(state.sim.comm)], ['עבודת צוות', pct(state.sim.team)], ['פיקודיות', pct(state.sim.command)]);
    if (state.interview) lines.push(['ריאיון', pct(state.interview.interview)]);
  }
  if (state.final != null && !state.missed && state.gate === 'more') lines.push(['משוקלל', `${pct(state.final)} · סף 60%`]);
  const choice = await answerPhone(ui, {
    from: 'מתגייסים · קצונה ייעודית',
    time: 'סוף המיון',
    headline,
    detail,
    lines,
    note: 'של המשחק: כל הציונים, הספים (85%, 50%, 60%), המשקלות (שאלון 30%, קבוצה 40%, ריאיון 30%) וכלל השיבוץ. איך מחליטים באמת לא פורסם.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  await ui.fact(FACTS.reform.title, FACTS.reform.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { invite, paths, questionnaire, ranking, gate, prep, lecture, simulation, interview, waiting, results };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
