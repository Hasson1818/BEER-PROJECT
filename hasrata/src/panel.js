import { screen, el, fx, sound, wait, clamp, dev, foot, choose, next, pencilRing, shuffle, picture } from './kit.js';
import { person } from './people.js';
import { workArt } from './works.js';
import { shotPicture, placeInShot } from './stills.js';
import { takesStrip } from './video.js';
import { cutStrip, clipOf } from './cutting.js';
import { PANEL, BEAUTY, MIDDLE, WEAKNESS_BACK, OTHER_ROLE, TALK, MIND, TRUTH, workOf, isFalse, craftOf, creditQuestion } from './content.js';

// The interviews. The committee opens the player's own works and own shot, the player points at a place in the picture with
// the red pencil, and only then picks a reason. The documenter's two interviews use the same call window.

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * A video call. people: [{ look, role }]; script(api) runs it and returns the result.
 * api: say(text, who), ask(text, options, who) -> index, show(node, caption), point(text, spots, who) -> { x, y, hit },
 * note(text, kind), clear().
 */
function call(game, { className = '', people, place, extra = '', quiet = false }, script) {
  return screen(game, `hs-call-screen ${className}`, async (root, close, { onClose }) => {
    const page = el('div', 'hs-call');
    const tiles = el('div', 'hs-tiles');
    const seats = people.map((p) => {
      const tile = el('div', 'hs-tile');
      tile.append(person(p.look), el('small', '', p.short ?? p.role));
      tiles.append(tile);
      return tile;
    });
    const self = el('div', 'hs-tile self');
    self.append(person('me'), el('small', '', 'אני'));
    tiles.append(self);
    const share = el('div', 'hs-share');
    const shareCaption = el('p', 'hs-share-caption', '');
    const frame = el('div', 'hs-share-frame');
    share.append(frame, shareCaption);
    share.hidden = true;
    const box = el('div', 'hs-talk-box');
    const speaker = el('b', 'hs-speaker', '');
    const text = el('p', 'hs-talk-text', '');
    const answers = el('div', 'hs-answers');
    box.append(speaker, text, answers);
    const notes = el('ul', 'hs-panel-notes');
    notes.hidden = true;
    page.append(el('p', 'hs-call-place', place), tiles, share, box, notes, foot(extra ? `${TRUTH} ${extra}` : TRUTH));
    root.append(page);

    const speak = (line, who) => {
      seats.forEach((s, k) => s.classList.toggle('speaking', k === who));
      speaker.textContent = people[who].role;
      text.textContent = line;
      text.classList.remove('in');
      void text.offsetWidth;
      text.classList.add('in');
      answers.innerHTML = '';
    };
    const api = {
      async say(line, who = 0) {
        speak(line, who);
        if (quiet) await wait(500);
        await next(answers);
      },
      async ask(line, options, who = 0) {
        speak(line, who);
        if (quiet) await wait(900); // no rush in this room
        const { index } = await choose(answers, options);
        return index;
      },
      show(node, caption = '') {
        frame.innerHTML = '';
        frame.append(node);
        shareCaption.textContent = caption;
        share.hidden = false;
        page.classList.add('sharing');
        share.classList.remove('in');
        void share.offsetWidth;
        share.classList.add('in');
      },
      clear() {
        share.hidden = true;
        page.classList.remove('sharing');
      },
      note(line, kind = '') {
        notes.hidden = false;
        notes.append(el('li', kind, line));
        fx.key();
      },
      /** Waits for a click (or arrows and Enter) on the shared picture. spots: [{ x, y, r }] in percent. */
      async point(line, spots, who = 0) {
        speak(line, who);
        const help = el('p', 'hs-point-help', 'לחצו על המקום בתמונה. במקלדת: חצים ו־Enter.');
        answers.append(help);
        frame.classList.add('pointing');
        const cross = el('span', 'hs-cross');
        cross.hidden = true;
        frame.append(cross);
        const at = { x: 50, y: 50 };
        dev({ spots, frame });
        const spot = await new Promise((resolve) => {
          const place = () => Object.assign(cross.style, { left: `${at.x}%`, top: `${at.y}%` });
          const finish = () => {
            frame.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKey);
            resolve({ ...at });
          };
          const onClick = (e) => {
            const r = frame.getBoundingClientRect();
            at.x = clamp(((e.clientX - r.left) / r.width) * 100, 4, 96);
            at.y = clamp(((e.clientY - r.top) / r.height) * 100, 4, 96);
            finish();
          };
          const onKey = (e) => {
            const moves = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
            if (moves[e.key]) {
              e.preventDefault();
              cross.hidden = false;
              at.x = clamp(at.x + moves[e.key][0], 4, 96);
              at.y = clamp(at.y + moves[e.key][1], 4, 96);
              place();
            } else if (!cross.hidden && (e.key === 'Enter' || e.code === 'Space') && !e.repeat) {
              e.preventDefault();
              finish();
            }
          };
          frame.addEventListener('click', onClick);
          document.addEventListener('keydown', onKey);
          onClose(() => document.removeEventListener('keydown', onKey));
          place();
        });
        dev(null);
        cross.remove();
        frame.classList.remove('pointing');
        sound.pencil();
        // Round on the screen, whether the shared picture is one print or a long strip.
        const size = frame.getBoundingClientRect();
        frame.append(pencilRing({ x: spot.x, y: spot.y, w: 22, h: Math.min(92, 19 * (size.width / size.height)) }));
        const near = spots.map((s) => ({ s, d: Math.hypot(s.x - spot.x, (s.y - spot.y) * 0.72) })).sort((a, b) => a.d - b.d)[0];
        await wait(350);
        return { ...spot, hit: near && near.d <= (near.s.r ?? 15) ? near.s : null };
      },
    };
    const value = await script(api);
    fx.zoomLeave();
    close(value);
  });
}

