import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  FACTS,
  MORE_FACTS,
  INSTRUMENTS,
  QUESTIONNAIRE,
  PROD_INTERVIEWER,
  PROD_INTERVIEW,
  BAG,
  FOCUS,
  GUARD,
  COORD,
  NEIGHBOUR,
  JUDGE,
  DIRECTOR,
  VOICE_PREP,
  VOICE_NAMES,
  MONOLOGUES,
  TALENTS,
  PIECES,
  PROGRAM,
  ACCOMPANIST,
} from './content.js';
import { registerPage, smsForm, packBag, pickCards, songItems, monologueItems, videoSetup, takeReview, monologue, scenePartner, showPlanner, programBuilder } from './screens.js';
import { rhythmTap, holdPitch, harmonyLanes, chartMeter } from './music.js';

// The auditions for the military bands and the IDF theatre (report of 13.12.2026):
//   invite (August: registering, picking a track) → questionnaire (the SMS; ignoring it is giving up) → online (a video for
//   singing and acting, an interview for production, nothing for playing) → waiting (the answer of מיטב) → pack → arrival
//   (Herzliya) → audition (a different room for every track) → callback (singing only: the vocal arrangement) → results
//   → orchestra (optional epilogue, and the way of wind players from the very beginning).

export const STEPS = ['invite', 'questionnaire', 'online', 'waiting', 'pack', 'arrival', 'audition', 'callback', 'results', 'orchestra'];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};
const luck = () => (import.meta.env.DEV && window.__heviLuck != null ? window.__heviLuck : Math.random());

// The game's own pass lines and weights (nothing was published about how the panel decides).
const PASS_ONLINE = 0.5;
const PASS_DAY = 0.55;
const PASS_FINAL = 0.65;
const WEIGHTS = {
  sing: { online: 0.25, day: 0.5, callback: 0.25 },
  act: { online: 0.3, day: 0.7 },
  play: { day: 1 },
  prod: { online: 0.4, day: 0.6 },
};
const MAX_TAKES = 3;
const MAX_LATER = 3;

const TRACK_NAMES = { sing: 'שירה', act: 'משחק', play: 'נגינה', prod: 'הפקה' };
const DAY_LABEL = { sing: 'יום א׳, 22.11', prod: 'יום א׳, 15.11', act: 'יום המיון', play: 'יום המיון' };
const PLACED = {
  sing: 'התקבלת: זמר/ת בלהקה צבאית',
  act: 'התקבלת: שחקן/ית בתיאטרון צה״ל',
  play: 'התקבלת: נגן/ית בלהקה צבאית',
  prod: 'התקבלת: מפיק/ה',
};

const instrument = (state) => INSTRUMENTS.find((i) => i.id === state.instrument) ?? INSTRUMENTS[0];
const needed = (state) => BAG.filter((b) => b.need === 'all' || b.need.includes(state.track) || (state.track === 'play' && b.need.includes(state.instrument)));

/** Dev only: ?step=audition&track=play. Read here, before the shell cleans the address. */
const devTrack = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('track') : null;

/** Dev only (?step=…): fill what the skipped steps would have set, with a good day. Singing, unless ?track= says otherwise. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const track = game.state.track ?? (TRACK_NAMES[devTrack] ? devTrack : 'sing');
  const fill = {
    who: 'f',
    track,
    instrument: 'drums',
    answers: { exp: 0, event: 0, why: 0, no: 0 },
    online: track === 'play' ? null : 0.9,
    videoPick: track === 'act' ? 'waiter' : 'אליפלט',
    voicePrep: 1,
    bag: BAG.filter((b) => b.need.length).map((b) => b.id),
    sentBacking: true,
    focus: 1,
    day: 0.85,
    parts: [],
    callback: 0.8,
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
}

/** The game's screening ends here: straight to the answer. */
function endAt(game, stage) {
  game.state.stage = stage;
  game.save('callback'); // a refresh goes on from here to the results
  game.jumpTo('results');
}

function home(game, time, label, minutes) {
  const { sky, world, player } = game;
  sky.setTime(time);
  world.setOutside(time);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** The audition room has no picture of its own: a stage with a curtain, drawn in CSS. */
async function onStage(game, scene, script) {
  document.body.classList.add('hb-on-stage');
  try {
    return await roomScene(game, scene, script);
  } finally {
    document.body.classList.remove('hb-on-stage');
  }
}

// ---------- August: registering ----------

/** Why you would not be invited in reality, from what you got in the earlier stages of the game (or null). */
function underThreshold(state) {
  const tzav = loadResults('tzav-rishon');
  const maa = loadResults('yom-hamaa')?.scores;
  const out = [];
  const minProfile = state.track === 'act' ? 25 : 45;
  if (tzav?.profile != null && tzav.profile < minProfile) out.push(`פרופיל ${tzav.profile} (צריך ${minProfile})`);
  if (tzav?.hebrew != null && tzav.hebrew < 8) out.push(`עברית ${tzav.hebrew} (צריך 8)`);
  if (state.track === 'prod') {
    if (tzav?.dapar != null && tzav.dapar < 70) out.push(`דפ״ר ${tzav.dapar} (צריך 70)`);
    if (maa?.command != null && maa.command < 4) out.push(`פיקוד ${maa.command} (צריך 4)`);
    if (maa?.attention != null && maa.attention < 3) out.push(`קשב ${maa.attention} (צריך 3)`);
  }
  if (state.track === 'sing' || state.track === 'act') {
    if (maa?.team != null && maa.team < 3) out.push(`עבודת צוות ${maa.team} (צריך 3)`);
    if (maa?.organize != null && maa.organize < 3) out.push(`ניהול וארגון ${maa.organize} (צריך 3)`);
  }
  return out.length ? out.join(', ') : null;
}

async function invite(game) {
  const { ui, state } = game;
  home(game, 'night', 'אוגוסט', 20 * 60 + 15);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'אוגוסט, לפני י״ב. ההרשמה לאודישנים נפתחה. מי אני במשחק?', ['אני בת', 'אני בן, לא מיועד ללחימה', 'אני בן, מיועד ללחימה']);
  state.who = who === 0 ? 'f' : 'm';
  if (who === 2) {
    state.demo = 'combat';
    await ui.talk('אני', 'לפי דף התפקיד (רשמי), המיון "אינו פתוח עבור בנים המיועדים ללחימה". במציאות לא הייתי מוזמן. במשחק ממשיכים, כהדגמה.');
  }
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  await sitAtDesk(game, 'להירשם באתר');
  for (;;) {
    state.track = await registerPage(game);
    if (state.track !== 'more') break;
    await ui.fact(FACTS.newTracks.title, FACTS.newTracks.points);
  }
  leaveDesk(game);
  if (state.track === 'wind') {
    state.toOrchestra = true;
    game.save('results');
    game.jumpTo('orchestra');
    return;
  }
  if (state.track === 'play') {
    const k = await ui.talk('אני', 'ובמה אני מנגן/ת?', INSTRUMENTS.map((i) => i.label));
    state.instrument = INSTRUMENTS[k].id;
  }
  const low = underThreshold(state);
  if (low) {
    state.demo ??= 'data';
    await ui.talk('אני', `לפי הנתונים שלי מהשלבים הקודמים במשחק: ${low}. במציאות לא הייתי מוזמן/ת. במשחק ממשיכים, כהדגמה.`);
  }
  game.save('invite');
}

