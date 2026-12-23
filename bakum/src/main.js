import '../../shared/engine/game.css';
import '../../shared/engine/field.css';
import './style.css';
import * as THREE from 'three';
import { buildWorld, SPOTS } from './world.js';
import { createSky } from '../../shared/engine/sky.js';
import { createPeople, setHall, placeQueues, placeFamilies } from './team.js';
import { runFlow, STEPS, initPlayer } from './flow.js';
import { factCard } from './tasks.js';
import { CARDS, STATIONS, ASSIGNMENTS } from './content.js';
import { unlock } from '../../shared/achievements.js';
import { Crowd } from '../../shared/engine/people.js';
import { enableCloseUps } from '../../shared/engine/detail.js';
import { loop, mountMuteButton, play, preload } from '../../shared/engine/sound.js';
import { Player } from '../../shared/engine/player.js';
import { Interactions } from '../../shared/engine/interactions.js';
import { createUI } from '../../shared/engine/ui.js';
import { loadSave, writeSave, clearSave } from '../../shared/save.js';

async function loadFonts() {
  const fonts = ['400 32px Heebo', '500 32px Heebo', '700 32px Heebo', '800 32px Heebo', '32px "Secular One"'];
  try {
    await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 3500))]);
  } catch {
    // Fall back to system fonts.
  }
}

const $ = (id) => document.getElementById(id);

