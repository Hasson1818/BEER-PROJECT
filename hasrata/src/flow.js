import { HOME_SPOTS, phone, sitAtDesk, leaveDesk } from '../../pilot-path/shared/home-screening.js';
import { smsPanel } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { TRACKS, PASS, FACTS, UNITS, FORM, craftOf, workOf, judgeFolder, judgeDocFolder } from './content.js';
import { dev, pct, wait, clamp } from './kit.js';
import { routeScreen, craftsBoard, calendarWait, zoomLobby, rollCall, formScreen, contradictionCard, factSheet, resultScreen } from './screens.js';
import { portfolioTable } from './folder.js';
import { stillsTask, shotPicture, scoreOf, NOTES } from './stills.js';
import { videoTask, judgeTakes, takeView } from './video.js';
import { cuttingTask, judgeCut, clipView, clipOf } from './cutting.js';
import { committee, docTalk, mindTalk } from './panel.js';
import { dawnDrill, dawnFrames } from './field.js';
import { drawDrill, drillCanvas } from './drill.js';
import { workPicture } from './works.js';

// מיון הסרטה ותיעוד מבצעי (report of 23.12.2026). Two routes in one line of steps:
//   sms (who am I, which camera) → craft (seven professions, three are played) → folder (twelve works, honest captions)
//   → waiting (30.12 to 17.1)
//   film: → zoom (join on time, the form while they look at your works) → call (it rings, or not) → eye (the task of your
//         profession) → panel (the committee opens your works and your shot)
//   documenter: → talk (three moments) → mind (a quiet talk)
//   both: → answer → epilogue (documenter only) → results

export const STEPS = ['sms', 'craft', 'folder', 'waiting', 'zoom', 'call', 'eye', 'panel', 'talk', 'mind', 'answer', 'epilogue', 'results'];
const isDoc = (game) => game.state.track === 'doc';
/** What belongs to one try only. */
const RUN_KEYS = ['folderResult', 'form', 'call', 'eye', 'panel', 'talk', 'mind', 'final', 'unit', 'epilogue', 'out'];

// ---------- Dev only ----------

const devParams = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;

/** ?step=…&craft=stills|video|edit&track=doc: fill what the skipped steps would have set, with a good run. */
function devFill(game) {
  if (!import.meta.env.DEV || !game.resume?.devStep) return;
  const { state } = game;
  const track = state.track ?? (devParams.get('track') === 'doc' ? 'doc' : 'film');
  const craft = state.craft ?? (craftOf(devParams.get('craft'))?.play ? devParams.get('craft') : 'stills');
  const doc = track === 'doc';
  const shot = (id, cut = false) => ({ id, caption: 'shot', cut });
  const folder = doc ? [shot('grandma'), shot('skate'), shot('rain')]
    : { stills: [shot('grandma'), shot('goal2'), shot('rain')], video: [shot('skate'), shot('roof'), shot('long', true)], edit: [{ id: 'ad', caption: 'edited' }, { id: 'skate', caption: 'edited' }, { id: 'long', caption: 'edited', cut: true }] }[craft];
  const pick = (id, k) => ({ id: FORM.find((f) => f.id === id).options[k].id, back: FORM.find((f) => f.id === id).options[k].back });
  const good = {
    stills: () => {
      const shots = [['guide', 'side', { x: 490, y: 158, w: 620 }], ['fighter', 'back', { x: 400, y: 60, w: 760 }], ['force', 'back', { x: 470, y: 120, w: 960 }]].map(([note, stand, frame]) => {
        const checks = NOTES.find((n) => n.id === note).judge(frame, stand);
        return { note, stand, frame, checks, score: scoreOf(checks) };
      });
      return { kind: 'stills', shots, score: shots.reduce((a, s) => a + s.score, 0) / 3 };
    },
    video: () => ({ kind: 'video', ...judgeTakes([{ t: 1, size: 'wide', side: 'a' }, { t: 5, size: 'medium', side: 'a' }, { t: 13.4, size: 'close', side: 'a' }]) }),
    edit: () => {
      const cut = [{ id: 'open' }, { id: 'lift', trim: true }, { id: 'flag' }];
      return { kind: 'edit', cut, dropped: ['knot', 'look'], ...judgeCut(cut) };
    },
  };
  const at = STEPS.indexOf(game.resume.devStep);
  const fill = { track, craft: doc ? null : craft, combat: doc, ...(at > STEPS.indexOf('folder') ? { folder } : {}) };
  if (at > STEPS.indexOf('waiting')) fill.folderResult = doc ? judgeDocFolder(folder) : judgeFolder(folder, craft);
  if (at > STEPS.indexOf('zoom') && !doc) fill.form = { strength: pick('strength', 0), weakness: pick('weakness', 0), angles: 2, score: 0.9 };
  if (at > STEPS.indexOf('call') && !doc) fill.call = 90;
  if (at > STEPS.indexOf('eye') && !doc) fill.eye = good[craft]();
  if (at > STEPS.indexOf('panel') && !doc) fill.panel = { share: 0.9, notes: [], flexible: true, credit: {}, insisted: false, worst: null };
  if (at > STEPS.indexOf('talk') && doc) fill.talk = { score: 1, camera: 0, said: 'people', notes: [], worst: null };
  if (at > STEPS.indexOf('mind') && doc) fill.mind = { score: 1, notes: [] };
  if (at > STEPS.indexOf('answer')) Object.assign(fill, { final: 92, out: 'in', unit: UNITS[0] });
  if (at > STEPS.indexOf('epilogue') && doc) fill.epilogue = { sun: 4, top: 3, helped: true, share: 0.4 };
  for (const [key, value] of Object.entries(fill)) if (state[key] === undefined) state[key] = value;
}