// ---------- The SMS that opens the door ----------

async function questionnaire(game) {
  const { ui, state } = game;
  let later = 0;
  for (;;) {
    await ui.interlude(later ? ['', 'עברו שלושה ימים…', 'עבר עוד שבוע…'][later] : 'כמה שבועות אחרי ההרשמה…', 1500);
    home(game, later === 1 ? 'day' : 'night', 'בבית', [18 * 60 + 5, 13 * 60 + 40, 21 * 60 + 50][later]);
    await phone(game, later ? 'שוב אותו מסרון' : 'הוא על שידת המיטה');
    await smsPanel(ui, {
      from: 'מיטב · מיונים',
      time: ['18:05', '13:40', '21:50'][later],
      text: [
        later === 0 ? `נרשמת למיון ללהקות הצבאיות ולתיאטרון צה״ל (${TRACK_NAMES[state.track]}). לפני שממשיכים צריך למלא שאלון.` : later === 1 ? 'תזכורת: עוד לא מילאת את השאלון למיון.' : 'תזכורת אחרונה: השאלון נסגר הלילה.',
        'מי שלא ממלא/ה את השאלון מוותר/ת על המיון.',
        '(נוסח ההודעה והתזכורות של המשחק. הכלל רשמי, 12.11.2026)',
      ],
      label: 'קראתי',
    });
    const k = await ui.talk('אני', later === 2 ? 'זו התזכורת האחרונה.' : 'שאלון. עכשיו?', ['ממלא/ת עכשיו', 'אחר כך. יש זמן']);
    if (k === 0) break;
    later++;
    if (later >= MAX_LATER) return endAt(game, 'skipped');
  }
  state.answers = await smsForm(game, QUESTIONNAIRE.filter((q) => state.track === 'prod' || q.id !== 'event'));
  await ui.fact(FACTS.sms.title, FACTS.sms.points);
  game.save('questionnaire');
}

// ---------- The online stage ----------

const GROOVES = {
  video: [[0, 1, 2, 3], [0, 1, 1.5, 2, 3]],
  sing: [[0, 1, 1.5, 2.5, 3], [0, 0.5, 1.5, 2, 3], [0, 1.5, 2, 3], [0, 1, 2, 2.5, 3]],
  verse: [[0, 1.5, 2, 3], [0, 1, 2, 2.5, 3.5]],
  fast: [[0, 1, 1.5, 2, 3], [0, 1.5, 2.5, 3], [0, 1, 2, 2.5, 3], [0, 0.5, 1.5, 3]],
  mid: [[0, 1, 2, 2.5, 3], [0, 0.5, 1.5, 2, 3], [0, 1.5, 2, 3, 3.5]],
  slow: [[0, 3], [0, 2, 3, 5], [0, 3, 4, 5], [0, 2, 3]], // six quick beats in a bar
};

async function filmVideo(game) {
  const { state } = game;
  const singing = state.track === 'sing';
  const setup = await videoSetup(game, { face: singing ? '🧑‍🎤' : '🧑' });
  const [chosen] = await pickCards(game, {
    eyebrow: 'השלב המקוון · הסרטון',
    title: singing ? 'איזה שיר מצלמים?' : 'איזה מונולוג מצלמים?',
    lines: ['לזכור מה נבחר: ביום המיון מבצעים משהו אחר (רשמי, 12.11.2026).'],
    items: singing ? songItems() : monologueItems(),
    confirm: 'את זה',
    note: singing ? 'תשעת השירים הם הרשימה הרשמית ליום המיון. שגם שיר הסרטון נבחר ממנה, זו הנחה של המשחק.' : 'המונולוגים נכתבו למשחק. במציאות בוחרים קטע ממחזה ישראלי או מתורגם.',
  });
  state.videoPick = chosen;
  const takes = [];
  for (;;) {
    const first = !takes.length;
    if (singing) {
      const r = await rhythmTap(game, {
        eyebrow: `טייק ${takes.length + 1} · ${chosen}`,
        title: 'מצלמים: להיות בקצב',
        lines: ['הטלפון מצלם. ארבע תיבות, עם ספירה לפני הכניסה.'],
        note: 'הצלילים נוצרים <b>במשחק</b>. זו לא המנגינה של השיר. אפשר לשחק גם בלי סאונד: הכול מצויר.',
        intro: first,
        practice: first,
        bpm: 92,
        bars: 4,
        pattern: GROOVES.video,
        label: `● טייק ${takes.length + 1} · ${chosen}`,
        end: 'לראות את הטייק',
      });
      takes.push(r.score);
    } else {
      takes.push(await monologue(game, MONOLOGUES.find((m) => m.id === chosen), { eyebrow: `● טייק ${takes.length + 1} מתוך ${MAX_TAKES}` }));
    }
    if (!(await takeReview(game, { takes, max: MAX_TAKES }))) break;
  }
  state.setup = setup.score;
  state.take = Math.max(...takes);
  state.online = 0.3 * setup.score + 0.7 * state.take;
}

