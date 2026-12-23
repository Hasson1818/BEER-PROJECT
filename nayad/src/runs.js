import { canvasTexture } from '../../shared/engine/textures.js';
import { tone, noise } from '../../pilot-path/shared/fx.js';
import { THREE, mountView, buildYard, bake } from './view3d.js';
import { mate, extra, staff } from './people3d.js';
import { screen, el, button, introCard, holdButton, pick, go, expose, wait, clamp, meter, stageCard, fx } from './kit.js';

// The three short physical parts: the beep run, the sandbags and the sprint to the stretcher. Everything here is from the one
// account of March 2025, except the shortening, the rivals and the numbers of the game.

const MINE = '#f2b134'; // the player's shirt is yellow only so the player can find himself in the crowd
const EAST = Math.PI / 2; // facing +x
const WEST = -Math.PI / 2;

/** A yellow arrow over the player's head. */
function marker(view, person) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 4), new THREE.MeshBasicMaterial({ color: '#f2b134', toneMapped: false }));
  m.rotation.x = Math.PI;
  view.scene.add(m);
  let t = 0;
  view.onFrame((dt) => {
    t += dt;
    m.position.set(person.position.x, 2.2 + Math.sin(t * 4) * 0.05, person.position.z);
    m.rotation.y = t * 2;
  });
  return m;
}

/** Too slow · right · too fast. set(ratio): 1 is the middle; `lo`..`hi` is the green zone. */
export function paceGauge(labels, { lo = 0.86, hi = 1.28, max = 2 } = {}) {
  const node = el('div', 'ny-pace');
  const track = el('div', 'ny-pace-track');
  const zone = el('b');
  zone.style.insetInlineStart = `${(lo / max) * 100}%`;
  zone.style.width = `${((hi - lo) / max) * 100}%`;
  const dot = el('i');
  track.append(zone, dot);
  const names = el('div', 'ny-pace-names');
  labels.forEach((t) => names.append(el('small', '', t)));
  node.append(track, names);
  return {
    node,
    set(ratio) {
      const v = clamp(ratio, 0, max);
      dot.style.insetInlineStart = `${(v / max) * 100}%`;
      node.dataset.zone = v < lo ? 'low' : v > hi ? 'high' : 'ok';
    },
  };
}

// ---------- The beep run ----------

export const BEEP_SECONDS = [9, 8.3, 7.7, 7, 6.3, 5.7, 5];
const CLOCK = 1.5; // the game's clock is a little faster than the real one
const TRACK = 20;

/** The runner without the picture, so it can be tuned on its own. All in real seconds and meters. */
export function createRunner({ air = 100 } = {}) {
  const r = {
    air,
    max: air,
    v: 1.2,
    pos: 0,
    step(dt, hold) {
      if (r.pos >= TRACK) {
        // Waiting on the line for the beep.
        r.v = 0;
        r.air = Math.min(r.max, r.air + 1.3 * dt);
        return;
      }
      const top = r.air > 0 ? 5.2 : 3.2;
      r.v = hold ? Math.min(top, r.v + 2.6 * dt) : Math.max(1.2, r.v - 2.2 * dt);
      if (r.v > top) r.v = Math.max(top, r.v - 3 * dt);
      r.air = Math.max(0, r.air - 1.55 * (r.v / 3) ** 3 * dt);
      r.pos = Math.min(TRACK, r.pos + r.v * dt);
    },
  };
  return r;
}