/** The run ends here: straight to the end card. */
function endAt(game, out) {
  game.state.out = out;
  game.save('epilogue'); // a refresh comes back to the end card
  game.jumpTo('results');
}

function home(game, { time = 'day', label, minutes }) {
  const { sky, world, player } = game;
  sky.setTime(time);
  world.setOutside(time);
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock(label, minutes);
}

// ---------- 1. The message ----------

async function sms(game) {
  const { ui, state } = game;
  home(game, { time: 'night', label: 'דצמבר', minutes: 19 * 60 + 20 });
  await ui.fadeIn();
  await phone(game, 'הודעה ממיטב');
  await smsPanel(ui, {
    from: 'מיטב',
    time: 'דצמבר · 19:20',
    text: ['אפשר להתמיין לתפקידי הסרטה ותיעוד.', 'כדי להתחיל צריך להגיש תיק עבודות במקצוע ייעודי, בקישור המצורף. עד 30.12.', '(נוסח ההודעה והתאריך האחרון של המשחק)'],
    label: 'לפתוח את הקישור',
  });
  const profile = loadResults('tzav-rishon')?.profile ?? null;
  const r = await routeScreen(game, { profile });
  Object.assign(state, r);
  for (const key of [...RUN_KEYS, 'craft', 'folder']) delete state[key];
  const f = r.track === 'doc' ? FACTS.docStart : FACTS.start;
  await ui.fact(f.title, f.points);
  await sitAtDesk(game, 'לסדר את התיק במחשב');
  game.save('sms');
}

// ---------- 2. The profession ----------

async function craft(game) {
  const { state } = game;
  if (isDoc(game)) {
    state.craft = null;
    return game.save('craft');
  }
  const id = await craftsBoard(game);
  if (id !== state.craft) delete state.folder;
  state.craft = id;
  game.save('craft');
}

// ---------- 3. The light table ----------

async function folder(game) {
  const { state } = game;
  for (const key of RUN_KEYS) delete state[key];
  state.folder = await portfolioTable(game, { craft: state.craft, doc: isDoc(game), start: state.folder ?? [] });
  leaveDesk(game);
  game.save('folder');
}

// ---------- 4. Two and a half weeks ----------

async function waiting(game) {
  const { state, ui } = game;
  const doc = isDoc(game);
  state.folderResult = doc ? judgeDocFolder(state.folder) : judgeFolder(state.folder, state.craft);
  await calendarWait(game, {
    from: new Date(2026, 11, 30),
    days: 18,
    folder: state.folder,
    lines: ['עדות (02.2024): מי ששלחה ב־30.12 קיבלה זימון ב־17.1, ליום מיון ב־25.1.', ...(doc ? ['על המתנה במיון התיעוד לא נמצא מקור, אז לקחנו את אותם תאריכים.'] : [])],
  });
  home(game, { label: '17 בינואר', minutes: 16 * 60 + 10 });
  await phone(game, 'אולי זו התשובה על התיק');
  const ok = state.folderResult.passed;
  await smsPanel(ui, {
    from: 'מיטב',
    time: '17.1 · 16:10',
    text: ok
      ? [doc ? 'התיק שלך עבר. הוזמנת לריאיון אישי בזום ב־25.1.' : 'התיק שלך עבר. הוזמנת ליום מיון בזום ב־25.1, בשעה 09:00.', '(נוסח ההודעה של המשחק)']
      : ['תודה ששלחת תיק. הפעם לא נמשיך איתך במיון.', '(נוסח ההודעה של המשחק)'],
    label: ok ? 'אני אהיה שם' : 'הבנתי',
  });
  if (!ok) return endAt(game, 'folder');
  game.save('waiting');
}

