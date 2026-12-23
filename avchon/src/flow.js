import { HOME_SPOTS, groundTarget, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  gendered,
  MORE_FACTS,
  PREP,
  OFFICER,
  LECTURE,
  LECTURE_QUESTION,
  TROUBLE,
  SHIRA,
  MY_INTERVIEW,
  FIRST_PASS,
  BAG,
  GUARD,
  TAMAR,
  TOPIC_CARDS,
  topicCard,
  NEED_TOPICS,
  PASS_TOPICS,
  VERDICT_TEXT,
  EXAM,
  EDEN,
  DOOR,
  buildStory,
} from './content.js';
import { rolesScreen, sourceCard, placeScreen, videoCall, secrecyForm, calendarWait, packBag, planScreen, buildSort, sortScreen, buildReasons, judgeScreen, quietCall } from './screens.js';
import { runSimulation, roomTalk } from './simulation.js';
import { shuffle } from './ui.js';

// The screening of the psychotechnic array (report of 23.12.2026):
//   invite (the message and the three arrays) → room (getting ready for the call) → lecture (the talk and the promise of
//   confidentiality) → myinterview (they ask you) → waiting (the calendar, a waiver, the first answer) → arrival (the bag,
//   Dori camp) → plan (the order of the subjects) → simulation (you ask "ליאור") → sort (fact, guess, prejudice) → judge
//   (fit for combat, and why) → debrief (the soldier steps out of the role) → answer (the message; a preparation course on
//   the borderline) → door (the first real candidate) → results.

export const STEPS = ['invite', 'room', 'lecture', 'myinterview', 'waiting', 'arrival', 'plan', 'simulation', 'sort', 'judge', 'debrief', 'answer', 'door', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const pct = (v) => `${Math.round(v * 100)}%`;
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];
const dev = (text) => {
  if (import.meta.env.DEV) window.__testAnswer = text;
};
/** A text in the gender the player chose. */
const g = (game, text) => gendered(text, game.state.who);

/** Dev only: ?step=simulation&twist=far&who=m. Read here, before the shell cleans the address. */
const devParams = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;

/** Dev only (?step=…): fill what the skipped steps would have set, with a good day. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const variant = { job: 'store', friend: 'fight', twist: devParams.get('twist') === 'far' ? 'far' : 'ball' };
  const story = buildStory(variant);
  const opened = ['fun', 'friends', 'school', 'work', 'home'];
  const fill = {
    who: devParams.get('who') === 'm' ? 'm' : 'f',
    demo: null,
    missed: [],
    place: 'desk',
    first: { score: 0.95, contradiction: null, people: 2, trouble: 0 },
    bag: ['callup', 'id', 'food', 'drink'],
    rattled: 0,
    plan: ['fun', 'friends', 'school', 'work', 'home', 'army'],
    variant,
    sim: {
      good: true,
      opened,
      touched: opened,
      facts: opened.map((id) => ({ id, text: story.topics[id].fact })),
      kinds: { open: 9, quiet: 1 },
      judged: 0,
      contra: null,
      quiets: 1,
      over: 'time',
      lines: opened.flatMap((id) => [{ topic: id, kind: 'open', q: story.topics[id].open, a: story.topics[id].surface }, { topic: id, kind: 'open', q: story.topics[id].follow, a: story.topics[id].reveal }]),
      hello: 'warm',
    },
    sort: { right: 5, total: 6, missed: [] },
    judge: { verdict: 'clarify', good: true, bad: null, fixed: false, lied: false, heard: 3 },
  };
  for (const [key, value] of Object.entries(fill)) if (game.state[key] === undefined) game.state[key] = value;
}

function atHome(game, time, label, minutes) {
  game.sky.setTime(time);
  game.world.setOutside(time);
  game.player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

/** Why you would not be invited in reality, from the earlier stages of the game (or null). */
function underThreshold(state) {
  const tzav = loadResults('tzav-rishon');
  const maa = loadResults('yom-hamaa')?.scores;
  const out = [];
  if (tzav?.profile != null && tzav.profile < 25) out.push(`פרופיל ${tzav.profile} (צריך 25)`);
  if (tzav?.dapar != null && tzav.dapar < 60) out.push(`דפ״ר ${tzav.dapar} (צריך 60)`);
  if (tzav?.hebrew != null && tzav.hebrew < 8) out.push(`עברית ${tzav.hebrew} (צריך 8)`);
  if (state.who === 'f' && maa) {
    for (const [id, name] of [['maturity', 'בגרות ובשלות'], ['effort', 'השקעה והתמדה'], ['attention', 'קשב'], ['organize', 'ניהול וארגון'], ['info', 'עיבוד מידע']]) {
      if (maa[id] != null && maa[id] < 3) out.push(`${name} ${maa[id]} (צריך 3)`);
    }
  }
  return out.length ? out.slice(0, 3).join(', ') : null;
}

