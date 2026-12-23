import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone } from '../../pilot-path/shared/fx.js';
import { createRoom } from './figure.js';
import { createInterview, basePose } from './engine.js';
import { SIGN, LIOR, TURNS, NEED_TOPICS, HELLO, KINDS, BODY, topicCard, gendered } from './content.js';
import { choiceButton, numberKeys, notebook, bookButton, shuffle, pause, glue } from './ui.js';

// The rooms with a person in them: the simulation itself (you interview "ליאור"), the soldier after he steps out of the
// role, and the very last scene, when a real candidate comes in. All of them are seen from the interviewer's chair.

/**
 * The frame that all the rooms share: the picture, a speech bubble and a panel for the choices.
 * say(text, { energy, pose, quiet }) types what the person says; a click anywhere finishes the line.
 */
export function openRoom(root, { look, room = 'sim', name, sign = null }) {
  const stage = el('div', 'av-stage');
  const view = el('div', 'av-view');
  const figure = createRoom(view, { look, room });
  const top = el('div', 'av-top');
  if (sign) top.append(el('p', 'av-sign', sign));
  const caption = el('p', 'av-caption', '');
  view.append(top, caption);
  const bubble = el('div', 'av-bubble');
  const who = el('b', 'av-bubble-name', name);
  const text = el('p', 'av-bubble-text', '');
  const voice = el('div', 'av-voice');
  voice.setAttribute('aria-hidden', 'true');
  bubble.append(who, text, voice);
  bubble.classList.add('empty');
  bubble.setAttribute('aria-live', 'polite');
  stage.append(view, bubble);
  const panel = el('div', 'av-panel');
  root.append(stage, panel);

  /** The voice, drawn: a closed person gives a short flat line, an open one a long and lively one. */
  function drawVoice(length, energy) {
    voice.innerHTML = '';
    const bars = Math.max(3, Math.min(34, Math.round(length / 3)));
    for (let i = 0; i < bars; i++) {
      const bar = el('i');
      bar.style.setProperty('--h', `${Math.round(3 + energy * (5 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 14))}px`);
      bar.style.animationDelay = `${(i % 7) * 70}ms`;
      voice.append(bar);
    }
  }

  async function say(line, { energy = 0.6, pose = null, stageLine = false } = {}) {
    if (pose) figure.pose(pose);
    bubble.classList.remove('empty');
    bubble.classList.toggle('stage-line', stageLine);
    bubble.style.setProperty('--size', energy < 0.35 ? '1rem' : energy > 0.75 ? '1.16rem' : '1.08rem');
    text.textContent = '';
    if (stageLine) {
      voice.innerHTML = '';
      text.textContent = line;
      await pause(900);
      return;
    }
    drawVoice(line.length, energy);
    voice.classList.add('on');
    figure.talk(true, 0.4 + energy * 0.8);
    let skip = false;
    const onSkip = () => (skip = true);
    root.addEventListener('pointerdown', onSkip);
    for (let i = 1; i <= line.length && !skip; i++) {
      text.textContent = line.slice(0, i);
      const char = line[i - 1];
      const hush = char === '…';
      figure.talk(!hush && char !== '.', 0.4 + energy * 0.8);
      if (i % 3 === 1 && /[א-ת]/.test(char)) tone(118 + energy * 26 + Math.random() * 26, 0.07, { type: 'triangle', volume: 0.018 + energy * 0.03, slide: 105 });
      await pause(hush ? 420 : char === '.' ? 170 : 34 - energy * 8);
    }
    root.removeEventListener('pointerdown', onSkip);
    text.textContent = line;
    figure.talk(false);
    voice.classList.remove('on');
    await pause(200);
  }

  /** Numbered choices in the panel; resolves to the index. */
  function ask(options, { className = '' } = {}) {
    return new Promise((resolve) => {
      const box = el('div', `av-choices ${className}`.trim());
      const buttons = options.map((label, k) => {
        const b = choiceButton(label, k);
        b.addEventListener('click', () => {
          fx.click();
          off();
          box.remove();
          resolve(k);
        });
        box.append(b);
        return b;
      });
      const off = numberKeys(() => buttons);
      panel.append(box);
      buttons[0]?.focus({ preventScroll: true });
    });
  }

  return { stage, view, top, panel, bubble, figure, caption, say, ask, clear: () => bubble.classList.add('empty') };
}

