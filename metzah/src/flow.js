import { HOME_SPOTS, phone, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  FACTS,
  SEASONS,
  SMS_INVITE,
  BAG,
  FOCUS,
  GUARD,
  CLERK,
  OFFICER,
  ASSESSORS,
  INTERVIEWER,
  QUESTIONNAIRE,
  LECTURE,
  LECTURE_QUESTIONS,
  CONTRADICTIONS,
  INTERVIEW,
  MP_ROLES,
  PANEL,
} from './content.js';
import { packBag, bioQuestionnaire, caseFile, discussion, domScore, rankRoles } from './screens.js';

// יום המיון לחוקרים פליליים במצ״ח (official article 21.08.2023 + the live role page, read 12.12.2026):
//   invite (the SMS at home: "what is מצ״ח?") → pack (the bag and the night) → arrival (the gate, central region)
//   → questionnaire (station 1: biographical) → lecture (station 2: the opening talk)
//   → simulation (station 3: the case file alone, then a group of ten; below the line the day ends here)
//   → interview (station 4: a senior commander) → waiting (the SMS a few days later) → results (waiver or go on)
//   → pashatz (optional epilogue: the back door in the MP basic training, after an official source from 2021).

export const STEPS = ['invite', 'pack', 'arrival', 'questionnaire', 'lecture', 'simulation', 'interview', 'waiting', 'results', 'pashatz'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};

// The game's own lines and weights (nothing official was published about how the unit decides).
const PASS_SIM = 0.55;
const PASS_FINAL = 0.6;
const WEIGHTS = { consistency: 0.15, sim: 0.45, interview: 0.4 };
const SIM_PARTS = { reading: 0.15, talk: 0.3 };
const BACKDOOR_ODDS = 0.35;

/**
 * Dev only (?step=…): the steps before the chosen one were skipped, so fill what the later steps read (only the keys
 * that are missing) with a good day. Without this a start at the interview or the results shows "NaN%".
 */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const fill = {
    who: 'm',
    season: SEASONS[0].id,
    checked: 'site',
    bag: BAG.filter((b) => b.need).map((b) => b.id),
    slept: 8,
    focus: 1,
    answers: Object.fromEntries(QUESTIONNAIRE.map((q) => [q.id, 0])),
    asked: [],
    reading: 1,
    found: CONTRADICTIONS.map((c) => c.id),
    wrong: 0,
    team: 0.9,
    fit: 0.87,
    dom: 60,
    acts: ['propose', 'summarize', 'support'],
    talk: 0.92,
    focusFinal: 1,
    sim: 0.95,
    gate: true,
    interview: 1,
    consistency: 1,
    redFlag: false,
    final: 0.98,
    passed: true,
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
}

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('יום א׳', 19 * 60 + 30);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'עוד מעט שנה לגיוס. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  const s = await ui.talk('אני', 'יש שתי עונות מיון בשנה (רשמי, 2023). החודשים לא פורסמו, אז במשחק הן נקראות א׳ ו־ב׳. באיזו אני?', SEASONS.map((x) => x.label));
  state.season = SEASONS[s].id;

  const tzav = loadResults('tzav-rishon');
  if (tzav && ((tzav.profile != null && tzav.profile < 64) || (tzav.dapar != null && tzav.dapar < 50))) {
    state.demo = 'data';
    await ui.talk('אני', `לפי הצו הראשון שלי (פרופיל ${tzav.profile ?? '—'}, דפ״ר ${tzav.dapar ?? '—'}) במציאות לא הייתי מוזמן/ת: דף התפקיד דורש פרופיל 64+ ודפ״ר 50+. במשחק ממשיכים, כהדגמה.`);
  }

  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  const k = await ui.talk('אני', 'רגע. מצ״ח? מה זה בכלל מצ״ח? אף פעם לא ביקשתי את זה.', [
    'בודק/ת באתר מתגייסים מה התפקיד',
    'שולח/ת הודעה לחבר/ה ששירת/ה שם',
    'לא בודק/ת כלום. נראה ביום המיון',
  ]);
  state.checked = ['site', 'friend', null][k];
  if (state.checked === 'friend') {
    await ui.talk('חבר/ה ששירת/ה במצ״ח', 'אצלנו? חקירות: תשאול חשודים, גביית עדויות, ביקור בזירות. מחפשים אנשים רגועים, מסודרים, שיודעים להתבטא. ותדע/י שהזמינות היא כמעט כל הזמן.');
    await ui.talk('אני', '(הדמות של המשחק, אבל הדברים מהמקורות: כתבה רשמית במתגייסים 21.08.2023, ועדות של חוקרת באתר מתגייסים 07.09.2023.)');
  }
  await ui.fact(FACTS.heard.title, FACTS.heard.points);
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  if (state.who === 'f') {
    await ui.fact(FACTS.girls.title, FACTS.girls.points);
    const sign = await ui.talk('אני', 'כדי להתמיין צריך לחתום על 16א (32 חודשי שירות). לחתום?', ['כן, חותמת', 'לא חותמת']);
    if (sign === 1) {
      state.demo = '16a';
      await ui.talk('אני', 'במציאות, בלי החתימה אין זימון למיון. במשחק ממשיכה, כהדגמה בלבד.');
    }
  }
  game.save('invite');
}