// ---------- The message ----------

async function invite(game) {
  const { ui, state } = game;
  atHome(game, 'night', 'בבית', 20 * 60 + 10);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'מי אני במשחק?', ['אני בת', 'אני בן, לא מיועד ללחימה', 'אני בן, מיועד ללחימה']);
  state.who = who === 0 ? 'f' : 'm';
  if (who === 2) {
    state.demo = 'combat';
    await ui.talk('אני', 'לפי דף התפקיד (רשמי, 07.2025), המערך פתוח לגברים שאינם מיועדים ללחימה. במציאות לא הייתי מוזמן. במשחק ממשיכים, כהדגמה.');
  }
  await phone(game);
  await smsPanel(ui, {
    from: 'מיונים · המערך הפסיכוטכני',
    time: 'היום · 20:10',
    text: [
      'שלום, הוזמנת למיון למערך הפסיכוטכני: האנשים שמראיינים ובוחנים בצו הראשון.',
      'השלב הראשון מחר ב־09:00, בזום: הרצאה, ואחריה ריאיון אישי. הנוכחות בהרצאה חובה.',
      '(נוסח ההודעה של המשחק. מבנה השלב רשמי, 06.2025)',
    ],
    label: 'לפתוח את הקישור',
  });
  state.read ??= [];
  for (;;) {
    const id = await rolesScreen(game, state.read);
    if (id === 'psy') break;
    if (!state.read.includes(id)) state.read.push(id);
    if (id === 'gahalat') await sourceCard(game, 'gahalat', { eyebrow: 'כרטיס מידע', button: 'חזרה לשלושת המערכים' });
    else if ((await sourceCard(game, 'casualty', { eyebrow: 'כרטיס מידע', button: 'חזרה לשלושת המערכים', extra: 'להקשיב לשיחה אחת (של המשחק)' })) === 'extra') state.called = await quietCall(game, state.who);
  }
  await sourceCard(game, 'threshold');
  const low = underThreshold(state);
  if (low) {
    state.demo ??= 'data';
    await ui.talk('אני', g(game, `לפי הנתונים שלי מהשלבים הקודמים במשחק: ${low}. במציאות כנראה לא הייתי {מוזמן|מוזמנת}. במשחק ממשיכים, כהדגמה.`));
  }
  game.save('invite');
}

// ---------- Getting the room ready ----------

async function room(game) {
  const { ui, world, state } = game;
  await ui.interlude('למחרת, עשרים לתשע בבוקר…', 1300);
  atHome(game, 'day', 'יום המיון', 8 * 60 + 40);
  world.resetPrep?.();
  if (!game.avDoor) {
    game.avDoor = game.hitbox(HOME_SPOTS.door.x, 1.1, HOME_SPOTS.door.z - 0.1, 1.2, 2.1, 0.4, {
      id: 'av-door',
      label: 'לסגור את הדלת',
      range: 3.2,
      enabled: () => game.pending.has('av-door'),
      priority: () => game.pending.has('av-door'),
      onInteract: () => game.trigger('av-door'),
    });
  }
  const spots = { drawer: HOME_SPOTS.drawer, window: HOME_SPOTS.window, 'av-door': HOME_SPOTS.door };
  const done = new Set();
  const refresh = () => {
    const left = PREP.filter((p) => !done.has(p.id));
    ui.setObjective(`להכין את החדר לזום (${done.size}/${PREP.length})`, left.map((p) => p.objective).join(' · ') || 'אפשר לשבת ליד המחשב');
    game.setTarget(() => (left[0] ? groundTarget(spots[left[0].id], 1.4) : null));
  };
  refresh();
  const all = Promise.all(
    PREP.map((item) =>
      game.waitInteract(item.id).then(() => {
        done.add(item.id);
        ui.toast(item.line);
        fx.click();
        if (item.id !== 'av-door') world.prep(item.id);
        refresh();
      }),
    ),
  );
  await Promise.race([all, game.waitInteract('chair-early')]);
  const early = done.size < PREP.length;
  for (const key of ['chair-early', ...PREP.map((p) => p.id)]) game.pending.delete(key);
  state.missed = PREP.filter((p) => !done.has(p.id)).map((p) => p.id);
  state.prepared = done.size;
  if (early) ui.toast('ישבת לפני שהחדר מוכן', 2000);
  const seat = sitAtDesk(game);
  if (early) game.trigger('chair');
  await seat;
  state.place = await placeScreen(game);
  game.save('room');
}