async function onlineInterview(game) {
  const { state } = game;
  state.online = await roomScene(game, { place: 'ריאיון אישי מקוון · על הלפטופ', bg: 'kh-interview', who: { ...PROD_INTERVIEWER } }, async (api) => {
    await api.say('היי, רואים אותי? יופי. אני הדס, מפיקה. ארבע שאלות קצרות.');
    const scores = [];
    for (const item of PROD_INTERVIEW) {
      const order = shuffle(item.choices);
      dev(item.choices[0].text);
      scores.push(order[await api.ask(item.q, order.map((c) => c.text))].score);
      dev(null);
    }
    // Back to the questionnaire: is it the same story?
    const item = QUESTIONNAIRE.find((q) => q.id === 'event');
    const wrote = state.answers?.event ?? 0;
    const stories = shuffle(item.stories.map((text, k) => ({ text, k })));
    dev(item.stories[wrote]);
    const k = await api.ask(`בשאלון, על "${item.q}", כתבת: "${item.choices[wrote]}". ספר/י לי על זה.`, stories.map((s) => s.text));
    dev(null);
    const same = stories[k].k === wrote;
    state.consistent = same;
    scores.push(same ? 1 : 0.2);
    if (!same) await api.say('(הדס מסתכלת בשאלון, ורושמת משהו.)', '');
    await api.say('תודה. התשובה תגיע ממיטב.');
    return mean(scores);
  });
}

async function online(game) {
  const { ui, state } = game;
  state.online = null;
  if (state.track !== 'play') {
    await ui.interlude(state.track === 'prod' ? 'הנתונים מתאימים. קבעו לך ריאיון מקוון…' : 'נפתח הטופס להעלאת סרטונים…', 1700);
    home(game, 'day', 'בבית', 16 * 60 + 30);
    await sitAtDesk(game, state.track === 'prod' ? 'הריאיון המקוון מתחיל' : 'להכין את הסרטון');
    if (state.track === 'prod') await onlineInterview(game);
    else await filmVideo(game);
    leaveDesk(game);
  }
  game.save('online');
}

const BRING = {
  sing: 'שני שירים מהרשימה, קצבי ושקט, שונים מהסרטון. בית ופזמון משני השירים הנוספים. תווים או צ׳ארט עם הסולם.',
  act: 'שני מונולוגים שלא הוצגו בסרטון, אחד מהם קרוב אלייך בגיל ובאופי. שני הדיאלוגים, בשתי הדמויות.',
  play: 'שני שירים מנוגדים, איטי ומהיר. פלייבק על דיסק־און־קי (לא מהטלפון). מתופפים: גם אוזניות.',
  prod: 'כלי כתיבה ודפים.',
};

async function waiting(game) {
  const { ui, state } = game;
  await ui.interlude(state.track === 'play' ? 'בנגינה אין שלב מקוון. מחכים לזימון…' : 'כעבור כמה שבועות…', 1700);
  home(game, 'day', 'בבית', 15 * 60 + 20);
  await phone(game, 'מסרון ממיטב');
  const passed = state.online == null || state.online >= PASS_ONLINE;
  const date = { sing: 'ביום א׳, 22.11.2026', prod: 'ביום א׳, 15.11.2026' }[state.track] ?? 'בתאריך שבזימון';
  await smsPanel(ui, {
    from: 'מיטב · מיונים',
    time: '15:20',
    text: passed
      ? [`הוזמנת ליום המיון (${TRACK_NAMES[state.track]}) ${date}, בית חיל האוויר, הרצליה.`, 'להביא: זימון, תעודה מזהה, אוכל ושתייה. מלווים לא נכנסים.', `להכין: ${BRING[state.track]}`, '(נוסח ההודעה של המשחק. הדרישות רשמיות, 12.11.2026)']
      : ['תודה על השתתפותך בשלב המקוון.', 'לצערנו לא נמשיך איתך ליום המיון.', '(נוסח ההודעה של המשחק)'],
  });
  if (!passed) return endAt(game, 'online');
  game.save('waiting');
}

// ---------- The bag ----------

async function pack(game) {
  const { ui, state } = game;
  if (state.track === 'sing') {
    await ui.interlude('שבוע לפני יום המיון…', 1300);
    const options = VOICE_PREP[state.who];
    dev(options[1].label);
    state.voicePrep = await ui.talk('אני', 'באתר יש קובצי שמע של העיבוד לקולות ל"זה השיר שלך": סופרן, אלט, קול הבנים וגרסה מלאה. מה אני לומד/ת?', options.map((o) => o.label));
    dev(null);
  }
  home(game, 'night', 'ערב לפני', 21 * 60 + 10);
  const packed = await packBag(game, BAG, 'מחר יום ארוך. הרשימה הייתה במסרון של מיטב. לחיצה מכניסה, ולחיצה נוספת מוציאה.');
  state.bag = [...packed];
  const missing = needed(state).filter((b) => !packed.has(b.id));
  ui.toast(missing.length ? 'התיק סגור. יש לך הרגשה ששכחת משהו.' : 'כל מה שצריך בתיק.', 2600);
  if (state.track === 'play') {
    const k = await ui.talk('אני', 'רגע, הפלייבק. שולחים אותו גם מראש, בוואטסאפ של המיון?', ['כן, שולח/ת עכשיו (רשמי: שולחים גם מראש)', 'לא צריך. יש לי אותו עליי']);
    state.sentBacking = k === 0;
  }
  const p = await ui.talk('אבא', 'אני אבוא איתך פנימה מחר. שיהיה לך שקט.', ['תוריד אותי בכניסה. מלווים לא נכנסים', 'בוא, מה כבר יכול להיות']);
  state.parent = p === 1;
  const lost = missing.reduce((s, b) => s + (FOCUS.missing[b.id] ?? 0), 0) + (state.parent ? FOCUS.parent : 0);
  state.focus = Math.max(FOCUS.min, 1 - lost);
  game.save('pack');
}

// ---------- Herzliya ----------

