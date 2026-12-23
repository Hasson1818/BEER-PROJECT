import { THREE, mountView, buildYard, moveCamera } from './view3d.js';
import { createJeep, createWheel, WHEEL, NUTS } from './jeep.js';
import { mate, staff, kneel, SIGNS, above } from './people3d.js';
import { screen, el, introCard, pick, go, choiceButton, numberKeys, expose, wait, shuffle, clamp, stageCard, T, fx } from './kit.js';
import { tone, noise } from '../../pilot-path/shared/fx.js';

// The wheel change, the heart of the stage. The account (March 2025): groups of three or four, four rounds. Round 1: nobody
// talks. Rounds 2 and 3: only one talks and commands. Round 4: everybody may talk. The wrong command, the times and the
// scores are the game's own, and the order of the work is an ordinary civilian one (a car guide, 29.11.2021), because the page
// they hand out was never published.

const X = WHEEL.rx; // we work on the rear wheel on the near side
const Z = WHEEL.z;
const CAMS = {
  work: { pos: [-0.75, 1.55, 4.75], look: [-1.12, 0.72, 0.9] },
  close: { pos: [-1.18, 0.78, 2.5], look: [-1.3, 0.5, 0.8] },
  chock: { pos: [3.9, 0.95, -3.6], look: [1.25, 0.4, -0.8] },
  sand: { pos: [-0.62, 1.15, 2.95], look: [-0.62, 0.0, 1.95] },
  team: { pos: [-0.6, 1.75, 5.9], look: [-0.95, 0.92, 0.9] },
};
// 1 opposite 4, 3 opposite 6, 5 opposite 2: each nut is followed by the one across from it.
const opposite = (i) => (i + NUTS / 2) % NUTS;

export const ORDER = ['לחסום גלגל נגדי', 'לשחרר אומים, על הקרקע', 'להרים בג׳ק', 'להוציא אומים ולשמור', 'להחליף גלגל', 'להדק ביד, בהצלבה', 'להוריד', 'להדק עד הסוף, בהצלבה'];

const TOOLS = {
  chock: { icon: '🔺', name: 'סד עצירה' },
  wrench: { icon: '✚', name: 'מפתח גלגלים' },
  jack: { icon: '⬆', name: 'ג׳ק' },
  hat: { icon: '👒', name: 'כובע' },
};

