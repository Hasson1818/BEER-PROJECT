import { showScreen, el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';
import { createRoom, createCorridor, createPerson } from './rooms.js';
import { STATIONS, RULES, gx } from './content.js';
import { wait, shuffle, clamp, expose, sound, numberKeys, source, cardOn, heading, nextButton, draggable, createClock, mmss, sceneLayout } from './talkbox.js';
import { svg } from './people.js';

// משימה ב׳: the six stations of the מרק״ם. A corridor with six doors, a bell, a sheet on the door, ten minutes that run
// fast, and a person. In a simulation the actor leaves half-way, and the rater comes in and asks what happened there.

const TINT = { dad: '#eadfca', friend: '#e8dccd', camp: '#e4e2cc', unfinished: '#dfe3dc', why: '#ebe0d6', slot: '#dde2e4' };

/** Plays the six stations. Resolves to { order, ratio, domains, byStation, early, silences, carried, flags, noticed }. */
export function circuit(game, { who = 'm', prep = 'course', cards = [] } = {}) {
  return showScreen(game, 'tz-screen', async (root, close, { onClose }) => {
    // The rules, on one card.
    const intro = cardOn(root, 'tz-intro');
    heading(intro, 'משימה ב׳ · מרכז ההערכה', 'שש דלתות, עשר דקות בכל אחת');
    const rules = el('ol', 'tz-rules');
    for (const [icon, text] of [
      ['🔔', 'צלצול, דף על הדלת, נכנסים. עשר הדקות רצות כאן מהר.'],
      ['👂', 'לפעמים מי שמולך עוד לא סיים/ה לדבר. מי שעונה באמצע, קוטע/ת.'],
      ['🪞', 'בסימולציות השחקן/ית יוצא/ת, והמעריך/ה שואל/ת מה קרה שם.'],
    ]) {
      const li = el('li', '');
      li.append(el('span', 'tz-rule-icon', icon), el('span', '', text));
      rules.append(li);
    }
    intro.append(rules, source('stations', who), source('noknow', who), el('p', 'tz-small', 'התרחישים, הדמויות והניקוד הם של המשחק. סדר התחנות משתנה בכל משחק.'));
    await nextButton(intro, 'לקומה 4');
    intro.remove();

    const ui = sceneLayout(root, who);
    const label = el('div', 'tz-hud-label');
    const dots = el('div', 'tz-dots');
    const clockBox = el('div', 'tz-clock', '10:00');
    ui.hud.append(label, dots, clockBox);
    let room = null;
    const clock = createClock((left) => {
      clockBox.textContent = mmss(left);
      clockBox.classList.toggle('low', left <= 120);
      room?.clock(clamp(left / 600, 0, 1));
    });
    onClose(() => {
      clock.destroy();
      expose('__tzAsk', null);
      expose('__tzPhase', null);
    });

    const forced = import.meta.env.DEV ? window.__tzOrder : null; // the test bot can ask for an order
    const order = forced ? forced.map((id) => STATIONS.find((s) => s.id === id)) : shuffle(STATIONS);
    const result = { order: order.map((s) => s.id), byStation: {}, early: 0, silences: 0, carried: 0, flags: {}, noticed: false };
    const chips = order.map((_, k) => {
      const d = el('span', 'tz-dot', String(k + 1));
      dots.append(d);
      return d;
    });

    let thought = null;
    let carried = false;
    for (const [k, station] of order.entries()) {
      chips.forEach((c, i) => (c.className = `tz-dot${i < k ? ' done' : i === k ? ' now' : ''}`));
      label.textContent = `תחנה ${k + 1}`;
      label.append(el('span', 'tz-long', ' מתוך 6'));
      carried = await corridor(k, station, thought);
      if (carried) result.carried++;
      const tally = { got: [0, 0, 0], max: [0, 0, 0] };
      const add = (s, max = [2, 2, 2]) => {
        for (let i = 0; i < 3; i++) {
          tally.got[i] += s[i];
          tally.max[i] += max[i];
        }
      };
      ui.stage.classList.remove('is-corridor');
      root.classList.remove('in-corridor');
      root.classList.add('in-room');
      clock.set(600 * (1 - (carried ? RULES.carry : 0)));
      const ctx = { station, add, tally, carried };
      expose('__tzPhase', station.id);
      if (station.kind === 'sim') await sim(ctx);
      else if (station.kind === 'interview') await interview(ctx);
      else await caseTalk(ctx);
      clock.pause();
      const ratio = [0, 1, 2].map((i) => (tally.max[i] ? clamp(tally.got[i] / tally.max[i], 0, 1) : 0));
      result.byStation[station.id] = ratio;
      const mean = (ratio[0] + ratio[1] + ratio[2]) / 3;
      thought = gx(mean >= 0.6 ? station.thoughts.good : station.thoughts.bad, who);
      sound.bell();
      root.classList.remove('in-room');
    }
    const list = Object.values(result.byStation);
    result.domains = [0, 1, 2].map((i) => list.reduce((a, r) => a + r[i], 0) / list.length);
    result.ratio = result.domains.reduce((a, b) => a + b, 0) / 3;
    chips.forEach((c) => (c.className = 'tz-dot done'));

    // Out of the last room.
    const c = createCorridor();
    root.classList.add('in-corridor');
    ui.stage.querySelector('svg')?.remove();
    ui.stage.prepend(c.node);
    for (let i = 0; i < 6; i++) c.state(i, 'done');
    c.go(5, true);
    c.zoom(0.8);
    label.textContent = 'סוף';
    clockBox.textContent = '0:00';
    root.classList.add('is-end');
    ui.clear();
    ui.box.append(el('p', 'tz-direction', 'שש דלתות מאחוריך. אף אחד לא אומר איך היה.'), source('mirror', who), source('pressure', who));
    await nextButton(ui.box, 'לחדר המחשבים');
    close(result);

    // ---------- Between the doors ----------

    async function corridor(k, station, lastThought) {
      expose('__tzPhase', 'corridor');
      root.classList.add('in-corridor');
      ui.stage.classList.add('is-corridor');
      ui.clear();
      const c = createCorridor();
      room = null;
      ui.stage.querySelector('svg')?.remove();
      ui.stage.prepend(c.node);
      for (let i = 0; i < 6; i++) c.state(i, i < k ? 'done' : i === k ? 'now' : 'wait');
      c.go(Math.max(0, k - 1), true);
      clockBox.textContent = '—';
      clockBox.classList.remove('low');
      await wait(250);
      c.go(k);
      sound.steps(k ? 6 : 3);

      let kept = false;
      if (lastThought) {
        const cloud = el('div', 'tz-thought');
        cloud.append(el('p', '', lastThought));
        ui.over.append(cloud);
        ui.box.innerHTML = '';
        const bar = el('div', 'tz-bar');
        const fill = el('i');
        bar.append(fill);
        const go = button('להשאיר את התחנה מאחור', 'pp-btn tz-leave');
        go.dataset.act = 'leave';
        ui.box.append(el('p', 'tz-direction', 'הדלת הבאה כבר כאן, והראש עוד בחדר הקודם.'), go, bar, el('p', 'tz-small', 'מי שנכנס/ת עם המחשבה מתחיל/ה עם פחות זמן (של המשחק).'));
        go.focus({ preventScroll: true });
        fill.style.transition = `width ${RULES.corridorSeconds}s linear`;
        requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = '0%')));
        kept = await new Promise((resolve) => {
          const timer = setTimeout(() => resolve(true), RULES.corridorSeconds * 1000);
          go.addEventListener('click', () => {
            clearTimeout(timer);
            fx.click();
            resolve(false);
          });
        });
        go.disabled = true;
        cloud.classList.add(kept ? 'stay' : 'gone');
        if (!kept) sound.soft();
        await wait(kept ? 150 : 550);
        ui.over.innerHTML = '';
      } else await wait(700);

      // The bell, and the sheet on the door.
      sound.bell();
      c.ring();
      ui.box.innerHTML = '';
      ui.box.append(el('p', 'tz-direction bell', kept ? '🔔 צלצול. נכנסים עם המחשבה הקודמת.' : '🔔 צלצול.'));
      await wait(750);
      c.zoom(1.45);
      const sheet = el('div', 'tz-sheet');
      const isCase = station.kind === 'case';
      sheet.append(el('p', 'tz-sheet-n', `דלת ${k + 1}`), el('h3', '', station.title));
      for (const line of station.sheet) sheet.append(el('p', '', gx(line, who)));
      ui.over.append(sheet);
      ui.box.innerHTML = '';
      const enter = button('להיכנס לחדר 🚪', 'pp-btn tz-enter');
      enter.dataset.act = 'enter';
      if (isCase) {
        const bar = el('div', 'tz-bar');
        const fill = el('i');
        bar.append(fill);
        ui.box.append(el('p', 'tz-direction', 'קוראים עד שהזמן נגמר. בפנים כבר אין את הדף.'), bar, enter, source('read3', who));
        fill.style.transition = `width ${RULES.readSeconds}s linear`;
        requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = '0%')));
      } else ui.box.append(el('p', 'tz-direction', 'קוראים את הדף ונכנסים.'), enter);
      enter.focus({ preventScroll: true });
      await new Promise((resolve) => {
        const timer = isCase ? setTimeout(resolve, RULES.readSeconds * 1000) : 0;
        enter.addEventListener('click', () => {
          clearTimeout(timer);
          resolve();
        });
      });
      enter.disabled = true;
      sheet.classList.add('gone');
      sound.door();
      c.open(k, true);
      c.zoom(2.6);
      await wait(520);
      ui.stage.classList.add('fade');
      await wait(260);
      ui.over.innerHTML = '';
      c.node.remove();
      ui.stage.classList.remove('fade');
      return kept;
    }

    function openRoom(options) {
      room = createRoom(options);
      ui.stage.querySelector('svg')?.remove();
      ui.stage.prepend(room.node);
      room.camera();
      room.clock(clock.left / 600);
      return room;
    }

    /** One question to the player, scored. Returns the choice, or null when the clock stopped it. */
    async function round(ctx, r, { name, person, verb, press = false, keep = false } = {}) {
      if (r.mood) person.setMood(r.mood);
      if (r.more) setTimeout(() => room?.zoom(1.12), 900);
      const got = await ui.ask({ name, person, line: r.line ?? r.q, more: r.more, choices: r.choices, clock, verb, press, keep });
      room?.zoom(1);
      if (!got) {
        ctx.add([0, 0, 0]);
        return null;
      }
      const { choice, early } = got;
      if (choice.breath) return choice;
      const s = [...choice.s];
      if (early) {
        result.early++;
        s[0] = Math.max(0, s[0] - 1);
      }
      ctx.add(s);
      if (choice.back) ctx.tally.got[0] = Math.min(ctx.tally.max[0], ctx.tally.got[0] + 1);
      if (choice.flag) ctx.flag = choice.flag;
      if (early) {
        person.setMood('closed');
        room?.light(-0.5);
        await ui.reply({ name, person, mine: choice.text, text: 'רגע. לא סיימתי.' });
        return { ...choice, cut: true };
      }
      if (choice.r) {
        const [mood, text, light = 0] = choice.r;
        await wait(120);
        person.setMood(mood);
        room?.light(light);
        await ui.reply({ name, person, mine: choice.text, text });
      }
      return choice;
    }

    // ---------- A simulation ----------

    async function sim(ctx) {
      const { station } = ctx;
      const { actor: a } = station;
      const slower = prep === 'course' ? 1.25 : 1;
      openRoom({ kind: 'sim', props: a.props, child: Boolean(station.child), tint: TINT[station.id] });
      const actor = room.add(createPerson(a.look));
      actor.setMood(a.start, { instant: true });
      let noticed = false;
      if (station.child) {
        const look = () => {
          if (noticed) return;
          noticed = true;
          result.noticed = true;
          room.child.classList.add('seen');
          fx.click();
          const tip = el('div', 'tz-tip', station.child.line);
          ui.over.append(tip);
          setTimeout(() => tip.remove(), 4200);
        };
        room.child.setAttribute('aria-label', station.child.label);
        room.child.addEventListener('click', look);
        room.child.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && look());
      }
      const cap = el('div', 'tz-cap', result.seenMirror ? 'סימולציה' : 'סימולציה · מאחורי החלון הכהה יושב/ת מעריך/ה');
      ui.over.append(cap);
      result.seenMirror = true;
      clock.run(300, 300 / (RULES.simSeconds * slower));
      let timeUp = false;
      for (const [n, r] of station.rounds.entries()) {
        const choice = await round(ctx, r, { name: a.name, person: actor, verb: a.verb });
        if (!choice) {
          timeUp = true;
          station.rounds.slice(n + 1).forEach(() => ctx.add([0, 0, 0])); // what was never said counts as nothing
          break;
        }
        if (choice.silence && !choice.cut) await silence(ctx, station.silence, actor, a.name);
      }
      cap.remove();
      if (timeUp) {
        actor.setMood('neutral');
        await ui.note(`דפיקה בדלת. עברו חמש דקות, ו${a.name} ${a.verb === 'מדברת' ? 'יוצאת' : 'יוצא'}.`);
      } else if (clock.left > 300) await clock.wind(300);
      room.light(0);
      ui.box.innerHTML = '';
      ui.box.append(el('p', 'tz-direction', `${a.name} ${a.verb === 'מדברת' ? 'קמה ויוצאת' : 'קם ויוצא'}.`));
      sound.steps(4);
      room.child?.classList.add('gone'); // the child goes out as well: who did not look has nothing more to see
      await room.leave(actor);
      sound.door();
      await wait(200);
      sound.light();
      room.mirror(true);
      room.zoom(1.08);
      await ui.note('האור מאחורי החלון נדלק. כל הזמן הזה מישהו צפה.', 2300);
      room.mirror(false);
      room.zoom(1);
      const rater = createPerson(station.rater.look);
      sound.steps(4);
      await room.enter(rater);
      clock.run(0, 300 / RULES.debriefSeconds);
      for (const [n, d] of station.debrief.entries()) {
        const key = d.variants ? (station.child && noticed ? 'noticed' : d.variants[ctx.flag] ? ctx.flag : 'base') : null;
        rater.setMood('neutral');
        const choice = await round(ctx, { q: d.q, choices: key ? d.variants[key] : d.choices }, { name: station.rater.name, person: rater });
        if (!choice) {
          station.debrief.slice(n + 1).forEach(() => ctx.add([0, 0, 0]));
          break;
        }
        rater.setMood('writing');
        sound.pen();
        await ui.reply({ name: station.rater.name, person: null, mine: choice.text, text: null, hold: 500 });
      }
      if (ctx.flag) result.flags[station.id] = ctx.flag;
      rater.setMood('neutral');
      await ui.reply({ name: station.rater.name, person: rater, text: clock.left <= 0.5 ? 'הזמן נגמר. תודה.' : 'תודה. אפשר לצאת.' });
    }

    /** The friend is quiet. Doing nothing is the good answer; the two buttons are there to tempt. */
    async function silence(ctx, data, person, name) {
      expose('__tzPhase', 'silence');
      ui.box.innerHTML = '';
      const ring = el('div', 'tz-silence');
      const fill = el('i');
      ring.append(fill);
      const grid = el('div', 'tz-choices');
      const buttons = data.tempt.map((text, i) => {
        const b = button('', 'tz-choice quiet');
        b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-choice-text', gx(text, who)));
        grid.append(b);
        return b;
      });
      ui.box.append(el('p', 'tz-direction', data.note), ring, grid);
      person.setMood('sad');
      room.zoom(1.1);
      fill.style.transition = 'width 6s linear';
      requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = '100%')));
      const stayed = await new Promise((resolve) => {
        const off = numberKeys(() => buttons);
        const timer = setTimeout(() => (off(), resolve(true)), 6000);
        for (const b of buttons)
          b.addEventListener('click', () => {
            clearTimeout(timer);
            off();
            resolve(false);
          });
      });
      room.zoom(1);
      const [mood, text, light] = stayed ? data.stay : data.broke;
      ctx.add(stayed ? [2, 2, 2] : [0, 1, 1]);
      if (stayed) result.silences++;
      person.setMood(mood);
      room.light(light);
      expose('__tzPhase', ctx.station.id);
      await ui.reply({ name, person, text });
    }

    // ---------- An interview ----------

    async function interview(ctx) {
      const { station } = ctx;
      const slower = prep === 'group' ? 1.25 : 1;
      openRoom({ kind: 'talk', props: 'paper', tint: TINT[station.id] });
      const doc = room.add(createPerson(station.rater.look));
      doc.setMood('interest', { instant: true });
      const { name } = station.rater;
      clock.run(0, 600 / (RULES.talkSeconds * slower));
      if (station.id === 'unfinished') {
        const card = await storyCards(ctx, doc, name);
        if (!card) {
          ctx.add([0, 0, 0]); // the question that was never reached counts as nothing
          return out(doc, name);
        }
        const press = station.press;
        room.zoom(1.18);
        const first = await round(ctx, press, { name, person: doc, press: true });
        if (!first) return out(doc, name);
        if (first.breath) {
          await breathe();
          const then = await round(ctx, { line: '…אז?', mood: 'stern', choices: press.after }, { name, person: doc });
          if (!then) return out(doc, name);
        }
        return out(doc, name);
      }
      const q = station.q;
      const choices = prep === 'memorize' ? [q.memorized, ...q.choices] : q.choices;
      const first = await round(ctx, { ...q, choices }, { name, person: doc, keep: prep === 'memorize' });
      if (!first) {
        ctx.add([0, 0, 0]);
        return out(doc, name);
      }
      if (first.id === 'memo') result.flags.memo = true;
      const follow = station.follow[first.id] ?? station.follow.base;
      const second = await round(ctx, { ...follow, mood: 'interest' }, { name, person: doc });
      if (!second) return out(doc, name);
      return out(doc, name);
    }

    async function out(person, name) {
      person.setMood('writing');
      sound.pen();
      const late = clock.left <= 0.5;
      await ui.reply({ name, person: null, text: late ? 'הזמן נגמר. תודה.' : 'תודה רבה. אפשר לצאת.' });
    }

    /** Pick one of your own stories: the cards of the questionnaire. */
    async function storyCards(ctx, doc, name) {
      const { station } = ctx;
      ui.box.innerHTML = '';
      const p = el('p', 'tz-text');
      const grid = el('div', 'tz-story-row');
      ui.box.append(el('div', 'tz-speaker', name), p, grid);
      await ui.type(p, gx(station.open, who), doc);
      const list = shuffle(station.cards);
      const pick = await new Promise((resolve) => {
        const buttons = list.map((c, i) => {
          const info = cards.find((x) => x.id === c.id);
          const b = button('', 'tz-story small');
          b.dataset.id = c.id;
          b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-story-icon', info.icon), el('b', '', info.title), el('small', '', info.when));
          b.addEventListener('click', () => {
            fx.click();
            finish(c);
          });
          grid.append(b);
          return b;
        });
        const offKeys = numberKeys(() => buttons);
        const offClock = clock.onStop(() => finish(null));
        expose('__tzAsk', { list: list.map((c, i) => ({ id: c.id, v: c.s[0] + c.s[1] + c.s[2], i })), ready: true });
        function finish(v) {
          offKeys();
          offClock();
          expose('__tzAsk', null);
          resolve(v);
        }
      });
      if (!pick) {
        ctx.add([0, 0, 0], [2, 1, 2]);
        return null;
      }
      ctx.add(pick.s, [2, 1, 2]);
      const [mood, text] = pick.r;
      doc.setMood(mood);
      await ui.reply({ name, person: doc, mine: pick.say, text });
      return pick;
    }

    /** One slow breath before answering. */
    async function breathe() {
      expose('__tzPhase', 'breath');
      ui.box.innerHTML = '';
      ui.box.classList.remove('press');
      const circle = el('div', 'tz-breath');
      circle.append(el('span', '', 'נשימה'));
      ui.box.append(circle, el('p', 'tz-direction', 'הוא מחכה. מותר לחשוב.'));
      sound.soft();
      await wait(2600);
      expose('__tzPhase', 'unfinished');
    }

    // ---------- The case ----------

    async function caseTalk(ctx) {
      const { station } = ctx;
      const slower = prep === 'group' ? 1.25 : 1;
      openRoom({ kind: 'talk', props: 'paper', tint: TINT[station.id] });
      const doc = room.add(createPerson(station.rater.look));
      doc.setMood('interest', { instant: true });
      const { name } = station.rater;
      clock.run(0, 600 / (RULES.caseSeconds * slower));
      const sorted = await sortSides(station, doc, name);
      const valid = (side) => sorted.filter((x) => x.to === side && (!x.item.side || x.item.side === side)).length;
      const low = Math.min(valid('old'), valid('new'));
      ctx.add(low >= 2 ? [2, 2, 2] : low === 1 ? [1, 1, 1] : [0, 0, 0]);
      result.sorted = { old: valid('old'), new: valid('new') };
      if (sorted.length < station.items.length) {
        ctx.add([0, 0, 0]);
        ctx.add([0, 0, 0]);
        return out(doc, name);
      }
      doc.setMood(low >= 2 ? 'warm' : 'skeptic');
      await ui.reply({ name, person: doc, text: low >= 2 ? 'שני הצדדים על השולחן. יפה.' : 'צד אחד כמעט ריק. גם לו יש סיפור.' });
      const first = await round(ctx, station.decide, { name, person: doc });
      if (!first) {
        ctx.add([0, 0, 0]);
        return out(doc, name);
      }
      room.zoom(1.15);
      const push = await round(ctx, station.push, { name, person: doc, press: true });
      if (!push) return out(doc, name);
      return out(doc, name);
    }

    /** Six cards, one by one, to one of two pans of a scale: drag, arrow keys, or the two buttons. */
    async function sortSides(station, doc, name) {
      ui.box.innerHTML = '';
      const p = el('p', 'tz-text');
      ui.box.append(el('div', 'tz-speaker', name), p);
      await ui.type(p, gx(station.ask, who), doc);
      expose('__tzPhase', 'sort');
      const wrap = el('div', 'tz-sort');
      const scale = svg('svg', { viewBox: '0 0 420 116', class: 'tz-scale', 'aria-hidden': 'true' });
      svg('path', { d: 'M 210 24 V 104 M 170 108 H 250', stroke: '#b98b4a', 'stroke-width': 8, 'stroke-linecap': 'round' }, scale);
      const beam = svg('g', { class: 'tz-beam' }, scale);
      svg('path', { d: 'M 70 26 H 350', stroke: '#e0b566', 'stroke-width': 7, 'stroke-linecap': 'round' }, beam);
      const pans = [350, 70].map((x) => {
        const g = svg('g', { class: 'tz-pan' }, scale);
        svg('path', { d: `M ${x} 26 L ${x - 44} 68 M ${x} 26 L ${x + 44} 68`, stroke: '#d8c9a4', 'stroke-width': 2.5 }, g);
        svg('path', { d: `M ${x - 52} 68 H ${x + 52} C ${x + 44} 90 ${x - 44} 90 ${x - 52} 68 Z`, fill: '#e0b566' }, g);
        return { g, x, stones: svg('g', {}, g) };
      });
      svg('circle', { cx: 210, cy: 24, r: 8, fill: '#f4d592' }, scale);
      // The first side is on the right, like the reading direction.
      const sides = station.sides.map((side, i) => {
        const b = button('', 'tz-side');
        b.dataset.side = side.id;
        b.append(el('span', 'tz-key', String(i + 1)), el('span', 'tz-side-icon', side.icon), el('span', '', side.label));
        return b;
      });
      const holder = el('div', 'tz-sort-card');
      const row = el('div', 'tz-side-row');
      row.append(sides[0], holder, sides[1]);
      wrap.append(scale, row, el('p', 'tz-small', matchMedia('(pointer: coarse)').matches ? 'גוררים את הכרטיס לצד, או לוחצים על הצד.' : 'גוררים את הכרטיס לצד, לוחצים על הצד, או חיצי המקלדת.'));
      ui.box.append(wrap);
      const done = [];
      const count = { old: 0, new: 0 };
      let stop = false;
      for (const item of shuffle(station.items)) {
        const card = el('div', 'tz-item', gx(item.text, who));
        holder.innerHTML = '';
        holder.append(card);
        expose('__tzSort', { id: item.id, side: item.side ?? (count.old <= count.new ? 'old' : 'new') });
        const to = await new Promise((resolve) => {
          let offDrag = () => {};
          const finish = (v) => {
            offDrag();
            offClock();
            document.removeEventListener('keydown', onKey);
            sides.forEach((b) => (b.onclick = null));
            resolve(v);
          };
          const onKey = (e) => {
            if (e.key === 'ArrowRight' || e.key === '1') finish(station.sides[0].id);
            if (e.key === 'ArrowLeft' || e.key === '2') finish(station.sides[1].id);
          };
          document.addEventListener('keydown', onKey);
          const offClock = clock.onStop(() => finish(null));
          sides.forEach((b, i) => (b.onclick = () => finish(station.sides[i].id)));
          offDrag = draggable(card, {
            onMove: (x, y, dx) => sides.forEach((b, i) => b.classList.toggle('hot', i === 0 ? dx > 40 : dx < -40)),
            onDrop: (x, y, dx) => {
              sides.forEach((b) => b.classList.remove('hot'));
              if (Math.abs(dx) > 40) finish(station.sides[dx > 0 ? 0 : 1].id);
            },
          });
        });
        if (!to) {
          stop = true;
          break;
        }
        fx.click();
        count[to]++;
        done.push({ item, to });
        const pan = pans[to === 'old' ? 0 : 1];
        const n = count[to] - 1;
        svg('circle', { cx: pan.x - 26 + (n % 3) * 26, cy: 58 - Math.floor(n / 3) * 20, r: 11, fill: to === 'old' ? '#6fa6b8' : '#d9826a', stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 2 }, pan.stones);
        const tilt = clamp((count.old - count.new) * 4, -12, 12);
        beam.setAttribute('transform', `rotate(${tilt} 210 26)`);
        const dy = Math.sin((tilt * Math.PI) / 180) * 140;
        pans[0].g.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
        pans[1].g.setAttribute('transform', `translate(0 ${(-dy).toFixed(1)})`);
        doc.setMood(Math.abs(count.old - count.new) > 2 ? 'skeptic' : 'interest');
        await wait(120);
      }
      expose('__tzSort', null);
      expose('__tzPhase', station.id);
      if (!stop) await wait(350);
      return done;
    }
  });
}

