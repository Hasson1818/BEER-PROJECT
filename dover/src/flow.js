import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { SECURITY } from '../../klal-haman/src/content.js';
import { FACTS, WINDOWS, NEWS_ITEMS, DYNAMICS, INTERVIEWER, INTERVIEW, KNOWLEDGE } from './content.js';
import { conference, questionnaire } from './screens.js';

// מיוני דובר צה״ל ("המיון לדוברות ומידע", official page 23.06.2025):
//   invite (pick a window; the SMS with the conference link) → conference (online) → questionnaire (online, alone)
//   → waiting (pass or SMS) → day (the group dynamics, in person) → interview (with a general-knowledge test)
//   → security (the investigation, for those who pass) → results.

export const STEPS = ['invite', 'conference', 'questionnaire', 'waiting', 'day', 'interview', 'security', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

// The game's own pass lines.
const PASS_ONLINE = 0.5;
const PASS_DAY = 0.55;

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית', 19 * 60 + 30);
  await ui.fadeIn();
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  const w = await ui.talk('אני', 'יש שני חלונות מיון בשנה. באיזה אני?', WINDOWS.map((x) => x.label));
  state.window = WINDOWS[w].id;
  game.setClock(WINDOWS[w].clock, 19 * 60 + 30);
  const who = await ui.talk('אני', 'ומה הנתונים שלי?', ['אני בת', 'אני בן, בפרופיל לא קרבי', 'אני בן, בפרופיל קרבי']);
  state.who = ['f', 'm', 'mc'][who];
  if (state.who === 'mc') {
    await ui.talk('אני', 'לפי מה שמצוטט מהדף הרשמי, עיתונאי/ת צבאי/ת לא פתוח למיועדים ללחימה. במציאות לא הייתי מגיע/ה לפה.');
    await ui.talk('אני', '(במשחק אפשר להמשיך, כדי לראות איך המיון נראה.)');
  }
  const tzav = loadResults('tzav-rishon');
  if (tzav?.dapar != null && tzav.dapar < 70) ui.toast(`הדפ״ר שלך מהצו הראשון: ${tzav.dapar}. לפי אתר הכנה צריך 70. במשחק ממשיכים בכל זאת.`, 4200);
  await phone(game);
  await smsPanel(ui, { from: 'מתגייסים · הודעות וזימונים', time: '19:42', text: ['הוזמנת לכנס חשיפה מקוון של מערך הדוברות והמידע.', 'הכנס מתחיל ב־20:00. הקישור יישלח לפני תחילתו.'] });
  game.save('invite');
}

async function conferenceStep(game) {
  const { ui, state } = game;
  await sitAtDesk(game, 'שב/י ליד המחשב, הכנס ב־20:00');
  game.setClock(undefined, 20 * 60);
  await ui.fact(FACTS.online.title, FACTS.online.points);
  state.listened = await conference(game);
  leaveDesk(game);
  game.save('conference');
}

async function questionnaireStep(game) {
  const { ui, state } = game;
  await ui.interlude('למחרת בערב…', 1600);
  game.setClock(undefined, 18 * 60 + 10);
  await phone(game, 'מסרון חדש');
  await smsPanel(ui, { from: 'מתגייסים · הודעות וזימונים', time: '18:10', text: ['קישור לשאלון האישי והמקצועי של מיון הדוברות והמידע.', 'יש למלא במחשב בלבד, ללא עזרה.'] });
  await sitAtDesk(game, 'שב/י ליד המחשב');
  const q = await questionnaire(game);
  state.online = q.score;
  state.peeked = q.peeked;
  leaveDesk(game);
  await ui.talk('אני', 'סידרתי ידיעה כמו עיתונאי/ת אמיתי/ת. או שלא. נראה.');
  game.save('questionnaire');
}