// ---------- 5. The morning of the Zoom ----------

async function zoom(game) {
  const { state, ui } = game;
  if (isDoc(game)) return game.save('zoom');
  home(game, { label: '25 בינואר', minutes: 8 * 60 + 30 });
  dev('לקום');
  let late = 0;
  while (late < 2) {
    game.setClock('25 בינואר', 8 * 60 + 30 + late * 12);
    const k = await ui.talk('השעון המעורר', late ? '08:42. שיחת הפתיחה בעוד 18 דקות.' : '08:30. שיחת הפתיחה בזום ב־09:00.', ['לקום', 'עוד 12 דקות']);
    if (k === 0) break;
    late++;
  }
  dev(null);
  if (late === 2) {
    await ui.interlude('עוד רגע אחד בעיניים עצומות…', 1700);
    game.setClock('25 בינואר', 9 * 60 + 26);
    await ui.talk('אני', '09:26. השיחה התחילה בלעדיי.');
    return endAt(game, 'noshow');
  }
  await sitAtDesk(game, 'להתחבר לזום לפני 09:00');
  const lobby = await zoomLobby(game, { minutes: late ? 5 : 9 });
  if (!lobby.joined) {
    leaveDesk(game);
    game.setClock('25 בינואר', 9 * 60 + 2);
    await ui.talk('אני', '09:02. בדקתי מצלמה ומיקרופון, ולא לחצתי על "להצטרף".');
    return endAt(game, 'noshow');
  }
  await rollCall(game, { craft: state.craft, missing: lobby.missing });
  state.form = await formScreen(game, { folder: state.folder });
  await contradictionCard(game);
  leaveDesk(game);
  game.save('zoom');
}

// ---------- 6. The phone that rings, or does not ----------

/** The clock on the wall runs from one hour to another in a few seconds. */
async function runClock(game, label, from, to, seconds) {
  const start = performance.now();
  for (;;) {
    const k = clamp((performance.now() - start) / (seconds * 1000));
    game.setClock(label, Math.round(from + (to - from) * k));
    if (k >= 1) return;
    await wait(80);
  }
}

async function call(game) {
  const { state, ui } = game;
  if (isDoc(game)) return game.save('call');
  // The committee decides on the same day, by the folder and the form (official). The weights are the game's.
  state.call = Math.round(0.6 * state.folderResult.score + 40 * state.form.score);
  const label = '25 בינואר';
  home(game, { label, minutes: 10 * 60 + 40 });
  ui.setObjective('הטופס נשלח. עכשיו מחכים', 'הוועדה מחליטה היום אם תגיע/י לריאיון');
  await runClock(game, label, 10 * 60 + 40, 11 * 60 + 20, 5);
  if (state.call >= PASS.call) {
    await phone(game, 'מספר לא מוכר');
    await ui.talk('הטלפון', 'שלום, זה מהמיון להסרטה. עברת לשלב הבא. קודם תרגיל קצר, ואחריו ועדה. מתאים עכשיו?', ['כן. אני ליד המחשב']);
    ui.toast('עדות (05.2023): מועמדת אחת חיכתה 40 דקות, ואחרים 3 שעות', 3600);
    return game.save('call');
  }
  ui.setObjective('עדיין מחכים', 'אחת חיכתה 40 דקות, ואחרים 3 שעות (עדות, 05.2023)');
  await runClock(game, label, 11 * 60 + 20, 16 * 60 + 5, 6);
  await phone(game, 'לא שיחה. הודעה');
  await smsPanel(ui, { from: 'מיטב', time: '25.1 · 16:05', text: ['תודה שהשתתפת ביום המיון. לא עברת לשלב הריאיון.', '(נוסח ההודעה של המשחק)'] });
  endAt(game, 'call');
}

// ---------- 7. The eye ----------

const TASKS = { stills: stillsTask, video: videoTask, edit: cuttingTask };