async function pack(game) {
  const { ui, state } = game;
  await ui.interlude('יום ד׳ בערב, יום לפני המיון…', 1600);
  game.setClock('יום ד׳', 21 * 60 + 30);
  const packed = await packBag(game);
  state.bag = [...packed];
  const missing = BAG.filter((b) => b.need && !packed.has(b.id));
  const extra = BAG.filter((b) => !b.need && packed.has(b.id));
  if (!missing.length) ui.toast(extra.length ? `כל מה שצריך בתיק (ו${extra.map((b) => b.label).join(', ')} סתם מכבידים).` : 'כל מה שצריך בתיק.', 2800);
  else ui.toast(`שכחת: ${missing.map((b) => b.label).join(', ')}.`, 3200);
  await ui.fact(FACTS.pack.title, FACTS.pack.points);
  const k = await ui.talk('אני', 'השעה 22:10. יוצאים מחר ב־06:15. מתי הולכים לישון?', [
    'עכשיו. מחר יום ארוך',
    'אחרי עוד פרק אחד (00:30)',
    'יש משחק עם החבר׳ה (02:00)',
  ]);
  state.slept = [8, 5.7, 4.2][k];
  // The game's own: forgotten things and a short night cost "ריכוז".
  state.focus = 1 - missing.reduce((s, b) => s + (FOCUS.missing[b.id] ?? 0), 0) - FOCUS.sleep[k];
  if (k > 0) await ui.talk('אני', '(הטיפ הרשמי של מפקד המיון: להגיע אחרי שינה טובה. נראה מחר.)');
  game.save('pack');
}

async function arrival(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  await ui.interlude('יום ה׳, 06:15. נסיעה לאזור המרכז…', 1600);
  await leaveHome(game);
  game.setClock('יום ה׳', 7 * 60 + 50);
  const forgot = [!bag.has('id') && 'תעודה מזהה', !bag.has('callup') && 'דף הזימון'].filter(Boolean);
  await roomScene(game, { place: 'יחידת מצ״ח · אזור המרכז · 07:50', bg: 'kh-entrance', who: { ...GUARD } }, async (api) => {
    await api.say('בוקר טוב. יום מיון לחוקרים? תעודה מזהה ודף זימון, בבקשה.');
    if (forgot.length) {
      await api.ask('…', [`אוי. שכחתי ${forgot.join(' ו')}`]);
      await api.say('בלי זה אני צריך לברר מולם. תחכה/י בצד, זה ייקח קצת.');
      api.setScene('השער · 08:25', { ...CLERK }, 'kh-entrance');
      await api.say('מצאתי אותך ברשימה. אפשר להיכנס, אבל פספסת את ההתחלה ותצטרך/י להשלים מהר. בפעם הבאה להביא.');
      state.lateGate = true;
    } else await api.say('מצוין. ישר, ואז ימינה לאולם. בהצלחה.');
    // After the wait at the gate (08:25) the hall is later too, not back at 08:10.
    api.setScene(`אולם הקליטה · ${forgot.length ? '08:30' : '08:10'}`, { ...CLERK }, 'kh-corridor');
    await api.say('ברוכים הבאים. היום יש ארבע תחנות, והוא ייגמר בסביבות ארבע אחר הצהריים (השעות של המשחק). מתחילים בשאלון.');
    if (!bag.has('food') || !bag.has('drink')) await api.say('(אין לך אוכל או שתייה. יום של כ־8 שעות. זה ירגיש.)', 'אני');
  });
  ui.setObjective('יום המיון במצ״ח', 'ארבע תחנות · כ־8 שעות');
  await ui.fact(FACTS.day.title, FACTS.day.points);
  game.save('arrival');
}

