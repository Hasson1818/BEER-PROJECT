import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { fmt } from '../../tzanhanim/src/beep-model.js';
import {
  FACTS,
  SMS_GIRL,
  MAIL_REPLY,
  SMS_IRPA,
  BAG,
  ERRANDS,
  GROUP,
  GROUP_TASK,
  INTERVIEW,
  TRAIT_NAMES,
  COMMANDER,
  VETERAN,
  PSYCH,
  EXAMINER,
  GUARD,
  MEDIC,
  WINGATE_CMD,
  DOCTOR,
  CLERK,
} from './content.js';
import { scene, askScored, infoSheet, errandsScreen, prepLecture, packBag, beepTest } from './screens.js';
import { strengthTest, STRENGTH_REF } from './strength.js';
import { lectureTest } from './lecture.js';
import { towerJump } from './tower.js';

// מיון מדריכי/ות צניחה. The order is the game's own; no source describes it (the report's stage spec):
//   invite (the role card; boys apply directly, girls get the Wingate call-up) → wingate (girls only: the physical
//   screening at בה״ד 8) → sheet (the 2023 info sheet on the laptop, the errands of the week before) → prep (two topics
//   and the skeleton of the talk) → pack (the bag) → arrive (17:00, the junction or the gate, the documents) → group
//   (the evening group exercise) → night (a mattress and a sleeping bag) → fitness (beep, pull-ups, dips) → lecture
//   (the examiner picks a topic) → interview (psychologist + veteran instructor) → tower (12 m) → verdict (the
//   weighting; a letter and a phone message for ירפ״א) → irpa → results.

export const STEPS = ['invite', 'wingate', 'sheet', 'prep', 'pack', 'arrive', 'group', 'night', 'fitness', 'lecture', 'interview', 'tower', 'verdict', 'irpa', 'results'];

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

// The game's own numbers (only the Wingate bar has a source: a prep site, 5:16 for women).
const WINGATE_BAR = 5 * 60 + 16;
const MAROM_REF = { m: 7 * 60, f: 6 * 60 }; // a full beep score at Marom
const WEIGHTS = { fitness: 0.2, group: 0.15, lecture: 0.2, interview: 0.3, tower: 0.15 };
const PASS = 0.6;

function goHome(game, time = 'day') {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
}

async function invite(game) {
  const { ui, state } = game;
  goHome(game, 'night');
  game.setClock('יום א׳', 18 * 60 + 20);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'סימנתי "מדריך/ת צניחה" בשאלון ההעדפות, ואני רוצה לנסות. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  await ui.fact(FACTS.role.title, FACTS.role.points);
  if (state.who === 'f') {
    await phone(game);
    await smsPanel(ui, SMS_GIRL);
    await ui.fact(FACTS.wingate.title, FACTS.wingate.points);
  } else {
    const ways = ['שולח מייל לבית הספר לצניחה', 'מתקשר למוקד מיטב'];
    let k = await ui.talk('אני', 'לבנים יש מסלול ישיר: פונים בעצמם לבית הספר לצניחה. איך אני פונה?', [...ways, 'מחכה שיתקשרו אליי']);
    if (k === 2) {
      state.waited = true;
      await ui.interlude('שלושה שבועות אחר כך…', 1500);
      k = await ui.talk('אני', 'אף אחד לא התקשר. במסלול הישיר צריך לפנות בעצמי. אז איך?', ways);
    }
    state.apply = k === 0 ? 'mail' : 'meitav';
    if (k === 1) await ui.talk('מוקד מיטב', 'מדריך צניחה? אני מעביר את הפנייה שלך לבית הספר לצניחה. יחזרו אליך.');
    await ui.fact(FACTS.direct.title, FACTS.direct.points);
    goHome(game, 'day');
    game.setClock('יום ג׳', 10 * 60 + 12);
    await phone(game, 'מייל חדש מבית הספר לצניחה');
    await smsPanel(ui, MAIL_REPLY);
  }
  game.save('invite');
}

