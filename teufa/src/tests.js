import { showScreen, browserWindow, el, button, introCard, typeInto } from '../../pilot-path/shared/screens.js';
import { runModule } from '../../pilot-path/shared/test-day.js';
import { fx } from '../../pilot-path/shared/fx.js';

// The online battery of מיון אשכול תעופה. The kinds of sections come from one prep site (MySmartArmy, "נכון ליולי
// 2026"): map memory, aerial photo, turns, speed (comparisons), matrices, verbal instructions, logic. Every item, map
// and picture is made up by the game and generated anew each time; the times and amounts are shortened (game's own).
//
// A section is either a multiple-choice module for runModule ({ make, count, seconds }) or a custom task
// ({ custom(stage, { practice }) -> Promise<{ score, answered, total }> }).

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
}

/** Dev only: what a custom task needs from the test bot. */
function exposeTask(task) {
  if (!import.meta.env.DEV) return;
  window.__teufaTask = task;
  window.__testAnswer = null;
}

function numberChoices(right, spread = 4) {
  const set = new Set([right]);
  for (let guard = 0; set.size < 4 && guard < 80; guard++) set.add(right + rand(-spread, spread));
  for (let k = 1; set.size < 4; k++) set.add(right + spread + k);
  return shuffle([...set]).map(String);
}

/** A small timer in the section head. Returns stop(). */
function countdown(clock, seconds, onEnd) {
  let left = seconds;
  clock.textContent = `${left} שנ׳`;
  clock.classList.remove('low');
  const timer = setInterval(() => {
    left--;
    clock.textContent = `${Math.max(0, left)} שנ׳`;
    clock.classList.toggle('low', left <= 5);
    if (left <= 0) {
      clearInterval(timer);
      onEnd();
    }
  }, 1000);
  return () => clearInterval(timer);
}

function sectionHead(stage, title) {
  const head = el('div', 'mt-head');
  const progress = el('span', '', '');
  const clock = el('span', 'mt-clock', '');
  head.append(el('b', '', title), progress, clock);
  const body = el('div', 'mt-item');
  stage.append(head, body);
  return { progress, clock, body };
}

// ---------- 1. Radar screen: remember the map, then put every item back ----------

const RADAR_KINDS = [
  { kind: 'field', icon: '✈', labels: ['שדה א', 'שדה ב', 'שדה ג'] },
  { kind: 'point', icon: '△', labels: ['נ״צ 07', 'נ״צ 12', 'נ״צ 31', 'נ״צ 44'] },
  { kind: 'track', icon: '◆', labels: ['עיט 1', 'נשר 3', 'ברק 2', 'רעם 5'] },
];

function makeRadar(n) {
  const counts = n >= 7 ? [2, 3, 2] : n >= 5 ? [1, 2, 2] : [1, 1, 1];
  const items = [];
  RADAR_KINDS.forEach((k, i) => {
    for (const label of shuffle(k.labels).slice(0, counts[i])) items.push({ id: `${k.kind}-${label}`, kind: k.kind, icon: k.icon, label });
  });
  const minGap = n >= 7 ? 0.17 : 0.22;
  for (let guard = 0; guard < 400; guard++) {
    const pts = [];
    for (const it of items) {
      let p = null;
      for (let t = 0; t < 120 && !p; t++) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.1 + Math.sqrt(Math.random()) * 0.3;
        const c = { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r };
        if (pts.every((q) => Math.hypot(q.x - c.x, q.y - c.y) >= minGap)) p = c;
      }
      if (!p) break;
      pts.push(p);
    }
    if (pts.length === items.length) {
      items.forEach((it, i) => Object.assign(it, pts[i]));
      return shuffle(items);
    }
  }
  items.forEach((it, i) => Object.assign(it, { x: 0.2 + (i % 3) * 0.3, y: 0.2 + Math.floor(i / 3) * 0.3 }));
  return items;
}

function radarScope(sweep = true) {
  const scope = el('div', `tf-scope${sweep ? ' sweep' : ''}`);
  scope.append(el('i', 'tf-ring r1'), el('i', 'tf-ring r2'), el('i', 'tf-ring r3'), el('i', 'tf-axis h'), el('i', 'tf-axis v'), el('span', 'tf-north', 'צ'));
  return scope;
}

function blip(item, extra = '') {
  const b = el('div', `tf-blip ${item.kind} ${extra}`);
  b.append(el('span', 'tf-blip-icon', item.icon), el('span', 'tf-blip-label', item.label));
  b.style.left = `${item.x * 100}%`;
  b.style.top = `${item.y * 100}%`;
  return b;
}

const clampToScope = (x, y) => {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const d = Math.hypot(dx, dy);
  const max = 0.46;
  return d <= max ? { x, y } : { x: 0.5 + (dx / d) * max, y: 0.5 + (dy / d) * max };
};

