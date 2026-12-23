import { picture } from './kit.js';

// The twelve works on the table, drawn in code (300 × 200). Every one has its own light, colour and distance, so that even
// as small prints they are easy to tell apart. No photos and no generated images.

let uid = 0;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
const vertical = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const across = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops(list)}</linearGradient>`;
const glow = (id, list, more = '') => `<radialGradient id="${id}" ${more}>${stops(list)}</radialGradient>`;
/** The same "random" numbers every time, so a picture never changes between two looks at it. */
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const DRAW = {
  grandma: (p) => `<defs>${across(`${p}w`, [[0, '#8f6a45'], [0.45, '#4a3224'], [1, '#1c1310']])}${across(`${p}b`, [[0, '#ffe6ae', 0.8], [1, '#ffe6ae', 0]])}${across(`${p}f`, [[0.1, '#fbd9b0'], [0.55, '#b27a54'], [1, '#4a2e22']])}${across(`${p}s`, [[0, '#a34a5c'], [0.7, '#53273a'], [1, '#2a151f']])}${across(`${p}h`, [[0, '#fbf8f1'], [0.6, '#a9a29a'], [1, '#575049']])}</defs>
    <rect width="300" height="200" fill="url(#${p}w)"/>
    <g fill="none" stroke="#000" stroke-opacity=".12"><path d="M0 150h300M210 0v150"/></g>
    <rect x="222" y="22" width="50" height="38" rx="2" fill="#2a1b14" stroke="#5a3f2b" stroke-width="3"/><path d="M228 54l12-16 9 9 7-7 11 14z" fill="#6b5138"/>
    <rect x="8" y="8" width="76" height="118" fill="#fff8df"/><path d="M8 96c20-14 34-4 50-10 10-4 18-4 26-2v42H8z" fill="#d6e3bd"/>
    <path d="M46 8v118M8 64h76" stroke="#9b7a52" stroke-width="5"/><rect x="8" y="8" width="76" height="118" fill="none" stroke="#9b7a52" stroke-width="7"/>
    <path d="M84 0c14 34 2 84 14 138H72c8-44-2-94 0-138z" fill="#e3c48f"/><path d="M80 0c8 40-2 90 6 138M90 0c8 40 0 90 6 138" stroke="#b48d58" stroke-width="1.500" fill="none"/>
    <path d="M84 12L300 92v108H132L84 126z" fill="url(#${p}b)"/>
    <path d="M250 200v-86c0-22 34-22 34 0v86z" fill="#20130e"/>
    <path d="M122 200c2-42 28-58 68-58 44 0 66 22 68 58z" fill="url(#${p}s)"/>
    <path d="M140 200c4-26 18-42 38-50M156 200c2-20 14-34 30-42" stroke="#ffc9a0" stroke-opacity=".5" stroke-width="2" fill="none"/>
    <path d="M176 128h28v22c-8 8-20 8-28 0z" fill="#a06b4a"/>
    <circle cx="219" cy="58" r="15" fill="url(#${p}h)"/>
    <path d="M160 92c-5-34 14-50 34-50 22 0 38 18 33 52-4 12-10 18-16 20z" fill="url(#${p}h)"/>
    <path d="M162 88c0-22 12-32 28-32s28 14 27 36c-1 26-14 42-29 42-14 0-26-18-26-46z" fill="url(#${p}f)"/>
    <path d="M165 76c6-3 12-3 17 0M192 76c6-3 12-3 18 1" stroke="#e8e0d2" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    <g stroke="#5b3523" stroke-width="1.600" fill="none" stroke-linecap="round"><path d="M168 86q6-4 12 0M194 86q6-4 13 1"/><path d="M184 88c-4 8-7 12-3 15"/><path d="M174 114q9 6 20 0"/><path d="M166 100c2 6 2 10 5 14M204 98c1 6-1 12-4 17M170 66c12-3 24-3 36 1M172 71c10-2 20-2 30 1" opacity=".55"/></g>
    <circle cx="173" cy="87" r="2" fill="#2a1a12"/><circle cx="199" cy="88" r="2" fill="#2a1a12"/><circle cx="172.400" cy="86.300" r=".8" fill="#fff"/><circle cx="198.400" cy="87.300" r=".8" fill="#fff"/>
    <path d="M150 178c8-10 18-12 26-8l4 14c-12 8-24 6-30-6z" fill="#e8b48a"/><path d="M196 172c10-4 20 0 24 8l-12 10c-10 0-16-6-18-12z" fill="#a8714e"/>
    <path d="M174 160h24l-3 30h-18z" fill="#e6f1ef" opacity=".55"/><path d="M175 170h22l-2 20h-18z" fill="#b4561f" opacity=".85"/><path d="M182 156c-4-8 4-10 0-18M190 156c-4-8 4-10 0-18" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>`,

  rain: (p) => {
    const r = seeded(77);
    const drops = Array.from({ length: 46 }, () => {
      const x = r() * 300;
      const y = r() * 170;
      return `M${x.toFixed(1)} ${y.toFixed(1)}l-3 ${(9 + r() * 10).toFixed(1)}`;
    }).join('');
    const lights = Array.from({ length: 13 }, (_, k) => `<circle cx="${(r() * 300).toFixed(0)}" cy="${(34 + r() * 44).toFixed(0)}" r="${(4 + r() * 8).toFixed(1)}" fill="${['#ff9d3c', '#ff5b4a', '#7fd0ff', '#ffe08a'][k % 4]}" opacity="${(0.25 + r() * 0.35).toFixed(2)}"/>`).join('');
    return `<defs>${vertical(`${p}s`, [[0, '#0a1430'], [0.6, '#1c2f57'], [1, '#101a33']])}${vertical(`${p}y`, [[0, '#ffe08a'], [1, '#f0a53a']])}${vertical(`${p}r`, [[0, '#ffcf6a', 0.75], [1, '#ffcf6a', 0]])}${vertical(`${p}u`, [[0, '#ff4a3a', 0.6], [1, '#ff4a3a', 0]])}</defs>
      <rect width="300" height="200" fill="url(#${p}s)"/>
      <path d="M0 104V52h34v-20h30v36h28V40h36v64zM214 104V46h30V30h28v24h28v50z" fill="#0a1024"/>
      <g fill="#ffcf6a" opacity=".55"><path d="M8 60h5v6H8zM20 60h5v6h-5zM8 74h5v6H8zM42 42h5v6h-5zM52 56h5v6h-5zM106 50h5v6h-5zM98 66h5v6h-5zM112 78h5v6h-5zM222 56h5v6h-5zM234 70h5v6h-5zM252 40h5v6h-5zM262 62h5v6h-5zM286 64h5v6h-5z"/></g>
      ${lights}
      <rect y="132" width="300" height="68" fill="#0c152c"/>
      <path d="M118 132h112l18 68H92z" fill="url(#${p}r)"/><path d="M158 136h24l6 64h-38z" fill="url(#${p}u)"/>
      <rect x="112" y="52" width="122" height="9" rx="2" fill="#d9e4ee"/><rect x="118" y="61" width="110" height="72" fill="url(#${p}y)"/>
      <path d="M118 61v74M228 61v74M173 61v26" stroke="#26344e" stroke-width="4"/><rect x="186" y="68" width="34" height="46" fill="#fff6d6"/><path d="M191 76h24M191 84h24M191 92h16" stroke="#c98a2c" stroke-width="2.500"/>
      <rect x="126" y="112" width="52" height="5" fill="#26344e"/>
      <path d="M142 96c-20 0-24-10-24-10 6-18 20-24 32-24s26 6 32 24c0 0-4 10-24 10z" fill="#e23b2e"/><path d="M150 62v36M134 66c-6 8-8 14-8 24M166 66c6 8 8 14 8 24" stroke="#8d1b14" stroke-width="1.500" fill="none"/><path d="M150 96v22" stroke="#111a2c" stroke-width="2.500"/>
      <path d="M140 144c-1-22 0-40 12-44 14 0 16 18 14 44z" fill="#111a2c"/><circle cx="153" cy="94" r="8" fill="#111a2c"/><path d="M143 142v14M159 142v14" stroke="#111a2c" stroke-width="6"/>
      <g stroke="#ffe08a" stroke-opacity=".35" stroke-width="2"><path d="M20 150h34M250 146h40M10 172h50M236 178h50"/></g>
      <path d="${drops}" stroke="#cfe4ff" stroke-opacity=".5" stroke-width="1.200" fill="none"/>`;
  },

  goal: (p, { v = 1 }) => {
    const dx = [0, 6, 14][v - 1];
    const dy = [10, 0, 6][v - 1];
    const ball = [[262, 22], [206, 34], null][v - 1];
    const net = Array.from({ length: 13 }, (_, k) => `M${150 + k * 12} 30V150`).join('') + Array.from({ length: 10 }, (_, k) => `M150 ${34 + k * 12}H300`).join('');
    return `<defs>${vertical(`${p}g`, [[0, '#4aa055'], [1, '#1f6a35']])}${vertical(`${p}n`, [[0, '#10202b'], [1, '#234352']])}${glow(`${p}l`, [[0, '#fff'], [0.2, '#eaf6ff', 0.9], [1, '#bfe2ff', 0]])}</defs>
      <rect width="300" height="200" fill="url(#${p}n)"/>
      <g fill="#35586a"><circle cx="20" cy="112" r="7"/><circle cx="36" cy="108" r="7"/><circle cx="52" cy="113" r="7"/><circle cx="68" cy="109" r="7"/><circle cx="84" cy="113" r="7"/><circle cx="100" cy="108" r="7"/><circle cx="116" cy="112" r="7"/><circle cx="132" cy="109" r="7"/></g><rect y="116" width="300" height="14" fill="#e8c43e"/><path d="M10 123h40M66 123h60M150 123h50M220 123h60" stroke="#1e3a46" stroke-width="4"/>
      <circle cx="40" cy="22" r="42" fill="url(#${p}l)"/><circle cx="96" cy="16" r="30" fill="url(#${p}l)"/>
      <rect y="130" width="300" height="70" fill="url(#${p}g)"/><path d="M0 130h300v12H0zM0 156h300v16H0z" fill="#fff" opacity=".06"/><path d="M0 176h300" stroke="#fff" stroke-width="3" opacity=".7"/>
      <path d="${net}" stroke="#dfeaf0" stroke-opacity=".4" stroke-width="1"/><path d="M146 152V26h154" stroke="#fff" stroke-width="6" fill="none"/>
      <g transform="translate(${dx} ${dy})">
        <path d="M118 112l-34 26-20-4" stroke="#1b1b22" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M126 116l-14 34-24 14" stroke="#22222b" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M58 130l12 10M82 160l14 9" stroke="#ff6a2b" stroke-width="9" stroke-linecap="round"/>
        <path d="M108 112c2-26 14-44 30-54l22 12c0 20-12 40-30 52z" fill="#f0522b"/><path d="M122 100l20-30" stroke="#fff" stroke-width="5" opacity=".85"/>
        <path d="M150 66l34-22" stroke="#f0522b" stroke-width="13" stroke-linecap="round"/><path d="M182 45l12-8" stroke="#f2f2f2" stroke-width="13" stroke-linecap="round"/>
        <path d="M136 64l22-34" stroke="#d8441f" stroke-width="12" stroke-linecap="round"/><path d="M157 31l6-10" stroke="#f2f2f2" stroke-width="12" stroke-linecap="round"/>
        <circle cx="160" cy="54" r="12" fill="#c98d66"/><path d="M149 50c2-12 20-14 24-2-8-2-14 0-18 6z" fill="#20150f"/>
      </g>
      ${ball ? `<g transform="translate(${ball[0] + dx * 0.4} ${ball[1] + dy})"><circle r="12" fill="#fff"/><path d="M0-6l6 4-2 7h-8l-2-7zM-11-3l5 1M11-3l-5 1M-6 10l2-5M6 10l-2-5M0-12v6" fill="#22272c" stroke="#22272c" stroke-width="1.500"/></g>` : ''}`;
  },

  roof: (p) => {
    const boiler = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0l20-16v16z" fill="#1c1430"/><rect x="18" y="-24" width="20" height="9" rx="4" fill="#2b1f45"/><path d="M22-15v15M34-15v15" stroke="#1c1430" stroke-width="2"/></g>`;
    return `<defs>${vertical(`${p}s`, [[0, '#2b2458'], [0.42, '#8a3c74'], [0.72, '#f2784b'], [1, '#ffd08a']])}${glow(`${p}o`, [[0, '#fff3c4'], [0.35, '#ffd27a', 0.85], [1, '#ffb45c', 0]])}</defs>
      <rect width="300" height="200" fill="url(#${p}s)"/><circle cx="214" cy="126" r="60" fill="url(#${p}o)"/><circle cx="214" cy="126" r="15" fill="#fff3c4"/>
      <path d="M0 58c40-8 70 6 120-2s90 4 180-6v8c-80 10-130 2-180 8S40 64 0 70z" fill="#ffb27a" opacity=".35"/>
      <path d="M0 140v-20h26v-12h30v20h24v-28h34v30h30v-14h26v16h38v-26h30v22h28v-14h34v60H0z" fill="#5a2c5e"/>
      <path d="M0 168v-30h40v-14h34v22h44v-10h36v18h46v-20h40v16h60v40H0z" fill="#341d47"/>
      ${boiler(10, 138)}${boiler(246, 134)}<path d="M96 146v-30M90 122h12M88 116h16M232 134v-34M226 106h12M224 100h16" stroke="#1c1430" stroke-width="2"/>
      <path d="M0 200v-30h300v30z" fill="#150f26"/><path d="M0 170h300" stroke="#ffb27a" stroke-opacity=".6" stroke-width="1.500"/>
      <g fill="#150f26"><circle cx="150" cy="122" r="9"/><path d="M138 172c-2-24 0-38 12-40 13 2 14 18 13 40z"/><path d="M142 170l-4 22 10 2 6-22z"/><circle cx="178" cy="126" r="9"/><path d="M167 172c-1-20 0-34 11-36 12 2 13 16 12 36z"/><path d="M178 170l2 22 10-2-2-22z"/><path d="M170 118c0-10 18-12 18 2l2 16-6-6z"/></g>
      <path d="M158 124c4 2 8 2 12 2" stroke="#ffd08a" stroke-width="1"/>
      <path d="M144 116c2-6 12-6 14 0M172 120c2-6 12-6 14 0" stroke="#ffcf8a" stroke-width="1.500" fill="none"/>
      <rect width="300" height="20" fill="#000"/><rect y="180" width="300" height="20" fill="#000"/>`;
  },

  trailer: (p) => {
    const r = seeded(41);
    const sparks = Array.from({ length: 26 }, () => `<circle cx="${(90 + r() * 130).toFixed(0)}" cy="${(30 + r() * 130).toFixed(0)}" r="${(0.7 + r() * 1.8).toFixed(1)}"/>`).join('');
    return `<defs>${vertical(`${p}s`, [[0, '#04121f'], [0.6, '#0d3a52'], [1, '#0a1c28']])}${glow(`${p}m`, [[0, '#f3fbff'], [0.55, '#bfe4f2'], [0.62, '#7fc0dc', 0.55], [1, '#2d7391', 0]])}${glow(`${p}f`, [[0, '#fff2b0'], [0.3, '#ff9a2e', 0.9], [1, '#ff4d1a', 0]])}</defs>
      <rect width="300" height="200" fill="url(#${p}s)"/><circle cx="196" cy="74" r="82" fill="url(#${p}m)"/><g fill="#9ccfe2" opacity=".6"><circle cx="180" cy="58" r="8"/><circle cx="210" cy="88" r="11"/><circle cx="218" cy="56" r="5"/></g>
      <path d="M196 26c-10 6-26 8-40 2 10 10 18 14 28 14-8 8-12 10-22 12 16 6 30 2 38-6 10 8 24 10 38 4-10-2-16-6-22-12 10 0 18-4 28-14-14 6-30 4-40-2-2-4-6-4-8 2z" fill="#061019"/>
      <path d="M0 150l24-34 14 14 20-42 18 30 14-12 28 44H0zM214 152l22-30 14 12 18-34 32 44v8z" fill="#07202e"/>
      <path d="M232 152v-58h8v-8h6v8h8v-8h6v8h8v58z" fill="#04131d"/><path d="M246 108h5v9h-5z" fill="#ff9a2e"/>
      <path d="M0 156c60-14 120-10 170-4s90 6 130-2v50H0z" fill="#03101a"/>
      <circle cx="114" cy="84" r="52" fill="url(#${p}f)"/>
      <path d="M84 176c-2-44 4-72 22-82 20 8 30 38 34 82z" fill="#0a0d14"/><path d="M106 94c20 8 30 38 34 82h-14c2-34-4-62-20-82z" fill="#7c2417"/><path d="M96 96c-2-18 18-22 22-6 2 10-4 16-11 16-8 0-11-4-11-10z" fill="#0a0d14"/><path d="M104 92h12" stroke="#ff9a2e" stroke-width="2"/>
      <path d="M106 112l14-16" stroke="#0a0d14" stroke-width="9" stroke-linecap="round"/><path d="M118 100L150 34" stroke="#ffe9a8" stroke-width="5" stroke-linecap="round"/><path d="M118 100L150 34" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M111 94l15 8" stroke="#c98a2c" stroke-width="4" stroke-linecap="round"/>
      <g fill="#ffb347">${sparks}</g>
      <rect width="300" height="20" fill="#000"/><rect y="180" width="300" height="20" fill="#000"/>`;
  },

  poster: () => `<rect width="300" height="200" fill="#d9d5cb"/><rect x="83" y="9" width="142" height="186" fill="#000" opacity=".18"/><rect x="79" y="6" width="142" height="186" fill="#1b3a8f"/>
      <circle cx="184" cy="56" r="37" fill="#ff5a3c"/><path d="M79 192v-62l71 62z" fill="#ffd23f"/><path d="M221 96v96h-62z" fill="#17a589"/><path d="M79 6h52L79 58z" fill="#f4f1e6"/>
      <g stroke="#f4f1e6" stroke-width="3"><path d="M92 76h34M92 84h34M92 92h22"/></g>
      <text x="150" y="150" text-anchor="middle" font-family="Secular One, Heebo, sans-serif" font-size="46" fill="#f4f1e6">נשף</text>
      <text x="150" y="170" text-anchor="middle" font-family="Heebo, sans-serif" font-weight="800" font-size="12" fill="#f4f1e6">י״ב · יום חמישי · 21:00</text>
      <g fill="#8c8778"><circle cx="86" cy="12" r="2.500"/><circle cx="214" cy="12" r="2.500"/></g>`,

  friend: (p) => `<defs>${vertical(`${p}s`, [[0, '#5b86a8'], [0.4, '#f3b9a0'], [0.62, '#ffe3a3']])}${across(`${p}a`, [[0, '#c9683d'], [1, '#f2a25a']])}${across(`${p}b`, [[0, '#8e3f2f'], [1, '#d9774a']])}${across(`${p}c`, [[0, '#4f2328'], [1, '#94453a']])}</defs>
      <rect width="300" height="200" fill="url(#${p}s)"/><circle cx="84" cy="98" r="24" fill="#fff6cf"/><circle cx="84" cy="98" r="44" fill="#fff0b8" opacity=".35"/>
      <path d="M0 112c60-20 96 4 150-8s96-14 150-2v98H0z" fill="#e9b184"/><path d="M0 128c44-20 86-12 130 2 60 18 110-10 170-6v76H0z" fill="url(#${p}a)"/>
      <path d="M0 158c50-28 90-22 140-2 44 18 100 6 160-20v64H0z" fill="url(#${p}b)"/><path d="M140 156c44 18 100 6 160-20-50 40-110 52-190 34 14-2 22-6 30-14z" fill="#7a3530" opacity=".55"/>
      <path d="M0 186c70-20 160-14 300-6v20H0z" fill="url(#${p}c)"/>
      <g fill="#331a1c"><path d="M224 152c2-14-2-24 0-38h5c-2 14 4 24 2 38z"/><path d="M190 106c12-14 60-18 76-2-12 6-22 4-30 8-14-6-32 0-46-6z"/><path d="M206 100c10-8 32-10 44-2-14 2-30 4-44 2z"/><path d="M226 122l-14-12M229 124l14-14" stroke="#331a1c" stroke-width="2.500"/></g>
      <path d="M224 152l70 16" stroke="#331a1c" stroke-opacity=".35" stroke-width="5"/>`,

  /** The first frame is shoes on a path; from 3:10 the friends jump into the pool. */
  long: (p, { cut = false }) => (cut
    ? `<defs>${vertical(`${p}s`, [[0, '#2f7f86'], [1, '#0f5560']])}${vertical(`${p}w`, [[0, '#fff'], [1, '#c8eef0', 0.7]])}</defs>
      <rect width="300" height="200" fill="#e9dfc2"/><path d="M0 0h300v90c-30-10-50 6-80 0s-40-24-70-18-60 26-90 14S20 70 0 78z" fill="#7d6547"/><path d="M0 0h110c-4 40-30 56-50 62S20 66 0 74zM206 0h94v84c-20-6-40 2-60-4s-34-40-34-80z" fill="#5a4833"/>
      <path d="M0 0h60c-6 18-22 26-34 24S8 34 0 34zM252 0h48v36c-14 2-20-8-30-8s-18-14-18-28z" fill="#3e7a3c"/>
      <path d="M138 0h38c-4 34 6 60 2 104h-44c-4-44 8-70 4-104z" fill="url(#${p}w)"/><path d="M148 0c-2 40 2 70-2 104M164 0c0 40 4 70 2 104" stroke="#8fd3d8" stroke-width="2" fill="none"/>
      <path d="M0 112c50-12 100-10 150-8s100-4 150 6v90H0z" fill="url(#${p}s)"/><g stroke="#a9e6e6" stroke-width="2.500" stroke-linecap="round" opacity=".8"><path d="M20 140h40M80 164h60M200 146h50M226 176h50M30 184h44M150 186h40"/></g>
      <path d="M120 116c10-16 50-16 62 0z" fill="#fff" opacity=".85"/>
      <g stroke-linecap="round" fill="none"><g stroke="#a86b45" stroke-width="7"><path d="M70 68l-16-16M78 68l16-18M72 92l-14 12M80 92l6 16"/></g><path d="M75 70v20" stroke="#ffcf3f" stroke-width="15"/><circle cx="75" cy="54" r="8" fill="#a86b45"/><path d="M67 52c2-9 14-9 16 0" stroke="#22160f" stroke-width="5"/>
      <g stroke="#e2ad86" stroke-width="7"><path d="M214 56l-12-20M224 56l18-14M216 82l-16 6M224 82l12 12"/></g><path d="M219 58v22" stroke="#ff5a4a" stroke-width="15"/><circle cx="220" cy="42" r="8" fill="#e2ad86"/><path d="M212 40c2-9 14-9 16 0" stroke="#6b3d1f" stroke-width="5"/>
      <g stroke="#c98d66" stroke-width="6"><path d="M138 34l-18-6M150 34l18-8M142 56l-8 14M148 56l10 12"/></g><path d="M145 36v18" stroke="#fff" stroke-width="13"/><circle cx="145" cy="22" r="7" fill="#c98d66"/><path d="M138 20c2-8 12-8 14 0" stroke="#22160f" stroke-width="4"/></g>`
    : `<rect width="300" height="200" fill="#b49a73"/><g fill="#9d835d"><ellipse cx="40" cy="30" rx="22" ry="9"/><ellipse cx="120" cy="20" rx="14" ry="6"/><ellipse cx="250" cy="44" rx="26" ry="10"/><ellipse cx="66" cy="164" rx="24" ry="9"/><ellipse cx="282" cy="150" rx="20" ry="8"/><ellipse cx="196" cy="184" rx="18" ry="7"/></g>
      <g transform="rotate(-9 150 100)"><g opacity=".32" transform="translate(12 5)"><path d="M84 200c-6-50 0-84 20-104 18-6 30 6 30 22-4 26-10 52-10 82z" fill="#4c5a66"/><path d="M168 200c2-44 6-74 20-98 18-8 34 2 34 20-6 26-14 48-16 78z" fill="#4c5a66"/></g>
      <path d="M84 200c-6-50 0-84 20-104 18-6 30 6 30 22-4 26-10 52-10 82z" fill="#5d6d7a"/><path d="M96 104c8-6 22-6 30 4M94 122l34 4M92 140l32 4M92 158l30 4" stroke="#e9e4d8" stroke-width="4" fill="none"/><path d="M168 200c2-44 6-74 20-98 18-8 34 2 34 20-6 26-14 48-16 78z" fill="#5d6d7a"/><path d="M182 110c10-8 26-6 34 4M180 128l36 4M178 146l34 4M176 164l32 4" stroke="#e9e4d8" stroke-width="4" fill="none"/></g>
      <rect width="300" height="200" fill="#8d7752" opacity=".22"/><path d="M0 0l300 200" stroke="#fff" stroke-opacity=".07" stroke-width="60"/>`),

  skate: (p) => `<defs>${vertical(`${p}s`, [[0, '#0f7f8c'], [0.7, '#7fd0c4'], [1, '#ffe7b0']])}${glow(`${p}o`, [[0, '#fff'], [0.3, '#fff2c0', 0.9], [1, '#ffe08a', 0]])}</defs>
      <rect width="300" height="200" fill="url(#${p}s)"/><circle cx="238" cy="58" r="66" fill="url(#${p}o)"/>
      <path d="M0 150V84h38V60h34v90zM246 150V96h28V78h26v72z" fill="#0b5b67" opacity=".6"/>
      <path d="M0 156h96v14h44v14h44v14h116v2H0z" fill="#d9cdb4"/><path d="M0 156h96v14h44v14h44v14h116" fill="none" stroke="#f7efd9" stroke-width="3"/><path d="M96 158v12M140 172v12M184 186v12" stroke="#a3967c" stroke-width="3"/>
      <path d="M106 168l84-46M110 158l84-46" stroke="#33404a" stroke-width="4"/><path d="M120 162v22M176 132v52" stroke="#33404a" stroke-width="4"/>
      <g stroke-linecap="round" stroke-linejoin="round" fill="none"><g transform="rotate(-14 150 100)"><rect x="104" y="116" width="82" height="7" rx="3.500" fill="#e2402b"/><circle cx="118" cy="128" r="5" fill="#f7efd9"/><circle cx="172" cy="128" r="5" fill="#f7efd9"/>
      <path d="M140 78l-18 18 4 18" stroke="#22303a" stroke-width="12"/><path d="M152 80l20 14-6 20" stroke="#2b3b47" stroke-width="12"/><path d="M120 114h12M162 114h12" stroke="#fff" stroke-width="7"/>
      <path d="M146 78c-4-18 2-30 14-38" stroke="#ffb020" stroke-width="20"/><path d="M156 46l-30-6-16-14" stroke="#ffb020" stroke-width="9"/><path d="M160 48l26 10 18-8" stroke="#ffb020" stroke-width="9"/><circle cx="108" cy="24" r="5" fill="#b67a52"/><circle cx="206" cy="49" r="5" fill="#b67a52"/>
      <circle cx="170" cy="26" r="11" fill="#b67a52"/><path d="M159 24c0-14 22-16 23-1l10 2c-10 4-22 2-33-1z" fill="#1d2730"/></g></g>
      <g stroke="#fff" stroke-opacity=".5" stroke-width="2"><path d="M30 104h44M18 118h48M36 132h34"/></g>`,

  ad: (p) => `<defs>${glow(`${p}b`, [[0, '#ff8fb4'], [1, '#e2326f']])}${vertical(`${p}j`, [[0, '#ffb02e'], [1, '#ff6a1a']])}</defs>
      <rect width="300" height="200" fill="url(#${p}b)"/><g fill="#fff" opacity=".16"><path d="M150 100L0 20V60zM150 100L60 0h50zM150 100L190 0h60zM150 100L300 60v50zM150 100L300 170v30h-40zM150 100L160 200h-60zM150 100L0 180v-50z"/></g>
      <ellipse cx="146" cy="184" rx="74" ry="9" fill="#a51a4c" opacity=".55"/>
      <path d="M110 60h72l-9 124h-54z" fill="#fff" opacity=".45"/><path d="M113 82h66l-7 98h-52z" fill="url(#${p}j)"/><path d="M113 82c12 7 20-6 34 0s22 5 32 0v8h-65z" fill="#ffd27a"/>
      <path d="M164 96l22-78 22-8" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M168 82l3-11M175 57l3-11M182 32l3-11" stroke="#e2326f" stroke-width="7"/>
      <g transform="translate(112 62)"><circle r="25" fill="#ff8a1f"/><circle r="20" fill="#ffd9a0"/><g stroke="#ff8a1f" stroke-width="3"><path d="M0-20V20M-20 0h40M-14-14l28 28M14-14l-28 28"/></g></g>
      <g fill="#fff" opacity=".85"><rect x="126" y="108" width="15" height="15" rx="3" transform="rotate(14 133 115)"/><rect x="148" y="124" width="14" height="14" rx="3" transform="rotate(-18 155 131)"/><path d="M124 150c0 5-5 5-5 0 0-3 2.500-6 2.500-6s2.500 3 2.500 6zM176 118c0 5-5 5-5 0 0-3 2.500-6 2.500-6s2.500 3 2.500 6z"/></g>
      <g fill="#ffb02e"><circle cx="88" cy="34" r="6"/><circle cx="72" cy="56" r="4"/><circle cx="104" cy="18" r="4"/><circle cx="202" cy="52" r="5"/></g>
      <g transform="translate(240 120) rotate(8)"><circle r="33" fill="#ffe23d"/><text text-anchor="middle" y="-2" font-family="Secular One, Heebo, sans-serif" font-size="25" fill="#b3123f">1+1</text><text text-anchor="middle" y="16" font-family="Heebo, sans-serif" font-weight="800" font-size="12" fill="#b3123f">בקיוסק</text></g>`,
};

/** The shapes of one work, for a 300 × 200 picture. */
export function workArt(id, { cut = false } = {}) {
  const p = `w${uid++}`;
  const goal = /^goal(\d)$/.exec(id);
  return goal ? DRAW.goal(p, { v: Number(goal[1]) }) : DRAW[id](p, { cut });
}

export const workPicture = (id, options = {}) => picture(workArt(id, options), { className: options.className ?? 'hs-work-pic', label: options.label });