/** Everything that moves around the wheel. All the actions return promises. */
function createWorkshop(view, team) {
  const { scene } = view;
  buildYard(scene);
  const jeep = createJeep({ paint: '#b9a06c' });
  scene.add(jeep.group);
  const mat = jeep.mat;
  const add = (geometry, material, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // The hub behind the wheel, with its studs.
  const hub = new THREE.Group();
  const drum = add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24), mat.frame, 0, 0, -0.02, hub);
  drum.rotation.x = Math.PI / 2;
  for (let i = 0; i < NUTS; i++) {
    const a = Math.PI / 2 - (i / NUTS) * Math.PI * 2;
    const stud = add(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 8), mat.steel, Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.06, hub);
    stud.rotation.x = Math.PI / 2;
  }
  hub.position.set(X, WHEEL.r, Z);
  scene.add(hub);

  // The tarp with the tools.
  const tarp = add(new THREE.BoxGeometry(2.3, 0.012, 0.85), new THREE.MeshStandardMaterial({ color: '#4d5a4a', roughness: 0.95 }), -1.95, 0.008, 2.28);
  tarp.castShadow = false;
  const chocks = new THREE.Group();
  const wedge = new THREE.Shape();
  wedge.moveTo(0, 0);
  wedge.lineTo(0.27, 0);
  wedge.lineTo(0.03, 0.2);
  wedge.closePath();
  const yellow = new THREE.MeshStandardMaterial({ color: '#e8b423', roughness: 0.7 });
  const wedgeGeo = new THREE.ExtrudeGeometry(wedge, { depth: 0.2, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
  add(wedgeGeo, yellow, 0, 0, -0.1, chocks);
  scene.add(chocks);
  const wrench = new THREE.Group();
  for (const turn of [0, Math.PI / 2]) {
    const arm = add(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 10), mat.steel, 0, 0, 0, wrench);
    arm.rotation.z = turn;
    for (const s of [-1, 1]) {
      const socket = add(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 12), mat.steel, turn ? s * 0.26 : 0, turn ? 0 : s * 0.26, 0, wrench);
      socket.rotation.z = turn;
    }
  }
  const nose = add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), mat.steel, 0, 0, -0.05, wrench);
  nose.rotation.x = Math.PI / 2;
  scene.add(wrench);
  const jack = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#b8392c', roughness: 0.55, metalness: 0.2 });
  add(new THREE.BoxGeometry(0.2, 0.04, 0.17), red, 0, 0.02, 0, jack);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 16), red, 0, 0.16, 0, jack);
  const piston = add(new THREE.CylinderGeometry(0.032, 0.032, 0.3, 14), mat.steel, 0, 0.2, 0, jack);
  const pad = add(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 14), mat.steel, 0, 0.36, 0, jack);
  const handle = new THREE.Group();
  const rod = add(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), mat.steel, 0, 0.35, 0, handle);
  rod.castShadow = true;
  handle.position.set(0, 0.08, 0.07);
  jack.add(handle);
  scene.add(jack);
  const hat = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: '#6c7347', roughness: 0.95, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(0.115, 0.1, 0.1, 20, 1, true), cloth, 0, 0.05, 0, hat);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 20), cloth, 0, 0.01, 0, hat);
  const brim = add(new THREE.RingGeometry(0.11, 0.19, 24), cloth, 0, 0.1, 0, hat);
  brim.rotation.x = -Math.PI / 2;
  scene.add(hat);

  // The spare wheel has a painted mark, so the two wheels are easy to tell apart.
  const spare = createWheel(mat);
  const mark = add(new THREE.TorusGeometry(WHEEL.r * 0.76, 0.014, 6, 40), new THREE.MeshStandardMaterial({ color: '#f2c94c', roughness: 0.7 }), 0, 0, WHEEL.w / 2 + 0.002, spare);
  mark.castShadow = false;
  for (const nut of spare.userData.nuts) nut.visible = false;
  scene.add(spare);

  // ---------- The team ----------
  const [quiet, steady, sloppy] = [team.quiet, team.steady, team.sloppy].map((m) => mate(m.key, m.name));
  const boss = staff('מגבש');
  for (const p of [quiet, steady, sloppy, boss]) view.crowd.add(p);

  const home = {
    chock: [-2.85, 0.012, 2.2],
    wrench: [-2.3, 0.05, 2.3],
    jack: [-1.75, 0.012, 2.25],
    hat: [-1.2, 0.012, 2.3],
    spare: [0.35, WHEEL.r, 1.75],
  };
  let lifted = 0;
  let old = jeep.wheels.rl;
  let nuts = old.userData.nuts;
  let mounted = old; // the wheel that is on the hub now

  function setLift(k) {
    lifted = k;
    jeep.chassis.rotation.set(-0.05 * k, 0, -0.04 * k);
    jeep.chassis.position.y = 0.092 * k;
    hub.position.y = WHEEL.r + 0.17 * k;
    if (mounted) mounted.position.y = hub.position.y;
    piston.position.y = 0.2 + 0.16 * k;
    pad.position.y = 0.36 + 0.16 * k;
  }

  /** Back to the start of a round: on the ground (or not), with the old wheel on. */
  function reset({ lift = 0, nutsOn = true, loose = false, chocked = false, wheel = 'old' } = {}) {
    mounted = wheel === 'old' ? old : wheel === 'spare' ? spare : null;
    const other = mounted === old ? spare : old;
    nuts = (mounted ?? old).userData.nuts;
    for (const w of [old, spare]) {
      w.rotation.set(0, 0, 0);
      for (const n of w.userData.nuts) {
        n.visible = nutsOn && w === mounted;
        n.position.copy(n.userData.home);
        n.rotation.set(Math.PI / 2, 0, 0);
        n.material.color.set('#e3e6ea');
        n.material.emissive.set('#000000');
        n.userData.loose = loose;
      }
    }
    if (mounted) mounted.position.set(X, WHEEL.r, Z);
    other.position.set(...home.spare);
    other.rotation.set(-0.06, 0.25, 0);
    setLift(lift);
    if (chocked) chocks.position.set(1.3 + 0.4, 0, -Z);
    else chocks.position.set(...home.chock);
    chocks.rotation.y = 0;
    wrench.position.set(...home.wrench);
    wrench.rotation.set(-Math.PI / 2, 0, 0.4);
    if (lift) placeJack();
    else {
      jack.position.set(...home.jack);
      handle.rotation.x = 1.25;
    }
    hat.position.set(...home.hat);
  }
  function placeJack() {
    jack.position.set(X + 0.62, 0.0, 0.52);
    handle.rotation.x = 1.05;
  }

  /** Where everybody stands at the start of a round. */
  function stations() {
    kneel(steady.place(X + 0.78, 1.5, -2.35));
    kneel(quiet.place(X - 0.85, 1.45, 2.4));
    sloppy.custom = null;
    sloppy.stop('stand').place(0.5, 1.72, -1.9);
    boss.custom = null;
    boss.stop('clipboard').place(2.0, 1.9, -1.7);
  }

  const v = new THREE.Vector3();
  const nutWorld = (i) => {
    const n = nuts[i];
    n.parent.updateWorldMatrix(true, false);
    return n.getWorldPosition(new THREE.Vector3());
  };
  /** A point beside the nut, further from the hub, so the number doesn't hide it. */
  const nutLabel = (i) => {
    const a = Math.PI / 2 - (i / NUTS) * Math.PI * 2;
    return v.set(X + Math.cos(a) * 0.232, hub.position.y + Math.sin(a) * 0.232, Z + 0.1);
  };
  const move = (obj, to, seconds, arc = 0) => {
    const from = obj.position.clone();
    const target = new THREE.Vector3(...to);
    return view.tween(seconds, (k) => {
      obj.position.lerpVectors(from, target, k);
      obj.position.y += Math.sin(k * Math.PI) * arc;
    });
  };

  const act = {
    /** The camera goes around the car to see the block under the opposite front wheel. */
    async chock() {
      chocks.position.set(2.7, 0, -Z);
      await moveCamera(view, CAMS.chock, 0.9);
      await move(chocks, [1.3 + 0.4, 0, -Z], 0.55);
      noise(0.12, { freq: 260, q: 0.8, volume: 0.22, filter: 'lowpass' });
      await view.pause(0.5);
      await moveCamera(view, view.isRest ?? CAMS.work, 0.9);
    },
    async toNut(i, seconds = 0.16) {
      const p = nutWorld(i);
      wrench.rotation.set(0, 0, 0);
      await move(wrench, [p.x, p.y, p.z + 0.09], seconds);
    },
    /** Half a turn for every nut, the car on the ground. In the air the whole wheel turns with the wrench. */
    async crack() {
      for (let k = 0; k < NUTS / 2; k++) {
        for (const i of [k, opposite(k)]) {
          await act.toNut(i);
          tone(190 + k * 12, 0.09, { type: 'square', volume: 0.05 });
          await view.tween(0.2, (t) => {
            wrench.rotation.z = t * 1.2;
            nuts[i].rotation.y = -t * 1.2;
          });
          nuts[i].userData.loose = true;
        }
      }
      await move(wrench, home.wrench, 0.35, 0.3);
      wrench.rotation.set(-Math.PI / 2, 0, 0.4);
    },
    async spin() {
      await act.toNut(0, 0.4);
      for (let k = 0; k < 2; k++) {
        noise(0.5, { freq: 420, q: 1.4, volume: 0.1 });
        const r0 = mounted.rotation.z;
        await view.tween(0.75, (t) => {
          mounted.rotation.z = r0 + t * 1.35;
          const p = nutWorld(0);
          wrench.position.set(p.x, p.y, p.z + 0.09);
          wrench.rotation.z = t * 1.35;
        });
      }
      await view.pause(0.4);
      await move(wrench, home.wrench, 0.35, 0.3);
      wrench.rotation.set(-Math.PI / 2, 0, 0.4);
      const r1 = mounted.rotation.z;
      await view.tween(0.3, (t) => (mounted.rotation.z = r1 * (1 - t)));
    },
    async lift() {
      const h0 = handle.rotation.x;
      await move(jack, [X + 0.62, 0, 0.52], 0.6, 0.15);
      await view.tween(1.5, (k, raw) => {
        handle.rotation.x = h0 + (1.05 - h0) * Math.min(1, raw * 4) + Math.sin(raw * 26) * 0.22;
        setLift(k);
      });
      noise(0.2, { freq: 200, q: 0.8, volume: 0.12, filter: 'lowpass' });
    },
    async lower() {
      await view.tween(1.0, (k) => setLift(1 - k));
      noise(0.25, { freq: 160, q: 0.8, volume: 0.25, filter: 'lowpass' });
      await move(jack, home.jack, 0.4, 0.1);
    },
    /** where: 'hat' | 'sand'. */
    async nutsOut(where) {
      const jobs = nuts.map(async (nut, i) => {
        await view.pause(0.05 + i * 0.12);
        const from = nut.position.clone();
        await view.tween(0.22, (k) => {
          nut.position.set(from.x, from.y, from.z + 0.2 * k);
          nut.rotation.y = -k * 12;
        });
        const start = nut.position.clone();
        const spotAt = where === 'hat' ? [home.hat[0] + Math.cos(i) * 0.04, 0.05, home.hat[2] + Math.sin(i) * 0.04] : [-1.0 + (i % 3) * 0.13, 0.02, 1.72 + Math.floor(i / 3) * 0.12];
        const end = nut.parent.worldToLocal(v.set(...spotAt)).clone();
        await view.tween(0.36, (k) => {
          nut.position.lerpVectors(start, end, k);
          nut.position.y += Math.sin(k * Math.PI) * 0.25;
        });
        tone(900 + i * 60, 0.05, { type: 'triangle', volume: 0.05 });
      });
      await Promise.all(jobs);
    },
    async wheelOff() {
      const w = mounted;
      mounted = null;
      const y = w.position.y;
      await view.tween(0.6, (k) => w.position.set(X, y, Z + 0.5 * k));
      await view.tween(0.25, (k) => (w.position.y = y + (WHEEL.r - y) * k));
      noise(0.15, { freq: 140, q: 0.8, volume: 0.25, filter: 'lowpass' });
      // The nuts that lie in the hat stay where they are: only the wheel rolls away.
      for (const n of w.userData.nuts) n.visible = false;
      await view.tween(0.9, (k) => {
        w.position.x = X - 1.75 * k;
        w.position.z = Z + 0.5 + 0.25 * k;
        w.rotation.z = (1.75 * k) / WHEEL.r;
      });
    },
    async wheelOn() {
      const w = spare;
      w.rotation.set(0, 0, 0);
      const from = w.position.clone();
      const d = from.x - X;
      await view.tween(1.0, (k) => {
        w.position.set(from.x - d * k, WHEEL.r, from.z + (Z + 0.5 - from.z) * k);
        w.rotation.z = (d * k) / WHEEL.r;
      });
      w.rotation.z = 0;
      const y = hub.position.y;
      await view.tween(0.35, (k) => (w.position.y = WHEEL.r + (y - WHEEL.r) * k));
      await view.tween(0.45, (k) => (w.position.z = Z + 0.5 * (1 - k)));
      noise(0.12, { freq: 320, q: 0.8, volume: 0.2, filter: 'lowpass' });
      mounted = w;
      nuts = w.userData.nuts;
    },
    async handTight(count = NUTS) {
      for (let k = 0; k < NUTS / 2; k++) {
        for (const i of [k, opposite(k)]) {
          if (i >= count) continue;
          const n = nuts[i];
          n.visible = true;
          await view.tween(0.16, (t) => {
            n.position.copy(n.userData.home);
            n.position.z += 0.16 * (1 - t);
            n.rotation.y = t * 8;
          });
          tone(520 + i * 30, 0.04, { type: 'triangle', volume: 0.05 });
        }
      }
    },
    /** One nut with the wrench, to the end. */
    async tighten(i) {
      await act.toNut(i, 0.12);
      tone(160, 0.12, { type: 'square', volume: 0.06, slide: 240 });
      await view.tween(0.22, (t) => {
        wrench.rotation.z = -t * 1.3;
        nuts[i].rotation.y = t * 1.3;
      });
      nuts[i].material.color.set('#7fd18b');
      nuts[i].material.emissive.set('#1f7a3a');
    },
  };

  return { jeep, act, reset, stations, nutWorld, nutLabel, people: { quiet, steady, sloppy, boss }, tools: { chock: chocks, wrench, jack, hat }, spare, get lifted() { return lifted; }, get nuts() { return nuts; }, home };
}