export function radarTask(stage, { practice }) {
  return new Promise((resolve) => {
    const n = practice ? 3 : 7;
    const items = makeRadar(n);
    const look = practice ? 12 : 25;
    const placeTime = practice ? 60 : 90;
    const { progress, clock, body } = sectionHead(stage, practice ? 'מסך מכ״ם · תרגול' : 'מסך מכ״ם');
    const cleanups = [];
    let phase = 1;
    let stop = () => {};

    // Phase 1: look.
    progress.textContent = 'לזכור';
    const scope = radarScope();
    for (const it of items) scope.append(blip(it));
    const note = el('p', 'mt-q td-memo-note', `לזכור איפה כל פריט. בעוד ${look} שניות המסך יתרוקן.`);
    const ready = button('זכרתי, להמשיך', 'pp-btn tf-ready');
    body.append(note, scope, ready);
    ready.addEventListener('click', () => {
      fx.click();
      toPlace();
    });
    stop = countdown(clock, look, toPlace);
    exposeTask({ id: 'radar', phase: () => phase, solve() {} });

    function toPlace() {
      if (phase !== 1) return;
      phase = 2;
      stop();
      placePhase();
    }

    function finish(score) {
      stop();
      for (const fn of cleanups) fn();
      // A drag still under way when the time ran out leaves its floating copy on the page.
      document.querySelectorAll('body > .tf-blip.ghost').forEach((g) => g.remove());
      exposeTask(null);
      resolve({ score, answered: n, total: n });
    }

    function placePhase() {
      body.innerHTML = '';
      const placed = new Map();
      const marks = new Map();
      let selected = null;
      let cursor = { x: 0.5, y: 0.5 };
      let justDragged = 0;
      const area = radarScope(false);
      area.classList.add('tf-drop');
      const cursorEl = el('div', 'tf-cursor');
      cursorEl.hidden = true;
      area.append(cursorEl);
      const tray = el('div', 'tf-tray');
      const send = button('שליחה', 'pp-btn tf-send');
      send.disabled = true;
      const hint = el('p', 'kh-note tf-hint', 'גוררים כל פריט למקום שלו. אפשר גם: לחיצה על פריט ואז על המסך, או מספר, חצים ו־Enter.');
      body.append(hint, area, tray);

      const tokens = items.map((it, k) => {
        const t = button('', 'tf-token');
        t.dataset.id = it.id;
        t.append(el('span', 'mt-key', String(k + 1)), el('span', 'tf-blip-icon', it.icon), el('span', '', it.label));
        tray.append(t);
        dragFrom(t, it.id);
        t.addEventListener('click', (e) => {
          // Pointer clicks are handled by the drag code; this is the keyboard (Enter) path.
          if (e.detail !== 0) return;
          select(selected === it.id ? null : it.id);
        });
        return t;
      });
      tray.append(send);

      const drawCursor = () => {
        cursorEl.style.left = `${cursor.x * 100}%`;
        cursorEl.style.top = `${cursor.y * 100}%`;
      };
      function select(id) {
        selected = id;
        for (const t of tokens) t.classList.toggle('on', t.dataset.id === id);
        cursorEl.hidden = !id;
        if (id) {
          cursor = { ...(placed.get(id) ?? cursor) };
          drawCursor();
        }
      }
      function refresh() {
        progress.textContent = `${placed.size} מתוך ${n} במקום`;
        send.disabled = placed.size < n;
      }
      function place(id, x, y) {
        const p = clampToScope(x, y);
        placed.set(id, p);
        let m = marks.get(id);
        if (!m) {
          m = blip(items.find((i) => i.id === id), 'placed');
          marks.set(id, m);
          area.append(m);
          dragFrom(m, id);
        }
        m.style.left = `${p.x * 100}%`;
        m.style.top = `${p.y * 100}%`;
        tokens.find((t) => t.dataset.id === id).classList.add('packed');
        fx.click();
        refresh();
        const next = items.find((i) => !placed.has(i.id));
        select(null);
        if (next && document.activeElement?.classList?.contains('tf-token')) tokens.find((t) => t.dataset.id === next.id).focus();
      }
      const relative = (clientX, clientY) => {
        const r = area.getBoundingClientRect();
        return { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height, inside: clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom };
      };

      // Drag (mouse or finger) from a tray token or a placed mark; a press without moving selects instead.
      function dragFrom(node, id) {
        node.addEventListener('pointerdown', (e) => {
          if (e.button > 0) return;
          e.preventDefault();
          const start = { x: e.clientX, y: e.clientY };
          let ghost = null;
          node.setPointerCapture?.(e.pointerId);
          const move = (ev) => {
            if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
              ghost = blip(items.find((i) => i.id === id), 'ghost');
              document.body.append(ghost);
            }
            if (ghost) {
              ghost.style.left = `${ev.clientX}px`;
              ghost.style.top = `${ev.clientY}px`;
            }
          };
          const up = (ev) => {
            node.removeEventListener('pointermove', move);
            node.removeEventListener('pointerup', up);
            node.removeEventListener('pointercancel', up);
            if (ghost) {
              ghost.remove();
              justDragged = performance.now();
              const p = relative(ev.clientX, ev.clientY);
              if (p.inside) place(id, p.x, p.y);
            } else if (ev.type === 'pointerup') {
              justDragged = performance.now();
              select(selected === id ? null : id);
            }
          };
          node.addEventListener('pointermove', move);
          node.addEventListener('pointerup', up);
          node.addEventListener('pointercancel', up);
        });
      }

      area.addEventListener('click', (e) => {
        if (!selected || performance.now() - justDragged < 250) return;
        const p = relative(e.clientX, e.clientY);
        place(selected, p.x, p.y);
      });

      const onKey = (e) => {
        if (phase !== 2) return;
        const k = Number(e.key);
        if (k >= 1 && k <= n) {
          e.preventDefault();
          select(items[k - 1].id);
          tokens[k - 1].focus();
          return;
        }
        if (!selected) return;
        const step = 0.04;
        const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[e.key]) {
          e.preventDefault();
          cursor = clampToScope(cursor.x + moves[e.key][0], cursor.y + moves[e.key][1]);
          drawCursor();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          place(selected, cursor.x, cursor.y);
        } else if (e.key === 'Escape') select(null);
      };
      document.addEventListener('keydown', onKey);
      cleanups.push(() => document.removeEventListener('keydown', onKey));

      const score = () => {
        const parts = items.map((it) => {
          const p = placed.get(it.id);
          if (!p) return 0;
          return Math.max(0, 1 - Math.hypot(p.x - it.x, p.y - it.y) / 0.3);
        });
        return parts.reduce((a, b) => a + b, 0) / parts.length;
      };
      const submit = async () => {
        if (phase !== 2) return;
        phase = 3;
        stop();
        const s = score();
        if (practice) {
          // Show where everything really was.
          for (const it of items) {
            const real = blip(it, 'real');
            area.append(real);
            const p = placed.get(it.id);
            if (p) {
              const line = el('i', 'tf-miss');
              const dx = (it.x - p.x) * area.clientWidth;
              const dy = (it.y - p.y) * area.clientHeight;
              line.style.left = `${p.x * 100}%`;
              line.style.top = `${p.y * 100}%`;
              line.style.width = `${Math.hypot(dx, dy)}px`;
              line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
              area.append(line);
            }
          }
          hint.textContent = `ירוק: המקום האמיתי. הדיוק שלך בתרגול: ${Math.round(s * 100)}%.`;
          send.remove();
          tray.remove();
          const ok = button('הבנתי');
          body.append(ok);
          ok.focus();
          await new Promise((r) => ok.addEventListener('click', r));
        }
        finish(s);
      };
      send.addEventListener('click', () => {
        fx.click();
        submit();
      });
      stop = countdown(clock, placeTime, submit);
      refresh();
      tokens[0].focus();
      exposeTask({
        id: 'radar',
        phase: () => phase,
        solve(good = true) {
          for (const it of items) {
            if (good) place(it.id, it.x + (Math.random() - 0.5) * 0.03, it.y + (Math.random() - 0.5) * 0.03);
            else place(it.id, 0.5 + (Math.random() - 0.5) * 0.7, 0.5 + (Math.random() - 0.5) * 0.7);
          }
        },
      });
    }
  });
}

// ---------- 2. Aerial photo (תצ״א): what changed? ----------

