import { THREE, mountView, buildYard } from './view3d.js';
import { createJeep, tintParts, glowPart, PARTS } from './jeep.js';
import { screen, el, button, introCard, holdButton, go, expose, wait, clamp, pick1, stageCard, fx } from './kit.js';
import { noise } from '../../pilot-path/shared/fx.js';

// The crawl under two vehicles. The account (March 2025): two vehicles, the staff asks for two parts, and you signal that you
// found them; the picture was on the third page. Which parts, and how they look, is the game's own: a general 4×4.

const S = 1.5; // the cars stand a little high, so there is room to look around
const LONG = 2.35 * S; // from the middle of a car to its bumper
const GAP = 1.5;
const CAR_A = 0;
const CAR_B = LONG * 2 + GAP;
const START = CAR_A - LONG - 0.35;
const END = CAR_B + LONG + 0.2;
const TARGETS_B = ['reardiff', 'frontshaft', 'frontdiff'];
const HINTS = {
  center: 'קופסה באמצע הרכב, אחרי תיבת ההילוכים. יוצאים ממנה שני גלים, אחד קדימה ואחד אחורה.',
  reardiff: 'כדור מתכת באמצע הסרן האחורי. גל ההינע האחורי נכנס אליו. המנוע תמיד בצד השני.',
  frontdiff: 'כדור מתכת על הסרן הקדמי, קצת הצידה, מתחת למנוע.',
  frontshaft: 'מוט ארוך ועגול שיוצא מהקופסה האמצעית לכיוון המנוע.',
};