// ---------- The lecture and the promise ----------

const PEOPLE = [['נ', 200], ['א', 28], ['ש', 150], ['מ', 330], ['ד', 262], ['ר', 96]];

async function lecture(game) {
  const { ui, state } = game;
  ui.setObjective('הרצאה בזום', 'הנוכחות חובה');
  game.setClock('יום המיון', 9 * 60);
  const missed = state.missed ?? [];
  await videoCall(game, { person: OFFICER, title: 'lecture', others: PEOPLE, me: g(game, '{אתה|את}') }, async (call) => {
    await call.say(LECTURE[0], { pose: 'listen' });
    if (state.place !== 'desk') await call.trouble(TROUBLE[state.place]);
    await call.say(LECTURE[1]);
    if (missed.includes('window')) await call.trouble(TROUBLE.window);
    await call.say(LECTURE[2], { pose: 'smile' });
    const order = shuffle(LECTURE_QUESTION.choices);
    dev(LECTURE_QUESTION.choices.find((c) => c.ok).text);
    const k = await call.ask(LECTURE_QUESTION.q, order.map((c) => c.text));
    dev(null);
    state.awake = order[k].ok;
    await call.say(order[k].ok ? LECTURE_QUESTION.good : LECTURE_QUESTION.bad, { pose: order[k].ok ? 'smile' : 'neutral', next: 'לטופס ◂' });
  });
  state.askedSecrecy = await secrecyForm(game, 'חתימה');
  game.save('lecture');
}

// ---------- They ask you ----------

async function myinterview(game) {
  const { ui, state } = game;
  ui.setObjective('הריאיון האישי שלך', 'בזום, באותו יום');
  game.setClock('יום המיון', 11 * 60 + 30);
  const missed = state.missed ?? [];
  let trouble = 0;
  state.first = await videoCall(game, { person: SHIRA, title: 'interview', me: g(game, '{אתה|את}') }, async (call) => {
    await call.say(g(game, MY_INTERVIEW.hello));
    const scores = [];
    let people = 0;
    let tag = null;
    for (const [i, item] of MY_INTERVIEW.questions.entries()) {
      const order = shuffle(item.choices.map((c, k) => ({ ...c, k })));
      dev(g(game, item.choices[0].text));
      const answer = order[await call.ask(g(game, item.q), order.map((c) => g(game, c.text)))];
      dev(null);
      scores.push(answer.score);
      people += answer.people ?? 0;
      if (answer.tag) tag = answer.tag;
      await call.say(g(game, item.react[answer.k]), { pose: answer.score > 0.4 ? 'listen' : 'neutral' });
      const event = i === 0 && missed.includes('av-door') ? 'av-door' : i === 1 && missed.includes('drawer') ? 'drawer' : i === 2 && state.place !== 'desk' ? state.place : null;
      if (event) {
        trouble++;
        await call.trouble(TROUBLE[event], 1);
      }
    }
    // The first question about sad stories again, in other words.
    const { again } = MY_INTERVIEW;
    const order = shuffle(again.choices);
    dev(g(game, again.choices.find((c) => c.tag === tag).text));
    const second = order[await call.ask(again.q, order.map((c) => g(game, c.text)))];
    dev(null);
    let contradiction = null;
    if (second.tag === tag) {
      scores.push(1);
      await call.say(again.same, { pose: 'smile' });
    } else {
      const fix = shuffle(again.fix);
      dev(g(game, again.fix[0].text));
      const q = g(game, `קודם אמרת ${again.said[tag]}. ועכשיו ${again.now[second.tag]}. {עזור|עזרי} לי להבין?`);
      contradiction = fix[await call.ask(q, fix.map((c) => g(game, c.text)))].id;
      dev(null);
      scores.push(contradiction === 'honest' ? 0.8 : 0);
      await call.say(contradiction === 'honest' ? again.honest : again.deny, { pose: contradiction === 'honest' ? 'smile' : 'neutral' });
      await call.say(`(${again.mirror})`);
    }
    await call.say(MY_INTERVIEW.bye, { pose: 'smile', next: 'לסגור את המחשב' });
    return { score: Math.max(0, mean(scores) - trouble * 0.05), contradiction, people, trouble };
  });
  leaveDesk(game);
  await sourceCard(game, 'stageA');
  game.save('myinterview');
}