const PLANE = 'M0,-9 L1.6,-3 L9,1 L9,3 L1.6,1 L1.2,6 L3.5,8 L3.5,9 L0,8.2 L-3.5,9 L-3.5,8 L-1.2,6 L-1.6,1 L-9,3 L-9,1 L-1.6,-3 Z';
const ZW = 100;
const ZH = 200 / 3;
// Slots inside a zone (local coordinates). The bottom row has the runway, so fewer slots there.
const SLOTS_TOP = [
  [24, 20],
  [72, 20],
  [24, 48],
  [72, 48],
];
const SLOTS_BOTTOM = [
  [22, 56],
  [74, 56],
  [50, 25],
];

/** Zone number as shown to the player (1 = top right, reading order in Hebrew). */
const zoneLabel = (r, c) => r * 3 + (2 - c) + 1;

function makeBase() {
  const objects = [];
  const used = new Set();
  const free = (r, c) => (r < 2 ? SLOTS_TOP : SLOTS_BOTTOM).map((s, i) => [r, c, i]).filter(([, , i]) => !used.has(`${r}-${c}-${i}`));
  const put = (type, r, c, slotFilter = () => true) => {
    const options = free(r, c).filter(([, , i]) => slotFilter(i));
    if (!options.length) return null;
    const [, , i] = pick(options);
    used.add(`${r}-${c}-${i}`);
    const slots = r < 2 ? SLOTS_TOP : SLOTS_BOTTOM;
    const obj = { id: `${type}-${objects.length}`, type, r, c, slot: i, x: c * ZW + slots[i][0], y: r * ZH + slots[i][1], rot: type === 'plane' ? pick([0, 45, 90, 135, 180, 225, 270, 315]) : 0 };
    objects.push(obj);
    return obj;
  };
  // The tower, in one of the six upper zones, with 1–3 planes next to it.
  const tr = rand(0, 1);
  const tc = rand(0, 2);
  put('tower', tr, tc);
  const near = rand(1, 3);
  for (let k = 0; k < near; k++) put('plane', tr, tc);
  // Hangars in the top row (not in the tower's zone), more planes, vehicles and fuel tanks around.
  const cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!(r === tr && c === tc)) cells.push([r, c]);
  const top = shuffle(cells.filter(([r]) => r === 0));
  for (const [r, c] of top.slice(0, 2)) put('hangar', r, c);
  for (const [r, c] of shuffle(cells).slice(0, 4)) put('plane', r, c, (i) => r < 2 || i < 3);
  for (const [r, c] of shuffle(cells).slice(0, 4)) put('vehicle', r, c, (i) => r < 2 || i < 2);
  for (const [r, c] of shuffle(cells.filter(([rr]) => rr < 2)).slice(0, 2)) put('tank', r, c);
  return { objects, tower: { r: tr, c: tc }, nearTower: near };
}

/** Three changes in three different zones: two things gone, one moved. Returns { objects, zones }. */
function makeChanges(base) {
  for (let guard = 0; guard < 60; guard++) {
    const objects = base.objects.map((o) => ({ ...o }));
    const byZone = new Map();
    for (const o of objects) if (o.type !== 'tower') (byZone.get(`${o.r}-${o.c}`) ?? byZone.set(`${o.r}-${o.c}`, []).get(`${o.r}-${o.c}`)).push(o);
    const zones = shuffle([...byZone.keys()]).slice(0, 3);
    if (zones.length < 3) continue;
    let ok = true;
    zones.forEach((z, k) => {
      const list = byZone.get(z);
      const o = pick(list);
      if (k < 2) o.gone = true;
      else {
        const slots = o.r < 2 ? SLOTS_TOP : SLOTS_BOTTOM;
        const taken = new Set(objects.filter((x) => x.r === o.r && x.c === o.c && !x.gone).map((x) => x.slot));
        const empty = slots.map((s, i) => i).filter((i) => !taken.has(i) && (o.r < 2 || o.type === 'plane' || i < 2));
        if (empty.length) {
          const i = pick(empty);
          o.slot = i;
          o.x = o.c * ZW + slots[i][0];
          o.y = o.r * ZH + slots[i][1];
        } else if (o.type === 'plane') o.rot = (o.rot + 90) % 360;
        else ok = false;
      }
    });
    if (ok) return { objects: objects.filter((o) => !o.gone), zones: zones.map((z) => z.split('-').map(Number)) };
  }
  return { objects: base.objects.slice(1), zones: [[base.objects[1].r, base.objects[1].c]] };
}

function drawAerial(objects, { grid = true } = {}) {
  const s = svgEl('svg', { viewBox: '0 0 300 200', class: 'tf-aerial-svg', role: 'img', 'aria-label': 'תצלום אוויר של בסיס' });
  svgEl('rect', { x: 0, y: 0, width: 300, height: 200, fill: '#8a8f6a' }, s);
  // Fields and patches.
  svgEl('rect', { x: 0, y: 0, width: 300, height: 128, fill: '#7f8a5c', opacity: 0.6 }, s);
  svgEl('rect', { x: 8, y: 106, width: 284, height: 10, fill: '#5d5f58' }, s); // taxiway
  for (const x of [40, 150, 260]) svgEl('rect', { x: x - 4, y: 112, width: 8, height: 36, fill: '#5d5f58' }, s);
  svgEl('rect', { x: 6, y: 144, width: 288, height: 28, fill: '#3e403c' }, s); // runway
  for (let x = 30; x < 280; x += 24) svgEl('rect', { x, y: 157, width: 12, height: 2, fill: '#e8e4d0' }, s);
  svgEl('text', { x: 16, y: 162, fill: '#e8e4d0', 'font-size': 8, 'font-family': 'monospace' }, s).textContent = '09';
  svgEl('text', { x: 274, y: 162, fill: '#e8e4d0', 'font-size': 8, 'font-family': 'monospace' }, s).textContent = '27';
  for (const o of objects) {
    const g = svgEl('g', { transform: `translate(${o.x} ${o.y}) rotate(${o.rot})` }, s);
    if (o.type === 'tower') {
      svgEl('rect', { x: -9, y: -9, width: 18, height: 18, fill: '#d9d4c4', stroke: '#2b2b2b', 'stroke-width': 1 }, g);
      svgEl('circle', { cx: 0, cy: 0, r: 5.5, fill: '#3a6f9a', stroke: '#e8f1ff', 'stroke-width': 1.2 }, g);
    } else if (o.type === 'hangar') {
      svgEl('rect', { x: -17, y: -11, width: 34, height: 22, rx: 3, fill: '#b9b6a8', stroke: '#4a4a44', 'stroke-width': 1 }, g);
      for (const x of [-10, -3, 4, 11]) svgEl('line', { x1: x, y1: -11, x2: x, y2: 11, stroke: '#8f8c80', 'stroke-width': 1 }, g);
    } else if (o.type === 'plane') {
      svgEl('path', { d: PLANE, fill: '#eef0f2', stroke: '#2b2f36', 'stroke-width': 0.8 }, g);
    } else if (o.type === 'vehicle') {
      svgEl('rect', { x: -6, y: -3.5, width: 12, height: 7, rx: 1.5, fill: '#d8b234', stroke: '#3a3220', 'stroke-width': 0.8 }, g);
      svgEl('rect', { x: 2, y: -3.5, width: 4, height: 7, fill: '#9c7f1e' }, g);
    } else if (o.type === 'tank') {
      svgEl('circle', { cx: 0, cy: 0, r: 7, fill: '#c9ccd0', stroke: '#55585c', 'stroke-width': 1 }, g);
      svgEl('circle', { cx: 0, cy: 0, r: 2.5, fill: '#9a9da1' }, g);
    }
  }
  if (grid) {
    for (const x of [100, 200]) svgEl('line', { x1: x, y1: 0, x2: x, y2: 200, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 0.8, 'stroke-dasharray': '3 3' }, s);
    for (const y of [ZH, ZH * 2]) svgEl('line', { x1: 0, y1: y, x2: 300, y2: y, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 0.8, 'stroke-dasharray': '3 3' }, s);
  }
  return s;
}