/** Girls only: the physical screening at בה״ד 8 (a short version of the madag day). */
async function wingate(game) {
  const { ui, state } = game;
  if (state.who !== 'f') return;
  if (loadResults('madag')?.placed) {
    const k = await ui.talk('אני', 'כבר עברתי במשחק את מיון המדא״ג בווינגייט. לדלג על היום הזה?', ['כן, לדלג (החלטה של המשחק)', 'לא, לעבור אותו שוב']);
    if (k === 0) {
      state.wingate = { skipped: true, passed: true, real: null };
      await callAfterWingate(game);
      game.save('wingate');
      return;
    }
  }
  await ui.interlude('יום ה׳, 05:45. אוטובוס לנתניה…', 1500);
  await leaveHome(game);
  game.setClock('יום ה׳', 7 * 60 + 25);
  await scene(game, { place: 'מכון וינגייט · בה״ד 8 · 07:25', bg: 'kh-entrance', who: MEDIC }, async (api) => {
    await api.say('בוקר טוב. מיון פיזי למדריכות צניחה? קליטה כאן. שאלון רפואי חתום, בבקשה.');
    await api.say('דופק ולחץ דם… תקין. לשבת באולם.');
    api.setScene('אולם בה״ד 8 · 08:00', WINGATE_CMD, 'kh-corridor');
    await api.say('בוקר טוב. קודם מבחן ביפים על 18 מטר. יש רף מינימלי, ומי שמתחת לרף לא ממשיכה היום.');
    await api.say('אחר כך ריאיון קצר. את התשובה מקבלים היום.');
  });
  const r = await beepTest(game, {
    targetReal: WINGATE_BAR,
    cutoff: true,
    energy: 1,
    eyebrow: 'בה״ד 8 · מגרש · ביפ 18 מטר',
    meters: '18 מ׳',
    barText: 'הרף: 5:16 דקות ברצף (לפי אתר הכנה, ללא תאריך).',
  });
  state.wingate = { real: r.real, passed: r.passed };
  if (!r.passed) {
    await scene(game, { place: 'המגרש · 09:30', bg: 'kh-entrance', who: WINGATE_CMD }, async (api) => {
      await api.say(`${fmt(r.real)} ברצף. הרף לא הושג, ולכן היום שלך נגמר כאן. כל הכבוד שרצת עד הסוף.`);
    });
    game.save('irpa');
    game.jumpTo('results');
    return;
  }
  await scene(game, { place: 'חדר ריאיון · בה״ד 8 · 11:10', bg: 'kh-interview', who: { name: 'מיכל', title: 'פסיכולוגית', icon: '🧠' } }, async (api) => {
    await api.say(`${fmt(r.real)}. עברת את הרף. כמה שאלות קצרות.`);
    await api.ask('למה דווקא מדריכת צניחה?', ['מספרת מה מושך אותי בצניחה ובהדרכה', '"בשביל הכומתה האדומה"', '"לא יודעת, זה נשמע מגניב"']);
    await api.ask('ומה את מרגישה בגובה?', ['מספרת בכנות, ואיך אני מתמודדת', '"כלום, אני לא מפחדת מכלום"']);
    await api.say('תודה. תחכי באולם.');
    api.setScene('אולם בה״ד 8 · 14:30', WINGATE_CMD, 'kh-corridor');
    await api.say('עברת את המיון הפיזי. בית הספר לצניחה ייצור איתך קשר.');
  });
  await callAfterWingate(game);
  game.save('wingate');
}

async function callAfterWingate(game) {
  const { ui } = game;
  await ui.interlude('שבוע אחר כך…', 1300);
  goHome(game, 'day');
  game.setClock('יום ד׳', 12 * 60 + 40);
  await phone(game, 'מתקשרים אלייך');
  // The game's own: the call from the school after Wingate is based only on a forum summary.
  await ui.talk('בית הספר לצניחה', 'שלום, מדברים מבית הספר לצניחה. עברת את המיון הפיזי בווינגייט, ואת מוזמנת למיון התעסוקתי בבסיס "מרום". דף המידע אצלך במייל.');
}

async function sheet(game) {
  const { ui, state } = game;
  goHome(game, 'day');
  game.setClock('יום ד׳', 16 * 60 + 30);
  await sitAtDesk(game, 'לקרוא את דף המידע במחשב');
  await infoSheet(game);
  const done = await errandsScreen(game);
  state.errands = [...done];
  const skipped = ERRANDS.filter((e) => e.sheet && !done.has(e.id));
  ui.toast(skipped.length ? `לא סידרת: ${skipped.map((e) => e.label).join(', ')}.` : 'כל מה שדף המידע ביקש מסודר.', 3200);
  game.save('sheet');
}

