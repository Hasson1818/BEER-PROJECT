import { Person, soldierLook, randomLook } from '../../shared/engine/people.js';
import { THREE } from './view3d.js';

// The people of the 3D moments: the three team mates, the staff, and a few poses the shared people don't have.

const LOOKS = {
  a: { skin: '#e0ac85', hair: '#1f1a17', shoes: '#2b2b2b', build: 1.02 },
  b: { skin: '#a86f4c', hair: '#2b2b2b', shoes: '#3a2f27', build: 1.08 },
  c: { skin: '#f1c9a5', hair: '#8a5a33', shoes: '#2b2b2b', build: 0.95 },
};
// The shirt everybody got (its look is the game's own) and work trousers.
const SHIRT = '#d9d3bd';
const PANTS = '#5b6236';

/** A person whose joints can be overridden after the normal pose: person.custom = (t, joints) => {}. */
export function posable(person) {
  const base = person.animate.bind(person);
  person.animate = (t, dt) => {
    base(t, dt);
    person.custom?.(t, person);
  };
  return person;
}

export const mate = (key, name) => posable(new Person(randomLook({ longHair: false, scale: 1, shirt: SHIRT, pants: PANTS, ...LOOKS[key] }), name));
export const extra = (look = {}) => posable(new Person(randomLook({ longHair: false, shirt: SHIRT, pants: PANTS, shoes: '#2b2b2b', ...look }), 'מתגבש'));
export const staff = (name) => posable(new Person(soldierLook({ longHair: false, scale: 1.03, skin: '#c68863', hair: '#1f1a17', bucketHat: '#4b5130', sunglasses: true, shortSleeves: true }), name));

/** On one knee, both hands forward. */
export function kneel(p, hands = null) {
  p.stop('stand');
  p.custom = (t) => {
    const [legL, legR] = p.legs;
    p.body.position.set(0, -0.44, 0);
    p.body.rotation.x = 0.12;
    legL.hip.rotation.set(-1.45, 0, -0.12);
    legL.knee.rotation.x = 1.4;
    legR.hip.rotation.set(-0.05, 0, 0.1);
    legR.knee.rotation.x = 1.62;
    for (const arm of p.arms) {
      arm.shoulder.rotation.set(-0.95, 0, arm.side * 0.12);
      arm.elbow.rotation.set(-0.55, 0, 0);
    }
    hands?.(t, p);
  };
  return p;
}

/** Hand signs, on top of any pose. */
export const SIGNS = {
  // Pushing something low, forward and back.
  push(t, p) {
    const k = Math.sin(t * 4.5);
    for (const arm of p.arms) {
      arm.shoulder.rotation.set(-0.75 - k * 0.3, 0, arm.side * 0.05);
      arm.elbow.rotation.set(-0.75 + k * 0.6, 0, 0);
    }
  },
  // Two fists turning a big wrench.
  turn(t, p) {
    const a = t * 4;
    for (const arm of p.arms) {
      arm.shoulder.rotation.set(-1.3 + arm.side * Math.sin(a) * 0.42, 0, arm.side * (0.12 + Math.cos(a) * 0.16));
      arm.elbow.rotation.set(-0.5, 0, 0);
    }
  },
  // One arm pumping a handle.
  pump(t, p) {
    const k = Math.sin(t * 6);
    const [, right] = p.arms;
    right.shoulder.rotation.set(-1.05 + k * 0.55, 0, 0.08);
    right.elbow.rotation.set(-0.35 - Math.max(0, k) * 0.5, 0, 0);
  },
  // Open hands: give me, I'll hold.
  cup(t, p) {
    for (const arm of p.arms) {
      arm.shoulder.rotation.set(-0.85, 0, -arm.side * 0.18);
      arm.elbow.rotation.set(-0.95 + Math.sin(t * 3) * 0.08, 0, 0);
    }
    p.head.rotation.x = 0.2;
  },
};

export const above = (p, y = 1.95) => {
  const v = new THREE.Vector3();
  return () => (p.group.visible ? v.copy(p.group.position).setY(p.group.position.y + y + (p.custom && p.body.position.y < -0.2 ? -0.42 : 0)) : null);
};
