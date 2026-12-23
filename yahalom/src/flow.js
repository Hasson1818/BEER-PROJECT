import * as THREE from 'three';
import { SPOTS, DUNE, height } from '../../yom-sayarot/src/world.js';
import { gather, campLife } from '../../yom-sayarot/src/team.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { playRandom } from '../../shared/engine/sound.js';
import { useSquad, dropOut } from './team.js';
import { UNITS, FACTS, BOOKLET, WEAPON, MECHANISM, INTERVIEW, OUTCOMES } from './content.js';
import {
  DEV,
  introCard,
  unitPicker,
  bookletStudy,
  quiz,
  partsTask,
  sandbox,
  teamMinefield,
  aerialPhoto,
  mazeTask,
  tzukonWalk,
  enduranceHold,
  fitnessTap,
  orientation,
  socioRank,
  resultParade,
} from './minigames.js';

// Three routes after 'pick' (see README.md):
//   יהל״ם (בנים, בטירונות ההנדסה): notice → run → booklet → night1 → weapon → minefield → sandbox → stretcher → tests → socio → interview
//   יהל״ם לוחמות (עדות 03.2023, ישן): enlist → prep → booklet → tasks → evening → camp → day2 → socio → interview
//   מורן ורוכב שמיים (בטירונות התותחנים): spotted → day1 → orient → interview
export const ROUTES = {
  yahalom: ['notice', 'run', 'booklet', 'night1', 'weapon', 'minefield', 'sandbox', 'stretcher', 'tests', 'socio', 'interview', 'results'],
  yahalomW: ['enlist', 'prep', 'booklet', 'tasks', 'evening', 'camp', 'day2', 'socio', 'interview', 'results'],
  moran: ['spotted', 'day1', 'orient', 'interview', 'results'],
};
export const routeSteps = (unit) => ['pick', ...(ROUTES[unit] ?? ROUTES.yahalom)];
export const STEPS = ['pick', ...new Set(Object.values(ROUTES).flat())];

// The game's own numbers. No source gives a threshold time, laps, sizes, weights or a line.
const RUN = { total: 3000, limit: 14.5 * 60 };
const MORAN_RUN = { total: 2000, limit: 9.5 * 60 };
const PIT = { side: 60, depth: 80 };
const LINE = { yahalom: 0.68, yahalomW: 0.68, moran: 0.74 };
const WEIGHTS = {
  yahalom: { physical: 0.3, head: 0.3, team: 0.2, interview: 0.2 },
  yahalomW: { physical: 0.3, head: 0.3, team: 0.2, interview: 0.2 },
  moran: { physical: 0.35, head: 0.35, team: 0.1, interview: 0.2 },
};

