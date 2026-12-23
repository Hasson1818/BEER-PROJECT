import { picture } from './kit.js';

// The people on the Zoom tiles, drawn in code. They have a role and no name: nobody here is a real person.

const HAIR = {
  short: (h) => `<path d="M34 52c-4-24 8-37 26-37s31 12 27 37c-2-9-5-15-10-18-11 4-25 3-33-1-5 4-8 10-10 19z" fill="${h}"/>`,
  long: (h) => `<path d="M31 88c-4-14-3-24-1-38 3-22 14-34 30-34s28 12 30 34c2 14 3 26-1 38l-14 4H44z" fill="${h}"/>`,
  bun: (h) => `<circle cx="60" cy="13" r="10" fill="${h}"/><path d="M34 51c-3-22 9-34 26-34s29 12 26 34c-5-12-14-18-26-18s-21 6-26 18z" fill="${h}"/>`,
  curly: (h) => `<g fill="${h}"><circle cx="38" cy="37" r="11"/><circle cx="50" cy="25" r="12"/><circle cx="66" cy="24" r="12"/><circle cx="80" cy="34" r="11"/><circle cx="34" cy="50" r="8"/><circle cx="87" cy="49" r="8"/></g>`,
  shaved: (h) => `<path d="M35 47c0-19 11-29 25-29s25 10 25 29c-4-10-13-15-25-15s-21 5-25 15z" fill="${h}" opacity=".8"/>`,
  tail: (h) => `<path d="M84 32c17 6 17 32 8 48-3-13-4-22-12-31z" fill="${h}"/><path d="M34 51c-3-23 9-35 26-35s29 12 26 35c-6-11-15-17-27-17s-20 6-25 17z" fill="${h}"/>`,
};
const LONG_FRONT = (h) => `<path d="M34 53c-1-23 10-36 26-36s27 13 26 36c-7-4-13-10-16-17-7 9-20 15-36 17z" fill="${h}"/>`;

export const LOOKS = {
  me: { skin: '#dba27c', hair: '#33231a', style: 'short', shirt: '#c8542f' },
  noam: { skin: '#e8b892', hair: '#7c4b27', style: 'curly', shirt: '#3e6f8a' },
  host: { skin: '#d79c75', hair: '#241812', style: 'tail', shirt: '#6d7547', uniform: true },
  editor: { skin: '#f0c9a6', hair: '#5a3221', style: 'long', shirt: '#2f3a45', glasses: true },
  shooter: { skin: '#b57d58', hair: '#1c1512', style: 'shaved', shirt: '#7b6a4c', beard: true },
  producer: { skin: '#e3ae88', hair: '#a2602b', style: 'bun', shirt: '#94463c' },
  sorter: { skin: '#dca27b', hair: '#8a857e', style: 'short', shirt: '#6d7547', uniform: true, glasses: true },
  doc: { skin: '#c78c65', hair: '#201713', style: 'shaved', shirt: '#6d7547', uniform: true },
  psych: { skin: '#efc7a3', hair: '#9d968e', style: 'long', shirt: '#56706a', glasses: true },
  guest1: { skin: '#f1cda9', hair: '#c48a45', style: 'long', shirt: '#4e7d78' },
  guest2: { skin: '#a56d49', hair: '#17110e', style: 'curly', shirt: '#c29a3b' },
  guest3: { skin: '#ddaa82', hair: '#3c281d', style: 'bun', shirt: '#6a5a8c' },
  guest4: { skin: '#cc936c', hair: '#2a1c15', style: 'short', shirt: '#58743f', glasses: true },
};