/** Three options in a random order. Resolves to the picked one. */
async function askOptions(api, q, options, who) {
  const order = shuffle(options);
  dev(options.reduce((a, b) => (b.score > a.score ? b : a)).text);
  const chosen = order[await api.ask(q, order.map((o) => o.text), who)];
  dev(null);
  return chosen;
}

/** "Why like this?": point first, and the reasons depend on the place. */
async function pointAndExplain(api, { q, spots, who, good, missName }) {
  const { hit } = await api.point(q, spots, who);
  const options = hit
    ? [{ text: hit.why, score: 2 }, { text: pick(MIDDLE), score: 1 }, { text: pick(BEAUTY), score: 0, beauty: true }]
    : [{ text: `לא הרבה. התכוונתי ל: ${missName}`, score: 1 }, { text: pick(BEAUTY), score: 0, beauty: true }, { text: 'סתם הצבעתי. לא חשבתי שישאלו על זה', score: 0 }];
  const a = await askOptions(api, hit ? good : 'מה יש שם?', options, who);
  return { ...a, hit };
}

const workNode = (item) => picture(workArt(item.id, { cut: item.cut }), { className: 'hs-share-pic', label: workOf(item.id).name });

const VIDEO_FIX = {
  where: 'את הפתיחה. הייתי מתחיל/ה ברחב, שיבינו איפה אנחנו',
  work: 'את ההרמה. הייתי מצלם/ת בינוני, בזמן ששניהם מרימים',
  detail: 'את הקשר. הייתי מתקרב/ת לידיים בדיוק כשקושרים',
  line: 'את הצד. עברתי את הקו והם מתחלפים. הייתי נשאר/ת בצד אחד',
};
const CUT_FIX = {
  begin: 'את ההתחלה. חסר קטע שמראה מי ואיפה',
  work: 'חסרה ההרמה עצמה. הייתי מחליף/ה קטע אחד בה',
  end: 'את הסוף. הסרט צריך להיגמר כשהדגל נפתח',
  order: 'את הסדר. הזמן קופץ אחורה',
  shaky: 'את ההתחלה הרועדת. הייתי חותך/ת אותה',
  boots: 'את הנעליים. המצלמה פשוט נשארה פתוחה',
  line: 'את הקטע מהצד השני. הם מתחלפים בצדדים',
  map: 'את הקטע עם המפה. אסור שהוא יצא החוצה',
  face: 'את הפנים. יפה, אבל לא קשור לתורן',
};