/**
 * The whole exercise. `knows`: the player studied the vehicle sheet (the order of the work stays on the screen).
 * Resolves to { talked, wrongTools, round2: 'point'|'alone'|'obey', nuts: 'hat'|'sand', commands: {...}, split, cross, seconds, story }.
 */
export function wheelChange(game, { team, knows }) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום א׳ · ערב · צוות של ארבעה', title: 'החלפת גלגל' });
    await introCard(ui.card, {
      eyebrow: 'הלב של הגיבוש · החלפת גלגל',
      title: 'ארבעה סיבובים, ארבעה חוקי דיבור',
      lines: [
        'עדות, מרץ 2025: קבוצות של 3–4 מחליפות גלגל ארבע פעמים. בפעם הראשונה אסור לדבר. בשנייה ובשלישית רק אחד מדבר ומפקד. ברביעית כולם יכולים לדבר.',
        'בכל סיבוב כאן יש שתיים או שלוש פעולות. לא בודקים כוח. בודקים סדר, ואיך עובדים יחד.',
        knows ? 'למדת את דף הרכב, אז סדר הפעולות יופיע לך על המסך.' : 'לא למדת את דף הרכב, אז סדר הפעולות לא יופיע. צריך לחשוב.',
      ],
      keys: [{ keys: ['1', '2', '3', '4'], text: 'בחירה (או לחיצה על כפתור, ובסוף על האומים עצמן)' }],
      startLabel: 'ניגשים לרכב',
      note: 'סדר הפעולות הוא של רכב אזרחי רגיל (מדריך רכב, 29.11.2021), כי הדף עצמו לא פורסם. הפקודה השגויה, הזמנים והניקוד הם <b>של המשחק</b>.',
    });
    ui.show();
    const view = mountView(ui.view, { people: true, fov: 46 });
    onClose(() => {
      view.dispose();
      expose('__ny', null);
    });
    view.fitFov = (aspect) => clamp((2 * Math.atan(Math.tan(0.44) / aspect) * 180) / Math.PI, 40, 74);
    view.resize();
    view.isRest = CAMS.work;
    const shop = createWorkshop(view, team);
    expose('__nyView', view);
    const { act, people } = shop;
    const label = {};
    for (const role of ['quiet', 'steady', 'sloppy']) label[role] = view.spot({ at: above(people[role]), label: team[role].name });
    const r = { talked: 0, wrongTools: 0, round2: null, nuts: 'hat', wrongCommands: 0, everybody: false, weak: 0, split: null, cross: 0, lost: false };
    const startAll = performance.now();
    let offKeys = () => {};
    onClose(() => offKeys());

    /** A speech bubble over somebody's head for a while (or until removed). */
    const bubble = (person, text, className = '') => {
      const s = view.spot({ at: above(person, 2.22), label: text, className: `ny-bubble ${className}` });
      return s;
    };
    const says = async (person, text, seconds = Math.min(2.6, 0.9 + text.length * 0.035)) => {
      const s = bubble(person, text);
      await wait(seconds * 1000);
      s.remove();
    };
    const round = async (n, rule, kind, text) => {
      ui.rule(`סיבוב ${n}/4 · ${rule}`, kind);
      ui.steps(4, n - 1);
      ui.say(text);
      view.isRest = CAMS.work;
      await moveCamera(view, CAMS.work, n === 1 ? 0 : 0.8);
    };
    const strip = (now) => ui.strip(knows ? ORDER : null, now);
    const roundDone = async (text) => {
      fx.done();
      ui.say(text);
      await go(ui.panel, 'לסיבוב הבא ◂');
    };

    // ---------- Round 1: nobody talks ----------
    shop.reset();
    shop.stations();
    await round(1, '🤐 אסור לדבר', 'silent', 'אף אחד לא מדבר. {תסתכל|תסתכלי} מה החבר מסמן בידיים, {ותגיש|ותגישי} לו את הכלי הנכון.');
    strip(0);
    const beats = [
      { who: 'quiet', sign: 'push', hint: '✋', tool: 'chock', done: 'הסד מתחת לגלגל הנגדי. הרכב לא יזוז.', run: act.chock },
      { who: 'steady', sign: 'turn', hint: '✊', tool: 'wrench', done: 'חצי סיבוב לכל אום, כשהרכב עוד על הקרקע.', run: act.crack },
      { who: 'steady', sign: 'pump', hint: '✊', tool: 'jack', done: 'הרכב למעלה.', run: act.lift },
    ];
    let hold = Promise.resolve();
    for (const [k, beat] of beats.entries()) {
      const person = people[beat.who];
      kneel(person, SIGNS[beat.sign]);
      const sign = bubble(person, beat.hint, `ny-sign is-${beat.sign}`);
      strip(k);
      expose('__ny', { kind: 'wheel', round: 1, want: beat.tool, bad: 'talk' });
      const chosen = await new Promise((resolve) => {
        const grid = el('div', 'ny-tools');
        const buttons = Object.entries(TOOLS).map(([id, t], i) => {
          const b = choiceButton('', i, 'ny-tool');
          b.dataset.act = id;
          b.querySelector('.mt-text').append(el('span', 'ny-tool-icon', t.icon), el('span', '', t.name));
          b.addEventListener('click', () => {
            if (id === beat.tool) return resolve({ id, grid });
            r.wrongTools++;
            fx.bad();
            b.disabled = true;
            ui.say(`${team[beat.who].name} מניד בראש. לא זה.`);
          });
          grid.append(b);
          return b;
        });
        const talk = choiceButton('🗣 לשאול אותו בקול', 4, 'ny-talk');
        talk.dataset.act = 'talk';
        talk.addEventListener('click', async () => {
          r.talked++;
          fx.warning();
          talk.disabled = true;
          ui.say('המגבש רושם: "אמרתי בלי לדבר." הפה סגור, הידיים מדברות.');
          hold = says(people.boss, 'שקט!', 1.4);
        });
        buttons.push(talk);
        grid.append(talk);
        ui.panel.append(grid);
        offKeys = numberKeys(() => buttons);
        buttons[0].focus({ preventScroll: true });
      });
      offKeys();
      chosen.grid.remove();
      expose('__ny', { kind: 'wheel', round: 1, busy: true });
      sign.remove();
      fx.ok();
      await hold;
      kneel(person);
      ui.say(beat.done);
      await beat.run();
    }
    await roundDone(r.talked ? 'סיבוב ראשון נגמר. הגלגל באוויר, ומישהו דיבר.' : 'סיבוב ראשון נגמר בלי מילה אחת. הידיים הספיקו.');

    // ---------- Round 2: the other one commands ----------
    const S = team.sloppy.name;
    shop.reset();
    shop.stations();
    people.sloppy.place(-0.1, 1.75, -1.15).setPose('talk');
    await round(2, `📣 רק ${S} מדבר`, 'one', `עכשיו ${S} מפקד. אתם מבצעים, ושאר הצוות בשקט.`);
    strip(0);
    let order = bubble(people.sloppy, '{אתה|את}, {תחסום|תחסמי} את הגלגל הנגדי!');
    expose('__ny', { kind: 'wheel', round: 2, want: 'do', bad: 'do' });
    await pick(ui.panel, ['{מבצע|מבצעת}: סד מתחת לגלגל הנגדי', '{מסמן|מסמנת} לו שלא צריך'], { data: ['do', 'refuse'] }).then(async (k) => {
      order.remove();
      if (k === 1) {
        r.weak++;
        ui.say('בלי סד הרכב יכול לזוז על הג׳ק. חזרת וחסמת.');
        await wait(1500);
      } else ui.say('חסום.');
      await act.chock();
    });
    strip(1);
    order = bubble(people.sloppy, 'יאללה, להרים! ג׳ק, עכשיו!');
    ui.say(`${S} דורש להרים. {תסתכל|תסתכלי} על האומים לפני {שאתה זז|שאת זזה}.`);
    expose('__ny', { kind: 'wheel', round: 2, want: 'point', bad: 'obey' });
    const k2 = await pick(ui.panel, ['{מרים|מרימה}, הוא המפקד', '{עוצר|עוצרת} ביד, {ומצביע|ומצביעה} על האומים', '{משחרר|משחררת} את האומים לבד, בלי לחכות לו'], { data: ['obey', 'point', 'alone'] });
    expose('__ny', { kind: 'wheel', round: 2, busy: true });
    order.remove();
    r.round2 = ['obey', 'point', 'alone'][k2];
    if (r.round2 === 'obey') {
      ui.say('הרכב למעלה.');
      strip(2);
      await act.lift();
      const s = bubble(people.sloppy, 'עכשיו לשחרר אומים!');
      await moveCamera(view, CAMS.close, 0.8);
      ui.say('הגלגל מסתובב באוויר יחד עם המפתח. האומים לא זזות.');
      fx.bad();
      await act.spin();
      s.remove();
      ui.say('אין ברירה: מורידים, משחררים על הקרקע, ומרימים שוב. הזמן רץ.');
      await moveCamera(view, CAMS.work, 0.6);
      await act.lower();
      await act.crack();
      await act.lift();
    } else {
      if (r.round2 === 'point') {
        ui.say(`${S} מסתכל לאן {שאתה מצביע|שאת מצביעה}.`);
        await says(people.sloppy, 'רגע. נכון. קודם לשחרר!');
      } else {
        ui.say(`העבודה נכונה, אבל ${S} לא מבין מה קורה, ושני אנשים מחכים.`);
        await says(people.sloppy, 'מה {אתה עושה|את עושה}?!');
      }
      await act.crack();
      strip(2);
      await act.lift();
    }
    strip(3);
    order = bubble(people.sloppy, 'אומים החוצה!');
    ui.say('שש אומים קטנות. איפה שמים אותן?');
    expose('__ny', { kind: 'wheel', round: 2, want: 'hat', bad: 'sand' });
    const k3 = await pick(ui.panel, ['בתוך הכובע', 'על החול, ליד הגלגל'], { data: ['hat', 'sand'] });
    order.remove();
    r.nuts = k3 === 0 ? 'hat' : 'sand';
    expose('__ny', { kind: 'wheel', round: 2, busy: true });
    await act.nutsOut(r.nuts);
    await roundDone(k3 === 0 ? 'שש בכובע. סופרים, וממשיכים.' : 'שש אומים על החול. נראה אם יישארו שש.');

    // ---------- Round 3: you command ----------
    shop.reset({ lift: 1, nutsOn: false, chocked: true });
    shop.stations();
    kneel(people.steady.place(X + 0.72, 1.42, -2.2));
    people.quiet.custom = null;
    people.quiet.stop('stand').place(0.62, 1.5, -1.6);
    kneel(people.sloppy.place(X + 1.45, 1.3, -2.6), SIGNS.pump);
    await round(3, '⭐ רק {אתה מדבר|את מדברת}', 'you', 'עכשיו {אתה המפקד|את המפקדת}. הרכב למעלה והאומים בחוץ. פקודה קצרה, לאדם אחד. {תראה|תראי} מי פנוי.');
    view.isRest = CAMS.team;
    await moveCamera(view, CAMS.team, 0.5);
    strip(4);
    const where = { quiet: 'ליד הגלגל החלופי', steady: 'ליד הגלגל הישן, ידיים פנויות', sloppy: 'מחזיק את הידית של הג׳ק' };
    const JOBS = [
      { id: 'off', text: 'להוריד את הגלגל הישן', best: 'steady', run: act.wheelOff, say: 'הישן למטה.' },
      { id: 'on', text: 'להביא ולהרכיב את החלופי', best: 'quiet', run: act.wheelOn, say: 'החלופי על הברגים.' },
      { id: 'hand', text: 'להדק אומים ביד, בהצלבה', best: 'steady', run: () => act.handTight(), say: 'כל האומים במקום, ביד.' },
    ];
    let jobIndex = 0;
    while (jobIndex < JOBS.length) {
      const job = JOBS[jobIndex];
      strip(4 + Math.min(1, Math.floor(jobIndex / 2)));
      expose('__ny', { kind: 'wheel', round: 3, want: job.id, who: job.best, bad: 'all' });
      const k = await commandPanel(ui.panel, team, where, JOBS, (off) => (offKeys = off));
      expose('__ny', { kind: 'wheel', round: 3, busy: true });
      if (k.what === 'all') {
        r.everybody = true;
        r.wrongCommands++;
        fx.bad();
        ui.say('שלושה אנשים קמו יחד, ואף אחד לא יודע מה לעשות. {תגיד|תגידי} למי ומה.');
        await Promise.all([says(people.quiet, 'מה למהר?', 1.6), says(people.steady, 'אני? הוא?', 1.6)]);
        continue;
      }
      if (k.what !== job.id) {
        r.wrongCommands++;
        fx.bad();
        const line = job.id === 'off' ? 'איך? הישן עוד עליו.' : 'אין שם גלגל עדיין.';
        ui.say(`"${line}" הסדר חשוב.`);
        await says(people[k.who], line, 1.6);
        continue;
      }
      if (k.who === 'sloppy') {
        r.wrongCommands++;
        fx.bad();
        ui.say(`הידיים של ${S} על הג׳ק. אי אפשר לעזוב אותו.`);
        await says(people.sloppy, 'אני מחזיק את הג׳ק!', 1.6);
        continue;
      }
      if (k.who !== job.best) r.weak++;
      fx.ok();
      ui.say(k.who === job.best ? `"${team[k.who].name}, ${job.text}." ברור וקצר.` : `${team[k.who].name} עוזב את מה שעשה ובא. עובד, רק לאט יותר.`);
      if (k.who !== job.best) await wait(1200);
      await job.run();
      ui.say(job.say);
      if (job.id === 'off') where.steady = 'ידיים פנויות, ליד הרכב';
      if (job.id === 'on') where.quiet = 'מחזיק את הגלגל שלא יזוז';
      jobIndex++;
    }
    await roundDone(r.wrongCommands ? 'סיבוב שלישי נגמר. היו פקודות שלא עבדו.' : 'סיבוב שלישי נגמר. שלוש פקודות, ובכל פעם מישהו אחד ידע מה לעשות.');

    // ---------- Round 4: everybody may talk ----------
    r.lost = r.nuts === 'sand';
    shop.reset({ lift: 1, chocked: true, wheel: 'spare' });
    shop.nuts.forEach((n, i) => (n.visible = !(r.lost && i === 4)));
    shop.stations();
    people.sloppy.place(0.05, 1.6, -1.2).setPose('talk');
    people.quiet.custom = null;
    people.quiet.stop('talk').place(X - 1.0, 1.55, 2.2);
    await round(4, '💬 כולם יכולים לדבר', 'all', 'שלושה קולות בבת אחת. יש לך כמה שניות לפני שזה נהיה בלגן.');
    strip(6);
    const noiseBubbles = [
      bubble(people.quiet, 'רגע, מי בדק את האומים?', 'low'),
      bubble(people.steady, 'מי מוריד?'),
      bubble(people.sloppy, 'תורידו כבר! נו!', 'loud'),
    ];
    expose('__ny', { kind: 'wheel', round: 4, want: 'split', bad: 'shout' });
    const choice4 = await timedPick(ui.panel, 9, [
      ['split', `"${team.sloppy.name} על הג׳ק. ${team.steady.name} על המפתח. ${team.quiet.name} סופר אומים."`],
      ['quiet', '"שקט, כולם!"'],
      ['shout', '"זוזו, אני {מוריד|מורידה}!"'],
      ['wait', 'לחכות שיירגעו'],
    ]);
    expose('__ny', { kind: 'wheel', round: 4, busy: true });
    r.split = choice4;
    noiseBubbles.forEach((s) => s.remove());
    if (choice4 === 'split') {
      fx.ok();
      ui.say('שלושה אנשים, שלושה תפקידים. בבת אחת שקט, ועובדים.');
    } else if (choice4 === 'quiet') {
      ui.say('נהיה שקט. ואז שוב כולם מחכים שמישהו יגיד מה עושים.');
      await wait(1700);
    } else {
      fx.bad();
      ui.say(choice4 === 'shout' ? 'עכשיו ארבעה קולות. עברה חצי דקה עד שמישהו נגע בג׳ק.' : 'הם לא נרגעים לבד. עברה חצי דקה.');
      await wait(2300);
    }
    if (r.lost) {
      ui.say(`${team.quiet.name}: "יש פה חמש אומים. חסרה אחת." היא איפשהו בחול.`);
      people.steady.group.visible = people.sloppy.group.visible = false;
      await moveCamera(view, CAMS.sand, 0.9);
      await findNut(view, ui, (off) => (offKeys = off));
      shop.nuts[4].visible = true;
      people.steady.group.visible = people.sloppy.group.visible = true;
      await moveCamera(view, CAMS.work, 0.6);
    }
    ui.say('מורידים לקרקע.');
    people.sloppy.stop('stand');
    await act.lower();
    strip(7);
    await moveCamera(view, CAMS.close, 0.8);
    label.quiet.node.hidden = true;
    label.steady.node.hidden = true;
    label.sloppy.node.hidden = true;
    people.steady.group.visible = false;
    people.quiet.group.visible = false;
    ui.say('הידוק אחרון, {ואתה|ואת} על המפתח. אחרי כל אום עוברים לזו שבדיוק ממול. {תתחיל|תתחילי} מאיזו שבא לך.');
    r.cross = await crossTighten(view, ui, shop, (off) => (offKeys = off));
    people.steady.group.visible = true;
    people.quiet.group.visible = true;
    Object.values(label).forEach((s) => (s.node.hidden = false));
    ui.steps(4, 4);
    strip(8);
    await moveCamera(view, CAMS.team, 0.8);
    r.seconds = Math.round((performance.now() - startAll) / 1000);
    fx.done();
    ui.rule('ארבעה סיבובים מאחוריך', 'done');
    ui.say(summary(r, team));
    await go(ui.panel, 'אוספים את הכלים ◂');
    close(r);
  });
}