const firstPassed = (f) => f.contradiction !== 'deny' && f.people > 0 && f.score >= FIRST_PASS;

function endAt(game, stage) {
  game.state.stage = stage;
  game.save('door'); // a refresh goes on from here to the results
  game.jumpTo('results');
}

// ---------- The calendar ----------

async function waiting(game) {
  const { ui, state } = game;
  atHome(game, 'day', 'בבית', 16 * 60 + 5);
  ui.setObjective('מחכים לתשובה', 'עד כשלושה שבועות של ימי עבודה (רשמי)');
  const day = oneOf([8, 9, 10, 11, 14, 15, 16, 17, 18]);
  const how = await calendarWait(game, { title: 'התשובה של השלב הראשון', day, who: state.who });
  if (how === 'waiver') {
    await sourceCard(game, 'waiting');
    return endAt(game, 'waiver');
  }
  await phone(game, 'הודעה מהמיונים');
  const passed = firstPassed(state.first);
  await smsPanel(ui, {
    from: 'מיונים · המערך הפסיכוטכני',
    time: '16:05',
    text: passed
      ? ['עברת את השלב הראשון.', 'היום השני: סימולציה, במחנה דורי בתל השומר. להביא זימון, תעודה מזהה בתוקף, אוכל ושתייה.', '(נוסח ההודעה של המשחק. המקום והציוד רשמיים, 06.2025)']
      : ['תודה על ההשתתפות בשלב הראשון.', 'הפעם לא נמשיך איתך לשלב השני.', '(נוסח ההודעה של המשחק)'],
  });
  await sourceCard(game, 'waiting');
  if (!passed) return endAt(game, 'first');
  game.save('waiting');
}

// ---------- The bag and Dori camp ----------

async function arrival(game) {
  const { ui, state } = game;
  await ui.interlude('ערב לפני היום השני…', 1200);
  atHome(game, 'night', 'ערב לפני', 21 * 60 + 15);
  state.bag = await packBag(game, BAG, 'ארבעה דברים כתובים בהודעה. לחיצה מכניסה לתיק, ולחיצה נוספת מוציאה.');
  const bag = new Set(state.bag);
  await ui.interlude('בוקר. נוסעים לתל השומר…', 1300);
  atHome(game, 'day', 'היום השני', 7 * 60 + 10);
  await leaveHome(game);
  game.setClock('היום השני', 8 * 60 + 25);
  const forgot = [!bag.has('callup') && 'את הזימון', !bag.has('id') && 'את התעודה'].filter(Boolean);
  const hungry = !bag.has('food') || !bag.has('drink');
  state.rattled = forgot.length * 3 + (hungry ? 2 : 0);
  await roomScene(game, { place: 'מחנה דורי, תל השומר · 08:25', bg: 'kh-entrance', who: { ...GUARD } }, async (api) => {
    if (forgot.length) {
      await api.ask('בוקר טוב. זימון ותעודה מזהה, בבקשה.', [`אוי. שכחתי ${forgot.join(' ו')}`]);
      await api.say(g(game, '{תעמוד|תעמדי} רגע בצד, אני מברר. (מה קורה במציאות למי ששוכח, לא מצאנו כתוב.)'));
    } else {
      await api.ask('בוקר טוב. זימון ותעודה מזהה, בבקשה.', ['הנה הזימון, והנה התעודה']);
      await api.say('תודה. מבנה המיונים, ישר ואז ימינה. בהצלחה.');
    }
    api.setScene(`מסדרון המיונים · ${forgot.length ? '09:20' : '08:40'}`, { ...TAMAR }, 'kh-corridor');
    if (hungry) await api.say(!bag.has('food') ? 'יום ארוך היום. הבאת אוכל? לא? יש ברזייה, ויש סבלנות.' : 'יום ארוך היום. הבאת מים? לא? יש ברזייה בסוף המסדרון.');
    if (bag.has('list')) await api.say('ומה הדף הזה? 40 שאלות מוכנות? הוא נשאר בתיק. בחדר מקשיבים, לא מקריאים.');
    else if (bag.has('book')) await api.say('״לקרוא שפת גוף״? נחמד. הספר נשאר בתיק. בחדר מסתכלים על בן אדם.');
    await api.ask('היום לא שואלים אותך. היום השאלות שלך.', ['מתחלפים בכיסאות']);
  });
  await sourceCard(game, 'dayTwo');
  game.save('arrival');
}