/** The picture and the question for what the player made in the eye task. */
function productQuestion(product) {
  if (product.kind === 'stills') {
    const worst = product.shots.reduce((a, b) => (b.score < a.score ? b : a));
    const flaws = worst.checks.filter((c) => !c.ok);
    if (flaws.length) {
      return { node: shotPicture(worst, 'hs-share-pic'), caption: 'הצילום שלך מהתרגיל', fix: true, spots: flaws.map((c) => ({ ...placeInShot(worst, c.at), r: 19, name: c.name, why: c.fix })) };
    }
    const shot = product.shots.find((s) => s.note === 'fighter');
    const silhouette = shot.stand === 'back';
    return {
      node: shotPicture(shot, 'hs-share-pic'), caption: 'הצילום שלך: לוחם, בלי לחשוף פנים', fix: false,
      q: silhouette ? 'הפנים שחורות לגמרי. איפה כאן ההחלטה שלך?' : 'אין כאן פנים בכלל. איפה כאן ההחלטה שלך?',
      spots: shot.checks.filter((c) => c.ok).map((c) => ({ ...placeInShot(shot, c.at), r: 24, name: c.name, why: c.fix })),
    };
  }
  const video = product.kind === 'video';
  const node = video ? takesStrip(product.takes) : cutStrip(product.cut);
  node.classList.add('share');
  const count = Math.max(1, video ? product.takes.length : product.cut.length);
  const spotOf = (k, name, why) => ({ x: ((k + 0.5) / count) * 100, y: 45, r: Math.max(18, 46 / count), name, why });
  const flaws = product.checks.filter((c) => !c.ok);
  const fixes = video ? VIDEO_FIX : CUT_FIX;
  const nameOf = (k) => (video ? `הקלטה ${k + 1}` : product.cut[k] ? clipOf(product.cut[k].id).name : 'הסוף');
  if (flaws.length) return { node, caption: video ? 'שלוש ההקלטות שלך' : 'הסרט שלך', fix: true, spots: flaws.map((c) => spotOf(clamp(c.strip, 0, count - 1), nameOf(c.strip), fixes[c.id])) };
  if (video) return { node, caption: 'שלוש ההקלטות שלך', fix: false, q: 'למה דווקא תקריב? באיזו הקלטה?', spots: [spotOf(2, 'הקשר', 'הקשר מחזיק את כל התורן. ברחב הוא רק נקודה ליד הקרקע')] };
  const look = product.cut.findIndex((i) => i.id === 'look');
  return {
    node, caption: 'הסרט שלך', fix: false, q: 'למה חתכת כאן? איפה החיתוך הכי חשוב?',
    spots: [
      ...(look >= 0 ? [spotOf(look, 'המבט', 'פה המבט שלה זז. רציתי שהצופה יזוז איתה')] : []),
      spotOf(count - 1, 'הדגל', 'ברגע שהתורן עומד, חותכים לדגל. קודם המאמץ, ואז התוצאה'),
      ...(count > 2 && look !== 1 ? [spotOf(1, nameOf(1), 'כאן עוברים מ"איפה" ל"מה עושים". בלי זה התורן פשוט מופיע')] : []),
    ],
  };
}

/**
 * The committee. Resolves to { points, max, share, notes: [{ topic, score }], flexible, credit, insisted, worst }.
 */
