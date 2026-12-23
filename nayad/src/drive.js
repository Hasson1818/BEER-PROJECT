import { canvasTexture } from '../../shared/engine/textures.js';
import { noise, tone } from '../../pilot-path/shared/fx.js';
import { THREE, mountView, moveCamera, sandTexture, bake } from './view3d.js';
import { createJeep, WHEEL } from './jeep.js';
import { mate, extra } from './people3d.js';
import { paceGauge } from './runs.js';
import { screen, el, button, holdButton, stageCard, pick, go, expose, wait, clamp, clamp01, fx, T } from './kit.js';
import { DRIVE } from './content.js';

// The epilogue, for whoever was accepted: a short evening drive on a dune track, first in a small convoy. It is from the
// training and not from the screening, and it says so all the time. The track is invented; nothing here is a real route or a
// way of driving in the dark. Leading well means that the two vehicles behind are still behind you at the end.

const CRUISE = 5.4;
const FAST = 10;
const FOLLOW = 6.7;
const START = [[0, 0.2, 0], [24, 0.9, -2], [45, 1.7, -12], [62, 0.8, -28], [80, 1.6, -36]];
const STEEP = [[98, 6.2, -41], [116, 8.4, -38], [130, 3.2, -31]];
const GENTLE = [[90, 2.0, -55], [108, 2.7, -68], [130, 2.2, -62], [142, 1.6, -44]];
const END = [[146, 1.3, -25], [164, 0.7, -17], [184, 1.4, -24], [204, 0.8, -38], [222, 0.5, -42]];

/** A route as arrays sampled every meter: position, direction, and the length up to the fork. */
function makeRoute(middle) {
  const points = [...START, ...middle, ...END].map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  curve.arcLengthDivisions = 1200;
  const length = curve.getLength();
  const n = Math.floor(length);
  const list = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    list.push({ p: curve.getPointAt(u), t: curve.getTangentAt(u) });
  }
  const forkPoint = points[START.length - 1];
  let fork = 0;
  list.forEach((s, i) => {
    if (s.p.distanceTo(forkPoint) < list[fork].p.distanceTo(forkPoint)) fork = i;
  });
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const right = new THREE.Vector3();
  return {
    list,
    length: n,
    fork,
    /** The point `s` meters along, `d` meters to the right of the middle. Results are reused objects. */
    at(s, d = 0) {
      const x = clamp(s, 0, n - 0.001);
      const i = Math.floor(x);
      const k = x - i;
      p.lerpVectors(list[i].p, list[i + 1].p, k);
      t.lerpVectors(list[i].t, list[i + 1].t, k).normalize();
      right.set(-t.z, 0, t.x).normalize();
      p.addScaledVector(right, d);
      if (s > n) p.addScaledVector(t, s - n);
      if (s < 0) p.addScaledVector(t, s);
      return { p, t, right };
    },
    /** How hard the track turns at s (+ is to the right). */
    bend(s) {
      const i = clamp(Math.floor(s), 3, n - 4);
      const a = list[i - 3].t;
      const b = list[i + 3].t;
      return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 6;
    },
  };
}

const dune = (x, z) =>
  2.6 * Math.abs(Math.sin(x * 0.034 + Math.sin(z * 0.041) * 1.4 + 0.6)) ** 1.5 * 2 +
  1.7 * Math.sin(z * 0.052 + x * 0.021) +
  0.5 * Math.sin(x * 0.19 + z * 0.13);