// ---------- ★ The plan ----------

async function plan(game) {
  const { ui, state } = game;
  ui.setObjective('מתכננים את הריאיון', 'באיזה נושא פותחים?');
  game.setClock('היום השני', 10 * 60 + 40);
  await sourceCard(game, 'known', { eyebrow: 'לפני שנכנסים לחדר', button: 'הבנתי. לתכנון' });
  state.plan = await planScreen(game);
  if ((await sourceCard(game, 'order', { eyebrow: 'רגע לפני', button: 'התוכנית שלי נשארת', extra: 'לשנות את התוכנית' })) === 'extra') state.plan = await planScreen(game, state.plan);
  // Small changes in his story, so that the second time is not the same talk.
  state.variant ??= { job: oneOf(['store', 'bakery']), friend: oneOf(['fight', 'help']), twist: oneOf(['ball', 'far']) };
  game.save('plan');
}

// ---------- ★ The simulation ----------

async function simulation(game) {
  const { ui, state } = game;
  ui.setObjective('הסימולציה', 'עכשיו השאלות שלך');
  game.setClock('היום השני', 11 * 60 + 10);
  const story = buildStory(state.variant);
  const sim = await runSimulation(game, { story, plan: state.plan, rattled: state.rattled ?? 0, who: state.who });
  sim.touched = [...new Set([...sim.opened, ...sim.lines.filter((l) => l.kind === 'open').map((l) => l.topic)])];
  state.sim = sim;
  if (sim.good && sim.contra === 'gentle' && sim.judged === 0) unlock('avchon-gentle');
  game.save('simulation');
  if (!sim.good) {
    state.stage = 'sim';
    game.save('judge');
    game.jumpTo('debrief');
  }
}

// ---------- ★ Fact, guess, prejudice; and the assessment ----------

async function sort(game) {
  const { ui, state } = game;
  ui.setObjective('ממיינים את מה ששמעת', 'עובדה, השערה או דעה קדומה');
  game.setClock('היום השני', 11 * 60 + 50);
  state.sort = await sortScreen(game, buildSort(state.sim, buildStory(state.variant)), state.sim);
  await sourceCard(game, 'bias');
  game.save('sort');
}

async function judge(game) {
  const { ui, state } = game;
  ui.setObjective('ההערכה שלך', 'ועל מה היא נשענת');
  const out = await judgeScreen(game, buildReasons(state.sim), state.sim, state.who);
  state.judge = { verdict: out.verdict, good: out.good, bad: out.bad && { text: out.bad.text, why: out.bad.why, kind: out.bad.kind }, fixed: out.fixed, lied: out.lied, heard: out.reasons.filter((r) => r.kind === 'fact').length };
  if (!out.good) state.stage = 'judge';
  game.save('judge');
}

// ---------- The soldier steps out of the role ----------