async function prep(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.lecture.title, FACTS.lecture.points);
  const p = await prepLecture(game);
  const bonus = (state.errands ?? []).includes('rehearse') ? 0.25 : 0;
  state.topics = { free: p.free, list: p.list };
  state.evenings = p.evenings;
  state.prep = { free: clamp(p.evenings.free / 3 + bonus), list: clamp(p.evenings.list / 3 + bonus) };
  state.skeleton = p.skeleton;
  state.parts = p.parts;
  leaveDesk(game);
  game.save('prep');
}

async function pack(game) {
  const { ui, state } = game;
  await ui.interlude('יום המיון. 14:30.', 1300);
  game.setClock('יום ה׳', 14 * 60 + 30);
  const packed = await packBag(game, new Set(state.errands ?? []));
  state.bag = [...packed];
  const missing = BAG.filter((b) => b.need && !packed.has(b.id));
  ui.toast(missing.length ? `חסר בתיק: ${missing.map((b) => b.label).join(', ')}.` : 'כל מה שבדף המידע נמצא בתיק.', 3400);
  game.save('pack');
}

async function arrive(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  const k = await ui.talk('אני', 'השעה 15:40. ההתייצבות ב־17:00. איך מגיעים?', [
    'אוטובוס לצומת תל נוף, ומשם ההסעה לבסיס',
    'ההורים מקפיצים אותי עד השער',
    'טרמפ. ככה הכי מהר',
  ]);
  state.ride = ['bus', 'parents', 'hitch'][k];
  await leaveHome(game);
  game.setClock('יום ה׳', 16 * 60 + 55);
  const first =
    state.ride === 'bus'
      ? { place: 'צומת תל נוף · 16:55', who: EXAMINER, mood: 'dusk' }
      : { place: 'שער בסיס "מרום" · 17:00', who: GUARD, bg: 'kh-entrance' };
  const result = await scene(game, first, async (api) => {
    if (state.ride === 'bus') {
      await api.say('מיון מדריכי צניחה? עולים להסעה. בדיקת מסמכים בשער.');
      api.setScene('שער בסיס "מרום" · 17:10', GUARD, 'kh-entrance', null);
    } else if (state.ride === 'parents') {
      await api.say('הורים עד כאן, תודה. מכאן ממשיכים לבד.');
    } else {
      state.hitch = true;
      await api.say('ירדת עכשיו מאוטו של מישהו שאת/ה לא מכיר/ה? בדף המידע כתוב במפורש: אסור להגיע בטרמפים. זה נרשם.');
    }
    await api.say('תעודה מזהה, תמונות פספורט והטופס מרופא/ת המשפחה.');
    if (!bag.has('id')) {
      state.noId = true;
      await api.say('בלי תעודה מזהה? אני מוצא אותך ברשימה, אבל זה נרשם.');
    }
    if (!bag.has('photos')) {
      state.noPhotos = true;
      await api.say('אין תמונות פספורט. תצטרך/י להשלים, וזה נרשם.');
    }
    if (!bag.has('form')) {
      const ready = (state.errands ?? []).includes('doctor');
      await api.ask(ready ? '(הטופס… נשאר על השולחן בבית.)' : '(לא הלכתי לרופא/ת המשפחה.)', ['אין לי אותו'], 'אני');
      await api.say('בלי הטופס מרופא/ת המשפחה אין מיון. בדף המידע כתוב: "תנאי לקיום המיון". מצטער. הביתה.');
      return { home: true };
    }
    await api.say('הכול בסדר. ישר, ואז ימינה לכיתה.');
    api.setScene('כיתה בבית הספר לצניחה · 17:30', COMMANDER, null, 'hall');
    await api.say('ערב טוב. הלילה ישנים כאן: מזרון ושק״ש מקבלים בכיתה.');
    await api.say('הערב תרגיל קבוצתי. מחר בבוקר מבחן כושר, הרצאות, ריאיונות, ובסוף המגדל.');
    if (state.hitch) await api.say('ומי שהגיע בטרמפ: לא בסדר. בטיחות מתחילה בדרך לכאן.');
    return { home: false };
  });
  if (result.home) {
    state.sentHome = true;
    game.save('irpa');
    game.jumpTo('results');
    return;
  }
  await ui.fact(FACTS.stations.title, FACTS.stations.points);
  await ui.fact(FACTS.unit.title, FACTS.unit.points);
  game.save('arrive');
}

