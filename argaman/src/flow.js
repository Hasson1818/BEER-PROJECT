import { HOME_SPOTS, phone, sitAtDesk, leaveDesk, leaveHome } from '../../pilot-path/shared/home-screening.js';
import { roomScene } from '../../pilot-path/shared/room-scene.js';
import { smsPanel, answerPhone } from '../../pilot-path/shared/panels.js';
import { scaleQuestionnaire } from '../../pilot-path/shared/test-day.js';
import { el } from '../../pilot-path/shared/screens.js';
import { loadResults, saveResults } from '../../shared/save.js';
import { unlock } from '../../shared/achievements.js';
import {
  FACTS,
  SMS_PLACED,
  AREAS,
  UNITS,
  NEEDS_AREAS,
  STATEMENTS,
  SCALE,
  INTERVIEWERS,
  INTERVIEW_Q1,
  INTERVIEW,
  RULES,
  areaName,
  unitName,
} from './content.js';
import { infoSearch, decidePanel, conferenceHall, sortToAreas, rankingScreen } from './screens.js';

// מיון פלגת ארגמן (official role page, read 12.12.2026; testimonies 2020–2026):
//   invite (the SMS: placed to "ארגמן" without a role) → search (what is it? task 1) → decide (waive by a date, or go)
//   → conference (the units' exposure conference; task 2) → questionnaire (personal, task 3) → ranking (areas, then
//   units; task 4) → interview (with the units' representatives) → results (the placement, or another ending).

export const STEPS = ['invite', 'search', 'decide', 'conference', 'questionnaire', 'ranking', 'interview', 'results'];

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

/** A chance roll; the dev bots can pin it with window.__argamanRoll = { needs, unitFirst }. */
function roll(key, chance) {
  if (import.meta.env.DEV) {
    const pinned = window.__argamanRoll?.[key];
    if (typeof pinned === 'boolean') return pinned;
  }
  return Math.random() < chance;
}

/** A small grey line under an SMS: what is real and what is the game's. */
const smsNote = (text) => el('p', 'ag-sms-note', text);

/** The phone panels of the shared code don't take the keyboard focus: give it to the main button (Enter closes). */
function focusPanel(promise) {
  // (smsPanel / answerPhone replace the panel's class name, so take the newest child of the layer.)
  const panel = document.getElementById('panel-layer')?.lastElementChild;
  (panel?.querySelector('button:not(.secondary)') ?? panel?.querySelector('button'))?.focus();
  return promise;
}

/** The game's fit per area: 80% the questionnaire (0..1), 20% the sorting task. Plus how much a closed base suits you. */
export function computeFit(answers = {}, sort = null) {
  const max = SCALE.length - 1;
  const norm = (s) => {
    const v = answers[s.id];
    if (v == null) return 0.25; // no answer in time: the game counts it as a low answer (a skipped questionnaire can't pass the fit line)
    const n = v / max;
    return s.reverse ? 1 - n : n;
  };
  const fit = {};
  for (const a of AREAS) {
    const qa = mean(STATEMENTS.filter((s) => s.area === a.id).map(norm));
    fit[a.id] = 0.8 * qa + 0.2 * (sort?.byArea?.[a.id] ?? 0.5);
  }
  const basePref = mean(STATEMENTS.filter((s) => s.base).map(norm));
  return { fit, basePref };
}

/** The game's placement rule, built on the official wording (data, preferences, professional considerations, needs). */
export function decidePlacement(state) {
  if ((state.interview ?? 0) < RULES.interviewPass) return { outcome: 'unfit' };
  const order = state.areaRank ?? AREAS.map((a) => a.id);
  const units = state.unitRank ?? UNITS.map((u) => u.id);
  const fit = state.fit ?? {};
  let area = order.find((a) => (fit[a] ?? 0.5) >= RULES.fitLine) ?? null;
  let reason = !area ? 'none' : area === order[0] ? 'first' : 'fit';
  if (!area || roll('needs', RULES.needsChance)) {
    const pool = NEEDS_AREAS.filter((a) => a !== order[0] && a !== area);
    area = pool[Math.floor(Math.random() * pool.length)];
    if (reason !== 'none') reason = 'needs';
  }
  const unitFirst = roll('unitFirst', RULES.unitFirstChance);
  const unit = unitFirst ? units[0] : units[1];
  return { outcome: area === order[0] && unitFirst ? 'first' : 'needs', area, unit, reason, unitFirst };
}