async function arrival(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  await ui.interlude('בוקר. נוסעים להרצליה…', 1400);
  home(game, 'day', DAY_LABEL[state.track], 7 * 60 + 30);
  await leaveHome(game);
  game.setClock(undefined, 8 * 60 + 40);
  const forgot = [!bag.has('id') && 'תעודה מזהה', !bag.has('callup') && 'דף הזימון'].filter(Boolean);
  await roomScene(game, { place: 'בית חיל האוויר, הרצליה · 08:40', bg: 'kh-entrance', who: { ...GUARD } }, async (api) => {
    await api.say('בוקר טוב. לאודישנים? זימון ותעודה מזהה, בבקשה.');
    if (state.parent) await api.say('ואבא נשאר בחוץ. מלווים לא נכנסים. לא, גם לא לרגע. גם לא לשירותים.');
    if (forgot.length) {
      await api.ask('…', [`אוי. שכחתי ${forgot.join(' ו')}`]);
      await api.say('תחכה/י בצד, אני צריכה לברר מולם. זה לוקח קצת זמן. (מה קורה במציאות למי ששוכח/ת, לא פורסם.)');
    }
    api.setScene(`אולם ההמתנה · ${forgot.length ? '09:35' : '09:00'}`, { ...COORD }, 'kh-corridor');
    await api.say('ברוכים הבאים. היום ארוך, ואוכל לא מחלקים. מי שלא הביא/ה, שיתחבר/י לשכן/ה.');
    api.setScene('אולם ההמתנה · 10:15', { ...NEIGHBOUR }, 'kh-corridor');
    const k = await api.ask('אחי, שכחתי את הדיסק־און־קי עם הפלייבק. אפשר פשוט לנגן מהטלפון, לא?', [
      'לפי ההנחיות לא מהטלפון. תבדוק אם שלחת אותו מראש בוואטסאפ',
      'בטח. אף אחד לא בודק',
    ]);
    if (k === 0) {
      state.helped = true;
      state.focus = Math.min(1, (state.focus ?? 1) + FOCUS.help);
      await api.say('שלחתי! לפני שבוע! וואו, תודה. אני הולך להגיד להם.');
    } else await api.say('מגניב. (כעבור עשר דקות הוא יוצא מהחדר. "אמרו לי שלא מהטלפון.")');
  });
  await ui.fact(FACTS.venue.title, FACTS.venue.points);
  if (!bag.has('food')) await ui.talk('אני', 'השעה 14:00. לכולם יש כריכים. לי יש מסטיק. (רעב מוריד ריכוז, של המשחק.)');
  game.setClock(undefined, 14 * 60 + 20);
  ui.setObjective('קוראים לך', 'החדר בסוף המסדרון');
  game.save('arrival');
}

// ---------- The room ----------

// Every track has its own audition. Each one fills state.parts ([name, score, what went wrong]) and resolves to 0..1.

async function auditSing(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  const scene = { place: 'החדר · שירה · 14:20', who: { ...JUDGE.sing } };
  let penalty = 0;
  await onStage(game, scene, async (api) => {
    await api.say('שלום. שני שירים מהרשימה, אחד קצבי ואחד שקט. הפסנתרן כבר כאן.');
    if (bag.has('notes')) await api.say('יש לך תווים עם הסולם? מצוין. תן/י לו.');
    else {
      penalty += 0.1;
      await api.say('אין תווים? אז הוא ינחש את הסולם, ואת/ה תסתדר/י. (שכחת תווים: פחות 10%, של המשחק.)');
    }
  });
  const pick = (items) =>
    pickCards(game, {
      eyebrow: 'החדר · שירה',
      title: 'אילו שני שירים?',
      lines: ['קודם השיר הקצבי, ואחריו השיר השקט.'],
      items,
      count: 2,
      slots: ['הקצבי', 'השקט'],
      note: 'תשעת השירים: רשמי (12.11.2026). איזה מהם נחשב קצבי ואיזה שקט לא הצלחנו לקרוא במקור, אז במשחק את/ה מחליט/ה.',
    });
  let songs = await pick(songItems());
  if (songs.includes(state.videoPick)) {
    penalty += 0.15;
    await onStage(game, scene, (api) => api.say(`"${state.videoPick}"? אותו כבר שמעתי בסרטון שלך. בזימון כתוב: שירים אחרים. תבחר/י שוב. (פחות 15%, של המשחק.)`));
    songs = await pick(songItems().filter((s) => s.id !== state.videoPick));
  }
  const low = state.who === 'm';
  const fast = await rhythmTap(game, {
    eyebrow: `השיר הקצבי · ${songs[0]}`,
    title: 'הקצבי: להישאר עם הפסנתרן',
    lines: ['שש תיבות. הפסנתרן לא מחכה לאף אחד.'],
    note: 'הצלילים של המשחק, לא של השיר.',
    bpm: 102,
    bars: 6,
    pattern: GROOVES.sing,
    label: `קצבי · ${songs[0]}`,
  });
  const slow = await holdPitch(game, {
    eyebrow: `השיר השקט · ${songs[1]}`,
    title: 'השקט: להחזיק את הצליל',
    lines: ['כאן שומעים כל רעד. ארבע תיבות.'],
    note: 'הצלילים של המשחק, לא של השיר.',
    bars: 4,
    low,
    label: `שקט · ${songs[1]}`,
  });
  await onStage(game, scene, async (api) => {
    await api.say('תודה. עכשיו בית ופזמון מ"שמש אדומה", ומיד אחריו מ"בית להילחם".');
    await api.say('בלי הסברים. נכנסים עם הספירה.');
  });
  const verse1 = await rhythmTap(game, { title: 'בית ופזמון · שמש אדומה', intro: false, bpm: 116, bars: 4, pattern: GROOVES.verse, end: 'ישר לשיר הבא' });
  const verse2 = await holdPitch(game, { title: 'בית ופזמון · בית להילחם', intro: false, bpm: 84, bars: 3, low });
  state.parts = [
    ['השיר הקצבי', fast.score, 'בשיר הקצבי ההקשות ברחו מהפעימה.'],
    ['השיר השקט', slow.score, 'בשיר השקט יצאת הרבה מהפס.'],
    ['בית ופזמון (2)', (verse1.score + verse2.score) / 2, 'ב"בית ופזמון" נכנסת לא מוכן/ה.'],
  ];
  if (penalty) state.parts.push(['קנסות (תווים, שיר מהסרטון)', -penalty, '']);
  return clamp01(0.35 * fast.score + 0.35 * slow.score + 0.15 * verse1.score + 0.15 * verse2.score - penalty);
}

