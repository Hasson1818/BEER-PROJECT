import { createStage, runSteps, pickStart } from './stage.js';
import { buildHomeRoom, HOME_SPOTS } from './home-room.js';
import { loop, preload } from '../../shared/engine/sound.js';
import { roomHum, fx } from './fx.js';

// The common shell of the screenings that start at home, in front of the laptop (מקצועות המחשב, אשכול תעופה,
// דובר צה״ל): the bedroom, the things you can use in it, the room sounds, and small helpers for the steps.
// מיון כלל חמ״ן was the first stage built this way and still has its own copy.

export { HOME_SPOTS };

export const groundTarget = (spot, y = 1.5) => ({ x: spot.x, y, z: spot.z });

export const PREP_ITEMS = [
  { id: 'window', objective: 'לסגור את החלון', line: 'סגרת את החלון. השקט עוזר להתרכז.' },
  { id: 'drawer', objective: 'טלפון למגירה', line: 'הטלפון במגירה. אין הסחות.' },
  { id: 'water', objective: 'בקבוק מים', line: 'יש מים ליד המחשב.' },
  { id: 'paper', objective: 'דף, עט ותעודה', line: 'דף לטיוטה, עט ותעודת זהות.' },
];

/**
 * Build the room and run the steps. options: { id, name, hook, sign, posters, screenTitle, handlers, steps }.
 * `hook` is the dev-only window name for the test bots (window[hook] = game).
 */
export async function startHomeScreening({ id, name, hook, sign, posters, screenTitle, handlers, steps }) {
  const game = await createStage({
    id,
    name,
    time: 'night',
    buildWorld: (scene) => buildHomeRoom(scene, { outside: 'night', theme: 'general', sign, posters, screenTitle }),
    onFrame,
  });
  const { ui, player } = game;

  const use = (key, label, x, y, z, sx, sy, sz, enabled = () => game.pending.has(key)) =>
    game.hitbox(x, y, z, sx, sy, sz, { id: key, label, range: 3.2, enabled, priority: () => game.pending.has(key), onInteract: () => game.trigger(key) });
  use('phone', 'לקרוא את ההודעה', HOME_SPOTS.phone.x - 0.1, 0.75, HOME_SPOTS.phone.z, 0.5, 0.4, 0.5);
  use('window', 'לסגור את החלון', 0, 1.55, -3.2, 2.2, 1.4, 0.5);
  use('drawer', 'להכניס את הטלפון למגירה', 2.2, 0.4, -2.3, 0.5, 0.8, 0.5);
  use('water', 'לקחת בקבוק מים', 2.6, 0.7, 1.55, 0.5, 0.5, 0.5);
  use('paper', 'דף, עט ותעודה מזהה', 1.05, 0.8, -2.7, 0.4, 0.2, 0.4);
  game.hitbox(1.55, 0.7, -1.95, 0.7, 1.0, 0.7, {
    id: 'chair',
    label: 'לשבת ליד השולחן',
    range: 3.2,
    enabled: () => game.pending.has('chair') || game.pending.has('chair-early'),
    priority: () => game.pending.has('chair'),
    onInteract: () => game.trigger('chair') || game.trigger('chair-early'),
  });
  use('laptop', 'לפתוח את המחשב', 1.45, 0.95, -2.85, 0.7, 0.5, 0.5);
  use('door', 'לצאת מהבית', HOME_SPOTS.door.x, 1.1, HOME_SPOTS.door.z - 0.1, 1.2, 2.1, 0.4);
  game.hitbox(-2.25, 0.5, -0.6, 1.5, 0.8, 2.2, { id: 'bed', label: 'המיטה', range: 2.6, onInteract: () => ui.toast('לא עכשיו. אחרי המיון.') });

  const sounds = { room: loop('roomtone'), crickets: loop('crickets'), wind: loop('wind') };
  roomHum(0.03);
  function onFrame() {
    const night = game.sky.time === 'night';
    const closed = game.state.prepared >= 1;
    sounds.room.setVolume(0.7);
    sounds.crickets.setVolume(night ? 0.4 : 0);
    sounds.wind.setVolume(night ? 0 : closed ? 0.03 : 0.12);
  }
  game.resumeSpawn = () => player.teleport(HOME_SPOTS.spawn.x, HOME_SPOTS.spawn.z, 0.5);

  preload(['sms', 'achievement']);
  if (import.meta.env.DEV) window[hook] = game;
  game.begin();
  await runSteps(game, handlers, steps, pickStart(game, steps));
}

