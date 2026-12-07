import { HOME_SPOTS, phone, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import { FACTS, SMS_INVITE, BAG, COMMANDER, DOCTOR, MEDIC, PSYCH, INTERVIEW, TEACH_ORDER } from './content.js';
import { packBag, beepTest } from './screens.js';

// יום מיון מדריכי/ות כושר קרבי (official page 23.11.2022):
//   invite (the SMS, at home) → pack (the bag) → evening (sleep) → arrival (intake and the medics, בה״ד 8)
//   → lectures (the screening commander and the doctor) → beep (the beep test; below the bar the day ends)
//   → interview (the psychological interview) → results (the decision, the same day).

export const STEPS = ['invite', 'pack', 'evening', 'arrival', 'lectures', 'beep', 'interview', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

// The game's own numbers: the beep bars (women: about 40 per a prep site; men: the game's own), and the interview line.
const BEEP_BAR = { f: 40, m: 56 };
const PASS_INTERVIEW = 0.6;

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('יום א׳', 18 * 60 + 25);
  await ui.fadeIn();
  const who = await ui.talk('אני', 'סימנתי מדא״ג "ברצון גבוה" בשאלון ההעדפות. מי אני במשחק?', ['אני בת', 'אני בן']);
  state.who = who === 0 ? 'f' : 'm';
  await phone(game);
  await smsPanel(ui, SMS_INVITE);
  await ui.fact(FACTS.invite.title, FACTS.invite.points);
  const tzav = loadResults('tzav-rishon');
  if (tzav?.dapar != null && tzav.dapar < 30) ui.toast(`הדפ״ר שלך מהצו הראשון: ${tzav.dapar}. בדף התפקיד הסף הוא 30. במשחק ממשיכים בכל זאת.`, 4200);
  game.save('invite');
}

async function pack(game) {
  const { ui, state } = game;
  await ui.interlude('יום ד׳ בערב, יום לפני המיון…', 1600);
  game.setClock('יום ד׳', 21 * 60 + 40);
  const packed = await packBag(game);
  state.bag = [...packed];
  const missing = BAG.filter((b) => b.need && !packed.has(b.id));
  const extra = BAG.filter((b) => !b.need && !b.bonus && packed.has(b.id));
  if (!missing.length) ui.toast(extra.length ? `כל מה שצריך בתיק (ו${extra.map((b) => b.label).join(', ')} סתם מכבידים).` : 'כל מה שצריך בתיק.', 2600);
  else ui.toast(`שכחת: ${missing.map((b) => b.label).join(', ')}.`, 3200);
  game.save('pack');
}

async function evening(game) {
  const { ui, state } = game;
  await ui.fact(FACTS.bag.title, FACTS.bag.points);
  const k = await ui.talk('אני', 'השעה 22:15. יוצאים ב־05:45. מתי הולכים לישון?', [
    'עכשיו. שבע שעות לפחות',
    'אחרי עוד פרק אחד (00:30)',
    'יש משחק עם החבר׳ה (02:00)',
  ]);
  state.slept = [7.5, 5.2, 3.7][k];
  // The game's own: energy for the beep test from sleep, and a little from food.
  state.energy = [1, 0.82, 0.66][k];
  if (k > 0) await ui.talk('אני', '(ההנחיה הרשמית: לפחות 7 שעות שינה, כי "היום ארוך ומעייף". נראה מחר.)');
  game.save('evening');
}

async function arrival(game) {
  const { ui, state } = game;
  const bag = new Set(state.bag ?? []);
  await ui.interlude('יום ה׳, 05:45. אוטובוס לנתניה…', 1600);
  await leaveHome(game);
  game.setClock('יום ה׳', 7 * 60 + 25);
  const result = await roomScene(game, { place: 'מכון וינגייט · בה״ד 8 · 07:25', bg: 'kh-entrance', who: { name: 'שומר', title: 'בשער', icon: '💂' } }, async (api) => {
    await api.say('בוקר טוב. מיון מדא״ג? ישר, ואז שמאלה לאולם. הקליטה אצל החובשים.');
    api.setScene('אולם הקליטה · 07:40', { ...MEDIC }, 'kh-corridor');
    await api.say('שלום. זימון ושאלון רפואי חתום, בבקשה.');
    if (!bag.has('medical')) {
      await api.ask('השאלון הרפואי… נשאר על השולחן בבית.', ['אוי. אין לי אותו']);
      await api.say('בלי שאלון רפואי חתום על ידי רופא המשפחה אני לא יכול להכניס אותך למבחן. מצטער.');
      return { home: true };
    }
    if (!bag.has('callup')) await api.say('אין זימון מודפס? טוב, את/ה ברשימה. בפעם הבאה להביא.');
    await api.say('יופי. עכשיו בדיקת דופק ולחץ דם. שב/י רגע.');
    const high = Math.random() < (state.energy < 0.8 ? 0.35 : 0.12);
    if (high) {
      await api.say('הדופק קצת גבוה. תיגש/י לרופא, הוא נמצא כאן במקום.');
      api.setScene('חדר הרופא · 07:55', { ...DOCTOR }, 'kh-small-room');
      const calm = await api.ask('ישנת טוב? אכלת משהו? בוא/י ננשום רגע.', ['נושם/ת עמוק ומחכה', 'אומר/ת שהכול בסדר וממהר/ת לצאת']);
      await api.say(calm === 0 ? 'עכשיו 76. זה היה רק לחץ. אפשר להמשיך, בהצלחה.' : 'שב/י עוד חמש דקות. אני מודד שוב… 81. אפשר להמשיך.');
    } else await api.say('הכול תקין. לשבת באולם, עוד מעט שיחת פתיחה.');
    return { home: false };
  });
  if (result.home) {
    state.sentHome = true;
    game.save('beep');
    game.jumpTo('results');
    return;
  }
  // The game's own: no sport clothes, no food: less energy for the beep test.
  if (!bag.has('clothes')) {
    state.energy -= 0.15;
    await ui.talk('אני', 'ריצה בג׳ינס ובנעלי יום־יום. זה הולך להיות קשה.');
  }
  if (!bag.has('food')) state.energy -= 0.08;
  game.save('arrival');
}

async function lectures(game) {
  const { ui, state } = game;
  game.setClock(undefined, 8 * 60 + 15);
  await roomScene(game, { place: 'אולם בה״ד 8 · שיחת פתיחה · 08:15', bg: 'kh-interview', who: { ...COMMANDER } }, async (api) => {
    await api.say('בוקר טוב לכולם. אני מפקדת המיון. היום ארוך, אז שימו לב.');
    await api.say('קודם מבחן הביפים. יש רף מינימלי, ומי שלא עובר אותו לא ממשיך היום. אחר כך ריאיון אישי עם פסיכולוגית.');
    await api.say('בסוף היום תקבלו תשובה. מי שעובר מוזמן ליום הסברה.');
    api.setScene('אולם בה״ד 8 · 08:30', { ...DOCTOR });
    await api.say('מי שמרגיש לא טוב בזמן הריצה, עוצר ופונה אליי. אין גבורה במבחן הזה.');
    const q = await api.ask('שאלות?', ['שואל/ת: "אפשר למלא מים לפני הריצה?"', 'שותק/ת']);
    if (q === 0) {
      await api.say('בטח. שתו עכשיו, לא רגע לפני.', 'ד״ר עמית');
      if ((state.bag ?? []).includes('food')) state.energy = Math.min(1, state.energy + 0.03);
    }
  });
  await ui.fact(FACTS.day.title, FACTS.day.points);
  await ui.fact(FACTS.beep.title, FACTS.beep.points);
  game.save('lectures');
}

async function beep(game) {
  const { ui, state } = game;
  game.setClock(undefined, 9 * 60 + 10);
  const target = BEEP_BAR[state.who ?? 'm'];
  state.beepTarget = target;
  const r = await beepTest(game, { target, energy: Math.max(0.4, state.energy ?? 1) });
  state.shuttles = r.shuttles;
  state.beepLevel = r.level;
  state.beepPassed = r.passed;
  if (r.shuttles >= target + 12) unlock('madag-beep');
  if (!r.passed) {
    await roomScene(game, { place: 'המגרש · 09:30', bg: 'kh-entrance', who: { ...COMMANDER } }, async (api) => {
      await api.say(`${r.shuttles} מקצים. הרף לא הושג, ולכן היום שלך נגמר כאן. כל הכבוד שהגעת עד הסוף.`);
    });
    game.save('interview');
    game.jumpTo('results');
    return;
  }
  await ui.talk('אני', `${r.shuttles} מקצים. הרגליים רועדות, אבל עברתי. עכשיו לריאיון.`);
  game.save('beep');
}

async function interview(game) {
  const { state } = game;
  const bag = new Set(state.bag ?? []);
  game.setClock(undefined, 11 * 60 + 40);
  const result = await roomScene(game, { place: 'חדר ריאיון · 11:40', bg: 'kh-interview', who: { ...PSYCH } }, async (api) => {
    await api.say(`שלום, אני ${PSYCH.name}. נדבר על הדרכה, ועל למה דווקא כאן. אין תשובה נכונה, רק תשובה שלך.`);
    if (bag.has('recs')) await api.say('הבאת המלצות? תודה, אני מצרפת לתיק.');
    const scores = [];
    for (const item of INTERVIEW) {
      const order = shuffle(item.choices);
      const k = await api.ask(item.q, order.map((c) => c.text));
      scores.push(order[k].score);
    }
    await api.say('משימה קטנה: את/ה מדריך/ה חימום לפלוגה חדשה. סדר/י את השלבים, מה קודם?');
    const left = shuffle(TEACH_ORDER);
    const picked = [];
    while (left.length) {
      if (import.meta.env.DEV) window.__testAnswer = TEACH_ORDER[picked.length];
      const k = await api.ask(picked.length ? `ואחרי "${picked[picked.length - 1].split(':')[0]}"?` : 'מה השלב הראשון?', left);
      picked.push(left.splice(k, 1)[0]);
    }
    if (import.meta.env.DEV) window.__testAnswer = null;
    const order = picked.reduce((s, step, k) => s + (TEACH_ORDER[k] === step ? 1 : 0), 0) / TEACH_ORDER.length;
    await api.say('תודה. תחכה/י באולם, התשובות בסוף היום.');
    return { talk: mean(scores), order };
  });
  state.talk = result.talk;
  state.order = result.order;
  // The game's own weighting; the recommendations add a little.
  state.score = Math.min(1, result.talk * 0.75 + result.order * 0.25 + (bag.has('recs') ? 0.05 : 0));
  state.passed = state.score >= PASS_INTERVIEW;
  game.save('interview');
}

async function results(game) {
  const { ui, state, sky, world, player } = game;
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  let headline;
  let detail;
  let placed = false;
  if (state.sentHome) {
    game.setClock('יום ה׳', 9 * 60 + 40);
    headline = 'חזרת הביתה בלי להיבדק';
    detail = ['בלי שאלון רפואי חתום אי אפשר להיבדק. השאלון מופיע בזימון ובהנחיות הרשמיות.', 'במשחק: מחכים למחזור המיון הבא.'];
  } else if (!state.beepPassed) {
    game.setClock('יום ה׳', 13 * 60);
    headline = 'לא עברת את הרף במבחן הביפים';
    detail = [`${state.shuttles ?? 0} מקצים מתוך ${state.beepTarget} (הרף של המשחק).`, state.slept < 7 ? `ישנת ${state.slept} שעות. ההנחיה הרשמית: לפחות 7.` : 'טיפ: קצב קבוע, ולא לפתוח מהר מדי.'];
  } else if (!state.passed) {
    game.setClock('יום ה׳', 15 * 60 + 30);
    headline = 'לא נמצאת מתאים/ה למדא״ג';
    detail = ['הביפ עבר, אבל הריאיון לא הגיע לסף של המשחק.', 'הריאיון בודק יכולות הדרכה ומוטיבציה: ניסיון אמיתי, ואיך מתמודדים עם חניך שמתקשה.'];
  } else {
    placed = true;
    game.setClock('יום ה׳', 15 * 60 + 30);
    headline = 'עברת את מיון מדא״ג!';
    detail = ['מוזמנים ל"יום הסברה" (רשמי).', 'אחרי הגיוס: טירונות 02 וקורס של 12–14 שבועות בבה״ד 8.'];
  }
  saveResults('madag', { outcome: headline, placed, shuttles: state.shuttles ?? null });
  unlock('madag-done');
  if (placed) unlock('madag-placed');
  game.save('results');
  const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
  const choice = await answerPhone(ui, {
    from: 'בה״ד 8 · מיון מדא״ג',
    time: 'יום המיון · התשובה באותו יום',
    headline,
    detail,
    lines: [
      ['שינה', state.slept != null ? `${state.slept} שעות` : '—'],
      ['מבחן ביפים', state.shuttles != null ? `${state.shuttles} מקצים (רף ${state.beepTarget})` : '—'],
      ...(state.talk != null ? [['ריאיון', pct(state.talk)], ['סדר הדרכה', pct(state.order)]] : []),
    ],
    note: 'רף הבנים, ציוני הריאיון וסף המעבר הם של המשחק. הרף הרשמי לא פורסם. לבנות: כ־40 מקצים לפי אתר הכנה.',
    buttons: [
      { id: 'again', label: 'לנסות שוב' },
      { id: 'menu', label: 'לתפריט הראשי', secondary: true },
    ],
  });
  await ui.fact(FACTS.after.title, FACTS.after.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, pack, evening, arrival, lectures, beep, interview, results };