async function waiting(game) {
  const { ui, state, sky, world } = game;
  await ui.interlude('כעבור כמה שבועות…', 1800);
  sky.setTime('day');
  world.setOutside('day');
  game.setClock(undefined, 16 * 60 + 20);
  state.passedOnline = state.online >= PASS_ONLINE;
  await phone(game, 'הודעה ממיט״ב');
  if (!state.passedOnline) {
    await smsPanel(ui, { from: 'מיט״ב · מיונים', time: '16:20', text: ['תודה על השתתפותך במיון לדוברות ומידע.', 'לצערנו לא נמצאת מתאים/ה להמשך המיון.'] });
    game.save('security');
    game.jumpTo?.('results');
    return;
  }
  await smsPanel(ui, { from: 'מתגייסים · הודעות וזימונים', time: '16:20', text: ['זימון ליום מיון פרונטלי, מערך הדוברות והמידע.', 'יום א׳, 08:30. יש להביא תעודה מזהה.'] });
  await ui.fact(FACTS.day.title, FACTS.day.points);
  game.save('waiting');
}

async function day(game) {
  const { ui, state } = game;
  await ui.interlude('יום א׳, 07:10…', 1500);
  await leaveHome(game);
  const result = await roomScene(game, { place: 'יום המיון · כניסה · 08:20', bg: 'kh-entrance', who: { name: 'שומרת', title: 'בכניסה', icon: '💂‍♀️', art: 'kh-guard' } }, async (api) => {
    await api.say('בוקר טוב. תעודה? יום המיון של הדוברות? קומה 2, עקבו אחרי השלטים.');
    api.setScene('קומה 2 · חדר הדינמיקה · 09:00', { name: 'הממיינת', title: 'מערך הדוברות', icon: '🧑‍💼' }, 'kh-interview');
    await api.say(`שישה מתמיינים סביב שולחן. על הלוח: ${NEWS_ITEMS.join(' · ')}.`, '');
    let team = 0;
    let over = 0;
    for (const round of DYNAMICS) {
      const k = await api.ask(round.say, round.choices.map((c) => c.text), round.from);
      team += round.choices[k].team;
      over += round.choices[k].over;
    }
    team /= DYNAMICS.length;
    over /= DYNAMICS.length;
    await api.say('"הזמן נגמר. תודה. מי שמוזמן לריאיון, נקרא בשמו."', 'הממיינת');
    return { team, over };
  });
  // The game's own measure: teamwork, minus taking over.
  state.dynamics = Math.max(0, Math.min(1, result.team - Math.max(0, result.over - 0.5)));
  state.tookOver = result.over > 0.6;
  game.save('day');
}

async function interview(game) {
  const { state } = game;
  const result = await roomScene(game, { place: 'קומה 2 · חדר ריאיון · 11:30', bg: 'kh-interview', who: { ...INTERVIEWER } }, async (api) => {
    await api.say(`שלום, אני ${INTERVIEWER.name}. נדבר קצת, ובסוף יש מבחן ידע קצר, אמריקאי.`);
    const scores = [];
    for (const item of INTERVIEW) {
      const order = shuffle(item.choices);
      const k = await api.ask(item.q, order.map((c) => c.text));
      scores.push(order[k].score);
    }
    await api.say('עכשיו מבחן הידע. שש שאלות, תענה/י מה שאת/ה יודע/ת.');
    let right = 0;
    const qs = shuffle(KNOWLEDGE).slice(0, 6);
    for (const [i, item] of qs.entries()) {
      const order = shuffle(item.choices.map((text, k) => ({ text, k })));
      if (import.meta.env.DEV) window.__testAnswer = item.choices[item.right];
      const k = await api.ask(`שאלה ${i + 1}: ${item.q}`, order.map((c) => c.text));
      if (order[k].k === item.right) right++;
    }
    if (import.meta.env.DEV) window.__testAnswer = null;
    await api.say('תודה. מיט״ב תשלח את התוצאות לכל המתמיינים.');
    return { talk: mean(scores), knowledge: right / qs.length };
  });
  state.talk = result.talk;
  state.knowledge = result.knowledge;
  if (result.knowledge === 1) unlock('dover-knowledge');
  state.dayScore = state.dynamics * 0.35 + state.talk * 0.4 + state.knowledge * 0.25;
  state.passedDay = state.dayScore >= PASS_DAY;
  game.save('interview');
}