const above = (person, extra = 2.3) => () => ({ x: person.position.x, y: person.position.y + extra, z: person.position.z });
const groundTarget = (spot, extra = 2.2) => ({ x: spot.x, y: height(spot.x, spot.z) + extra, z: spot.z });
const near = (spot, r) => (p) => Math.hypot(p.x - spot.x, p.z - spot.z) < r;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mean = (list) => {
  const v = list.filter((x) => typeof x === 'number' && !Number.isNaN(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0.5;
};
const unitOf = (state) => (UNITS[state.unit] ? state.unit : 'yahalom');
const fem = (state) => unitOf(state) === 'yahalomW';
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

async function talkScene(game, person, fn) {
  const release = game.ui.holdModal();
  game.player.faceTowards(person.position.x, person.position.z, person.position.y + 1.55);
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
}

/** A question whose answers carry scores. Dev: the bot reads the scores. Resolves to { i, score }. */
async function ask(game, speaker, text, choices, scores) {
  if (import.meta.env.DEV) DEV.current = { kind: 'talk', scores };
  const i = await game.ui.talk(speaker, text, choices);
  if (import.meta.env.DEV) DEV.current = null;
  return { i, score: scores[i] };
}

function toPit(game, staffPerson) {
  staffPerson.group.visible = true;
  staffPerson.place(-2, DUNE.startZ + 3, Math.PI).setPose('clipboard');
  gather(game.people.teammates.filter((p) => !p.info.out), 0, DUNE.startZ + 2, 0);
  game.player.teleport(-2, 6, 0.2);
  game.ui.setObjective('ליד הגבעה', `${game.people.teammates.length + 1} בצוות · מקשיבים ${fem(game.state) ? 'למגבשת' : 'למגבש'}`);
}

function toTeamArea(game, staffPerson) {
  const s = SPOTS.map;
  staffPerson.group.visible = true;
  staffPerson.place(s.x + 2, s.z - 3, Math.PI).setPose('clipboard');
  gather(game.people.teammates, s.x, s.z, Math.PI);
  game.player.teleport(s.x + 3, s.z + 3, Math.PI);
}

const relative = (r) => (r ? clamp01(r.laps / Math.max(1, r.best)) : 0.5);
const counted = (r) => (r && r.reports ? r.correct / r.reports : 1);

/** The quit offer at a low point. Returns true when the player quits (then the flow jumps to the results). */
async function lowPoint(game, text, options) {
  const { ui, state } = game;
  if (import.meta.env.DEV) DEV.current = { kind: 'quit', quit: options.length - 1 };
  const c = await ui.talk('אני', text, options);
  if (import.meta.env.DEV) DEV.current = null;
  if (c !== options.length - 1) return false;
  await ui.fact(FACTS.quit.title, FACTS.quit.points);
  state.quit = true;
  game.jumpTo('results');
  return true;
}

/** Dig a pit to the depth you remembered (3D: press the action button / E). */
async function digPit(game, depth, staffName) {
  const { player, ui, hud, drills } = game;
  const spot = { x: SPOTS.dig.x - 1.5, z: SPOTS.dig.z };
  player.teleport(spot.x, spot.z + 1.1, 0);
  player.pitch = -0.75;
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 1 }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(spot.x, height(spot.x, spot.z) + 0.03, spot.z);
  game.scene.add(hole);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#cfae7c', roughness: 1 }));
  pile.position.set(spot.x + 1.1, height(spot.x + 1.1, spot.z), spot.z);
  pile.scale.setScalar(0.05);
  game.scene.add(pile);
  let dug = 0;
  let actions = 0;
  let left = 30;
  let idle = 0;
  const info = () => `${PIT.side} על ${PIT.side}, עומק ${depth} · עכשיו ${Math.round(dug)} ס״מ · פעולה / E`;
  hud.setDrill('חפירת בור', info());
  await drills.countdown('חופרים!');
  game.onAction = () => {
    if (ui.modalOpen) return;
    actions++;
    idle = 0;
    dug = Math.min(depth, dug + 4 + Math.random() * 2);
    playRandom('dig', 6, { volume: 0.8, rate: 0.95 + Math.random() * 0.1 });
    hole.material.color.setHSL(0.09, 0.35, THREE.MathUtils.lerp(0.4, 0.14, dug / 120));
    pile.scale.setScalar(0.05 + Math.min(1.3, actions * 0.05));
    hud.setDrill('חפירת בור', info());
  };
  await game.waitUntil((dt) => {
    if (ui.modalOpen) return false;
    left -= dt;
    idle += dt;
    if (idle > 4.5) {
      idle = 0;
      game.drills.stats.stops = (game.drills.stats.stops ?? 0) + 1;
      ui.toast(`${staffName}: ${game.state.bib}, ממשיכים לחפור!`, 2200);
    }
    return dug >= depth || left <= 0;
  });
  game.onAction = null;
  hud.setDrill(null, '');
  ui.announce(dug >= depth ? 'הבור מוכן' : 'עצור! הניחו את האתים', `${Math.round(dug)} ס״מ`);
  setTimeout(() => {
    hole.removeFromParent();
    pile.removeFromParent();
  }, 12000);
  return clamp01(dug / depth);
}

// ---------- Pick ----------

async function pick(game) {
  const { ui, people, state, sky, player } = game;
  sky.setTime('day');
  game.setClock('טירונות', 13 * 60);
  campLife(people.others);
  player.teleport(SPOTS.arrival.x, SPOTS.arrival.z, Math.PI / 2 + 0.4);
  await ui.fadeIn();
  if (!state.unit) {
    ui.setObjective('לפני שמתחילים', 'בוחרים מסלול');
    await introCard(ui);
    const who = await ui.talk('אני', 'התגייסתי לא מזמן. מי אני במשחק?', ['אני בן', 'אני בת']);
    state.who = who === 0 ? 'm' : 'f';
    state.unit = await unitPicker(ui, state.who);
  }
  const unit = unitOf(state);
  useSquad(people, unit);
  gather(people.teammates, SPOTS.arrival.x - 6, SPOTS.arrival.z + 2, -Math.PI / 2);
  game.setDay(UNITS[unit].base);
  if (unit === 'yahalom') {
    await ui.fact(FACTS.route.title, FACTS.route.points);
    await ui.fact(FACTS.req.title, FACTS.req.points);
  } else if (unit === 'yahalomW') {
    await ui.fact(FACTS.w2023.title, FACTS.w2023.points);
    await ui.fact(FACTS.req.title, FACTS.req.points);
  } else {
    await ui.fact(FACTS.art.title, FACTS.art.points);
    await ui.fact(FACTS.gender.title, FACTS.gender.points);
  }
  const tzav = loadResults('tzav-rishon');
  if (tzav?.profile != null && tzav.profile < 82) ui.toast(`הפרופיל שלך מהצו הראשון: ${tzav.profile}. הסף הרשמי ליחידה: 82. במשחק ממשיכים בכל זאת.`, 4400);
  else if (unit !== 'moran' && tzav?.dapar != null && tzav.dapar < 50) ui.toast(`הדפ״ר שלך מהצו הראשון: ${tzav.dapar}. הסף הרשמי ליהל״ם: 50. במשחק ממשיכים בכל זאת.`, 4400);
  game.save('pick');
}

// ---------- יהל״ם, בנים ----------

async function notice(game) {
  const { ui, people, state } = game;
  const rasar = people.staff.rasar;
  game.setClock('טירונות הנדסה', 17 * 60 + 30);
  await goTalk(game, rasar, 'rasar', 'גש למ״כ', 'טירונות הנדסה · בהל״צ');
  await talkScene(game, rasar, async () => {
    await ui.talk(rasar.name, 'מחלקה, הקשבה. בעוד יומיים גיבוש יהל״ם. מי שרוצה, נרשם אצלי. מתחילים בריצת כניסה של 3 ק״מ.');
    await ui.talk(rasar.name, 'ותדעו: מי שמתקבל, לא יכול לוותר אחר כך. תחשבו לפני שאתם נרשמים.');
    const c = await ui.talk('אני', 'נרשמים?', ['נרשם', 'לא הפעם, נשאר בגדודים']);
    if (c === 1) {
      await ui.talk(rasar.name, 'בסדר גמור. גם בגדודים צריך לוחמים טובים.');
      state.skipped = true;
    }
  });
  if (state.skipped) {
    game.save('notice');
    game.jumpTo('results');
    return;
  }
  game.hud.setBib(state.bib);
  ui.toast(`קיבלת כובע ממוספר: ${state.bib}`, 2600);
  await ui.fact(FACTS.stations.title, FACTS.stations.points);
  game.save('notice');
}

async function run(game) {
  const { ui, state, drills } = game;
  game.setClock('יום 1', 15 * 60);
  ui.setObjective('ריצת כניסה', '3,000 מ׳');
  await ui.fact('ריצת הכניסה', ['לפי אתר הכנה (אדרנלין, ©2026): מבחן הכניסה הוא ריצת 3 ק״מ.', `זמן הסף לא פורסם. ${fmt(RUN.limit)} הוא של המשחק. המרחק מקוצר, והזמן מחושב לפי המרחק האמיתי.`]);
  const r = await drills.thresholdRun({ title: 'ריצת כניסה', total: RUN.total, limit: RUN.limit });
  state.run = r;
  ui.announce(r.passed ? 'עברת את ריצת הכניסה' : 'לא עברת את ריצת הכניסה', `${fmt(r.time)} · הסף של המשחק ${fmt(RUN.limit)}`);
  await game.wait(1.5);
  if (!r.passed) {
    state.thresholdFail = true;
    game.save('run');
    game.jumpTo('results');
    return;
  }
  game.save('run');
}

async function booklet(game) {
  const { ui, people, state } = game;
  const guy = people.staff.guy;
  ui.setObjective('חוברת חומר', 'יהיה מבחן · התוכן בדיוני');
  if (fem(state)) {
    game.setClock('יום 1', 12 * 60 + 30);
    await talkScene(game, guy, () => ui.talk(guy.name, 'צהריים. הרבה חומר, מעט זמן. לומדות בעמידה. יהיה מבחן, לא אגיד מתי.'));
    await bookletStudy(ui, 40, 'יום 1 · צהריים · חומר לימוד, בעמידה');
  } else {
    game.setClock('יום 1', 17 * 60);
    await talkScene(game, guy, () => ui.talk(guy.name, 'כל אחד מקבל חוברת חומר. יהיה עליה מבחן. לא אגיד מתי.'));
    await bookletStudy(ui, 40);
  }
  game.save('booklet');
}

async function night1(game) {
  const { ui, sky, drills, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('night');
  game.setClock('לילה 1', 2 * 60 + 10);
  await ui.interlude('02:10 · הקפצה! הגיבוש רץ בלילה.', 2200);
  await ui.fact(FACTS.night.title, FACTS.night.points);
  toPit(game, guy);
  await talkScene(game, guy, async () => {
    await ui.talk(guy.name, `לפני הכול: בסוף הלילה כל אחד חופר בור. ${PIT.side} על ${PIT.side}, עומק ${PIT.depth}. אני לא חוזר על זה.`);
    await ui.talk(guy.name, 'עכשיו צוקון. שק מלא על הכתפיים, עד הקונוס למעלה וחזרה. אחרי כל סבב: מספר וסיבוב, בקול.');
  });
  const tz = await drills.lapDrill('tzukon', 150, guy.name, { stopAt: 3, title: 'צוקון · שק על הכתפיים' });
  state.tzukon = tz;
  ui.announce(`צוקון: ${tz.laps} הקפות`, `ספירה נכונה: ${tz.correct} מתוך ${tz.reports}`);
  if (await lowPoint(game, '03:30 · הכתפיים שורפות. עומר כבר ישב בצד. אומרים שמספיק להגיד למגבש.', ['נושם, לוקח את השק', 'אומר למגבש שאני פורש'])) {
    game.save('night1');
    return;
  }
  const gone = dropOut(people, ['quitter']);
  if (gone.length) ui.toast(`מהצוות פרש: ${gone.map((p) => p.name).join(', ')}`, 3200);

  game.setClock('לילה 1', 3 * 60 + 50);
  await talkScene(game, guy, () => ui.talk(guy.name, 'זחילות. סדרי הגעה. מסתדרים בשורה לפי מי שהגיע.'));
  const crawl = await drills.lapDrill('combined', 120, guy.name, { stopAt: 2, title: 'זחילות · סדרי הגעה' });
  state.crawl = crawl;
  ui.announce(`${crawl.laps} סבבים`, `הראשון בצוות: ${crawl.best}`);

  game.setClock('לילה 1', 4 * 60 + 40);
  const m = await ask(game, guy.name, 'עכשיו הבור. במידות שאמרתי. כמה עמוק?', ['60 ס״מ', '80 ס״מ', '120 ס״מ'], [0.3, 1, 0.2]);
  state.pitMemory = m.score;
  const depth = [60, 80, 120][m.i];
  if (m.i !== 1) ui.toast(`${guy.name}: רשמתי מה בחרת.`, 2000);
  state.pitDug = await digPit(game, depth, guy.name);
  await ui.interlude('05:30 · שינה עד הצהריים. אף אחד לא מתלונן.', 2200);
  game.save('night1');
}

async function weapon(game) {
  const { ui, sky, drills, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('dusk');
  game.setClock('יום 2', 18 * 60 + 30);
  toPit(game, guy);
  ui.setObjective('ספרינט ופירוק בחושך', 'עם מסכה · המגבש שואל באמצע');
  await ui.fact(FACTS.weapon.title, FACTS.weapon.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'ספרינט עד הקונוס וחזרה, ומיד לנשק. בחושך ועם מסכה. אני מראה פעם אחת.'));
  await drills.lapDrill('sprint', 60, guy.name, { stopAt: 1, title: 'ספרינט לנשק' });
  sky.setTime('night');
  const r = await partsTask(ui, { title: 'פירוק בחושך', parts: WEAPON.parts, dark: true, mask: true, bib: state.bib, seconds: 50, demo: 12 });
  state.weapon = r;
  ui.announce(r.done ? 'פירקת את הכול' : 'נגמר הזמן', `${r.errors} טעויות · ${Math.round(r.seconds)} שנ׳`);
  await talkScene(game, guy, () => ui.talk(guy.name, r.errors ? 'ראיתי שטעית. ראיתי גם מה עשית אחרי.' : 'נקי. נראה אם זה יחזיק גם מחר.'));
  game.save('weapon');
}

async function minefield(game) {
  const { ui, sky, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('day');
  game.setClock('יום 2', 10 * 60);
  toTeamArea(game, guy);
  ui.setObjective('שדה מוקשים צוותי', 'בלי לדבר · בלי לגעת בקרקע');
  await ui.fact(FACTS.minefield.title, FACTS.minefield.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'שדה מוקשים. שלוש חביות, שתי קורות. אסור לגעת בקרקע, ואסור לדבר. רק סימני ידיים. אני רושם הכול.'));
  const byTrait = (t) => people.teammates.find((p) => p.info.trait === t);
  const signallers = [byTrait('leader'), byTrait('loud'), byTrait('steady') ?? byTrait('helper')].filter(Boolean);
  const r = await teamMinefield(ui, { signallers, fem: fem(state) });
  state.minefield = r;
  ui.announce(r.done ? 'הצוות עבר' : 'המשימה נעצרה', `${r.turns} תורות · ${r.touches} נגיעות בקרקע${r.spoke ? ` · דיברת ${r.spoke}` : ''}`);
  game.save('minefield');
}

async function sandboxStep(game) {
  const { ui, state, people } = game;
  const guy = people.staff.guy;
  game.setClock('יום 2', 12 * 60);
  ui.setObjective('ארגז החול', '5 מוקשים מדומים · דקה (של המשחק)');
  await ui.fact(FACTS.sandbox.title, FACTS.sandbox.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'ארגז חול. חמישה מוקשים מדומים. דקה. מקל, ידיים, וראש.'));
  const r = await sandbox(ui, { size: 8, mines: 5, decoys: 4, seconds: 60 });
  state.sandbox = r;
  ui.announce(r.disq ? 'נפסלת בארגז החול' : `מצאת ${r.found} מתוך ${r.total}`, `${r.probes} בדיקות`);
  game.save('sandbox');
}

async function stretcher(game) {
  const { ui, sky, drills, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('night');
  game.setClock('לילה 2', 22 * 60);
  toPit(game, guy);
  ui.setObjective('אלונקה סוציומטרית', 'רק 4 הראשונים נכנסים');
  await ui.fact(FACTS.stretcher.title, FACTS.stretcher.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'אלונקה סוציומטרית. ספרינט לקונוס וחזרה. ארבעת הראשונים לוקחים את האלונקה.'));
  const [r] = await drills.stretcherDrill(1, guy.name);
  state.stretcherRank = r?.rank ?? 6;
  if (state.stretcherRank > 4) {
    const c = await ask(game, 'אני', 'סבב נוסף, ושוב לא נכנסת לארבעה. האלונקה עולה בלעדיך.', ['רץ ליד ודוחף את הנושאים בכתף', 'הולך מאחור, שומר כוח לסבב הבא', 'עוצר לנוח'], [1, 0.4, 0]);
    state.stretcherChoice = c.score;
  } else {
    const hider = people.teammates.find((p) => p.info.trait === 'hider');
    const c = await ask(game, 'אני', `באמצע הסבב ${hider?.name ?? 'מישהו'} רץ ליד האלונקה בלי לסחוב. אתה גמור.`, ['מסמן לו להחליף את מי שהכי גמור', 'מתעלם וממשיך לסחוב', 'צועק עליו מול המגבש'], [1, 0.6, 0.3]);
    state.stretcherChoice = c.score;
  }
  game.save('stretcher');
}

async function tests(game) {
  const { ui, sky, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('day');
  game.setClock('יום 3', 9 * 60);
  await ui.interlude('יום 3 · 09:00 · אוהל המבחנים', 1800);
  ui.setObjective('אוהל המבחנים', 'חוברת · תצ״א · מבוך');
  await ui.fact(FACTS.tests.title, FACTS.tests.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'מבחנים. קודם החוברת מהיום הראשון.'));
  const b = await quiz(ui, { eyebrow: 'מבחן על החוברת', questions: BOOKLET.questions, seconds: 60 });
  const a = await aerialPhoto(ui, { seconds: 45 });
  const m = await mazeTask(ui, { seconds: 40 });
  state.tests = { booklet: b, aerial: a, maze: m };
  ui.announce('המבחנים נאספו', `חוברת ${Math.round(b * 100)}% · תצ״א ${Math.round(a * 100)}%`);
  game.save('tests');
}

// ---------- יהל״ם, לוחמות (לפי העדות ממרץ 2023) ----------

async function enlist(game) {
  const { ui, people, state } = game;
  const rasar = people.staff.rasar;
  game.setClock('יום ב׳', 18 * 60);
  await goTalk(game, rasar, 'rasar', 'גשי למ״כית', 'מיד אחרי הגיוס');
  await talkScene(game, rasar, async () => {
    await ui.talk(rasar.name, 'לפי הנתונים שלך נמצאת מתאימה ליום המיון של יהל״ם. מחר בבוקר יום הכנה, ואחריו יומיים.');
    const c = await ui.talk('אני', 'הולכת?', ['כן. מגיעה', 'לא. נשארת ביעד שלי']);
    if (c === 1) {
      await ui.talk(rasar.name, 'החלטה שלך. בהצלחה.');
      state.skipped = true;
    }
  });
  if (state.skipped) {
    game.save('enlist');
    game.jumpTo('results');
    return;
  }
  await ui.fact(FACTS.w2024.title, FACTS.w2024.points);
  game.save('enlist');
}

async function prep(game) {
  const { ui, people, state, sky, player } = game;
  const medic = people.staff.medic;
  sky.setTime('day');
  game.setClock('יום הכנה', 8 * 60);
  await ui.interlude('יום הכנה · 08:00 · בסיס ההכשרה של ההנדסה', 1800);
  player.teleport(SPOTS.medic.x + 2, SPOTS.medic.z + 3, Math.PI);
  await ui.fact(FACTS.wStory.title, FACTS.wStory.points);
  await goTalk(game, medic, 'medic', 'גשי לחובשת', 'שאלון רפואי ורופא');
  game.hud.setBib(state.bib);
  await talkScene(game, medic, async () => {
    await ui.talk(medic.name, `הכובע שלך: ${state.bib}. מעכשיו זה השם שלך.`);
    const c = await ask(game, medic.name, 'בשאלון הרפואי: יש פציעה ישנה שכדאי שנדע עליה?', ['לא, הכול מעולה (ויש נקע ישן בקרסול)', 'כן, נקע בקרסול לפני שנה. כתבתי הכול'], [0.2, 1]);
    state.medical = c.score;
    await ui.talk(medic.name, c.i === 1 ? 'תודה. הרופא יסתכל, ותגידי מיד אם זה כואב.' : 'בסדר. אם משהו כואב, באים אליי.');
  });
  const guy = people.staff.guy;
  const q1 = await ask(game, guy.name, 'שאלון היכרות. הסגל קורא אותו. "מה הביא אותך לכאן?"', ['כתבתי בקצרה על המכינה ועל מה שאני מחפשת ביחידה', 'כתבתי שאני הכי חזקה במחזור', 'כתבתי "רציתי משהו קשה"'], [1, 0.3, 0.5]);
  const q2 = await ask(game, guy.name, '"תארי מצב שבו עבדת בצוות שלא הסתדר."', ['מקרה אמיתי, מה עשיתי, ומה הייתי עושה אחרת', 'כתבתי שתמיד הסתדרתי עם כולם', 'השארתי ריק'], [1, 0.4, 0]);
  state.intro = mean([q1.score, q2.score]);
  state.fit = await fitnessTap(ui, { seconds: 8, target: 36 });
  ui.announce('מדדי כושר נרשמו', `${Math.round(state.fit * 100)}% מהיעד של המשחק`);
  game.save('prep');
}

async function tasks(game) {
  const { ui, state, people } = game;
  const guy = people.staff.guy;
  game.setClock('יום 1', 14 * 60);
  ui.setObjective('משימות אישיות', 'זיכרון, תכנון ומיומנות טכנית');
  await ui.fact(FACTS.wTasks.title, FACTS.wTasks.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'משימות אישיות. זיכרון ומיומנות טכנית. כל אחת לבד.'));
  const w = await partsTask(ui, { title: 'משימה אישית · זיכרון', parts: WEAPON.parts.slice(0, 4), dark: true, mask: false, seconds: 35, demo: 8 });
  const s = await sandbox(ui, { size: 6, mines: 3, decoys: 3, seconds: 40 });
  state.tasksW = { weapon: w, sandbox: s };
  ui.announce('המשימות האישיות נגמרו', `פירוק: ${w.errors} טעויות · ארגז חול: ${s.found}/${s.total}`);
  game.save('tasks');
}