function summary(r, team) {
  if (r.round2 === 'obey') return `המגבש סוגר את הפנקס. הרמה לפני שחרור אומים, בסיבוב של ${team.sloppy.name}. הוא יזכור, וגם {אתה|את}.`;
  if (r.talked) return 'המגבש סוגר את הפנקס. סדר הפעולות בסדר. בסיבוב השקט שמעו אותך.';
  if (r.lost) return 'המגבש סוגר את הפנקס. הכול הודק, אחרי שמצאתם את האום שהלכה לאיבוד בחול.';
  if (r.cross >= 2 || r.wrongCommands >= 2) return 'המגבש סוגר את הפנקס. הגלגל על הרכב. היו כמה רגעים של בלגן בדרך.';
  return 'המגבש סוגר את הפנקס. הגלגל על הרכב, והצוות עבד כמו צוות.';
}

/** Round 3: to whom, and what. Resolves to { who, what }. */
function commandPanel(parent, team, where, jobs, keep) {
  return new Promise((resolve) => {
    const box = el('div', 'ny-command');
    const people = el('div', 'ny-command-row is-people');
    const orders = el('div', 'ny-command-row is-orders');
    let who = null;
    const finish = (what) => {
      off();
      box.remove();
      fx.click();
      resolve({ who, what });
    };
    const whoButtons = ['quiet', 'steady', 'sloppy'].map((role, k) => {
      const b = choiceButton('', k, 'ny-who');
      b.dataset.who = role;
      b.querySelector('.mt-text').append(el('b', '', team[role].name), el('small', '', where[role]));
      b.addEventListener('click', () => {
        fx.click();
        who = role;
        whoButtons.forEach((x) => x.classList.toggle('on', x === b));
        orderButtons.forEach((x) => (x.disabled = false));
        title2.textContent = `${team[role].name}, …`;
        orderButtons[0].focus({ preventScroll: true });
      });
      return b;
    });
    const orderButtons = shuffle([...jobs.map((j) => [j.id, j.text])]).map(([id, text], k) => {
      const b = choiceButton(text, k + 3);
      b.dataset.act = id;
      b.disabled = true;
      b.addEventListener('click', () => finish(id));
      return b;
    });
    const all = choiceButton('"כולם, מהר!"', 6, 'ny-all');
    all.dataset.act = 'all';
    all.addEventListener('click', () => finish('all'));
    people.append(...whoButtons);
    orders.append(...orderButtons, all);
    const title2 = el('p', 'ny-command-title', 'מה הפקודה?');
    box.append(el('p', 'ny-command-title', 'למי?'), people, title2, orders);
    parent.append(box);
    // 1–3 choose the person, 4–7 the order (a disabled button keeps its number).
    const onKey = (e) => {
      const b = [...whoButtons, ...orderButtons, all][Number(e.key) - 1];
      if (b && !b.disabled && !e.repeat) {
        e.preventDefault();
        b.click();
      }
    };
    document.addEventListener('keydown', onKey);
    const off = () => document.removeEventListener('keydown', onKey);
    keep(off);
    whoButtons[0].focus({ preventScroll: true });
  });
}