async function security(game) {
  const { ui, state } = game;
  if (!state.passedDay) return;
  await ui.interlude('שבועיים אחר כך: מיט״ב שלחה "עברת", וזימון לתחקיר ביטחוני…', 2400);
  state.honest = await roomScene(game, { place: 'חדר קטן · תחקיר ביטחוני · 10:00', bg: 'kh-small-room', who: { name: 'רז', title: 'מתחקר ביטחוני', icon: '🕵️', art: 'kh-raz' } }, async (api) => {
    await api.say('כמה שאלות. אין תשובה נכונה, יש תשובה אמיתית.');
    let ok = 0;
    for (const item of SECURITY) {
      await api.say(`(${item.truth})`, 'מה שאת/ה יודע/ת');
      const k = await api.ask(item.q, item.choices.map((c) => c.text));
      if (item.choices[k].honest) ok++;
    }
    await api.say('תודה. זה לוקח זמן.');
    return ok;
  });
  game.save('security');
}

async function results(game) {
  const { ui, state, sky, world, player } = game;
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('בבית', 17 * 60 + 5);
  let headline;
  let detail;
  let placed = false;
  if (!state.passedOnline) {
    headline = 'לא נמצאת מתאים/ה להמשך מיון הדוברות';
    detail = ['השאלון המקוון לא עבר את הסף (של המשחק).', state.peeked ? 'וגם: "ללא עזרה" זה חלק מהכללים.' : 'טיפ: כותרת טובה אומרת מה קרה, למי ואיפה.'];
  } else if (!state.passedDay) {
    headline = 'לא עברת את יום המיון';
    detail = [state.tookOver ? 'בדינמיקה השתלטת על הקבוצה. במשחק זה מוריד, כמו בטיפ מאתר ההכנה.' : 'הדינמיקה והריאיון לא הגיעו לסף של המשחק.', 'השיבוץ ממשיך לפי שאלון ההעדפות.'];
  } else if ((state.honest ?? 0) < SECURITY.length) {
    headline = 'לא עברת את התחקיר הביטחוני';
    detail = ['במשחק: הסתרת משהו בתחקיר. לא התשובה פסלה, אלא ההסתרה.'];
  } else {
    placed = true;
    headline = 'נמצאת מתאים/ה למערך הדוברות והמידע';
    detail = ['במשחק: שיבוץ כעיתונאי/ת צבאי/ת.', 'מועדי הגיוס למערך לפי הדף הרשמי: אוגוסט, אפריל או דצמבר.'];
  }
  saveResults('dover', { outcome: headline, placed });
  unlock('dover-done');
  if (placed) unlock('dover-placed');
  game.save('results');
  const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
  const choice = await answerPhone(ui, {
    from: placed ? 'מערך הדוברות · מיט״ב' : 'צה״ל · מיונים',
    time: state.passedOnline ? 'אחרי יום המיון · 17:05' : 'כמה שבועות אחרי השאלון · 16:20',
    headline,
    detail,
    lines: [
      ['שאלון מקוון', `${pct(state.online)}${state.peeked ? ' · עם "עזרה"' : ''}`],
      ...(state.passedOnline ? [['דינמיקה', pct(state.dynamics)], ['ריאיון', pct(state.talk)], ['מבחן ידע', pct(state.knowledge)]] : []),
    ],
    note: 'הציונים, ספי המעבר (50% בשאלון, 55% ביום המיון) והשקלול הם של המשחק. הדף הרשמי לא מפרסם איך מחליטים.',
    buttons: [
      { id: 'calc', label: 'למחשבון צה״ל' },
      { id: 'again', label: 'לנסות שוב', secondary: true },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  await ui.fact(FACTS.after.title, FACTS.after.points);
  await ui.fact(FACTS.galatz.title, FACTS.galatz.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, conference: conferenceStep, questionnaire: questionnaireStep, waiting, day, interview, security, results };