async function evening(game) {
  const { ui, sky, drills, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('dusk');
  game.setClock('יום 1', 21 * 60 + 30);
  await ui.interlude('"בשעות הערב המאוחרות" · שלוש תחנות', 2000);
  sky.setTime('night');
  toPit(game, guy);
  ui.setObjective('שלוש תחנות בערב', 'צוקון · זחילות · אלונקה');
  await talkScene(game, guy, () => ui.talk(guy.name, 'צוקון במעלה הגבעה. לא בריצה. אחרי כל הקפה: מספר והקפה, בקול.'));
  state.tzukonW = await tzukonWalk(ui, { laps: 3, steps: 10, bib: state.bib, fem: true });
  ui.announce(`ספירה נכונה: ${state.tzukonW.right} מתוך ${state.tzukonW.laps}`, state.tzukonW.runs ? `${state.tzukonW.runs} אזהרות ריצה` : 'בלי ריצה');
  if (await lowPoint(game, 'הכתפיים שורפות. מאיה כבר ישבה בצד. אומרים שמספיק להגיד למגבשת.', ['נושמת, ממשיכה לזחילות', 'אומרת למגבשת שאני פורשת'])) {
    game.save('evening');
    return;
  }
  const gone = dropOut(people, ['quitter']);
  if (gone.length) ui.toast(`מהצוות פרשה: ${gone.map((p) => p.name).join(', ')}`, 3200);
  const d = await ask(game, guy.name, 'דיון בין התחנות. "איך הצוות עבד בצוקון? מי לא תרמה?"', ['אומרת מה ראיתי אצלי ואצל הצוות, בלי להצביע על אחת מאחורי הגב', 'מצביעה על ליה, שהלכה לאט', 'שותקת ומחכה שייגמר'], [1, 0.5, 0.2]);
  state.discussion = d.score;
  await talkScene(game, guy, () => ui.talk(guy.name, 'זחילות. סופרות הקפות.'));
  state.crawl = await drills.lapDrill('combined', 120, guy.name, { stopAt: 2, title: 'זחילות · ספירת הקפות' });
  await talkScene(game, guy, () => ui.talk(guy.name, 'אלונקה. ספרינט לקונוס וחזרה. רק ארבע הראשונות נכנסות.'));
  const [r] = await drills.stretcherDrill(1, guy.name);
  state.stretcherRank = r?.rank ?? 6;
  game.save('evening');
}

async function camp(game) {
  const { ui, state, people, player } = game;
  game.setClock('לילה', 0);
  player.teleport(SPOTS.camp.x + 6, SPOTS.camp.z - 6, Math.PI);
  ui.setObjective('לילה במאהל', 'לפי העדות ממרץ 2023');
  await ui.interlude('00:00 · מאהל. שינה קצרה.', 2000);
  const helper = people.teammates.find((p) => p.info.trait === 'helper');
  const c = await ask(game, 'אני', `${helper?.name ?? 'נועה'} מחזיקה את הכתף. אומרת שזה כלום.`, ['מביאה את החובשת ונשארת איתה', 'אומרת לה ללכת לישון', 'הולכת לישון, מחר יום ארוך'], [1, 0.5, 0.2]);
  state.camp = c.score;
  await ui.interlude('05:00 · השכמה. בלי לדעת מה מחכה.', 1800);
  game.save('camp');
}

async function day2(game) {
  const { ui, sky, drills, state, people } = game;
  const guy = people.staff.guy;
  sky.setTime('day');
  game.setClock('יום 2', 7 * 60);
  toPit(game, guy);
  await talkScene(game, guy, () => ui.talk(guy.name, 'צעידה עם ציוד לשטח.'));
  state.march = await drills.lapDrill('kitbag', 120, guy.name, { stopAt: 2, title: 'צעידה עם ציוד' });
  game.setClock('יום 2', 11 * 60);
  ui.setObjective('סיבולת בלי שעון', 'לא להפסיק עד השנייה האחרונה');
  await ui.fact(FACTS.wEndure.title, FACTS.wEndure.points);
  await talkScene(game, guy, () => ui.talk(guy.name, 'עכשיו מחזיקות. לא אגיד כמה זמן.'));
  state.hold = await enduranceHold(ui, { min: 12, max: 18, fem: true });
  ui.announce(state.hold.score > 0.97 ? 'החזקת עד הסוף' : 'הורדת לפני הסוף', 'הזמן לא הוצג');
  game.setClock('יום 2', 13 * 60);
  ui.setObjective('משימה מכנית ומבחן', 'המנגנון והשאלות של המשחק');
  await talkScene(game, guy, () => ui.talk(guy.name, 'משימה מכנית. מנגנון שלא ראיתן. אחר כך מבחן על החומר מאתמול.'));
  state.mech = await partsTask(ui, { title: 'משימה מכנית', parts: MECHANISM.parts, dark: false, seconds: 30, demo: 10 });
  state.bookletTest = await quiz(ui, { eyebrow: 'מבחן על החומר', questions: BOOKLET.questions, seconds: 60 });
  game.save('day2');
}

// ---------- מורן ורוכב שמיים ----------

async function spotted(game) {
  const { ui, people, state } = game;
  const rasar = people.staff.rasar;
  game.setClock('טירונות תותחנים', 18 * 60);
  await ui.fact(FACTS.moranWho.title, FACTS.moranWho.points);
  await goTalk(game, rasar, 'rasar', 'שבוע בטירונות', 'שבטה · המ״כ מסתכל');
  const a = await ask(game, 'אני', 'בדיקת ציוד בבוקר. חסרה לך מימייה.', ['מודיע למ״כ מיד ולוקח אחריות', 'לוקח בשקט מחבר שישן', 'מקווה שלא יבדקו'], [1, 0, 0.3]);
  const b = await ask(game, 'אני', 'בריצת הבוקר מישהו מהמחלקה נתקע מאחור.', ['נשאר איתו ומדרבן אותו עד הסוף', 'ממשיך בקצב שלי', 'צוחק עליו עם החבר׳ה'], [1, 0.5, 0]);
  const c = await ask(game, 'אני', 'מבחן ריצה של המחלקה.', ['נותן הכול עד הקו', 'רץ בקצב נוח', 'מתלונן על כאב ועוצר'], [1, 0.4, 0]);
  state.spot = a.score + b.score + c.score;
  await talkScene(game, rasar, async () => {
    if (state.spot >= 2) {
      await ui.talk(rasar.name, 'הסגל הפיקודי העביר שמות לגיבוש של מורן ורוכב שמיים. אתה ברשימה. יומיים.');
    } else {
      await ui.talk(rasar.name, 'הסגל העביר שמות לגיבוש של היחידות המיוחדות. אתה לא ברשימה הפעם.');
      state.notSpotted = true;
    }
  });
  if (state.notSpotted) {
    game.save('spotted');
    game.jumpTo('results');
    return;
  }
  game.hud.setBib(state.bib);
  await ui.fact(FACTS.moranDays.title, FACTS.moranDays.points);
  game.save('spotted');
}

async function day1(game) {
  const { ui, sky, drills, state, people, player } = game;
  const guy = people.staff.guy;
  sky.setTime('day');
  game.setClock('יום 1', 7 * 60);
  ui.setObjective('ריצה', '2,000 מ׳');
  await ui.fact('ריצות', ['לפי אתר הכנה (Xpert, ללא תאריך): ביום הראשון ריצות, זחילות ארוכות, שקי חול אישית ובקבוצה, אלונקה סוציומטרית ומשימות מנהיגות.', 'של המשחק: המרחק (2,000 מ׳), זמן היעד והחלוקה לשעות.']);
  const r = await drills.thresholdRun({ title: 'ריצה', total: MORAN_RUN.total, limit: MORAN_RUN.limit });
  state.run = r;
  ui.announce(`ריצה: ${fmt(r.time)}`, `היעד של המשחק ${fmt(MORAN_RUN.limit)}`);

  game.setClock('יום 1', 9 * 60);
  toPit(game, guy);
  await talkScene(game, guy, () => ui.talk(guy.name, 'זחילות ושקי חול. סדרי הגעה.'));
  state.crawl = await drills.lapDrill('combined', 120, guy.name, { stopAt: 2, title: 'זחילות ושק אישי' });

  game.setClock('יום 1', 11 * 60);
  await talkScene(game, guy, () => ui.talk(guy.name, 'עכשיו בקבוצה. פירמידה של שקים. כולם סוחבים.'));
  const p = await drills.pyramid();
  state.pyramid = clamp01((p?.carried ?? 0) / 4);

  game.setClock('יום 1', 14 * 60);
  toPit(game, guy);
  await talkScene(game, guy, () => ui.talk(guy.name, 'אלונקה סוציומטרית. ספרינט לקונוס וחזרה. הראשונים מרימים.'));
  const [s] = await drills.stretcherDrill(1, guy.name);
  state.stretcherRank = s?.rank ?? 6;

  // Leadership: lead the team to a point.
  game.setClock('יום 1', 16 * 60);
  const goal = SPOTS.circle;
  await talkScene(game, guy, () => ui.talk(guy.name, `${state.bib}, אתה מוביל. תביא את הצוות לנקודה המסומנת. אני רק מסתכל.`));
  const a = await ask(game, 'אני', 'לפני שזזים.', ['מסביר לכולם את המטרה ומחלק תפקידים: מוביל, מאסף, נושא מים', 'פשוט מתחיל ללכת', 'שואל מי רוצה להוביל במקומי'], [1, 0.3, 0.5]);
  ui.setObjective('הובל את הצוות לנקודה', 'הצוות הולך אחריך');
  game.setTarget(groundTarget(goal));
  people.teammates.forEach((t, i) => t.walkTo([{ x: goal.x + (i % 4) - 1.5, z: goal.z + 2 + Math.floor(i / 4) }], { speed: 1.4 + i * 0.05, pose: 'stand' }));
  let asked = false;
  let b = { score: 0.5 };
  await game.waitUntil(() => {
    if (!asked && Math.hypot(player.x - goal.x, player.z - goal.z) < 18) {
      asked = true;
      ask(game, 'אני', 'באמצע הדרך אחד מהצוות נתקע מאחור עם הג׳ריקן.', ['עוצר את כולם, מחכה ומחלק את הציוד שלו', 'ממשיך, הוא יסתדר', 'צועק עליו שיזדרז'], [1, 0.2, 0.3]).then((res) => {
        b = res;
      });
    }
    return near(goal, 4)(player) && !ui.modalOpen && asked;
  });
  game.setTarget(null);
  state.leader = mean([a.score, b.score]);
  ui.announce('הגעתם לנקודה', 'המגבש רושם');
  game.save('day1');
}

async function orient(game) {
  const { ui, state, people } = game;
  const guy = people.staff.guy;
  game.setClock('יום 2', 9 * 60);
  await ui.interlude('יום 2 · 09:00 · כיתה. מטוסים, מפות וקוביות.', 1800);
  ui.setObjective('יום 2 · התמצאות', 'כיוון טיסה · מפה · צורות');
  await talkScene(game, guy, () => ui.talk(guy.name, 'היום ראש. שלושה סבבים על זמן, ואחריהם שאלון קצר.'));
  state.orient = await orientation(ui, { seconds: 30 });
  state.psycho = await quiz(ui, {
    eyebrow: 'שאלון פסיכוטכני קצר (של המשחק)',
    seconds: 45,
    questions: [
      { q: 'מה המספר הבא: 3, 6, 12, 24, ?', choices: ['36', '48', '30'], answer: 1 },
      { q: 'כל הקורות ארוכות. חלק מהקורות ירוקות. מה בטוח נכון?', choices: ['כל הדברים הירוקים ארוכים', 'חלק מהדברים הירוקים ארוכים', 'אין דבר ירוק שהוא ארוך'], answer: 1 },
      { q: 'מטוס טס צפונה, פונה 90° ימינה ואחר כך 180°. לאן הוא טס עכשיו?', choices: ['מזרח', 'דרום', 'מערב'], answer: 2 },
    ],
  });
  const o = state.orient;
  ui.announce('התמצאות', `מטוס ${Math.round(o.plane * 100)}% · מפה ${Math.round(o.map * 100)}% · צורות ${Math.round(o.cube * 100)}%`);
  game.save('orient');
}

// ---------- Socio and interview (all routes) ----------

async function socio(game) {
  const { ui, state, people } = game;
  game.setClock(fem(state) ? 'יום 2' : 'יום 3', fem(state) ? 15 * 60 : 12 * 60);
  ui.setObjective('שאלון סוציומטרי', fem(state) ? 'מי הכי מתאימה ליחידה' : 'מי הכי מתאים ליחידה');
  if (!fem(state)) await ui.fact(FACTS.interview.title, FACTS.interview.points);
  state.socio = await socioRank(ui, people.teammates, { fem: fem(state) });
  game.save('socio');
}

async function interview(game) {
  const { ui, state, people, player } = game;
  const unit = unitOf(state);
  const guy = people.staff.guy;
  const circle = SPOTS.circle;
  game.setClock(unit === 'yahalom' ? 'יום 3' : 'יום 2', 16 * 60);
  guy.place(circle.x, circle.z - 2, 0).setPose('stand');
  player.teleport(circle.x + 5, circle.z + 5, Math.PI / 4);
  ui.setObjective(fem(state) ? 'גשי לראיון' : 'גש לראיון', fem(state) ? 'מול מגבשת אחת' : 'מול מגבש אחד');
  game.setTarget(groundTarget(circle));
  await game.waitZone(near(circle, 4));
  game.setTarget(null);
  const scores = [];
  await talkScene(game, guy, async () => {
    if (unit === 'yahalom') {
      const q = INTERVIEW.yahalom;
      scores.push((await ask(game, guy.name, q[0].q, q[0].choices, q[0].scores)).score);
      const mistake = (state.weapon?.errors ?? 0) > 0;
      const w = mistake ? INTERVIEW.weaponMistake : INTERVIEW.weaponClean;
      const wa = await ask(game, guy.name, w.q, w.choices, w.scores);
      scores.push(wa.score);
      if (mistake && wa.i === 1) state.honest = true;
      const n = await ask(game, guy.name, q[1].q, q[1].choices, q[1].scores);
      scores.push(n.score);
      await ui.fact(FACTS.noQuit.title, FACTS.noQuit.points);
      // Who helped most in the minefield? Checked against what happened there.
      const mf = state.minefield;
      // Random order, so the right name is not always the first answer.
      const names = [...new Set([mf?.best, mf?.worst].filter(Boolean))].sort(() => Math.random() - 0.5);
      const choices = [...names, 'אני', 'אף אחד'];
      const sc = [...names.map((nm) => (nm === mf?.best ? 2 : 0.3)), 0.6, 0.4];
      scores.push((await ask(game, guy.name, 'מי בצוות הכי תרם בשדה המוקשים?', choices, sc)).score);
    } else if (unit === 'yahalomW') {
      for (const q of INTERVIEW.yahalomW) scores.push((await ask(game, guy.name, q.q, q.choices, q.scores)).score);
      const n = INTERVIEW.yahalom[1];
      scores.push((await ask(game, guy.name, 'אם תתקבלי, לא תוכלי לוותר. מה את אומרת?', n.choices, n.scores)).score);
    } else {
      const q = INTERVIEW.moran[0];
      scores.push((await ask(game, guy.name, q.q, q.choices, q.scores)).score);
      const p = INTERVIEW.moranPick;
      const c = await game.ui.talk(guy.name, p.q, p.choices);
      state.prefer = c === 0 ? 'moran' : c === 1 ? 'rochev' : Math.random() < 0.5 ? 'moran' : 'rochev';
      state.preferAny = c === 2;
    }
    await ui.talk(guy.name, 'תודה. התשובות בסוף.');
  });
  state.interview = mean(scores) / 2;
  if (unit === 'yahalomW') await ui.fact(FACTS.wTip.title, FACTS.wTip.points);
  game.save('interview');
}

// ---------- Scores (the game's own) ----------

function stretcherScore(state) {
  const r = state.stretcherRank;
  if (!r) return 0.5;
  return r <= 4 ? 1 : r <= 6 ? 0.7 : 0.5;
}

function partsScore(r) {
  if (!r) return 0.5;
  return (r.done ? Math.max(0.3, 1 - r.errors * 0.12) : 0.25) * (r.bibRight === false ? 0.85 : 1);
}

function mazeScore(m) {
  if (!m) return 0.5;
  return m.done ? clamp01(1 - 0.03 * Math.max(0, m.moves - m.best)) : 0.2;
}

function minefieldScore(r) {
  if (!r) return 0.5;
  if (!r.done) return clamp01(0.15 + 0.1 * r.pos);
  return clamp01(1 - 0.04 * Math.max(0, r.turns - 11) - 0.15 * r.touches - 0.2 * r.spoke);
}

function runScore(r, limit) {
  if (!r) return 0.5;
  return r.time <= limit ? clamp01(0.7 + (0.3 * (limit - r.time)) / (limit * 0.2)) : clamp01(1 - (r.time - limit) / limit);
}

function parts(state, stats) {
  const unit = unitOf(state);
  const stopsPenalty = Math.min(0.25, 0.03 * (stats.stops ?? 0));
  if (unit === 'yahalom') {
    return {
      physical: clamp01(mean([runScore(state.run, RUN.limit), relative(state.tzukon), counted(state.tzukon), relative(state.crawl), stretcherScore(state)]) - stopsPenalty),
      head: mean([partsScore(state.weapon), state.sandbox?.score, state.tests?.booklet, state.tests?.aerial, mazeScore(state.tests?.maze), 0.6 * (state.pitMemory ?? 0.5) + 0.4 * (state.pitDug ?? 0.5)]),
      team: mean([minefieldScore(state.minefield), minefieldScore(state.minefield), state.socio, state.stretcherChoice]),
      interview: state.interview ?? 0.5,
    };
  }
  if (unit === 'yahalomW') {
    return {
      physical: clamp01(mean([state.tzukonW?.score, relative(state.crawl), stretcherScore(state), relative(state.march), state.hold?.score, state.fit]) - stopsPenalty),
      head: mean([partsScore(state.tasksW?.weapon), state.tasksW?.sandbox?.score, partsScore(state.mech), state.bookletTest]),
      team: mean([state.discussion, state.camp, state.socio, state.intro, state.medical]),
      interview: state.interview ?? 0.5,
    };
  }
  const o = state.orient ?? {};
  return {
    physical: clamp01(mean([runScore(state.run, MORAN_RUN.limit), relative(state.crawl), state.pyramid, stretcherScore(state)]) - stopsPenalty),
    head: 0.8 * mean([o.plane, o.map, o.cube]) + 0.2 * (state.psycho ?? 0.5),
    team: mean([state.leader, state.pyramid]),
    interview: state.interview ?? 0.5,
  };
}

function totalScore(state, stats) {
  const w = WEIGHTS[unitOf(state)];
  const p = parts(state, stats);
  return w.physical * p.physical + w.head * p.head + w.team * p.team + w.interview * p.interview;
}

function outcomeFor(state, stats) {
  const unit = unitOf(state);
  if (unit === 'yahalom') {
    if (state.skipped) return OUTCOMES.skipped;
    if (state.thresholdFail) return OUTCOMES.threshold;
    if (state.quit) return OUTCOMES.quit;
  } else if (unit === 'yahalomW') {
    if (state.skipped) return OUTCOMES.skippedW;
    if (state.quit) return OUTCOMES.quitW;
  } else if (state.notSpotted) return OUTCOMES.notSpotted;
  state.total = totalScore(state, stats);
  const pass = state.total >= LINE[unit];
  if (unit === 'yahalom') return pass ? OUTCOMES.accepted : OUTCOMES.battalion;
  if (unit === 'yahalomW') return pass ? OUTCOMES.lochemet : OUTCOMES.otherCombat;
  return pass ? (state.prefer === 'rochev' ? OUTCOMES.rochev : OUTCOMES.moran) : OUTCOMES.artillery;
}

const PASSED = new Set([OUTCOMES.accepted.title, OUTCOMES.lochemet.title, OUTCOMES.moran.title, OUTCOMES.rochev.title]);

async function results(game) {
  const { ui, state, drills, sky } = game;
  const unit = unitOf(state);
  const stats = { ...(state.stats ?? {}), ...drills.stats };
  const outcome = outcomeFor(state, stats);
  const finished = !state.skipped && !state.thresholdFail && !state.quit && !state.notSpotted;
  const passed = PASSED.has(outcome.title);
  const pct = (v) => `${Math.round(clamp01(v) * 100)}%`;
  const lines = [];
  if (finished) {
    const p = parts(state, stats);
    const w = WEIGHTS[unit];
    const headName = unit === 'moran' ? 'התמצאות ופסיכוטכני' : 'טכני וראש';
    lines.push([`פיזי (${Math.round(w.physical * 100)}%)`, pct(p.physical)]);
    lines.push([`${headName} (${Math.round(w.head * 100)}%)`, pct(p.head)]);
    lines.push([`צוות (${Math.round(w.team * 100)}%)`, pct(p.team)]);
    lines.push([`ראיון (${Math.round(w.interview * 100)}%)`, pct(p.interview)]);
    lines.push([`סך הכול · הקו ${pct(LINE[unit])} (של המשחק)`, pct(state.total)]);
  } else if (state.thresholdFail && state.run) {
    lines.push(['ריצת כניסה', `${fmt(state.run.time)} · הסף של המשחק ${fmt(RUN.limit)}`]);
  } else if (state.notSpotted) {
    lines.push(['שלוש ההחלטות בטירונות', `${Math.round((state.spot ?? 0) * 10) / 10} מתוך 3 · צריך 2 (של המשחק)`]);
  }
  saveResults('yahalom', { unit, outcome: outcome.title, passed, total: state.total ?? 0 });
  if (finished) unlock('yahalom-done');
  if (passed) unlock('yahalom-in');
  if (state.honest) unlock('yahalom-honest');
  game.save('results');
  sky.setTime('day');
  game.setDay(UNITS[unit].base);

  // The route's background card before the answer.
  if (unit === 'yahalom' && finished) await ui.fact(FACTS.rate.title, FACTS.rate.points);
  if (unit === 'yahalom' && !finished) await ui.fact(FACTS.where.title, FACTS.where.points);
  if (unit === 'yahalomW') await ui.fact(FACTS.wNow.title, FACTS.wNow.points);
  if (unit === 'moran' && finished) await ui.fact(FACTS.moranTrain.title, FACTS.moranTrain.points);
  if (unit === 'moran') await ui.fact(FACTS.dia.title, FACTS.dia.points);

  const time = finished ? 'בסוף הגיבוש · מסדר (איך ומתי מודיעים, של המשחק)' : state.skipped ? 'בטירונות' : 'באותו יום, בטירונות';
  if (finished) await ui.interlude('כל המתגבשים במסדר. מפקד הגיבוש מחזיק דף.', 2400);
  const readOut = [];
  if (finished) {
    // Everyone else who passed goes to the route's unit (Moran / Rochev Shamayim on the artillery route, also when you
    // did not pass); your own tile shows where you go.
    const yes = unit === 'moran' ? 'מורן / רוכב שמיים' : 'יהל״ם';
    const mine = unit === 'moran' && passed ? outcome.title : yes;
    const no = unit === 'moran' ? 'תותחנים' : unit === 'yahalomW' ? 'יעד לחימה אחר' : 'גדודי הנדסה';
    const places = unit === 'moran' ? [yes, no, no, no, no, no, yes, no] : [yes, no, no, yes, no, no, no, yes];
    const numbers = new Set();
    while (numbers.size < places.length) {
      const n = String(100 + Math.floor(Math.random() * 400));
      if (n !== state.bib) numbers.add(n);
    }
    [...numbers].forEach((n, i) => readOut.push([n, places[i]]));
    readOut.push([state.bib, passed ? mine : no]);
    readOut.sort((x, y) => Number(x[0]) - Number(y[0]));
  }
  const note = finished
    ? `המשקלות, הקו, הניקוד והמסדר הם של המשחק. במציאות לא מקבלים פירוט כזה.${unit === 'moran' ? ' השיבוץ בין מורן לרוכב שמיים לפי הראיון, וזה של המשחק.' : ''}`
    : 'כל הזמנים והספים במשחק הם של המשחק.';
  ui.setObjective(finished ? 'מסדר תוצאות' : 'התוצאה', UNITS[unit].card);
  const choice = await resultParade(ui, { bib: state.bib ?? '—', outcome, lines, time, readOut, note, iw: true, passed });
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'iw') window.location.href = '../interview-week/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = {
  pick,
  notice,
  run,
  booklet,
  night1,
  weapon,
  minefield,
  sandbox: sandboxStep,
  stretcher,
  tests,
  enlist,
  prep,
  tasks,
  evening,
  camp,
  day2,
  spotted,
  day1,
  orient,
  socio,
  interview,
  results,
};

function recover(game) {
  game.ui.releaseAll?.();
  document.getElementById('panel-layer')?.replaceChildren();
  document.getElementById('panel-layer')?.setAttribute('hidden', '');
  game.player.positionLocked = false;
  game.player.autoRun = false;
  game.setTarget(null);
  game.onAction = null;
  game.hud.setDrill(null, '');
  game.drills.resetBody?.();
}

export async function runFlow(game, startStep = 'pick') {
  const list = () => routeSteps(unitOf(game.state));
  let i = Math.max(0, list().indexOf(startStep));
  game.jumpTo = (step) => {
    i = list().indexOf(step) - 1;
  };
  for (; i < list().length; i++) {
    const step = list()[i];
    game.state.step = step;
    try {
      await HANDLERS[step](game);
    } catch (error) {
      console.error(`step "${step}" failed`, error);
      recover(game);
      game.ui.toast('משהו השתבש בחלק הזה, ממשיכים הלאה', 3000);
      game.save(step);
    }
    game.state.stats = { ...(game.state.stats ?? {}), ...game.drills.stats };
  }
}
