import { HOME_SPOTS, phone, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { setWho, T, tx, roomScene, expose, shuffle, clamp01, mean } from './kit.js';
import { FACTS, SMS, RULES, PART_NAMES, NAMES, STAFF, INTERVIEWER, DISCUSSION, INTERVIEW, SILENT } from './content.js';
import { candidateCard, bigNotice, formsCard, breakCard, topicCard, ballTrack, lecture, sociometric } from './screens.js';
import { beepRun, sandbags, sprints } from './runs.js';
import { wheelChange } from './wheel.js';
import { crawl as crawlUnder } from './crawl.js';
import { benchTest } from './bench.js';
import { duneDrive } from './drive.js';

// גיבוש ניוד מבצעי (444). The frame (two days, profile 82, a manual licence) is official; everything inside the two days
// follows one participant of March 2025:
//   invite (the message, the candidate card) → arrive (forms, number) → beep (the gate) → sheets (gear, three sheets)
//   → sandbags → stretcher (and "maybe go home?") → talk (discussion, lecture topic) → wheel (four rounds) → [night]
//   → crawl (under two vehicles) → classroom (ball track, lecture, sociometric) → bench (the technical test) → interview
//   → results → drive (optional: "from the training, not from the screening").

export const STEPS = ['invite', 'arrive', 'beep', 'sheets', 'sandbags', 'stretcher', 'talk', 'wheel', 'crawl', 'classroom', 'bench', 'interview', 'results', 'drive'];

const fact = (game, key) => game.ui.fact(T(FACTS[key].title), tx(FACTS[key].points));
const dev = (text) => expose('__testAnswer', text);

/** Back in the bedroom. */
function atHome(game, time, label, minutes) {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** Three team mates, their roles shuffled in every game. */
function newTeam() {
  const roles = shuffle(['quiet', 'steady', 'sloppy']);
  return Object.fromEntries(roles.map((role, i) => [role, { key: ['a', 'b', 'c'][i], name: NAMES[i] }]));
}

const GOOD_DAY = {
  who: 'm',
  licence: 'manual',
  told: true,
  number: 27,
  beep: { strikes: 0, out: false, level: 7, air: 20 },
  breaks: ['car', 'team'],
  sacks: { ran: 0, placed: 'pass', fix: 'tell', straight: 96 },
  sprint: { places: [3, 5], quit: false, answer: 'stay' },
  discussion: 1,
  topic: 'mechanics',
  wheel: { talked: 0, wrongTools: 0, round2: 'point', nuts: 'hat', wrongCommands: 0, everybody: false, weak: 0, split: 'split', cross: 0, lost: false },
  crawl: { found: 2, wrong: 0, wrongParts: [], seconds: 40 },
  track: { size: 'long', ok: true, fell: -1, score: 1 },
  lecture: 1,
  socio: { high: 'quiet', low: 'sloppy' },
  bench: { built: 8, slips: 0, left: 12, back: 7, moved: [] },
  interview: { score: 1, lied: false, hermon: false },
};
/** Dev only (?step=…): the steps before the chosen one were skipped, so fill what is missing with a good day. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  for (const [key, value] of Object.entries(GOOD_DAY)) if (game.state[key] === undefined) game.state[key] = value;
}

// ---------- Home ----------

async function invite(game) {
  const { ui, state } = game;
  atHome(game, 'night', 'בבית', 18 * 60 + 38);
  await ui.fadeIn();
  state.team = newTeam();
  const k = await ui.talk('אני', 'איך לפנות אליי במשחק?', ['בלשון זכר', 'בלשון נקבה']);
  state.who = k === 1 ? 'f' : 'm';
  setWho(state.who);
  await phone(game);
  await smsPanel(ui, tx(SMS.invite));
  await fact(game, 'entry');
  if (state.who === 'f') {
    await fact(game, 'girls');
    state.sim = true;
    ui.toast('ממשיכים במצב סימולציה.', 2600);
  }
  const profile = loadResults('tzav-rishon')?.profile ?? 82;
  if (profile < 82) {
    state.demo = profile;
    await ui.talk('אני', `בצו הראשון קיבלתי פרופיל ${profile}, ולגיבוש הזה צריך 82. במציאות לא היה מגיע זימון. כאן ממשיכים, כהדגמה.`);
  }
  state.licence = await candidateCard(game, { profile });
  if (state.licence !== 'manual') {
    state.out = 'licence';
    game.save('interview'); // a refresh goes straight to the answer
    game.jumpTo('results');
    return;
  }
  ui.toast('הכרטיס אושר. ההגעה: מחר, עד 11:00.', 2800);
  await leaveHome(game);
  game.save('invite');
}

// ---------- Day one ----------

async function arrive(game) {
  const { ui, state } = game;
  await ui.interlude('יום א׳, בבוקר…', 1300);
  game.setClock('יום א׳', 10 * 60 + 40);
  await bigNotice(game);
  const { told, number } = await formsCard(game);
  Object.assign(state, { told, number });
  game.save('arrive');
}

async function beep(game) {
  const { state } = game;
  game.setClock('יום א׳', 12 * 60);
  state.beep = await beepRun(game, { pain: !state.told });
  if (state.beep.out) {
    state.out = 'beep';
    game.save('interview');
    game.jumpTo('results');
    return;
  }
  await fact(game, 'gate');
  game.save('beep');
}

async function sheets(game) {
  const { state } = game;
  game.setClock('יום א׳', 13 * 60 + 30);
  await roomScene(game, { place: 'אתר הגיבוש · 13:30', bg: 'kh-entrance', who: { ...STAFF } }, async (api) => {
    await api.say('מעיל, מכנסי ב׳, כובע ו־M16. חותמים, לובשים, ועומדים בח׳.');
    await api.say(`{אתה|את} בצוות עם ${state.team.quiet.name}, ${state.team.steady.name} ו${state.team.sloppy.name}. קחו שלושה דפים, ותלמדו אותם בכל הפסקה.`);
  });
  state.breaks = await breakCard(game, { team: state.team });
  game.save('sheets');
}

async function sacks(game) {
  const { state } = game;
  game.setClock('יום א׳', 15 * 60);
  state.sacks = await sandbags(game, { team: state.team });
  game.save('sandbags');
}

async function stretcher(game) {
  const { state } = game;
  game.setClock('יום א׳', 16 * 60 + 40);
  state.sprint = await sprints(game, { team: state.team, pain: !state.told });
  if (state.sprint.quit) {
    state.out = 'quit';
    game.save('interview');
    game.jumpTo('results');
    return;
  }
  game.save('stretcher');
}

async function talk(game) {
  const { state } = game;
  const { team } = state;
  game.setClock('יום א׳', 18 * 60 + 30);
  const names = (text) => text.replaceAll('{quiet}', team.quiet.name).replaceAll('{steady}', team.steady.name).replaceAll('{sloppy}', team.sloppy.name);
  state.discussion = await roomScene(game, { place: 'דיון קבוצתי · 18:30', bg: 'kh-corridor', who: { ...STAFF } }, async (api) => {
    await api.say(`"${DISCUSSION.question} יש לכם כמה דקות." (הנושא הזה של המשחק. שני דיונים בקבוצה: עדות, מרץ 2025.)`);
    await api.say('"אני נוהג! מי שמספיק נכנס, נכנס!"', team.sloppy.name);
    const scores = [];
    for (const round of [DISCUSSION.first, DISCUSSION.second]) {
      expose('__ny', { kind: 'discussion' });
      dev(names(round.reduce((a, b) => (b.score > a.score ? b : a)).text));
      const k = await api.ask(round === DISCUSSION.first ? 'כולם מדברים יחד. מה {אתה|את} עושה?' : 'נשארה דקה. מה עכשיו?', round.map((c) => names(c.text)), 'אני');
      dev(null);
      expose('__ny', null);
      scores.push(round[k].score);
      await api.say(names(round[k].reply), '');
    }
    return mean(scores);
  });
  state.topic = await topicCard(game);
  game.save('talk');
}

async function wheel(game) {
  const { ui, state } = game;
  game.setClock('יום א׳', 20 * 60);
  state.wheel = await wheelChange(game, { team: state.team, knows: state.breaks.includes('car') });
  game.save('wheel');
  await fact(game, 'night');
  await ui.interlude('לילה. ישנים.', 1700);
}

// ---------- Day two ----------

async function under(game) {
  const { state } = game;
  game.setClock('יום ב׳', 7 * 60 + 30);
  state.crawl = await crawlUnder(game, { knows: state.breaks.includes('car') });
  game.save('crawl');
}

async function classroom(game) {
  const { ui, state } = game;
  await ui.interlude('הפסקה. אחריה פירוק והרכבת נשק עם המפקד, ואז לכיתה…', 2000);
  game.setClock('יום ב׳', 10 * 60 + 30);
  state.track = await ballTrack(game, { team: state.team });
  game.setClock('יום ב׳', 11 * 60);
  state.lecture = (await lecture(game, { topic: state.topic })).score;
  state.socio = await sociometric(game, { team: state.team, knows: state.breaks.includes('team') });
  game.save('classroom');
}

async function bench(game) {
  const { state } = game;
  game.setClock('יום ב׳', 12 * 60 + 30);
  state.bench = await benchTest(game);
  game.save('bench');
}

/** What really happened in the silent round. */
const silentTruth = (w) => (w.talked ? 'talked' : w.wrongTools ? 'tool' : 'clean');

async function interview(game) {
  const { state } = game;
  game.setClock('יום ב׳', 13 * 60 + 15);
  const extra = (import.meta.env.DEV && window.__nyAsk) || shuffle(['why', 'stress', 'teach', 'cold']).slice(0, 2);
  // The cold question comes last: it has a follow-up.
  extra.sort((a, b) => (a === 'cold') - (b === 'cold'));
  const { sloppy, quiet } = state.team;
  state.interview = await roomScene(game, { place: 'תחנה אישית · 13:15', bg: 'kh-small-room', who: { ...INTERVIEWER } }, async (api) => {
    await api.say('שב{|י}. אין תשובות נכונות, יש תשובות אמיתיות. (שהיה ריאיון אישי: עדות, מרץ 2025. השאלות עצמן של המשחק.)');
    const scores = [];
    let lied = false;
    let hermon = false;
    const ask = async (q, choices) => {
      const order = shuffle(choices);
      dev(T(choices.reduce((a, b) => ((b.score ?? 0) > (a.score ?? 0) ? b : a)).text));
      const k = await api.ask(q, order.map((c) => c.text));
      dev(null);
      return order[k];
    };
    const first = extra.filter((id) => id !== 'cold');
    for (const id of first.slice(0, 1)) scores.push((await ask(INTERVIEW[id].q, INTERVIEW[id].choices)).score);
    // The question that can be checked.
    const truth = silentTruth(state.wheel);
    const other = truth === 'talked' ? 'tool' : 'talked';
    const told = await ask(SILENT.q, [
      { score: 1, text: SILENT.truth[truth] },
      { score: 0.1, text: SILENT.truth[other], lie: true },
      { score: 0.4, text: SILENT.vague },
      { score: 0.1, text: SILENT.blame },
    ]);
    scores.push(told.score);
    lied = Boolean(told.lie);
    await api.say(lied ? '(המראיין מציץ בדף מהסיבוב השקט. זה לא מה שכתוב שם.)' : told.score === 1 ? '(המראיין מציץ בדף מהסיבוב השקט, ומהנהן.)' : `(המראיין מחכה עוד רגע. גם ${quiet.name} ו${sloppy.name} נשאלו על זה.)`, '');
    for (const id of first.slice(1)) scores.push((await ask(INTERVIEW[id].q, INTERVIEW[id].choices)).score);
    if (extra.includes('cold')) {
      const c = await ask(INTERVIEW.cold.q, INTERVIEW.cold.choices);
      scores.push(c.score);
      if (c.id === 'want') {
        dev(T(INTERVIEW.hermon.choices[window.__nyHermon === false ? 1 : 0].text));
        const k = await api.ask(INTERVIEW.hermon.q, INTERVIEW.hermon.choices.map((x) => x.text));
        dev(null);
        hermon = INTERVIEW.hermon.choices[k].id === 'yes';
      }
    }
    await api.say('תודה. {תנקה|תנקי} את הנשק, {תחזיר|תחזירי} ציוד, וזה הסוף.');
    return { score: mean(scores), lied, hermon };
  });
  game.save('interview');
}

// ---------- The answer ----------

/** All the points, and for every lost point the sentence that explains it. */
export function grade(state) {
  const lost = [];
  const part = (max, share, why) => {
    const got = max * clamp01(share);
    if (max - got > 0.4 && why) lost.push({ points: max - got, why: T(why) });
    return got;
  };
  const { wheel: w, crawl: c, bench: b, sacks: s, sprint: r, beep: p, track, socio } = state;
  const order = 1 - 0.09 * w.wrongTools - (w.round2 === 'obey' ? 0.28 : w.round2 === 'alone' ? 0.08 : 0) - (w.nuts === 'sand' ? 0.12 : 0) - 0.06 * w.cross - 0.07 * w.wrongCommands;
  const wheelWhy =
    w.round2 === 'obey'
      ? 'בגלגל הרמתם את הרכב לפני ששחררו את האומים, כי ביצעת פקודה שידעת שהיא לא נכונה.'
      : w.nuts === 'sand'
        ? 'בגלגל האומים הונחו על החול, ואחת הלכה לאיבוד.'
        : w.wrongTools >= 2
          ? 'בסיבוב השקט הגשת כמה פעמים כלי לא נכון.'
          : 'בהידוק האומים ובפקודות היו כמה טעויות בסדר.';
  const benchWhy = b.back < 6 ? `במבחן הטכני ${b.built === 8 ? 'בנית הכול' : `הספקת ${b.built} מתוך 8 פעולות`}, אבל ${7 - b.back === 1 ? 'חלק אחד חזר' : `${7 - b.back} חלקים חזרו`} למקום הלא נכון.` : `במבחן הטכני הספקת ${b.built} מתוך 8 פעולות.`;
  const benchParts = part(RULES.bench / 2, (b.back / 7) ** 1.3, benchWhy);
  const benchBuild = part(RULES.bench / 2, b.built / 8 - Math.min(0.15, b.slips * 0.03), b.built < 8 ? benchWhy : 'במבחן הטכני היו כמה ניסיונות להרכיב חלק במקום לא נכון.');
  const tech =
    part(RULES.wheel, order, wheelWhy) +
    part(RULES.crawl, (c.found / 2) * (1 - 0.18 * c.wrong), c.wrong ? `מתחת לרכב סימנת ${c.wrong === 1 ? 'חלק לא נכון פעם אחת' : `חלק לא נכון ${c.wrong} פעמים`}.` : 'מתחת לרכב לא מצאת את שני החלקים.') +
    benchParts +
    benchBuild;

  const comms = 1 - (w.talked ? 0.15 + 0.05 * Math.min(3, w.talked) : 0) - ({ obey: 0.2, alone: 0.25 }[w.round2] ?? 0) - (w.everybody ? 0.15 : 0) - 0.04 * w.weak - ({ quiet: 0.1, shout: 0.3, wait: 0.35 }[w.split] ?? 0);
  const commsWhy = w.split === 'wait' || w.split === 'shout' ? 'בסיבוב הרביעי, כשכולם דיברו יחד, לא חילקת תפקידים.' : w.talked ? 'דיברת בסיבוב שבו אסור לדבר.' : w.round2 === 'alone' ? 'בסיבוב השני תיקנת לבד, במקום להראות לחבר.' : 'בסיבובי הגלגל התקשורת עם הצוות לא תמיד הייתה ברורה.';
  const team =
    part(5, { tell: 1, quiet: 0.9, ignore: 0.25 }[s.fix], 'ליד השקים ראית שורה עקומה והמשכת הלאה.') +
    part(5, state.discussion, 'בדיון הקבוצתי הקול שלך לא עזר לקבוצה להחליט.') +
    part(10, comms, commsWhy) +
    part(5, (socio.high === 'sloppy' ? 0.1 : 0.5) + (socio.low === 'sloppy' ? 0.5 : 0.1), 'בדף הסוציומטרי בחרת לפי רושם, ולא לפי מה שקרה ליד השקים והגלגל.');

  const place = (n) => (n <= 4 ? 1 : n <= 6 ? 0.75 : n <= 9 ? 0.45 : 0.25);
  const body =
    part(10, 1 - 0.28 * p.strikes, `בריצת הביפים היו לך ${p.strikes === 1 ? 'פסילה אחת' : 'שתי פסילות'}.`) +
    part(4, 1 - 0.25 * s.ran, 'רצת עם שק, למרות שביקשו ללכת מהר.') +
    part(6, mean(r.places.map(place)), 'בספרינטים הגעת בין האחרונים.');
  const talkPoints = part(10, state.interview.score, state.interview.lied ? 'בריאיון סיפרת על הסיבוב השקט משהו שלא קרה.' : 'בריאיון חלק מהתשובות היו כלליות מדי.');
  const head =
    part(3, state.breaks.includes('car') ? 1 : 0.6, null) + part(4, state.lecture, 'ההרצאה לא תפסה את הכיתה.') + part(3, track.score, track.ok ? null : 'המסלול לכדור לא החזיק.');
  const parts = { tech, team, body, talk: talkPoints, head };
  const total = Math.round(Object.values(parts).reduce((a, v) => a + v, 0));
  lost.sort((x, y) => y.points - x.points);
  return { parts, total, lost, passed: total >= RULES.pass && tech >= RULES.techHalf, techLow: tech < RULES.techHalf };
}

function leave(choice) {
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const KEEP = 'רשמי, 15.12.2025: מי שמתגייס בין 08.2026 ל־03.2027 ולא עבר מיון נשאר עם שיבוץ הקביעה שלו. אפשר לבקש ממיט״ב מיון אחר, אבל לא תמיד זה יתאפשר.';
const MENU = [
  { id: 'again', label: 'לנסות שוב', secondary: true },
  { id: 'menu', label: 'לתפריט הראשי', secondary: true },
];

const EARLY = {
  licence: (state) => ({
    headline: 'אין זימון לגיבוש',
    detail: [
      state.licence === 'auto' ? 'ברישיון שלך כתוב אוטומט בלבד. לפי דף התפקיד צריך רישיון ידני (רשמי, 23.11.2025).' : 'עוד אין לך רישיון. לפי דף התפקיד צריך רישיון נהיגה ידני (רשמי, 23.11.2025).',
      'לא נמצא מקור שאומר מתי בדיוק הרישיון חייב להיות ביד. כדאי לשאול את מיט״ב.',
    ],
  }),
  beep: () => ({
    headline: 'נוּפית בריצת הביפים',
    detail: ['שלוש פסילות. יצאת מהגיבוש לפני שהגעת לאתר (עדות, מרץ 2025: בפסילה השלישית יוצאים).', KEEP],
  }),
  quit: () => ({
    headline: 'פרשת מהגיבוש',
    detail: ['המגבש שאל אם לא עדיף ללכת הביתה, והפעם אמרת כן. לפי משתתף ממרץ 2025, הסגל מנסה לשכנע לפרוש. זה חלק מהמיון.', KEEP],
  }),
};

async function results(game) {
  const { ui, state } = game;
  const early = state.out ? EARLY[state.out](state) : null;
  await ui.interlude(state.out === 'licence' ? 'דקה אחר כך…' : early ? 'באותו ערב…' : 'עובר זמן. כמה? לא נמצא מקור.', 2000);
  atHome(game, early ? 'night' : 'day', 'בבית', early ? 20 * 60 : 16 * 60 + 20);
  if (state.out !== 'licence') await phone(game, 'יש הודעה');

  if (state.out !== 'licence') unlock('nayad-done');
  if (early) {
    saveResults('nayad', { outcome: state.out, passed: false });
    const buttons = [...MENU];
    if (state.out === 'licence') buttons.unshift({ id: 'manual', label: 'לחזור עם רישיון ידני' });
    const choice = await answerPhone(ui, {
      from: 'מיונים · הודעה של המשחק',
      time: 'היום',
      headline: early.headline,
      detail: early.detail,
      note: 'הגיבוש הזה תואר על ידי משתתף אחד, מרץ 2025. במועד אחר זה יכול להיות אחרת.',
      buttons,
    });
    if (choice === 'manual') {
      await ui.interlude('כמה חודשים אחר כך, אחרי טסט על רכב ידני…', 1800);
      state.out = null;
      state.licence = await candidateCard(game, { profile: loadResults('tzav-rishon')?.profile ?? 82, again: true });
      if (state.licence !== 'manual') state.out = 'licence';
      game.save('invite');
      game.jumpTo(state.out ? 'results' : 'arrive');
      return;
    }
    leave(choice);
    await new Promise(() => {});
    return;
  }

  const g = grade(state);
  state.total = g.total;
  const mountain = g.passed && state.interview.hermon;
  const outcome = !g.passed ? 'unfit' : mountain ? 'mountain' : 'placed';
  if (state.bench.back === 7 && state.bench.built === 8) unlock('nayad-bench');
  if (g.passed) unlock('nayad-placed');
  saveResults('nayad', { outcome, passed: g.passed, total: g.total });
  const lines = [...Object.entries(g.parts).map(([id, v]) => [PART_NAMES[id], `${Math.round(v)} מתוך ${RULES.weights[id]}`]), ['סך הכול', `${g.total} מתוך 100`]];
  const detail = [];
  if (g.passed) {
    detail.push(
      mountain
        ? 'אותו גיבוש, שיבוץ אחר: יחידת ניוד ההרים בחרמון (רשמי, 19.02.2026: הדרך אליה מתחילה בגיבוש הזה).'
        : 'גיוס לבא״ח צנחנים, ואחרי כחצי שנה עולים ליחידה (רשמי, 02.12.2026).',
      g.lost[0] ? `מה כדאי לשפר: ${g.lost[0].why}` : 'אין נקודה חלשה שבולטת.',
    );
  } else {
    detail.push(`הסיבה המרכזית: ${g.lost[0].why}`);
    if (g.lost[1]) detail.push(`וגם: ${g.lost[1].why}`);
    if (g.techLow && g.total >= RULES.pass) detail.push('הציון הכללי הספיק, אבל ב"ידיים" צריך לפחות חצי מהנקודות (של המשחק).');
    detail.push(KEEP);
  }
  if (state.sim) detail.push('מצב סימולציה: בדפי התפקיד הרשמיים כתוב "גברים".');
  if (state.demo) detail.push(`הדגמה: עם פרופיל ${state.demo} לא היה מגיע זימון.`);
  if (g.passed) {
    if (mountain) await fact(game, 'hermon');
    else await fact(game, 'license');
    await fact(game, 'sign');
  }
  const choice = await answerPhone(ui, {
    from: 'מיונים · הודעה של המשחק',
    time: 'היום',
    headline: T(!g.passed ? 'סיימת את הגיבוש, ולא התקבלת' : mountain ? 'התקבלת לניוד ההרים בחרמון' : 'התקבלת ליחידת הניוד 444'),
    detail,
    lines,
    note: `עוברים ב־${RULES.pass} נקודות, עם לפחות חצי ב"ידיים". הניקוד, קו המעבר והנוסח הם של המשחק. במציאות לא נמצא מקור לאחוז המעבר, למשקלות או לזמן ההמתנה.`,
    buttons: g.passed ? [{ id: 'drive', label: 'כמה חודשים אחרי: נהיגה ◂' }, ...MENU] : MENU,
  });
  if (choice === 'drive') {
    game.save('results');
    return;
  }
  leave(choice);
  await new Promise(() => {});
}

async function drive(game) {
  const { ui, state } = game;
  await ui.interlude('כמה חודשים אחרי…', 1500);
  const r = await duneDrive(game, { mountain: Boolean(state.interview?.hermon) });
  const choice = await answerPhone(ui, {
    from: 'סוף המסלול במשחק',
    time: 'כמה חודשים אחרי',
    headline: r.skipped ? 'דילגת על הנהיגה' : r.together ? 'כל השיירה הגיעה' : 'הגעת, והשיירה מאחור',
    detail: ['זה היה מההכשרה, לא מהגיבוש. בגיבוש עצמו לא מוזכרת נהיגה (עדות, מרץ 2025).', '"דרום־צפון": שבועיים של נסיעה מפארן עד רמת הגולן (רשמי, 02.12.2026).'],
    note: 'השביל, הקשר והמדורה הם של המשחק. זה לא מסלול אמיתי.',
    buttons: MENU,
  });
  leave(choice);
  await new Promise(() => {});
}

const steps = { invite, arrive, beep, sheets, sandbags: sacks, stretcher, talk, wheel, crawl: under, classroom, bench, interview, results, drive };
export const HANDLERS = Object.fromEntries(
  Object.entries(steps).map(([name, run]) => [
    name,
    async (game) => {
      devFill(game);
      game.state.team ??= newTeam();
      setWho(game.state.who);
      // Away from home the bedroom must not show between two screens.
      document.body.classList.toggle('ny-away', name !== 'invite' && name !== 'results');
      await run(game);
    },
  ]),
);
