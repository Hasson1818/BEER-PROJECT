// Simple drawn people for the Zoom tiles, the committee and the interviews (head and shoulders, in SVG). They have a role
// and no name: nobody here is a real person.

const HAIR = {
  short: (h) => `<path d="M27 44c-2-20 9-30 23-30s25 10 23 30c-3-9-7-14-11-16-8 4-20 4-27 1-4 3-6 8-8 15z" fill="${h}"/>`,
  long: (h) => `<path d="M24 74c-3-10-2-20 0-32 2-18 12-28 26-28s24 10 26 28c2 12 3 22 0 32l-9 2V44c-7-3-11-8-13-13-4 7-12 12-21 14v31z" fill="${h}"/>`,
  bun: (h) => `<circle cx="50" cy="12" r="9" fill="${h}"/><path d="M27 44c-2-19 9-29 23-29s25 10 23 29c-4-10-12-15-23-15s-19 5-23 15z" fill="${h}"/>`,
  curly: (h) => `<g fill="${h}"><circle cx="31" cy="31" r="10"/><circle cx="42" cy="21" r="11"/><circle cx="56" cy="20" r="11"/><circle cx="68" cy="29" r="10"/><circle cx="28" cy="42" r="7"/><circle cx="72" cy="42" r="7"/></g>`,
  buzz: (h) => `<path d="M29 40c0-16 9-24 21-24s21 8 21 24c-4-8-11-12-21-12s-17 4-21 12z" fill="${h}" opacity=".85"/>`,
  tail: (h) => `<path d="M70 30c14 4 14 24 7 38-2-10-3-18-9-25z" fill="${h}"/><path d="M27 44c-2-20 9-30 23-30s25 10 23 30c-5-9-13-14-23-14s-18 5-23 14z" fill="${h}"/>`,
};

export const LOOKS = {
  me: { skin: '#dba583', hair: '#2f221b', style: 'short', shirt: '#e0a63a' },
  a: { skin: '#f0c7a4', hair: '#7a4a24', style: 'long', shirt: '#4f8f8b' },
  b: { skin: '#a86f4c', hair: '#1d1613', style: 'curly', shirt: '#b9533f' },
  c: { skin: '#e6b48f', hair: '#1f1a17', style: 'buzz', shirt: '#58679f', glasses: true },
  d: { skin: '#c98d66', hair: '#241914', style: 'tail', shirt: '#7c5a94' },
  e: { skin: '#f3d0b0', hair: '#b0703a', style: 'bun', shirt: '#5d8a4c', glasses: true },
  zoom: { skin: '#e9bb96', hair: '#5a3722', style: 'bun', shirt: '#37506f', glasses: true },
  physicist: { skin: '#c58a62', hair: '#1c1512', style: 'curly', shirt: '#3f7f6a' },
  clerk: { skin: '#eec39d', hair: '#8f8b86', style: 'short', shirt: '#5a6478', glasses: true },
  helper: { skin: '#dca67f', hair: '#3b2519', style: 'long', shirt: '#a2647c' },
  psychologist: { skin: '#efc6a2', hair: '#a7a19a', style: 'long', shirt: '#5f6f5a', glasses: true },
  head: { skin: '#d9a47c', hair: '#77706a', style: 'short', shirt: '#2f4058' },
  engineer: { skin: '#b67c56', hair: '#231a16', style: 'tail', shirt: '#8a5a2c' },
  officer: { skin: '#e3b08a', hair: '#30221a', style: 'bun', shirt: '#6b7340', uniform: true },
  dentist: { skin: '#d39c76', hair: '#4d4843', style: 'buzz', shirt: '#7aa7c2', coat: true, glasses: true },
};

/** A drawn person as an SVG string holder. `look` is a key of LOOKS. */
export function person(look, className = 'at-person') {
  const p = LOOKS[look] ?? LOOKS.me;
  const node = document.createElement('span');
  node.className = className;
  node.setAttribute('aria-hidden', 'true');
  const uniform = p.uniform
    ? '<path d="M50 84l-9-8-3 6 12 16 12-16-3-6z" fill="#565d33"/><rect x="20" y="80" width="14" height="5" rx="1.5" fill="#434a26"/><rect x="66" y="80" width="14" height="5" rx="1.5" fill="#434a26"/><circle cx="27" cy="82.500" r="1.400" fill="#e9d38a"/><circle cx="73" cy="82.500" r="1.400" fill="#e9d38a"/>'
    : '<path d="M40 76l10 11 10-11 3 5-13 16-13-16z" fill="#fff" opacity=".28"/>';
  const coat = p.coat ? '<path d="M12 100c1-14 11-21 27-24l6 24zM88 100c-1-14-11-21-27-24l-6 24z" fill="#f7fafc"/><path d="M39 76l6 24M61 76l-6 24" stroke="#c4d0da" stroke-width="1.500" fill="none"/>' : '';
  const glasses = p.glasses ? '<g fill="rgba(255,255,255,.25)" stroke="#2b2b2b" stroke-width="1.800"><circle cx="41" cy="47" r="7"/><circle cx="59" cy="47" r="7"/><path d="M48 47h4" fill="none"/></g>' : '';
  node.innerHTML = `<svg viewBox="0 0 100 100">
    ${p.style === 'long' ? HAIR.long(p.hair) : ''}
    <path d="M12 100c1-16 15-23 38-23s37 7 38 23z" fill="${p.shirt}"/>
    ${coat}
    <path d="M42 62h16v15c0 5-16 5-16 0z" fill="${p.skin}"/><path d="M42 68c5 4 11 4 16 0v4c-5 4-11 4-16 0z" fill="#000" opacity=".12"/>
    ${uniform}
    <ellipse cx="50" cy="46" rx="21" ry="24" fill="${p.skin}"/>
    ${p.style === 'long' ? `<path d="M28 44c0-18 9-27 22-27s22 9 22 27c-7-4-12-8-15-13-6 7-17 12-29 13z" fill="${p.hair}"/>` : HAIR[p.style](p.hair)}
    <g fill="#26201c"><circle cx="41" cy="47" r="2.300"/><circle cx="59" cy="47" r="2.300"/></g>
    <path d="M36 40q5-3 10 0M54 40q5-3 10 0" stroke="${p.hair}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path class="at-mouth" d="M43 58q7 6 14 0" stroke="#7d3b30" stroke-width="2.400" fill="none" stroke-linecap="round"/>
    ${glasses}
  </svg>`;
  return node;
}