async function eye(game) {
  const { state, ui } = game;
  if (isDoc(game)) return game.save('eye');
  await sitAtDesk(game, `התרגיל: ${craftOf(state.craft).short ?? craftOf(state.craft).name}`);
  state.eye = await TASKS[state.craft](game);
  await ui.fact(FACTS.eye.title, FACTS.eye.points);
  game.save('eye');
}

// ---------- 8. The committee ----------

async function panel(game) {
  const { state } = game;
  if (isDoc(game)) return game.save('panel');
  state.panel = await committee(game, { folder: state.folder, product: state.eye, form: state.form, craft: state.craft });
  leaveDesk(game);
  game.save('panel');
}

// ---------- The documenter's two talks ----------

async function talk(game) {
  const { state } = game;
  if (!isDoc(game)) return game.save('talk');
  home(game, { label: '25 בינואר', minutes: 9 * 60 + 50 });
  await sitAtDesk(game, 'הריאיון האישי מתחיל בזום');
  state.talk = await docTalk(game);
  if (state.talk.camera >= 2 || state.talk.score < 0.5) {
    leaveDesk(game);
    return endAt(game, state.talk.camera >= 2 ? 'camera' : 'talk');
  }
  game.save('talk');
}

async function mind(game) {
  const { state, ui } = game;
  if (!isDoc(game)) return game.save('mind');
  await ui.interlude('כמה ימים אחר כך. שיחה אחת, שקטה…', 1500);
  state.mind = await mindTalk(game, { said: state.talk.said });
  leaveDesk(game);
  game.save('mind');
}

// ---------- 9. The answer ----------

async function answer(game) {
  const { state, ui } = game;
  const doc = isDoc(game);
  const f = state.folderResult.score;
  // The game's own weights.
  state.final = Math.round(doc ? 0.2 * f + 45 * state.talk.score + 35 * state.mind.score : 0.2 * f + 30 * state.eye.score + 50 * state.panel.share);
  let out = state.final >= PASS.final ? 'in' : doc ? 'mind' : 'panel';
  // Each talk has to stand on its own: a perfect folder does not cover for an empty interview.
  if (doc && state.mind.score < PASS.talk) out = 'mind';
  if (!doc && state.panel.share < PASS.talk) out = 'panel';
  if (!doc && state.panel.insisted) out = 'lie';
  else if (!doc && out === 'in') {
    if (state.eye.score < 0.6) out = state.panel.flexible ? 'other' : 'quit'; // a strong talk, a weak eye: another role
  }
  state.out = out;
  const passed = out === 'in' || out === 'other';
  if (passed && !doc) state.unit = UNITS[Math.floor(Math.random() * UNITS.length)];
  await ui.interlude('עוברים כמה שבועות…', 1500);
  home(game, { label: 'פברואר', minutes: 17 * 60 + 5 });
  await phone(game, 'מיטב. זו התשובה');
  await smsPanel(ui, {
    from: 'מיטב',
    time: 'פברואר · 17:05',
    text: [
      !passed ? (doc ? 'תודה שהשתתפת במיון לתיעוד המבצעי. לא התקבלת.' : 'תודה שהשתתפת במיון להסרטה. לא התקבלת.')
        : doc ? 'עברת את המיון לתיעוד המבצעי.'
          : out === 'other' ? `עברת! שובצת להסרטה: ${state.unit}. התפקיד: הפקת וידאו.` : `עברת! שובצת להסרטה: ${state.unit}. התפקיד: ${craftOf(state.craft).short ?? craftOf(state.craft).name}.`,
      doc ? '(נוסח ההודעה של המשחק. איך מודיעים במיון לתיעוד: לא נמצא מקור)' : '(נוסח ההודעה של המשחק. שהתשובה מגיעה במסרון ממיטב: רשמי, 23.06.2025)',
    ],
  });
  if (doc && passed) await ui.fact(FACTS.clearance.title, FACTS.clearance.points);
  if (!passed) return endAt(game, out);
  game.save('answer');
}

// ---------- 10. The documenter's epilogue ----------

async function epilogue(game) {
  const { state, ui } = game;
  if (isDoc(game)) {
    await ui.interlude('קפיצה קדימה: החודש השמיני בהכשרה…', 1700);
    state.epilogue = await dawnDrill(game);
  }
  game.save('epilogue');
}

// ---------- 11. The end card ----------

const STAYS = 'השיבוץ שכבר היה לך נשאר (רשמי, 15.12.2025, למתגייסי 08.2026–03.2027).';