async function group(game) {
  const { state } = game;
  game.setClock('יום ה׳', 19 * 60 + 30);
  const scores = [];
  await scene(game, { place: 'כיתה · 19:30 · תרגיל קבוצתי', who: VETERAN, mood: 'hall' }, async (api) => {
    await api.say('ערב טוב. אני מסתכלת, לא עוזרת. שישה אנשים, משימה אחת.');
    await api.say(GROUP_TASK);
    for (const item of GROUP) scores.push((await askScored(api, item.q, item.choices, item.who)).score);
    await api.say('תודה. מקלחת ולישון. מחר מתחילים מוקדם.', VETERAN.name);
  });
  state.group = mean(scores);
  game.save('group');
}

async function night(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  game.setClock('יום ה׳', 22 * 60 + 30);
  await scene(game, { place: 'הכיתה · 22:30 · מזרונים על הרצפה', who: null, mood: 'night' }, async (api) => {
    await api.say('מזרונים ושק״שים בשורה על הרצפה. מישהו כבר נוחר.', 'אני');
    if (!bag.has('sleep')) await api.say('אין לי ציוד שינה משלי. הולך להיות לילה קר.', 'אני');
    if (bag.has('mattress')) await api.say('סחבתי מזרון מהבית, וחיכה לי כאן אחד. לפחות זה כבר מאחוריי.', 'אני');
    if (!bag.has('wash')) await api.say('ושכחתי כלי רחצה. מחר בבוקר בלי מברשת שיניים.', 'אני');
    const k = await api.ask('מה עושים?', ['ישן/ה עכשיו. מחר יום ארוך', 'חוזר/ת על ההרצאה בלחש עד אחת בלילה', 'מדבר/ת עם החבר׳ה על המגדל עד מאוחר'], 'אני');
    state.sleep = ['sleep', 'rehearse', 'talk'][k];
  });
  // The game's own: a short night costs energy, the late rehearsal helps the talk.
  state.energy = { sleep: 1, rehearse: 0.8, talk: 0.75 }[state.sleep] - (bag.has('sleep') ? 0 : 0.1);
  if (state.sleep === 'rehearse') state.prep = { free: clamp((state.prep?.free ?? 0.5) + 0.2), list: clamp((state.prep?.list ?? 0.5) + 0.2) };
  game.save('night');
}

async function fitness(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  if (typeof state.energy !== 'number') state.energy = 1; // a dev start (?step=fitness) skips the night
  await ui.interlude('05:30. השכמה.', 1200);
  game.setClock('יום ו׳', 6 * 60 + 30);
  await scene(game, { place: 'מגרש הכושר · 06:30', who: EXAMINER, mood: 'field' }, async (api) => {
    await api.say('בוקר. קודם ביפים, אחר כך מתח ומקבילים. בגדי ספורט ונעלי ספורט, כמו שכתוב בדף.');
    if (!bag.has('shoes')) {
      state.energy -= 0.15;
      await api.say(bag.has('flipflops') ? 'בכפכפים? אי אפשר לרוץ בזה. תרוץ/י בנעליים שבאת בהן.' : 'אין נעלי ספורט? תרוץ/י בנעליים שבאת בהן. יהיה קשה.');
    }
    if (!bag.has('tshirt')) {
      if (bag.has('tank')) {
        state.tank = true;
        await api.say('גופייה? בדף המידע כתוב חולצת טריקו. זה נרשם.');
      } else await api.say('אין חולצת ספורט? טוב, בחולצה שעליך.');
    }
    if (!bag.has('food')) {
      state.energy -= 0.05;
      await api.say('(אין לי מים וכריך. הבטן ריקה.)', 'אני');
    }
  });
  await ui.fact(FACTS.fitness.title, FACTS.fitness.points);
  const ref = MAROM_REF[state.who] ?? MAROM_REF.m;
  const energy = clamp(state.energy ?? 1, 0.4, 1);
  const beep = await beepTest(game, {
    targetReal: ref,
    cutoff: false,
    energy,
    eyebrow: 'בסיס "מרום" · מגרש · בוחן ביפים',
    barText: `אין רף מפורסם. במשחק הביפ הוא חלק מציון הכושר, וציון מלא מ־${fmt(ref)} (מספר של המשחק).`,
  });
  const str = await strengthTest(game, { who: state.who, trained: (state.errands ?? []).includes('train'), energy });
  const refS = STRENGTH_REF[state.who] ?? STRENGTH_REF.m;
  state.fit = { real: beep.real, pull: str.pull, dips: str.dips };
  state.fitness = 0.5 * clamp((beep.real - ref / 2) / (ref / 2)) + 0.25 * clamp(str.pull / refS.pull) + 0.25 * clamp(str.dips / refS.dips);
  game.save('fitness');
}