/** The phone buzzes on the nightstand; walk to it and pick it up. */
export async function phone(game, objective = 'הוא על שידת המיטה') {
  const { ui } = game;
  ui.setObjective('הטלפון רטט', objective);
  game.setTarget(groundTarget(HOME_SPOTS.phone, 1.35));
  fx.notify();
  await game.waitInteract('phone');
  game.setTarget(null);
}

/** Walk to the chair, sit, and open the laptop. */
export async function sitAtDesk(game, label = 'שב/י ליד המחשב') {
  const { ui, player } = game;
  ui.setObjective(label, 'הכיסא מול השולחן');
  game.setTarget(groundTarget(HOME_SPOTS.chair, 1.2));
  await game.waitInteract('chair');
  game.setTarget(null);
  player.sit({ x: HOME_SPOTS.chair.x, z: HOME_SPOTS.chair.z, exit: { x: HOME_SPOTS.chair.x - 0.7, z: HOME_SPOTS.chair.z + 0.3 } }, 0);
  game.setTarget(groundTarget({ x: 1.45, z: -2.85 }, 1.15));
  ui.setObjective('פתח/י את המחשב');
  await game.waitInteract('laptop');
  game.setTarget(null);
  fx.boot();
  game.world.setScreen('on');
}

/** Stand up from the desk and close the laptop. */
export function leaveDesk(game) {
  game.world.setScreen('idle');
  game.player.standUp(false);
}

/**
 * Get the room ready before an online test (window, phone in the drawer, water, paper). Sitting down early ends it.
 * Resolves to how many of the items were done.
 */
export async function prepareRoom(game, items = PREP_ITEMS) {
  const { ui, world, state } = game;
  world.resetPrep?.();
  const done = new Set();
  const spots = { window: HOME_SPOTS.window, drawer: HOME_SPOTS.drawer, water: HOME_SPOTS.water, paper: { x: 1.05, z: -2.7 } };
  const refresh = () => {
    const left = items.filter((p) => !done.has(p.id));
    ui.setObjective(`להכין את החדר (${done.size}/${items.length})`, left.map((p) => p.objective).join(' · ') || 'אפשר לשבת ליד המחשב');
    game.setTarget(() => (left[0] ? groundTarget(spots[left[0].id], 1.4) : null));
  };
  refresh();
  const ready = Promise.all(
    items.map((item) =>
      game.waitInteract(item.id).then(() => {
        done.add(item.id);
        ui.toast(item.line);
        fx.click();
        if (item.id !== 'paper') world.prep(item.id);
        refresh();
      }),
    ),
  );
  await Promise.race([ready, game.waitInteract('chair-early')]);
  for (const key of ['chair-early', ...items.map((p) => p.id)]) game.pending.delete(key);
  state.prepared = done.size;
  if (done.size < items.length) ui.toast('ישבת לפני שהחדר מוכן', 2000);
  return done.size;
}

/** Walk out of the bedroom door (to an in-person screening day). */
export async function leaveHome(game, objective = 'הדלת של החדר') {
  const { ui } = game;
  ui.setObjective('לצאת לדרך', objective);
  game.setTarget(groundTarget(HOME_SPOTS.door, 1.3));
  await game.waitInteract('door');
  game.setTarget(null);
}
