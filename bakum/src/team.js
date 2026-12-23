import { Person, randomLook } from '../../shared/engine/people.js';
import { SPOTS, ROOMS } from './world.js';
import { CHATTER } from './content.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

const CIVILIAN_SHIRTS = ['#3d6fa8', '#c0392b', '#2c3e50', '#7f8c8d', '#e67e22', '#16a085', '#8e44ad', '#34495e', '#d35400', '#27ae60', '#f4f4f0', '#a33'];
const JEANS = ['#2c3e66', '#1f2a44', '#3b3b3b', '#5d6d7e', '#22313f'];

/** Recruits arrive in civilian clothes. */
const civilian = (extra = {}) =>
  randomLook({ shirt: pick(CIVILIAN_SHIRTS), pants: pick(JEANS), shoes: pick(['#2b2b2b', '#f2f2f2', '#6b4b33']), shortSleeves: Math.random() < 0.7 ? undefined : false, ...extra });
/** Soldiers (staff), and recruits after the quartermaster: in uniform. */
const soldier = (extra = {}) => randomLook({ shirt: '#5b6236', pants: '#5b6236', shoes: '#1b1b1b', shortSleeves: false, beret: false, ...extra });

/** A spot inside room `id`, `dx` meters in from the door, `dz` along the corridor. */
export function inRoom(id, dx, dz = 0) {
  const room = ROOMS[id - 1];
  return { x: room.side === 'west' ? -4 - dx : 4 + dx, z: room.door.z + dz };
}
/** The yaw that faces the room's door (toward the corridor). */
const toDoor = (id) => (ROOMS[id - 1].side === 'west' ? Math.PI / 2 : -Math.PI / 2);

export function createPeople(crowd) {
  const add = (person) => crowd.add(person);
  const staff = {
    guard: add(new Person(soldier({ beret: '#2a2a2a' }), 'שומר בשער')),
    deposit: add(new Person(soldier({ scale: 1.05 }), 'מפקד בהפקדה')),
    volunteer: add(new Person(randomLook({ shirt: '#f2c94c', pants: '#3b3b3b', longHair: true }), 'מתנדבת')),
    sergeant: add(new Person(soldier({ longHair: true }), 'מש״קית קליטה')),
    sheet: add(new Person(soldier({ longHair: true }), 'חיילת בדלפק המדבקות')),
    check: add(new Person(soldier(), 'חייל בבדיקת ההשלמה')),
    photo: add(new Person(soldier(), 'צלם החוגר')),
    prints: add(new Person(soldier({ longHair: true }), 'חיילת בעמדת הטביעות')),
    teeth: add(new Person(soldier(), 'טכנאי השיניים')),
    computer: add(new Person(soldier({ longHair: true }), 'פקידה בחדר המחשבים')),
    blood: add(new Person(soldier({ longHair: true }), 'חיילת בעמדת כתם הדם')),
    nurse: add(new Person(soldier({ coat: true, longHair: true }), 'אחות')),
    tags: add(new Person(soldier(), 'חייל בעמדת הדיסקיות')),
    ezer: add(new Person(randomLook({ shirt: '#2a66b0', pants: '#22313f' }), 'מתנדב של עזר מציון')),
    barber: add(new Person(randomLook({ shirt: '#f4f4f0', pants: '#2b2b2b', longHair: false }), 'הספר')),
    quarter: add(new Person(soldier({ scale: 1.06 }), 'אפסנאי')),
    officer: add(new Person(soldier({ longHair: true, beret: '#3d4224' }), 'קצינת מיון')),
    siteSoldier: add(new Person(soldier({ longHair: true }), 'חיילת עם רשימה')),
    parent: add(new Person(randomLook({ shirt: '#8a5a7a', pants: '#3b3b3b', longHair: true, scale: 1.0 }), 'אמא')),
    parent2: add(new Person(randomLook({ shirt: '#5b7a99', pants: '#3b3b3b', longHair: false, scale: 1.05 }), 'אבא')),
  };
  staff.guard.place(2.6, 42.2, -Math.PI / 2 + 0.2).setPose('stand');
  staff.deposit.place(SPOTS.deposit.x, SPOTS.deposit.z - 1.0, 0).setPose('clipboard');
  staff.volunteer.place(SPOTS.snacks.x, SPOTS.snacks.z - 1.0, 0).setPose('stand');
  staff.sergeant.place(-3.2, -11.8, Math.PI * 0.85).setPose('clipboard');
  staff.sheet.place(SPOTS.desks[0].x, SPOTS.desks[0].z - 1.0, 0).setPose('type');
  staff.check.place(SPOTS.desks[1].x, SPOTS.desks[1].z - 1.0, 0).setPose('type');
  const place = (person, id, dx, dz, pose = 'stand') => {
    const p = inRoom(id, dx, dz);
    person.place(p.x, p.z, toDoor(id)).setPose(pose);
  };
  place(staff.photo, 1, 2.6, 0.6);
  place(staff.prints, 2, 4.1, 0.4, 'type');
  place(staff.teeth, 3, 2.6, -1.0, 'clipboard');
  place(staff.computer, 4, 5.0, 1.2, 'sit-type');
  place(staff.blood, 5, 3.0, 1.3);
  place(staff.nurse, 5, 3.0, -1.3);
  place(staff.tags, 6, 3.9, -1.3, 'type');
  place(staff.ezer, 6, 3.9, 1.4);
  place(staff.barber, 6, 6.2, 0.7, 'arms-crossed');
  staff.quarter.place(0, SPOTS.counter.z - 0.9, 0).setPose('stand');
  staff.officer.place(SPOTS.officer.x - 0.9, SPOTS.officer.z, Math.PI / 2).setPose('sit-talk');
  staff.siteSoldier.place(SPOTS.siteSoldier.x, SPOTS.siteSoldier.z, 0).setPose('clipboard');
  staff.parent.place(SPOTS.family.x, SPOTS.family.z, 0.15).setPose('stand');
  staff.parent2.place(SPOTS.family.x - 0.9, SPOTS.family.z + 0.2, 0.3).setPose('stand');

  // Recruits in the hall (civilian clothes in the morning).
  const hall = [];
  for (let i = 0; i < 34; i++) hall.push(add(new Person(civilian(), 'מתגייס')));
  // Recruits in uniform, shown in the afternoon (same hall, later in the day).
  const uniformed = [];
  for (let i = 0; i < 26; i++) uniformed.push(add(new Person(soldier(), 'חייל חדש')));
  // Queues at the station doors, and families at the recruitment site.
  const queues = [];
  for (let i = 0; i < 10; i++) queues.push(add(new Person(civilian(), 'מתגייס')));
  const families = [];
  for (let i = 0; i < 22; i++) families.push(add(new Person(i % 3 === 0 ? civilian() : randomLook({ scale: 0.98 + Math.random() * 0.1 }), i % 3 === 0 ? 'מתגייס' : 'בן משפחה')));

  return { staff, hall, uniformed, queues, families };
}