function buildDunes(scene, routes) {
  const samples = routes.flatMap((r) => r.list.filter((_, i) => i % 2 === 0).map((s) => s.p));
  const height = (x, z) => {
    let best = Infinity;
    let y = 0;
    for (const p of samples) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) [best, y] = [d, p.y];
    }
    const far = THREE.MathUtils.smoothstep(Math.sqrt(best), 5, 19);
    return y * (1 - far) + (dune(x, z) + 1) * far - 0.03;
  };
  const geo = new THREE.PlaneGeometry(330, 230, 165, 115);
  geo.rotateX(-Math.PI / 2);
  geo.translate(110, 0, -30);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: sandTexture('#d8b57c', 60), roughness: 1 }));
  scene.add(ground);

  // The track: two ruts that fade into the sand.
  const ruts = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (const x of [0.3, 0.7]) {
      const g = ctx.createLinearGradient((x - 0.12) * w, 0, (x + 0.12) * w, 0);
      g.addColorStop(0, 'rgba(96, 66, 32, 0)');
      g.addColorStop(0.35, 'rgba(96, 66, 32, 0.62)');
      g.addColorStop(0.65, 'rgba(96, 66, 32, 0.62)');
      g.addColorStop(1, 'rgba(96, 66, 32, 0)');
      ctx.fillStyle = g;
      ctx.fillRect((x - 0.12) * w, 0, 0.24 * w, h);
      ctx.fillStyle = 'rgba(60, 40, 18, 0.35)';
      for (let y = 0; y < h; y += 16) ctx.fillRect((x - 0.055) * w, y, 0.11 * w, 6);
    }
  });
  ruts.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: ruts, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [r, from, to] of [[routes[0], 0, routes[0].length], [routes[1], routes[1].fork, routes[1].length - 78]]) {
    const v = [];
    const uv = [];
    const index = [];
    for (let i = from; i <= to; i++) {
      const { p, right } = r.at(i);
      for (const side of [-1, 1]) {
        v.push(p.x + right.x * 1.75 * side, p.y + 0.035, p.z + right.z * 1.75 * side);
        uv.push(side < 0 ? 0 : 1, i / 3);
      }
      const k = (i - from) * 2;
      if (i > from) index.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    // Seen from above whichever way the triangles were wound.
    mat.side = THREE.DoubleSide;
    scene.add(new THREE.Mesh(g, mat));
  }

  // Low bushes, away from the track.
  const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: '#6d7046', roughness: 1 }), 170);
  const o = new THREE.Object3D();
  let n = 0;
  for (let tries = 0; n < 170 && tries < 900; tries++) {
    const x = -20 + Math.random() * 262;
    const z = -110 + Math.random() * 130;
    if (samples.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 42)) continue;
    const s = 0.5 + Math.random();
    o.position.set(x, height(x, z) + 0.15 * s, z);
    o.scale.set(s, s * 0.62, s);
    o.rotation.y = Math.random() * 6;
    o.updateMatrix();
    bush.setMatrixAt(n++, o.matrix);
  }
  bush.count = n;
  bush.frustumCulled = false;
  scene.add(bush);
  return { height };
}

const glowTexture = (inner) =>
  canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });

/** One vehicle of the convoy that rides on a route. */
function rider(view, { paint, lead = false }) {
  const jeep = createJeep({ paint, rack: true, spare: true, lights: true, under: false });
  view.scene.add(jeep.group);
  const glow = new THREE.SpriteMaterial({ map: rider.glow ??= glowTexture('rgba(255, 236, 190, 0.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const z of [-0.66, 0.66]) {
    const s = new THREE.Sprite(glow);
    s.scale.setScalar(lead ? 0.7 : 1.5);
    s.position.set(2.12, 0.98, z);
    jeep.group.add(s);
  }
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.6), new THREE.MeshBasicMaterial({ map: rider.shade ??= glowTexture('rgba(20, 12, 4, 0.75)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.05;
  jeep.group.add(shade);
  const r = {
    jeep,
    s: 0,
    d: 0,
    v: 0,
    yaw: null,
    roll: 0,
    /** Places the vehicle on the route; `steer` turns the front wheels and the nose. */
    set(route, dt, steer = 0) {
      const { p, t } = route.at(r.s, r.d);
      jeep.group.position.copy(p);
      const yaw = Math.atan2(-t.z, t.x) - steer * 0.13;
      if (r.yaw === null) r.yaw = yaw;
      let diff = yaw - r.yaw;
      diff -= Math.round(diff / (Math.PI * 2)) * Math.PI * 2;
      r.yaw += diff * Math.min(1, dt * 7);
      jeep.group.rotation.set(0, r.yaw, 0);
      const bump = Math.sin(r.s * 2.1) * 0.012 + Math.sin(r.s * 0.83) * 0.02;
      const pitch = Math.asin(clamp(t.y, -0.6, 0.6));
      r.roll += ((steer * 0.045 * Math.min(1, r.v / 6)) - r.roll) * Math.min(1, dt * 5);
      jeep.group.rotateZ(pitch + bump);
      jeep.group.rotateX(r.roll + Math.sin(r.s * 1.3) * 0.012);
      jeep.chassis.position.y = Math.sin(r.s * 2.7) * 0.012 * Math.min(1, r.v / 4) + r.jolt;
      r.jolt = Math.max(0, r.jolt - dt * 0.7);
      for (const [id, w] of Object.entries(jeep.wheels)) {
        const right = id.endsWith('r');
        w.rotation.order = 'YXZ';
        w.rotation.y = (right ? Math.PI : 0) + (id.startsWith('f') ? -steer * 0.35 : 0);
        w.rotation.z = (right ? 1 : -1) * (r.s / WHEEL.r);
      }
    },
    jolt: 0,
  };
  return r;
}

/** Resolves to { skipped, together, hits, wait }. */
export function duneDrive(game, { mountain = false } = {}) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    // ---------- The card ----------
    const card = el('div', 'ny-card ny-drive-card');
    card.append(
      el('p', 'ny-tag', DRIVE.tag),
      el('h2', 'pp-title', 'ערב בחולות'),
      el('p', 'pp-sub', 'כמה חודשים אחרי הגיוס. {אתה נוהג|את נוהגת} ברכב הראשון, ומאחוריך עוד שניים. להגיע ראשון זה קל. להגיע ביחד זה התפקיד.'),
    );
    const list = el('ul', 'pp-list');
    for (const line of ['חדשות, 16.12.2022: לפני יציאה בודקים את הרכב. אחרי חזרה בודקים שוב.', 'השביל והקשר של המשחק. זה לא מסלול אמיתי.', 'חיצים, או הכפתורים: לכוון ולתת גז. בלי גז הרכב נוסע לאט, לבד.']) list.append(el('li', '', line));
    const row = el('div', 'ny-two');
    const start = button('לבדוק את הרכב ◂');
    start.dataset.act = 'start';
    const skip = button('לדלג על הנהיגה', 'pp-btn secondary');
    skip.dataset.act = 'skip';
    row.append(start, skip);
    card.append(list, row);
    root.append(card);
    start.focus({ preventScroll: true });
    expose('__ny', { kind: 'drive', want: 'start' });
    onClose(() => {
      expose('__ny', null);
      expose('__nyDrive', null);
    });
    const go1 = await new Promise((resolve) => {
      start.addEventListener('click', () => resolve(true), { once: true });
      skip.addEventListener('click', () => resolve(false), { once: true });
    });
    fx.click();
    if (!go1) return close({ skipped: true });
    card.remove();

    // ---------- The scene ----------
    const ui = stageCard(root, { eyebrow: DRIVE.tag, title: mountain ? 'ערב בחולות, לפני החרמון' : 'ערב בחולות' });
    ui.show();
    ui.card.classList.add('ny-drive');
    ui.say('ארבע נקודות לפני שמתניעים. {תלחץ|תלחצי} על כל אחת.');
    const view = mountView(ui.view, { sky: 'dusk', fov: 52, shadow: 0, people: true, far: 420 });
    expose('__nyView', view);
    onClose(() => view.dispose());
    view.fitFov = (a) => clamp((2 * Math.atan(Math.tan(0.62) / a) * 180) / Math.PI, 48, 72);
    view.resize();
    const steep = makeRoute(STEEP);
    const gentle = makeRoute(GENTLE);
    let route = steep;
    const land = buildDunes(view.scene, [steep, gentle]);
    const lead = rider(view, { paint: '#b59a63', lead: true });
    const backs = [rider(view, { paint: '#8f8a5c' }), rider(view, { paint: '#a98d5e' })];
    lead.s = 8;
    backs[0].s = -5;
    backs[1].s = -17;
    for (const r of [lead, ...backs]) r.set(route, 1);
    const beam = new THREE.SpotLight('#ffe9bd', 0, 46, 0.52, 0.65, 1.1);
    lead.jeep.group.add(beam, beam.target);
    beam.position.set(1.9, 1.15, 0);
    beam.target.position.set(16, -0.9, 0);
    lead.jeep.mat.lamp.emissiveIntensity = 1;

    // Dust behind the wheels.
    const dustMat = new THREE.SpriteMaterial({ map: glowTexture('rgba(226, 192, 140, 0.55)'), transparent: true, depthWrite: false });
    const dust = Array.from({ length: 26 }, () => {
      const s = new THREE.Sprite(dustMat.clone());
      s.visible = false;
      view.scene.add(s);
      return { s, t: 9 };
    });
    let puff = 0;
    const kick = (r) => {
      const d = dust[puff++ % dust.length];
      const { p, t, right } = route.at(r.s - 1.7, r.d + (puff % 2 ? 0.8 : -0.8));
      d.s.position.copy(p).addScaledVector(t, -0.4).addScaledVector(right, Math.random() * 0.3);
      d.s.position.y += 0.25;
      d.t = 0;
      d.s.visible = true;
    };
    let nextPuff = 0;
    const effects = (dt) => {
      nextPuff -= dt * lead.v;
      if (nextPuff < 0 && lead.v > 1) {
        nextPuff = 1.3;
        kick(lead);
      }
      for (const d of dust) {
        if (!d.s.visible) continue;
        d.t += dt;
        d.s.scale.setScalar(0.6 + d.t * 2);
        d.s.position.y += dt * 0.5;
        d.s.material.opacity = Math.max(0, 0.42 * (1 - d.t / 1.3));
        if (d.t > 1.3) d.s.visible = false;
      }
    };
    view.onFrame(effects);

    // ---------- Four points before starting ----------
    const base = lead.jeep.group;
    base.updateMatrixWorld(true);
    const world = (x, y, z) => base.localToWorld(new THREE.Vector3(x, y, z));
    const tall = view.aspect < 1;
    const c0 = tall ? world(2.5, 1.9, 5.3) : world(3.7, 1.9, 5.6);
    const l0 = world(tall ? 0.15 : 0.3, tall ? 0.75 : 0.95, 0);
    await moveCamera(view, { pos: c0.toArray(), look: l0.toArray() }, 0);
    const POINTS = [
      ['tires', 'צמיגים', world(WHEEL.rx, 0.45, 1.0), 'לחץ האוויר טוב, ואין חתך בצמיג.'],
      ['oil', 'שמן ומים', world(1.4, tall ? 1.6 : 1.35, 0.3), 'השמן בין שני הסימנים, והמים במקום.'],
      ['lights', 'אורות', world(2.1, tall ? 0.8 : 0.98, 0.66), 'שני הפנסים עובדים. מי שמאחור צריך לראות אותך.'],
      ['load', 'ציוד על הגג', world(-0.9, 2.2, 0.4), 'רצועה אחת הייתה רפויה. עכשיו היא מהודקת.'],
    ];
    ui.steps(4, 0);
    ui.rule('בדיקה לפני יציאה', 'one');
    let checked = 0;
    await new Promise((resolve) => {
      const next = () => {
        const p = POINTS.find((x) => !x.done);
        expose('__ny', { kind: 'check', want: p?.[0] });
      };
      for (const p of POINTS) {
        const s = view.spot({
          at: p[2],
          label: p[1],
          className: 'ny-check',
          onClick: () => {
            if (p.done) return;
            p.done = true;
            s.node.classList.add('good');
            s.node.textContent = `✓ ${p[1]}`;
            ui.say(p[3]);
            checked++;
            ui.steps(4, checked);
            noise(0.05, { freq: 1400, q: 2, volume: 0.18 });
            if (p[0] === 'lights') beam.intensity = 60;
            next();
            if (checked === 4) wait(1300).then(resolve);
          },
        });
        s.node.dataset.act = p[0];
        p.spot = s;
      }
      next();
      POINTS[0].spot.node.focus({ preventScroll: true });
    });
    POINTS.forEach((p) => p.spot.remove());

    // ---------- The rear camera ----------
    const back = new THREE.PerspectiveCamera(34, 2.4, 0.1, 420);
    const mirror = el('div', 'ny-mirror');
    mirror.append(el('small', '', 'מאחור'));
    view.box.append(mirror);
    view.after = () => {
      const [W, H] = view.size;
      const w = Math.min(W * 0.42, 260);
      const h = w / 2.4;
      const x = (W - w) / 2;
      const y = H - h - 10;
      mirror.style.width = `${w}px`;
      mirror.style.height = `${h}px`;
      const { p, t } = route.at(lead.s - 2.4, lead.d * 0.6);
      back.position.set(p.x, p.y + 1.9, p.z);
      back.lookAt(p.x - t.x * 12, p.y + 0.9 - t.y * 12, p.z - t.z * 12);
      const r = view.renderer;
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(view.scene, back);
      r.setScissorTest(false);
      r.setViewport(0, 0, W, H);
    };

    // ---------- Driving ----------
    const pads = el('div', 'ny-pads');
    const left = holdButton('◀ שמאלה', ['ArrowLeft', 'KeyA'], 'pp-btn secondary ny-hold');
    const gas = holdButton('גז', ['ArrowUp', 'KeyW', 'Space']);
    const right = holdButton('ימינה ▶', ['ArrowRight', 'KeyD'], 'pp-btn secondary ny-hold');
    onClose(() => [left, gas, right].forEach((h) => h.off()));
    pads.append(left.node, gas.node, right.node);
    const gauge = paceGauge(['צמודים מדי', 'השיירה איתך', 'הם רחוקים'], { lo: 0.55, hi: 2.1, max: 4 });
    ui.panel.append(gauge.node, pads);
    ui.rule('שיירה של שלושה', 'one');
    ui.steps(0);
    let steer = 0;
    let hits = 0;
    let lostFor = 0;
    let moving = false;
    let stopAt = Infinity;
    let soft = 0;
    const pits = [
      { s: steep.fork - 34, d: 1.25, text: 'בור מימין. {קח|קחי} שמאלה.', done: false },
      { s: 0, d: -1.25, text: 'אבנים משמאל. {קח|קחי} ימינה.', done: false, later: true },
    ];
    const pitMesh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(38, 22, 8, 0.95)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    pitMesh.scale.set(1.7, 1.35, 1);
    const rocks = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: '#8b7a62', roughness: 1 });
    for (const [x, z, k] of [[0, 0, 0.42], [0.55, 0.25, 0.28], [-0.45, 0.35, 0.3], [0.15, -0.5, 0.24]]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(k, 0), stone);
      m.position.set(x, k * 0.55, z);
      rocks.add(m);
    }
    bake(rocks);
    view.scene.add(pitMesh, rocks);
    const lay = (mesh, s, d, flat) => {
      const { p } = route.at(s, d);
      mesh.position.set(p.x, p.y + (flat ? 0.05 : 0), p.z);
      if (flat) mesh.rotation.x = -Math.PI / 2;
    };
    lay(pitMesh, pits[0].s, pits[0].d, true);
    rocks.visible = false;

    const calls = [];
    const call = (text, loud = false) => {
      ui.say(`הנווט: "${T(text)}"`);
      tone(loud ? 520 : 900, 0.06, { volume: 0.08 });
    };
    const cam = view.camera;
    const camPos = cam.position.clone();
    const camLook = l0.clone();
    let settle = 0;
    const drive = (dt) => {
      settle = Math.min(1, settle + dt * 0.7);
      if (moving) {
        steer += ((right.on ? 1 : 0) - (left.on ? 1 : 0) - steer) * Math.min(1, dt * 6);
        const wantV = stopAt - lead.s < 7 ? Math.max(0, (stopAt - lead.s) * 0.9) : gas.on ? FAST : CRUISE;
        const { t } = route.at(lead.s);
        const slope = 1 - clamp(t.y, -0.3, 0.5) * 0.75;
        soft = Math.abs(lead.d) > 2.5 ? Math.min(1, soft + dt * 3) : Math.max(0, soft - dt * 3);
        const target = wantV * slope * (1 - soft * 0.55);
        lead.v += clamp(target - lead.v, -9 * dt, (gas.on ? 3.6 : 2.4) * dt);
        lead.v = Math.max(0, lead.v);
        lead.s += lead.v * dt;
        // In a bend the car drifts to the outside, more when it is fast.
        const drift = -route.bend(lead.s) * lead.v * lead.v * 0.2;
        lead.d = clamp(lead.d + (steer * 2.5 * Math.min(1, lead.v / 4) + drift) * dt, -4, 4);
        for (const pit of pits) {
          if (pit.done || pit.off) continue;
          if (Math.abs(lead.s + 1.2 - pit.s) < 0.9 && Math.abs(lead.d - pit.d) < 1.35) {
            pit.done = true;
            hits++;
            lead.jolt = 0.16;
            lead.v *= 0.45;
            fx.bad();
            call('אוי. עוד אחת כזאת והציוד על הגג אצל מי שמאחור.', true);
          }
        }
        let ahead = lead.s;
        backs.forEach((b, i) => {
          const gap = ahead - b.s;
          const cap = b.slow && route === steep && b.s > steep.fork - 2 && b.s < steep.fork + 46 ? 2.3 : FOLLOW;
          const target = clamp((gap - 9) * 0.9, 0, cap);
          b.v += clamp(target - b.v, -8 * dt, 2.6 * dt);
          b.s += b.v * dt;
          b.d += ((i ? 0.25 : -0.2) - b.d) * dt;
          ahead = b.s;
        });
        const gap = lead.s - backs[1].s;
        gauge.set(gap / 24);
        if (gap > 62) lostFor += dt;
        while (calls.length && lead.s > calls[0][0]) {
          const [, run] = calls.shift();
          run(gap);
        }
        expose('__nyDrive', { s: lead.s, d: lead.d, v: lead.v, gap, bend: route.bend(lead.s + 6), length: route.length, pit: pits.find((p) => !p.off && !p.done && p.s > lead.s && p.s - lead.s < 24)?.d ?? null });
      }
      lead.set(route, dt, moving ? steer : 0);
      for (const b of backs) b.set(route, dt);
      const { p } = route.at(lead.s - 8.2, lead.d * 0.55);
      const h = 3.1 + Math.max(0, land.height(p.x, p.z) - p.y);
      const wantPos = new THREE.Vector3(p.x, p.y + h, p.z);
      const f = route.at(lead.s + 7, lead.d * 0.6);
      const wantLook = new THREE.Vector3(f.p.x, f.p.y + 0.6, f.p.z);
      const k = settle < 1 ? Math.min(1, dt * (1.5 + settle * 6)) : Math.min(1, dt * 8);
      camPos.lerp(wantPos, k);
      camLook.lerp(wantLook, k);
      cam.position.copy(camPos);
      cam.lookAt(camLook);
      cam.userData.look = camLook.clone();
    };
    const offDrive = view.onFrame(drive);

    expose('__ny', { kind: 'driving' });
    gas.node.focus({ preventScroll: true });
    call('יצאנו. השניים מאחור רואים רק אותך.');
    moving = true;
    stopAt = steep.fork;
    calls.push(
      [13, () => call('פיתול שמאלה. בלי גז.')],
      [pits[0].s - 21, () => call(pits[0].text, true)],
      [pits[0].s + 5, (gap) => call(gap > 45 ? 'הם נשארו מאחור. {תוריד|תורידי} גז.' : 'עכשיו ימינה, ואז פיצול.')],
    );
    const reach = (s) =>
      new Promise((resolve) => {
        const off = view.onFrame(() => {
          if (lead.s >= s) {
            off();
            resolve();
          }
        });
      });
    await reach(steep.fork - 0.9);
    moving = false;
    lead.v = 0;

    // ---------- The fork ----------
    pads.hidden = gauge.node.hidden = true;
    // On the way in, the steep one goes straight on to the right of the gentle one or to its left: read it from the routes.
    const side = (() => {
      const o = steep.at(steep.fork).p.clone();
      const t = steep.list[steep.fork - 6].t;
      const cross = (r) => {
        const q = r.list[r.fork + 18].p;
        return t.x * (q.z - o.z) - t.z * (q.x - o.x);
      };
      return cross(steep) > cross(gentle) ? 'right' : 'left';
    })();
    ui.say(side === 'right' ? 'פיצול. הנווט: "ימינה קצר ותלול. שמאלה ארוך ומתון. מה בוחרים?"' : 'פיצול. הנווט: "שמאלה קצר ותלול. ימינה ארוך ומתון. מה בוחרים?"');
    expose('__ny', { kind: 'fork', want: 'gentle', bad: 'steep' });
    const k = await pick(ui.panel, ['ארוך ומתון. כולם יעברו', 'קצר ותלול. נרוויח שתי דקות'], { data: ['gentle', 'steep'] });
    pads.hidden = gauge.node.hidden = false;
    expose('__ny', { kind: 'driving' });
    if (k === 0) {
      const before = lead.s;
      route = gentle;
      lead.s = gentle.fork - (steep.fork - before);
      backs.forEach((b) => (b.s += gentle.fork - steep.fork));
      pits[1].s = gentle.length - 62;
      call('בחירה טובה. לאט, והחול יחזיק.');
    } else {
      backs.forEach((b) => (b.slow = true));
      pits[1].s = steep.length - 62;
      call('תלול. {תן|תני} גז עכשיו, ואחרי הפסגה מחכים להם.');
      calls.push([steep.fork + 40, () => call('הרכב האחרון מחליק למטה ומנסה שוב. בלי גז, שיספיקו.', true)]);
    }
    rocks.visible = true;
    lay(rocks, pits[1].s, pits[1].d, false);
    calls.push(
      [pits[1].s - 21, () => call(pits[1].text, true)],
      [pits[1].s + 6, (gap) => call(gap > 45 ? 'אני לא רואה פנסים מאחור. {תוריד|תורידי} גז.' : 'רואים מדורה. זה שלנו.')],
    );
    // Evening falls: the light goes down slowly along the second half.
    const lights = [];
    view.scene.traverse((o) => {
      if (o.isLight && o !== beam) lights.push([o, o.intensity]);
    });
    const s0 = lead.s;
    const offDusk = view.onFrame(() => {
      const u = clamp01((lead.s - s0) / (route.length - s0 - 20));
      for (const [l, i] of lights) l.intensity = i * (1 - 0.62 * u);
      beam.intensity = 60 + 130 * u;
      view.renderer.toneMappingExposure = 1 - 0.18 * u;
    });

    // ---------- The camp ----------
    const camp = new THREE.Group();
    const end = route.at(route.length - 4, 6.4).p.clone();
    end.y = land.height(end.x, end.z);
    camp.position.copy(end);
    view.scene.add(camp);
    const wood = new THREE.MeshStandardMaterial({ color: '#5a3b20', roughness: 1 });
    for (let i = 0; i < 5; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.95, 7), wood);
      log.rotation.set(1.25, (i / 5) * Math.PI * 2, 0);
      log.position.y = 0.16;
      camp.add(log);
    }
    const flames = [0, 1, 2].map((i) => {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.26 - i * 0.05, 0.95 - i * 0.18, 9), new THREE.MeshBasicMaterial({ color: ['#ff8a2a', '#ffb638', '#ffe48a'][i], transparent: true, opacity: 0.85, toneMapped: false }));
      f.position.y = 0.5 - i * 0.06;
      camp.add(f);
      return f;
    });
    const fire = new THREE.PointLight('#ff9b45', 22, 17, 1.6);
    fire.position.y = 1.1;
    camp.add(fire);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255, 150, 60, 0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(5);
    halo.position.y = 0.8;
    camp.add(halo);
    let ft = 0;
    view.onFrame((dt) => {
      ft += dt;
      flames.forEach((f, i) => {
        f.scale.set(1 + Math.sin(ft * 9 + i * 2) * 0.12, 1 + Math.sin(ft * 11 + i) * 0.2, 1);
        f.rotation.y = ft * (2 + i);
      });
      fire.intensity = 21 + Math.sin(ft * 13) * 3 + Math.sin(ft * 7.3) * 3;
    });
    const friends = [mate('a', ''), mate('b', ''), extra(), extra()];
    friends.forEach((p, i) => {
      const a = -0.5 + i * 0.95;
      view.crowd.add(p);
      const x = end.x + Math.cos(a) * 2.1;
      const z = end.z + Math.sin(a) * 2.1;
      p.place(x, z, Math.atan2(end.x - x, end.z - z));
      p.group.position.y = land.height(x, z);
      p.setPose(i % 2 ? 'stand' : 'arms-crossed');
    });

    await wait(500);
    moving = true;
    stopAt = route.length - 3;
    await reach(stopAt - 1);
    const gap = lead.s - backs[1].s;
    pads.remove();
    gauge.node.remove();
    left.on = right.on = gas.on = false;
    const together = gap < 45 && lostFor < 6;
    expose('__ny', null);
    if (!together) {
      ui.rule('מחכים לשיירה', 'you');
      ui.say('עצרת ליד המדורה. מאחור עוד חושך. עכשיו מחכים.');
    }
    // The others come in, wherever they were.
    await new Promise((resolve) => {
      let t = 0;
      const off = view.onFrame((dt) => {
        t += dt * 1;
        if (!together) backs.forEach((b) => (b.v = Math.max(b.v, 9)));
        if (lead.s - backs[1].s < 24 || t > 9) {
          off();
          resolve();
        }
      });
    });
    moving = false;
    offDrive();
    offDusk();
    view.after = null;
    mirror.remove();
    const near = route.at(route.length - 1, view.aspect < 1 ? 16 : 14).p.clone();
    near.y = Math.max(land.height(near.x, near.z), end.y) + 1.9;
    beam.intensity = 45;
    const to = end.clone();
    to.y += view.aspect < 1 ? 0.7 : 1.0;
    cam.userData.look = camLook.clone();
    await moveCamera(view, { pos: near.toArray(), look: to.toArray() }, 1.8);
    fx.done();
    ui.rule(together ? 'שלושה יצאו, שלושה הגיעו' : 'הגעתם, אבל לא ביחד', together ? 'done' : 'you');
    ui.say(together ? `${DRIVE.motto}` : 'היית מהיר{|ה}. מי שמאחור נסע לבד בחושך. בפעם הבאה מסתכלים אחורה.');
    ui.panel.append(el('p', 'ny-small', together ? DRIVE.mottoSource : `${DRIVE.motto} · ${DRIVE.mottoSource}`), el('p', 'ny-small', DRIVE.ending));
    await go(ui.panel, 'סוף ◂');
    close({ skipped: false, together, hits });
  });
}