function buildHall(view) {
  const { scene } = view;
  const hall = new THREE.Group();
  const wood = canvasTexture(512, 512, (ctx, w, h) => {
    for (let y = 0; y < 16; y++) {
      for (let x = -1; x < 5; x++) {
        ctx.fillStyle = `hsl(${30 + Math.random() * 5}, ${42 + Math.random() * 8}%, ${52 + Math.random() * 7}%)`;
        ctx.fillRect(x * 128 + (y % 2) * 64, y * 32, 127, 31);
      }
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(9, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  hall.add(floor);
  const std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const wall = std('#d9d6c9');
  const band = std('#5f7f78');
  const white = std('#f7f5ee', 0.6);
  const red = std('#c4483a', 0.7);
  const add = (sx, sy, sz, m, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    b.position.set(x, y, z);
    hall.add(b);
    return b;
  };
  add(34, 6, 0.2, wall, 0, 3, -7);
  add(34, 1.5, 0.22, band, 0, 0.75, -6.98);
  add(0.2, 6, 17, wall, -17, 3, 0);
  add(0.2, 6, 17, wall, 17, 3, 0);
  add(0.22, 1.5, 17, band, -16.98, 0.75, 0);
  add(0.22, 1.5, 17, band, 16.98, 0.75, 0);
  const glow = new THREE.MeshBasicMaterial({ color: '#eaf4fb' });
  for (let i = -3; i <= 3; i++) add(3.1, 1.3, 0.05, glow, i * 4.4, 4.5, -6.87);
  // The two lines, and small cones on them.
  for (const x of [-10, 10]) {
    add(0.12, 0.012, 11, white, x, 0.008, -0.6);
    for (let z = -5.6; z <= 4.4; z += 2) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 12), red);
      cone.position.set(x + Math.sign(x) * 0.35, 0.14, z);
      hall.add(cone);
    }
  }
  // Wall bars, a bench, a loudspeaker.
  for (const x of [-12.5, 12.5]) {
    for (let k = 0; k < 9; k++) add(2.4, 0.05, 0.07, std('#b98a52', 0.7), x, 0.5 + k * 0.28, -6.75);
    for (const dx of [-1.2, 0, 1.2]) add(0.08, 2.7, 0.12, std('#a87843', 0.7), x + dx, 1.5, -6.78);
  }
  add(4, 0.08, 0.35, std('#b98a52', 0.7), 0, 0.42, -6.3);
  add(0.55, 0.8, 0.35, std('#25282b', 0.8), 7.2, 3.2, -6.7);
  bake(hall);
  scene.add(hall);
  scene.background = new THREE.Color('#d9d6c9');
  scene.add(new THREE.HemisphereLight('#ffffff', '#b59467', 1.7));
  const lamp = new THREE.DirectionalLight('#fff6e4', 1.7);
  lamp.position.set(5, 14, 7);
  scene.add(lamp, lamp.target);
  view.castFrom(lamp, 13);
}

/** `pain`: the player hid the sore leg. Resolves to { strikes, out, level, air }. */
export function beepRun(game, { pain = false } = {}) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום א׳ · אולם ספורט', title: 'ריצת הביפים' });
    await introCard(ui.card, {
      eyebrow: 'ריצת ניפוי',
      title: 'להגיע לקו לפני הביפ',
      lines: [
        'עדות, מרץ 2025: 20 מטר מצד לצד, 7 שלבים, 6 דקות. מתחילים ב־9 שניות לכל אורך, ומסיימים ב־5.',
        'איחור הוא פסילה. מותר להיפסל פעמיים. בפסילה השלישית יוצאים מהגיבוש.',
        'מחזיקים כדי להאיץ ועוזבים כדי להאט. מהר מדי שורף אוויר, ובסוף צריך אותו.',
      ],
      keys: [{ keys: ['רווח'], text: 'החזקה: להאיץ (או החזקה על הכפתור)' }],
      startLabel: 'לקו הזינוק',
      note: 'כאן רצים אורך אחד בכל שלב, והשעון מהיר פי 1.5. הזמנים שבין 9 ל־5 הם <b>של המשחק</b>.',
    });
    ui.show();
    const view = mountView(ui.view, { sky: null, people: true, fov: 46 });
    expose('__nyView', view);
    const hold = holdButton('להאיץ', ['Space', 'ArrowRight', 'ArrowLeft']);
    onClose(() => {
      view.dispose();
      hold.off();
      expose('__ny', null);
      expose('__nyRun', null);
    });
    view.fitFov = (a) => clamp((2 * Math.atan(Math.tan(0.52) / a) * 180) / Math.PI, 38, 62);
    view.resize();
    buildHall(view);
    const me = extra({ shirt: MINE });
    const field = Array.from({ length: 9 }, () => extra());
    const boss = staff('מגבש');
    for (const p of [me, ...field, boss]) view.crowd.add(p);
    boss.place(0, -5.6, 0).setPose('clipboard');
    field.forEach((p, i) => p.place(-10, -4.6 + i * 0.62, EAST));
    me.place(-10, 1.9, EAST);
    marker(view, me);

    const air = meter('אוויר');
    const pace = paceGauge(['לאט מדי', 'בקצב', 'מהר מדי']);
    ui.panel.append(pace.node, air.node, hold.node);
    ui.steps(7, 0);
    hold.node.focus({ preventScroll: true });

    const runner = createRunner({ air: pain ? 76 : 100 });
    expose('__nyRun', runner);
    let level = 0;
    let dir = 1;
    let t = 0;
    let strikes = 0;
    let running = false;
    const cam = new THREE.Vector3(-7, 2.1, 9);
    const strikeText = () => (strikes ? ` · פסילות: ${strikes}` : '');
    const setRule = () => ui.rule(`שלב ${level + 1}/7 · ${String(BEEP_SECONDS[level])} שניות${strikeText()}`, strikes >= 2 ? 'silent' : strikes ? 'you' : 'one');
    setRule();
    if (pain) ui.say('הרגל מציקה כבר בחימום. אף אחד לא יודע.');
    else ui.say('אצבע על הכפתור. מחכים לביפ הראשון.');
    await wait(1300);
    tone(880, 0.25, { volume: 0.18 });
    running = true;
    ui.say('ביפ! רצים.');

    const limit = field.map((_, i) => (i === 3 ? 4 : i === 7 ? 5 : 9));
    const result = await new Promise((resolve) => {
      const off = view.onFrame((dt0) => {
        if (!running) return;
        const dt = dt0 * CLOCK;
        t += dt;
        const T1 = BEEP_SECONDS[level];
        runner.step(dt, hold.on);
        const atLine = runner.pos >= TRACK;
        const left = Math.max(0.05, T1 - t);
        const need = (TRACK - runner.pos) / left;
        pace.set(atLine ? 1.06 : clamp(runner.v / Math.max(0.4, need), 0, 2));
        air.set(runner.air / 100, runner.air < 25 ? 'low' : '');
        const x = dir * (Math.max(0, runner.pos) - 10);
        me.group.position.x = x;
        me.group.rotation.y = dir > 0 ? EAST : WEST;
        me.speed = runner.v;
        if (me.pose !== (atLine ? 'stand' : 'walk')) me.setPose(atLine ? 'stand' : 'walk');
        field.forEach((p, i) => {
          if (level >= limit[i]) {
            if (!p.gone) {
              p.gone = true;
              p.walkTo([{ x: p.position.x, z: -6 }], { pose: 'hands-on-knees', speed: 1.4 });
            }
            return;
          }
          const k = Math.min(1, (t / T1) * (1.03 + (i % 4) * 0.03));
          p.group.position.x = dir * (k * TRACK - 10);
          p.group.rotation.y = dir > 0 ? EAST : WEST;
          p.speed = TRACK / T1;
          const pose = k >= 1 ? 'stand' : 'walk';
          if (p.pose !== pose) p.setPose(pose);
        });
        cam.x += (me.position.x * 0.78 - cam.x) * Math.min(1, dt0 * 4);
        view.camera.position.copy(cam);
        view.camera.lookAt(me.position.x * 0.86, 1.05, -0.4);
        if (t < T1) return;
        // The beep.
        const missing = TRACK - runner.pos;
        if (missing > 0.35) {
          strikes++;
          fx.bad();
          ui.say(strikes >= 3 ? 'הביפ השיג אותך. פסילה שלישית.' : `לא הגעת לקו. פסילה ${strikes === 1 ? 'ראשונה' : 'שנייה, ואחריה אין עוד'}.`);
          if (strikes >= 3) {
            off();
            resolve({ out: true });
            return;
          }
        } else if (runner.air < 1) ui.say('נגמר האוויר. {תן|תני} לעצמך לנשום כשמגיעים לקו.');
        else ui.say(level >= 4 ? 'עוד קצת. עכשיו צריך את האוויר ששמרת.' : 'בזמן. ממשיכים.');
        level++;
        ui.steps(7, level);
        if (level >= BEEP_SECONDS.length) {
          off();
          resolve({ out: false });
          return;
        }
        setRule();
        tone(880 + level * 40, 0.2, { volume: 0.17 });
        t = 0;
        dir = -dir;
        // Whoever was late still has to finish the last bit of the previous length.
        runner.pos = missing > 0.35 ? -Math.min(1.6, missing) : 0;
        runner.v = Math.max(1.2, runner.v * 0.45);
      });
    });
    me.stop('hands-on-knees');
    pace.node.remove();
    hold.node.remove();
    if (result.out) {
      ui.rule('פסילה שלישית', 'silent');
      fx.fail();
      await wait(1200);
      await go(ui.panel, 'המשך ◂');
    } else {
      fx.done();
      ui.rule('7 שלבים עברו', 'done');
      ui.say(strikes ? `עברת, עם ${strikes === 1 ? 'פסילה אחת' : 'שתי פסילות'}. מי שלא עבר כבר באוטובוס הביתה.` : 'עברת בלי אף פסילה. מי שלא עבר כבר באוטובוס הביתה.');
      await go(ui.panel, 'לאוטובוס ◂');
    }
    close({ strikes, out: result.out, level: level + (result.out ? 1 : 0), air: Math.round(runner.air) });
  });
}