export function aerialTask(stage, { practice }) {
  return new Promise((resolve) => {
    const base = makeBase();
    const changed = makeChanges(base);
    const look = practice ? 10 : 15;
    const { progress, clock, body } = sectionHead(stage, practice ? 'תצ״א · תרגול' : 'תצ״א');
    let phase = 1;
    let stop = () => {};
    const cleanups = [];
    let finished = false;
    const finish = (score) => {
      if (finished) return;
      finished = true;
      stop();
      for (const fn of cleanups) fn();
      exposeTask(null);
      resolve({ score, answered: 1, total: 1 });
    };

    progress.textContent = 'לזכור';
    const photo = el('div', 'tf-aerial');
    photo.append(drawAerial(base.objects));
    const ready = button('זכרתי, להמשיך', 'pp-btn tf-ready');
    body.append(el('p', 'mt-q td-memo-note', `תצלום אוויר של בסיס. לזכור מה יש בכל ריבוע: מטוסים, רכבים, מבנים. בעוד ${look} שניות התמונה תיעלם.`), photo, ready);
    ready.addEventListener('click', () => {
      fx.click();
      toMark();
    });
    stop = countdown(clock, look, toMark);
    exposeTask({ id: 'aerial', phase: () => phase, solve() {} });

    function toMark() {
      if (phase !== 1) return;
      phase = 2;
      stop();
      body.innerHTML = '';
      progress.textContent = 'מה השתנה?';
      const wrap = el('div', 'tf-aerial');
      wrap.append(drawAerial(changed.objects));
      const zones = el('div', 'tf-zones');
      const marked = new Set();
      const buttons = [];
      for (let k = 1; k <= 9; k++) {
        const b = button('', 'tf-zone');
        b.dataset.zone = String(k);
        b.append(el('span', 'tf-zone-n', String(k)));
        b.setAttribute('aria-label', `ריבוע ${k}`);
        b.addEventListener('click', () => toggle(k));
        zones.append(b);
        buttons.push(b);
      }
      wrap.append(zones);
      const count = el('p', 'kh-note', '');
      const next = button('סימנתי, לשאלה הבאה', 'pp-btn tf-send');
      body.append(el('p', 'mt-q', 'זה אותו בסיס. שלושה דברים חסרים או זזו. סמנו את שלושת הריבועים שבהם משהו השתנה (לחיצה או המקשים 1–⁠9).'), wrap, count, next);
      const refresh = () => {
        count.textContent = `סומנו ${marked.size} מתוך 3`;
        buttons.forEach((b, i) => b.classList.toggle('on', marked.has(i + 1)));
      };
      function toggle(k) {
        if (phase !== 2) return;
        fx.click();
        if (marked.has(k)) marked.delete(k);
        else if (marked.size < 3) marked.add(k);
        refresh();
      }
      const onKey = (e) => {
        const k = Number(e.key);
        if (phase === 2 && k >= 1 && k <= 9) {
          e.preventDefault();
          toggle(k);
        }
      };
      document.addEventListener('keydown', onKey);
      cleanups.push(() => document.removeEventListener('keydown', onKey));
      refresh();
      const truth = new Set(changed.zones.map(([r, c]) => zoneLabel(r, c)));
      exposeTask({
        id: 'aerial',
        phase: () => phase,
        solve(good = true) {
          marked.clear();
          if (good) for (const k of truth) marked.add(k);
          else for (const k of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((z) => !truth.has(z))).slice(0, 3)) marked.add(k);
          refresh();
        },
      });
      let zoneScore = 0;
      const toQuestion = async () => {
        if (phase !== 2) return;
        phase = 3;
        stop();
        const hits = [...marked].filter((k) => truth.has(k)).length;
        const falses = marked.size - hits;
        zoneScore = Math.max(0, (hits - 0.5 * falses) / 3);
        if (practice) {
          buttons.forEach((b, i) => b.classList.toggle('truth', truth.has(i + 1)));
          count.textContent = `צהוב: הריבועים שבאמת השתנו. מצאת ${hits} מתוך 3.`;
          next.remove();
          const ok = button('הבנתי');
          body.append(ok);
          ok.focus();
          await new Promise((r) => ok.addEventListener('click', r));
        }
        question();
      };
      next.addEventListener('click', () => {
        fx.click();
        toQuestion();
      });
      stop();
      stop = countdown(clock, practice ? 90 : 60, toQuestion);

      function question() {
        if (finished) return;
        stop = countdown(clock, practice ? 40 : 20, () => finish(0.7 * zoneScore));
        body.innerHTML = '';
        progress.textContent = 'שאלה';
        const answer = String(base.nearTower);
        const choices = ['0', '1', '2', '3', '4'];
        if (import.meta.env.DEV) window.__testAnswer = answer;
        const grid = el('div', 'mt-choices tf-five');
        const pickAnswer = async (text, b) => {
          if (phase !== 3) return;
          phase = 4;
          fx.click();
          const ok = text === answer;
          if (practice) {
            b.classList.add(ok ? 'good' : 'bad');
            if (!ok) grid.querySelector(`[data-v="${answer}"]`)?.classList.add('good');
            await wait(1100);
          }
          finish(0.7 * zoneScore + (ok ? 0.3 : 0));
        };
        const bs = choices.map((text, k) => {
          const b = button('', 'mt-choice');
          b.dataset.v = text;
          b.append(el('span', 'mt-key', String(k + 1)), el('span', 'mt-text', text));
          b.addEventListener('click', () => pickAnswer(text, b));
          grid.append(b);
          return b;
        });
        const onNum = (e) => {
          const k = Number(e.key);
          if (phase === 3 && k >= 1 && k <= bs.length) {
            e.preventDefault();
            bs[k - 1].click();
          }
        };
        document.addEventListener('keydown', onNum);
        cleanups.push(() => document.removeEventListener('keydown', onNum));
        body.append(el('p', 'mt-q', 'בתמונה הראשונה: כמה מטוסים עמדו בריבוע של המגדל (המבנה עם העיגול הכחול)?'), grid);
      }
    }
  });
}