/** Choices with a clock; the last one is what happens when the time is over. */
async function timedPick(parent, seconds, choices) {
  const bar = el('div', 'kh-timebar ny-timebar');
  const fill = el('span');
  bar.append(fill);
  parent.append(bar);
  fill.style.width = '100%';
  window.requestAnimationFrame(() => {
    fill.style.transition = `width ${seconds}s linear`;
    fill.style.width = '0%';
  });
  const box = el('div', 'ny-timed');
  parent.append(box);
  const order = shuffle(choices.slice(0, -1)).concat([choices[choices.length - 1]]);
  const k = await Promise.race([pick(box, order.map(([, text]) => text), { data: order.map(([id]) => id) }), wait(seconds * 1000).then(() => -1)]);
  bar.remove();
  box.remove();
  return k < 0 ? choices[choices.length - 1][0] : order[k][0];
}

/** One nut is somewhere in the sand: six little mounds, one of them glints. */
function findNut(view, ui, keep) {
  return new Promise((resolve) => {
    const places = [[-1.05, 1.75], [-0.72, 1.62], [-0.35, 1.78], [-0.98, 2.12], [-0.6, 2.05], [-0.28, 2.2]];
    const right = Math.floor(Math.random() * places.length);
    const sand = new THREE.MeshStandardMaterial({ color: '#c3a474', roughness: 1 });
    const steel = new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.2, metalness: 0.8, emissive: '#8a8f96', emissiveIntensity: 0.4 });
    const made = [];
    const spots = places.map(([x, z], k) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 8), sand);
      mound.scale.y = 0.38;
      mound.position.set(x, 0, z);
      mound.receiveShadow = true;
      view.scene.add(mound);
      made.push(mound);
      if (k === right) {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 6), steel);
        nut.position.set(x + 0.035, 0.034, z + 0.04);
        nut.rotation.set(0.7, 0.4, 0.3);
        view.scene.add(nut);
        made.push(nut);
      }
      const s = view.spot({
        at: new THREE.Vector3(x, 0.1, z),
        label: String(k + 1),
        className: 'ny-dot',
        title: `תלולית ${k + 1}`,
        onClick: () => {
          if (k !== right) {
            fx.bad();
            mound.visible = false;
            s.node.disabled = true;
            ui.say('חול. רק חול. {תחפש|תחפשי} משהו שמבריק.');
            return;
          }
          fx.coin();
          off();
          spots.forEach((x2) => x2.remove());
          made.forEach((m) => m.removeFromParent());
          ui.say('מצאת. שש. בפעם הבאה, בכובע.');
          setTimeout(resolve, 900);
        },
      });
      s.node.dataset.act = k === right ? 'nut' : 'mound';
      return s;
    });
    expose('__ny', { kind: 'wheel', round: 4, want: 'nut', bad: 'mound' });
    const off = numberKeys(() => spots.map((s) => s.node));
    keep(off);
  });
}