async function invite(game) {
  const { ui, player, sky, world, state } = game;
  sky.setTime('night');
  world.setOutside('night');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  game.setClock('יום א׳', 19 * 60 + 38);
  await ui.fadeIn();
  await ui.talk('אני', 'יום המא״ה ושאלון ההעדפות כבר מאחוריי. עכשיו רק מחכים לשיבוץ…');
  await phone(game);
  game.setClock(undefined, 19 * 60 + 42);
  await focusPanel(smsPanel(ui, { from: SMS_PLACED.from, time: '19:42', text: SMS_PLACED.text, extra: smsNote(SMS_PLACED.note) }));
  await ui.talk('אני', 'מיזם ארגמן? מה זה בכלל? ואיזה תפקיד? אין פה מילה על תפקיד.');

  const who = await ui.talk('אני', 'רגע. מי אני במשחק?', ['אני בת', 'אני בן, לא מיועד ללחימה', 'אני בן, מיועד ללחימה']);
  state.who = ['f', 'm', 'mc'][who];
  const tzav = loadResults('tzav-rishon');
  if (tzav?.profile != null && tzav.profile < 25) {
    ui.toast(`בצו הראשון יצא לך פרופיל ${tzav.profile}. לפי הדף הרשמי נדרש "פרופיל 25 ומעלה". במשחק ממשיכים בכל זאת.`, 4800);
  }
  if (state.who === 'mc') {
    await ui.fact(FACTS.who.title, FACTS.who.points);
    const k = await ui.talk('אני', 'לפי הדף הרשמי, ארגמן למי שאינו מיועד ללחימה. במציאות לא הייתי מקבל את ההודעה הזאת. מה עכשיו?', [
      'להמשיך כמי שלא מיועד ללחימה (משחק)',
      'למחשבון צה״ל: מה כן פתוח לי?',
    ]);
    if (k === 1) {
      state.outcome = 'closed';
      game.save('interview');
      game.jumpTo('results');
      return;
    }
    state.pretend = true;
  }

  const ranked = await ui.talk('אני', 'רגע, דירגתי את ארגמן בשאלון ההעדפות?', ['כן, נראה לי שסימנתי משהו כזה', 'לא. בכלל לא', 'אין לי מושג מה זה']);
  state.rankedIt = ['yes', 'no', 'unknown'][ranked];
  await ui.talk('אני', ['אז אולי זה בגלל זה. אבל עדיין: איזה תפקיד?', 'אז איך שובצתי לזה?!', 'לא ידעתי שזה בכלל קיים.'][ranked]);
  await ui.fact(FACTS.noranking.title, FACTS.noranking.points);
  await ui.fact(FACTS.sms.title, FACTS.sms.points);
  game.save('invite');
}

async function search(game) {
  const { ui, state } = game;
  game.setClock('יום א׳', 20 * 60 + 5);
  await sitAtDesk(game, 'לבדוק מה זה ארגמן');
  const r = await infoSearch(game);
  state.searched = r.used;
  state.notes = r.notes.map((n) => ({ tag: n.tag, text: n.text, value: n.value }));
  state.clarity = r.clarity;
  state.facts = r.facts;
  state.rumours = r.rumours;
  leaveDesk(game);
  game.setClock(undefined, 21 * 60 + 10);
  const line =
    r.clarity >= RULES.clarityFull
      ? 'טוב. לפחות עכשיו אני יודע/ת מה זה, ומה מחכה במיון.'
      : r.rumours
        ? 'טבחים? נהגים? בדרום? אני יותר מבולבל/ת ממה שהייתי.'
        : 'עדיין לא ממש ברור לי מה זה.';
  await ui.talk('אני', line);
  await ui.fact(FACTS.what.title, FACTS.what.points);
  if (r.used.includes('call')) await ui.fact(FACTS.call.title, FACTS.call.points);
  if (r.used.includes('friend') || r.used.includes('google') || !r.used.length) await ui.fact(FACTS.fear.title, FACTS.fear.points);
  game.save('search');
}