async function lecture(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  game.setClock('יום ו׳', 9 * 60 + 40);
  const pick = Math.random() < 0.5 ? 'free' : 'list';
  const topics = state.topics ?? { free: 'הספורט שאני עושה', list: 'האדם על הירח' };
  const topic = topics[pick];
  const prepared = state.prep?.[pick] ?? 0.5;
  state.lectureTopic = pick;
  await scene(game, { place: 'כיתה · 09:40 · מדריכים ושמונה מועמדים', who: EXAMINER, mood: 'hall' }, async (api) => {
    await api.say('הרצאה של 5 דקות, בעל פה, מול כולם. הכנת שני נושאים.');
    if (bag.has('notes')) await api.say('דפים? לא. בלי חומרי עזר, כך כתוב בדף המידע. הם נשארים בתיק.');
    await api.say(`אני בוחר את ${pick === 'free' ? 'הנושא החופשי' : 'הנושא מהרשימה'}: "${topic}". בבקשה.`);
    if (prepared < 0.5) await api.say('(דווקא את הנושא הזה כמעט לא הכנתי.)', 'אני');
  });
  const r = await lectureTest(game, { topic, prep: prepared, skeleton: state.skeleton ?? 0.6, parts: state.parts ?? [], energy: state.energy ?? 1 });
  state.lecture = r.score;
  state.lectureDetail = { timing: r.timing, eye: r.eye, fluency: r.fluency, stumbles: r.stumbles, finished: r.finished };
  game.save('lecture');
}

async function interview(game) {
  const { state } = game;
  game.setClock('יום ו׳', 11 * 60 + 15);
  const traits = Object.fromEntries(Object.keys(TRAIT_NAMES).map((k) => [k, 0]));
  const scores = [];
  let safety = false;
  let fearMod = 0;
  await scene(game, { place: 'חדר ריאיון · 11:15', bg: 'kh-interview', who: PSYCH }, async (api) => {
    await api.say(`שלום, אני ${PSYCH.name}, פסיכולוג. לידי ${VETERAN.name}, מדריכת צניחה ותיקה. נשאל שנינו, ואין תשובה נכונה. רק שלך.`);
    let current = PSYCH;
    for (const item of INTERVIEW) {
      const asker = item.by === 'psych' ? PSYCH : VETERAN;
      if (asker !== current) {
        current = asker;
        api.setScene('חדר ריאיון · 11:15', asker);
      }
      const c = await askScored(api, item.q, item.choices, asker.name);
      scores.push(c.score);
      for (const [k, v] of Object.entries(c.t ?? {})) traits[k] += v;
      if (c.safety) safety = true;
      if (c.fear) fearMod += c.fear;
    }
    if (current !== PSYCH) api.setScene('חדר ריאיון · 11:40', PSYCH);
    await api.say('תודה. עכשיו למגדל.', PSYCH.name);
  });
  state.interview = mean(scores);
  state.traits = traits;
  state.safety = safety;
  state.fearMod = fearMod;
  game.save('interview');
}