function ending(state) {
  const name = state.craft ? craftOf(state.craft).short ?? craftOf(state.craft).name : '';
  const worst = state.panel?.worst;
  const credit = state.panel?.credit?.kind === 'false' && !state.panel.insisted ? ['כיתוב אחד בתיק לא היה נכון. זה הוריד, וההודאה החזירה את הרוב (במשחק).'] : [];
  const hurt = worst ? `השאלה שהכי הורידה: ${worst.q}` : state.eye && state.eye.score < 0.6 ? 'מה הכי הוריד: התרגיל. מה שיצא לא עשה את מה שהפתק ביקש.' : 'מה הכי הוריד: נימוקים כלליים מדי.';
  switch (state.out) {
    case 'in':
      return state.track === 'doc'
        ? { headline: 'התקבלת לתיעוד המבצעי', detail: ['רשמי (20.10.2026): שמונה חודשי הכשרה. קודם לוחמים, ורק אחר כך צלמים.', 'רשמי (08.02.2026): שנתיים ושמונה חודשים של שירות.'] }
        : { headline: `התקבלת: ${name}`, detail: [`${state.unit}. היחידה הוגרלה מהרשימה הרשמית.`, ...credit, 'רשמי (06.01.2026): אחרי טירונות 02 יש הכשרה של כמה חודשים, לפי היחידה.'] };
    case 'other':
      return { headline: 'התקבלת, בתפקיד אחר', detail: [`ביקשת ${name}, וקיבלת הפקת וידאו ב${state.unit}. הריאיון היה חזק, התרגיל פחות, ואמרת שתלמד/י מה שצריך.`, 'זה קורה גם במציאות: מועמדת לגרפיקה התקבלה כמפיקת וידאו (עדות, 2024).'] };
    case 'folder':
      return { headline: 'התיק לא עבר', detail: [state.folderResult.reason, 'במציאות לא תמיד מסבירים: מועמדת אחת לא קיבלה סיבה (עדות, 2024).'] };
    case 'noshow':
      return { headline: 'לא התחברת בזמן', detail: ['רשמי (11.2021, ישן): מי שלא מתחבר/ת למיון מקוון נחשב/ת כמי שלא התייצב/ה, בלי מועד נוסף.'] };
    case 'call':
      return { headline: 'לא עברת לשלב הריאיון', detail: ['הוועדה החליטה באותו יום, לפי התיק והשאלון (רשמי, 23.06.2025).', state.folderResult.score < 75 ? `התיק: ${state.folderResult.reason}` : 'השאלון הוריד: תשובות כלליות על עצמך וטעויות בזוויות.'] };
    case 'lie':
      return { headline: 'לא התקבלת אחרי הריאיון', detail: ['כתבת כיתוב לא נכון, ועמדת עליו גם כששאלו. להודות בטעות היה שווה יותר (במשחק).', STAYS] };
    case 'quit':
      return { headline: 'לא התקבלת אחרי הריאיון', detail: ['אחרי התרגיל חשבו עליך לתפקיד אחר, אבל אמרת שאז את/ה מוותר/ת.', STAYS] };
    case 'camera':
      return { headline: 'המצלמה תמיד הייתה קודם', detail: ['ברוב הרגעים בחרת במצלמה לפני האנשים. בתפקיד הזה קודם לוחמים, ואחר כך מצלמים.', STAYS] };
    case 'talk':
      return { headline: 'לא עברת את הריאיון האישי', detail: [`השאלה שהכי הורידה: ${state.talk?.worst?.q ?? 'שלושת הרגעים'}`, STAYS] };
    case 'mind':
      return { headline: 'לא התקבלת אחרי הריאיונות', detail: ['התשובות לא הסתדרו זו עם זו, או שנשארו סגורות. כאן מחפשים כנות, ולא תשובה יפה (של המשחק).', STAYS] };
    default:
      return { headline: 'לא התקבלת אחרי הריאיון', detail: [hurt, STAYS] };
  }
}

function gatesOf(state) {
  const order = state.track === 'doc' ? ['folder', 'talk', 'mind', 'answer'] : ['folder', 'noshow', 'call', 'panel', 'answer'];
  const names = { folder: 'התיק', noshow: 'הזום', call: 'השיחה', panel: 'הוועדה', talk: 'ריאיון אישי', mind: 'ריאיון פסיכולוג', answer: 'התשובה' };
  const stop = { camera: 'talk', lie: 'panel', quit: 'panel' }[state.out] ?? state.out;
  const at = order.indexOf(stop);
  return order.map((key, k) => [names[key], at < 0 || k < at ? true : k === at ? false : null]);
}