export function committee(game, { folder, product, form, craft }) {
  const need = craftOf(craft).caption;
  const honest = folder.filter((i) => !isFalse(i) && workOf(i.id).spots.length);
  const main = honest.find((i) => i.caption === need) ?? honest[0] ?? null;
  const lie = folder.find(isFalse) ?? null;
  const part = lie ? null : folder.find((i) => workOf(i.id).partial && i.caption === 'shot') ?? null;
  const other = lie ?? part ?? folder.find((i) => i !== main) ?? folder[0];
  const kind = lie ? 'false' : part ? 'partial' : 'true';
  return call(game, { className: 'hs-committee', people: PANEL, place: 'הוועדה · זום', extra: 'ריאיון אחד שתואר (עדות, 02.2024): ארבעה בוחנים, עשר דקות, שתיים או שלוש עבודות.' }, async (api) => {
    let points = 0;
    let max = 0;
    const notes = [];
    const add = (topic, q, answer, top = 2) => {
      const score = answer.score;
      points += score;
      max += top;
      notes.push({ topic, q, score });
      api.note(answer.note ? `${topic}: ${answer.note}` : score >= 2 ? `${topic}: יש נימוק` : score === 1 ? `${topic}: כללי` : answer.beauty ? `${topic}: "כי זה יפה"` : `${topic}: לא משכנע`, score >= 2 || answer.note ? 'good' : score <= 0 ? 'bad' : '');
    };
    await api.say('שלום. התיק שלך פתוח אצלנו. נעבור על שתי עבודות, ואז על התרגיל מהיום.', 3);

    if (main) {
      const w = workOf(main.id);
      api.show(workNode(main), `${w.name} · מהתיק שלך`);
      const q = 'למה ככה? תצביע/י על המקום בתמונה שהכי חשוב לך.';
      const a = await pointAndExplain(api, { q, spots: w.spots.map((s) => ({ ...s, x: s.x / 3, y: s.y / 2 })), who: 0, good: 'למה דווקא שם?', missName: w.spots[0].name });
      add('העבודה מהתיק', q, a);
      await api.say(a.score === 2 ? 'אוקיי. עכשיו אני רואה את זה.' : a.beauty ? '"יפה" זה לא מספיק לנו. יפה בשביל מה?' : 'בסדר. היינו רוצים לשמוע מה זה עושה לצופה.', 0);
      const b = await askOptions(api, 'ומה היית משנה בה היום?', [{ text: w.change.say, score: 2 }, { text: 'אולי את הצבעים. שיהיו חזקים יותר ויתפסו את העין', score: 1 }, { text: 'כלום. עבדתי עליה הרבה, והיא בדיוק כמו שרציתי', score: 0 }], 1);
      add('מה היית משנה', 'מה היית משנה בה היום?', b);
    } else {
      api.show(workNode(folder[0]), `${workOf(folder[0].id).name} · מהתיק שלך`);
      const a = await askOptions(api, 'למה הכנסת לתיק דווקא את העבודה הזאת?', [{ text: 'רציתי להרשים. היה עדיף לשים עבודה שלי, גם אם היא פשוטה', score: 1 }, { text: pick(BEAUTY), score: 0, beauty: true }, { text: 'לא היה לי משהו אחר', score: 0 }], 0);
      add('העבודה מהתיק', 'למה דווקא העבודה הזאת?', a);
    }

    const credit = creditQuestion(other, kind);
    api.show(workNode(other), `${workOf(other.id).name} · מהתיק שלך`);
    const c = await askOptions(api, credit.q, credit.options, credit.who);
    add(credit.topic, credit.q, c);
    await api.say(c.say, credit.who);

    const pq = productQuestion(product);
    api.show(pq.node, pq.caption);
    if (pq.fix) {
      const q = 'מה היית משנה כאן? תצביע/י.';
      const { hit } = await api.point(q, pq.spots, 1);
      const options = hit
        ? [{ text: hit.why, score: 2 }, { text: 'משהו כאן לא יושב לי, אבל קשה לי להגיד מה', score: 1 }, { text: 'כלום. לדעתי זה בדיוק מה שביקשו ממני', score: 0 }]
        : [{ text: `לא שם. בעצם זה כאן: ${pq.spots[0].name}`, score: 1 }, { text: 'אולי את הצבעים. הם יצאו קצת חלשים', score: 0 }, { text: 'כלום. לדעתי זה בדיוק מה שביקשו ממני', score: 0 }];
      const a = await askOptions(api, hit ? 'מה לא עובד שם?' : 'שם? מה לא עובד שם?', options, 1);
      add('התרגיל', q, a);
      await api.say(a.score === 2 ? 'ראית לבד. זה חשוב לנו יותר מצילום בלי טעויות.' : a.score === 1 ? 'משהו באמת לא יושב. עוד רגע והיית מוצא/ת את זה.' : 'אנחנו רואים שם משהו. חבל.', 1);
    } else {
      const a = await pointAndExplain(api, { q: pq.q, spots: pq.spots, who: 1, good: 'תסביר/י.', missName: pq.spots[0].name });
      add('התרגיל', pq.q, a);
      await api.say(a.score === 2 ? 'בדיוק. החלטה, ולא מזל.' : 'הצילום טוב. ההסבר עוד לא שם.', 1);
    }
    api.clear();

    const weak = form?.weakness;
    if (weak) {
      const a = await askOptions(api, weak.back, WEAKNESS_BACK[weak.id], 2);
      add('מה שכתבת בטופס', weak.back, a);
      await api.say(a.say, 2);
    }
    const o = await askOptions(api, OTHER_ROLE.q, OTHER_ROLE.options, OTHER_ROLE.who);
    add(OTHER_ROLE.topic, OTHER_ROLE.q, o);
    await api.say(`${o.say} תודה. התשובה תגיע במסרון.`, 3);

    const worst = notes.reduce((a, b) => (b.score < a.score ? b : a));
    return { points, max, share: clamp(points / max), notes, flexible: Boolean(o.flexible), credit: { kind, id: other.id, answer: c.id }, insisted: c.id === 'insist', worst: worst.score < 2 ? worst : null };
  });
}