// ---------- The sandbags ----------

const SACK = { l: 0.6, h: 0.17, d: 0.34 };
/** 42 places: three rows of 14, in the shape of the letter ח. [x, y, z, turn] */
function hetPlaces() {
  const out = [];
  for (let row = 0; row < 3; row++) {
    const y = SACK.h * (row + 0.5);
    const shift = row % 2 ? 0.08 : 0;
    for (let i = 0; i < 4; i++) out.push([-6.6 - i * 0.63 + shift, y, 2.0, 0]);
    for (let i = 0; i < 6; i++) out.push([-9.0, y, 1.58 - i * 0.63 + shift, Math.PI / 2]);
    for (let i = 0; i < 4; i++) out.push([-8.49 + i * 0.63 + shift, y, -2.0, 0]);
  }
  return out;
}

/** Resolves to { ran: times the player ran with a sack, placed: 'self'|'pass', fix: 'quiet'|'tell'|'ignore', straight: 0..100 }. */
export function sandbags(game, { team }) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום א׳ · אחר הצהריים', title: '42 שקים' });
    await introCard(ui.card, {
      eyebrow: 'סידור שקים',
      title: 'לבנות ח׳ מ־42 שקי חול',
      lines: [
        'עדות, מרץ 2025: שלוש שורות זו על זו. השקים במרחק 20–30 מטר. רצים לשק, וחוזרים איתו בהליכה מהירה.',
        'הלוך: מחזיקים את הכפתור ורצים. חזור: לחיצות קצרות, כדי להישאר בהליכה מהירה ולא לרוץ.',
        'אפשר לסדר לבד, או להעביר לחבר שמסדר.',
      ],
      keys: [{ keys: ['רווח'], text: 'החזקה: מהר יותר (או החזקה על הכפתור)' }],
      startLabel: 'לשק הראשון',
      note: 'כאן מביאים שלושה שקים, והצוות את השאר. המדד "הח׳ ישרה" הוא <b>של המשחק</b>.',
    });
    ui.show();
    const view = mountView(ui.view, { people: true, fov: 48, shadow: 12 });
    expose('__nyView', view);
    const hold = holdButton('לרוץ', ['Space', 'ArrowRight', 'ArrowLeft']);
    onClose(() => {
      view.dispose();
      hold.off();
      expose('__ny', null);
    });
    view.fitFov = (a) => clamp((2 * Math.atan(Math.tan(0.5) / a) * 180) / Math.PI, 40, 66);
    view.resize();
    buildYard(view.scene);

    const places = hetPlaces();
    const sackGeo = new THREE.CapsuleGeometry(SACK.d / 2, SACK.l - SACK.d + 0.04, 4, 10);
    sackGeo.rotateZ(Math.PI / 2);
    sackGeo.scale(1, SACK.h / SACK.d + 0.04, 1);
    const cloth = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
    const wall = new THREE.InstancedMesh(sackGeo, cloth, 42);
    wall.castShadow = wall.receiveShadow = true;
    wall.count = 0;
    wall.frustumCulled = false; // its bounds are measured once, while it is still empty
    view.scene.add(wall);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const crooked = new Set([18, 19]);
    let fixed = false;
    const draw = (count, mine = []) => {
      wall.count = count;
      for (let i = 0; i < count; i++) {
        const [x, y, z, turn] = places[i];
        const bad = crooked.has(i) && !fixed;
        dummy.position.set(x + (bad ? 0.1 : 0), y, z + (bad ? 0.14 : 0));
        dummy.rotation.set(0, turn + (bad ? 0.55 : (((i * 37) % 7) - 3) * 0.012), 0);
        dummy.updateMatrix();
        wall.setMatrixAt(i, dummy.matrix);
        wall.setColorAt(i, color.set(mine.includes(i) ? '#f2c46a' : i % 3 ? '#c9b48a' : '#c0aa7e'));
      }
      wall.instanceMatrix.needsUpdate = true;
      if (wall.instanceColor) wall.instanceColor.needsUpdate = true;
    };
    const heap = new THREE.InstancedMesh(sackGeo, cloth, 30);
    heap.castShadow = heap.receiveShadow = true;
    for (let i = 0; i < 30; i++) {
      dummy.position.set(6.4 + (i % 4) * 0.55 + Math.random() * 0.1, 0.09 + Math.floor(i / 12) * 0.16, -1.4 + (Math.floor(i / 4) % 3) * 0.8 + Math.random() * 0.1);
      dummy.rotation.set(0, Math.random() * 3, 0);
      dummy.updateMatrix();
      heap.setMatrixAt(i, dummy.matrix);
      heap.setColorAt(i, color.set('#c9b48a'));
    }
    view.scene.add(heap);

    const me = extra({ shirt: MINE });
    const mates = [mate(team.quiet.key, team.quiet.name), mate(team.steady.key, team.steady.name), mate(team.sloppy.key, team.sloppy.name)];
    const others = Array.from({ length: 4 }, () => extra());
    const boss = staff('מגבש');
    for (const p of [me, ...mates, ...others, boss]) view.crowd.add(p);
    boss.place(-4.6, -3.4, 0.6).setPose('arms-crossed');
    marker(view, me);
    const names = mates.map((p) => view.spot({ at: () => new THREE.Vector3(p.position.x, 2, p.position.z), label: p.name }));
    // The rest of the team goes back and forth on its own.
    const walkers = [mates[0], mates[2], ...others];
    walkers.forEach((p, i) => {
      const z = -2.6 + i * 0.75 + (i > 2 ? 1.1 : 0);
      const x0 = -5.4 + ((i * 2.7) % 10);
      p.place(x0, z);
      const loop = (out) => {
        p.carry(out ? null : 'sandbag');
        p.walkTo([{ x: out ? 5.6 : -5.6, z }], { speed: out ? 3.2 : 1.9, onArrive: () => loop(!out) });
      };
      loop(i % 2 === 0);
    });
    mates[1].place(-6.2, 0.5, WEST).setPose('stand');

    const r = { ran: 0, placed: 'self', fix: null, straight: 70 };
    const pace = paceGauge(['לאט', 'הליכה מהירה', 'ריצה'], { lo: 0.55, hi: 1.12, max: 2 });
    ui.panel.append(pace.node, hold.node);
    ui.steps(3, 0);
    const cam = new THREE.Vector3(-4, 2.4, 8);
    let follow = true;
    const offCam = view.onFrame((dt) => {
      if (!follow) return;
      cam.x += (me.position.x * 0.9 - cam.x) * Math.min(1, dt * 4);
      cam.y += (2.3 - cam.y) * Math.min(1, dt * 3);
      cam.z += (8 - cam.z) * Math.min(1, dt * 3);
      view.camera.position.copy(cam);
      view.camera.lookAt(me.position.x * 0.95, 0.95, 0);
    });
    const showWall = async () => {
      follow = false;
      const p0 = view.camera.position.clone();
      const to = new THREE.Vector3(-4.4, 3.0, 4.9);
      await view.tween(0.7, (k) => {
        cam.lerpVectors(p0, to, k);
        view.camera.position.copy(cam);
        view.camera.lookAt(me.position.x * 0.95 * (1 - k) + -7.9 * k, 0.95 * (1 - k) + 0.2 * k, 0);
      });
    };
    const Z = 1.0;
    const FAR = 5.4;
    const NEAR = -5.2;
    const SPEEDUP = 1.5;
    /** Run or walk along the lane, holding the button. */
    const leg = (from, to, withSack) =>
      new Promise((resolve) => {
        const dir = Math.sign(to - from);
        me.carry(withSack ? 'sandbag' : null);
        me.place(from, Z, dir > 0 ? EAST : WEST);
        me.setPose('walk');
        let v = 1;
        let over = 0;
        let warned = false;
        pace.node.style.visibility = withSack ? '' : 'hidden';
        expose('__ny', { kind: 'sacks', back: withSack, get v() { return v; } });
        const off = view.onFrame((dt) => {
          const top = withSack ? 3.6 : 5.4;
          v = hold.on ? Math.min(top, v + (withSack ? 2.6 : 6) * dt) : Math.max(0.8, v - 2.6 * dt);
          me.speed = v;
          me.group.position.x += dir * v * dt * SPEEDUP * 0.72;
          if (withSack) {
            pace.set(v / 2);
            over = v > 2.35 ? over + dt : 0;
            if (over > 0.45 && !warned) {
              warned = true;
              r.ran++;
              fx.warning();
              ui.say('"עם שק הולכים מהר. לא רצים."');
            }
          }
          if ((me.position.x - to) * dir >= 0) {
            off();
            me.group.position.x = to;
            me.stop('stand');
            resolve();
          }
        });
      });

    draw(0);
    hold.node.focus({ preventScroll: true });
    const COUNT = [14, 28, 42];
    for (let trip = 0; trip < 3; trip++) {
      follow = true;
      hold.node.textContent = 'לרוץ';
      hold.node.disabled = false;
      ui.say(trip === 0 ? 'רצים לשק.' : 'עוד אחד. רצים.');
      await leg(NEAR, FAR, false);
      hold.node.textContent = 'ללכת מהר';
      ui.say('שק על הכתפיים. חוזרים בהליכה מהירה, בלי לרוץ.');
      await leg(FAR, NEAR, true);
      hold.on = false;
      hold.node.hidden = pace.node.hidden = true;
      const mine = [COUNT[trip] - 1];
      if (trip === 0) {
        draw(COUNT[trip] - 1);
        await showWall();
        ui.say(`${team.steady.name} עומד ליד הח׳ ומסדר. מה עושים עם השק?`);
        expose('__ny', { kind: 'sacks', want: 'pass', bad: 'self' });
        const k = await pick(ui.panel, [`להעביר ל${team.steady.name} ולרוץ לשק הבא`, 'להניח ולסדר לבד'], { data: ['pass', 'self'] });
        r.placed = k === 0 ? 'pass' : 'self';
        r.straight += k === 0 ? 12 : 5;
        ui.say(k === 0 ? 'שורה ראשונה ישרה, ואתם מהירים יותר: אחד מסדר, השאר מביאים.' : 'מונח ישר. בינתיים שניים מחכים בתור עם שק על הכתפיים.');
      } else if (trip === 1) {
        draw(COUNT[trip], mine);
        await showWall();
        ui.say(`בשורה השנייה, ${team.sloppy.name} הניח שני שקים עקומים. הוא כבר רץ לשק הבא.`);
        expose('__ny', { kind: 'sacks', want: 'tell', bad: 'ignore' });
        const k = await pick(ui.panel, ['ליישר בשקט ולהמשיך', `"${team.sloppy.name}, שני השקים שלך עקומים. בוא נישר."`, 'להתעלם. זה לא השק שלי'], { data: ['quiet', 'tell', 'ignore'] });
        r.fix = ['quiet', 'tell', 'ignore'][k];
        fixed = k !== 2;
        r.straight += [10, 14, -22][k];
        ui.say([
          'יישרת. אף אחד לא שם לב, חוץ מהמגבש.',
          `${team.sloppy.name} חוזר, מיישר, ומהשק הבא כבר מניח ישר.`,
          'השורה השלישית תשב על שורה עקומה.',
        ][k]);
      }
      me.carry(null);
      draw(COUNT[trip], mine);
      noise(0.16, { freq: 180, q: 0.7, volume: 0.2, filter: 'lowpass' });
      ui.steps(3, trip + 1);
      if (trip < 2) {
        await wait(1900);
        hold.node.hidden = pace.node.hidden = false;
      } else {
        await showWall();
      }
    }
    offCam();
    r.straight = clamp(r.straight - r.ran * 4, 0, 100);
    names.forEach((n) => n.remove());
    fx.done();
    ui.rule(`הח׳ ישרה: ${r.straight}%`, r.straight >= 75 ? 'done' : 'you');
    ui.say(`42 שקים, שלוש שורות.${fixed ? '' : ' באמצע הקיר יש בליטה, וכולם יודעים איפה.'}${r.ran ? ' מישהו רשם שרצת עם שק.' : ''}`);
    await go(ui.panel, 'לשתות מים ◂');
    close(r);
  });
}