/** The last tightening: each nut must be followed by the one across from it. Resolves to the number of mistakes. */
function crossTighten(view, ui, shop, keep) {
  return new Promise((resolve) => {
    const done = new Set();
    let mustBe = null;
    let mistakes = 0;
    let busy = false;
    const want = () => {
      const next = mustBe ?? [0, 1, 2, 3, 4, 5].find((i) => !done.has(i));
      expose('__ny', { kind: 'wheel', round: 4, want: `nut-${next}`, bad: `nut-${[0, 1, 2, 3, 4, 5].find((i) => !done.has(i) && i !== mustBe) ?? next}` });
    };
    const spots = Array.from({ length: NUTS }, (_, i) => {
      const s = view.spot({ at: () => shop.nutLabel(i), label: String(i + 1), className: 'ny-nut', title: `אום ${i + 1}`, onClick: () => tap(i) });
      s.node.dataset.act = `nut-${i}`;
      return s;
    });
    const off = numberKeys(() => spots.map((s) => s.node));
    keep(off);
    async function tap(i) {
      if (busy || done.has(i)) return;
      if (mustBe !== null && i !== mustBe) {
        mistakes++;
        fx.bad();
        spots[i].node.classList.add('bad');
        setTimeout(() => spots[i].node.classList.remove('bad'), 500);
        ui.say('הגלגל נוטה לצד אחד. אחרי כל אום עוברים לזו שממול, כדי שהוא יישב ישר.');
        return;
      }
      busy = true;
      await shop.act.tighten(i);
      done.add(i);
      spots[i].node.classList.add('good');
      spots[i].node.textContent = '✓';
      mustBe = mustBe === null ? opposite(i) : null;
      busy = false;
      ui.say(done.size === NUTS ? 'מהודק.' : mustBe !== null ? 'עכשיו זו שממול.' : `${done.size} מתוך 6. {תבחר|תבחרי} עוד אחת.`);
      want();
      if (done.size === NUTS) {
        off();
        await view.pause(0.5);
        spots.forEach((s) => s.remove());
        resolve(mistakes);
      }
    }
    want();
  });
}