// ---------- 3. Turns: the final heading, and the shortest route around no-fly zones ----------

const HEADINGS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
const HEADING_NAMES = ['צפונה', 'צפון־מזרח', 'מזרחה', 'דרום־מזרח', 'דרומה', 'דרום־מערב', 'מערבה', 'צפון־מערב'];
const TURNS = [
  { text: 'ימינה 90°', d: 2 },
  { text: 'שמאלה 90°', d: -2 },
  { text: 'ימינה 45°', d: 1 },
  { text: 'שמאלה 45°', d: -1 },
  { text: 'פנייה של 180°', d: 4 },
];

export function headingItem() {
  const start = rand(0, 7);
  const steps = Array.from({ length: rand(3, 4) }, () => pick(TURNS));
  const end = (((start + steps.reduce((a, s) => a + s.d, 0)) % 8) + 8) % 8;
  const row = el('div', 'mt-turns tf-turns');
  row.append(el('span', 'mt-arrow', HEADINGS[start]));
  steps.forEach((s, i) => {
    const chip = el('span', 'mt-turn');
    chip.append(el('b', 'tf-n', String(i + 1)), s.text);
    row.append(chip);
  });
  row.append(el('span', 'mt-arrow q', '?'));
  return {
    prompt: [el('p', 'kh-note', 'צפון למעלה. "ימינה" היא עם כיוון השעון.'), row, el('p', 'mt-q', `המטוס טס ${HEADING_NAMES[start]} ומבצע את הפניות לפי הסדר. לאן הוא טס בסוף?`)],
    choices: HEADINGS,
    answer: HEADINGS[end],
    keepOrder: true,
    big: true,
  };
}

const GW = 7;
const GH = 5;
const DIRS4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function bfs(blocked, s, t) {
  const key = (x, y) => y * GW + x;
  const prev = new Map([[key(s[0], s[1]), null]]);
  const queue = [s];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === t[0] && y === t[1]) break;
    for (const [dx, dy] of shuffle(DIRS4)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const k = key(nx, ny);
      if (blocked.has(k) || prev.has(k)) continue;
      prev.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(t[0], t[1]))) return null;
  const path = [];
  for (let cur = t; cur; cur = prev.get(key(cur[0], cur[1]))) path.unshift(cur);
  return path;
}

function makeRoutes() {
  const key = (x, y) => y * GW + x;
  for (let guard = 0; guard < 300; guard++) {
    const s = [0, rand(0, GH - 1)];
    const t = [GW - 1, rand(0, GH - 1)];
    const blocked = new Set();
    const wall = (x0, w, y0, h) => {
      for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) if (x >= 0 && y >= 0 && x < GW && y < GH) blocked.add(key(x, y));
    };
    wall(rand(1, 3), rand(1, 2), rand(0, 2), rand(2, 3));
    wall(rand(3, 5), 1, rand(0, 2), rand(2, 3));
    if (blocked.has(key(...s)) || blocked.has(key(...t))) continue;
    const short = bfs(blocked, s, t);
    const direct = bfs(new Set(), s, t);
    if (!short || direct.length >= short.length || !direct.some(([x, y]) => blocked.has(key(x, y)))) continue;
    const longer = [];
    const lengths = new Set([short.length]);
    for (let v = 0; v < 40 && longer.length < 2; v++) {
      const via = [rand(0, GW - 1), rand(0, GH - 1)];
      if (blocked.has(key(...via))) continue;
      const a = bfs(blocked, s, via);
      const b = bfs(blocked, via, t);
      if (!a || !b) continue;
      const path = [...a, ...b.slice(1)];
      if (new Set(path.map(([x, y]) => key(x, y))).size !== path.length) continue;
      if (path.length < short.length + 2 || lengths.has(path.length)) continue;
      lengths.add(path.length);
      longer.push(path);
    }
    if (longer.length < 2) continue;
    return { s, t, blocked, options: shuffle([{ path: short, right: true }, { path: direct, crosses: true }, ...longer.map((path) => ({ path }))]) };
  }
  return null;
}

const ROUTE_LABELS = ['א', 'ב', 'ג', 'ד'];