async function auditAct(game) {
  const { state } = game;
  const scene = { place: 'החדר · תיאטרון צה״ל · 14:20', who: { ...JUDGE.act } };
  let penalty = 0;
  await onStage(game, scene, (api) => api.say('שלום. שני מונולוגים, שלא היו בסרטון. ואז נקרא ביחד.'));
  const pick = (items) =>
    pickCards(game, {
      eyebrow: 'החדר · משחק',
      title: 'אילו שני מונולוגים?',
      lines: ['לפחות אחד צריך להיות קרוב אלייך בגיל ובאופי (רשמי, 12.11.2026).'],
      items,
      count: 2,
      note: 'המונולוגים נכתבו למשחק.',
    });
  let ids = await pick(monologueItems());
  if (ids.includes(state.videoPick)) {
    penalty += 0.15;
    const title = MONOLOGUES.find((m) => m.id === state.videoPick).title;
    await onStage(game, scene, (api) => api.say(`"${title}" ראיתי בסרטון שלך. בזימון ביקשנו אחרים. תבחר/י שוב. (פחות 15%, של המשחק.)`));
    ids = await pick(monologueItems().filter((m) => m.id !== state.videoPick));
  }
  const chosen = ids.map((id) => MONOLOGUES.find((m) => m.id === id));
  const near = await onStage(game, scene, async (api) => {
    dev(chosen.find((m) => m.close)?.title ?? '');
    const k = await api.ask('איזה מהם קרוב אלייך?', [...chosen.map((m) => m.title), 'שניהם רחוקים ממני. אני אוהב/ת אתגר']);
    dev(null);
    const ok = Boolean(chosen[k]?.close);
    await api.say(ok ? 'יופי. אז נתחיל ממנו, ותהיה/י את/ה.' : 'ביקשנו אחד שקרוב אלייך בגיל ובאופי. נראה איך זה ילך.');
    return ok ? 1 : 0.4;
  });
  const scores = [];
  for (const [k, m] of chosen.entries()) scores.push(await monologue(game, m, { eyebrow: `החדר · מונולוג ${k + 1} מתוך 2` }));
  const dialogue = await scenePartner(game);
  const bonus = await onStage(game, scene, async (api) => {
    const k = await api.ask('נשארה דקה. רוצה להראות עוד משהו? זה רשות.', TALENTS.map((t) => t.text));
    await api.say(TALENTS[k].say);
    return TALENTS[k].ok ? 0.03 : 0;
  });
  state.parts = [
    ['שני המונולוגים', mean(scores), 'במונולוגים בחרת בהגשה גדולה מדי, או ששברת את השתיקה.'],
    ['הדיאלוגים', dialogue.score, 'בדיאלוגים התבלבלת בין שתי הדמויות.'],
    ['קטע קרוב אלייך', near, 'לא הבאת מונולוג שקרוב אלייך בגיל ובאופי.'],
  ];
  if (penalty) state.parts.push(['קנס (מונולוג מהסרטון)', -penalty, '']);
  return clamp01(0.5 * mean(scores) + 0.4 * dialogue.score + 0.1 * near + bonus - penalty);
}

async function auditPlay(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  const inst = instrument(state);
  const scene = { place: `החדר · ${inst.label} · 14:20`, who: { ...JUDGE.play } };
  let factor = 1;
  await onStage(game, scene, async (api) => {
    await api.say(`שלום. ${inst.label}, נכון? דיסק־און־קי עם הפלייבק, בבקשה.`);
    if (bag.has('usb')) await api.say('מחובר. עובד. מעולה.');
    else {
      await api.ask('…', [bag.has('phone') ? 'שכחתי. אפשר מהטלפון?' : 'שכחתי אותו בבית']);
      if (inst.backing && state.sentBacking) {
        factor = 0.95;
        await api.say(`${bag.has('phone') ? 'מהטלפון לא. ' : ''}רגע, שלחת אותו בוואטסאפ. מצאתי. יש לך מזל.`);
      } else if (inst.backing) {
        factor = 0.6;
        await api.say(`${bag.has('phone') ? 'מהטלפון לא. ' : ''}בתופים ובבס חייבים להביא פלייבק. תנגן/י לבד, ונראה. (הציון בחדר כפול 0.6, של המשחק.)`);
      } else await api.say(`${bag.has('phone') ? 'מהטלפון לא. ' : ''}בלי פלייבק אפשר ללוות זמרת. היא כאן, תתחילו ביחד.`);
    }
    if (inst.id === 'drums' && !bag.has('phones')) {
      factor -= 0.05;
      await api.say('ואין לך אוזניות עם חיבור רגיל. תשמע/י את הקליק דרך הקיר. (פחות 5%, של המשחק.)');
    }
  });
  let wrong = 0;
  let items = PIECES;
  let chosen;
  for (;;) {
    const ids = await pickCards(game, {
      eyebrow: 'החדר · נגינה',
      title: 'אילו שני שירים?',
      lines: ['שניים, מנוגדים זה לזה.'],
      items: items.map((p) => ({ id: p.id, icon: p.icon, label: p.label })),
      count: 2,
      note: 'ששת הקטעים הם של המשחק.',
    });
    chosen = ids.map((id) => PIECES.find((p) => p.id === id));
    const bad = chosen.filter((p) => p.kind === 'no');
    if (!bad.length) break;
    wrong += bad.length;
    items = items.filter((p) => !bad.includes(p));
    await onStage(game, scene, (api) => api.say(`${bad.map((p) => p.why).join(' וגם ')}? כתבנו בהנחיות שזה לא מתאים כאן. אנחנו מחפשים נגן/ית ללהקה. תבחר/י שוב.`));
  }
  const kinds = chosen.map((p) => p.kind);
  const contrast = kinds.includes('slow') ? (kinds.includes('fast') ? 1 : 0.8) : 0.5;
  const choice = clamp01(contrast - 0.25 * wrong);
  const meter = await chartMeter(game, {
    eyebrow: 'החדר · הבנת משקל',
    title: 'באיזה משקל זה?',
    lines: ['רשמי (12.11.2026): בודקים גם קריאת צ׳ארטים והבנת משקל. התרגיל עצמו של המשחק.'],
  });
  const rounds = [];
  for (const [k, p] of chosen.entries()) {
    const slow = p.kind === 'slow';
    rounds.push(
      await rhythmTap(game, {
        eyebrow: `שיר ${k + 1} מתוך 2 · ${p.label}`,
        title: 'עם סקשן הקצב',
        lines: [slow ? 'בלדה ב־6/8: שש פעימות מהירות בתיבה, והחזקות הן הראשונה והרביעית.' : 'ארבע פעימות בתיבה. להיצמד לתופים ולבס.'],
        note: 'הצלילים של המשחק, לא של שיר אמיתי.',
        practice: k === 0,
        bpm: slow ? 176 : p.kind === 'fast' ? 122 : 100,
        beats: slow ? 6 : 4,
        bars: 6,
        pattern: GROOVES[p.kind],
        instrument: inst.id,
        label: `${inst.label} · ${p.label}`,
      }),
    );
  }
  const section = mean(rounds.map((r) => r.score));
  state.parts = [
    ['בחירת השירים', choice, wrong ? 'הבאת קטע שכתוב בהנחיות שהוא לא מתאים.' : 'שני השירים לא היו מנוגדים מספיק.'],
    ['משקל', meter.score, 'התבלבלת במשקל.'],
    ['עם הסקשן', section, 'ברחת מסקשן הקצב.'],
  ];
  if (factor < 1) state.parts.push(['ציוד חסר', factor, 'הגעת בלי הציוד שכתוב בהנחיות.']);
  return clamp01((0.15 * choice + 0.25 * meter.score + 0.6 * section) * factor);
}