async function start() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('new')) clearSave();
  const save = params.has('new') ? null : loadSave();
  const resuming = save?.stage === 'bakum';
  const devStep = import.meta.env.DEV ? params.get('step') : null;
  if (import.meta.env.DEV && params.has('emergency')) window.__bakumForce = { ...(window.__bakumForce ?? {}), emergency: params.get('emergency') === '1' };
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname);

  await loadFonts();

  // ---------- Renderer & scene ----------

  const canvas = $('game');
  const touchDevice = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, touchDevice ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 700);

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const horizontal = THREE.MathUtils.degToRad(75);
    camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontal / 2) / camera.aspect)), 70, 95);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const world = buildWorld(scene);
  const sky = createSky(scene, world.floodlights);
  sky.setTime('day');
  scene.fog.far = 220;
  const crowd = new Crowd(scene);
  enableCloseUps(crowd);
  const player = new Player(camera, canvas, world, crowd);
  const interactions = new Interactions(camera, world);
  const people = createPeople(crowd);
  setHall(people, world, 'morning');
  placeQueues(people, false);
  placeFamilies(people, false);

  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#f2c94c', toneMapped: false, fog: false }));
  marker.scale.y = 1.5;
  marker.visible = false;
  scene.add(marker);

  // ---------- UI ----------

  const overlay = $('click-to-play');
  let started = false;
  let lockFailed = false;
  let lockFromOverlay = false;
  const ui = createUI({
    onModalChange(open) {
      document.body.classList.toggle('modal-open', open);
      player.enabled = !open;
      if (open) player.unlock();
      else player.lock();
      updateOverlay();
    },
  });

  // ---------- Game state ----------

  const state = { step: 'home', ...(save?.state ?? {}) };

  // The sticker sheet in the corner: which stations were registered.
  const sheetEl = $('sheet');
  const sheetList = $('sheet-list');
  const hud = {
    showSheet() {
      sheetEl.hidden = false;
      hud.updateSheet();
    },
    hideSheet() {
      sheetEl.hidden = true;
    },
    updateSheet() {
      sheetList.innerHTML = '';
      for (const s of STATIONS) {
        const li = document.createElement('li');
        const done = Boolean(state.done?.[s.key]);
        li.className = done ? 'done' : '';
        li.title = s.name;
        const icon = document.createElement('span');
        icon.className = 'bk-hud-icon';
        icon.textContent = s.icon;
        const name = document.createElement('span');
        name.className = 'bk-hud-name';
        name.textContent = s.short;
        const mark = document.createElement('b');
        mark.textContent = done ? '✓' : '·';
        li.append(icon, name, mark);
        sheetList.append(li);
      }
      const n = STATIONS.filter((s) => state.done?.[s.key]).length;
      $('sheet-count').textContent = `${n}/${STATIONS.length}`;
    },
  };
  sheetEl.addEventListener('click', () => sheetEl.classList.toggle('open'));

  function updateOverlay() {
    overlay.hidden = !started || player.touch || lockFailed || player.locked || ui.modalOpen;
  }
  document.addEventListener('pointerlockchange', updateOverlay);
  document.addEventListener('pointerlockerror', () => {
    if (lockFromOverlay) {
      lockFailed = true;
      player.dragLook = true;
      ui.toast('אפשר להסתכל מסביב בגרירה עם העכבר');
    }
    lockFromOverlay = false;
    updateOverlay();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    lockFromOverlay = true;
    player.lock();
  });
  $('touch-controls').hidden = !player.touch;

  const pending = new Map();
  const tickers = new Set();
  let target = null;

  const game = {
    scene,
    ui,
    hud,
    player,
    people,
    world,
    sky,
    crowd,
    state,
    setClock(label, minutes) {
      if (label !== undefined) $('day').textContent = label;
      ui.setClock(minutes);
    },
    setTarget(next) {
      target = next;
    },
    waitInteract(id) {
      return new Promise((resolve) => pending.set(id, resolve));
    },
    /** Resolves with the id of the first of `ids` the player uses. */
    waitAny(ids) {
      return new Promise((resolve) => {
        const finish = (id) => {
          for (const k of ids) pending.delete(k);
          resolve(id);
        };
        for (const id of ids) pending.set(id, () => finish(id));
      });
    },
    waitUntil(fn) {
      return new Promise((resolve) => {
        const ticker = (dt) => {
          if (fn(dt)) {
            tickers.delete(ticker);
            resolve();
          }
        };
        tickers.add(ticker);
      });
    },
    waitZone(test) {
      return game.waitUntil(() => test(player));
    },
    save(step) {
      writeSave({ stage: 'bakum', stageName: 'יום הגיוס', step, state: { ...state } });
    },
  };

  // ---------- Interactions ----------

  function handle(id, person, fallback) {
    const resolve = pending.get(id);
    if (resolve) {
      pending.delete(id);
      resolve();
      return;
    }
    const line = typeof fallback === 'function' ? fallback() : fallback;
    if (!line) return;
    const release = ui.holdModal();
    player.faceTowards(person.position.x, person.position.z, person.position.y + 1.5);
    ui.talk(person.name, line).finally(release);
  }
  const stationLine = (key) => () => {
    if (!state.done || !state.sheetOrder || state.step === 'home') return 'קודם דף מדבקות, בדלפק באולם.';
    if (state.done[key]) return 'כבר נרשמת כאן. התחנה הבאה במסדרון.';
    return 'רגע, יש תור. עוד שנייה.';
  };
  const staffLines = {
    guard: 'ישר לרחבה. המפקד ליד השולחן יכוון.',
    deposit: 'תיקים גדולים כאן. מקבלים אותם בסוף היום.',
    volunteer: () => {
      if (!state.snack) {
        state.snack = true;
        return 'בוקר טוב! שוקו או מים? ויש עוגיות. בהצלחה היום, אנחנו מתנדבים פה בכל מחזור.';
      }
      return 'עוד עוגייה? קחו, קחו.';
    },
    sergeant: 'התחנות במסדרון. בכל תחנה: מדבקה.',
    sheet: () => (state.sheetOrder && state.step !== 'home' && state.step !== 'gate' ? 'יש לך כבר דף. התחנות במסדרון.' : 'הבא בתור.'),
    check: () => (state.step === 'chain' ? null : 'בדיקת ההשלמה כאן, בסוף התחנות.'),
    photo: stationLine('photo'),
    prints: stationLine('prints'),
    teeth: stationLine('teeth'),
    computer: stationLine('computer'),
    blood: stationLine('blood'),
    nurse: stationLine('vaccine'),
    tags: stationLine('tags'),
    ezer: 'אנחנו כאן כל היום. זה רשות, אף אחד לא חייב.',
    barber: () => (state.hairLong && !state.haircut ? 'תגיע/י אליי אחרי הדיסקיות.' : 'תספורת יפה. הבא!'),
    quarter: 'אפסנאות. לפי התור.',
    officer: 'אני אקרא לך. בינתיים, לשבת.',
    siteSoldier: 'אוטובוס 3. עוד רגע יוצאים.',
    parent: 'אנחנו גאים בך.',
    parent2: 'תשמור/י על עצמך.',
  };
  for (const [id, person] of Object.entries(people.staff)) {
    interactions.add({
      id,
      object: person.hitbox,
      label: () => `לפנות ל${person.name.replace(/^ה/, '')}`,
      priority: () => pending.has(id),
      onInteract: () => handle(id, person, staffLines[id]),
    });
  }
  for (const person of [...people.hall, ...people.uniformed, ...people.queues, ...people.families]) {
    interactions.add({
      id: 'crowd',
      object: person.hitbox,
      label: () => `לדבר עם ${person.name}`,
      enabled: () => person.group.visible && !person.walking,
      onInteract: () => handle('crowd', person, () => person.line ?? (person.name === 'בן משפחה' ? 'בהצלחה! תשמרו על עצמכם.' : 'גם אני מחכה. בהצלחה.')),
    });
  }

  // Chairs in the hall.
  const seatHit = new THREE.MeshBasicMaterial({ visible: false });
  const seatGeo = new THREE.BoxGeometry(0.5, 0.9, 0.5);
  for (const seat of world.seatList) {
    const hit = new THREE.Mesh(seatGeo, seatHit);
    hit.position.set(seat.x, 0.45, seat.z);
    scene.add(hit);
    interactions.add({
      id: 'seat',
      object: hit,
      label: 'לשבת',
      range: 2.4,
      enabled: () => !seat.taken && !player.seat && !ui.modalOpen,
      onInteract: () => {
        player.sit({ ...seat, exit: { x: seat.x, z: seat.z + 0.8 } }, 0);
        seat.taken = true;
        player.onStandUp = () => {
          seat.taken = false;
        };
      },
    });
  }

  // The notice board: cards with sources.
  const POSTER_CARD = { chain: CARDS.sheet, pakal: CARDS.bus, cycle: CARDS.cycle, kochavim: CARDS.kochavim, ofek: CARDS.where };
  for (const poster of world.posterSpots) {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 1.0), seatHit);
    hit.position.set(poster.x + 0.3, 1.8, poster.z);
    scene.add(hit);
    interactions.add({
      id: 'poster',
      object: hit,
      label: `לקרוא: ${poster.title}`,
      range: 3.2,
      onInteract: async () => {
        const release = ui.holdModal();
        await factCard(ui, POSTER_CARD[poster.id], 'לוח המודעות');
        release();
      },
    });
  }
  const vendingHit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 1.0), seatHit);
  vendingHit.position.set(SPOTS.vending.x, 1.1, SPOTS.vending.z);
  scene.add(vendingHit);
  interactions.add({
    id: 'vending',
    object: vendingHit,
    label: 'לקנות משהו לשתות',
    range: 3,
    onInteract: () => {
      ui.toast('בקבוק מים קר. תודה.');
      play('vending', { volume: 0.7 });
    },
  });

  // ---------- Input ----------

  function tryInteract() {
    if (ui.modalOpen || !player.enabled) return;
    interactions.trigger();
  }
  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyE' && !event.repeat) tryInteract();
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0 && player.locked) tryInteract();
  });
  $('action-button').addEventListener('click', tryInteract);
  $('prompt').addEventListener('click', tryInteract);
  const fullscreenButton = $('fullscreen-button');
  fullscreenButton.hidden = !document.fullscreenEnabled;
  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        await screen.orientation?.lock?.('landscape').catch(() => {});
      }
    } catch {
      ui.toast('הדפדפן הזה לא תומך במסך מלא');
    }
  });

  // ---------- Sound: ambience ----------

  mountMuteButton();
  const sounds = { wind: loop('wind'), murmur: loop('murmur'), room: loop('roomtone') };
  function updateAudio() {
    const home = player.z > 100 && player.z < 130;
    const town = player.z >= 130;
    const outside = !home && !town && player.z > 22;
    const inside = !home && !town && !outside;
    sounds.wind.setVolume(outside || town ? 0.3 : 0);
    sounds.murmur.setVolume(inside ? (player.z > -14 ? 0.5 : 0.15) : town ? 0.35 : outside ? 0.05 : 0);
    sounds.room.setVolume(home ? 0.8 : inside ? 1 : 0);
  }

  // ---------- Loop ----------

  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = Math.max(last, now);
    elapsed += dt;

    player.update(dt);
    crowd.update(dt, camera);
    world.update(elapsed);
    sky.update(camera);
    updateAudio();
    for (const ticker of [...tickers]) ticker(dt);

    const item = interactions.update(player);
    ui.setPrompt(ui.modalOpen ? null : item ? interactions.label() : null);

    const t = typeof target === 'function' ? target() : target;
    marker.visible = Boolean(t) && !ui.modalOpen;
    if (t) {
      marker.position.set(t.x, (t.y ?? 2.4) + Math.sin(elapsed * 3) * 0.1, t.z);
      marker.rotation.y = elapsed * 2;
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);
  function advance(seconds) {
    for (let i = 0; i < seconds * 20; i++) frame(last + 50);
  }

  // ---------- Start ----------

  $('fade').classList.add('on');
  $('loading').classList.add('done');
  $('hud').hidden = false;
  started = true;
  unlock('first-steps');

  let startStep = 'home';
  if (devStep && STEPS.includes(devStep)) startStep = devStep;
  else if (resuming) {
    const index = STEPS.indexOf(save.step);
    startStep = STEPS[Math.min(index + 1, STEPS.length - 1)];
  }
  if (startStep !== 'home') {
    // Jumping in the middle (resume or testing): fill in what the earlier parts would have set.
    state.who ??= 'm';
    initPlayer(state);
    state.assignment ??= ASSIGNMENTS[state.who][0];
    state.app ??= false;
    const after = (step) => STEPS.indexOf(startStep) > STEPS.indexOf(step);
    if (after('chain')) for (const s of STATIONS) state.done[s.key] ??= true;
    if (after('check')) state.photoStars ??= 2;
    if (after('quarter')) {
      state.shoeSize ??= Math.ceil(state.foot);
      state.shoeRight ??= true;
      state.listInBag ??= false;
    }
    if (STEPS.indexOf(startStep) >= STEPS.indexOf('chain') && STEPS.indexOf(startStep) <= STEPS.indexOf('check')) {
      hud.showSheet();
      placeQueues(people, true);
    }
    if (after('quarter')) setHall(people, world, 'afternoon');
    if (startStep === 'chain' || startStep === 'check') player.teleport(0, -12, 0);
    if (startStep === 'quarter') player.teleport(0, -16, 0);
    if (startStep === 'officer' || startStep === 'wait') player.teleport(0, -11.5, Math.PI);
    game.setClock('יום הגיוס', state.minutes ?? 9 * 60);
    await ui.fadeIn();
  }
  if (resuming && startStep !== 'home') ui.toast('ממשיכים מאיפה שעצרת');

  preload(['sms', 'achievement', 'vending', 'steps']);
  if (import.meta.env.DEV) {
    window.__bakum = {
      game,
      player,
      people,
      advance,
      renderer,
      pending,
      crowd,
      state,
      interactions,
      target: () => (typeof target === 'function' ? target() : target),
      trigger: (id) => {
        const fn = pending.get(id);
        pending.delete(id);
        fn?.();
      },
    };
  }

  await runFlow(game, startStep);
}

start().catch((error) => {
  console.error(error);
  $('loading').classList.remove('done');
  $('loading').querySelector('p').textContent = 'משהו השתבש בטעינה. נסו לרענן את הדף.';
});