async function tower(game) {
  const { ui, state } = game;
  game.setClock('יום ו׳', 12 * 60 + 30);
  await scene(game, { place: 'למרגלות המגדל · 12:30', who: EXAMINER, mood: 'tower' }, async (api) => {
    await api.say('זה המגדל. 12 מטר. עולים, בודקים רתמה, עומדים בפתח. כשאני אומר "קפוץ!", קופצים.');
    if ((state.fearMod ?? 0) > 0) await api.say('אמרת בריאיון שגבהים מפחידים אותך. בסדר. נשימה, ולאט.');
  });
  await ui.fact(FACTS.tower.title, FACTS.tower.points);
  const fearStart = clamp(0.15 + (state.fearMod ?? 0) + (state.sleep === 'talk' ? 0.05 : 0), 0.05, 0.6);
  const r = await towerJump(game, { fearStart });
  state.tower = r;
  if (r.jumped && r.hesitations === 0 && r.early === 0) unlock('madatz-tower');
  // The game's own tower score.
  state.towerScore = r.jumped ? clamp([1, 0.75, 0.5][Math.min(2, r.hesitations)] - (r.spotted ? 0 : 0.25) - 0.1 * r.early - 0.05 * r.falseAlarms) : 0;
  if (r.quit) {
    state.towerQuit = true;
    game.save('irpa');
    game.jumpTo('results');
    return;
  }
  game.save('tower');
}

function totalScore(state) {
  const parts = {
    fitness: state.fitness ?? 0,
    group: state.group ?? 0,
    lecture: state.lecture ?? 0,
    interview: state.interview ?? 0,
    tower: state.towerScore ?? 0,
  };
  const penalty = (state.hitch ? 0.05 : 0) + (state.noId ? 0.02 : 0) + (state.noPhotos ? 0.03 : 0) + (state.tank ? 0.02 : 0) + (state.safety ? 0.15 : 0);
  const sum = Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * parts[k], 0);
  return { parts, penalty, total: clamp(sum - penalty) };
}

async function verdict(game) {
  const { ui, state } = game;
  const { total } = totalScore(state);
  state.total = total;
  state.passed = total >= PASS;
  game.setClock('יום ו׳', 14 * 60);
  await scene(game, { place: 'האולם · 14:00 · סוף המיון', who: COMMANDER, bg: 'kh-corridor' }, async (api) => {
    await api.say('תודה לכולם. סיימתם. מי שמתאים ימשיך לבדיקות רפואיות בירפ״א, ויקבל הודעה.');
    await api.say('נסיעה טובה הביתה.');
  });
  if (!state.passed) {
    game.save('irpa');
    game.jumpTo('results');
    return;
  }
  await ui.interlude('כמה ימים אחר כך…', 1400);
  goHome(game, 'day');
  game.setClock('יום ג׳', 16 * 60 + 5);
  await phone(game);
  await smsPanel(ui, SMS_IRPA);
  ui.toast('וגם מכתב בתיבת הדואר: הזימון לירפ״א.', 2800);
  await ui.fact(FACTS.irpa.title, FACTS.irpa.points);
  game.save('verdict');
}

async function irpa(game) {
  const { ui, state } = game;
  if (!state.passed) return;
  const lab = (state.errands ?? []).includes('lab');
  await ui.interlude('יום ההגעה לירפ״א. 07:00.', 1300);
  game.setClock('יום א׳', 7 * 60);
  await leaveHome(game);
  game.setClock('יום א׳', 7 * 60 + 40);
  await scene(game, { place: 'ירפ״א · קבלה · 07:40', who: CLERK, mood: 'clinic' }, async (api) => {
    await api.say('בוקר טוב. זימון ותעודה מזהה. ותוצאות הבדיקות מקופת החולים?');
    if (!lab) {
      await api.ask('(לא עשיתי אותן.)', ['אין לי'], 'אני');
      api.setScene('ירפ״א · חדר רופא · 08:10', DOCTOR);
      await api.say('בלי ספירת דם, כימיה ובדיקת שתן אני לא יכול לסגור את התיק. בדף המידע ביקשו לעשות אותן מראש. נקבע לך תור נוסף.');
      state.irpaDelay = true;
    } else await api.say('מצוין. זה חוסך לך תור נוסף. שב/י, יקראו לך.');
  });
  if (state.irpaDelay) await ui.interlude('שבועיים אחר כך. הפעם עם התוצאות…', 1600);
  await scene(game, { place: 'ירפ״א · חדר רופא', who: DOCTOR, mood: 'clinic' }, async (api) => {
    await api.say('התוצאות כאן. עוד כמה בדיקות, ונסיים.');
    await api.say('הכול תקין. בהצלחה בהמשך.');
  });
  game.save('irpa');
}