/** Resolves to { found, wrong, seconds, targets, wrongParts: [ids] }. */
export function crawl(game, { knows }) {
  return screen(game, 'ny-full', async (root, close, { onClose }) => {
    const ui = stageCard(root, { eyebrow: 'יום ב׳ · בוקר', title: 'מתחת לרכב' });
    await introCard(ui.card, {
      eyebrow: 'יום ב׳, בוקר · זחילה מתחת לשני רכבים',
      title: 'למצוא שני חלקים',
      lines: [
        'עדות, מרץ 2025: זוחלים מתחת לשני רכבים, מחפשים שני חלקים שהסגל ביקש, ומסמנים שמצאתם. התמונה הייתה בדף הרכב.',
        '{אתה זוחל|את זוחלת} על הגב ו{מסתכל|מסתכלת} למעלה. {הגעת לחלק? תלחץ|הגעת לחלק? תלחצי} עליו, ואז {תרים|תרימי} יד.',
        knows ? 'למדת את דף הרכב, אז החלקים צבועים חלש בצבעים שהיו בדף.' : 'לא למדת את דף הרכב. {תסתכל|תסתכלי} מה מחובר למה.',
      ],
      keys: [
        { keys: ['↑', '↓'], text: 'לזחול קדימה ואחורה (או הכפתורים)' },
        { keys: ['←', '→'], text: 'להסתכל לצדדים (או גרירה על התמונה)' },
        { keys: ['רווח'], text: 'להצביע על מה שבאמצע המסך (או לחיצה על החלק)' },
      ],
      startLabel: 'שוכבים על הגב',
      note: '<b>בטיחות:</b> הרכבים כאן עומדים על ארבעה גלגלים, חסומים וכבויים. לעולם לא נכנסים מתחת לרכב שמוגבה על ג׳ק. החלקים והשרטוט הם של רכב 4×4 כללי, של המשחק.',
    });
    ui.show();
    const view = mountView(ui.view, { fov: 74, shadow: 9, near: 0.02 });
    expose('__nyView', view);
    onClose(() => {
      view.dispose();
      forward.off();
      backward.off();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKey);
      expose('__ny', null);
    });
    view.fitFov = (aspect) => clamp(aspect < 1 ? 88 : 76, 60, 90);
    view.resize();
    buildYard(view.scene);
    const lampLight = new THREE.PointLight('#fff1d0', 2.4, 4.5, 1.3);
    view.scene.add(lampLight);
    view.scene.add(new THREE.AmbientLight('#cbb692', 0.75));

    const make = (x, options, flip) => {
      const jeep = createJeep(options);
      jeep.group.scale.setScalar(S);
      jeep.group.position.x = x;
      if (flip) jeep.group.rotation.y = Math.PI;
      view.scene.add(jeep.group);
      tintParts(jeep, knows ? 0.12 : 0);
      return jeep;
    };
    // The first car looks the way you crawl, the second one stands the other way round.
    const cars = [make(CAR_A, { paint: '#c3a873', rack: false }, false), make(CAR_B, { paint: '#7f8a63', skid: true, rack: false }, true)];
    for (const car of cars) {
      for (const [x, z] of [[1.3 + 0.44, 0.8], [1.3 + 0.44, -0.8]]) {
        const chock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.2), new THREE.MeshStandardMaterial({ color: '#e8b423', roughness: 0.7 }));
        chock.position.set(x, 0.065, z);
        car.group.add(chock);
      }
    }
    const targets = ['center', (import.meta.env.DEV && window.__nyTarget) || pick1(TARGETS_B)];
    const r = { found: 0, wrong: 0, wrongParts: [], targets, seconds: 0 };

    // Controls.
    const controls = el('div', 'ny-crawl-controls');
    const forward = holdButton('▲ לזחול', ['ArrowUp', 'KeyW']);
    const backward = holdButton('▼ אחורה', ['ArrowDown', 'KeyS'], 'pp-btn secondary ny-hold');
    const point = button('☝ זה החלק?', 'pp-btn secondary ny-point');
    controls.append(forward.node, backward.node, point);
    ui.panel.append(controls);
    const ask = el('div', 'ny-ask');
    ask.hidden = true;
    ui.panel.append(ask);
    const cross = el('div', 'ny-crosshair');
    view.box.append(cross);
    const map = el('div', 'ny-crawl-map');
    const dot = el('i');
    map.append(el('span', '', 'רכב 1'), el('span', '', 'רכב 2'), dot);
    view.box.append(map);

    let x = START;
    let yaw = 0;
    let pitch = 0.92;
    let bob = 0;
    let busy = false;
    const look = { left: false, right: false };
    let stepSound = 0;

    const currentCar = () => (x < (CAR_A + CAR_B) / 2 ? 0 : 1);
    const need = () => targets[r.found];

    function selectAt(clientX, clientY) {
      if (busy || r.found >= 2) return;
      const car = cars[r.found];
      const other = cars[1 - r.found];
      const hit = view.hit(clientX, clientY, [...car.hits, ...other.hits]);
      let node = hit?.object ?? null;
      while (node && !node.userData.part) node = node.parent;
      if (!node || hit.distance > 2.6) {
        ui.say('שם אין חלק. {תתקרב|תתקרבי} או {תכוון|תכווני} טוב יותר.');
        return;
      }
      if (other.hits.includes(node)) {
        ui.say(r.found === 0 ? 'זה כבר הרכב השני. החלק הראשון נמצא ברכב הראשון.' : 'זה הרכב הראשון. החלק השני נמצא ברכב השני.');
        return;
      }
      confirm(car, node.userData.part);
    }

    async function confirm(car, id) {
      busy = true;
      forward.on = backward.on = false;
      glowPart(car, id, '#ffffff', 0.55);
      fx.click();
      controls.hidden = true;
      ask.hidden = false;
      ask.innerHTML = '';
      ui.say('החלק הזה מסומן. להרים יד?');
      expose('__ny', { kind: 'crawl', confirm: id, need: need() });
      const yes = await new Promise((resolve) => {
        const a = button('✋ להרים יד, זה הוא', 'pp-btn');
        const b = button('עוד לא, להמשיך לחפש', 'pp-btn secondary');
        a.dataset.act = 'raise';
        b.dataset.act = 'keep';
        a.addEventListener('click', () => resolve(true));
        b.addEventListener('click', () => resolve(false));
        ask.append(a, b);
        a.focus({ preventScroll: true });
      });
      ask.hidden = true;
      controls.hidden = false;
      expose('__ny', { kind: 'crawl', search: true });
      if (!yes) {
        glowPart(car, id, PARTS[id].color, knows ? 0.12 : 0);
        ui.say(`{תמשיך|תמשיכי} לחפש: ${PARTS[need()].short ?? PARTS[need()].name}.`);
        busy = false;
        return;
      }
      if (id === need()) {
        glowPart(car, id, '#38d17a', 0.8);
        fx.ok();
        r.found++;
        map.dataset.found = String(r.found);
        ui.steps(2, r.found);
        ui.say(`"נכון. ${PARTS[id].name}."${r.found === 1 ? ' עכשיו לרכב השני.' : ''}`);
        await wait(1500);
        if (r.found === 1) brief();
        else finish();
      } else {
        glowPart(car, id, '#ff4a3a', 0.8);
        fx.bad();
        r.wrong++;
        r.wrongParts.push(id);
        const count = r.wrongParts.length;
        ui.say(`"לא. זה ${PARTS[id].name}."${count % 2 === 0 ? ` ${HINTS[need()]}` : ` {תחפש|תחפשי}: ${PARTS[need()].short ?? PARTS[need()].name}.`}`);
        await wait(count % 2 === 0 ? 2600 : 1500);
        glowPart(car, id, PARTS[id].color, knows ? 0.12 : 0);
      }
      busy = false;
    }

    function brief() {
      const id = need();
      ui.rule(`רכב ${r.found + 1} · למצוא: ${PARTS[id].short ?? PARTS[id].name}`, 'one');
      ui.say(r.found === 0 ? `המגבש כורע ליד הרכב: "${PARTS[id].short ?? PARTS[id].name}. {תמצא|תמצאי} ותסמן לי."`.replace('ותסמן', '{ותסמן|ותסמני}') : `"ברכב השני: ${PARTS[id].name}. שים לב, הוא עומד הפוך."`.replace('שים', '{שים|שימי}'));
    }

    const onKey = (e) => {
      const down = e.type === 'keydown';
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') look.left = down;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') look.right = down;
      else if (e.code === 'Space' && down && !e.repeat && !busy) {
        e.preventDefault();
        centre();
        return;
      } else return;
      if (!busy) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKey);
    const centre = () => {
      const b = view.canvas.getBoundingClientRect();
      selectAt(b.left + b.width / 2, b.top + b.height / 2);
    };
    point.addEventListener('click', centre);
    view.pointer({
      tap: (e) => selectAt(e.clientX, e.clientY),
      drag: (dx, dy) => {
        yaw = clamp(yaw + dx * 0.004, -0.95, 0.95);
        pitch = clamp(pitch + dy * 0.004, 0.25, 1.45);
      },
    });
    expose('__nyCrawl', { get x() { return x; }, set x(v) { x = v; }, cars, look: (y, p) => ((yaw = y), (pitch = p)), view });

    const dir = new THREE.Vector3();
    view.onFrame((dt) => {
      const move = busy ? 0 : (forward.on ? 1 : 0) - (backward.on ? 0.8 : 0);
      if (move) {
        x = clamp(x + move * dt * 0.78, START, END);
        bob += dt * 5.2;
        stepSound -= dt;
        if (stepSound <= 0) {
          stepSound = 0.62;
          noise(0.3, { freq: 700, q: 0.6, volume: 0.06, attack: 0.08 });
        }
      }
      if (look.left) yaw = clamp(yaw + dt * 1.2, -0.95, 0.95);
      if (look.right) yaw = clamp(yaw - dt * 1.2, -0.95, 0.95);
      r.seconds += dt;
      const y = 0.21 + Math.abs(Math.sin(bob)) * 0.014;
      view.camera.position.set(x, y, 0.07 + Math.sin(bob) * 0.02);
      dir.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw));
      view.camera.up.set(0, 1, 0);
      view.camera.lookAt(view.camera.position.x + dir.x, view.camera.position.y + dir.y, view.camera.position.z + dir.z);
      view.camera.rotateZ(Math.sin(bob) * 0.012);
      lampLight.position.set(x + 0.25, 0.3, 0.1);
      dot.style.insetInlineStart = `${((x - START) / (END - START)) * 100}%`;
      map.dataset.car = String(currentCar());
    });
    ui.steps(2, 0);
    brief();
    forward.node.focus({ preventScroll: true });
    expose('__ny', { kind: 'crawl', search: true });

    async function finish() {
      controls.remove();
      r.seconds = Math.round(r.seconds);
      ui.rule('שני חלקים, שני רכבים', 'done');
      fx.done();
      ui.say(r.wrong ? `מצאת את שניהם, אחרי ${r.wrong === 1 ? 'סימון שגוי אחד' : `${r.wrong} סימונים שגויים`}.` : 'שני חלקים, בלי אף סימון שגוי.');
      await go(ui.panel, 'זוחלים החוצה ◂');
      close(r);
    }
  });
}