async function auditProd(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  const scene = { place: 'החדר · הפקה · 14:20', who: { ...JUDGE.prod } };
  const penalty = bag.has('pen') ? 0 : 0.08;
  await onStage(game, scene, async (api) => {
    await api.say('שלום שוב, הפעם בלי מסך. יש לך כלי כתיבה ודפים?');
    await api.say(penalty ? 'אין? קח/י עט מהשכן/ה, ותתחיל/י באיחור. (פחות 8%, של המשחק.)' : 'יופי. תרשום/תרשמי: הופעה אחת, בסיס אחד, ארבע שעות.');
  });
  const plan = await showPlanner(game);
  state.parts = [
    ['הלו״ז', plan.plan, 'בלו״ז היו דברים שקורים בסדר הלא נכון.'],
    ['כשדברים השתבשו', plan.fixes, 'כשמשהו השתבש, ויתרת על הדבר הלא נכון.'],
  ];
  if (penalty) state.parts.push(['בלי כלי כתיבה', -penalty, '']);
  return clamp01(plan.score - penalty);
}

async function audition(game) {
  const { ui, state } = game;
  game.setClock(DAY_LABEL[state.track], 14 * 60 + 20);
  const raw = await { sing: auditSing, act: auditAct, play: auditPlay, prod: auditProd }[state.track](game);
  state.focus = Math.max(FOCUS.min, Math.min(1, state.focus ?? 1));
  state.dayRaw = raw;
  state.day = raw * state.focus;
  const passed = state.day >= PASS_DAY;
  game.setClock(undefined, 17 * 60 + 10);
  await ui.fact(FACTS[state.track].title, FACTS[state.track].points);
  if (state.track === 'sing') {
    await roomScene(game, { place: 'אולם ההמתנה · 17:10', bg: 'kh-corridor', who: { ...COORD } }, async (api) => {
      await api.say('על הדלת תלוי דף עם המספרים של מי שממשיכים ליום הנוסף, ב־25.11. (איך מודיעים במציאות, לא פורסם.)');
      if (passed) await api.ask('המספר שלך שם. שורה שלישית.', ['לנשום. ולחזור על הקולות']);
      else await api.ask('המספר שלך לא שם.', ['לקרוא שוב. עדיין לא. הביתה']);
    });
  }
  if (!passed) return endAt(game, 'day');
  game.save('audition');
}

// ---------- The callback ----------

async function callback(game) {
  const { ui, state } = game;
  if (state.track !== 'sing') {
    game.save('callback');
    return;
  }
  await ui.interlude('שלושה ימים אחר כך. חזרה להרצליה…', 1600);
  game.setClock('יום ד׳, 25.11', 10 * 60);
  const prep = VOICE_PREP[state.who][state.voicePrep ?? 1];
  const known = (v) => prep.voices.includes(v);
  const right = state.who === 'f' ? known('s') && known('a') : known('b');
  await onStage(game, { place: 'יום מיון נוסף · 25.11 · 10:00', who: { ...DIRECTOR } }, async (api) => {
    await api.say('בוקר טוב. היום לא שרים לבד. "זה השיר שלך", העיבוד לקולות. איזה קול הכנת?');
    await api.ask('…', [prep.say]);
    if (right) await api.say(state.who === 'f' ? 'יופי. אז נתחיל מהאלט, ואז נחליף לסופרן.' : 'יופי. זה בדיוק מה שביקשנו מהבנים.');
    else if (state.who === 'f') await api.say(`ביקשנו מהבנות את שניהם. אז את ה${known('a') ? 'סופרן' : 'אלט'} תשירי מהדף, בלי שהכנת אותו.`);
    else await api.say('ביקשנו מהבנים את קול הבנים. תשיר אותו עכשיו, בלי שהכנת.');
  });
  const rounds =
    state.who === 'f'
      ? [
          { mine: 'a', guide: 'line', known: known('a'), title: 'כולם ביחד' },
          { mine: 's', guide: 'line', known: known('s'), title: 'מחליפים קול' },
          { mine: 'a', guide: 'marks', known: known('a'), title: 'הלהקה בלי הקול שלך' },
        ]
      : [
          { mine: 'b', guide: 'line', known: known('b'), title: 'כולם ביחד' },
          { mine: 'b', guide: 'marks', known: known('b'), title: 'הלהקה בלי הקול שלך' },
        ];
  const scores = await harmonyLanes(game, {
    eyebrow: 'יום מיון נוסף · "זה השיר שלך"',
    title: 'להחזיק את הקול שלך',
    lines: [
      'שלושה קולות שרים יחד. את/ה מחזיק/ה רק אחד מהם.',
      'הקולות האחרים מושכים את העיגול אליהם. צריך למשוך בחזרה.',
      'בסבב האחרון הקו שלך כמעט לא מצויר: רק ההתחלה של כל צליל. המנגינה היא אותה מנגינה.',
    ],
    rounds,
    names: VOICE_NAMES,
    low: state.who === 'm',
  });
  const solo = scores.at(-1);
  state.solo = solo;
  state.callback = 0.6 * mean(scores.slice(0, -1)) + 0.4 * solo;
  if (right && solo >= 0.75) unlock('hevi-bidur-voice');
  await ui.fact(FACTS.stageC.title, FACTS.stageC.points);
  if (state.callback < PASS_DAY) return endAt(game, 'callback');
  game.save('callback');
}

// ---------- The answer ----------

/** The weakest part of the day, in one line. */
function weakest(state) {
  const parts = (state.parts ?? []).filter(([, score, tip]) => tip && score >= 0 && score < 0.75);
  if (!parts.length) return state.focus < 0.95 ? 'הריכוז ירד: התיק והבוקר של אותו יום עלו לך בציון.' : '';
  return parts.reduce((a, b) => (b[1] < a[1] ? b : a))[2];
}

