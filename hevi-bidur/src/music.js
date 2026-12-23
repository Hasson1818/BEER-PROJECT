import { showScreen, el, button, introCard } from '../../pilot-path/shared/screens.js';
import { fx, tone, noise } from '../../pilot-path/shared/fx.js';
import { audioContext, audioOut } from '../../shared/engine/audio.js';

// The musical parts of the auditions: tapping a rhythm, holding a pitch, keeping your own voice between two others, and
// telling 4/4 from 3/4 from 6/8. Everything is played by tones made on the spot (no recordings, no real songs), and
// everything that is heard is also drawn, so the stage can be played muted.
//
// Dev: while a round runs, window.__hbGame describes it ({ kind, now(), ... }) and the test bot plays it with real key
// and pointer events.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const freqOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const COLORS = { gold: '#ffcf5c', good: '#6fe3a5', bad: '#ff8f7d', text: '#fff4e2', dim: 'rgba(255, 236, 210, 0.45)', s: '#ff9ac2', a: '#ffcf5c', b: '#7fc8ff' };

const expose = (value) => {
  if (import.meta.env.DEV) window.__hbGame = value;
};

/** A clock in seconds that starts at -lead and stands still while the tab is hidden. */
function songClock(lead) {
  let zero = performance.now() + lead * 1000;
  let hiddenAt = document.hidden ? performance.now() : null;
  const onVisible = () => {
    if (document.hidden) hiddenAt = performance.now();
    else if (hiddenAt !== null) {
      zero += performance.now() - hiddenAt;
      hiddenAt = null;
    }
  };
  document.addEventListener('visibilitychange', onVisible);
  return {
    now: () => ((hiddenAt ?? performance.now()) - zero) / 1000,
    dispose: () => document.removeEventListener('visibilitychange', onVisible),
  };
}

/** A sung note that glides: { set(midi | null), stop() }. Silent (but safe) where there is no sound. */
function singer({ type = 'triangle', volume = 0.07, shift = 0 } = {}) {
  const audio = audioContext();
  const out = audioOut();
  if (!audio || !out) return { set() {}, stop() {} };
  const osc = audio.createOscillator();
  const soft = audio.createOscillator();
  const vibrato = audio.createOscillator();
  const depth = audio.createGain();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  osc.type = type;
  soft.type = 'sine';
  vibrato.frequency.value = 5.2;
  depth.gain.value = 2.6;
  filter.type = 'lowpass';
  filter.frequency.value = 1500;
  gain.gain.value = 0;
  vibrato.connect(depth);
  depth.connect(osc.frequency);
  depth.connect(soft.frequency);
  osc.connect(filter);
  soft.connect(filter);
  filter.connect(gain).connect(out);
  for (const o of [osc, soft, vibrato]) o.start();
  return {
    set(midi) {
      const t = audio.currentTime;
      if (midi === null) {
        gain.gain.setTargetAtTime(0, t, 0.05);
        return;
      }
      const f = freqOf(midi + shift);
      osc.frequency.setTargetAtTime(f, t, 0.02);
      soft.frequency.setTargetAtTime(f, t, 0.02);
      gain.gain.setTargetAtTime(volume, t, 0.04);
    },
    stop() {
      gain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
      setTimeout(() => {
        for (const o of [osc, soft, vibrato]) {
          try {
            o.stop();
          } catch {
            // Already stopped.
          }
        }
        gain.disconnect();
      }, 400);
    },
  };
}

/** A canvas that fills its box, in CSS pixels. Returns { node, size(), ctx() }. */
function laneCanvas(card, height, label) {
  const node = document.createElement('canvas');
  node.className = 'hb-lane';
  node.style.height = height;
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', label);
  card.append(node);
  const ctx = node.getContext('2d');
  return {
    node,
    begin() {
      const w = node.clientWidth || 320;
      const h = node.clientHeight || 200;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
        node.width = Math.round(w * ratio);
        node.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx, w, h };
    },
  };
}

