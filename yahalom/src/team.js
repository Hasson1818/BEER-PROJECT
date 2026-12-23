import { Person, randomLook } from '../../shared/engine/people.js';
import { candidateLook, campLife } from '../../yom-sayarot/src/team.js';
import { SQUADS, STAFF } from './content.js';
import { SPOTS } from '../../yom-sayarot/src/world.js';

const between = (a, b) => a + Math.random() * (b - a);

// Everyone is already a soldier in basic training: olive uniform and a numbered hat. The colours are the game's own.
const OLIVE = '#5b6236';
const staffLook = (extra = {}) => randomLook({ shirt: OLIVE, pants: OLIVE, shoes: '#3a2a1c', beret: '#2a2d22', longHair: false, ...extra });
const recruitLook = (longHair) => candidateLook({ shirt: OLIVE, pants: OLIVE, beret: '#e8e2cf', longHair });

function candidate(crowd, info, longHair) {
  const person = crowd.add(new Person(recruitLook(longHair), info.name));
  person.info = { ...info };
  person.fitness = info.trait === 'quitter' ? 0.82 : info.trait === 'hider' ? 0.93 : between(0.92, 1.08);
  person.group.visible = false;
  return person;
}

/** Staff and both squads (men / women). `useSquad` picks the one for the chosen route and hides the other. */
export function createPeople(crowd) {
  const staff = {
    medic: crowd.add(new Person(randomLook({ shirt: OLIVE, pants: OLIVE }), 'החובש').place(SPOTS.medic.x, SPOTS.medic.z - 2, 0)),
    head: crowd.add(new Person(staffLook({ scale: 1.06 }), 'מפקד הגיבוש').place(SPOTS.checkin.x, SPOTS.checkin.z - 2, 0).setPose('arms-crossed')),
    guy: crowd.add(new Person(staffLook(), 'המגבש').place(SPOTS.briefing.x + 2, SPOTS.briefing.z, Math.PI).setPose('clipboard')),
    rasar: crowd.add(new Person(staffLook({ beret: '#6d6f2c' }), 'המ״כ').place(SPOTS.camp.x + 4, SPOTS.camp.z - 3, 0).setPose('arms-crossed')),
    others: [],
  };
  for (const [x, z, facing] of [
    [-14, 2, Math.PI],
    [14, 2, Math.PI],
    [30, -1, 0],
  ]) {
    staff.others.push(crowd.add(new Person(staffLook(), 'מגבש').place(x, z, facing).setPose('clipboard')));
  }
  const squads = { m: SQUADS.m.map((info) => candidate(crowd, info, false)), f: SQUADS.f.map((info) => candidate(crowd, info, true)) };
  const crowds = { m: [], f: [] };
  for (let i = 0; i < 12; i++) {
    crowds.m.push(crowd.add(new Person(recruitLook(false), 'מתגבש מצוות אחר')));
    crowds.f.push(crowd.add(new Person(recruitLook(true), 'מתגבשת מצוות אחר')));
  }
  for (const p of [...crowds.m, ...crowds.f]) p.group.visible = false;
  return { staff, squads, crowds, squad: squads.m, teammates: squads.m, others: crowds.m };
}

/** The chosen route: its squad, its other teams, its staff names. */
export function useSquad(people, unit) {
  const g = unit === 'yahalomW' ? 'f' : 'm';
  const other = g === 'f' ? 'm' : 'f';
  for (const p of [...people.squads[other], ...people.crowds[other]]) p.group.visible = false;
  people.squad = people.squads[g];
  people.teammates = people.squad.filter((p) => !p.info.out);
  people.others = people.crowds[g];
  for (const p of people.squad) if (!p.info.out) p.group.visible = true;
  campLife(people.others);
  const names = STAFF[unit] ?? STAFF.yahalom;
  for (const key of ['guy', 'medic', 'rasar', 'head']) people.staff[key].name = names[key];
}

/** People who quit leave the squad. */
export function dropOut(people, traits) {
  const gone = people.squad.filter((p) => !p.info.out && traits.includes(p.info.trait));
  for (const p of gone) {
    p.info.out = true;
    p.carry(null);
    p.group.visible = false;
  }
  people.teammates = people.squad.filter((p) => !p.info.out);
  return gone;
}
