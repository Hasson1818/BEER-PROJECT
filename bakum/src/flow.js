import { SPOTS, ROOM_OF } from './world.js';
import { placeFamilies, placeQueues, setHall } from './team.js';
import { CARDS, STATIONS, STATION_BY_KEY, ASSIGNMENTS, LOCHAMOT_ROUTES, CLOCK, SMS_INVITE, FAREWELL, WAIT_TALKS, NAMES } from './content.js';
import {
  gender,
  chip,
  factCard,
  learnMenu,
  introPanel,
  appPanel,
  sheetPanel,
  stickerPick,
  cameraTask,
  printsTask,
  teethTask,
  computerTask,
  signForm,
  checkScreen,
  hogerCard,
  shoeTask,
  kitbagTask,
  pocketCheck,
  resultsPanel,
} from './tasks.js';
import { smsPanel } from '../../pilot-path/shared/panels.js';
import { beep } from '../../shared/engine/audio.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';

// יום הגיוס, enlistment day (a reconstruction from sources of 2014–2026; the order of the stations is not official):
//   home (the evening before: who, assignment, SMS, the app) → site (the recruitment site in town, farewell, bus)
//   → gate (בקו"ם, deposit, video) → sheet (the barcode sticker sheet) → chain (the stations, in any order)
//   → check (completion check; a missing station sends you back) → quarter (shoes, kitbag, signature)
//   → officer (the assignment; the women's combat waiver) → wait (lunch, pocket check) → bus → results.

export const STEPS = ['home', 'site', 'gate', 'sheet', 'chain', 'check', 'quarter', 'officer', 'wait', 'bus', 'results'];

