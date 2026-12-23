import { TURNS, MAX_JUDGED, FIRST_TOPIC, MORE_QUESTIONS, MORE_CLOSED, MORE_JUDGE, PAUSE_BROKEN, AWKWARD, REST } from './content.js';

// The rules of the interview, without any drawing. One hidden number (trust) decides how much he tells; the screen shows
// it only through his body (see basePose). All the numbers here are the game's own.

const START = 43;
const clamp = (v) => Math.max(0, Math.min(100, v));

/** Which body goes with the hidden trust. */
export const basePose = (trust) => (trust < 32 ? 'shut' : trust < 50 ? 'guarded' : trust < 63 ? 'neutral' : trust < 79 ? 'open' : 'forward');

export function createInterview({ story, plan, hello = 0, rattled = 0 }) {
  const { topics, contradiction } = story;
  const at = Object.fromEntries(plan.map((id) => [id, { depth: 0, hinted: false, tries: 0, entered: false, closed: -1, judge: -1 }]));
  const it = {
    trust: clamp(START + FIRST_TOPIC[plan[0]] + hello - rattled),
    left: TURNS,
    judged: 0,
    quiets: 0, // the ones that worked
    kinds: {},
    current: plan[0],
    at,
    facts: [], // [{ id, text }] what he really told
    lines: [], // [{ topic, kind, q, a }]
    contra: null, // 'gentle' | 'accuse'
    over: null, // 'left' (he walked out) | 'time' | 'done'
    last: null, // 'surface' | 'short' | 'reveal' | 'closed' | 'judge' | 'rest'
    lead: null,
  };
  at[plan[0]].entered = true;
  let closedRun = 0;
  let quietRun = 0;
  const extra = { closed: 0, judge: 0 }; // how many of the general questions were used
  /** The [question, answer] of a yes/no or judgmental question: the topic's own one once, then a general one. */
  const pair = (kind) => {
    const me = at[it.current];
    const more = kind === 'closed' ? MORE_CLOSED : MORE_JUDGE;
    return me[kind] === me.depth ? more[extra[kind] % more.length] : topics[it.current][kind][me.depth];
  };
  const used = (kind) => {
    const me = at[it.current];
    if (me[kind] === me.depth) extra[kind]++;
    me[kind] = me.depth;
  };
  const leads = new Set(); // topics that something he said already points to

  const need = (id) => topics[id].need - (leads.has(id) ? 10 : 0) - (at[id].hinted ? 8 : 0);
  const opened = () => plan.filter((id) => at[id].depth === 2);
  const contraReady = () => !it.contra && at[contradiction.a].depth >= 1 && at[contradiction.b].depth >= 1;

  function open(id) {
    at[id].depth = 2;
    if (!it.facts.some((f) => f.id === id)) it.facts.push({ id, text: topics[id].fact });
    const lead = topics[id].lead;
    if (lead) leads.add(lead);
    it.lead = lead && at[lead].depth < 2 ? lead : null;
  }

  function log(kind, q, a, extra = {}) {
    it.kinds[kind] = (it.kinds[kind] ?? 0) + 1;
    it.lines.push({ topic: it.current, kind, q, a });
    it.trust = clamp(it.trust);
    if (it.judged >= MAX_JUDGED) it.over = 'left';
    else if (it.left <= 0) it.over = 'time';
    return { kind, q, a, pose: basePose(it.trust), revealed: false, ...extra };
  }

  /** The next topic in the plan that is not open yet, starting after the current one and going round. */
  function nextTopic() {
    const start = plan.indexOf(it.current);
    for (let i = 1; i <= plan.length; i++) {
      const id = plan[(start + i) % plan.length];
      if (id !== it.current && at[id].depth < 2) return id;
    }
    return null;
  }

  Object.assign(it, {
    need,
    opened,
    contraReady,
    /** What the player can do now. `questions`: [{ kind, q }] in a fixed order; the screen shuffles them. */
    options() {
      const t = topics[it.current];
      const me = at[it.current];
      const questions = [];
      if (me.depth < 2) {
        const q = me.depth === 0 ? t.open : me.tries === 0 ? t.follow : MORE_QUESTIONS[(me.tries - 1) % MORE_QUESTIONS.length];
        questions.push({ kind: 'open', q });
      }
      if (contraReady()) questions.push({ kind: 'gentle', q: contradiction.gentle }, { kind: 'accuse', q: contradiction.accuse });
      else if (me.depth < 2) questions.push({ kind: 'closed', q: pair('closed')[0] }, { kind: 'judge', q: pair('judge')[0] });
      const next = nextTopic();
      const lead = it.lead && it.lead !== it.current && at[it.lead].depth < 2 && it.lead !== next ? it.lead : null;
      return { topic: it.current, questions, next, lead, canEnd: opened().length >= 4 && (me.depth === 2 || !next) };
    },
    /** Moving to another subject costs no question, but jumping into a sensitive one too early costs trust. */
    go(id) {
      it.current = id;
      it.last = null;
      quietRun = 0;
      if (it.lead === id) it.lead = null;
      if (at[id].entered) return false;
      at[id].entered = true;
      const early = id === 'home' ? it.trust < 55 && !leads.has('home') : topics[id].need > it.trust + 20;
      if (early) it.trust = clamp(it.trust - (id === 'home' ? 8 : 3));
      return early;
    },
    ask(kind) {
      const { questions } = it.options();
      const { q } = questions.find((x) => x.kind === kind);
      const t = topics[it.current];
      const me = at[it.current];
      it.left--;
      quietRun = 0;
      closedRun = kind === 'closed' ? closedRun + 1 : 0;
      if (kind === 'open') {
        if (me.depth === 0) {
          it.trust += 4;
          if (!t.slow && it.trust >= need(it.current) + 32) {
            open(it.current);
            it.trust += 5;
            it.last = 'reveal';
            return log(kind, q, `${t.surface} …${t.reveal}`, { revealed: true });
          }
          me.depth = 1;
          it.last = 'surface';
          return log(kind, q, t.surface);
        }
        it.trust += 3;
        if (it.trust >= need(it.current)) {
          open(it.current);
          it.trust += 5;
          it.last = 'reveal';
          return log(kind, q, t.reveal, { revealed: true });
        }
        // Asking again and again about the same thing turns into pressure.
        me.tries++;
        it.trust -= me.tries > 1 ? 7 : 1;
        it.last = 'short';
        return log(kind, q, me.tries > 1 ? 'אין לי מה להוסיף.' : t.deflect, { stuck: me.tries > 1 });
      }
      if (kind === 'closed') {
        it.trust -= closedRun > 1 ? 4 : 1;
        it.last = 'closed';
        const [, a] = pair(kind);
        used(kind);
        return log(kind, q, a);
      }
      if (kind === 'judge') {
        it.trust -= 15;
        it.judged++;
        it.last = 'judge';
        const [, a] = pair(kind);
        used(kind);
        return log(kind, q, a, { hurt: true });
      }
      if (kind === 'accuse') {
        it.trust -= 16;
        it.judged++;
        it.contra = 'accuse';
        it.last = 'judge';
        return log(kind, q, contradiction.snap, { hurt: true });
      }
      it.trust += 12;
      it.contra = 'gentle';
      open(contradiction.opens);
      it.facts.push({ id: `twist-${contradiction.id}`, text: contradiction.fact });
      it.last = 'reveal';
      return log(kind, q, contradiction.answer, { revealed: true, deep: true });
    },
    /** Three seconds of silence. `broken`: the player could not wait. */
    quiet(broken = false) {
      const t = topics[it.current];
      const me = at[it.current];
      it.left--;
      closedRun = 0;
      quietRun++;
      if (broken) {
        it.trust -= 2;
        it.last = 'rest';
        return log('quiet', '(התחלת לשתוק, ודיברת)', PAUSE_BROKEN);
      }
      if (quietRun > 1) {
        it.trust -= 8;
        it.last = 'rest';
        return log('awkward', '(עוד שלוש שניות של שקט)', AWKWARD[it.left % 2]);
      }
      if ((it.last === 'surface' || it.last === 'short') && me.depth === 1) {
        it.quiets++;
        if (it.trust + 8 >= need(it.current)) {
          open(it.current);
          it.trust += 5;
          it.last = 'reveal';
          return log('quiet', '(שלוש שניות של שקט)', t.quiet, { revealed: true });
        }
        me.hinted = true;
        it.trust += 4;
        it.last = 'short';
        return log('quiet', '(שלוש שניות של שקט)', t.hint);
      }
      if (it.last === 'reveal') {
        it.quiets++;
        it.trust += 5;
        it.last = 'rest';
        return log('quiet', '(שלוש שניות של שקט)', REST, { stage: true });
      }
      if (it.last === 'judge') {
        it.trust += 3;
        it.last = 'rest';
        return log('quiet', '(שלוש שניות של שקט)', '(הוא מחכה לראות מה יבוא עכשיו.)', { stage: true });
      }
      it.trust -= 2;
      it.last = 'rest';
      return log('quiet', '(שלוש שניות של שקט)', '…כן?');
    },
    end() {
      it.over = 'done';
    },
  });
  return it;
}