async function decide(game) {
  const { ui, state, sky, world } = game;
  await ui.interlude('יומיים אחר כך…', 1600);
  sky.setTime('day');
  world.setOutside('day');
  game.setClock('יום ג׳', 17 * 60 + 30);
  await phone(game, 'עוד הודעה');
  await focusPanel(
    smsPanel(ui, {
      from: 'מתגייסים · שיבוצים',
      time: '17:30',
      text: ['תזכורת: אפשר לוותר על השיבוץ למיזם ארגמן עד יום א׳ הקרוב.', 'פרטים באזור האישי.'],
      extra: smsNote('הודעה של המשחק. בעדויות: "נתנו לי אפשרות לוותר" (2021), "עד ל5.4" (2022).'),
    }),
  );
  const r = await decidePanel(game, { deadline: 'יום א׳ הקרוב · 23:59' });
  state.askedPoll = r.asked;
  if (r.choice === 'waive') {
    state.outcome = 'declined';
    await ui.fact(FACTS.decline.title, FACTS.decline.points);
    game.save('interview');
    game.jumpTo('results');
    return;
  }
  await ui.talk('אני', 'לא מוותר/ת. אלך לראות מה זה, ואנסה להשפיע על התפקיד שאקבל.');
  await ui.fact(FACTS.decline.title, FACTS.decline.points);
  game.setClock(undefined, 17 * 60 + 52);
  await phone(game, 'זימון');
  await focusPanel(
    smsPanel(ui, {
      from: 'מתגייסים · זימונים',
      time: '17:52',
      text: ['זימון ליום מיון · מיזם ארגמן בזרוע היבשה.', 'יום ד׳ בשבוע הבא, 08:30. יש להביא תעודה מזהה.', 'בתוכנית: כנס חשיפה, שאלון אישי ודירוג, ריאיון אישי.'],
      extra: smsNote('הזימון של המשחק: התאריך, השעה והמקום לא פורסמו. שלושת הצעדים רשמיים.'),
    }),
  );
  game.save('decide');
}

async function conference(game) {
  const { ui, state, sky, world } = game;
  await ui.interlude('יום ד׳ בשבוע שאחרי, 06:50…', 1500);
  sky.setTime('day');
  world.setOutside('day');
  game.setClock('יום ד׳', 6 * 60 + 50);
  await leaveHome(game);
  game.setClock(undefined, 8 * 60 + 25);
  await roomScene(game, { place: 'יום המיון · בשער · 08:25', bg: 'kh-entrance', who: { name: 'שומרת', title: 'בשער', icon: '💂‍♀️', art: 'kh-guard' } }, async (api) => {
    await api.say('בוקר טוב. תעודה, בבקשה. מיון ארגמן? ישר, לאולם הגדול. הכנס מתחיל ב־09:00.');
    await api.say('המקום, השעה והבניין של המשחק. הדף הרשמי לא מפרט איפה המיון מתקיים וכמה זמן הוא נמשך.', 'הערה');
  });
  game.setClock(undefined, 9 * 60);
  const hall = await conferenceHall(game);
  state.asked = hall.asked;
  game.setClock(undefined, 9 * 60 + 50);
  const sort = await sortToAreas(game);
  state.sort = { right: sort.right, total: sort.total, byArea: sort.byArea };
  await ui.fact(FACTS.process.title, FACTS.process.points);
  game.save('conference');
}

async function questionnaire(game) {
  const { state } = game;
  game.setClock(undefined, 10 * 60 + 15);
  const q = await scaleQuestionnaire(game, {
    url: 'טאבלט באולם · שאלון אישי',
    title: 'שאלון אישי',
    statements: STATEMENTS,
    scale: SCALE,
    seconds: 12,
    intro: 'רשמי: "לאחר ההרצאה תתבקשו למלא שאלון אישי". ההיגדים והזמן (12 שניות להיגד) של המשחק. אין תשובה נכונה: עונים מה שנכון לך. מקשים 1–5 או לחיצה.',
    doneText: 'השאלון נשלח. עכשיו הדירוג.',
  });
  state.answers = q.answers;
  state.consistency = q.consistency;
  state.skipped = q.skipped;
  const { fit, basePref } = computeFit(q.answers, state.sort);
  state.fit = fit;
  state.basePref = basePref;
  game.save('questionnaire');
}

