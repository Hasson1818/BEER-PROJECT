import { Person, randomLook } from '../../shared/engine/people.js';
import { candidateLook, campLife } from '../../yom-sayarot/src/team.js';
import { SPOTS } from '../../naval/src/world.js';
import { SQUAD, STAFF } from './content.js';

const between = (a, b) => a + Math.random() * (b - a);

// Staff in navy blue (the game's choice of colors), candidates in the olive uniform they get at intake.
const navyLook = (extra = {}) => randomLook({ shirt: '#22324d', pants: '#22324d', shoes: '#1b1b1b', beret: '#1a2338', longHair: false, ...extra });
const uniform = (longHair) => candidateLook({ shirt: '#5b6236', pants: '#5b6236', longHair });

function candidate(crowd, info, girl) {
  const person = crowd.add(new Person(uniform(girl), info.name));
  person.info = { ...info, girl };
  person.fitness = info.trait === 'stuck' ? 0.92 : between(0.95, 1.06);
  person.group.visible = false;
  return person;
}

/**
 * The people of the gibbush. Two squads are made (the boys' gibbush and the women's); `useSquad(gender)` shows one
 * and makes it the team the drills and the sociometric use.
 */
export function createPeople(crowd) {
  const staff = {
    head: crowd.add(new Person(navyLook({ scale: 1.06 }), STAFF.head).place(SPOTS.checkin.x, SPOTS.checkin.z - 2, 0).setPose('arms-crossed')),
    medic: crowd.add(new Person(randomLook({ shirt: '#5b6236', pants: '#5b6236' }), STAFF.medic).place(SPOTS.medic.x, SPOTS.medic.z - 2, 0)),
    guy: crowd.add(new Person(navyLook(), STAFF.guy).place(SPOTS.briefing.x + 2, SPOTS.briefing.z, Math.PI).setPose('clipboard')),
    officer: crowd.add(new Person(navyLook({ longHair: true, shirt: '#e9edf2' }), STAFF.officer).place(SPOTS.committee.x, SPOTS.committee.z, 0).setPose('clipboard')),
    guide: crowd.add(new Person(navyLook(), STAFF.guide).place(SPOTS.pier.x, -84, Math.PI).setPose('arms-crossed')),
    snapir: crowd.add(new Person(navyLook({ shirt: '#151c2b', pants: '#151c2b' }), STAFF.snapir).place(SPOTS.boats.x + 5, SPOTS.boats.z + 4, Math.PI).setPose('clipboard')),
    others: [],
  };
  for (const [x, z, facing] of [
    [-14, 2, Math.PI],
    [14, 2, Math.PI],
    [30, -1, 0],
  ]) {
    staff.others.push(crowd.add(new Person(navyLook(), 'מגבש').place(x, z, facing).setPose('clipboard')));
  }
  const squads = {
    m: SQUAD.map((info) => candidate(crowd, info, false)),
    f: SQUAD.map((info) => candidate(crowd, info, true)),
  };
  const others = [];
  for (let i = 0; i < 14; i++) others.push(crowd.add(new Person(uniform(false), 'מועמד מצוות אחר')));
  campLife(others);
  const people = {
    staff,
    squads,
    squad: [],
    teammates: [],
    others,
    useSquad(gender) {
      const key = gender === 'f' ? 'f' : 'm';
      for (const [k, list] of Object.entries(squads)) for (const p of list) p.group.visible = k === key;
      people.squad = squads[key];
      people.teammates = squads[key];
      // The other teams look like the gibbush you are in.
      others.forEach((p, i) => {
        p.group.visible = i < 10;
      });
      return people.squad;
    },
    /** Stand the squad around a spot, facing `facing`. */
    gather(x, z, facing = Math.PI) {
      people.squad.forEach((p, i) => {
        p.stop('stand');
        p.place(x - 2.4 + (i % 4) * 1.6, z + 1.6 + Math.floor(i / 4) * 1.2, facing);
      });
    },
  };
  return people;
}