export function routeItem() {
  const r = makeRoutes();
  if (!r) return headingItem();
  const C = 18;
  const mapW = GW * C;
  const mapH = GH * C;
  const gap = 14;
  const s = svgEl('svg', { viewBox: `0 0 ${mapW * 2 + gap} ${(mapH + 16) * 2 + gap}`, class: 'tf-routes-svg', role: 'img', 'aria-label': 'ארבעה מסלולים' });
  const colors = ['#4ea1ff', '#f2c94c', '#ff8bd1', '#7ee0a8'];
  r.options.forEach((opt, i) => {
    // Lay the four maps out right-to-left, like the Hebrew labels.
    const ox = (1 - (i % 2)) * (mapW + gap);
    const oy = Math.floor(i / 2) * (mapH + 16 + gap);
    const g = svgEl('g', { transform: `translate(${ox} ${oy})` }, s);
    svgEl('text', { x: mapW / 2, y: 12, fill: '#fff', 'font-size': 12, 'font-weight': 800, 'text-anchor': 'middle' }, g).textContent = `מסלול ${ROUTE_LABELS[i]}`;
    const m = svgEl('g', { transform: 'translate(0 16)' }, g);
    svgEl('rect', { x: 0, y: 0, width: mapW, height: mapH, fill: '#0e1a2c', stroke: '#2b3b58' }, m);
    for (let x = 0; x < GW; x++)
      for (let y = 0; y < GH; y++) {
        const blockedCell = r.blocked.has(y * GW + x);
        svgEl('rect', { x: x * C + 0.5, y: y * C + 0.5, width: C - 1, height: C - 1, fill: blockedCell ? 'rgba(255,90,90,0.55)' : 'transparent', stroke: 'rgba(160,190,255,0.12)' }, m);
      }
    const pts = opt.path.map(([x, y]) => `${x * C + C / 2},${y * C + C / 2}`).join(' ');
    svgEl('polyline', { points: pts, fill: 'none', stroke: colors[i], 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, m);
    svgEl('circle', { cx: r.s[0] * C + C / 2, cy: r.s[1] * C + C / 2, r: 5, fill: '#34d58a', stroke: '#fff', 'stroke-width': 1 }, m);
    svgEl('rect', { x: r.t[0] * C + C / 2 - 5, y: r.t[1] * C + C / 2 - 5, width: 10, height: 10, fill: '#fff', stroke: '#0e1a2c', 'stroke-width': 1 }, m);
  });
  const legend = el('p', 'kh-note', 'עיגול ירוק: יציאה · ריבוע לבן: יעד · אדום: שטח אסור לטיסה');
  return {
    prompt: [legend, s, el('p', 'mt-q', 'איזה מסלול הוא הקצר ביותר שלא עובר בשטח אסור?')],
    choices: ROUTE_LABELS,
    answer: ROUTE_LABELS[r.options.findIndex((o) => o.right)],
    keepOrder: true,
  };
}

function turnsMaker() {
  let k = 0;
  return () => (k++ % 3 === 2 ? routeItem() : headingItem());
}

// ---------- 4. Speed: call signs, same or different ----------

const LETTERS = 'ABDEHKLMNPRSTUVXYZ';
const LOOKALIKE = { R: 'P', P: 'R', E: 'F', M: 'N', N: 'M', V: 'U', U: 'V', X: 'Y', Y: 'X', S: 'Z', Z: 'S', T: 'Y', K: 'X', H: 'N', B: 'R', D: 'O', A: 'R', L: 'T' };

function callsign() {
  const letters = Array.from({ length: 3 }, () => pick([...LETTERS])).join('');
  let digits = '';
  while (digits.length < 4) {
    const d = String(rand(0, 9));
    if (d !== digits.at(-1)) digits += d;
  }
  return { letters, digits };
}

export function callsignItem() {
  const a = callsign();
  let b = { ...a };
  const same = Math.random() < 0.5;
  if (!same) {
    const kind = rand(0, 2);
    if (kind === 0) {
      const i = rand(0, 2);
      b.digits = a.digits.slice(0, i) + a.digits[i + 1] + a.digits[i] + a.digits.slice(i + 2);
    } else if (kind === 1) {
      const i = rand(0, 3);
      const d = (Number(a.digits[i]) + pick([1, 9])) % 10;
      b.digits = a.digits.slice(0, i) + d + a.digits.slice(i + 1);
    } else {
      const i = rand(0, 2);
      b.letters = a.letters.slice(0, i) + (LOOKALIKE[a.letters[i]] ?? 'Q') + a.letters.slice(i + 1);
    }
  }
  const text = (x) => `4X-${x.letters} ${x.digits}`;
  const differs = text(a) !== text(b);
  const pair = el('div', 'tf-pair');
  pair.append(el('code', '', text(a)), el('span', 'tf-vs', '·'), el('code', '', text(b)));
  return { prompt: [pair, el('p', 'mt-q', 'זהה או שונה?')], choices: ['זהה', 'שונה'], answer: differs ? 'שונה' : 'זהה', keepOrder: true };
}

// ---------- 5. Matrices ----------

const SHAPES = [
  ['●', '○'],
  ['▲', '△'],
  ['■', '□'],
  ['◆', '◇'],
  ['★', '☆'],
];

export function matrixItem(hard = false) {
  const shapes = shuffle(SHAPES).slice(0, 3);
  const latin = Math.random() < 0.5;
  const counts = shuffle([1, 2, 3]);
  const cell = (r, c) => ({ shape: latin ? (r + c) % 3 : r, count: counts[c], hollow: hard ? (r + c) % 2 === 1 : false });
  const text = ({ shape, count, hollow }) => shapes[shape][hollow ? 1 : 0].repeat(count);
  const grid = el('div', 'tf-matrix');
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) grid.append(el('div', 'tf-cell q', '?'));
      else grid.append(el('div', 'tf-cell', text(cell(r, c))));
    }
  const right = cell(2, 2);
  const answer = text(right);
  const options = new Set([answer]);
  const variants = [
    { ...right, count: right.count === 3 ? 2 : right.count + 1 },
    { ...right, shape: (right.shape + 1) % 3 },
    { ...right, shape: (right.shape + 2) % 3, count: right.count === 1 ? 2 : right.count - 1 },
    { ...right, hollow: !right.hollow },
    { ...right, shape: (right.shape + 1) % 3, hollow: !right.hollow },
  ];
  for (const v of shuffle(variants)) if (options.size < 4) options.add(text(v));
  return { prompt: [grid, el('p', 'mt-q', hard ? 'צורה, כמות ומילוי. מה חסר במקום סימן השאלה?' : 'מה חסר במקום סימן השאלה?')], choices: shuffle([...options]), answer, big: true };
}

// ---------- 6. Verbal instructions ----------

const WORDS_BY_LEN = {
  3: ['כנף', 'גוף', 'זנב', 'הגה'],
  4: ['מגדל', 'מנוע', 'גלגל'],
  5: ['מסלול', 'טייסת', 'נחיתה', 'המראה'],
  6: ['טייסים', 'מטוסים', 'מסוקים'],
};
const HEB = 'אבגדהוזחטיכלמנסעפצקרשת';

function letterChoices(word, answer) {
  const set = new Set([answer]);
  for (const ch of shuffle([...word])) if (set.size < 4) set.add(ch);
  for (const ch of shuffle([...HEB])) if (set.size < 4) set.add(ch);
  return shuffle([...set]);
}