const OBJECTIVES = {
  home: ['ערב לפני הגיוס', 'בבית'],
  site: ['אתר הגיוס', 'ספורטק, תל אביב'],
  gate: ['הבקו״ם', 'בסיס קליטה ומיון · תל השומר'],
  sheet: ['דף המדבקות', 'הדלפק משמאל לכניסה'],
  chain: ['שרשרת החיול', 'מדבקה בכל תחנה'],
  check: ['בדיקת השלמה', 'הדלפק מימין לכניסה'],
  quarter: ['אפסנאות', 'בסוף המסדרון'],
  officer: ['קצינת המיון', 'בפינת האולם'],
  wait: ['אולם ההמתנה', 'לפני האוטובוס'],
  bus: ['האוטובוס לטירונות', 'ברחוב, מול השער'],
  results: ['סיכום', ''],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const above = (person, extra = 2.3) => () => ({ x: person.position.x, y: person.position.y + extra, z: person.position.z });
const groundTarget = (spot, extra = 2.2) => ({ x: spot.x, y: extra, z: spot.z });
const near = (spot, r) => (p) => Math.hypot(p.x - spot.x, p.z - spot.z) < r;

// ---------- Setup ----------

/** Fills the player's random values (all of them the game's own). In dev, window.__bakumForce overrides them. */
export function initPlayer(state) {
  const force = (import.meta.env.DEV && window.__bakumForce) || {};
  const m = state.who !== 'f';
  state.foot ??= force.foot ?? pick(m ? [41.5, 42.5, 43.5] : [37.5, 38.5, 39.5]);
  state.sizes ??= { shirt: pick(['S', 'M', 'L', 'XL']), pants: pick(m ? ['30', '32', '34'] : ['28', '30', '32']) };
  state.hairLong ??= force.hairLong ?? (m && Math.random() < 0.5);
  state.idNumber ??= `3${digits(8)}`;
  state.personal ??= digits(7);
  state.sheetOrder ??= shuffle(STATIONS.map((s) => s.key));
  state.busy ??= force.busy ?? pick(['teeth', 'prints']);
  state.emergency ??= force.emergency ?? Math.random() < 0.2;
  state.done ??= {};
  state.wrong ??= 0;
  state.returns ??= 0;
  state.minutes ??= CLOCK.site;
  if (!state.details) {
    const errors = force.errors ?? shuffle(['address', 'phone', 'bank']).slice(0, pick([0, 1, 1, 2]));
    const right = {
      name: NAMES[state.who ?? 'm'],
      id: state.idNumber,
      address: 'רחוב התאנה 11, בת ים',
      phone: '054-7712093',
      bank: 'בנק 12 · סניף 634 · חשבון 4471923',
      contact: 'הורה · 052-3318840',
    };
    const wrong = { address: 'רחוב הזית 4, חולון', phone: '054-7721093', bank: 'בנק 12 · סניף 634 · חשבון 4417923' };
    state.details = Object.fromEntries(Object.entries(right).map(([k, v]) => [k, { right: v, shown: errors.includes(k) ? wrong[k] : v }]));
  }
}

/** The assignment from an earlier stage's save, if there is one the game can read. */
function inheritAssignment(who) {
  const all = loadResults() ?? {};
  const found = [];
  const add = (stage, at, a) => at && found.push({ ...a, at, from: stage });
  const lo = all.lochamot;
  if (who === 'f' && lo?.route && LOCHAMOT_ROUTES[lo.route]) add('מסלול לוחמות', lo.finishedAt, { id: lo.route, name: LOCHAMOT_ROUTES[lo.route], combat: true });
  const iw = all['interview-week'];
  if (who === 'm' && iw?.accepted) add('שבוע ראיונות', iw.finishedAt, { id: 'iw', name: iw.accepted, combat: true });
  const md = all.madag;
  if (md?.placed) add('מיון מדא״ג', md.finishedAt, { id: 'madag', name: who === 'f' ? 'מדריכת כושר קרבי' : 'מדריך כושר קרבי', combat: false });
  const tk = all.tikshuv;
  if (tk?.role && /: (.+)$/.test(tk.outcome ?? '')) add('מקצועות המחשב', tk.finishedAt, { id: 'tikshuv', name: tk.outcome.split(': ').pop(), combat: false });
  const kh = all['klal-haman'];
  if (kh?.track) add('מיון כלל חמ״ן', kh.finishedAt, { id: 'haman', name: 'מודיעין (כלל חמ״ן)', combat: false });
  const dv = all.dover;
  if (dv?.placed) add('דובר צה״ל', dv.finishedAt, { id: 'dover', name: 'מערך הדוברות', combat: false });
  return found.sort((a, b) => b.at - a.at)[0] ?? null;
}

// ---------- Helpers ----------

function setTime(game, minutes, label = 'יום הגיוס') {
  game.state.minutes = minutes;
  game.setClock(label, minutes);
}
function addTime(game, minutes) {
  setTime(game, (game.state.minutes ?? CLOCK.site) + minutes);
}

async function talkScene(game, person, fn) {
  const release = game.ui.holdModal();
  game.player.faceTowards(person.position.x, person.position.z, person.position.y + (person.pose.startsWith('sit') ? 1.0 : 1.55));
  game.setTarget(null);
  try {
    return await fn();
  } finally {
    release();
  }
}

async function goTalk(game, person, id, objective, sub = '') {
  game.ui.setObjective(objective, sub);
  game.setTarget(above(person));
  await game.waitInteract(id);
  game.setTarget(null);
}

async function walkTo(game, spot, objective, sub = '', radius = 2.2) {
  game.ui.setObjective(objective, sub);
  game.setTarget(groundTarget(spot));
  await game.waitZone(near(spot, radius));
  game.setTarget(null);
}

/** A black cut with a line of text; `setup` runs while the screen is black (teleports, swapping people). */
async function cut(game, text, ms, setup) {
  const release = game.ui.holdModal();
  await game.ui.fadeOut();
  setup?.();
  const node = document.createElement('div');
  node.className = 'fade-text';
  node.textContent = text;
  document.body.append(node);
  await wait(ms);
  node.remove();
  await game.ui.fadeIn();
  release();
}

const ROOM_LABEL = { 1: 'צילום לחוגר', 2: 'טביעות אצבע', 3: 'צילום שיניים', 4: 'חדר מחשבים', 5: 'דם · חיסונים', 6: 'דיסקיות · מספרה' };

// ---------- At home, the evening before ----------

async function home(game) {
  const { ui, player, sky, state } = game;
  sky.setTime('dusk');
  setTime(game, 20 * 60 + 30, 'ערב לפני');
  player.teleport(SPOTS.homeSpawn.x, SPOTS.homeSpawn.z, Math.PI);
  await ui.fadeIn();
  await introPanel(ui);
  const who = await ui.talk('אני', 'מחר יום הגיוס. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  const g = gender(state);
  initPlayer(state);
  state.minutes = 20 * 60 + 30;

  // The assignment: from an earlier stage's save, or from a short list (the game's own).
  const inherited = inheritAssignment(state.who);
  if (inherited) {
    const k = await ui.talk('אני', `בשלב "${inherited.from}" יצא לי: ${inherited.name}. עם זה אני ${g('מתגייס', 'מתגייסת')}?`, ['כן', 'לבחור שיבוץ אחר']);
    if (k === 0) state.assignment = inherited;
  }
  if (!state.assignment) {
    const list = ASSIGNMENTS[state.who];
    const k = await ui.talk('אני', g('לאן שובצתי? (רשימה קצרה של המשחק)', 'לאן שובצתי? (רשימה קצרה של המשחק)'), list.map((a) => a.name));
    state.assignment = list[k];
  }
  const lone = await ui.talk('אני', 'מי בא איתי מחר לאתר הגיוס?', ['ההורים', g('אף אחד. אני חייל בודד, המשפחה בחו״ל', 'אף אחד. אני חיילת בודדה, המשפחה בחו״ל')]);
  state.lone = lone === 1;

  const smsNote = document.createElement('p');
  smsNote.className = 'bk-note';
  smsNote.append(chip('game'), ' נוסח ההודעה של המשחק. ', chip('gm'), ' בצו הגיוס כתובים התאריך וכתובת מפגש.');
  await smsPanel(ui, { ...SMS_INVITE, extra: smsNote });
  const k = await ui.talk('אני', 'באפליקציה אפשר להצטלם ולעדכן מידות מדים לפני הגיוס. לעדכן עכשיו?', [g('כן, מעדכן מידות', 'כן, מעדכנת מידות'), 'אעשה את זה שם']);
  state.app = k === 0 ? await appPanel(ui, state) : false;
  await factCard(ui, CARDS.app);
  await ui.talk('אני', `(מדדתי את הרגל: ${state.foot}. בדיוק בין מידות.${state.hairLong ? ' וגם השיער שלי די ארוך.' : ''} יאללה, לישון.)`);
  game.save('home');
}

// ---------- The recruitment site in town ----------

async function site(game) {
  const { ui, player, sky, people, state } = game;
  const g = gender(state);
  sky.setTime('day');
  const parentsThere = !state.emergency && !state.lone;
  await cut(game, 'בוקר יום הגיוס · אתר הגיוס בספורטק, תל אביב', 2000, () => {
    setTime(game, CLOCK.site);
    placeFamilies(people, state.emergency);
    people.staff.parent.group.visible = parentsThere;
    people.staff.parent2.group.visible = parentsThere;
    player.teleport(SPOTS.siteSpawn.x, SPOTS.siteSpawn.z, 0);
  });
  await factCard(ui, CARDS.sites);

  if (state.emergency) {
    await factCard(ui, CARDS.emergency, 'גרסת חירום');
    await ui.talk('אמא (בטלפון)', 'לא נתנו לנו להיכנס, אז אנחנו בבית. ' + FAREWELL.ask);
    state.calm = FAREWELL.choices[await ui.talk('אני', 'מה עונים?', FAREWELL.choices.map((c) => c[0]))][1];
    await ui.talk('אמא (בטלפון)', g('תשמור על עצמך. תתקשר כשאפשר.', 'תשמרי על עצמך. תתקשרי כשאפשר.'));
  } else if (state.lone) {
    await ui.talk('אמא (שיחת וידאו מחו״ל)', 'אצלנו עוד לילה, אבל לא יכולנו לישון. ' + FAREWELL.ask);
    state.calm = FAREWELL.choices[await ui.talk('אני', 'מה עונים?', FAREWELL.choices.map((c) => c[0]))][1];
    await ui.talk('אמא (שיחת וידאו מחו״ל)', g('אנחנו כל כך גאים בך. תתקשר כשאפשר.', 'אנחנו כל כך גאות בך. תתקשרי כשאפשר.'));
  } else {
    const parent = people.staff.parent;
    await goTalk(game, parent, 'parent', 'להיפרד מההורים', 'הם מחכים ליד הספסלים');
    await talkScene(game, parent, async () => {
      await ui.talk(parent.name, FAREWELL.ask);
      state.calm = FAREWELL.choices[await ui.talk('אני', 'מה עונים?', FAREWELL.choices.map((c) => c[0]))][1];
      await ui.talk(people.staff.parent2.name, state.calm >= 1 ? 'יופי. אנחנו כאן.' : g('בסדר, בסדר. לך, נדבר בערב.', 'בסדר, בסדר. לכי, נדבר בערב.'));
    });
  }

  const soldier = people.staff.siteSoldier;
  await goTalk(game, soldier, 'siteSoldier', 'להירשם אצל החיילת עם הרשימה', 'ליד השולחן מול האוטובוסים');
  await talkScene(game, soldier, async () => {
    await ui.talk(soldier.name, `בוקר טוב. שם? ${NAMES[state.who]}… יש. ${g('אתה', 'את')} באוטובוס 3, האמצעי. יוצאים עוד רגע.`);
  });
  await walkTo(game, SPOTS.siteBusDoor, 'לעלות לאוטובוס 3', 'הדלת בצד הקרוב', 2.0);
  game.save('site');
}

// ---------- The gate of בקו"ם ----------

async function gate(game) {
  const { ui, player, people, world, state } = game;
  const g = gender(state);
  await cut(game, 'האוטובוס נוסע לתל השומר…', 2000, () => {
    setTime(game, CLOCK.gate);
    world.setStreetBus(['בקו״ם', '']);
    player.teleport(SPOTS.arrive.x + 2, SPOTS.arrive.z - 1.5, 0);
  });
  await walkTo(game, SPOTS.gate, 'לשער הבקו״ם', 'השלט: בסיס קליטה ומיון', 3.2);
  const guard = people.staff.guard;
  await talkScene(game, guard, async () => {
    await ui.talk(guard.name, `מתגייסים? ${g('תיכנס', 'תיכנסי')} ישר לרחבה. המפקד ליד השולחן יכוון אתכם.`);
  });
  await factCard(ui, CARDS.where);

  const deposit = people.staff.deposit;
  await goTalk(game, deposit, 'deposit', 'הפקדת חפצים', 'המפקד ליד השולחן בצד שמאל של הרחבה');
  await talkScene(game, deposit, async () => {
    await ui.talk(deposit.name, 'בוקר טוב. תיקים גדולים כאן, מקבלים אותם בסוף. רק מה שצריך נשאר איתך.');
    const k = await ui.talk(deposit.name, 'את הטלפון שמים בתיק או שהוא נשאר איתך? (לא ידוע אם מפקידים היום. ב־2014: כן)', [g('מפקיד אותו בתיק', 'מפקידה אותו בתיק'), 'נשאר איתי']);
    state.phoneKept = k === 1;
    await ui.talk(deposit.name, k === 0 ? g('מצוין. יש מספר על התיק, אל תאבד את הפתק.', 'מצוין. יש מספר על התיק, אל תאבדי את הפתק.') : 'בסדר. רק שלא יפריע בתחנות.');
  });
  await factCard(ui, CARDS.gate);
  addTime(game, 10);

  ui.setObjective('להיכנס לאולם הקליטה', 'אפשר לעצור אצל המתנדבת עם הכיבוד');
  game.setTarget(groundTarget({ x: SPOTS.door.x, z: SPOTS.door.z - 2.6 }));
  await game.waitZone((p) => p.z < SPOTS.door.z - 1.2 && Math.abs(p.x) < 8);
  game.setTarget(null);
  world.setVideo('ברוכים הבאים לצה״ל', 'סרטון גיוס קצר');
  ui.announce('סרטון גיוס', 'על המסך בקצה האולם');
  await ui.talk(people.staff.sergeant.name, 'בוקר טוב לכולם! שבו רגע מול המסך, יש סרטון קצר. אחרי זה, כל אחד ואחת לדלפק דף המדבקות.');
  await cut(game, 'סרטון גיוס קצר על המסך…', 1600, () => {
    world.setVideo('שרשרת החיול', 'דף מדבקות · תחנות · אפסנאות');
    player.teleport(0, 10, Math.PI * 0.15);
  });
  game.save('gate');
}

// ---------- The sticker sheet ----------

async function sheet(game) {
  const { ui, people, state, hud } = game;
  const clerk = people.staff.sheet;
  await goTalk(game, clerk, 'sheet', 'לקחת דף מדבקות', 'הדלפק משמאל, ליד הכניסה');
  await talkScene(game, clerk, async () => {
    await ui.talk(clerk.name, `תעודת זהות? ${NAMES[state.who]}, ${state.idNumber}… יש. הנה דף המדבקות שלך.`);
    await sheetPanel(ui, state);
    await ui.talk(clerk.name, 'התחנות במסדרון שמאחורי המסך. בסוף חוזרים לבדיקת ההשלמה, בדלפק השני. בהצלחה!');
  });
  hud.showSheet();
  await factCard(ui, CARDS.sheet);
  setTime(game, CLOCK.sheet);
  placeQueues(people, true);
  game.save('sheet');
}

// ---------- The chain of stations ----------

function stationTarget(game, station) {
  return above(game.people.staff[station.staff]);
}

async function chain(game) {
  const { ui, people, state, hud } = game;
  const g = gender(state);
  hud.showSheet();
  game.atCheck = false;
  for (;;) {
    const open = STATIONS.filter((s) => !state.done[s.key]);
    const next = open.find((s) => s.key !== state.deferred);
    if (next) {
      ui.setObjective(`תחנה ${ROOM_OF[next.key]}: ${next.name}`, `במסדרון שמאחורי המסך. אפשר גם בסדר אחר`);
      game.setTarget(stationTarget(game, next));
    } else {
      ui.setObjective('לבדיקת ההשלמה', open.length ? g('לפני כן: תסתכל על הדף בפינה. הכול נרשם?', 'לפני כן: תסתכלי על הדף בפינה. הכול נרשם?') : 'הדלפק מימין לכניסה לאולם');
      game.setTarget(above(people.staff.check));
    }
    const ids = [...open.map((s) => s.staff), 'check'];
    const id = await game.waitAny(ids);
    game.setTarget(null);
    if (id === 'check') {
      game.atCheck = true;
      return;
    }
    await station(game, STATIONS.find((s) => s.staff === id));
    game.save('sheet'); // Resume restarts the chain; what was done stays done.
  }
}

const GREETING = {
  photo: (g) => g('שלום! שב על השרפרף מול הרקע.', 'שלום! שבי על השרפרף מול הרקע.'),
  prints: 'הבא בתור. קודם תמונת פנים, אחר כך טביעות.',
  teeth: 'צילום שיניים. בלי עגילים ושרשראות, בבקשה.',
  computer: (g) => g('שב. נבדוק את הפרטים שלך במחשב.', 'שבי. נבדוק את הפרטים שלך במחשב.'),
  blood: 'שלום. כאן כתם דם.',
  vaccine: 'שלום, אני האחות. היום חיסונים.',
  tags: 'דיסקיות. רגע, אני מטביע את הפרטים.',
};

async function station(game, s) {
  const { ui, people, state, hud } = game;
  const g = gender(state);
  const person = people.staff[s.staff];
  const room = ROOM_OF[s.key];
  let deferredNow = false;
  await talkScene(game, person, async () => {
    if (state.busy === s.key && !state.busyResolved) {
      state.busyResolved = true;
      await ui.talk(person.name, 'רגע. המכונה בכיול ויש תור ארוך. אפשר לחכות כאן, בערך 20 דקות, או להמשיך לתחנה אחרת ולחזור אחר כך.');
      const k = await ui.talk('אני', 'מה עושים?', [g('מחכה בתור', 'מחכה בתור'), g('ממשיך, אחזור אחר כך', 'ממשיכה, אחזור אחר כך')]);
      if (k === 1) {
        state.deferred = s.key;
        deferredNow = true;
        return;
      }
      await cut(game, 'עשרים דקות בתור…', 1200, () => addTime(game, 20));
    }
    await ui.talk(person.name, typeof GREETING[s.key] === 'function' ? GREETING[s.key](g) : GREETING[s.key]);
    const used = new Set(Object.keys(state.done).filter((k) => state.done[k]));
    for (;;) {
      const k = await stickerPick(ui, { place: `תחנה ${room} · ${ROOM_LABEL[room]}`, who: person.name, used });
      if (k === s.key) break;
      state.wrong++;
      await ui.talk(person.name, `זו המדבקה של "${STATION_BY_KEY[k].short}". זו לא של התחנה הזאת, היא לא תירשם. עוד פעם.`);
    }
    beep();
    state.done[s.key] = true;
    if (state.deferred === s.key) state.deferred = null;
    hud.updateSheet();
    await STATION_RUN[s.key](game, person);
  });
  if (deferredNow) {
    ui.toast(g('לא לשכוח לחזור! הדף בפינה מראה מה עוד לא נרשם.', 'לא לשכוח לחזור! הדף בפינה מראה מה עוד לא נרשם.'), 3800);
    return;
  }
  addTime(game, s.minutes);
}

const STATION_RUN = {
  async photo(game, person) {
    const { ui, state } = game;
    const r = await cameraTask(ui);
    state.photoStars = r.stars;
    await ui.talk(person.name, r.stars === 3 ? 'יצאת מעולה. את התמונה הזאת יראו שלוש שנים.' : r.stars === 2 ? 'זה בסדר. עובר.' : 'נו… ניסיון אחד. זה מה שיהיה על החוגר.');
    await factCard(ui, CARDS.photo);
  },
  async prints(game, person) {
    const { ui, state } = game;
    const r = await printsTask(ui, state);
    state.printsRetries = r.retries;
    addTime(game, r.retries);
    await ui.talk(person.name, r.retries ? `נקלט, אחרי ${r.retries} ניסיונות חוזרים. יופי.` : 'נקלט בפעם הראשונה. יופי.');
    if (!state.idsCard) {
      state.idsCard = true;
      await factCard(ui, CARDS.ids);
    }
  },
  async teeth(game, person) {
    const { ui, state } = game;
    const r = await teethTask(ui, state);
    state.teethRestarts = r.restarts;
    addTime(game, r.restarts * 2);
    await ui.talk(person.name, r.restarts ? 'הפעם יצא חד. תודה.' : 'מושלם, לא זזת בכלל.');
    if (!state.idsCard) {
      state.idsCard = true;
      await factCard(ui, CARDS.ids);
    }
  },
  async computer(game, person) {
    const { ui, state } = game;
    const g = gender(state);
    const r = await computerTask(ui, state);
    state.leftErrors = r.left;
    state.fixedErrors = r.fixed;
    const k = await ui.talk(person.name, `ועוד דבר: מי האדם המוסמך לטפל בענייניך, אם ${g('תצטרך', 'תצטרכי')}?`, ['הורה', 'אח או אחות', 'מישהו אחר']);
    state.authorized = ['הורה', 'אח או אחות', 'מישהו אחר'][k];
    await ui.talk(person.name, r.left.length ? `נרשם. ${g('אתה בטוח', 'את בטוחה')} שהכול נכון? טוב, אישרת.` : 'נרשם. הכול תואם, תודה.');
    await factCard(ui, CARDS.computer);
  },
  async blood(game, person) {
    const { ui, state } = game;
    const g = gender(state);
    const k = await ui.talk(person.name, `לצורכי זיהוי בשעת חירום לוקחים כתם דם, בהסכמתך. ${g('מסכים', 'מסכימה')}?`, [g('מסכים', 'מסכימה'), g('לא מסכים', 'לא מסכימה')]);
    state.blood = k === 0 ? 'agree' : 'refuse';
    if (k === 0) await ui.talk(person.name, 'דקירה קטנה באצבע… זהו. נרשם.');
    else {
      await ui.talk(person.name, 'זו זכותך. רק לחתום על טופס סירוב.');
      await signForm(ui, { eyebrow: 'תחנה 5 · כתם דם', title: 'טופס סירוב', lines: ['אני מסרב/ת למתן כתם דם לצורכי זיהוי.', 'ידוע לי שהדבר נעשה רק בהסכמתי.'] });
      await ui.talk(person.name, 'תודה. נרשם.');
    }
    await factCard(ui, CARDS.blood);
  },
  async vaccine(game, person) {
    const { ui, state } = game;
    const g = gender(state);
    await ui.talk(person.name, 'היום: טטנוס, מנינגיטיס ועוד אחד. הרשימה משתנה בין מחזורים.');
    const k = await ui.talk(person.name, 'יש רגישות ידועה לחיסון? מכתב רופא?', ['יש לי מכתב', 'אין רגישות', g('לא יודע', 'לא יודעת')]);
    state.vaccineAnswer = k;
    if (k === 0) await ui.talk(person.name, 'תודה, אני מסמנת ומצרפת לתיק. עכשיו יד שמאל.');
    else if (k === 2) {
      await ui.talk(person.name, 'נבדוק בתיק הרפואי. רגע… אין רישום. בסדר, ממשיכים.');
      addTime(game, 5);
    }
    await ui.talk(person.name, 'זהו. אם יש חום או נפיחות, לפנות לחובש בבסיס.');
    await factCard(ui, CARDS.vaccines);
  },
  async tags(game, person) {
    const { ui, people, state, player } = game;
    const g = gender(state);
    const combat = state.assignment?.combat;
    await ui.talk(person.name, combat ? 'הנה הדיסקיות שלך, על הצוואר. ועוד שתיים לנעליים, ללוחמים.' : 'הנה הדיסקיות שלך. על הצוואר, כל הזמן.');
    // The bone marrow registry: voluntary.
    const ezer = people.staff.ezer;
    player.faceTowards(ezer.position.x, ezer.position.z, 1.55);
    const k = await ui.talk(ezer.name, `${g('רוצה', 'רוצה')} להצטרף למאגר תורמי מח העצם של עזר מציון? זה רשות.`, [g('כן, אני מצטרף', 'כן, אני מצטרפת'), 'לא, תודה']);
    state.ezer = k === 0;
    await ui.talk(ezer.name, k === 0 ? 'תודה! דגימה קצרה וזהו. אולי יום אחד תצילו חיים.' : 'בסדר גמור. בהצלחה היום.');
    await factCard(ui, CARDS.ezer);
    if (state.hairLong) {
      const barber = people.staff.barber;
      player.faceTowards(barber.position.x, barber.position.z, 1.55);
      const b = await ui.talk(barber.name, 'רגע. זה ארוך מהתקן. מסדרים כאן, בחינם.', ['יאללה', 'אפשר רק קצת?']);
      if (b === 1) await ui.talk(barber.name, 'התקן הוא התקן. אבל אני עדין.');
      await cut(game, 'קצת מכונה, קצת מספריים…', 1400);
      state.haircut = true;
      addTime(game, 10);
    }
    await factCard(ui, CARDS.tags);
  },
};

// ---------- The completion check and the חוגר ----------

async function check(game) {
  const { ui, people, state, hud } = game;
  const g = gender(state);
  const clerk = people.staff.check;
  if (!game.atCheck) await goTalk(game, clerk, 'check', 'לבדיקת ההשלמה', 'הדלפק מימין לכניסה לאולם');
  game.atCheck = false;
  let back = false;
  await talkScene(game, clerk, async () => {
    await ui.talk(clerk.name, 'דף המדבקות, בבקשה. סורקים.');
    const missing = await checkScreen(ui, state);
    if (missing.length) {
      state.returns += missing.length;
      state.deferred = null;
      addTime(game, CLOCK.back * missing.length);
      await ui.talk(clerk.name, `חסר: ${missing.map((k) => STATION_BY_KEY[k].name).join(', ')}. ${g('תחזור', 'תחזרי')} לתחנה, ואז שוב אליי.`);
      back = true;
      return;
    }
    await ui.talk(clerk.name, 'הכול נרשם. מדפיסים חוגר…');
    await hogerCard(ui, state);
    if (state.lone) {
      await ui.talk(clerk.name, g('אתה חייל בודד? יש לך את המכתב לתעודת חייל בודד?', 'את חיילת בודדה? יש לך את המכתב לתעודת חיילת בודדה?'), [g('מגיש את המכתב', 'מגישה את המכתב')]);
      state.loneSubmitted = true;
      await ui.talk(clerk.name, 'קיבלתי. זה ממשיך מכאן.');
    }
  });
  if (back) {
    ui.toast(`חזרה לתחנה: +${CLOCK.back} דקות (של המשחק)`, 3200);
    game.jumpTo('chain');
    return;
  }
  hud.hideSheet();
  await factCard(ui, CARDS.check);
  addTime(game, 15);
  game.save('check');
}

// ---------- The quartermaster ----------

async function quarter(game) {
  const { ui, people, state } = game;
  const g = gender(state);
  placeQueues(people, false);
  await walkTo(game, SPOTS.storeDoor, 'לאפסנאות', 'בסוף המסדרון, אחרי כל התחנות', 2.4);
  const q = people.staff.quarter;
  await goTalk(game, q, 'quarter', 'לגשת לדלפק', 'האפסנאי מאחורי הדלפק');
  const small = Math.floor(state.foot);
  const big = Math.ceil(state.foot);
  await talkScene(game, q, async () => {
    await ui.talk(q.name, 'הבא בתור. חוגר? טוב.');
    if (state.app) await ui.talk(q.name, `עדכנת מידות באפליקציה: חולצה ${state.sizes.shirt}, מכנסיים ${state.sizes.pants}. המדים כבר מחכים לך.`);
    else {
      const sh = ['S', 'M', 'L', 'XL'];
      const a = await ui.talk(q.name, 'לא עדכנת מידות באפליקציה? אז עכשיו. מידת חולצה?', sh);
      const pa = ['28', '30', '32', '34', '36'];
      const b = await ui.talk(q.name, 'ומכנסיים?', pa);
      state.sizes = { shirt: sh[a], pants: pa[b] };
      await cut(game, 'האפסנאי מחפש על המדפים…', 1300, () => addTime(game, 10));
    }
    const v = await ui.talk(q.name, `${g('צריך', 'צריכה')} כומתה ונעליים טבעוניות? יש גם כאלה.`, [g('כן, אני טבעוני', 'כן, אני טבעונית'), 'לא צריך']);
    state.vegan = v === 0;
    const k = await ui.talk(q.name, 'נעליים. מידה?', [String(small), String(big), g('אני בין מידות. אפשר למדוד את שתיהן?', 'אני בין מידות. אפשר למדוד את שתיהן?')]);
    if (k === 2) await ui.talk(q.name, g('חכם. הנה שתיהן. תמדוד ותלך על השטיח.', 'חכם. הנה שתיהן. תמדדי ותלכי על השטיח.'));
    state.firstShoe = k === 0 ? small : big;
    const shoe = await shoeTask(ui, state, { both: k === 2 });
    state.shoeSize = shoe.size;
    state.shoeRight = shoe.right;
    state.thickSocks = shoe.thick;
    addTime(game, shoe.swaps * 5);
    await ui.talk(q.name, 'עכשיו הקיטבג. לפי הרשימה, ובסוף לחתום.');
    await kitbagTask(ui, state);
    const l = await ui.talk(q.name, 'וזו רשימת הרכוש שלך. זה פק״ל, לשמור עליה.', ['לכיס המכנסיים', 'לתוך הקיטבג']);
    state.listInBag = l === 1;
    if (state.assignment?.combat) {
      await ui.talk(q.name, 'ולוחמים מקבלים גם ערכת לוחם.');
      await factCard(ui, CARDS.kit);
    }
  });
  await factCard(ui, CARDS.store);
  addTime(game, 40);
  game.save('quarter');
}

// ---------- The sorting officer ----------

async function officer(game) {
  const { ui, people, world, state, player } = game;
  const g = gender(state);
  await cut(game, g('במדים, עם קיטבג. חוזרים לאולם…', 'במדים, עם קיטבג. חוזרות לאולם…'), 1600, () => {
    setHall(people, world, 'afternoon');
    world.setVideo('כל הכבוד!', 'הבא בתור: קצין/ת מיון');
    player.teleport(0, -11.5, Math.PI * 0.85);
  });
  const o = people.staff.officer;
  await goTalk(game, o, 'officer', 'לקצינת המיון', 'השולחן בפינת האולם, ליד הקיר השמאלי');
  const a = state.assignment;
  await talkScene(game, o, async () => {
    const k = await ui.talk(o.name, `שלום, ${g('שב', 'שבי')}. אני קצינת המיון. ${g('אתה יודע', 'את יודעת')} לאן שובצת?`, [`כן, ל${a.name}`, 'לא בדיוק']);
    await ui.talk(o.name, k === 0 ? 'נכון. זה מה שכתוב אצלי.' : `שובצת ל${a.name}. השיבוץ נקבע לפני היום הזה, אני רק מודיעה.`);
    const q = await ui.talk(o.name, 'יש לך שאלות על מה שמחכה היום?', ['מתי נגיע לבסיס?', 'אין']);
    if (q === 0) await ui.talk(o.name, 'אחרי ההמתנה, באוטובוס. ושם יש מפקדים שיענו על כל שאלה.');
    if (state.who === 'f' && a.combat) {
      const w = await ui.talk(o.name, 'לפני שאת עולה לאוטובוס: את ממשיכה לשיבוץ הקרבי?', ['ממשיכה', 'אני רוצה לחתום ויתור']);
      if (w === 1) {
        await ui.talk(o.name, 'זו זכותך, גם היום. חותמים על ויתור, ואני קובעת לך שיבוץ חדש לפי צורכי הצבא.');
        await signForm(ui, { eyebrow: 'קצינת מיון · יום הגיוס', title: 'ויתור על שירות קרבי', lines: [`שיבוץ נוכחי: ${a.name}.`, 'אני מבקשת לוותר על השיבוץ הקרבי. ידוע לי שהשיבוץ החדש ייקבע לפי צורכי הצבא.'] });
        state.waived = true;
        state.newAssignment = 'תפקיד לא קרבי לפי צורכי הצבא';
        await ui.talk(o.name, 'קיבלתי. השיבוץ החדש שלך: תפקיד לא קרבי, לפי צורכי הצבא. תקבלי אוטובוס לבסיס אחר.');
      } else await ui.talk(o.name, 'מצוין. בהצלחה בטירונות.');
    }
    await ui.talk(o.name, 'וזה כרטיס "רוח צה״ל". גם הוא פק״ל, לשמור בכיס.');
  });
  await factCard(ui, CARDS.officer);
  addTime(game, 20);
  game.save('officer');
}

// ---------- Waiting, lunch and the pocket check ----------

async function waitHall(game) {
  const { ui, people, world, state, player } = game;
  ui.setObjective('לשבת באולם ההמתנה', 'כיסא פנוי. מקש E');
  const free = () => world.seatList.filter((s) => !s.taken);
  game.setTarget(() => {
    const seat = free().sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
    return seat ? { x: seat.x, y: 1.3, z: seat.z } : null;
  });
  await game.waitUntil(() => player.seat);
  game.setTarget(null);
  await cut(game, 'ארוחת צהריים באולם… ואחר כך המתנה.', 1800, () => addTime(game, 60));
  const t = pick(WAIT_TALKS);
  await ui.talk(t.name, t.line, t.reply);
  const sergeant = people.staff.sergeant;
  sergeant.place(0, -9.5, 0).setPose('clipboard');
  await ui.talk(sergeant.name, 'כולם לעמוד! לפני האוטובוס: בדיקת פק״לים. מוציאים מהכיס ומראים לי.');
  player.standUp(false);
  player.faceTowards(sergeant.position.x, sergeant.position.z, 1.5);
  const r = await pocketCheck(ui, state);
  state.pakalMissing = r.missing;
  if (r.missing.length) {
    addTime(game, 10 * r.missing.length);
    await ui.talk(sergeant.name, 'מצאת? יופי. פק״ל זה בכיס, לא בתחתית הקיטבג. מהיום.');
  } else await ui.talk(sergeant.name, 'הכול אצלך. ככה צריך.');
  await factCard(ui, CARDS.bus);
  game.save('wait');
}

// ---------- The bus to basic training ----------

async function bus(game) {
  const { ui, world, state, player } = game;
  const g = gender(state);
  const late = state.minutes > CLOCK.bus;
  await cut(game, 'יוצאים לרחבה, אל האוטובוסים…', 1500, () => {
    world.setStreetBus([late ? 'טירונות · הבא' : 'טירונות', '']);
    player.teleport(0, 25, Math.PI);
  });
  await walkTo(game, SPOTS.outBusDoor, 'לעלות לאוטובוס לטירונות', 'ברחוב, מעבר לשער', 2.2);
  state.boardAt = state.minutes;
  if (late) {
    state.missedBus = true;
    await ui.talk('הנהג', `האוטובוס של ${hhmm(CLOCK.bus)} כבר יצא. ${g('אתה', 'את')} באוטובוס הבא. ${g('עלה', 'עלי')}, יש מקום מאחורה.`);
  } else await ui.talk('הנהג', `${g('עלה', 'עלי')}. עוד שניים ויוצאים.`);
  await cut(game, state.waived ? 'האוטובוס יוצא לבסיס אחר…' : 'האוטובוס יוצא לבסיס הטירונות…', 2200);
  game.save('bus');
}

// ---------- Results ----------

function outcome(state) {
  const clean = !state.returns && !state.wrong && state.shoeRight && !state.pakalMissing?.length;
  const bankLeft = (state.leftErrors ?? []).includes('bank');
  const soldier = state.who === 'f' ? 'חיילת' : 'חייל';
  if (state.waived) return { code: 'waiver', headline: 'ויתרת על קרבי', tone: 'other', clean: false };
  if (state.missedBus) return { code: 'next-bus', headline: 'עלית לאוטובוס הבא', tone: 'bad', clean: false };
  if (!state.shoeRight) return { code: 'boots', headline: 'נעליים לא במידה', tone: 'bad', clean: false };
  if (bankLeft) return { code: 'salary', headline: 'המשכורת תתעכב', tone: 'mid', clean: false };
  if (state.returns) return { code: 'round', headline: `${soldier}, עם סיבוב נוסף`, tone: 'mid', clean: false };
  if (clean) return { code: 'clean', headline: `${soldier}! שרשרת נקייה`, tone: 'good', clean: true };
  return { code: 'soldier', headline: `${soldier}!`, tone: 'mid', clean: false };
}

async function results(game) {
  const { ui, state, sky, player } = game;
  const g = gender(state);
  sky.setTime('afternoon');
  player.teleport(SPOTS.outBus.x + 6, SPOTS.outBus.z - 3, Math.PI / 2);
  const o = outcome(state);
  const boardAt = state.boardAt ?? state.minutes;
  const detail = [];
  if (o.code === 'waiver') detail.push('חתמת ויתור במהלך שרשרת החיול, וקצינת המיון קבעה שיבוץ חדש לפי צורכי הצבא. זה מסלול רשמי (אתר מתגייסים, 21.08.2022).');
  else if (o.code === 'next-bus') detail.push(`עלית לאוטובוס ב־${hhmm(boardAt)}, אחרי שהאוטובוס של ${hhmm(CLOCK.bus)} יצא. החזרות לתחנות, החיפושים והתורים צברו זמן.`);
  else if (o.code === 'clean') detail.push('כל המדבקות נמסרו בפעם הראשונה, אף תחנה לא חסרה בבדיקה, הנעליים במידה, והפק״לים בכיס.');
  else if (o.code === 'boots') detail.push(`חתמת על נעליים במידה ${state.shoeSize}, והרגל שלך ${state.foot}. אין חצאי מידות, ואחרי היציאה מהבקו״ם "כמעט בלתי אפשרי" להחליף (אתר הכנה).`);
  else if (o.code === 'salary') detail.push('נשארה שגיאה בפרטי הבנק בחדר המחשבים. במשחק: המשכורת הראשונה מתעכבת עד שמתקנים.');
  else if (o.code === 'round') detail.push(state.returns === 1 ? 'בבדיקת ההשלמה חסרה תחנה אחת, וחזרת אליה. בסוף הכול נרשם.' : `בבדיקת ההשלמה חסרו ${state.returns} תחנות, וחזרת אליהן. בסוף הכול נרשם.`);
  else detail.push(g('הגעת לאוטובוס, אבל לא בשרשרת נקייה. ראה למטה מה היה.', 'הגעת לאוטובוס, אבל לא בשרשרת נקייה. ראי למטה מה היה.'));
  detail.push(state.waived ? `${g('יצאת', 'יצאת')} מהבקו״ם עם חוגר, מדים ודיסקית, לבסיס אחר.` : `יצאת מהבקו״ם ${g('חייל', 'חיילת')}: חוגר, מדים, דיסקית, ואוטובוס לטירונות. השיבוץ: ${state.assignment?.name ?? 'לפי צורכי הצבא'}.`);

  const cards = [];
  if (!state.shoeRight && o.code !== 'boots') cards.push({ tone: 'bad', title: 'נעליים לא במידה', text: `מידה ${state.shoeSize} לרגל של ${state.foot}. אין חצאי מידות (אתר הכנה). במשחק: שלפוחיות בשבוע הראשון. בפעם הבאה: למדוד את שתי המידות.`, src: 'game' });
  if ((state.leftErrors ?? []).includes('bank') && o.code !== 'salary') cards.push({ tone: 'mid', title: 'המשכורת תתעכב', text: 'נשארה שגיאה בחשבון הבנק. ההשלכה היא של המשחק.', src: 'game' });
  if ((state.leftErrors ?? []).includes('address')) cards.push({ tone: 'mid', title: 'כתובת ישנה', text: 'אישרת כתובת שלא תואמת לתעודה. במשחק: הדואר מהצבא יגיע לכתובת הישנה.', src: 'game' });
  if ((state.leftErrors ?? []).includes('phone')) cards.push({ tone: 'mid', title: 'טלפון שגוי', text: 'אישרת מספר טלפון עם ספרות הפוכות. במשחק: קשה להשיג אותך.', src: 'game' });
  if (state.pakalMissing?.length) cards.push({ tone: 'mid', title: 'פק״ל בקיטבג', text: 'רשימת הרכוש היא פק״ל ששומרים עליו (רשמי). במשחק היא הייתה בתחתית הקיטבג, וחיפשת אותה מול כולם (10 דקות).', src: ['tironut', 'game'] });
  if (state.loneSubmitted) cards.push({ tone: 'good', title: g('תעודת חייל בודד', 'תעודת חיילת בודדה'), text: 'הגשת את המכתב בבדיקת ההשלמה, אחרי שכל התחנות נרשמו.', src: 'gm' });
  if (state.ezer) cards.push({ tone: 'good', title: 'נרשמת לעזר מציון', text: 'הצטרפת למאגר תורמי מח העצם. זו תחנת רשות.', src: ['gm', 'mako17'] });
  if (state.blood === 'refuse') cards.push({ tone: 'other', title: 'סירבת לכתם דם', text: 'וחתמת על טופס סירוב. זו זכותך: כתם דם נלקח רק בהסכמה.', src: 'mevaker' });

  const stars = state.photoStars ?? 1;
  const lines = [
    ['עלייה לאוטובוס', `${hhmm(boardAt)} (האוטובוס יוצא ב־${hhmm(CLOCK.bus)})`],
    ['שיבוץ', state.waived ? state.newAssignment : state.assignment?.name ?? '—'],
    ['מדבקות שגויות', String(state.wrong ?? 0)],
    ['חזרות לתחנה', String(state.returns ?? 0)],
    ['תמונת החוגר', `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`],
    ['נעליים', `${state.shoeSize ?? '—'} לרגל ${state.foot}${state.shoeRight ? ' · במידה' : ' · לא במידה'}`],
    ['פרטים במחשב', (state.leftErrors ?? []).length === 1 ? 'שגיאה אחת נשארה' : (state.leftErrors ?? []).length ? `${state.leftErrors.length} שגיאות נשארו` : 'תואמים'],
    ['פק״לים', state.pakalMissing?.length ? '3/4 בכיס' : '4/4 בכיס'],
  ];

  saveResults('bakum', { outcome: o.headline, code: o.code, clean: o.clean, assignment: state.waived ? state.newAssignment : state.assignment?.name ?? null, waived: Boolean(state.waived), missedBus: Boolean(state.missedBus) });
  unlock('bakum-done');
  if (o.clean) unlock('bakum-clean');
  if (state.shoeRight) unlock('bakum-boots');
  if (state.ezer) unlock('bakum-ezer');
  game.save('results');
  for (;;) {
    const choice = await resultsPanel(ui, state, {
      headline: o.headline,
      tone: o.tone,
      detail,
      lines,
      cards,
      note: 'הדירוג "שרשרת נקייה", השעות, 20 הדקות לכל חזרה וההשלכות (שלפוחיות, משכורת, כתובת) הם של המשחק. אף תוצאה לא פוסלת: כולם מסיימים באוטובוס.',
    });
    if (choice === 'learn') {
      await learnMenu(ui, Object.values(CARDS));
      continue;
    }
    if (choice === 'again') {
      unlock('persistence');
      window.location.href = './?new=1';
    } else window.location.href = '../main-screen/';
    return;
  }
}

export const HANDLERS = { home, site, gate, sheet, chain, check, quarter, officer, wait: waitHall, bus, results };

export async function runFlow(game, startStep = 'home') {
  let i = STEPS.indexOf(startStep);
  game.jumpTo = (step) => {
    i = STEPS.indexOf(step) - 1;
  };
  for (; i < STEPS.length; i++) {
    const step = STEPS[i];
    game.state.step = step;
    game.ui.setObjective(...OBJECTIVES[step]);
    try {
      await HANDLERS[step](game);
    } catch (error) {
      console.error(`step "${step}" failed`, error);
      game.ui.releaseAll?.();
      game.setTarget(null);
      game.player.standUp?.(false);
      game.ui.toast('משהו השתבש בחלק הזה, ממשיכים הלאה', 3000);
    }
  }
}