function countIn(ctx, w, h, beatsLeft) {
  ctx.fillStyle = 'rgba(20, 6, 14, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = COLORS.gold;
  ctx.font = `800 ${Math.min(90, h * 0.5)}px Heebo, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(beatsLeft), w / 2, h / 2);
}

/** The line at the end of a round, with a button that wakes up a moment later (so a last tap doesn't skip it). */
async function roundEnd(card, text, score, label = 'המשך') {
  const line = el('p', `hb-verdict ${score >= 0.75 ? 'good' : score >= 0.5 ? 'mid' : 'bad'}`, text);
  const next = button(label);
  next.disabled = true;
  const row = el('div', 'pp-actions hb-center');
  row.append(next);
  card.append(line, row);
  row.scrollIntoView({ block: 'nearest' });
  await wait(650);
  next.disabled = false;
  next.focus();
  await new Promise((r) => next.addEventListener('click', () => (fx.click(), r()), { once: true }));
}

// ---------- Rhythm ----------

const LANE_SECONDS = 2.7;

function hitSound(instrument, midi, accent) {
  if (instrument === 'drums') {
    if (accent) tone(130, 0.18, { type: 'sine', volume: 0.32, slide: 48 });
    else {
      noise(0.14, { freq: 1900, q: 0.7, volume: 0.2 });
      tone(210, 0.08, { type: 'triangle', volume: 0.1, slide: 150 });
    }
  } else if (instrument === 'bass') tone(freqOf(midi - 24), 0.34, { type: 'triangle', volume: 0.3 });
  else if (instrument === 'guitar') {
    for (const [k, d] of [0, 7, 12].entries()) tone(freqOf(midi - 12 + d), 0.4, { type: 'sawtooth', volume: 0.035, at: k * 0.012, attack: 0.004 });
  } else if (instrument === 'keys') {
    for (const d of [0, 4, 7]) tone(freqOf(midi + d), 0.42, { type: 'sine', volume: 0.07, attack: 0.004 });
  } else {
    tone(freqOf(midi), 0.32, { type: 'triangle', volume: 0.17 });
    tone(freqOf(midi) * 2, 0.18, { type: 'sine', volume: 0.03 });
  }
}

/** One bar of backing on beat `k`: strong beats get a kick, the off beats a hat or a snare. */
function backing(beats, k, root) {
  const strong = k === 0 || (beats === 6 && k === 3);
  if (strong) {
    tone(105, 0.14, { type: 'sine', volume: 0.2, slide: 45 });
    tone(freqOf(root - 24), 0.5, { type: 'triangle', volume: 0.12 });
  } else if (beats === 4 && (k === 1 || k === 3)) noise(0.09, { freq: 1700, q: 0.8, volume: 0.07 });
  noise(0.03, { freq: 7500, q: 1.2, volume: strong ? 0.05 : 0.03 });
}

/** One round. `pattern` = the taps of each bar, in beats. Resolves to { score, hits, total, extra, clean }. */
function runRhythm(card, { bpm, beats = 4, pattern, bars, instrument = 'voice', label = '' }) {
  return new Promise((resolve) => {
    const spb = 60 / bpm;
    const notes = [];
    const scale = [0, 3, 5, 7, 10, 12];
    let step = 2;
    for (let b = 0; b < bars; b++) {
      for (const p of pattern[b % pattern.length]) {
        step = clamp(step + pick([-2, -1, 1, 2]), 0, scale.length - 1);
        notes.push({ t: (b * beats + p) * spb, accent: p === 0, midi: 62 + scale[step], state: null });
      }
    }
    const total = bars * beats * spb;
    const minGap = notes.slice(1).reduce((m, n, k) => Math.min(m, n.t - notes[k].t), 1);
    const WINDOW = Math.min(0.15, minGap * 0.48);
    const GREAT = Math.min(0.08, WINDOW * 0.6);
    const roots = [57, 53, 60, 55];

    const head = el('div', 'hb-round-head');
    const count = el('span', 'hb-count', '');
    head.append(el('b', '', label), count);
    card.append(head);
    const lane = laneCanvas(card, 'clamp(130px, 26vh, 190px)', 'פס הקצב: מקישים כשהעיגול מגיע לטבעת');
    const judge = el('p', 'hb-judge', 'מתכוננים…');
    const pad = button('', 'hb-pad');
    pad.append(el('b', '', 'עכשיו'), el('small', '', 'רווח, או נגיעה בכל מקום בפס'));
    card.append(judge, pad);

    const clock = songClock(beats * spb + 0.5);
    let extra = 0;
    let sum = 0;
    let hits = 0;
    let done = false;
    let flash = null;
    let beatDone = -beats - 1;

    const say = (text, kind) => {
      judge.textContent = text;
      judge.className = `hb-judge ${kind}`;
      flash = { kind, at: clock.now() };
    };

    function tap() {
      if (done) return;
      const t = clock.now();
      if (t < -WINDOW) return; // the count-in
      pad.classList.add('down');
      setTimeout(() => pad.classList.remove('down'), 90);
      let best = null;
      for (const n of notes) if (n.state === null && Math.abs(n.t - t) <= WINDOW && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
      if (!best) {
        extra++;
        noise(0.05, { freq: 500, q: 1, volume: 0.1 });
        say('כאן לא היה צליל', 'bad');
        return;
      }
      const off = t - best.t;
      const great = Math.abs(off) <= GREAT;
      best.state = great ? 'great' : 'ok';
      sum += great ? 1 : 0.7;
      hits++;
      hitSound(instrument, best.midi, best.accent);
      say(great ? 'בול!' : off < 0 ? 'קצת מוקדם' : 'קצת מאוחר', great ? 'good' : 'mid');
    }

    const onKey = (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      e.preventDefault();
      if (!e.repeat) tap();
    };
    const onPointer = (e) => {
      e.preventDefault();
      tap();
    };
    document.addEventListener('keydown', onKey);
    lane.node.addEventListener('pointerdown', onPointer);
    pad.addEventListener('pointerdown', onPointer);
    expose({ kind: 'rhythm', notes: notes.map((n) => n.t), now: clock.now, total });

    function step20() {
      const t = clock.now();
      const beat = Math.floor((t + 0.02) / spb);
      while (beatDone < beat && beatDone < bars * beats - 1) {
        beatDone++;
        if (beatDone < -beats) continue;
        if (beatDone < 0) tone(beatDone === -beats ? 1300 : 950, 0.05, { type: 'square', volume: 0.05 });
        else backing(beats, beatDone % beats, roots[Math.floor(beatDone / beats) % roots.length]);
      }
      for (const n of notes) {
        if (n.state === null && t > n.t + WINDOW) {
          n.state = 'miss';
          say('פספסת', 'bad');
        }
      }
      count.textContent = `${hits} מתוך ${notes.length}`;
      if (t > total + 0.35) finish();
    }

    function draw() {
      if (done) return;
      frame = requestAnimationFrame(draw);
      const { ctx, w, h } = lane.begin();
      const t = clock.now();
      const hitX = Math.max(46, w * 0.18);
      const pps = (w - hitX) / LANE_SECONDS;
      const y = h * 0.52;
      ctx.fillStyle = 'rgba(255, 220, 190, 0.07)';
      ctx.fillRect(0, y - 30, w, 60);
      // Beat ticks and bar lines.
      const from = Math.floor((t - hitX / pps) / spb);
      for (let k = from; k <= from + Math.ceil((w / pps) / spb) + 1; k++) {
        const x = hitX + (k * spb - t) * pps;
        const bar = ((k % beats) + beats) % beats === 0;
        ctx.fillStyle = bar ? 'rgba(255, 236, 210, 0.5)' : 'rgba(255, 236, 210, 0.16)';
        ctx.fillRect(x - (bar ? 1 : 0.5), y - (bar ? 44 : 30), bar ? 2 : 1, bar ? 88 : 60);
      }
      // The ring, pulsing on the beat.
      const phase = ((t / spb) % 1 + 1) % 1;
      const recent = flash && t - flash.at < 0.25;
      ctx.lineWidth = 4;
      ctx.strokeStyle = recent ? { good: COLORS.good, mid: COLORS.gold, bad: COLORS.bad }[flash.kind] : COLORS.text;
      ctx.beginPath();
      ctx.arc(hitX, y, 23 + (1 - phase) * 4, 0, Math.PI * 2);
      ctx.stroke();
      // The notes.
      for (const n of notes) {
        const x = hitX + (n.t - t) * pps;
        if (x < -30 || x > w + 30) continue;
        const gone = n.state === 'great' || n.state === 'ok';
        if (gone && t - n.t > 0.18) continue;
        ctx.globalAlpha = n.state === 'miss' ? 0.35 : 1;
        ctx.fillStyle = gone ? COLORS.good : n.state === 'miss' ? COLORS.bad : COLORS.gold;
        ctx.beginPath();
        ctx.arc(x, y, (n.accent ? 17 : 13) + (gone ? 6 : 0), 0, Math.PI * 2);
        ctx.fill();
        if (n.accent && !gone) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.text;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // Progress.
      ctx.fillStyle = 'rgba(255, 236, 210, 0.18)';
      ctx.fillRect(0, h - 5, w, 5);
      ctx.fillStyle = COLORS.gold;
      ctx.fillRect(0, h - 5, w * clamp(t / total, 0, 1), 5);
      if (t < 0) countIn(ctx, w, h, Math.min(beats, Math.ceil(-t / spb)));
    }

    const timer = setInterval(step20, 20);
    let frame = requestAnimationFrame(draw);

    function finish() {
      if (done) return;
      done = true;
      clearInterval(timer);
      cancelAnimationFrame(frame);
      clock.dispose();
      document.removeEventListener('keydown', onKey);
      expose(null);
      pad.remove();
      judge.remove();
      const score = clamp((sum - 0.25 * extra) / notes.length, 0, 1);
      resolve({ score, hits, total: notes.length, extra, clean: hits === notes.length && !extra });
    }
  });
}

/**
 * A rhythm round on a screen of its own: a short explanation (unless `intro` is false), an optional practice, the round.
 */
export function rhythmTap(game, { eyebrow, title, lines = [], note, intro = true, practice = true, end = 'המשך', ...spec }) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-music');
    root.append(card);
    while (intro) {
      const choice = await introCard(card, {
        eyebrow,
        title,
        lines: [...lines, 'העיגולים נעים שמאלה. מקישים כשעיגול מגיע לטבעת. עיגול גדול פותח תיבה.'],
        keys: [{ keys: ['רווח'], text: 'להקיש (או נגיעה בפס / בכפתור הגדול)' }],
        note,
        practice,
        startLabel: 'מתחילים',
      });
      if (choice !== 'practice') break;
      await runRhythm(card, { ...spec, bars: 2, label: 'תרגול' });
      card.innerHTML = '';
    }
    card.innerHTML = '';
    const result = await runRhythm(card, { ...spec, label: spec.label ?? title });
    fx[result.score >= 0.6 ? 'ok' : 'bad']();
    const extras = result.extra ? `, ו־${result.extra} הקשות מיותרות` : '';
    await roundEnd(card, `${result.hits} מתוך ${result.total} בזמן${extras}. ציון קצב: ${Math.round(result.score * 100)}% (של המשחק)`, result.score, end);
    close(result);
  });
}

// ---------- Pitch and voices ----------

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const degree = (d) => 60 + MAJOR[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

/**
 * Three voices over a plain chord progression, made on the spot (never a real song): { s, a, b }, each a list of
 * { t, d, m } in beats and midi notes. Every voice moves on its own, so the others really can drag you.
 */
export function makeVoices(bars = 4) {
  const roots = pick([[0, 5, 3, 4], [0, 3, 1, 4], [5, 3, 0, 4]]);
  const range = { s: [67, 76], a: [62, 69], b: [57, 64] };
  const last = { s: 72, a: 65, b: 60 };
  const voices = { s: [], a: [], b: [] };
  for (let half = 0; half < bars * 2; half++) {
    const root = roots[Math.floor(half / 2) % roots.length];
    const tones = [];
    for (let o = -2; o <= 2; o++) for (const k of [0, 2, 4]) tones.push(degree(root + k + 7 * o));
    let ceiling = 99;
    for (const v of ['s', 'a', 'b']) {
      const options = tones.filter((m) => m >= range[v][0] && m <= range[v][1] && m < ceiling).sort((x, y) => Math.abs(x - last[v]) - Math.abs(y - last[v]));
      const m = options.length > 1 && options[0] === last[v] && Math.random() < 0.75 ? options[1] : options[0] ?? last[v];
      const start = half * 2;
      const prev = voices[v].at(-1);
      if (prev && prev.m === m && Math.random() < 0.6) prev.d += 2;
      else voices[v].push({ t: start, d: 2, m });
      last[v] = m;
      ceiling = m;
    }
  }
  return voices;
}

/** One melody for one voice: longer notes and small steps. */
export function makeTune(bars = 4) {
  const lengths = pick([[2, 2, 1, 1, 2, 3, 1, 4], [1, 1, 2, 2, 2, 1, 1, 2, 4], [3, 1, 2, 2, 1, 1, 2, 4]]);
  const notes = [];
  let t = 0;
  let d = 3;
  let k = 0;
  while (t < bars * 4) {
    const len = Math.min(lengths[k++ % lengths.length], bars * 4 - t);
    notes.push({ t, d: len, m: degree(d) });
    d = clamp(d + pick([-2, -1, -1, 1, 1, 2]), 0, 7);
    t += len;
  }
  return notes;
}

const GLIDE = 0.12; // seconds between two notes

function contour(line, spb, t) {
  for (let k = 0; k < line.length; k++) {
    const start = line[k].t * spb;
    const end = (line[k].t + line[k].d) * spb;
    if (t < start) return k === 0 ? line[0].m : line[k - 1].m;
    if (t < end) {
      const prev = line[k - 1];
      if (prev && t < start + GLIDE) return prev.m + ((line[k].m - prev.m) * (t - start)) / GLIDE;
      return line[k].m;
    }
  }
  return line.at(-1).m;
}

/**
 * One round of singing on a line. `voices`: { id: notes }, `mine`: the id you sing. The marker follows the pointer (or
 * the arrow keys), and the other voices pull it toward them (`pull`). guide: 'line' (your whole line is drawn) or
 * 'marks' (only where each note starts: you have to remember). Resolves to { score }.
 */
function runPitch(card, { voices, mine, names = {}, bpm = 76, range, tol = 1.3, pull = 0, guide = 'line', label = '', shift = {} }) {
  return new Promise((resolve) => {
    const spb = 60 / bpm;
    const line = voices[mine];
    const others = Object.keys(voices).filter((v) => v !== mine);
    const total = (line.at(-1).t + line.at(-1).d) * spb;
    const [lo, hi] = range;

    const head = el('div', 'hb-round-head');
    const count = el('span', 'hb-count', '');
    head.append(el('b', '', label), count);
    card.append(head);
    const lane = laneCanvas(card, others.length ? 'clamp(230px, 46vh, 340px)' : 'clamp(200px, 40vh, 290px)', 'פס הגובה: מחזיקים את העיגול בתוך הפס');
    const judge = el('p', 'hb-judge', 'מתכוננים…');
    const row = el('div', 'hb-updown');
    const down = button('▼ נמוך', 'hb-key');
    const up = button('▲ גבוה', 'hb-key');
    row.append(down, up);
    card.append(judge, row);

    const clock = songClock(4 * spb + 0.5);
    let y = line[0].m; // the marker, in semitones
    let pointer = null;
    let dir = 0;
    let last = clock.now();
    let points = 0;
    let time = 0;
    let done = false;
    let beatDone = -5;
    let noteDone = -1;
    const trail = [];
    const me = singer({ volume: 0.085, shift: shift[mine] ?? 0 });
    const choir = others.map((v) => ({ v, voice: singer({ volume: 0.035, type: 'sine', shift: shift[v] ?? 0 }) }));

    const toM = (clientY) => {
      const box = lane.node.getBoundingClientRect();
      return hi - ((clientY - box.top) / box.height) * (hi - lo);
    };
    const onMove = (e) => {
      if (e.pointerType !== 'mouse' && !e.buttons && e.type === 'pointermove') return;
      pointer = clamp(toM(e.clientY), lo, hi);
      dir = 0;
    };
    const onDown = (e) => {
      e.preventDefault();
      try {
        lane.node.setPointerCapture?.(e.pointerId);
      } catch {
        // A made-up pointer (a test) can't be captured.
      }
      onMove(e);
    };
    lane.node.addEventListener('pointermove', onMove);
    lane.node.addEventListener('pointerdown', onDown);
    const press = (value) => {
      pointer = null;
      dir = value;
    };
    const keyDir = (e) => (e.code === 'ArrowUp' || e.code === 'KeyW' ? 1 : e.code === 'ArrowDown' || e.code === 'KeyS' ? -1 : 0);
    const onKey = (e) => {
      const d = keyDir(e);
      if (!d) return;
      e.preventDefault();
      press(d);
    };
    const onKeyUp = (e) => {
      if (keyDir(e) && keyDir(e) === dir) dir = 0;
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKeyUp);
    for (const [b, d] of [[up, 1], [down, -1]]) {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        press(d);
      });
      for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, () => (dir = 0));
    }

    /** Where the closest other voice drags the marker, in semitones per second. */
    function drag(t) {
      if (!pull || !others.length) return { force: 0, to: null };
      let to = null;
      for (const v of others) {
        const m = contour(voices[v], spb, t);
        if (to === null || Math.abs(m - y) < Math.abs(to - y)) to = m;
      }
      const diff = to - y;
      const near = Math.max(0, 1 - Math.abs(diff) / 10);
      return { force: pull * Math.sign(diff) * near * (0.75 + 0.25 * Math.sin(t * 2.1)), to };
    }

    function step20() {
      const t = clock.now();
      const dt = clamp(t - last, 0, 0.1);
      last = t;
      const beat = Math.floor((t + 0.02) / spb);
      while (beatDone < beat && beatDone < Math.round(total / spb) - 1) {
        beatDone++;
        if (beatDone < -4) continue;
        if (beatDone < 0) tone(beatDone === -4 ? 1300 : 950, 0.05, { type: 'square', volume: 0.05 });
        else if (beatDone % 4 === 0) tone(105, 0.14, { type: 'sine', volume: 0.12, slide: 45 });
        else noise(0.03, { freq: 7500, q: 1.2, volume: 0.02 });
      }
      const idx = line.findIndex((n) => t >= n.t * spb && t < (n.t + n.d) * spb);
      if (idx >= 0 && idx !== noteDone) {
        noteDone = idx;
        // A soft piano gives the note, as an accompanist would.
        if (guide === 'line') tone(freqOf(line[idx].m + (shift[mine] ?? 0)), 0.5, { type: 'triangle', volume: 0.08 });
      }
      const target = contour(line, spb, t);
      if (t < 0) y += (target - y) * Math.min(1, dt * 6); // before the first note the marker waits on it
      const { force } = t > 0 ? drag(t) : { force: 0 };
      if (pointer !== null) y += clamp((pointer - y) * 11, -45, 45) * dt + force * dt;
      else {
        y += dir * 9.5 * dt + force * 0.3 * dt;
        if (!dir && !force) y += (Math.round(y) - y) * Math.min(1, dt * 5);
      }
      y = clamp(y, lo, hi);
      if (t >= 0 && t <= total) {
        const inNote = idx >= 0 && t > line[idx].t * spb + 0.22;
        const off = Math.abs(y - target);
        const good = off <= tol;
        if (inNote) {
          time += dt;
          points += good ? dt : off <= tol * 2 ? dt * 0.4 : 0;
        }
        trail.push({ t, y, good });
        if (trail.length > 160) trail.shift();
        me.set(y);
        for (const c of choir) c.voice.set(contour(voices[c.v], spb, t));
        const text = good ? 'בתוך הפס' : y > target ? 'גבוה מדי, לרדת' : 'נמוך מדי, לעלות';
        if (judge.textContent !== text) {
          judge.textContent = text;
          judge.className = `hb-judge ${good ? 'good' : 'bad'}`;
        }
        count.textContent = time > 0.3 ? `${Math.round((points / time) * 100)}%` : '';
      }
      if (t > total + 0.3) finish();
    }

    function draw() {
      if (done) return;
      frame = requestAnimationFrame(draw);
      const { ctx, w, h } = lane.begin();
      const t = clock.now();
      const x0 = Math.max(60, w * 0.27);
      const pps = (w - x0) / 3.4;
      const Y = (m) => ((hi - m) / (hi - lo)) * h;
      const unit = h / (hi - lo);
      for (let k = Math.floor((t - x0 / pps) / spb); k * spb < t + (w - x0) / pps; k++) {
        const bar = ((k % 4) + 4) % 4 === 0;
        ctx.fillStyle = bar ? 'rgba(255, 236, 210, 0.22)' : 'rgba(255, 236, 210, 0.07)';
        ctx.fillRect(x0 + (k * spb - t) * pps, 0, bar ? 2 : 1, h);
      }
      const path = (notes) => {
        ctx.beginPath();
        let started = false;
        for (let x = 0; x <= w + 4; x += 4) {
          const at = t + (x - x0) / pps;
          if (at < 0 || at > total) {
            started = false;
            continue;
          }
          const py = Y(contour(notes, spb, at));
          if (started) ctx.lineTo(x, py);
          else ctx.moveTo(x, py);
          started = true;
        }
        ctx.stroke();
      };
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.font = '700 13px Heebo, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (const v of others) {
        ctx.strokeStyle = COLORS[v];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 3;
        ctx.setLineDash(v === 'b' ? [3, 8] : [12, 7]);
        path(voices[v]);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        const py = Y(contour(voices[v], spb, t));
        ctx.fillStyle = COLORS[v];
        ctx.beginPath();
        ctx.arc(x0, py, 7, 0, Math.PI * 2);
        ctx.fill();
        const name = names[v] ?? '';
        const wide = ctx.measureText(name).width + 12;
        const ly = clamp(py - 17, 11, h - 14);
        ctx.fillStyle = 'rgba(20, 6, 14, 0.85)';
        ctx.fillRect(x0 - 12 - wide, ly - 10, wide, 20);
        ctx.fillStyle = COLORS[v];
        ctx.fillText(name, x0 - 12 - wide / 2, ly);
      }
      const color = others.length ? COLORS[mine] : COLORS.gold;
      if (guide === 'line') {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = Math.max(16, tol * 2 * unit);
        path(line);
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2.5;
        path(line);
        ctx.globalAlpha = 1;
      } else {
        // Only the first third of each note is written down.
        for (const n of line) {
          const x = x0 + (n.t * spb - t) * pps;
          const len = Math.min(n.d * spb * 0.33, 0.5) * pps;
          if (x + len < 0 || x > w) continue;
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.75;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(x, Y(n.m));
          ctx.lineTo(x + len, Y(n.m));
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      // What you sang so far.
      ctx.lineWidth = 4;
      for (let k = 1; k < trail.length; k++) {
        const a = trail[k - 1];
        const b = trail[k];
        const x = x0 + (b.t - t) * pps;
        if (x < 0) continue;
        ctx.strokeStyle = b.good ? COLORS.good : COLORS.bad;
        ctx.beginPath();
        ctx.moveTo(x0 + (a.t - t) * pps, Y(a.y));
        ctx.lineTo(x, Y(b.y));
        ctx.stroke();
      }
      // The pull, as a stretched rubber band.
      const { force, to } = t > 0 && t < total ? drag(t) : { force: 0, to: null };
      if (to !== null && Math.abs(force) > 2) {
        ctx.strokeStyle = 'rgba(255, 143, 125, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(x0, Y(y));
        ctx.lineTo(x0, Y(to));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = COLORS.text;
      ctx.beginPath();
      ctx.arc(x0, Y(y), 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3a0f1c';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 236, 210, 0.18)';
      ctx.fillRect(0, h - 5, w, 5);
      ctx.fillStyle = COLORS.gold;
      ctx.fillRect(0, h - 5, w * clamp(t / total, 0, 1), 5);
      if (t < 0) countIn(ctx, w, h, Math.min(4, Math.ceil(-t / spb)));
    }

    expose({
      kind: 'pitch',
      now: clock.now,
      total,
      target: (ahead = 0) => contour(line, spb, clock.now() + ahead),
      marker: () => y,
      force: () => drag(clock.now()).force,
      clientY: (m) => {
        const box = lane.node.getBoundingClientRect();
        return box.top + ((hi - m) / (hi - lo)) * box.height;
      },
      node: lane.node,
    });
    const timer = setInterval(step20, 20);
    let frame = requestAnimationFrame(draw);

    function finish() {
      if (done) return;
      done = true;
      clearInterval(timer);
      cancelAnimationFrame(frame);
      clock.dispose();
      me.stop();
      for (const c of choir) c.voice.stop();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKeyUp);
      expose(null);
      judge.remove();
      row.remove();
      resolve({ score: time ? clamp(points / time, 0, 1) : 0 });
    }
  });
}

const PITCH_KEYS = [
  { keys: ['גרירה'], text: 'העיגול הולך אחרי העכבר או האצבע' },
  { keys: ['↑', '↓'], text: 'אותו דבר מהמקלדת' },
];

/** The quiet song: keep the marker inside the strip. */
export function holdPitch(game, { eyebrow, title, lines = [], note, intro = true, practice = true, end = 'המשך', bars = 4, bpm = 76, low = false, label }) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-music');
    root.append(card);
    const spec = { mine: 'me', bpm, range: [56, 76], shift: { me: low ? -12 : 0 } };
    while (intro) {
      const choice = await introCard(card, {
        eyebrow,
        title,
        lines: [...lines, 'הפס הוא גובה הצליל. מחזיקים את העיגול הלבן בתוך הפס, ועוברים איתו מצליל לצליל.'],
        keys: PITCH_KEYS,
        note,
        practice,
        startLabel: 'מתחילים',
      });
      if (choice !== 'practice') break;
      await runPitch(card, { ...spec, voices: { me: makeTune(2) }, label: 'תרגול' });
      card.innerHTML = '';
    }
    card.innerHTML = '';
    const result = await runPitch(card, { ...spec, voices: { me: makeTune(bars) }, label: label ?? title });
    fx[result.score >= 0.6 ? 'ok' : 'bad']();
    await roundEnd(card, `היית בתוך הפס ${Math.round(result.score * 100)}% מהזמן (הציון של המשחק)`, result.score, end);
    close(result);
  });
}

/**
 * The callback: three voices at once, and you hold only yours. `rounds` = [{ mine, guide, known, title }]. A voice that was
 * not learned before (`known` false) has no written line, and the others pull harder. Resolves to the list of scores.
 */
export function harmonyLanes(game, { eyebrow, title, lines, rounds, names, low = false }) {
  return showScreen(game, 'hb-screen', async (root, close) => {
    const card = el('div', 'hb-card hb-music');
    root.append(card);
    const voices = makeVoices(4);
    await introCard(card, {
      eyebrow,
      title,
      lines,
      keys: PITCH_KEYS,
      note: 'הצלילים נוצרים <b>במשחק</b>, ואינם העיבוד של השיר. המכניקה והציון הם של המשחק.',
      practice: false,
      startLabel: 'נעמדים ליד המיקרופון',
    });
    const scores = [];
    for (const [k, r] of rounds.entries()) {
      card.innerHTML = '';
      const legend = el('div', 'hb-legend');
      for (const v of ['s', 'a', 'b']) legend.append(el('span', `hb-voice hb-voice-${v}${v === r.mine ? ' me' : ''}`, v === r.mine ? `${names[v]} · הקול שלך` : names[v]));
      card.append(legend);
      const result = await runPitch(card, {
        voices,
        names,
        mine: r.mine,
        label: `${k + 1}/${rounds.length} · ${r.title}`,
        range: [54, 79],
        bpm: 74,
        tol: 1.4,
        pull: r.known ? 22 : 30,
        guide: r.known ? r.guide : 'marks',
        shift: { b: -12, s: low ? -12 : 0, a: low ? -12 : 0 },
      });
      scores.push(result.score);
      fx[result.score >= 0.6 ? 'ok' : 'bad']();
      const verdict = result.score >= 0.75 ? 'החזקת את הקול שלך' : result.score >= 0.5 ? 'נגררת מדי פעם אחרי האחרים' : 'הקולות האחרים לקחו אותך איתם';
      await roundEnd(card, `${verdict}: ${Math.round(result.score * 100)}% (של המשחק)`, result.score, k < rounds.length - 1 ? 'לסבב הבא' : 'המשך');
    }
    close(scores);
  });
}

// ---------- Meter ----------

const METERS = {
  '4/4': { beats: [3, 1, 2, 1], beat: 0.5, tip: 'ארבע פעימות. חזקה, חלשה, בינונית, חלשה.' },
  '3/4': { beats: [3, 1, 1], beat: 0.5, tip: 'שלוש פעימות, כמו ואלס. חזקה ושתי חלשות.' },
  '6/8': { beats: [3, 1, 1, 2, 1, 1], beat: 0.27, tip: 'שש מהירות, בשתי קבוצות של שלוש. חזקה בראשונה, בינונית ברביעית.' },
};

/** Three short grooves without bar lines: which meter is it? Heard and drawn (the bigger the dot, the stronger the beat). */
export function chartMeter(game, { eyebrow, title, lines }) {
  return showScreen(game, 'hb-screen', async (root, close, { onClose }) => {
    const card = el('div', 'hb-card hb-music');
    root.append(card);
    await introCard(card, {
      eyebrow,
      title,
      lines: [...lines, 'הפעימות מוצגות בלי קווי תיבה. עיגול גדול הוא פעימה חזקה. מוצאים איפה הדפוס חוזר על עצמו.'],
      keys: [{ keys: ['1', '2', '3'], text: 'בחירת משקל (או לחיצה)' }],
      practice: false,
      startLabel: 'מקשיבים',
    });
    let timer = null;
    let offKey = null;
    onClose(() => {
      clearInterval(timer);
      offKey?.();
      expose(null);
    });
    const names = Object.keys(METERS);
    const order = [...names].sort(() => Math.random() - 0.5);
    let right = 0;
    for (const [round, name] of order.entries()) {
      card.innerHTML = '';
      const meter = METERS[name];
      const head = el('div', 'hb-round-head');
      head.append(el('b', '', `סבב ${round + 1} מתוך ${order.length}`), el('span', 'hb-count', 'אפשר להקשיב כמה שרוצים'));
      const strip = el('div', 'hb-beats');
      const dots = Array.from({ length: 12 }, (_, k) => {
        const d = el('i', `hb-dot hb-dot-${meter.beats[k % meter.beats.length]}`);
        strip.append(d);
        return d;
      });
      const list = el('div', 'hb-meters');
      card.append(head, el('p', 'pp-sub', 'הצליל זז משמאל לימין, ואז חוזר להתחלה.'), strip, list);
      let k = -1;
      const beat = () => {
        k = (k + 1) % dots.length;
        dots.forEach((d, i) => d.classList.toggle('on', i === k));
        const power = meter.beats[k % meter.beats.length];
        if (power === 3) tone(110, 0.16, { type: 'sine', volume: 0.3, slide: 46 });
        else if (power === 2) tone(180, 0.1, { type: 'triangle', volume: 0.16, slide: 120 });
        noise(0.03, { freq: 7200, q: 1.1, volume: power === 1 ? 0.05 : 0.08 });
      };
      timer = setInterval(beat, meter.beat * 1000);
      expose({ kind: 'meter', answer: name });
      const chosen = await new Promise((resolve) => {
        const buttons = names.map((n, i) => {
          const b = button('', 'hb-meter');
          b.append(el('b', '', n), el('small', '', String(i + 1)));
          b.addEventListener('click', () => resolve(n));
          list.append(b);
          return b;
        });
        const onKey = (e) => {
          const n = Number(e.key);
          if (!e.repeat && n >= 1 && n <= 3) buttons[n - 1].click();
        };
        document.addEventListener('keydown', onKey);
        offKey = () => document.removeEventListener('keydown', onKey);
      });
      offKey();
      offKey = null;
      clearInterval(timer);
      expose(null);
      const ok = chosen === name;
      if (ok) right++;
      fx[ok ? 'ok' : 'bad']();
      for (const b of list.children) {
        b.disabled = true;
        const n = b.querySelector('b').textContent;
        if (n === name) b.classList.add('good');
        else if (n === chosen) b.classList.add('bad');
      }
      dots.forEach((d, i) => {
        d.classList.remove('on');
        d.classList.toggle('first', i % meter.beats.length === 0);
      });
      await roundEnd(card, `${ok ? 'נכון' : 'לא הפעם'}. ${name}: ${meter.tip}`, ok ? 1 : 0, round < order.length - 1 ? 'לסבב הבא' : 'המשך');
    }
    close({ score: right / order.length, right, total: order.length });
  });
}