/**
 * Twelve turns opposite "ליאור". Resolves to what really happened there:
 * { opened, facts, kinds, judged, contra, quiets, over, lines, hello, plan, left }.
 */
export function runSimulation(game, { story, plan, rattled = 0, who }) {
  return showScreen(game, 'av-room-screen av-sim', async (root, close, { onClose }) => {
    const room = openRoom(root, { look: 'lior', name: LIOR.name, sign: SIGN });
    const { figure, panel } = room;
    let offKeys = () => {};
    onClose(() => {
      offKeys();
      figure.destroy();
      if (import.meta.env.DEV) delete window.__avSim;
    });

    figure.pose('guarded', { snap: true });
    figure.svg.classList.add('waiting');
    await introCard(panel, {
      eyebrow: 'הסימולציה',
      title: 'עכשיו השאלות שלך',
      lines: [
        `${gendered('{אתה|את}', who)} בכיסא של המראיין/ת. מולך ״ליאור״: מש״ק שמשחק מלש״ב בן 17. הוא לא ישתף פעולה בקלות, וזה בכוונה.`,
        `יש ${TURNS} תורות. בכל תור שואלים שאלה אחת, או שותקים שלוש שניות.`,
        'כמה הוא סומך עליך? זה לא מופיע כמספר. צריך להסתכל עליו: הידיים, המבט, כמה הוא נשען קדימה, וכמה הוא מדבר.',
        `נושא ״נפתח״ כששומעים מה עומד מאחוריו. פחות מ־${NEED_TOPICS} נושאים, או שלוש שאלות שיפוטיות, והריאיון נגמר.`,
      ],
      practice: false,
      startLabel: 'לפתוח את הדלת',
      note: 'ליאור, הסיפור שלו והכללים הם <b>של המשחק</b>.',
    });
    figure.svg.classList.remove('waiting');
    fx.click();
    await figure.enter('guarded');

    // The first sentence is not a turn, but it sets the tone.
    const last = el('div', 'av-last');
    last.append(el('p', 'av-prompt', 'הוא יושב. מה המשפט הראשון שלך?'));
    panel.append(last);
    const hi = HELLO[await room.ask(HELLO.map((h) => gendered(h.text, who)))];
    const it = createInterview({ story, plan, hello: hi.trust, rattled });
    const energy = () => Math.max(0.12, Math.min(1, (it.trust - 15) / 75));
    figure.pose(hi.pose);
    await pause(400);
    await room.say(hi.reply, { energy: energy() });
    figure.pose(basePose(it.trust));

    const turns = el('p', 'av-turns', '');
    room.top.append(turns);
    const strip = el('div', 'av-strip');
    const book = bookButton(() => notebook(root, it.lines, it.facts));
    panel.innerHTML = '';
    panel.append(strip, last);

    function drawStrip() {
      strip.innerHTML = '';
      for (const id of plan) {
        const card = topicCard(id);
        const state = it.at[id];
        const chip = el('span', `av-chip${id === it.current && !it.over ? ' on' : ''}${state.depth === 2 ? ' done' : state.depth === 1 ? ' half' : ''}`);
        chip.append(el('i', '', state.depth === 2 ? '✓' : card.icon), el('span', '', card.label));
        chip.title = state.depth === 2 ? 'נפתח' : state.depth === 1 ? 'נגעת בו. עוד לא נפתח' : 'עוד לא דיברתם על זה';
        strip.append(chip);
      }
      strip.append(book);
      turns.textContent = it.left === 1 ? 'תור אחרון' : `נשארו ${it.left} תורות`;
      turns.classList.toggle('low', it.left <= 3);
      figure.clock((TURNS - it.left) / TURNS);
    }
    const body = (name) => {
      figure.pose(name);
      room.caption.textContent = BODY[name] ?? '';
    };
    /** What the player just did, with its name. Shown only afterwards: the player should hear the difference first. */
    function drawLast({ kind, q, note }) {
      last.innerHTML = '';
      const tag = KINDS[kind];
      const line = el('p', 'av-asked');
      line.append(el('span', `av-kind ${tag.tone}`, tag.label), el('span', '', kind === 'quiet' || kind === 'awkward' ? q : glue(`״${q}״`)));
      last.append(line);
      if (note) last.append(el('p', 'av-noted', note));
    }
    drawStrip();
    body(basePose(it.trust));
    if (it.trust < 32) last.replaceChildren(el('p', 'av-prompt', 'הוא נכנס סגור. אפשר עדיין לתקן.'));
    else last.replaceChildren(el('p', 'av-prompt', `הנושא הראשון בתוכנית שלך: ${topicCard(plan[0]).label}`));

    function choose() {
      const o = it.options();
      const list = [
        ...shuffle(o.questions).map((x) => ({ type: 'ask', ...x })),
        { type: 'quiet' },
        ...(o.next ? [{ type: 'go', id: o.next, label: `${it.at[o.next].entered ? 'לחזור ל' : 'לעבור ל'}${topicCard(o.next).label}` }] : []),
        ...(o.lead ? [{ type: 'go', id: o.lead, lead: true, label: `ללכת אחרי מה שאמר: ${topicCard(o.lead).label}` }] : []),
        ...(o.canEnd ? [{ type: 'end', label: 'לסיים את הריאיון' }] : []),
      ];
      if (import.meta.env.DEV) window.__avSim = { it, options: o, phase: 'choose' };
      return new Promise((resolve) => {
        const box = el('div', 'av-choices av-turn');
        const moves = el('div', 'av-moves');
        const buttons = list.map((x, k) => {
          let b;
          if (x.type === 'ask') {
            b = choiceButton(`״${x.q}״`, k);
            b.dataset.kind = x.kind;
            box.append(b);
          } else {
            b = choiceButton(x.type === 'quiet' ? '🤫 לשתוק שלוש שניות' : x.label, k, `av-move ${x.type}${x.lead ? ' lead' : ''}`);
            b.dataset.move = x.lead ? 'lead' : x.type;
            moves.append(b);
          }
          b.addEventListener('click', () => {
            fx.click();
            offKeys();
            box.remove();
            resolve(x);
          });
          return b;
        });
        box.append(moves);
        offKeys = numberKeys(() => (document.querySelector('.av-notebook') ? [] : buttons));
        panel.append(box);
        buttons[0].focus({ preventScroll: true });
      });
    }

    /** Three real seconds. Resolves to true when the player could not wait. */
    function silence() {
      return new Promise((resolve) => {
        const box = el('div', 'av-silence');
        const ring = el('div', 'av-ring');
        ring.append(el('b', '', '3'));
        const speak = button('לדבר', 'pp-btn secondary');
        speak.dataset.move = 'speak';
        box.append(ring, el('p', '', 'שקט. מסתכלים עליו, ומחכים.'), speak);
        panel.append(box);
        const fast = import.meta.env.DEV && window.__avFast;
        const step = fast ? 90 : 1000;
        ring.style.animationDuration = `${step * 3}ms`;
        let leftSeconds = 3;
        fx.tick();
        const timer = setInterval(() => {
          leftSeconds--;
          ring.firstChild.textContent = String(Math.max(0, leftSeconds));
          if (leftSeconds > 0) fx.tick();
          else done(false);
        }, step);
        const done = (broken) => {
          clearInterval(timer);
          box.remove();
          resolve(broken);
        };
        speak.addEventListener('click', () => {
          fx.click();
          done(true);
        });
      });
    }

    while (!it.over) {
      const pick = await choose();
      if (import.meta.env.DEV) window.__avSim.phase = 'busy';
      if (pick.type === 'end') {
        it.end();
        break;
      }
      if (pick.type === 'go') {
        const early = it.go(pick.id);
        drawStrip();
        const line = el('p', 'av-prompt', early ? `${topicCard(pick.id).label}. הוא מתיישר בכיסא. מוקדם לו.` : pick.lead ? `${topicCard(pick.id).label}. הלכת אחרי מה שהוא אמר.` : `הנושא: ${topicCard(pick.id).label}`);
        last.replaceChildren(line);
        body(basePose(it.trust));
        continue;
      }
      const before = energy();
      let out;
      if (pick.type === 'quiet') {
        last.innerHTML = '';
        body(it.last === 'reveal' ? 'down' : it.last === 'rest' ? 'window' : 'think');
        out = it.quiet(await silence());
      } else {
        drawLast({ kind: pick.kind, q: pick.q });
        figure.look(0, 0);
        out = it.ask(pick.kind);
        if (out.hurt) {
          figure.pose('hurt', { quick: true });
          room.caption.textContent = BODY.hurt;
        } else if (out.revealed) body('think');
        await pause(out.hurt ? 350 : out.revealed ? 900 : 500);
      }
      drawStrip();
      if (out.revealed) body('down');
      else if (!out.hurt) figure.pose(basePose(it.trust));
      await room.say(out.a, { energy: out.hurt ? 0.2 : out.revealed ? Math.max(0.45, energy()) : Math.min(before, energy()), stageLine: Boolean(out.stage) });
      const fact = out.revealed ? it.facts.at(-1).text : null;
      drawLast({ kind: out.kind, q: out.q, note: fact ? `✎ נרשם במחברת: ${fact}` : out.stuck ? 'הוא לא שם עכשיו. אולי נושא אחר.' : null });
      if (fact) fx.ok();
      body(out.hurt && it.judged < 3 ? 'hurt' : basePose(it.trust));
      drawStrip();
    }

    const opened = it.opened();
    const good = it.over !== 'left' && opened.length >= NEED_TOPICS;
    if (import.meta.env.DEV) window.__avSim.phase = 'end';
    if (!good) {
      figure.pose('hurt', { quick: true });
      await room.say(it.over === 'left' ? 'אפשר ללכת?' : 'זהו? סבבה.', { energy: 0.2 });
      room.clear();
      room.caption.textContent = it.over === 'left' ? 'ליאור קם ויוצא.' : 'ליאור קם. לא נשאר על מה לדבר.';
      fx.fail();
      await figure.leave();
    } else {
      figure.pose(opened.length >= 5 ? 'smile' : 'open');
      await room.say(opened.length >= 5 ? 'זהו? …היה פחות נורא ממה שחשבתי.' : 'זהו? טוב. תודה.', { energy: 0.7 });
    }
    last.innerHTML = '';
    strip.classList.add('ended');
    const end = el('div', 'av-end');
    end.append(
      el('b', '', good ? `נפתחו ${opened.length} מתוך 6 נושאים` : it.over === 'left' ? 'שלוש שאלות שיפוטיות' : `נפתחו רק ${opened.length} נושאים`),
      el('p', '', good ? 'עכשיו, לפני ההערכה, צריך להפריד בין מה ששמעת לבין מה שחשבת.' : it.over === 'left' ? 'הריאיון הפך לחקירה, ובחקירה מפסיקים לענות.' : 'לא נאסף מספיק כדי להגיד עליו משהו.'),
    );
    const go = button(good ? 'לפתוח את המחברת ◂' : 'להמשיך ◂');
    go.dataset.act = 'after-sim';
    end.append(go);
    panel.append(end);
    go.focus({ preventScroll: true });
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close({ good, opened, facts: it.facts, kinds: it.kinds, judged: it.judged, contra: it.contra, quiets: it.quiets, over: it.over, lines: it.lines, hello: hi.id, left: it.left });
  });
}

/** A short scene in the same room (after the role, and the last scene): script({ say, ask, figure, note }). */
export function roomTalk(game, { look, room = 'sim', name, sign = null, pose = 'neutral', enter = true, className = '' }, script) {
  return showScreen(game, `av-room-screen ${className}`.trim(), async (root, close, { onClose }) => {
    const r = openRoom(root, { look, room, name, sign });
    onClose(() => r.figure.destroy());
    if (enter) await r.figure.enter(pose);
    else r.figure.pose(pose, { snap: true });
    const note = (line) => {
      r.panel.querySelector('.av-last')?.remove();
      const box = el('div', 'av-last');
      box.append(el('p', 'av-prompt', line));
      r.panel.append(box);
    };
    const next = async (label = 'המשך ◂') => {
      const b = button(label, 'pp-btn av-next');
      r.panel.append(b);
      b.focus({ preventScroll: true });
      await new Promise((resolve) => b.addEventListener('click', () => (fx.click(), b.remove(), resolve())));
    };
    close(await script({ ...r, note, next }));
  });
}