const WEAK_TIPS = {
  fitness: 'בכושר: ביפ, מתח ומקבילים. שינה טובה, נעלי ספורט ואימון בשבוע שלפני עוזרים.',
  group: 'בתרגיל הקבוצתי: לארגן בלי להשתלט, לעזור למי שנתקע, ולתת קרדיט לאחרים.',
  lecture: 'בהרצאה: להכין את שני הנושאים, לשמור על הזמן ועל קשר עין.',
  interview: 'בריאיון: דוגמאות אמיתיות, בטיחות לפני הכול, ולהגיד מיד כשמשהו לא תקין.',
  tower: 'במגדל: לבדוק את הרתמה באמת, לנשום, ולקפוץ בפקודה.',
};
const PART_NAMES = { fitness: 'כושר', group: 'תרגיל קבוצתי', lecture: 'הרצאה', interview: 'ריאיון', tower: 'מגדל' };

async function results(game) {
  const { ui, state } = game;
  goHome(game, 'day');
  const girl = state.who === 'f';
  const { parts, penalty, total } = totalScore(state);
  let headline;
  let detail;
  let outcome;
  let placed = false;
  if (state.sentHome) {
    outcome = 'gate';
    game.setClock('יום ה׳', 17 * 60 + 40);
    headline = 'חזרת הביתה מהשער';
    detail = [
      'בלי הטופס מרופא/ת המשפחה אין מיון. בדף המידע: "תנאי לקיום המיון".',
      (state.errands ?? []).includes('doctor') ? 'הטופס היה מוכן, אבל לא נכנס לתיק.' : 'לא הלכת לרופא/ת המשפחה בשבוע שלפני.',
      'במשחק: מחכים למחזור הבא.',
    ];
  } else if (state.wingate && !state.wingate.passed) {
    outcome = 'wingate';
    game.setClock('יום ה׳', 9 * 60 + 45);
    headline = 'היום נגמר בווינגייט';
    detail = [`${fmt(state.wingate.real ?? 0)} ברצף בביפ. הרף (לפי אתר הכנה): 5:16.`, 'לפי דף התפקיד, בנות עוברות קודם מיון פיזי בבה״ד 8, ורק אחריו את המיון ביחידה.'];
  } else if (state.towerQuit) {
    outcome = 'tower';
    game.setClock('יום ו׳', 13 * 60);
    headline = 'ירדת מהמגדל בלי לקפוץ';
    detail = ['במשחק ויתור במגדל מסיים את המיון. לא ידוע אם בפועל סירוב לקפוץ פוסל.', 'לפי דף רשמי מ־2017, המיון בודק גם "התמודדות עם פחד מגבהים".'];
  } else if (!state.passed) {
    outcome = 'fail';
    game.setClock('יום ו׳', 14 * 60 + 30);
    headline = 'לא נמצאת מתאים/ה';
    const weakest = Object.entries(parts).sort((a, b) => a[1] - b[1])[0][0];
    detail = [`הציון המשוקלל ${pct(total)}, והסף במשחק ${pct(PASS)}. החלק החלש: ${PART_NAMES[weakest]}.`, WEAK_TIPS[weakest]];
    if (state.safety) detail.push('התשובה "דוחפים אותו" בריאיון נרשמה כבעיית בטיחות.');
    detail.push('מה מקבל מי שלא עבר, ובאיזו דרך, לא נמצא במקורות. במשחק: הודעה.');
  } else {
    outcome = 'placed';
    placed = true;
    headline = girl ? 'התקבלת: מדריכת צניחה' : 'התקבלת: מדריך צניחה';
    detail = [
      'עברת את המיון התעסוקתי בבסיס "מרום" ואת ירפ״א.',
      state.irpaDelay ? 'בירפ״א היה עיכוב: בלי תוצאות בדיקות מקופת החולים קיבלת תור נוסף.' : 'הבאת לירפ״א את תוצאות הבדיקות, וזה חסך תור נוסף.',
      'הצעד הבא: טירונות בבא״ח צנחנים (רשמי, דף התפקיד).',
    ];
  }
  ui.setObjective('סוף המיון', headline);
  game.setTarget(null);
  saveResults('madatz', { outcome, headline, placed, who: state.who, total: state.total ?? null });
  unlock('madatz-done');
  if (placed) unlock('madatz-placed');
  game.save('results');

  const lines = [];
  lines.push(['מגדר ודרך', girl ? `בת · ${state.wingate?.skipped ? 'ווינגייט דולג' : 'דרך ווינגייט'}` : `בן · ${state.apply === 'meitav' ? 'דרך מיטב' : 'מייל ישיר'}${state.waited ? ' (אחרי המתנה)' : ''}`]);
  if (state.wingate?.real) lines.push(['ביפ בווינגייט', `${fmt(state.wingate.real)} (רף 5:16)`]);
  if (state.fit) {
    lines.push(['ביפ במרום', fmt(state.fit.real)]);
    lines.push(['מתח · מקבילים', `${state.fit.pull} · ${state.fit.dips}`]);
    lines.push(['כושר', pct(parts.fitness)]);
  }
  if (state.group != null) lines.push(['תרגיל קבוצתי', pct(parts.group)]);
  if (state.lecture != null) lines.push([`הרצאה (${state.lectureTopic === 'free' ? 'הנושא החופשי' : 'הנושא מהרשימה'})`, pct(parts.lecture)]);
  if (state.interview != null) lines.push(['ריאיון', pct(parts.interview)]);
  if (state.traits) {
    const best = Object.entries(state.traits).sort((a, b) => b[1] - a[1])[0];
    const worst = Object.entries(state.traits).sort((a, b) => a[1] - b[1])[0];
    // A "weak" trait only when an answer actually cost points there.
    const weak = worst[1] < 0 ? ` · חלש: ${TRAIT_NAMES[worst[0]]}` : '';
    lines.push(['בריאיון בלט/ה', best[1] > 0 ? `${TRAIT_NAMES[best[0]]}${weak}` : `אף תכונה${weak}`]);
  }
  if (state.tower) lines.push(['מגדל', state.tower.jumped ? `קפצת · היסוסים ${state.tower.hesitations} · רתמה ${state.tower.spotted ? 'נבדקה נכון' : 'פספסת'}` : 'לא קפצת']);
  if (penalty > 0) lines.push(['הערות', [state.hitch && 'טרמפ', state.noId && 'בלי ת״ז', state.noPhotos && 'בלי תמונות', state.tank && 'גופייה', state.safety && 'בטיחות'].filter(Boolean).join(' · ')]);
  if (state.fit && !state.towerQuit && !state.sentHome) lines.push(['ציון משוקלל', `${pct(total)} (סף ${pct(PASS)})`]);

  // Only for a girl who actually ran the Wingate day here (not one who skipped it because madag is already saved).
  const afterWingate = girl && state.wingate?.passed && !state.wingate.skipped && !placed && outcome !== 'gate';
  const buttons = [
    { id: 'again', label: 'לנסות שוב' },
    { id: 'menu', label: 'לתפריט הראשי', secondary: true },
  ];
  if (afterWingate) buttons.push({ id: 'madag', label: 'למיון המדא״ג', secondary: true });
  const choice = await answerPhone(ui, {
    from: outcome === 'wingate' ? 'בה״ד 8 · מיון פיזי' : outcome === 'gate' ? 'שער בסיס "מרום"' : 'בית הספר לצניחה',
    time: placed ? 'אחרי ירפ״א' : 'אחרי המיון',
    headline,
    detail,
    lines,
    note: 'כל הציונים, המשקלות, הסף והעונשים הם של המשחק. מה שרשמי, מדף המידע או מאתר הכנה מסומן בכרטיסי העובדות.',
    buttons,
  });
  if (placed) await ui.fact(FACTS.after.title, FACTS.after.points);
  else if (afterWingate) await ui.fact(FACTS.madagRoute.title, FACTS.madagRoute.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'madag') window.location.href = '../madag/?new=1';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, wingate, sheet, prep, pack, arrive, group, night, fitness, lecture, interview, tower, verdict, irpa, results };