/** Head and shoulders. `dark`: a silhouette (the window is behind). */
export function bust(look) {
  const p = LOOKS[look] ?? LOOKS.me;
  const uniform = p.uniform
    ? '<path d="M44 92l16 17 16-17 8 5-14 20-10-9-10 9-14-20z" fill="#565d38"/><rect x="24" y="100" width="17" height="6" rx="1.500" fill="#474d2c"/><rect x="79" y="100" width="17" height="6" rx="1.500" fill="#474d2c"/>'
    : '<path d="M49 94c3 8 19 8 22 0l6 .8c-4 13-30 13-34 0z" fill="#000" opacity=".22"/>';
  const glasses = p.glasses ? '<g fill="rgba(255,255,255,.18)" stroke="#29282a" stroke-width="2"><rect x="39" y="49" width="18" height="13" rx="5"/><rect x="63" y="49" width="18" height="13" rx="5"/><path d="M57 54q3-2 6 0" fill="none"/></g>' : '';
  const beard = p.beard ? `<path d="M37 60c1 22 11 31 23 31s22-9 23-31c-4 9-9 12-13 11-6-3-14-3-20 0-4 1-9-2-13-11z" fill="${p.hair}" opacity=".92"/>` : '';
  return `<g class="hs-bust">${p.style === 'long' ? HAIR.long(p.hair) : ''}
    <path d="M10 122c1-20 16-29 50-29s49 9 50 29z" fill="${p.shirt}"/>
    <path d="M50 76h20v19c0 7-20 7-20 0z" fill="${p.skin}"/><path d="M50 82c6 6 14 6 20 0v6c-6 6-14 6-20 0z" fill="#000" opacity=".16"/>
    ${uniform}
    <ellipse cx="34.500" cy="58" rx="4.500" ry="7" fill="${p.skin}"/><ellipse cx="85.500" cy="58" rx="4.500" ry="7" fill="${p.skin}"/>
    <path d="M35 52c0-18 10-28 25-28s25 10 25 28c0 22-10 36-25 36S35 74 35 52z" fill="${p.skin}"/>
    <path d="M60 24c15 0 25 10 25 28 0 22-10 36-25 36 9-6 15-18 15-34 0-14-5-25-15-30z" fill="#5a2f1a" opacity=".13"/>
    ${beard}
    ${p.style === 'long' ? LONG_FRONT(p.hair) : HAIR[p.style](p.hair)}
    <g fill="#fff"><ellipse cx="49" cy="55" rx="5" ry="3.600"/><ellipse cx="71" cy="55" rx="5" ry="3.600"/></g>
    <g class="hs-eyes" fill="#2a1d16"><circle cx="49.500" cy="55" r="2.700"/><circle cx="71.500" cy="55" r="2.700"/></g>
    <path d="M43 47q6-4 12-1M65 46q6-3 12 1" stroke="${p.style === 'shaved' ? '#2b1c14' : p.hair}" stroke-width="2.600" fill="none" stroke-linecap="round"/>
    <path d="M60 56c-1 5-4 8-2 10 1 1 3 1 4 .4" stroke="#6b3a22" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".6"/>
    <path class="hs-mouth" d="M52 75q8 6 16 0" stroke="#7e342b" stroke-width="2.600" fill="none" stroke-linecap="round"/>
    ${glasses}</g>`;
}

export const person = (look, className = '') => picture(bust(look), { viewBox: '0 0 120 120', className: `hs-person ${className}` });

/**
 * You, in the camera check before the Zoom. light: 'back' (the window behind you is open: a silhouette) or 'front'
 * (the blind is closed and the lamp is on).
 */
export function selfPreview(light) {
  const back = light === 'back';
  const room = back
    ? '<rect width="200" height="130" fill="#4c463e"/><rect x="42" y="4" width="116" height="104" fill="#fffbe8"/><path d="M42 74c24-16 40-4 58-12s34-2 58-10v56H42z" fill="#e7efdf"/><path d="M100 4v104M42 56h116" stroke="#6a6257" stroke-width="5"/><rect x="42" y="4" width="116" height="104" fill="none" stroke="#6a6257" stroke-width="7"/>'
    : '<rect width="200" height="130" fill="#d8cdb9"/><rect x="42" y="4" width="116" height="104" fill="#cbbfa9"/><g stroke="#ab9e86" stroke-width="2"><path d="M42 14h116M42 24h116M42 34h116M42 44h116M42 54h116M42 64h116M42 74h116M42 84h116M42 94h116"/></g><rect x="42" y="4" width="116" height="104" fill="none" stroke="#9c8f78" stroke-width="7"/><path d="M0 0h70L30 130H0z" fill="#fff3cf" opacity=".5"/>';
  // An SVG filter and not a CSS one: Safari ignores CSS filters inside a picture.
  const dark = back ? '<defs><filter id="hs-self-dark" color-interpolation-filters="sRGB"><feColorMatrix values=".16 .05 .02 0 .02 .05 .14 .02 0 .02 .04 .05 .12 0 .02 0 0 0 1 0"/></filter></defs>' : '';
  const me = `${dark}<g transform="translate(40 10)"${back ? ' filter="url(#hs-self-dark)"' : ''}>${bust('me')}</g>`;
  return picture(room + me, { viewBox: '0 0 200 130', className: 'hs-self-view' });
}