const INSTRUCTIONS = [
  () => {
    const word = pick(['מגדל', 'מסלול', 'טייסת', 'נחיתה', 'מנוע', 'כנף', 'גלגל']);
    const a = rand(2, 9);
    let b = rand(2, 9);
    if (b === a) b = a === 9 ? 2 : a + 1;
    const answer = a > b ? word[1] : word.at(-1);
    return { text: `אם ${a} גדול מ־${b}, כתבו את האות השנייה במילה "${word}". אחרת, כתבו את האות האחרונה שלה.`, choices: letterChoices(word, answer), answer };
  },
  () => {
    const a = rand(3, 19);
    let b = rand(3, 19);
    if (b === a) b++;
    const c = rand(2, 9);
    const answer = Math.max(a, b) * 2 - c;
    return { text: `קחו את המספר הגדול מבין ${a} ו־${b}, הכפילו אותו ב־2, ואז החסירו ממנו ${c}.`, choices: numberChoices(answer, 6), answer: String(answer) };
  },
  () => {
    const odds = Array.from({ length: pick([3, 5]) }, () => pick([1, 3, 5, 7, 9]));
    const evens = Array.from({ length: rand(2, 3) }, () => pick([2, 4, 6, 8]));
    const seq = shuffle([...odds, ...evens]);
    const left = seq.filter((n) => n % 2 === 1);
    const answer = left[(left.length - 1) / 2];
    const choices = new Set([String(answer)]);
    for (const n of shuffle([...seq, 1, 3, 5, 7, 9])) if (choices.size < 4) choices.add(String(n));
    return { text: `ברצף ${seq.join(' ')} מוחקים את כל המספרים הזוגיים. מה המספר האמצעי ממה שנשאר?`, seqLtr: true, choices: shuffle([...choices]), answer: String(answer) };
  },
  () => {
    const words = [3, 4, 5, 6].map((n) => pick(WORDS_BY_LEN[n]));
    const answer = words[1];
    return { text: `סדרו את המילים לפי מספר האותיות, מהקצרה לארוכה: ${shuffle(words).join(', ')}. איזו מילה תהיה שנייה?`, choices: shuffle(words), answer };
  },
  () => {
    const word = pick(['מגדל', 'מסלול', 'טייסת', 'נחיתה', 'מנוע', 'כנף', 'זנב', 'המראה', 'מטוסים']);
    const answer = word[0] === 'מ' ? '1' : word.length > 4 ? '2' : '3';
    return { text: `אם המילה "${word}" מתחילה באות מ׳, כתבו 1. אם לא, ויש בה יותר מ־4 אותיות, כתבו 2. אחרת, כתבו 3.`, choices: ['1', '2', '3', '4'], answer, keepOrder: true };
  },
];

const INSTRUCTIONS_HARD = [
  () => {
    const [a, b, c] = shuffle([rand(2, 9), rand(10, 19), rand(20, 29)]);
    const d = rand(3, 9);
    const min = Math.min(a, b, c);
    const answer = min % 2 === 0 ? min + d : min * 3;
    return { text: `קחו את המספר הקטן מבין ${a}, ${b} ו־${c}. אם הוא זוגי, הוסיפו לו ${d}. אם הוא אי־זוגי, הכפילו אותו ב־3.`, choices: numberChoices(answer, 5), answer: String(answer) };
  },
  () => {
    const word = pick(['מסלול', 'טייסת', 'נחיתה', 'המראה', 'מטוסים', 'מסוקים']);
    const n = word.length;
    const k = rand(2, 4);
    const answer = n > k + 1 ? word[k - 1] : word[0];
    return { text: `במילה "${word}": אם יש בה יותר מ־${k + 1} אותיות, כתבו את האות שבמקום ה־${k}. אחרת, כתבו את האות הראשונה.`, choices: letterChoices(word, answer), answer };
  },
  ...INSTRUCTIONS.slice(1, 4),
];

export function instructionItem(hard = false) {
  const it = pick(hard ? INSTRUCTIONS_HARD : INSTRUCTIONS)();
  const box = el('p', 'tf-instruction');
  if (it.seqLtr) {
    // Keep the digits in their written order (an RTL paragraph would flip the runs).
    const [before, after] = it.text.split(/ברצף .*? מוחקים/);
    box.append(`${before}ברצף `);
    const b = document.createElement('bdi');
    b.dir = 'ltr';
    b.textContent = it.text.match(/ברצף (.*?) מוחקים/)[1];
    box.append(b, ` מוחקים${after}`);
  } else box.textContent = it.text;
  return { prompt: [box, el('p', 'mt-q', 'מה כותבים?')], choices: it.choices, answer: it.answer, keepOrder: it.keepOrder };
}

// ---------- 7. Logic: true, false, or can't tell ----------

const CALLS = ['עיט', 'נשר', 'ברק', 'רעם', 'שחף', 'דרור'];

export function logicItem() {
  for (let guard = 0; guard < 200; guard++) {
    const names = shuffle(CALLS).slice(0, rand(3, 4));
    const n = names.length;
    // The hidden takeoff order is the order of `names`. Facts are some of the pairs (i before j, i < j).
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
    const facts = shuffle(pairs).slice(0, rand(2, Math.min(3, n - 1)));
    const reach = Array.from({ length: n }, () => Array(n).fill(false));
    for (const [i, j] of facts) reach[i][j] = true;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
    const want = pick(['נכון', 'לא נכון', 'לא ניתן לדעת']);
    const candidates = [];
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        if (x === y || facts.some(([i, j]) => (i === x && j === y) || (i === y && j === x))) continue;
        const truth = reach[x][y] ? 'נכון' : reach[y][x] ? 'לא נכון' : 'לא ניתן לדעת';
        if (truth === want) candidates.push([x, y]);
      }
    if (!candidates.length) continue;
    const [x, y] = pick(candidates);
    const say = (i, j) => (Math.random() < 0.5 ? `${names[i]} המריא לפני ${names[j]}.` : `${names[j]} המריא אחרי ${names[i]}.`);
    const list = el('ul', 'tf-facts');
    for (const [i, j] of facts) list.append(el('li', '', say(i, j)));
    const statement = el('p', 'tf-statement', say(x, y));
    return { prompt: [list, el('p', 'kh-note', 'המשפט:'), statement, el('p', 'mt-q', 'לפי מה שכתוב למעלה בלבד, המשפט…')], choices: ['נכון', 'לא נכון', 'לא ניתן לדעת'], answer: want, keepOrder: true };
  }
  return headingItem();
}

// ---------- The battery ----------