/** Sets the morning or afternoon population of the hall. */
export function setHall(people, world, time) {
  const morning = time === 'morning';
  for (const seat of world.seatList) seat.taken = false;
  // The morning crowd's chairs are free again in the afternoon (otherwise empty chairs stay "taken" and can't be used).
  for (const seat of world.seatList) seat.taken = false;
  const seats = shuffle(world.seatList);
  const poses = ['sit-read', 'sit-fidget', 'sit-bow', 'sit-relax', 'sit-phone'];
  const sitting = morning ? people.hall : people.uniformed;
  const hidden = morning ? people.uniformed : people.hall;
  for (const p of hidden) p.group.visible = false;
  sitting.forEach((p, i) => {
    p.group.visible = true;
    if (i < 22) {
      const seat = seats[i];
      seat.taken = true;
      p.place(seat.x, seat.z - 0.02, Math.PI).setPose(poses[i % poses.length]);
    } else {
      // A few stand and talk in the aisle or by the walls.
      const spots = [[-1.2, 6, 0.4], [-0.2, 5.9, -2], [-15.4, -6, 1.57], [-15.4, 10, 1.57], [9.5, 9.8, 3], [8.4, 9.4, -0.3], [12.0, 3.4, -1.57], [11.6, 2.4, -1.57], [2, 8.5, 3], [-2.4, 9, 0], [10, -10, 2.4], [-9, 10.5, 0.3]];
      const [x, z, yaw] = spots[(i - 22) % spots.length];
      p.place(x, z, yaw).setPose(i % 2 ? 'talk' : 'phone');
    }
    p.line = pick(CHATTER);
  });
}

/** Two or three recruits waiting at each station door, and families milling around at the recruitment site. */
export function placeQueues(people, show = true) {
  const doors = [1, 2, 3, 4, 5, 6];
  people.queues.forEach((p, i) => {
    const room = ROOMS[doors[i % 6] - 1];
    const k = Math.floor(i / 6);
    p.group.visible = show;
    const x = room.side === 'west' ? -2.9 : 2.9;
    p.place(x, room.door.z + 1.2 + k * 0.9, room.side === 'west' ? -Math.PI / 2 : Math.PI / 2).setPose(k ? 'phone' : 'stand');
  });
}

export function placeFamilies(people, emergency) {
  people.families.forEach((p, i) => {
    // In the emergency version only recruits are at the site (no families).
    const isFamily = i % 3 !== 0;
    p.group.visible = !emergency || !isFamily;
    const ring = Math.floor(i / 6);
    const a = (i * 1.7) % (Math.PI * 2);
    p.place(Math.cos(a) * (6 + ring * 3), 166 + Math.sin(a) * 5 + ring, a + Math.PI).setPose(['talk', 'stand', 'phone', 'talk'][i % 4]);
  });
}