// ---------- The sprint ----------

const RIVALS = [6.9, 6.35, 5.95, 5.6, 5.3, 5.0, 4.75, 4.5, 4.2, 3.9, 3.6];

/** Two short sprints with the moment of quitting between them. Resolves to { places: [n, n], quit, answer }. */
export function sprints(game, { team, pain = false }) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום א׳ · לפני החושך', title: 'אלונקה וסדרי הגעה' });
    await introCard(ui.card, {
      eyebrow: 'אלונקה סוציומטרית',
      title: 'ארבעה ראשונים לאלונקה',
      lines: [
        'עדות, מרץ 2025: ארבעת הראשונים לוקחים אלונקה. החמישי והשישי לוקחים פק״ל מים ואלונקה מקופלת.',
        'אחר כך רצים בלי ציוד, ומסתדרים בשורה לפי סדר ההגעה.',
        'לוחצים שוב ושוב, מהר. כל לחיצה היא צעד.',
      ],
      keys: [{ keys: ['רווח'], text: 'לחיצות מהירות (או הכפתור)' }],
      startLabel: 'לקו',
      note: 'אורך הספרינט לא פורסם. המרחק, היריבים והמהירויות הם <b>של המשחק</b>.',
    });
    ui.show();
    const view = mountView(ui.view, { people: true, fov: 50, shadow: 13 });
    expose('__nyView', view);
    const tapButton = button('צעד!', 'pp-btn ny-hold ny-tap');
    let taps = 0;
    const tap = () => taps++;
    tapButton.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      tap();
    });
    const onKey = (e) => {
      if (e.code !== 'Space' && e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return;
      if (!tapButton.isConnected) return;
      e.preventDefault();
      if (!e.repeat) tap();
    };
    document.addEventListener('keydown', onKey);
    onClose(() => {
      view.dispose();
      document.removeEventListener('keydown', onKey);
      expose('__ny', null);
    });
    view.fitFov = (a) => clamp((2 * Math.atan(Math.tan(0.55) / a) * 180) / Math.PI, 42, 68);
    view.resize();
    buildYard(view.scene);
    const FINISH = 12;
    const lineMat = new THREE.MeshStandardMaterial({ color: '#f7f3e6', roughness: 0.9 });
    for (const x of [-9, FINISH]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 9), lineMat);
      l.position.set(x, 0.008, 0);
      view.scene.add(l);
    }
    // The stretcher: two poles and a cloth.
    const stretcher = new THREE.Group();
    const pole = new THREE.MeshStandardMaterial({ color: '#8d6b45', roughness: 0.8 });
    for (const z of [-0.27, 0.27]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.3, 8), pole);
      p.rotation.z = Math.PI / 2;
      p.position.z = z;
      p.castShadow = true;
      stretcher.add(p);
    }
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.02, 0.52), new THREE.MeshStandardMaterial({ color: '#66704a', roughness: 1 }));
    bed.castShadow = true;
    stretcher.add(bed);
    stretcher.position.set(FINISH + 1.6, 0.16, 0);
    view.scene.add(stretcher);
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.34), new THREE.MeshStandardMaterial({ color: '#4f6b3a', roughness: 0.8 }));
    can.position.set(FINISH + 0.9, 0.21, 1.7);
    can.castShadow = true;
    view.scene.add(can);

    const me = extra({ shirt: MINE });
    const mates = ['quiet', 'steady', 'sloppy'].map((role) => mate(team[role].key, team[role].name));
    const rivals = [...mates, ...Array.from({ length: RIVALS.length - 3 }, () => extra())];
    const boss = staff('מגבש');
    for (const p of [me, ...rivals, boss]) view.crowd.add(p);
    marker(view, me);
    boss.place(FINISH + 0.6, -4.2, -0.5).setPose('arms-crossed');
    const cam = new THREE.Vector3(-13, 2.6, 6);
    let follow = true;
    view.onFrame((dt) => {
      if (!follow) return;
      const x = me.position.x;
      cam.x += (Math.min(x - 2.6, FINISH - 4) - cam.x) * Math.min(1, dt * 5);
      view.camera.position.set(cam.x, 2.5, 7.4);
      view.camera.lookAt(Math.min(x + 2, FINISH + 0.4), 0.8, 0);
    });

    /** One sprint; resolves to the place (1 is first). */
    async function sprint(n) {
      const speeds = [...RIVALS].sort(() => Math.random() - 0.5).map((v) => v * (0.95 + Math.random() * 0.08) * (n ? 0.95 : 1));
      const line = [me, ...rivals];
      line.forEach((p, i) => {
        p.carry(null);
        p.stop('stand');
        p.place(-9, i ? -3.9 + (i - 1) * 0.6 + (i > 6 ? 0.9 : 0) : 0, EAST);
        p.finished = false;
      });
      cam.x = -12;
      follow = true;
      ui.panel.append(tapButton);
      tapButton.focus({ preventScroll: true });
      ui.say('על המקומות…');
      await wait(1100);
      tone(980, 0.3, { volume: 0.2 });
      ui.say('קדימה!');
      taps = 0;
      let v = 0;
      let used = 0;
      let arrived = 0;
      let place = 0;
      let start = 0;
      expose('__ny', { kind: 'sprint', running: true, tap });
      for (const p of line) p.setPose('walk');
      await new Promise((resolve) => {
        const off = view.onFrame((dt) => {
          start += dt;
          // Every tap is a stride; more than nine a second doesn't help.
          const fresh = Math.min(taps - used, Math.ceil(dt * 9 + 0.5));
          used = taps;
          v = Math.min((pain ? 6.3 : 7.2), v + fresh * 1.02) * Math.exp(-0.85 * dt);
          me.speed = Math.max(1, v);
          me.group.position.x += v * dt * 0.72;
          rivals.forEach((p, i) => {
            if (p.finished) return;
            const pv = speeds[i] * Math.min(1, start / 0.9);
            p.speed = pv;
            p.group.position.x += pv * dt * 0.72;
            if (p.position.x >= FINISH) {
              p.finished = true;
              arrived++;
              p.stop('hands-on-knees');
            }
          });
          if (!place && me.position.x >= FINISH) {
            place = arrived + 1;
            me.stop('hands-on-knees');
          }
          if (place || start > 13) {
            off();
            resolve();
          }
        });
      });
      expose('__ny', null);
      tapButton.remove();
      if (!place) place = arrived + 1;
      me.stop('hands-on-knees');
      return place;
    }

    const places = [];
    ui.rule('ספרינט ראשון · לאלונקה', 'you');
    places.push(await sprint(0));
    const first = places[0];
    const role = first <= 4 ? 'אלונקה' : first <= 6 ? (first === 5 ? 'פק״ל מים' : 'אלונקה מקופלת') : 'בלי ציוד';
    ui.rule(`מקום ${first} · ${role}`, first <= 6 ? 'done' : 'one');
    // Four people lift the stretcher and walk a little.
    const carriers = (first <= 4 ? [me] : []).concat(rivals.filter((p) => p !== me)).slice(0, 4);
    follow = false;
    carriers.forEach((p, i) => {
      p.stop('stand');
      p.place(FINISH + 1.6 + (i < 2 ? 0.95 : -0.95), i % 2 ? 0.36 : -0.36, EAST);
      p.carry('beam');
    });
    for (const p of rivals) if (!carriers.includes(p)) p.group.visible = false;
    if (first > 4) {
      me.stop('stand').place(FINISH + 0.2, 1.5, EAST);
      if (first <= 6) me.carry('jerrycan');
      can.visible = false;
    }
    const c0 = view.camera.position.clone();
    carriers.forEach((p) => {
      p.speed = 1.6;
      p.setPose('walk');
    });
    if (first > 4) {
      me.speed = 1.6;
      me.setPose('walk');
    }
    const say1 = first <= 4 ? 'את ארבעת הראשונים לא שואלים. האלונקה על הכתפיים.' : first <= 6 ? 'לא הספקת לאלונקה. גם מים צריך לסחוב, וגם זה נרשם.' : 'הפעם הידיים ריקות. {תזוז|תזוזי} מהר יותר בפעם הבאה.';
    ui.say(say1);
    await view.tween(3.0, (k, raw) => {
      const x = FINISH + 1.6 + raw * 2.6;
      stretcher.position.set(x, 1.56, 0);
      carriers.forEach((p, i) => (p.group.position.x = x + (i < 2 ? 0.95 : -0.95)));
      if (first > 4) me.group.position.x = FINISH + 0.2 + raw * 2.6;
      view.camera.position.set(c0.x + raw * 4, 2.1, 7.4 - raw * 1.7);
      view.camera.lookAt(x, 1.0, 0);
    });
    [...carriers, me].forEach((p) => p.stop('stand'));

    // ---------- "Maybe go home?" ----------
    stretcher.position.set(FINISH + 1.6, 0.16, -3.2);
    carriers.forEach((p) => p.carry(null));
    me.carry(null);
    for (const p of rivals) p.group.visible = false;
    me.stop('hands-on-knees').place(0, 0.4, 0.5);
    boss.stop('talk').place(1.05, 0.55, -1.75);
    view.camera.position.set(0.7, 1.65, 3.6);
    view.camera.lookAt(0.55, 1.15, 0.4);
    ui.rule('רגע אחד', 'one');
    ui.say('המגבש מתכופף אליך: "רואים שקשה לך. אפשר לסיים פה, בלי בושה. האוטובוס מחכה."');
    const note = el('p', 'ny-small', 'עדות, מרץ 2025: המגבשים ינסו לשכנע לפרוש. המשפט עצמו של המשחק.');
    ui.panel.append(note);
    let answer = null;
    while (!answer) {
      expose('__ny', { kind: 'quit', want: 'stay', bad: 'quit' });
      const k = await pick(ui.panel, ['"אני נשאר{|ת}."', 'לשתוק, לשתות מים ולחזור לקו', '"אני {פורש|פורשת}."'], { data: ['stay', 'silent', 'quit'] });
      if (k < 2) {
        answer = k === 0 ? 'stay' : 'silent';
        break;
      }
      ui.say('"סגור. רגע, {בטוח|בטוחה}? אחרי שעולים לאוטובוס אין דרך חזרה."');
      expose('__ny', { kind: 'quit', want: 'back', bad: 'really' });
      const sure = await pick(ui.panel, ['לא. {חוזר|חוזרת} לקו', 'כן. {עולה|עולה} לאוטובוס'], { data: ['back', 'really'] });
      if (sure === 0) answer = 'back';
      else answer = 'quit';
    }
    note.remove();
    if (answer === 'quit') {
      fx.fail();
      ui.say('הוא לוחץ לך יד. "תודה שבאת." הצוות ממשיך לקו בלעדיך.');
      await go(ui.panel, 'המשך ◂');
      close({ places, quit: true, answer });
      return;
    }
    ui.say(answer === 'stay' ? 'הוא מהנהן ורושם משהו. חוזרים לקו.' : 'הוא מחכה עוד רגע, ואז הולך למתגבש הבא.');
    boss.stop('arms-crossed');
    await wait(1700);
    boss.place(FINISH + 0.6, -4.2, -0.5);
    for (const p of rivals) p.group.visible = true;
    ui.rule('ספרינט שני · בלי ציוד', 'you');
    places.push(await sprint(1));
    follow = false;
    // The line, in the order of arrival.
    const order = [...rivals];
    order.splice(places[1] - 1, 0, me);
    order.forEach((p, i) => {
      p.stop('stand');
      p.place(FINISH - 5.2 + i * 0.72, -0.4, 0);
    });
    view.camera.position.set(FINISH - 1.2, 2.1, view.aspect < 1 ? 8.4 : 6.2);
    view.camera.lookAt(FINISH - 1.2, 0.95, -0.4);
    fx.done();
    ui.rule(`מקום ${places[1]} בשורה`, 'done');
    ui.say(places[1] <= 4 ? 'שורה לפי סדר ההגעה. הראש שלך קרוב לתחילת השורה.' : 'שורה לפי סדר ההגעה. המגבש עובר ורושם מספרים.');
    await go(ui.panel, 'לארוחת ערב ◂');
    close({ places, quit: false, answer });
  });
}