async function questionnaire(game) {
  const { state } = game;
  game.setClock(undefined, 8 * 60 + 30);
  state.answers = await bioQuestionnaire(game);
  game.save('questionnaire');
}

async function lecture(game) {
  const { ui, state } = game;
  game.setClock(undefined, 9 * 60 + 30);
  const asked = await roomScene(game, { place: 'אולם · שיחת פתיחה · 09:30', bg: 'kh-interview', who: { ...OFFICER } }, async (api) => {
    for (const line of LECTURE) await api.say(line);
    const left = [...LECTURE_QUESTIONS];
    const done = [];
    for (let n = 0; n < 2 && left.length; n++) {
      const k = await api.ask(n ? 'עוד שאלה?' : 'יש לכם זמן לשאלות. מי רוצה?', [...left.map((q) => `שואל/ת: "${q.q}"`), n ? 'זהו, אין לי עוד שאלות' : 'לא שואל/ת כלום']);
      if (k >= left.length) break;
      const [q] = left.splice(k, 1);
      done.push(q.id);
      await api.say(q.a);
    }
    await api.say('עוד מעט מתחילה הסימולציה. בהצלחה לכולם.');
    return done;
  });
  state.asked = asked;
  if (asked.length) {
    state.focus = (state.focus ?? 1) + FOCUS.question;
    ui.toast('+מעורבות (של המשחק): שאלת שאלה בשיחת הפתיחה.', 2600);
  }
  await ui.fact(FACTS.role.title, FACTS.role.points);
  await ui.fact(FACTS.tip.title, FACTS.tip.points);
  game.save('lecture');
}

async function simulation(game) {
  const { ui, state } = game;
  game.setClock(undefined, 10 * 60 + 30);
  const file = await caseFile(game);
  state.reading = file.score;
  state.found = file.found;
  state.wrong = file.wrong;
  if (file.found.length === CONTRADICTIONS.length && !file.wrong) unlock('metzah-file');

  game.setClock(undefined, 11 * 60);
  const talk = await discussion(game, { found: file.found });
  state.team = talk.team;
  state.fit = talk.fit;
  state.dom = talk.dom;
  state.acts = talk.actions;
  state.talk = 0.35 * talk.team + 0.3 * talk.fit + 0.35 * domScore(talk.dom);
  state.focusFinal = Math.max(FOCUS.min, Math.min(1, state.focus ?? 1));
  state.sim = ((SIM_PARTS.reading * state.reading + SIM_PARTS.talk * state.talk) / (SIM_PARTS.reading + SIM_PARTS.talk)) * state.focusFinal;
  state.gate = state.sim >= PASS_SIM;
  await ui.fact(FACTS.sim.title, FACTS.sim.points); // what in the simulation is official and what is the game's

  game.setClock(undefined, 13 * 60);
  await roomScene(game, { place: 'מסדרון · 13:00', bg: 'kh-corridor', who: { ...ASSESSORS[0], title: 'סימולציה' } }, async (api) => {
    await api.say('תודה לכולם. אני מקריאה את השמות של מי שממשיכים לריאיון אישי. מי שלא שומע/ת את השם, היום שלו/ה נגמר כאן.');
    if (state.gate) {
      await api.say('נוי… הילה… שקד… ואת/ה. חכו כאן, קוראים לכם לפי הסדר.');
    } else {
      await api.say('נוי… הילה… שקד… אלון. זהו. לכל השאר, תודה רבה על היום.');
      await api.ask('השם שלי לא הוקרא.', ['אוסף/ת את התיק ויוצא/ת הביתה']);
    }
  });
  if (!state.gate) {
    state.stage = 'gate';
    game.save('waiting');
    game.jumpTo('results');
    return;
  }
  game.save('simulation');
}