async function ranking(game) {
  const { ui, state } = game;
  game.setClock(undefined, 10 * 60 + 40);
  const r = await rankingScreen(game);
  state.areaRank = r.areas;
  state.unitRank = r.units;
  if (!state.fit) state.fit = computeFit({}, state.sort).fit;
  const top = r.areas[0];
  const fitTop = state.fit[top] ?? 0.5;
  if (fitTop < RULES.fitLine) {
    const [best, next] = [...AREAS].sort((a, b) => (state.fit[b.id] ?? 0) - (state.fit[a.id] ?? 0));
    const clear = (state.fit[best.id] ?? 0) - (state.fit[next.id] ?? 0) >= 0.005 && best.id !== top;
    await ui.talk(
      'אני',
      `רגע. דירגתי ראשון ${areaName(top)}, אבל בשאלון כמעט לא סימנתי דברים שקשורים לזה. (הערה של המשחק: ההתאמה ל${areaName(top)} ${pct(fitTop)}, מתחת לסף של המשחק, 50%.${clear ? ` הכי גבוהה: ${best.name}.` : ''})`,
    );
  }
  await ui.fact(FACTS.placement.title, FACTS.placement.points);
  game.save('ranking');
}

async function interview(game) {
  const { state } = game;
  game.setClock(undefined, 12 * 60 + 10);
  const areaRank = state.areaRank ?? AREAS.map((a) => a.id);
  const unitRank = state.unitRank ?? UNITS.map((u) => u.id);
  const place = 'יום המיון · חדר ריאיון · 12:10';
  const [first, second] = INTERVIEWERS;
  const result = await roomScene(game, { place, bg: 'kh-interview', who: { ...first } }, async (api) => {
    await api.say(
      'רשמי: ריאיון אישי מול נציגי היחידות, "על מנת לקבל התרשמות רחבה על התאמתכם לתפקידים השונים". המראיינים, השאלות והניקוד כאן של המשחק: מה שואלים במציאות לא פורסם.',
      'הערה',
    );
    await api.say(`שלום, אני ${first.name}, וזה ${second.name}. אנחנו נציגים של היחידות. נדבר קצת. אין תשובה נכונה, רק תשובה שלך.`);
    await api.say(`ראיתי שדירגת ראשון ${areaName(areaRank[0])}, וביחידות ${unitName(unitRank[0])}. נחזור לזה.`);
    const picks = {};
    let score = 0;

    // 1. What did you do to understand where you were placed? Only what you really did can be said.
    const used = state.searched ?? [];
    const options = used.map((id) => {
      const o = INTERVIEW_Q1.byAction[id];
      const s = id === 'site' && (state.clarity ?? 0) < RULES.clarityFull ? o.low : o.score;
      return { id, text: o.text, score: s };
    });
    if (!options.length) options.push({ id: 'nothing', ...INTERVIEW_Q1.nothing });
    const order1 = shuffle(options);
    if (import.meta.env.DEV) window.__testAnswer = [...options].sort((a, b) => b.score - a.score)[0].text;
    const k1 = await api.ask(INTERVIEW_Q1.q, order1.map((o) => o.text));
    picks.q1 = order1[k1].id;
    score += order1[k1].score;

    // 2–5.
    for (const item of INTERVIEW) {
      api.setScene(place, { ...INTERVIEWERS[item.from] });
      const q = item.q.replace('{last}', areaName(areaRank[areaRank.length - 1]));
      const order = shuffle(item.choices);
      if (import.meta.env.DEV) window.__testAnswer = item.choices[0].text;
      const k = await api.ask(q, order.map((c) => c.text));
      const c = order[k];
      picks[item.id] = c.id;
      let s = c.score;
      if (item.id === 'bases') {
        // The game's consistency check against the questionnaire.
        const bp = state.basePref ?? 0.5;
        if ((c.id === 'home' && bp > 0.65) || (c.id === 'fine' && bp < 0.35)) {
          s -= 1;
          state.inconsistent = true;
        }
      }
      score += s;
    }
    if (import.meta.env.DEV) window.__testAnswer = null;
    api.setScene(place, { ...first });
    await api.say('תודה רבה. התשובה תגיע אחרי שנסיים את כל הריאיונות.');
    return { score: Math.max(0, Math.min(10, score)), picks };
  });
  state.interview = result.score;
  state.picks = result.picks;
  state.appealIntent = result.picks.last === 'appeal';
  game.save('interview');
}