function finalScore(state) {
  const w = WEIGHTS[state.track];
  return Object.entries(w).reduce((s, [key, weight]) => s + weight * (state[key] ?? 0), 0);
}

async function results(game) {
  const { ui, state } = game;
  await ui.interlude(state.stage === 'skipped' ? 'בבוקר…' : state.stage === 'online' ? 'בערב…' : 'עוברים כמה ימים…', 1500);
  home(game, 'day', 'בבית', 16 * 60 + 45);
  const stage = state.stage ?? null;
  if (!stage) state.final = finalScore(state);
  const accepted = !stage && state.final >= PASS_FINAL;
  let outcome = stage ?? (accepted ? 'placed' : 'final');
  let headline;
  let detail;
  if (stage === 'skipped') {
    headline = 'ויתרת, בלי לשים לב';
    detail = ['השאלון נסגר. רשמי (12.11.2026): מי שלא ממלא/ה אותו מוותר/ת אוטומטית על המיון.', 'רשמי (דף התפקיד): המיון נערך פעם בשנה.'];
  } else if (stage === 'online') {
    headline = 'לא המשכת ליום המיון';
    const why = state.track === 'prod' ? (state.consistent === false ? 'בריאיון סיפרת סיפור אחר ממה שכתבת בשאלון.' : 'בריאיון היו תשובות שלא מתאימות למי שמפקד/ת על להקה.') : state.setup < 0.6 ? 'הצילום עצמו הפריע: הרעש, האור או המקום של הטלפון.' : 'הטייק שנשלח היה חלש. היו שלושה.';
    detail = [`השלב המקוון: ${pct(state.online)}. הסף של המשחק: 50%.`, why];
  } else if (stage === 'day') {
    headline = 'לא עברת את יום המיון';
    detail = [`יום המיון: ${pct(state.day)}. הסף של המשחק: 55%.`, weakest(state)];
  } else if (stage === 'callback') {
    headline = 'עברת את היום הראשון, לא את היום הנוסף';
    const prep = VOICE_PREP[state.who][state.voicePrep ?? 1];
    const ok = state.who === 'f' ? prep.voices.length === 2 : prep.voices.includes('b');
    detail = [`היום הנוסף: ${pct(state.callback)}. הסף של המשחק: 55%.`, ok ? 'הקולות האחרים משכו אותך אליהם.' : state.who === 'f' ? 'הגעת עם קול אחד. מהבנות ביקשו גם אלט וגם סופרן (רשמי).' : 'לא הכנת את קול הבנים (רשמי: זה מה שביקשו).'];
  } else if (!accepted) {
    headline = 'לא התקבלת הפעם';
    detail = [`הציון המשוקלל: ${pct(state.final)}. סף הקבלה של המשחק: 65%.`, weakest(state)];
  } else {
    unlock('hevi-bidur-stage');
    await phone(game, 'מסרון ממיטב');
    const k = await ui.talk('אני', `${PLACED[state.track]}! יש 7 ימים מיום המיון להתחרט (רשמי). מה עושים?`, ['ממשיך/ה. מתחילים לארוז', 'חותם/ת ויתור במרכז השירות של מיטב']);
    if (k === 1) {
      outcome = 'waiver';
      headline = 'התקבלת, וחתמת ויתור';
      detail = ['רשמי (12.11.2026): אפשר לוותר ביום המיון ועד 7 ימים אחריו, דרך מרכז השירות של מיטב.', 'השיבוץ ממשיך בלי הלהקות (הסקה של המשחק).'];
    } else {
      headline = PLACED[state.track];
      detail = ['הדרך (רשמי, דף התפקיד): טירונות 02, ואז סדנה של כ־3 חודשים בבית גולדמינץ.', 'לאן בדיוק? לפי נתונים, העדפות, שיקולים מקצועיים וצורכי הצבא.'];
      await ui.fact(FACTS.after.title, FACTS.after.points);
    }
  }
  if (state.demo) detail.push(state.demo === 'combat' ? 'הדגמה בלבד: המיון לא פתוח לבנים שמיועדים ללחימה (רשמי).' : 'הדגמה בלבד: לפי הנתונים מהשלבים הקודמים, במציאות לא היית מוזמן/ת.');

  const placed = outcome === 'placed';
  saveResults('hevi-bidur', { outcome, headline, placed, track: state.track, online: state.online ?? null, day: state.day ?? null, callback: state.callback ?? null, final: state.final ?? null, demo: state.demo ?? null });
  unlock('hevi-bidur-done');
  game.save('callback'); // a refresh comes back to this screen
  ui.setObjective('סוף המיון', headline);

  const lines = [['המקצוע', state.track === 'play' ? `נגינה · ${instrument(state).label}` : TRACK_NAMES[state.track]]];
  if (state.online != null) lines.push(['השלב המקוון', `${pct(state.online)} · סף 50%`]);
  if (state.day != null) {
    for (const [name, score] of state.parts ?? []) lines.push([name, score < 0 ? `−${Math.round(-score * 100)}%` : name === 'ציוד חסר' ? `×${score.toFixed(2)}` : pct(score)]);
    lines.push(['ריכוז (תיק ובוקר)', pct(state.focus)], ['יום המיון', `${pct(state.day)} · סף 55%`]);
  }
  if (state.callback != null && state.track === 'sing' && stage !== 'day') lines.push(['היום הנוסף', `${pct(state.callback)} · סף 55%`]);
  if (state.final != null) lines.push(['משוקלל', `${pct(state.final)} · סף 65%`]);

  let choice;
  do {
    choice = await answerPhone(ui, {
      from: stage === 'skipped' ? 'אני, מול הטלפון' : 'מיטב · מיונים',
      time: stage === 'skipped' ? 'יום אחרי שהשאלון נסגר' : 'כמה ימים אחרי',
      headline,
      detail,
      lines: stage === 'skipped' ? [] : lines,
      note: 'כל הציונים, המשקלות והספים הם של המשחק. גם הערוץ והמועד של התשובה הסופית לא פורסמו.',
      buttons: [
        { id: 'again', label: 'לנסות שוב' },
        { id: 'orchestra', label: 'ומה עם התזמורת?', secondary: true },
        { id: 'facts', label: 'עוד עובדות', secondary: true },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    });
    if (choice === 'facts') for (const key of MORE_FACTS) await ui.fact(FACTS[key].title, FACTS[key].points);
  } while (choice === 'facts');
  if (choice === 'orchestra') {
    state.toOrchestra = true;
    game.save('results');
    return;
  }
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

// ---------- The epilogue: the orchestra, and a trap in the rules ----------

async function orchestra(game) {
  const { ui, state } = game;
  // Reached from the registration page (wind players) or from the last phone; otherwise the page is already leaving.
  if (!state.toOrchestra && game.resume?.devStep !== 'orchestra') return;
  await ui.interlude(state.track === 'wind' ? 'כיתה י״ב. החצוצרה על המיטה…' : 'אפילוג. נניח שהייתי מנגן/ת בחצוצרה…', 2000);
  home(game, 'night', 'י״ב', 19 * 60);
  ui.setObjective('אפילוג: תזמורת צה״ל', 'מה עושים קודם?');
  await ui.fact(FACTS.orchestra.title, FACTS.orchestra.points);
  const first = await ui.talk('אני', 'החלום הוא מעמד "מוזיקאי/ת מצטיין/ת", כדי להמשיך להתאמן בשירות. המבחנים של מינהל התרבות בפברואר. אז מה עושים קודם?', [
    'ניגש/ת למבחנים של תזמורת צה״ל',
    'מדלג/ת עליהם. ישר למינהל התרבות',
  ]);

  let outcome;
  let headline;
  let detail;
  const lines = [];
  if (first === 1) {
    outcome = 'wind-skipped';
    headline = 'נפסלת מהמעמד, לפני שניגנת צליל';
    detail = ['רשמי (דף "מצטיינים בצה״ל"): נגן/ית שלא ניגש/ה למיוני התזמורת נפסל/ת אוטומטית מהוועדות.', 'רשמי (הנחיות ג׳אז, 08.2025): נגני כל כלי הנשיפה חייבים לגשת למבחני התזמורת.'];
    await ui.fact(FACTS.outstanding.title, FACTS.outstanding.points);
  } else {
    const note = await holdPitch(game, {
      eyebrow: 'תזמורת צה״ל · מבחן מקצועי',
      title: 'תו ארוך, בלי לרעוד',
      lines: ['מה בודקים במבחן התזמורת לא פורסם. במשחק: שלוש תיבות, יד יציבה.', 'גם נגינה טובה לא מבטיחה מקום: יש כאן הגרלה של המשחק.'],
      note: 'הצלילים, הציון והסיכוי הם של המשחק.',
      bars: 3,
      label: 'חצוצרה · תו ארוך',
    });
    lines.push(['התו הארוך', pct(note.score)]);
    if (luck() < 0.15 + 0.45 * note.score) {
      outcome = 'wind-orchestra';
      headline = 'התקבלת לתזמורת, ולכן בלי המעמד';
      detail = ['ויקיפדיה (05.11.2026): חיילי התזמורת הם חיילי חובה, במחנה אביב.', 'רשמי (דף "מצטיינים בצה״ל"): מי שעבר/ה את מיון התזמורת לא מקבל/ת מעמד מצטיין/ת.', 'זו לא טעות שלך. המעמד מיועד למי שניסה/תה ולא נקלט/ה (הסקה של המשחק).'];
      await ui.fact(FACTS.outstanding.title, FACTS.outstanding.points);
    } else {
      await ui.talk('אני', 'לא התקבלתי לתזמורת. דווקא זה מה שפותח את הדלת הבאה: ועדת מוזיקאי/ת מצטיין/ת, בפברואר.');
      await ui.fact(FACTS.jazz.title, FACTS.jazz.points);
      const ids = await programBuilder(game);
      const missing = PROGRAM.filter((p) => p.must && !ids.includes(p.id));
      const order = shuffle(ACCOMPANIST);
      dev(ACCOMPANIST.find((a) => a.ok).text);
      const k = await ui.talk('אני', 'צריך מלווה. את מי אני מביא/ה?', order.map((a) => a.text));
      dev(null);
      const p = await ui.talk('אני', 'ופלייבק? ליתר ביטחון?', ['לא. מנגנים חי', 'כן. שיהיה']);
      const problems = [missing.length && `חסר בתוכנית: ${missing.map((m) => m.label).join(', ')}.`, !order[k].ok && 'המלווה לא יכול להיות הורה או מורה.', p === 1 && 'פלייבק אסור.'].filter(Boolean);
      lines.push(['קטעי חובה בתוכנית', `${3 - missing.length} מתוך 3`], ['מלווה', order[k].ok ? 'לפי ההנחיות' : 'לא לפי ההנחיות'], ['פלייבק', p === 1 ? 'הבאת' : 'בלי']);
      if (problems.length) {
        outcome = 'wind-program';
        headline = 'התוכנית לא לפי ההנחיות';
        detail = ['רשמי (הנחיות ג׳אז, 08.2025):', ...problems, 'במשחק זה מספיק כדי לא לקבל המלצה.'];
      } else if (luck() < 0.6) {
        outcome = 'wind-recommended';
        headline = 'מינהל התרבות ממליץ עליך';
        detail = ['רשמי: זו המלצה בלבד, והיא תקפה לשנה. ההחלטה על המעמד ועל השיבוץ היא של הצבא.', 'הסיכוי במשחק: 60% לתוכנית תקינה.'];
      } else {
        outcome = 'wind-not';
        headline = 'הפעם בלי המלצה';
        detail = ['התוכנית הייתה תקינה, ובכל זאת לא. במשחק זה קורה ב־40% מהמקרים.', 'רשמי מול רשמי: משרד התרבות כותב שההחלטה סופית. דף "מצטיינים בצה״ל" כותב שיש ערעור תוך כ־14 יום.'];
      }
      await ui.fact(FACTS.outstanding.title, FACTS.outstanding.points);
    }
  }
  const before = loadResults('hevi-bidur');
  saveResults('hevi-bidur', before && state.track !== 'wind' ? { ...before, epilogue: outcome } : { outcome, headline, placed: false, track: 'wind' });
  unlock('hevi-bidur-done');
  game.save('results');
  ui.setObjective('סוף האפילוג', headline);
  const choice = await answerPhone(ui, {
    from: 'אפילוג · כלי נשיפה',
    time: 'י״ב, חורף',
    headline,
    detail,
    lines,
    note: 'התוצאה והסיכויים הם של המשחק. הכללים עצמם רשמיים, מ־2025 ומדף שעודכן מאז 2023.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { invite, questionnaire, online, waiting, pack, arrival, audition, callback, results, orchestra };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