async function interview(game) {
  const { ui, state } = game;
  game.setClock(undefined, 14 * 60 + 30);
  const toldClosed = { value: false };
  const result = await roomScene(game, { place: 'חדר ריאיון · 14:30', bg: 'kh-interview', who: { ...INTERVIEWER } }, async (api) => {
    await api.say(`שלום, אני ${INTERVIEWER.name}. נדבר קצת. אין כאן תשובה נכונה, אבל יש תשובה כנה.`);
    const ask = async (item, choices = item.choices) => {
      const order = shuffle(choices);
      dev(choices.reduce((a, b) => (b.score > a.score ? b : a)).text);
      const k = await api.ask(item.q, order.map((c) => c.text));
      dev(null);
      return order[k];
    };
    const scores = [];
    const c1 = await ask(INTERVIEW.q1, INTERVIEW.q1.choices(state.checked));
    scores.push(c1.score);
    if (c1.closed) {
      toldClosed.value = true;
      await api.say('כדאי לדעת: לפי אתר הדרכה לבנות (אלומה, 2024), השירות אצלנו הוא בבסיס סגור.');
    }
    const c2 = await ask(INTERVIEW.q2);
    scores.push(c2.score);
    const redFlag = Boolean(c2.redFlag);
    if (redFlag) await api.say('(המראיינת מניחה את העט, ורושמת משהו ארוך.)', '');
    const c3 = await ask(INTERVIEW.q3);
    scores.push(c3.score);
    const variant = state.dom > 65 ? 'loud' : state.dom < 35 ? 'quiet' : 'mid';
    const c4 = await ask(INTERVIEW.q4[variant]);
    scores.push(c4.score);

    // Back to the questionnaire: is the story the same one?
    const backId = Math.random() < 0.5 ? 'lie' : 'mistake'; // drawn once (not inside find, where it could miss both)
    const item = QUESTIONNAIRE.find((q) => q.id === backId);
    const wrote = state.answers?.[item.id] ?? 0;
    const stories = shuffle(item.stories.map((text, k) => ({ text, k })));
    dev(item.stories[wrote]);
    const k5 = await api.ask(`בשאלון, על "${item.q}", ענית: "${item.choices[wrote]}". תספר/י לי על זה.`, stories.map((x) => x.text));
    dev(null);
    const consistency = stories[k5].k === wrote ? 1 : 0.2;
    if (consistency < 1) await api.say('(המראיינת מעלעלת בשאלון, ורושמת משהו.)', '');

    const c6 = await ask(INTERVIEW.q6);
    scores.push(c6.score);
    await api.say('תודה. התשובה תגיע במסרון בעוד כמה ימים.');
    return { interview: mean(scores), consistency, redFlag };
  });
  state.interview = result.interview;
  state.consistency = result.consistency;
  state.redFlag = result.redFlag;
  state.final = WEIGHTS.consistency * result.consistency + WEIGHTS.sim * state.sim + WEIGHTS.interview * result.interview;
  state.passed = state.final >= PASS_FINAL && !result.redFlag;
  if (toldClosed.value) await ui.fact(FACTS.closed.title, FACTS.closed.points);
  await ui.fact(FACTS.life.title, FACTS.life.points);
  game.save('interview');
}

async function waiting(game) {
  const { ui, state, sky, world, player } = game;
  await ui.interlude('עוברים כמה ימים…', 1800);
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית', 16 * 60 + 40);
  await phone(game, 'מסרון חדש');
  await smsPanel(ui, {
    from: 'מיטב · מיונים',
    time: '16:40',
    text: state.passed
      ? ['תודה על השתתפותך ביום המיון לחוקרים פליליים במצ״ח.', 'נמצאת מתאים/ה לתפקיד.', 'אפשר לחתום ויתור עד שבוע מיום המיון, במרכז השירות של מיטב.', '(נוסח ההודעה של המשחק)']
      : ['תודה על השתתפותך ביום המיון לחוקרים פליליים במצ״ח.', 'לצערנו לא נמצאת מתאים/ה לתפקיד.', '(נוסח ההודעה של המשחק)'],
  });
  ui.setObjective(state.passed ? 'נמצאת מתאים/ה' : 'התשובה הגיעה', state.passed ? 'שבוע מיום המיון להחליט על ויתור' : 'לא נמצאת מתאים/ה');
  await ui.fact(FACTS.after.title, FACTS.after.points);
  game.save('waiting');
}