function outcomeText(state, p) {
  const area = areaName(p.area);
  // "ב" + the unit: "בדובדבן", "ביהל״ם", but "ביחידה הרב־ממדית" (not "בהיחידה").
  const unit = unitName(p.unit).replace(/^ה/, '');
  const areaRank = state.areaRank ?? [];
  const lines = [];
  if (p.outcome === 'first') {
    lines.push('בדיוק מה שדירגת ראשון: גם התחום וגם היחידה.');
    if (p.area === 'tikshuv') lines.push('לפי עדות מ־02.04.2020 (askp): מתגייס שעבר את המיון שובץ כמגן צופן.');
    lines.push('רשמי: אחרי הגיוס, טירונות 02 והכשרה לפי התפקיד.');
    return { headline: `שובצת ל${area} ב${unit}`, detail: lines };
  }
  if (p.outcome === 'needs') {
    lines.push('זה לא בדיוק מה שדירגת ראשון.');
    if (p.reason === 'needs') lines.push(`במשחק: "צורכי הצבא". ב${area} חסר כוח אדם במחזור הזה (הגרלה של המשחק).`);
    else if (p.reason === 'fit')
      lines.push(`במשחק: ההתאמה שלך ל${areaName(areaRank[0])} (שאלון ומיון משימות) מתחת לסף של המשחק, אז עברנו לתחום הבא בדירוג שלך שעבר את הסף.`);
    else if (p.reason === 'none') lines.push('במשחק: אף תחום לא עבר את סף ההתאמה של המשחק, אז השיבוץ לפי "צורכי הצבא".');
    if (!p.unitFirst) lines.push('היחידה היא השנייה בדירוג שלך (במשחק זה קורה ב־30%).');
    if (p.reason !== 'needs' && state.skipped) lines.push(`${state.skipped} היגדים בשאלון נשארו בלי תשובה. במשחק הם נחשבים תשובה נמוכה.`);
    return { headline: `שובצת ל${area} ב${unit}`, detail: lines };
  }
  if (p.outcome === 'unfit') {
    const tips = [];
    if (state.picks?.last === 'min') tips.push('"אעשה את המינימום" עלה הכי ביוקר.');
    if (state.picks?.q1 === 'friend') tips.push('שמועה מחבר במקום מקור.');
    if (state.inconsistent) tips.push('בשאלון ובריאיון אמרת דברים שונים על בסיס סגור.');
    if (state.picks?.support === 'whatever') tips.push('"לא משנה לי איפה" לא משכנע אף אחד.');
    return {
      headline: 'לא נמצאת מתאים/ה',
      detail: [
        `תוצאה של המשחק: הריאיון קיבל ${state.interview ?? 0} מתוך 10, מתחת לרף של המשחק (4).`,
        'במשחק השיבוץ ממשיך בתהליך הרגיל. לא פורסם מה קורה במציאות למי שלא עובר.',
        ...tips.slice(0, 2),
      ],
    };
  }
  if (p.outcome === 'declined') {
    return {
      headline: 'ויתרת על השיבוץ לארגמן',
      detail: [
        'עדויות 2021–2022: נתנו אפשרות לוותר עד תאריך מסוים. בסקר מ־2021 כמעט חצי הצביעו "לוותר".',
        'לאן משובצים אחרי ויתור לא פורסם. במשחק: השיבוץ ממשיך בתהליך הרגיל.',
      ],
    };
  }
  return {
    headline: 'ארגמן לא פתוחה למי שמיועד ללחימה',
    detail: ['רשמי: "פרופיל 25 ומעלה (אשר לא מיועדים ללחימה)".', 'במחשבון צה״ל אפשר לראות אילו מסלולים פתוחים לנתונים שלך.'],
  };
}