/** Two sentences: what worked, and what to try next time. Both come from what really happened. */
function feedback(state) {
  const { sim } = state;
  const { contradiction } = buildStory(state.variant);
  const hurt = sim.lines.find((l) => l.kind === 'judge' || l.kind === 'accuse');
  const good =
    sim.contra === 'gentle'
      ? `כששאלת על ${contradiction.short}, אמרת מה שמעת וביקשת עזרה להבין. לא האשמת. שם רציתי לספר.`
      : sim.quiets > 0
        ? 'השתיקה שלך עבדה. ישבת ולא מיהרת, ואני רציתי למלא אותה.'
        : (sim.kinds.open ?? 0) >= 4
          ? 'שאלת שאלות שאי אפשר לענות עליהן ״כן״ או ״לא״. זה עשה את ההבדל.'
          : 'נשארת בחדר גם כשהיה לא נעים. זה לא מובן מאליו.';
  const missing = TOPIC_CARDS.filter((t) => !sim.opened.includes(t.id));
  const better = state.judge?.bad
    ? `ובהערכה כתבת ״${state.judge.bad.text}״. את זה לא אמרתי.`
    : hurt
      ? `כששאלת ״${hurt.q}״, נסגרתי. {תחשוב|תחשבי} מה רצית לברר, {ותשאל|ותשאלי} רק את זה.`
      : (sim.kinds.closed ?? 0) >= 3
        ? 'היו הרבה שאלות של כן ולא. אז עניתי כן ולא.'
        : state.plan[0] === 'home'
          ? 'פתחת ישר במשפחה. באותו רגע עוד לא ידעתי איך קוראים לך.'
          : !sim.contra && [contradiction.a, contradiction.b].every((id) => sim.touched.includes(id))
            ? `אמרתי שני דברים שלא מסתדרים, על ${contradiction.short}. בפעם הבאה {תעצור|תעצרי} שם רגע.`
            : missing.length
              ? `לא הגענו לנושא ״${topicCard(missing[0].id).label}״. זה בסדר, רק צריך להגיד את זה בהערכה.`
              : 'אין לי הרבה להוסיף. בפעם הבאה אהיה קשה יותר.';
  return [good, better].map((t) => gendered(t, state.who));
}

async function debrief(game) {
  const { ui, state } = game;
  ui.setObjective('רגע אחרי', 'ליאור הוא לא ליאור');
  const [good, better] = feedback(state);
  await roomTalk(game, { look: 'lior', name: 'יובל · המש״ק ששיחק את ליאור', sign: 'משוב אחרי הסימולציה: המצאה של המשחק. לא מצאנו מקור על משוב במיון האמיתי', pose: 'smile' }, async (r) => {
    await r.say('היי. עכשיו בתור עצמי: אני יובל. אין לי אח לוחם, ואני גרוע בכדוריד.', { energy: 0.8 });
    await r.next();
    r.figure.pose('open');
    await r.say(good, { energy: 0.75 });
    await r.next();
    r.figure.pose('listen');
    await r.say(better, { energy: 0.65 });
    await r.next('תודה, יובל');
  });
  game.save('debrief');
}

// ---------- The answer ----------

async function answer(game) {
  const { ui, state } = game;
  await ui.interlude('עוברים כמעט שלושה שבועות…', 1500);
  atHome(game, 'day', 'בבית', 15 * 60 + 40);
  await phone(game, 'התשובה הסופית');
  const borderline = !state.stage && state.sim.opened.length < PASS_TOPICS;
  await smsPanel(ui, {
    from: 'מיונים · המערך הפסיכוטכני',
    time: '15:40',
    text: [
      state.stage ? 'תודה שהשתתפת במיון. הפעם לא נמצאת {מתאים|מתאימה} למערך.' : borderline ? 'הוזמנת למכינה של המערך: שלושה ימים בתל השומר, 09:00 עד 16:00. בסופה מבחן.' : 'נמצאת {מתאים|מתאימה} למערך הפסיכוטכני. מועד הגיוס יישלח בנפרד.',
      '(נוסח ההודעה של המשחק)',
    ].map((t) => g(game, t)),
  });
  if (state.stage) return endAt(game, state.stage);
  if (borderline) {
    await sourceCard(game, 'course');
    await ui.interlude('שלושה ימים של התנסות, ואז המבחן…', 1600);
    const order = shuffle(EXAM.choices);
    dev(EXAM.choices.find((c) => c.ok).text);
    const ok = await roomScene(game, { place: 'המכינה, יום שלישי · המבחן הסופי (של המשחק)', bg: 'kh-small-room', who: { name: 'המדריכה', title: 'דמות של המשחק', icon: '👩‍🏫' } }, async (api) => {
      const k = await api.ask(EXAM.q, order.map((c) => c.text));
      await api.say(order[k].ok ? EXAM.good : EXAM.bad);
      return order[k].ok;
    });
    dev(null);
    if (!ok) return endAt(game, 'course');
    state.viaCourse = true;
  }
  await sourceCard(game, 'after');
  unlock('avchon-placed');
  game.save('answer');
}