/** Small prints for the end card: what you made in this run. */
function prints(state) {
  const out = (state.folder ?? []).slice(0, state.eye || state.epilogue ? 3 : 6).map((i) => workPicture(i.id, { cut: i.cut, className: 'hs-end-pic', label: workOf(i.id).name }));
  const canvasOf = (view) => {
    const canvas = drillCanvas(420);
    drawDrill(canvas, view);
    return canvas;
  };
  if (state.eye?.kind === 'stills') out.push(...state.eye.shots.map((s) => shotPicture(s, 'hs-end-pic')));
  if (state.eye?.kind === 'video') out.push(...state.eye.takes.filter(Boolean).map((x) => canvasOf(takeView(x, 2))));
  if (state.eye?.kind === 'edit') out.push(...state.eye.cut.map((i) => canvasOf(clipView(i, clipOf(i.id).shaky && !i.trim ? 3 : 2.4))));
  if (state.epilogue) out.push(...dawnFrames(state.epilogue).map((f) => f.firstChild));
  return out;
}

async function results(game) {
  const { state, ui } = game;
  state.out ??= 'panel';
  state.track ??= 'film';
  const doc = state.track === 'doc';
  const placed = state.out === 'in' || state.out === 'other';
  const { headline, detail } = ending(state);
  saveResults('hasrata', {
    outcome: state.out, headline, placed, track: state.track, craft: state.craft ?? null, unit: state.unit ?? null,
    folder: state.folderResult?.score ?? null, eye: state.eye?.score ?? null, interview: (doc ? state.talk?.score : state.panel?.share) ?? null, final: state.final ?? null,
  });
  unlock('hasrata-done');
  if (placed) unlock('hasrata-in');
  // A reason for every question of the committee: nothing was "because it is pretty".
  if (state.panel?.notes?.length && state.panel.notes.every((n) => n.score >= 2)) unlock('hasrata-why');
  game.save('epilogue');
  ui.setObjective('סוף המיון', headline);

  const lines = [];
  if (state.folderResult) lines.push(['התיק', `${state.folderResult.score} · רף ${PASS.folder}`]);
  if (state.form) lines.push(['השאלון', pct(state.form.score)]);
  if (state.eye) lines.push([{ stills: 'מסגרת ואור', video: 'שלושה שוטים', edit: 'שולחן העריכה' }[state.eye.kind], pct(state.eye.score)]);
  if (state.panel?.share != null) lines.push(['הוועדה', `${pct(state.panel.share)} · רף ${pct(PASS.talk)}`]);
  if (state.talk) lines.push(['הריאיון האישי', pct(state.talk.score)]);
  if (state.mind) lines.push(['ריאיון הפסיכולוג', `${pct(state.mind.score)} · רף ${pct(PASS.talk)}`]);
  if (state.final != null) lines.push(['הכול ביחד', `${state.final} · רף ${PASS.final}`]);

  let choice;
  do {
    choice = await resultScreen(game, {
      eyebrow: `${TRACKS[state.track].name}${state.craft ? ` · ${craftOf(state.craft).short ?? craftOf(state.craft).name}` : ''}`,
      headline,
      ok: placed,
      detail,
      gates: gatesOf(state),
      prints: prints(state),
      lines,
      note: 'הציונים, הרפים והמשקלות של המשחק. דפ״ר נדרש ומספר מתקבלים: לא נמצא מקור.',
      buttons: [
        ...(state.out === 'folder' ? [{ id: 'folder', label: 'לסדר את התיק מחדש' }] : []),
        { id: 'again', label: 'לנסות שוב', secondary: state.out === 'folder' },
        ...(doc ? [] : [{ id: 'craft', label: 'מקצוע אחר', secondary: true }]),
        { id: 'facts', label: 'עוד עובדות', secondary: true },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    });
    if (choice === 'facts') await factSheet(game);
  } while (choice === 'facts');

  if (choice === 'folder' || choice === 'craft') {
    unlock('persistence');
    for (const key of RUN_KEYS) delete state[key];
    game.save(choice === 'folder' ? 'craft' : 'sms'); // a refresh comes back to the same place
    game.jumpTo(choice);
  } else if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

const STEP_HANDLERS = { sms, craft, folder, waiting, zoom, call, eye, panel, talk, mind, answer, epilogue, results };
export const HANDLERS = Object.fromEntries(
  Object.entries(STEP_HANDLERS).map(([step, run]) => [
    step,
    (game) => {
      devFill(game);
      return run(game);
    },
  ]),
);