async function results(game) {
  const { ui, state, sky, world, player } = game;
  sky.setTime('day');
  world.setOutside('day');
  player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);
  if (!state.placement) state.placement = state.outcome ? { outcome: state.outcome } : decidePlacement(state);
  const p = state.placement;
  const screened = ['first', 'needs', 'unfit'].includes(p.outcome);
  if (screened) {
    await ui.interlude('כמה שבועות אחר כך…', 1800);
    game.setClock('בבית', 16 * 60 + 40);
    await phone(game, 'הודעה על השיבוץ');
  } else game.setClock('בבית', p.outcome === 'declined' ? 18 * 60 + 5 : 19 * 60 + 50);
  ui.setObjective(screened ? 'התשובה הגיעה' : 'סוף השלב', screened ? 'ההודעה בטלפון' : '');

  const placed = p.outcome === 'first' || p.outcome === 'needs';
  saveResults('argaman', {
    outcome: p.outcome,
    placed,
    area: p.area ?? null,
    unit: p.unit ?? null,
    score: state.interview ?? null,
  });
  if (p.outcome !== 'closed') unlock('argaman-done');
  if (placed) unlock('argaman-placed');
  if (p.outcome === 'first') unlock('argaman-first');
  game.save('results');

  const { headline, detail } = outcomeText(state, p);
  const lines = [];
  if (state.searched) lines.push(['בירור מידע', `${state.facts ?? 0} עובדות · ${state.rumours ?? 0} שמועות · בהירות ${state.clarity ?? 0}`]);
  if (state.sort) lines.push(['מיון משימות', `${state.sort.right}/${state.sort.total}`]);
  if (state.fit) {
    const [best, next] = [...AREAS].sort((a, b) => state.fit[b.id] - state.fit[a.id]);
    const tie = Math.abs(state.fit[best.id] - state.fit[next.id]) < 0.005;
    lines.push(['התאמה הכי גבוהה', tie ? `אין תחום בולט · ${pct(state.fit[best.id])}` : `${best.name} · ${pct(state.fit[best.id])}`]);
    // (Without both closed-base answers there is nothing to compare: the shared questionnaire then reports 0.5.)
    const paired = STATEMENTS.filter((s) => s.pair).every((s) => state.answers?.[s.id] != null);
    lines.push(['עקביות בשאלון', paired ? pct(state.consistency) : 'אין מספיק תשובות']);
    if (state.skipped) lines.push(['היגדים בלי תשובה', `${state.skipped}/${STATEMENTS.length}`]);
  }
  if (state.areaRank) lines.push(['דירגת ראשון', `${areaName(state.areaRank[0])} · ${unitName(state.unitRank?.[0])}`]);
  if (state.interview != null) lines.push(['ריאיון', `${state.interview}/10`]);
  const note = screened
    ? 'ציון הבהירות, ההתאמה, ציון הריאיון והרף 4, סף ההתאמה 50%, הסיכויים ("צורכי הצבא" 25%, יחידה ראשונה 70%), משך ההמתנה וערוץ ההודעה: של המשחק. רשמי: השיבוץ לפי "מכלול הנתונים האישיים שלכם, העדפותיכם, שיקולים מקצועיים וצורכי הצבא".'
    : p.outcome === 'declined'
      ? 'הוויתור לפי עדויות מ־24.12.2021 (askp) ומ־29.03.2022 (Stips). מה שקורה אחריו: של המשחק.'
      : 'תנאי הסף מדף התפקיד הרשמי (נקרא 12.12.2026).';
  const from = screened ? 'מתגייסים · שיבוץ (המחשה)' : 'BEER PROJECT';
  const time = screened ? 'כמה שבועות אחרי יום המיון' : p.outcome === 'declined' ? 'לפני המועד האחרון' : 'עוד לפני המיון';

  let canAppeal = p.outcome === 'needs' && state.appealIntent;
  let choice;
  for (;;) {
    choice = await focusPanel(answerPhone(ui, {
      from,
      time,
      headline,
      detail: state.appealed ? [...detail, 'שלחת ערעור דרך מתגייסים. במשחק השיבוץ לא משתנה.'] : detail,
      lines,
      note,
      buttons: [
        ...(canAppeal ? [{ id: 'appeal', label: 'לנסות לערער' }] : []),
        { id: 'calc', label: 'למחשבון צה״ל', secondary: canAppeal },
        { id: 'again', label: 'לנסות שוב', secondary: true },
        { id: 'menu', label: 'לתפריט הראשי', secondary: true },
      ],
    }));
    if (choice !== 'appeal') break;
    canAppeal = false;
    state.appealed = true;
    await ui.fact(FACTS.appeal.title, FACTS.appeal.points);
  }
  if (p.outcome === 'first' && p.area === 'tikshuv') await ui.fact(FACTS.example.title, FACTS.example.points);
  if (p.outcome === 'closed') await ui.fact(FACTS.what.title, FACTS.what.points);
  else if (p.outcome === 'declined') await ui.fact(FACTS.poll.title, FACTS.poll.points);
  else if (p.outcome !== 'unfit') await ui.fact(FACTS.after.title, FACTS.after.points);
  // (For "unfit" the "after the placement" card doesn't apply; the "what was not published" card below covers it.)
  await ui.fact(FACTS.unknown.title, FACTS.unknown.points);
  if (choice === 'again') {
    unlock('persistence');
    window.location.href = './?new=1';
  } else if (choice === 'calc') window.location.href = '../calculator/';
  else window.location.href = '../main-screen/';
}

export const HANDLERS = { invite, search, decide, conference, questionnaire, ranking, interview, results };