export const MODULES = [
  {
    id: 'radar',
    title: 'מסך מכ״ם',
    intro: ['על מסך מכ״ם מוצגים שדות תעופה, נקודות ציון ומטוסים עם אות קריאה. זוכרים איפה כל אחד.', 'אחר כך המסך מתרוקן, ומחזירים כל פריט למקום שלו. הציון לפי המרחק מהמקום הנכון.', 'לפי אתר הכנה: המפה מוצגת 3 דקות ונעלמת. כאן 25 שניות (של המשחק).'],
    keys: [
      { keys: ['גרירה'], text: 'גוררים פריט למקום (עכבר או אצבע)' },
      { keys: ['1', '…', '7'], text: 'בחירת פריט, ואז ←↑↓→ ו־Enter' },
    ],
    custom: radarTask,
  },
  {
    id: 'aerial',
    title: 'תצ״א',
    intro: ['תצלום אוויר של בסיס: מסלול, מבנים, מטוסים ורכבים. זוכרים את התמונה.', 'אחר כך מופיע אותו תצלום, ושלושה דברים בו חסרים או זזו. מסמנים את הריבועים, ועונים על שאלה אחת.', 'לפי אתר הכנה: זוכרים תצלום אוויר ומשלימים פרטים חסרים. כאן 15 שניות (של המשחק).'],
    keys: [{ keys: ['1', '…', '9'], text: 'סימון ריבוע (או לחיצה עליו)' }],
    custom: aerialTask,
  },
  {
    id: 'turns',
    title: 'פניות',
    intro: ['מטוס מבצע רצף של פניות. לאן הוא טס בסוף?', 'ובין לבין: ארבעה מסלולים על מפה עם שטחים אסורים. איזה מהם הקצר ביותר שמותר?', 'לפי אתר הכנה: המבחן דומה בחלקו למבחן החיצים, ובחלקו מציאת המסלול הקצר בין שתי נקודות.'],
    keys: [{ keys: ['1', '…', '8'], text: 'בחירת תשובה (או לחיצה)' }],
    make: turnsMaker(),
    count: 6,
    seconds: 120,
    cls: 'tf-mod-turns',
  },
  {
    id: 'callsigns',
    title: 'זריזות · אותות קריאה',
    intro: ['זוגות של אות קריאה ומספר. זהים לגמרי, או שיש הבדל קטן?', 'לפי אתר הכנה: 35 שאלות ב־12 דקות. כאן 20 זוגות ב־100 שניות (של המשחק).'],
    keys: [{ keys: ['1', '2'], text: 'זהה / שונה' }],
    make: callsignItem,
    count: 20,
    seconds: 100,
  },
  { id: 'matrices', title: 'מטריצות', intro: ['בכל שורה ובכל טור יש חוק. מה חסר במקום סימן השאלה?'], make: () => matrixItem(false), count: 4, seconds: 90 },
  { id: 'instructions', title: 'הוראות מילוליות', intro: ['קוראים הוראה ומבצעים אותה בדיוק.', 'לפי אתר הכנה: 36 שאלות ב־15 דקות. כאן 4 (של המשחק).'], make: () => instructionItem(false), count: 4, seconds: 100 },
  { id: 'logic', title: 'סידורים והיגיון', intro: ['כמה עובדות על סדר ההמראות, ומשפט אחד. נכון, לא נכון, או שאי אפשר לדעת מהעובדות?'], make: logicItem, count: 5, seconds: 100 },
];

/** The harder cognitive tests of the simulator-instructor track (the content is the game's own). */
export const HARD_MODULES = [
  { id: 'matrices', title: 'מטריצות · מתקדם', intro: ['עכשיו גם המילוי משתנה: מלא או ריק.'], make: () => matrixItem(true), count: 4, seconds: 90 },
  { id: 'instructions', title: 'הוראות · מתקדם', intro: ['הוראות עם יותר תנאים.'], make: () => instructionItem(true), count: 4, seconds: 100 },
];

/**
 * A test session in a browser window: log in, a short brief, then the sections (each with an explanation card and a
 * practice option). Like runTestDay in test-day.js, but sections can also be custom tasks.
 * Resolves to { results: { id: { score, answered, total } }, practiced }.
 */
export function runBattery(game, { url, title, sub, brief, modules, note, endTitle, endSub, login = true }) {
  return showScreen(game, 'mt-screen tf-screen', async (root, close) => {
    const { body } = browserWindow(root, url);
    if (login) {
      const page = el('div', 'mt-login');
      page.append(el('div', 'mt-logo tf-logo', '✈'), el('h1', 'pp-title', title), el('p', 'pp-sub', sub));
      const idOut = el('output', 'mt-input');
      page.append(el('p', 'pp-sub', 'תעודת זהות'), idOut);
      const go = button('כניסה');
      go.disabled = true;
      page.append(go);
      body.append(page);
      await wait(300);
      await typeInto(idOut, '3290 …', { speed: 70, fx });
      go.disabled = false;
      go.focus();
      await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    }
    if (brief) {
      body.innerHTML = '';
      const card = el('div', 'mt-login kh-brief');
      card.append(el('div', 'mt-logo tf-logo', '▶'), el('h2', 'pp-title', brief.title));
      const lines = el('div', 'kh-brief-lines td-brief-lines');
      card.append(lines);
      body.append(card);
      for (const line of brief.lines) {
        const p = el('p', '', '');
        lines.append(p);
        await typeInto(p, line, { speed: 12, fx });
        await wait(300);
      }
      const ok = button('הבנתי, להתחיל');
      card.append(ok);
      ok.focus();
      await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    }
    const results = {};
    let practiced = 0;
    for (const [index, mod] of modules.entries()) {
      for (;;) {
        body.innerHTML = '';
        const strip = el('div', 'ht-strip');
        modules.forEach((m, k) => {
          const item = el('div', `ht-step${k < index ? ' done' : k === index ? ' on' : ''}`);
          item.append(el('i', '', k < index ? '✓' : String(k + 1)), el('span', '', m.title));
          strip.append(item);
        });
        body.append(strip);
        const holder = el('div', 'ht-holder');
        body.append(holder);
        const choice = await introCard(holder, {
          eyebrow: `פרק ${index + 1} מתוך ${modules.length}`,
          title: mod.title,
          lines: mod.intro,
          keys: mod.keys ?? [{ keys: ['1', '2', '3', '4'], text: 'בחירת תשובה (או לחיצה)' }],
          note,
        });
        holder.innerHTML = '';
        const stage = el('div', `mt-stage ${mod.cls ?? ''} tf-mod-${mod.id}`);
        holder.append(stage);
        const practice = choice === 'practice';
        let result;
        if (mod.custom) result = await mod.custom(stage, { practice });
        else result = await runModule(stage, mod, practice ? { count: 2, seconds: 120, practice: true } : { count: mod.count, seconds: mod.seconds, practice: false });
        if (practice) {
          practiced++;
          continue;
        }
        results[mod.id] = result;
        fx.done();
        break;
      }
    }
    if (import.meta.env.DEV) window.__testAnswer = null;
    body.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', endTitle), el('p', 'pp-sub', endSub));
    body.append(end);
    await wait(1500);
    close({ results, practiced });
  });
}
