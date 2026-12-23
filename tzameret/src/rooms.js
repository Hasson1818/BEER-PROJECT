import { svg, createPerson } from './people.js';

// The two pictures of the circuit, drawn in SVG: a station room (a table, a door, the one-way mirror, a wall clock) and
// the corridor with its six doors. Both have a small camera, so the same drawing fills a wide screen and a phone.

const lerp = (a, b, k) => a + (b - a) * k;
const TABLE_Y = 628; // the table edge, in room coordinates

/** Keeps `node` animated while it is on the page. Returns a stop function. */
function animate(node, step) {
  let last = performance.now();
  let alive = true;
  const frame = (now) => {
    if (!alive || !node.isConnected) return;
    const dt = Math.min(0.06, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return () => (alive = false);
}

function gradient(defs, id, stops, attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }) {
  const g = svg('linearGradient', { id, ...attrs }, defs);
  for (const [offset, color, opacity = 1] of stops) svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, g);
}

let uid = 0;

function drawProps(kind, g) {
  if (kind === 'keys') {
    svg('circle', { cx: 512, cy: 664, r: 11, fill: 'none', stroke: '#8c9298', 'stroke-width': 4 }, g);
    svg('path', { d: 'M 504 672 L 476 684 M 484 681 l 3 7 M 493 677 l 3 6 M 514 675 L 500 692', stroke: '#b9a14e', 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, g);
    svg('path', { d: 'M 690 640 h 34 v 20 a 12 12 0 0 1 -12 12 h -10 a 12 12 0 0 1 -12 -12 Z', fill: '#f5efe2', stroke: '#c9b795', 'stroke-width': 2 }, g);
    svg('path', { d: 'M 724 645 c 12 0 12 15 0 15', fill: 'none', stroke: '#f5efe2', 'stroke-width': 4 }, g);
  } else if (kind === 'cups') {
    for (const [x, c] of [[470, '#f2ede2'], [716, '#d9705a']]) {
      svg('ellipse', { cx: x, cy: 674, rx: 26, ry: 7, fill: 'rgba(0,0,0,0.18)' }, g);
      svg('path', { d: `M ${x - 17} 638 h 34 l -4 32 a 8 8 0 0 1 -8 6 h -10 a 8 8 0 0 1 -8 -6 Z`, fill: c, stroke: 'rgba(0,0,0,0.2)', 'stroke-width': 2 }, g);
      svg('ellipse', { cx: x, cy: 639, rx: 16, ry: 4.5, fill: '#6b4028' }, g);
    }
  } else if (kind === 'cap') {
    svg('path', { d: 'M 684 668 c 0 -34 56 -34 58 0 Z', fill: '#2f7f9d' }, g);
    svg('path', { d: 'M 680 668 h 88 c 4 0 4 8 -4 8 h -80 c -8 0 -8 -8 -4 -8 Z', fill: '#276b85' }, g);
    svg('path', { d: 'M 470 634 l 6 42 h 26 l 6 -42 Z', fill: 'rgba(226,240,244,0.85)', stroke: '#9fb6bd', 'stroke-width': 2 }, g);
    svg('path', { d: 'M 473 648 l 4 26 h 24 l 4 -26 Z', fill: '#e8a13c' }, g);
  } else if (kind === 'paper') {
    svg('path', { d: 'M 536 652 L 628 652 L 640 690 L 528 690 Z', fill: '#fbf8ef', stroke: '#d6ccb4', 'stroke-width': 2 }, g);
    svg('path', { d: 'M 550 662 h 62 M 549 670 h 72 M 547 678 h 50', stroke: '#b9b09a', 'stroke-width': 2.5 }, g);
  }
}

/** A child on a low bench at the side of the room, looking down. */
function drawChild(g) {
  svg('ellipse', { cx: 826, cy: 603, rx: 66, ry: 9, fill: 'rgba(0,0,0,0.16)' }, g);
  svg('path', { d: 'M 770 566 h 112 v 12 h -112 Z M 780 578 v 24 M 872 578 v 24', fill: '#a77648', stroke: '#8a5e36', 'stroke-width': 5 }, g);
  const kid = svg('g', { class: 'tz-kid' }, g);
  svg('path', { d: 'M 800 566 C 796 528 806 508 828 508 C 850 508 858 530 854 566 Z', fill: '#4f9d8c' }, kid);
  svg('path', { d: 'M 812 566 C 800 548 776 548 774 566 L 776 598 M 842 566 C 838 546 812 548 810 566 L 812 598', fill: 'none', stroke: '#35566e', 'stroke-width': 15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, kid);
  svg('path', { d: 'M 810 526 C 796 536 790 546 788 554 M 848 526 C 842 544 824 552 806 556', fill: 'none', stroke: '#d9a47e', 'stroke-width': 9, 'stroke-linecap': 'round' }, kid);
  const head = svg('g', { transform: 'rotate(-16 826 506)' }, kid);
  svg('ellipse', { cx: 822, cy: 488, rx: 22, ry: 24, fill: '#e2b18c' }, head);
  svg('path', { d: 'M 799 492 C 792 450 848 450 846 490 C 840 476 828 472 818 476 C 808 474 802 482 799 492 Z', fill: '#3a271e' }, head);
  svg('path', { d: 'M 808 494 q 4 3 8 0 M 826 494 q 4 3 8 0 M 815 504 q 5 -3 10 0', fill: 'none', stroke: '#7d4f39', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, head);
}

/**
 * A room. kind: 'sim' (with the mirror), 'talk' (interviews and the case) or 'board' (the Medical Corps day).
 * Returns { node, add(person, place), sit, leave, enter, light(v), mirror(on), door(open), clock(share), zoom(v) }.
 */
export function createRoom({ kind = 'sim', props = null, child = false, tint = '#eadfca' } = {}) {
  const id = `tzr${++uid}`;
  const root = svg('svg', { class: 'tz-room-svg', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' });
  const defs = svg('defs', {}, root);
  gradient(defs, `${id}w`, [[0, '#ffffff', 0.45], [0.55, '#ffffff', 0], [1, '#4a3520', 0.22]]);
  gradient(defs, `${id}g`, [[0, '#26394a'], [0.5, '#3f5a6d'], [1, '#1f303e']], { x1: 0, y1: 0, x2: 1, y2: 1 });
  gradient(defs, `${id}t`, [[0, '#b98757'], [1, '#9a6b41']]);
  gradient(defs, `${id}d`, [[0, '#a46d42'], [1, '#8a5833']]);
  gradient(defs, `${id}s`, [[0, '#9fd0ea'], [1, '#f4ead0']]);
  const people = [];

  const bg = svg('g', {}, root);
  svg('rect', { x: -1600, y: -600, width: 4400, height: 1190, fill: tint }, bg);
  svg('rect', { x: -1600, y: -600, width: 4400, height: 1190, fill: `url(#${id}w)` }, bg);
  svg('rect', { x: -1600, y: 584, width: 4400, height: 14, fill: '#8f6b48' }, bg);
  svg('rect', { x: -1600, y: 598, width: 4400, height: 300, fill: '#9d9488' }, bg);
  // Book shelves at the far sides: the stations are held in the medical library.
  if (kind !== 'board') {
    for (const x0 of [-260, 1060]) {
      svg('rect', { x: x0, y: 150, width: 400, height: 440, fill: '#7a5636' }, bg);
      for (let row = 0; row < 4; row++) {
        svg('rect', { x: x0 + 12, y: 164 + row * 106, width: 376, height: 92, fill: '#573b24' }, bg);
        let x = x0 + 18;
        let i = row * 5 + (x0 > 0 ? 3 : 0);
        while (x < x0 + 370) {
          const w = 13 + ((i * 7) % 12);
          const h = 60 + ((i * 13) % 26);
          svg('rect', { x, y: 254 + row * 106 - h, width: w, height: h, rx: 1.5, fill: ['#a84b3c', '#2f6173', '#c79a45', '#5e6d47', '#7d4a63', '#d8cfb8', '#3e4a66'][i % 7] }, bg);
          x += w + 2;
          i++;
        }
      }
    }
  }

  // The door, on the left.
  const doorG = svg('g', {}, root);
  const doorX = kind === 'board' ? 150 : 322;
  svg('rect', { x: doorX - 10, y: 300, width: 128, height: 290, fill: '#6e4727' }, doorG);
  svg('rect', { x: doorX, y: 310, width: 108, height: 280, fill: '#fff3cf' }, doorG);
  const leaf = svg('g', { class: 'tz-leaf' }, doorG);
  svg('rect', { x: doorX, y: 310, width: 108, height: 280, fill: `url(#${id}d)` }, leaf);
  svg('path', { d: `M ${doorX + 14} 326 h 80 v 104 h -80 Z M ${doorX + 14} 448 h 80 v 124 h -80 Z`, fill: 'none', stroke: 'rgba(60,34,14,0.4)', 'stroke-width': 3 }, leaf);
  svg('circle', { cx: doorX + 94, cy: 440, r: 6, fill: '#d9bb68' }, leaf);
  leaf.style.transformOrigin = `${doorX}px 450px`;

  // The one-way mirror: dark glass, and the rater behind it when the light is on.
  let mirrorLight = null;
  if (kind === 'sim') {
    const m = svg('g', {}, root);
    const mx = child ? 742 : 736;
    svg('rect', { x: mx - 9, y: 296, width: 168, height: 152, rx: 4, fill: '#6b5038' }, m);
    svg('rect', { x: mx, y: 305, width: 150, height: 134, fill: `url(#${id}g)` }, m);
    mirrorLight = svg('g', { class: 'tz-mirror-light' }, m);
    svg('rect', { x: mx, y: 305, width: 150, height: 134, fill: '#ffe1a0' }, mirrorLight);
    svg('path', { d: `M ${mx + 26} 439 C ${mx + 26} 400 ${mx + 48} 392 ${mx + 62} 388 L ${mx + 62} 376 C ${mx + 46} 364 ${mx + 48} 330 ${mx + 75} 330 C ${mx + 102} 330 ${mx + 104} 364 ${mx + 88} 376 L ${mx + 88} 388 C ${mx + 102} 392 ${mx + 124} 400 ${mx + 124} 439 Z`, fill: '#4b3a33' }, mirrorLight);
    svg('path', { d: `M ${mx + 80} 404 l 40 -8 l 6 34 l -40 8 Z`, fill: '#f7f1e2', stroke: '#8a6b45', 'stroke-width': 3 }, mirrorLight);
    svg('path', { d: `M ${mx + 12} 420 L ${mx + 70} 312 M ${mx + 30} 428 L ${mx + 92} 312`, stroke: '#ffffff', 'stroke-width': 5, opacity: 0.18 }, m);
  } else if (kind === 'talk') {
    // A framed certificate and a plant instead of the mirror.
    svg('rect', { x: 752, y: 316, width: 112, height: 84, fill: '#7b5835' }, root);
    svg('rect', { x: 760, y: 324, width: 96, height: 68, fill: '#faf6ea' }, root);
    svg('path', { d: 'M 776 342 h 64 M 784 354 h 48 M 780 366 h 34', stroke: '#b6a98a', 'stroke-width': 3 }, root);
    svg('circle', { cx: 836, cy: 374, r: 8, fill: '#c25b45' }, root);
    const p = svg('g', {}, root);
    svg('path', { d: 'M 832 590 l -8 -44 h 56 l -8 44 Z', fill: '#c98a5d' }, p);
    for (const [r, l] of [[-38, 78], [-16, 100], [6, 108], [26, 92], [46, 70]]) svg('path', { d: `M 852 548 C 838 ${548 - l * 0.6} 846 ${548 - l} 852 ${548 - l} C 860 ${548 - l} 866 ${548 - l * 0.6} 852 548 Z`, fill: '#5d8a5a', stroke: '#47704a', 'stroke-width': 2, transform: `rotate(${r} 852 548)` }, p);
  } else {
    // The hills around the hospital, through a wide window.
    svg('rect', { x: 372, y: 268, width: 456, height: 176, rx: 4, fill: '#7a5a3b' }, root);
    svg('rect', { x: 382, y: 278, width: 436, height: 156, fill: `url(#${id}s)` }, root);
    svg('path', { d: 'M 382 396 C 440 352 500 356 556 384 C 620 346 700 344 818 380 L 818 434 L 382 434 Z', fill: '#8fa678' }, root);
    svg('path', { d: 'M 382 416 C 460 392 560 398 640 412 C 710 396 770 398 818 408 L 818 434 L 382 434 Z', fill: '#6f8a5c' }, root);
    for (const [x, y, w, h] of [[430, 378, 20, 16], [452, 370, 16, 22], [664, 366, 24, 16], [690, 360, 18, 22], [712, 368, 22, 14]]) svg('rect', { x, y, width: w, height: h, fill: '#f3e6c8' }, root);
    svg('path', { d: 'M 527 278 V 434 M 673 278 V 434', stroke: '#7a5a3b', 'stroke-width': 8 }, root);
  }

  // The wall clock.
  const clockG = svg('g', {}, root);
  const cx = kind === 'board' ? 886 : 482;
  const cy = kind === 'board' ? 330 : 342;
  svg('circle', { cx, cy, r: 33, fill: '#fbf8f0', stroke: '#51606b', 'stroke-width': 6 }, clockG);
  const pie = svg('path', { d: '', fill: '#e2a33d', opacity: 0.55 }, clockG);
  for (let i = 0; i < 12; i++) svg('path', { d: `M ${cx} ${cy - 27} v 5`, stroke: '#51606b', 'stroke-width': 2.5, transform: `rotate(${i * 30} ${cx} ${cy})` }, clockG);
  const hand = svg('path', { d: `M ${cx} ${cy} V ${cy - 23}`, stroke: '#c43d31', 'stroke-width': 4, 'stroke-linecap': 'round' }, clockG);
  svg('circle', { cx, cy, r: 4, fill: '#51606b' }, clockG);

  let childG = null;
  if (child) {
    childG = svg('g', { class: 'tz-child', tabindex: 0, role: 'button' }, root);
    svg('rect', { x: 760, y: 450, width: 130, height: 156, fill: 'transparent' }, childG);
    svg('ellipse', { cx: 826, cy: 540, rx: 74, ry: 78, class: 'tz-child-ring' }, childG);
    drawChild(childG);
  }

  const behind = svg('g', {}, root);
  const table = svg('g', {}, root);
  const wide = kind === 'board' ? 250 : 0;
  svg('path', { d: `M ${232 - wide * 0.7} ${TABLE_Y - 14} L ${968 + wide * 0.7} ${TABLE_Y - 14} L ${1040 + wide} 700 L ${160 - wide} 700 Z`, fill: `url(#${id}t)` }, table);
  svg('path', { d: `M ${232 - wide * 0.7} ${TABLE_Y - 14} L ${968 + wide * 0.7} ${TABLE_Y - 14}`, stroke: '#d9ab78', 'stroke-width': 3 }, table);
  if (props) drawProps(props, table);
  if (kind === 'board') for (const x of [418, 600, 782]) svg('path', { d: `M ${x - 34} 664 L ${x + 30} 664 L ${x + 36} 690 L ${x - 40} 690 Z`, fill: '#fbf8ef', stroke: '#d6ccb4', 'stroke-width': 2 }, table);
  const front = svg('g', {}, root);
  const cold = svg('rect', { x: -1600, y: -600, width: 4400, height: 1500, fill: '#16355f', opacity: 0 }, root);
  const warm = svg('rect', { x: -1600, y: -600, width: 4400, height: 1500, fill: '#ff9d3c', opacity: 0 }, root);
  cold.style.pointerEvents = 'none';
  warm.style.pointerEvents = 'none';

  const state = { light: 0, lightGoal: 0, zoom: 1, zoomGoal: 1, w: 0, h: 0 };
  function camera() {
    const box = root.parentElement;
    if (!box) return;
    const bw = box.clientWidth || 1;
    const bh = box.clientHeight || 1;
    const a = bw / bh;
    const [minW, minH] = kind === 'board' ? [640, 420] : [590, 490];
    const w = Math.max(minH * a, minW) / state.zoom;
    const h = w / a;
    root.setAttribute('viewBox', `${(600 - w / 2).toFixed(1)} ${(697 - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  }

  animate(root, (dt) => {
    const k = 1 - Math.exp(-dt * 2.6);
    state.light = lerp(state.light, state.lightGoal, k);
    state.zoom = lerp(state.zoom, state.zoomGoal, k);
    cold.setAttribute('opacity', (Math.max(0, -state.light) * 0.3).toFixed(3));
    warm.setAttribute('opacity', (Math.max(0, state.light) * 0.16).toFixed(3));
    camera();
    for (const p of people) p.update(dt);
  });

  const api = {
    node: root,
    child: childG,
    camera,
    add(person, place = {}) {
      people.push(person);
      behind.append(person.back);
      front.append(person.front);
      person.move({ x: 600, y: TABLE_Y, scale: 1.12, fade: 1, ...place }, true);
      return person;
    },
    remove(person) {
      person.back.remove();
      person.front.remove();
      people.splice(people.indexOf(person), 1);
    },
    /** Stand up, walk to the door and go out (about two seconds). */
    async leave(person) {
      behind.append(person.front);
      person.setMood('neutral', { arms: 'down' });
      person.move({ y: TABLE_Y - 66, speed: 5 });
      await wait(450);
      api.door(true);
      person.move({ x: doorX + 54, y: TABLE_Y - 40, scale: 0.98, speed: 2.6 });
      await wait(850);
      person.move({ fade: 0, speed: 8 });
      await wait(380);
      api.remove(person);
      api.door(false);
    },
    async enter(person, place = {}) {
      api.door(true);
      people.push(person);
      behind.append(person.back, person.front);
      person.setMood('neutral', { arms: 'down', instant: true });
      person.move({ x: doorX + 54, y: TABLE_Y - 40, scale: 0.98, fade: 0 }, true);
      person.move({ fade: 1, speed: 7 });
      await wait(250);
      person.move({ x: 600, y: TABLE_Y - 66, scale: 1.12, speed: 3 });
      await wait(900);
      api.door(false);
      front.append(person.front);
      person.move({ x: 600, y: TABLE_Y, scale: 1.12, speed: 6, ...place });
      person.setMood('neutral');
      await wait(420);
    },
    light(v) {
      state.lightGoal = v;
    },
    mirror(on) {
      mirrorLight?.classList.toggle('on', on);
    },
    door(open) {
      leaf.classList.toggle('open', open);
    },
    /** `share`: how much of the ten minutes is left, 1..0. */
    clock(share) {
      const angle = (1 - share) * 60;
      hand.setAttribute('transform', `rotate(${angle.toFixed(1)} ${cx} ${cy})`);
      const a1 = (60 * Math.PI) / 180;
      const a0 = (angle * Math.PI) / 180;
      const pt = (a) => `${(cx + Math.sin(a) * 25).toFixed(1)} ${(cy - Math.cos(a) * 25).toFixed(1)}`;
      pie.setAttribute('d', share > 0.001 ? `M ${cx} ${cy} L ${pt(a0)} A 25 25 0 0 1 ${pt(a1)} Z` : '');
    },
    zoom(v) {
      state.zoomGoal = v;
    },
  };
  api.clock(1);
  return api;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- The corridor ----------

const GAP = 400;
const DOOR_W = 158;
const FLOOR = 566;
const doorAt = (k) => -k * GAP; // door 1 on the right, like the reading direction

/** Another candidate, from behind, waiting in front of a door. */
function drawBack(g, { hair, long, shirt, pants, bag }) {
  svg('ellipse', { cx: 0, cy: 74, rx: 46, ry: 8, fill: 'rgba(0,0,0,0.2)' }, g);
  svg('path', { d: 'M -20 -56 L -18 70 M 20 -56 L 18 70', stroke: pants, 'stroke-width': 28, 'stroke-linecap': 'round' }, g);
  svg('path', { d: 'M -12 -206 C -40 -202 -46 -184 -44 -150 L -38 -48 L 38 -48 L 44 -150 C 46 -184 40 -202 12 -206 Z', fill: shirt }, g);
  svg('path', { d: 'M -42 -176 L -50 -92 M 42 -176 L 50 -92', stroke: shirt, 'stroke-width': 20, 'stroke-linecap': 'round' }, g);
  svg('circle', { cx: -50, cy: -78, r: 9, fill: '#d6a27d' }, g);
  svg('circle', { cx: 50, cy: -78, r: 9, fill: '#d6a27d' }, g);
  if (bag) svg('rect', { x: -28, y: -188, width: 56, height: 84, rx: 16, fill: bag }, g);
  svg('rect', { x: -11, y: -222, width: 22, height: 22, fill: '#c89471' }, g);
  svg('ellipse', { cx: 0, cy: -244, rx: 27, ry: 31, fill: hair }, g);
  if (long) svg('path', { d: 'M -27 -246 C -32 -206 -26 -186 -18 -180 L 18 -180 C 26 -186 32 -206 27 -246 Z', fill: hair }, g);
}

const OTHERS = [
  { hair: '#2d211b', shirt: '#6d8fa8', pants: '#31404f', bag: '#c0573f' },
  { hair: '#74452b', long: true, shirt: '#d9b45c', pants: '#46566b' },
  { hair: '#1f1a18', long: true, shirt: '#a2576b', pants: '#2e3644', bag: '#40526b' },
  { hair: '#a5743f', shirt: '#5f8a6d', pants: '#5a4a3c' },
  { hair: '#3a2a22', shirt: '#e8e2d5', pants: '#3a4a5e', bag: '#4a6d58' },
];

/** The corridor. `go(k)` walks to door k (0..5); `state(k, 'now' | 'done' | 'wait')`; `ring()` shakes the bells. */
export function createCorridor() {
  const id = `tzc${++uid}`;
  const root = svg('svg', { class: 'tz-corridor-svg', preserveAspectRatio: 'xMidYMax slice' });
  const defs = svg('defs', {}, root);
  gradient(defs, `${id}w`, [[0, '#f6eddb'], [0.7, '#eadcc1'], [1, '#d9c6a4']]);
  gradient(defs, `${id}f`, [[0, '#a59c8f'], [1, '#6f6a63']]);
  gradient(defs, `${id}d`, [[0, '#a87248'], [1, '#8a5833']]);
  gradient(defs, `${id}l`, [[0, '#fff7dc', 0.85], [1, '#fff7dc', 0]]);
  const x0 = -5 * GAP - 1200;
  const width = 5 * GAP + 2400;
  svg('rect', { x: x0, y: -500, width, height: FLOOR + 500, fill: `url(#${id}w)` }, root);
  svg('rect', { x: x0, y: 400, width, height: 12, fill: '#2f6173' }, root);
  svg('rect', { x: x0, y: 412, width, height: FLOOR - 412, fill: '#d8c6a3', opacity: 0.55 }, root);
  svg('rect', { x: x0, y: FLOOR, width, height: 300, fill: `url(#${id}f)` }, root);
  svg('rect', { x: x0, y: FLOOR - 8, width, height: 10, fill: '#8b6a49' }, root);
  const doors = [];
  const bells = [];
  for (let k = 0; k < 6; k++) {
    const x = doorAt(k);
    // A ceiling light and its shine on the wall and the floor.
    svg('path', { d: `M ${x - 60} 170 L ${x + 60} 170 L ${x + 170} 420 L ${x - 170} 420 Z`, fill: `url(#${id}l)`, opacity: 0.6 }, root);
    svg('rect', { x: x - 70, y: 158, width: 140, height: 12, rx: 4, fill: '#fffbe9' }, root);
    svg('ellipse', { cx: x, cy: 640, rx: 120, ry: 22, fill: '#ffffff', opacity: 0.12 }, root);
    // The wall between two doors: a floor sign, a notice, chairs.
    const mid = x - GAP / 2;
    if (k === 0 || k === 3) {
      svg('rect', { x: mid - 52, y: 262, width: 104, height: 48, rx: 6, fill: '#2f6173' }, root);
      const t = svg('text', { x: mid, y: 295, 'text-anchor': 'middle', class: 'tz-sign' }, root);
      t.textContent = 'קומה 4';
    } else if (k < 5) {
      svg('rect', { x: mid - 44, y: 250, width: 88, height: 104, fill: '#8b6a49' }, root);
      svg('rect', { x: mid - 38, y: 256, width: 76, height: 92, fill: ['#e9f0ec', '#f6e8d5', '#e6e9f3'][k % 3] }, root);
      svg('path', { d: `M ${mid} 274 c -16 -16 -32 6 0 26 c 32 -20 16 -42 0 -26 M ${mid - 24} 318 h 48 M ${mid - 18} 330 h 36`, fill: 'none', stroke: ['#c1624d', '#2f6173', '#7d5b86'][k % 3], 'stroke-width': 4 }, root);
    }
    if (k < 5) for (const dx of [-46, 6]) {
      svg('path', { d: `M ${mid + dx} 452 h 40 v 42 h -40 Z`, fill: '#4e7d86' }, root);
      svg('path', { d: `M ${mid + dx - 3} 500 h 46 M ${mid + dx + 2} 504 v 58 M ${mid + dx + 38} 504 v 58`, stroke: '#3d5d64', 'stroke-width': 7, fill: 'none' }, root);
    }
    const g = svg('g', { class: 'tz-door' }, root);
    svg('rect', { x: x - DOOR_W / 2 - 11, y: 244, width: DOOR_W + 22, height: FLOOR - 244, fill: '#6e4727' }, g);
    svg('rect', { x: x - DOOR_W / 2, y: 255, width: DOOR_W, height: FLOOR - 255, fill: '#ffefc4' }, g);
    const leaf = svg('g', { class: 'tz-leaf' }, g);
    leaf.style.transformOrigin = `${x + DOOR_W / 2}px 400px`;
    svg('rect', { x: x - DOOR_W / 2, y: 255, width: DOOR_W, height: FLOOR - 255, fill: `url(#${id}d)` }, leaf);
    svg('path', { d: `M ${x - 62} 462 h 124 v 88 h -124 Z`, fill: 'none', stroke: 'rgba(60,34,14,0.4)', 'stroke-width': 3 }, leaf);
    svg('circle', { cx: x - 64, cy: 440, r: 7, fill: '#d9bb68' }, leaf);
    // The scenario sheet on the door.
    svg('path', { d: `M ${x - 36} 322 h 72 v 96 h -72 Z`, fill: '#fdfaf0', stroke: '#d8ceb6', 'stroke-width': 2 }, leaf);
    svg('path', { d: `M ${x - 24} 340 h 48 M ${x - 24} 354 h 40 M ${x - 24} 368 h 46 M ${x - 24} 382 h 30`, stroke: '#a49a83', 'stroke-width': 3 }, leaf);
    svg('circle', { cx: x, cy: 325, r: 5, fill: '#d2493c' }, leaf);
    svg('circle', { cx: x, cy: 288, r: 21, fill: '#2f6173' }, leaf);
    const n = svg('text', { x, y: 297, 'text-anchor': 'middle', class: 'tz-door-n' }, leaf);
    n.textContent = String(k + 1);
    const lamp = svg('g', { class: 'tz-lamp' }, g);
    svg('rect', { x: x - 26, y: 214, width: 52, height: 20, rx: 10 }, lamp);
    const bell = svg('g', { class: 'tz-bell' }, root);
    bell.style.transformOrigin = `${x + 118}px 236px`;
    svg('circle', { cx: x + 118, cy: 240, r: 19, fill: '#c0483a', stroke: '#8e2f25', 'stroke-width': 3 }, bell);
    svg('circle', { cx: x + 118, cy: 240, r: 6, fill: '#f0c9a0' }, bell);
    svg('path', { d: `M ${x + 118} 262 v 10 M ${x + 110} 274 h 16`, stroke: '#5a4030', 'stroke-width': 5 }, bell);
    bells.push(bell);
    doors.push({ g, leaf, x });
  }
  const othersG = svg('g', {}, root);
  const cam = { x: 200, goal: 200, zoom: 1, zoomGoal: 1 };

  animate(root, (dt) => {
    const k = 1 - Math.exp(-dt * 2.4);
    cam.x = lerp(cam.x, cam.goal, k);
    cam.zoom = lerp(cam.zoom, cam.zoomGoal, k);
    const box = root.parentElement;
    if (!box) return;
    const a = (box.clientWidth || 1) / (box.clientHeight || 1);
    const w = Math.max(560 * a, 400) / cam.zoom;
    const h = w / a;
    // Zooming goes towards the door, not towards the floor.
    const bottom = lerp(700, 610, Math.min(1, Math.max(0, cam.zoom - 1) * 1.6));
    root.setAttribute('viewBox', `${(cam.x - w / 2).toFixed(1)} ${(bottom - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  });

  return {
    node: root,
    doors,
    go(k, jump = false) {
      cam.goal = doorAt(k);
      cam.zoomGoal = 1;
      if (jump) cam.x = cam.goal;
      // Everybody moves one door on; mine is free.
      othersG.innerHTML = '';
      for (let j = 0, i = 0; j < 6; j++) {
        if (j === k) continue;
        const g = svg('g', { transform: `translate(${doorAt(j) + (i % 2 ? 16 : -14)} 590) scale(1.06)`, class: 'tz-other' }, othersG);
        g.style.animationDelay = `${i * 0.3}s`;
        drawBack(svg('g', {}, g), OTHERS[(i + k) % OTHERS.length]);
        i++;
      }
    },
    state(k, value) {
      doors[k].g.setAttribute('class', `tz-door ${value}`);
    },
    open(k, on) {
      doors[k].leaf.classList.toggle('open', on);
    },
    zoom(v) {
      cam.zoomGoal = v;
    },
    ring() {
      for (const b of bells) {
        b.classList.remove('ring');
        void b.getBoundingClientRect();
        b.classList.add('ring');
      }
      setTimeout(() => (othersG.innerHTML = ''), 900); // the others go in as well
    },
  };
}

export { createPerson };