// ---------- The door opens ----------

async function door(game) {
  const { ui, state } = game;
  await ui.interlude('גיוס. טירונות. כחצי שנה של הכשרה…', 1800);
  await ui.interlude('לשכת הגיוס. אותו חדר. הכיסא השני.', 1900);
  game.setClock('לשכת הגיוס', 9 * 60 + 5);
  ui.setObjective('המועמדת הראשונה', 'מה המשפט הראשון שלך?');
  await roomTalk(game, { look: 'eden', room: 'lishka', name: EDEN.name, sign: 'לשכת הגיוס, אותו חדר מהצו הראשון. הסצנה של המשחק', pose: 'guarded', className: 'av-door-scene' }, async (r) => {
    await r.say(DOOR.hello, { energy: 0.35 });
    r.note(EDEN.title);
    const c = DOOR.choices[await r.ask(DOOR.choices.map((x) => g(game, x.text)))];
    state.firstWords = c.id;
    r.figure.pose(c.pose);
    await r.say(c.reply, { energy: c.pose === 'shut' ? 0.25 : 0.6 });
    r.note(g(game, c.after));
    await r.next('להקשיב');
    r.figure.pose('open');
    await r.say(g(game, 'אז… מה {אתה|את} רוצה לדעת?'), { energy: 0.7 });
    r.note('עכשיו השאלות שלך.');
    await r.next('לסיים את השלב ◂');
  });
  game.save('door');
}

// ---------- Results ----------

const OUTCOMES = {
  waiver: { headline: 'ויתרת על המיון', detail: ['זו החלטה לגיטימית. עד שבוע מיום המיון הראשון אפשר לחתום על ויתור (רשמי, 06.2025).', 'השיבוץ ממשיך לפי הנתונים וההעדפות (הסקה של המשחק).'] },
  first: { headline: 'לא המשכת לשלב השני' },
  sim: { headline: 'לא הפעם: הריאיון נעצר' },
  judge: { headline: 'לא הפעם: ההערכה לא נשענה על מה ששמעת' },
  course: { headline: 'לא הפעם: מבחן המכינה', detail: ['היית על הגבול, והמכינה הייתה הזדמנות שנייה. (הקישור בין השניים הוא של המשחק.)', '״בבית הכול בסדר״ ומבט לרצפה הם שתי תשובות. צריך לשמוע את שתיהן.'] },
};

function whyFirst(f) {
  if (f.contradiction === 'deny') return 'נתת שתי תשובות סותרות על אותה שאלה, וכששירה שאלה על זה בעדינות, הכחשת. סתירה זה אנושי. להכחיש אותה זה כבר סיפור אחר.';
  if (!(f.people > 0)) return 'בתשובות שלך לא היה שום עניין באנשים: למה התפקיד, ואיזו שיחה קשה ניהלת. זה תפקיד שכולו אנשים.';
  return `ציון הריאיון של המשחק: ${pct(f.score)}, והסף ${pct(FIRST_PASS)}.${f.trouble ? ' גם ההפרעות בזום הורידו.' : ''}`;
}