/** Why the day went the way it did, in one or two lines (the game's reading of its own meters). */
function simReason(state) {
  if (state.dom > 65) return `בדיון השתלטת: דומיננטיות ${state.dom} מתוך 100, מעל האזור הטוב (35–65). הטיפ הרשמי: לא חייבים להיות הכי דומיננטיים.`;
  if (state.dom < 20) return `בדיון כמעט לא שמעו אותך: דומיננטיות ${state.dom} מתוך 100. מי ששותק/ת לא מראה עבודת צוות.`;
  if ((state.reading ?? 0) < 0.5) return `בקריאת התיק מצאת ${state.found?.length ?? 0} מתוך ${CONTRADICTIONS.length} סתירות${state.wrong ? `, עם ${state.wrong} סימונים שגויים` : ''}.`;
  return 'הדיון לא הגיע לסף של המשחק: פחות עבודת צוות, ופחות הסתמכות על מה שכתוב בתיק.';
}

async function results(game) {
  const { ui, state, sky, world, player } = game;
  const gateFail = state.stage === 'gate';
  if (gateFail) {
    await ui.interlude('הביתה, באוטובוס של אחר הצהריים…', 1600);
    sky.setTime('day');
    world.setOutside('day');
    player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
    game.setClock('יום ה׳', 16 * 60 + 10);
  } else game.setClock(undefined, 16 * 60 + 45);

  let headline;
  let detail;
  let outcome;
  let placed = false;
  if (gateFail) {
    outcome = 'gate';
    headline = 'לא הגעת לריאיון';
    detail = [`ציון הסימולציה: ${pct(state.sim)}, מתחת לסף של המשחק (55%).`, simReason(state), 'רשמי (2023): לריאיון מגיעים רק מי שעברו בהצלחה את התרגילים הקבוצתיים.'];
  } else if (!state.passed) {
    outcome = 'unfit';
    headline = 'לא נמצאת מתאים/ה לתפקיד';
    detail = [
      state.redFlag ? 'בריאיון בחרת להזהיר חבר חשוד. במשחק זה "דגל אדום": לא מתאים/ה בכל מקרה, כי חוקר/ת צריך/ה יושרה וניגוד עניינים מדווחים.' : `הציון המשוקלל: ${pct(state.final)}, מתחת לסף של המשחק (60%).`,
      state.consistency < 1 ? 'וגם: הסיפור בריאיון לא התאים למה שכתבת בשאלון.' : '',
      'השיבוץ ממשיך לפי שאלון ההעדפות (הסקה של המשחק, לא כתוב במקור).',
    ];
  } else {
    const k = await ui.talk('אני', 'נמצאתי מתאים/ה. נשארו עוד כמה ימים מתוך השבוע מיום המיון. ממשיכים, או חותמים ויתור?', [
      'ממשיך/ה: מיטב, גיוס במקצוע וסיווג ביטחוני',
      'חותם/ת ויתור במרכז השירות של מיטב',
    ]);
    if (k === 1) {
      outcome = 'waiver';
      headline = 'נמצאת מתאים/ה, וחתמת ויתור';
      detail = ['רשמי (2023): אפשר לחתום ויתור עד שבוע מיום המיון, דרך מרכז השירות של מיטב.', 'השיבוץ ממשיך לפי שאלון ההעדפות (הסקה של המשחק).'];
    } else {
      outcome = 'placed';
      placed = true;
      headline = 'נמצאת מתאים/ה: חוקר/ת מצ״ח';
      detail = [
        'רשמי (דף התפקיד): מועבר/ת למיטב לגיוס במקצוע, ובסוף התהליך סיווג ביטחוני.',
        'הדרך (רשמי 2023): טירונות בפלוגת שוטרים צבאיים, קורס חוקרים של כ־9 שבועות בבה״ד 13, וחפיפה.',
      ];
      await ui.fact(FACTS.course.title, FACTS.course.points);
    }
  }
  ui.setObjective('סוף יום המיון', headline);
  if (state.demo) detail.push(state.demo === 'data' ? 'הדגמה בלבד: לפי הנתונים מהצו הראשון, במציאות לא היית מוזמן/ת.' : 'הדגמה בלבד: בלי חתימה על 16א, במציאות אין זימון למיון.');

  saveResults('metzah', { outcome, placed, demo: state.demo ?? null, sim: state.sim ?? null, final: state.final ?? null });
  unlock('metzah-done');
  if (placed) unlock('metzah-placed');
  game.save('waiting'); // a refresh comes back to this screen

  const lines = [
    ['ריכוז (שינה ותיק)', pct(state.focusFinal)],
    ['קריאת התיק', `${state.found?.length ?? 0} מתוך ${CONTRADICTIONS.length} סתירות${state.wrong ? ` · ${state.wrong} שגויים` : ''}`],
    ['דיון: צוות', pct(state.team)],
    ['דיון: דומיננטיות', state.dom == null ? '—' : `${state.dom} מתוך 100 · טוב: 35 עד 65`],
    ['דיון: התאמה', pct(state.fit)],
    ['סימולציה', `${pct(state.sim)} · סף 55%`],
  ];
  if (!gateFail) lines.push(['ריאיון', pct(state.interview)], ['עקביות מול השאלון', pct(state.consistency)], ['משוקלל', `${pct(state.final)} · סף 60%`]);
  const failed = outcome === 'gate' || outcome === 'unfit';
  const choice = await answerPhone(ui, {
    from: gateFail ? 'יום המיון · מצ״ח' : 'מיטב · מיונים',
    time: gateFail ? 'יום המיון · ההחלטה ב־13:00' : 'כמה ימים אחרי יום המיון',
    headline,
    detail,
    lines,
    note: 'כל הציונים, המשקלות (שאלון 15%, סימולציה 45%, ריאיון 40%), הספים ומדד הריכוז הם של המשחק. המקורות הרשמיים לא מפרסמים איך מחליטים.',
    buttons: [
      ...(failed ? [{ id: 'pashatz', label: 'אפילוג: הדלת האחורית בפש״ץ' }] : []),
      { id: 'again', label: 'לנסות שוב', secondary: failed },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  if (choice === 'pashatz') {
    state.toPashatz = true;
    game.save('results');
    return;
  }
  if (placed) await ui.fact(FACTS.history.title, FACTS.history.points);
  else await ui.fact(FACTS.mp.title, FACTS.mp.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

async function pashatz(game) {
  const { ui, state } = game;
  // Only reached from the results phone ("אפילוג"), or with ?step=pashatz in dev. After "לנסות שוב" / "לתפריט" the
  // page is already navigating away, so there is nothing to do here.
  if (!state.toPashatz && game.resume?.devStep !== 'pashatz') return;
  const girl = state.who === 'f';
  await ui.interlude('תרחיש של המשחק: בשיבוץ הרגיל הגעת לפלוגת שוטרים צבאיים (פש״ץ). שבוע שלישי בטירונות…', 2600);
  game.setClock('טירונות פש״ץ', 9 * 60);
  ui.setObjective('אפילוג: טירונות פש״ץ', 'פאנל, ואז שאלון תפקידים');
  await ui.fact(FACTS.pashatz.title, FACTS.pashatz.points);
  if (girl) await ui.talk('אני', 'לפי המקור מ־2021, מיון החוקרים בטירונות פתוח לבנים בלבד, ולא ידוע אם זה השתנה. אני ממשיכה לפאנל ולדירוג, בלי מסלול החוקרים.');

  const panel = await roomScene(game, { place: 'טירונות פש״ץ · פאנל קצינים · 09:00', bg: 'kh-small-room', who: { name: 'פאנל קצינים', title: 'טירונות פש״ץ (דמויות של המשחק)', icon: '🎖️' } }, async (api) => {
    await api.say('שלום. לפי הכתבה הרשמית מ־2021, בטירונות יש פאנל, סימולציות וראיונות. אנחנו הפאנל. שתי שאלות.');
    const scores = [];
    for (const item of PANEL) {
      const order = shuffle(item.choices);
      dev(item.choices[0].text);
      const k = await api.ask(item.q, order.map((c) => c.text));
      dev(null);
      scores.push(order[k].score);
    }
    await api.say('תודה. עכשיו ממלאים שאלון תפקידים.');
    return mean(scores);
  });
  state.panel = panel;
  const order = await rankRoles(game, { girl });
  state.rank = order;
  const label = (id) => MP_ROLES.find((r) => r.id === id);
  const luck = () => (import.meta.env.DEV && window.__metzahLuck != null ? window.__metzahLuck : Math.random());

  let role = null;
  let backdoor = false;
  let tried = false;
  if (!girl && order[0] === 'investigator' && panel >= 0.75) {
    tried = true;
    game.setClock(undefined, 13 * 60);
    const q = await roomScene(game, { place: 'טירונות פש״ץ · מיון חוקרים · 13:00', bg: 'kh-interview', who: { name: 'קצין מיון', title: 'מצ״ח (דמות של המשחק)', icon: '🕵️' } }, async (api) => {
      await api.say('קיבלנו עליך התרשמות טובה מהמפקדים, ודירגת חוקר ראשון. אתה מוזמן למיון החוקרים. שאלה אחת.');
      const order6 = shuffle(INTERVIEW.q6.choices);
      dev(INTERVIEW.q6.choices[0].text);
      const k = await api.ask(INTERVIEW.q6.q, order6.map((c) => c.text));
      dev(null);
      await api.say('תודה. תקבל תשובה מהמפקד.');
      return order6[k].score;
    });
    backdoor = q === 1 && luck() < BACKDOOR_ODDS;
    if (backdoor) role = 'investigator';
  }
  if (!role) {
    // The game's own draw among the first three wishes (2021: most get one of their first three).
    const top = order.slice(0, 3).filter((id) => id !== 'investigator');
    const weights = [0.6, 0.3, 0.1].slice(0, top.length);
    let r = luck() * weights.reduce((a, b) => a + b, 0);
    role = top.find((_, k) => (r -= weights[k]) < 0) ?? top[0];
  }
  const placedRole = label(role);
  saveResults('metzah', { ...(loadResults('metzah') ?? {}), epilogue: role, backdoor });
  game.save('pashatz');
  // The HUD still showed "09:00" and "פאנל, ואז שאלון תפקידים" behind the final phone.
  game.setClock('סוף הטירונות', 16 * 60);
  ui.setObjective('סוף האפילוג', backdoor ? 'עברת את מיון החוקרים בטירונות' : `שובצת: ${placedRole.label}`);

  const choice = await answerPhone(ui, {
    from: 'טירונות פש״ץ · שיבוץ',
    time: 'סוף הטירונות',
    headline: backdoor ? 'עברת את מיון החוקרים בטירונות' : `שובצת: ${placedRole.label}`,
    detail: [
      backdoor ? 'אתר הכנה (מכון נועם): מעטים עוברים במסלול הזה. במשחק הסיכוי הוא כשליש, למי שהגיע אליו (של המשחק).' : tried ? 'הגעת למיון החוקרים בטירונות, ולא עברת. במשחק זה קורה לרוב, כי "מעטים עוברים" (אתר הכנה).' : 'רשמי, ישן (2021): רוב החיילים מקבלים אחת משלוש העדיפויות הראשונות.',
      `${placedRole.label}: ${placedRole.sub}.`,
      girl ? 'לפי 2021 מיון החוקרים בטירונות פתוח לבנים בלבד. לא ידוע אם זה השתנה.' : '',
    ],
    lines: [
      ['פאנל', pct(panel)],
      ['שלוש העדיפויות שלך', order.slice(0, 3).map((id) => label(id).label).join(' · ')],
    ],
    note: 'האפילוג כולו תרחיש של המשחק, על בסיס כתבה רשמית מ־18.01.2021. לא נמצא מקור מ־2024–2026 שמאשר שהמסלול עדיין קיים.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  await ui.fact(FACTS.mp.title, FACTS.mp.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { invite, pack, arrival, questionnaire, lecture, simulation, interview, waiting, results, pashatz };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