// ---------- The documenter: two interviews ----------

const SKY = '<rect width="320" height="180" fill="#cfe0dc"/><path d="M0 108c50-26 90-20 140-8s110-22 180-4v84H0z" fill="#8b9c78"/><rect y="124" width="320" height="56" fill="#d9b77d"/>';
const man = (x, y, dir, extra = '') => `<g transform="translate(${x} ${y}) scale(${dir} 1)" stroke-linecap="round" stroke-linejoin="round"><path d="M0-34l-8 18 2 16M0-34l10 16 4 18" stroke="#4b5330" stroke-width="9" fill="none"/><path d="M-3-68h8c5 0 7 4 7 10v24H-9v-24c0-6 1-10 6-10z" fill="#6b7446"/>${extra}<circle cx="2" cy="-78" r="8" fill="#c08a62"/><path d="M-8-78c-1-14 20-14 20 0-6-3-14-3-20 0z" fill="#4a5132"/></g>`;
const SCENES = {
  fall: `${SKY}<path d="M214 178l12-84h54l12 84z" fill="#8a6b45"/><path d="M226 94h54M222 122h62M218 150h70" stroke="#5d4527" stroke-width="5"/>
    <g transform="translate(140 158)" stroke-linecap="round" stroke-linejoin="round"><path d="M-6-8l26-14 16 16" stroke="#4b5330" stroke-width="10" fill="none"/><path d="M-10-6l40 6" stroke="#5a6239" stroke-width="10"/><path d="M-8-6l-24-24" stroke="#6b7446" stroke-width="19"/><circle cx="-40" cy="-42" r="9" fill="#d8a27a"/><path d="M-51-42c0-14 22-14 21 0-6-4-14-4-21 0z" fill="#4a5132"/><path d="M-24-22l22-2 16 4" stroke="#6b7446" stroke-width="7" fill="none"/></g>
    <path d="M168 122l6-10M178 126l10-7M162 118l0-11" stroke="#d8321f" stroke-width="3.500" stroke-linecap="round"/>
    ${man(38, 168, 1, '<path d="M4-60l14 8 8-14" stroke="#7a8452" stroke-width="7" fill="none"/><rect x="19" y="-82" width="19" height="13" rx="3" fill="#1d1f22"/><circle cx="38" cy="-75.500" r="5" fill="#46515c"/>')}`,
  stop: `${SKY}<g stroke="#59636b" stroke-width="4" fill="none"><path d="M236 124l12-92 12 92M240 96h16M243 70h10"/></g><circle cx="248" cy="28" r="6" fill="#d8321f"/><path d="M196 124v-24h40v24zM264 124v-30h36v30z" fill="#a08a5c"/><rect x="176" y="118" width="140" height="4" fill="#59636b"/><path d="M182 124v-16M206 124v-16M286 124v-16M310 124v-16" stroke="#59636b" stroke-width="3"/>
    ${man(152, 170, -1, '<path d="M6-62l18-6 10-22" stroke="#7a8452" stroke-width="8" fill="none"/><path d="M34-90v-9M30-89l-5-8M38-89l5-8" stroke="#c08a62" stroke-width="4.500"/><circle cx="34" cy="-89" r="6" fill="#c08a62"/>')}
    ${man(62, 170, 1, '<path d="M4-60l14 6 10-6" stroke="#7a8452" stroke-width="7" fill="none"/><rect x="24" y="-68" width="19" height="13" rx="3" fill="#1d1f22"/><circle cx="43" cy="-61.500" r="5" fill="#46515c"/>')}`,
  field: `<rect width="320" height="180" fill="#f1c793"/><circle cx="238" cy="74" r="22" fill="#fff0c0"/><path d="M0 104c60-30 110-14 160-20s100-26 160 2v94H0z" fill="#b98a68"/><path d="M0 128c70-22 130-10 180-4s90-10 140-6v62H0z" fill="#8a5f4a"/><path d="M0 152c90-16 190-10 320-2v30H0z" fill="#5c3d33"/>
    ${[196, 220, 244, 268].map((x, k) => `<g transform="translate(${x} ${133 - (k % 2)}) scale(.36)">${man(0, 0, 1).replace(/#[0-9a-f]{6}/g, '#3a2723')}</g>`).join('')}
    ${man(70, 176, 1, '<path d="M4-60l12 16 10-4" stroke="#7a8452" stroke-width="7" fill="none"/><rect x="22" y="-54" width="19" height="13" rx="3" fill="#1d1f22"/>')}
    <g fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 5"><rect x="184" y="98" width="100" height="44"/><rect x="208" y="44" width="60" height="42"/><rect x="120" y="112" width="46" height="34"/></g><g fill="#fff" font-family="Heebo, sans-serif" font-weight="800" font-size="15"><text x="190" y="114">?</text><text x="214" y="60">?</text><text x="126" y="128">?</text></g>`,
};

/** Three questions, each over its own drawn moment. Resolves to { score, camera, said, notes, worst }. */
export function docTalk(game) {
  return call(game, { className: 'hs-doc-talk', people: [{ look: 'doc', role: 'מראיין/ת מפלגת התיעוד' }], place: 'ריאיון אישי · זום', extra: 'מה שואלים באמת: לא נמצא מקור.' }, async (api) => {
    await api.say('שלום. ראינו את התיק: גם סטילס וגם וידאו. עכשיו נדבר עלייך, ועל שלושה רגעים מתרגיל.', 0);
    let points = 0;
    let camera = 0;
    let said = 'people';
    const notes = [];
    for (const [k, item] of TALK.entries()) {
      api.show(picture(SCENES[item.scene], { viewBox: '0 0 320 180', className: 'hs-share-pic' }), `רגע ${k + 1} מתוך ${TALK.length} · תרגיל`);
      const a = await askOptions(api, item.q, item.options, 0);
      points += a.score;
      camera += a.camera;
      if (item.id === 'friend') said = a.tag;
      notes.push({ topic: item.topic, q: item.q, score: a.score, camera: a.camera });
      api.note(a.camera ? `${item.topic}: קודם המצלמה` : a.score === 2 ? `${item.topic}: קודם האנשים` : `${item.topic}: מחכה להוראה`, a.score === 2 ? 'good' : a.camera ? 'bad' : '');
      await api.say(a.say, 0);
    }
    api.clear();
    await api.say('אצלנו נכנסים בלי מפקד שיגיד מה לצלם. תודה, ממשיכים לשיחה הבאה.', 0);
    const worst = notes.reduce((x, y) => (y.score < x.score ? y : x));
    return { score: points / (TALK.length * 2), camera, said, notes, worst: worst.score < 2 ? worst : null };
  });
}

/** The quiet talk. Nothing on the screen says how it goes. Resolves to { score, notes }. */
export function mindTalk(game, { said }) {
  return call(game, { className: 'hs-mind', people: [{ look: 'psych', role: 'פסיכולוג/ית' }], place: 'ריאיון פסיכולוג · זום', extra: 'רשמי (12.03.2024): השיחה בודקת "התאמה סופית". מה שואלים בה: לא נמצא מקור.', quiet: true }, async (api) => {
    await api.say('שלום. כאן אין תשובה נכונה, ואין שעון. אפשר לקחת רגע לפני כל תשובה.', 0);
    let points = 0;
    const notes = [];
    for (const item of [MIND.hold, MIND.sights, MIND.back[said] ?? MIND.back.people]) {
      const a = await askOptions(api, item.q, item.options, 0);
      points += a.score;
      notes.push({ q: item.q, score: a.score });
      await api.say(a.say, 0);
    }
    await api.say('תודה ששיתפת. זה הכול להיום.', 0);
    return { score: points / 6, notes };
  });
}