async function results(game) {
  const { ui, state } = game;
  atHome(game, 'day', 'בבית', 16 * 60 + 30);
  const { sim } = state;
  const stage = state.stage ?? null;
  const placed = !stage;
  let { headline, detail = [] } = OUTCOMES[stage] ?? {};
  if (stage === 'first') detail = [whyFirst(state.first)];
  else if (stage === 'sim') {
    detail = [
      sim.over === 'left' ? 'שלוש שאלות שיפוטיות, וליאור קם. הריאיון הפך לחקירה.' : `נפתחו ${sim.opened.length} נושאים, וצריך לפחות ${NEED_TOPICS}. לא נאסף מספיק מידע כדי להעריך אותו.`,
      state.plan[0] === 'home' ? 'פתחת בנושא הכי רגיש, לפני שהייתה סיבה לסמוך עליך.' : 'שאלה פתוחה, ואז סבלנות. זה מה שפותח אותו.',
    ];
  } else if (stage === 'judge') detail = [`כתבת: ״${state.judge.bad.text}״. ${state.judge.bad.why}`, state.judge.lied ? 'וכשנשאלת איפה שמעת את זה, אמרת שהוא אמר לך.' : 'התשובה עצמה (כן, לא, או כן עם נקודה לבירור) לא הייתה הבעיה.'];
  else if (placed) {
    headline = state.viaCourse ? 'התקבלת למערך, דרך המכינה' : 'התקבלת למערך הפסיכוטכני';
    detail = [`נפתחו ${sim.opened.length} נושאים, ושלושת הנימוקים שלך היו דברים ששמעת.`, VERDICT_TEXT[state.judge.verdict]];
  }
  if (state.demo) detail = [...detail, g(game, state.demo === 'combat' ? 'הדגמה בלבד: המערך לא פתוח לגברים שמיועדים ללחימה (רשמי).' : 'הדגמה בלבד: לפי הנתונים מהשלבים הקודמים, במציאות כנראה לא היית {מוזמן|מוזמנת}.')];

  saveResults('avchon', { outcome: stage ?? (state.viaCourse ? 'placed-course' : 'placed'), headline, placed, topics: sim?.opened.length ?? null, sort: state.sort?.right ?? null, verdict: state.judge?.verdict ?? null, demo: state.demo ?? null });
  unlock('avchon-done');
  game.save('door'); // a refresh comes back to this screen
  ui.setObjective('סוף המיון', headline);
  fx[placed ? 'done' : 'notify']();

  const lines = [];
  if (state.first && stage !== 'waiver') lines.push(['הריאיון שלך', `${pct(state.first.score)} · סף ${pct(FIRST_PASS)}`]);
  if (sim) {
    lines.push(
      ['נושאים שנפתחו', `${sim.opened.length} מתוך 6`],
      ['שאלות פתוחות', String((sim.kinds.open ?? 0) + (sim.kinds.gentle ?? 0))],
      ['שאלות סגורות', String(sim.kinds.closed ?? 0)],
      ['שאלות שיפוטיות', String(sim.judged)],
      ['שתיקות שעבדו', String(sim.quiets)],
      ['הסתירה שלו', sim.contra === 'gentle' ? 'שאלת בעדינות' : sim.contra === 'accuse' ? 'הטחת בו' : 'לא נשאלה'],
    );
  }
  if (state.sort && stage !== 'sim') lines.push(['עובדה, השערה, דעה קדומה', `${state.sort.right} מתוך ${state.sort.total}`]);
  if (state.judge && stage !== 'sim') lines.push(['נימוקים ששמעת ממנו', `${state.judge.heard} מתוך 3`]);

  let choice;
  do {
    choice = await answerPhone(ui, {
      from: stage === 'waiver' ? 'אני, מול הטלפון' : 'מיונים · המערך הפסיכוטכני',
      time: placed ? 'אחרי כל השלבים' : stage === 'waiver' ? 'אותו שבוע' : 'כמה ימים אחרי',
      headline,
      detail,
      lines,
      note: 'השאלות, הניקוד והספים הם של המשחק, וזה לא טופס ציונים של הצבא. תוכן המיון האמיתי חסוי, והשלב הזה הוא לא הכנה אליו.',
      buttons: [
        { id: 'again', label: 'לנסות שוב' },
        { id: 'others', label: 'עוד דרכים להקשיב', secondary: true },
        { id: 'facts', label: 'עוד עובדות', secondary: true },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    });
    if (choice === 'others') await sourceCard(game, 'others', { eyebrow: 'גם מכאן אפשר' });
    if (choice === 'facts') for (const key of MORE_FACTS) await sourceCard(game, key);
  } while (choice === 'others' || choice === 'facts');
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { invite, room, lecture, myinterview, waiting, arrival, plan, simulation, sort, judge, debrief, answer, door, results };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
