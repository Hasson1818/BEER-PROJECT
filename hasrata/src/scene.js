// The equipment room and the yard for the stills task, drawn in code (1600 × 900). The same person can be seen from three
// standing points, and each of them turns the light: the window is behind the photographer ('front'), at the side ('side'),
// or behind the person ('back').

let uid = 0;
export const WORLD = { w: 1600, h: 900 };

/** Where the face, the hands and the map are, for the judge and for the pencil marks. */
export const PLACES = {
  front: { face: { x: 850, y: 296, w: 150, h: 206 }, body: { x1: 665, x2: 1035 }, hands: { x: 800, y: 650 }, map: { x1: 120, y1: 120, x2: 520, y2: 430 } },
  side: { face: { x: 800, y: 296, w: 150, h: 206 }, body: { x1: 615, x2: 985 }, hands: { x: 750, y: 650 }, map: null },
  back: { face: { x: 800, y: 296, w: 150, h: 206 }, body: { x1: 615, x2: 985 }, hands: { x: 750, y: 650 }, map: null },
  yard: { force: { x1: 930, y1: 432, x2: 1330, y2: 706 }, horizon: 520, map: { x1: 90, y1: 170, x2: 384, y2: 470 }, lead: { x: 760, y: 590 } },
};

// ---------- People ----------

const FACE = (skin, shade, brow) => `
  <ellipse cx="-68" cy="306" rx="12" ry="20" fill="${skin}"/><ellipse cx="68" cy="306" rx="12" ry="20" fill="${skin}"/>
  <path d="M-66 288c0-58 28-90 66-90s66 32 66 90c0 40-12 72-32 92-12 12-22 18-34 18s-22-6-34-18c-20-20-32-52-32-92z" fill="${skin}"/>
  <path d="M-52 348c12 34 30 50 52 50s40-16 52-50c-10 20-30 32-52 32s-42-12-52-32z" fill="${shade}" opacity=".35"/>
  <g fill="#fff"><path d="M-44 301c6-11 26-12 33 0-8 9-26 9-33 0zM44 301c-6-11-26-12-33 0 8 9 26 9 33 0z"/></g>
  <g fill="#4a2f1c"><circle cx="-27" cy="300" r="7.500"/><circle cx="28" cy="300" r="7.500"/></g><g fill="#120c08"><circle cx="-27" cy="300" r="3.800"/><circle cx="28" cy="300" r="3.800"/></g><g fill="#fff"><circle cx="-30" cy="297" r="2.400"/><circle cx="25" cy="297" r="2.400"/></g>
  <path d="M-46 300c8-13 28-13 36 0M46 300c-8-13-28-13-36 0" stroke="#2a1a12" stroke-width="3.500" fill="none" stroke-linecap="round"/>
  <path d="M-50 279c12-10 28-10 40-3M50 279c-12-10-28-10-40-3" stroke="${brow}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M2 302c-3 18-13 28-7 35 5 5 13 4 17 0" stroke="${shade}" stroke-width="4" fill="none" stroke-linecap="round"/>`;

/** The instructor: ponytail, open collar, a clipboard and a whistle. */
const GUIDE = `
  <path d="M40 214c62 8 78 96 52 206-18-4-32-46-34-92z" fill="#4a2b1b"/><path d="M62 240c34 30 40 96 28 160" stroke="#6d432a" stroke-width="6" fill="none"/>
  <path d="M-190 900c-8-150-2-292 26-372 16-44 74-68 122-80h84c48 12 106 36 122 80 28 80 34 222 26 372z" fill="#737c4b"/>
  <path d="M-132 560c-12 110-12 230-8 340M132 560c12 110 12 230 8 340" stroke="#565d36" stroke-width="6" fill="none"/>
  <path d="M0 520v380" stroke="#565d36" stroke-width="5"/><g fill="#454b2a"><circle cx="0" cy="580" r="6"/><circle cx="0" cy="660" r="6"/><circle cx="0" cy="740" r="6"/></g>
  <path d="M34 588h88v80c-26 10-62 10-88 0z" fill="#6a7244"/><path d="M34 588h88v26l-44 14-44-14z" fill="#7e8854" stroke="#565d36" stroke-width="3"/>
  <path d="M-36 372h72v68c-16 36-56 36-72 0z" fill="#c98a62"/><path d="M-36 394c24 22 48 22 72 0v24c-24 22-48 22-72 0z" fill="#7c4a2e" opacity=".5"/>
  <path d="M-40 428L0 500l-34 56-72-92c16-16 42-28 66-36zM40 428L0 500l34 56 72-92c-16-16-42-28-66-36z" fill="#838d58" stroke="#565d36" stroke-width="3"/>
  <path d="M-22 480C-60 560-40 600-8 640" stroke="#d9482b" stroke-width="5" fill="none"/><path d="M-16 636h26c10 0 14 18 0 22h-26z" fill="#e9e6da" stroke="#8a877b" stroke-width="2"/>
  ${FACE('#dfa27a', '#8e5433', '#4a2b1b')}
  <path d="M-24 358c10-6 18-5 24-2 6-3 14-4 24 2-8 12-16 15-24 15s-16-3-24-15z" fill="#b1503f"/><path d="M-24 358c16 4 32 4 48 0" stroke="#7a2f26" stroke-width="2.500" fill="none"/>
  <path d="M-72 304c-12-78 20-122 72-122s84 44 72 122c-6-34-18-62-34-76-34 18-82 14-96 0-6 14-10 42-14 76z" fill="#4a2b1b"/><path d="M-44 214c26-16 62-18 88 0M-52 232c10-10 18-16 30-20" stroke="#74482e" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g transform="translate(-58 650) rotate(-7)"><rect x="-86" y="-74" width="150" height="196" rx="8" fill="#7b5533"/><rect x="-76" y="-58" width="130" height="172" fill="#f6f3ea"/><rect x="-36" y="-84" width="50" height="22" rx="5" fill="#9aa1a6"/><g stroke="#9c9a90" stroke-width="5"><path d="M-60-30h98M-60-8h98M-60 14h70M-60 36h98M-60 58h60"/></g></g>
  <path d="M-176 580c-24 90-16 150 40 170l68-28-10-36-44 6c-12-30-10-70 0-112z" fill="#6b7345"/><path d="M-76 706c18-20 44-26 56-14 8 10-2 18-12 20 14 0 18 14 6 20 6 8-2 16-14 16-20 0-36-10-42-20z" fill="#dfa27a" stroke="#a9693f" stroke-width="2"/>`;

/** The fighter: helmet, vest, gloves on the straps. */
const FIGHTER = `
  <path d="M-200 900c-8-150 0-292 28-370 18-46 76-70 126-82h92c50 12 108 36 126 82 28 78 36 220 28 370z" fill="#626b3f"/>
  <path d="M-36 372h72v68c-16 36-56 36-72 0z" fill="#a66d49"/><path d="M-36 394c24 22 48 22 72 0v24c-24 22-48 22-72 0z" fill="#5a331f" opacity=".6"/>
  <path d="M-128 900V560c0-60 26-96 66-104 10 40 34 60 62 60s52-20 62-60c40 8 66 44 66 104v340z" fill="#474d30"/><path d="M-96 470c-6 30-8 60-8 90M96 470c6 30 8 60 8 90" stroke="#333821" stroke-width="22" fill="none"/>
  <path d="M-128 640h256M-128 700h256" stroke="#333821" stroke-width="8"/>
  <g fill="#545b38" stroke="#333821" stroke-width="4"><rect x="-114" y="716" width="66" height="110" rx="8"/><rect x="-36" y="716" width="66" height="110" rx="8"/><rect x="42" y="716" width="66" height="110" rx="8"/><path d="M-114 742h66M-36 742h66M42 742h66"/></g><rect x="-44" y="560" width="88" height="54" rx="6" fill="#545b38" stroke="#333821" stroke-width="4"/>
  ${FACE('#b97c55', '#5f3520', '#22150e')}
  <path d="M-22 360c8-4 14-3 22-1 8-2 14-3 22 1-6 8-14 10-22 10s-16-2-22-10z" fill="#8a4437"/><path d="M-50 340c8 34 26 54 50 54s42-20 50-54c-6 16-16 22-26 22-16-6-32-6-48 0-10 0-20-6-26-22z" fill="#22150e" opacity=".32"/>
  <path d="M-84 290c-8-82 26-124 84-124s92 42 84 124c-2 8-10 10-16 6-20-26-44-34-68-34s-48 8-68 34c-6 4-14 2-16-6z" fill="#515839"/><path d="M-84 290c20-34 50-46 84-46s64 12 84 46" stroke="#363b24" stroke-width="7" fill="none"/><path d="M-58 200c16-18 36-24 58-24M-40 226c20-10 60-12 88 4" stroke="#6b7350" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M-72 296c0 44 20 84 48 100M72 296c0 44-20 84-48 100" stroke="#2c301d" stroke-width="8" fill="none"/><path d="M-26 392c16 14 36 14 52 0" stroke="#2c301d" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M-190 590c-30 90-20 140 30 150l86-64-22-36-54 26c-8-20-6-44 2-76zM190 590c30 90 20 140-30 150l-86-64 22-36 54 26c8-20 6-44-2-76z" fill="#5a6239" stroke="#474d30" stroke-width="3"/>
  <path d="M-100 640c12-22 36-26 46-14l14 40c-10 20-34 24-48 12zM100 640c-12-22-36-26-46-14l-14 40c10 20 34 24 48 12z" fill="#2b2d26"/><path d="M-84 632l12 34M-68 628l12 32M84 632l-12 34M68 628l-12 32" stroke="#50534a" stroke-width="4"/>`;

const DARK = 'values=".13 .05 .02 0 .015 .05 .11 .02 0 .015 .04 .05 .10 0 .03 0 0 0 1 0"';

function figure(p, who, stand, x) {
  const body = who === 'fighter' ? FIGHTER : GUIDE;
  if (stand === 'front') return `<g transform="translate(${x} 0)">${body}</g>`;
  if (stand === 'side') {
    return `<defs><filter id="${p}d" color-interpolation-filters="sRGB"><feColorMatrix values=".34 .06 .02 0 0 .05 .30 .03 0 0 .04 .06 .30 0 .02 0 0 0 1 0"/></filter>
      <linearGradient id="${p}g" gradientUnits="userSpaceOnUse" x1="-60" y1="0" x2="60" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${p}m" maskUnits="userSpaceOnUse" x="-260" y="100" width="520" height="820"><rect x="-260" y="100" width="520" height="820" fill="url(#${p}g)"/></mask></defs>
      <g transform="translate(${x} 0)">${body}<g mask="url(#${p}m)"><g filter="url(#${p}d)">${body}</g></g></g>`;
  }
  return `<defs><filter id="${p}k" x="-10%" y="-5%" width="120%" height="110%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="edge"/><feGaussianBlur in="edge" stdDeviation="3" result="soft"/><feFlood flood-color="#fff0c4"/><feComposite in2="soft" operator="in" result="rim"/><feColorMatrix in="SourceGraphic" ${DARK} result="dark"/><feMerge><feMergeNode in="rim"/><feMergeNode in="dark"/></feMerge></filter></defs>
    <g transform="translate(${x} 0)" filter="url(#${p}k)">${body}</g>`;
}

// ---------- The three views of the room ----------

const helmet = (x, y, c = '#5b6340') => `<path d="M${x - 44} ${y}c-4-50 16-72 44-72s48 22 44 72z" fill="${c}"/><path d="M${x - 50} ${y}h100" stroke="#2f3420" stroke-width="8" stroke-linecap="round"/>`;
const canteen = (x, y) => `<rect x="${x - 26}" y="${y - 66}" width="52" height="66" rx="16" fill="#7a8157"/><rect x="${x - 10}" y="${y - 82}" width="20" height="18" rx="4" fill="#33371f"/>`;
const rope = (x, y) => `<g fill="none" stroke="#c9a56a" stroke-width="9"><ellipse cx="${x}" cy="${y - 26}" rx="42" ry="22"/><ellipse cx="${x}" cy="${y - 34}" rx="38" ry="19"/><ellipse cx="${x}" cy="${y - 42}" rx="34" ry="16"/></g>`;

/** The map on the wall: the one thing that must never get into an operational picture. */
const wallMap = (x, y, w, h) => `<g transform="translate(${x} ${y})"><rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" fill="#7a5a38"/><rect width="${w}" height="${h}" fill="#f0ead2"/>
  <svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 400 310" preserveAspectRatio="none"><path d="M0 0h170c20 60-30 90-10 150S40 260 0 250z" fill="#cfdcae"/><path d="M400 90c-60 0-90 40-70 90s-60 60-50 130h120z" fill="#cfdcae"/><path d="M190 0c-20 70 40 100 20 170s30 90 10 140" stroke="#7fb0cf" stroke-width="12" fill="none"/>
  <g fill="none" stroke="#b08a5a" stroke-width="3"><ellipse cx="90" cy="110" rx="70" ry="52"/><ellipse cx="90" cy="110" rx="46" ry="32"/><ellipse cx="90" cy="110" rx="22" ry="14"/><ellipse cx="312" cy="70" rx="60" ry="40"/><ellipse cx="312" cy="70" rx="32" ry="20"/></g>
  <g stroke="#c0b594" stroke-width="1.500"><path d="M100 0v310M200 0v310M300 0v310M0 100h400M0 200h400"/></g>
  <path d="M60 250l70-46 60 20 80-70" stroke="#c4271a" stroke-width="7" fill="none" stroke-dasharray="16 10"/><circle cx="270" cy="154" r="17" fill="none" stroke="#c4271a" stroke-width="7"/><path d="M52 242l16 16M68 242l-16 16" stroke="#c4271a" stroke-width="7"/></svg>
  <circle cx="${w / 2}" cy="4" r="6" fill="#c4271a"/></g>`;

const VIEWS = {
  front: (p) => `<defs><linearGradient id="${p}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe3c8"/><stop offset="1" stop-color="#d6c5a2"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#${p}w)"/><rect y="800" width="1600" height="100" fill="#9b8463"/><path d="M0 800h1600" stroke="#7a6446" stroke-width="8"/>
    <g fill="#fffbe6" opacity=".7"><path d="M560 60h150v200H548zM728 60h150v200H726zM548 278h164v210H536zM726 278h152v210H724z"/><path d="M896 60h150l10 200H894zM896 278h160l10 210H896z"/></g>
    ${wallMap(120, 120, 400, 310)}
    <g><rect x="1150" y="90" width="390" height="720" fill="#8a673f"/><rect x="1168" y="108" width="354" height="702" fill="#5f452a"/><path d="M1168 290h354M1168 470h354M1168 650h354" stroke="#8a673f" stroke-width="18"/>
    ${helmet(1236, 280)}${helmet(1350, 280)}${helmet(1460, 280)}${canteen(1220, 460)}${canteen(1290, 460)}${canteen(1360, 460)}${rope(1454, 460)}<rect x="1200" y="540" width="130" height="100" rx="8" fill="#e8e4d8"/><path d="M1265 562v56M1237 590h56" stroke="#c4271a" stroke-width="16"/>${rope(1430, 640)}<rect x="1196" y="700" width="290" height="100" fill="#6d7647"/><path d="M1196 730h290" stroke="#4e5531" stroke-width="6"/></g>
    <rect x="60" y="690" width="500" height="26" fill="#8a673f"/><path d="M96 716v88M524 716v88" stroke="#6b4e2e" stroke-width="18"/><path d="M150 690c0-60 20-92 74-92s70 32 70 92z" fill="#6d7647"/><path d="M168 640h110" stroke="#4e5531" stroke-width="8"/>`,

  side: (p) => `<defs><linearGradient id="${p}w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2cfa6"/><stop offset=".45" stop-color="#a08a68"/><stop offset="1" stop-color="#4b3d2e"/></linearGradient><linearGradient id="${p}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c4" stop-opacity=".85"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/></linearGradient><linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef4"/><stop offset="1" stop-color="#fff0c0"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#${p}w)"/><path d="M0 860L330 790h1270v110H0z" fill="#6a573f"/><path d="M0 860L330 790h1270" stroke="#4b3d2e" stroke-width="7" fill="none"/>
    <path d="M330 0v790" stroke="#8a7452" stroke-width="5"/>
    <path d="M40 20l230 90v470L40 660z" fill="url(#${p}s)"/><path d="M40 470c60-40 120-20 230-60v170L40 660z" fill="#dfe8c8"/><path d="M155 66v556M40 330l230-6" stroke="#8b6d45" stroke-width="16"/><path d="M40 20l230 90v470L40 660z" fill="none" stroke="#8b6d45" stroke-width="22"/>
    <g><rect x="1010" y="150" width="560" height="650" fill="#4a5638"/><path d="M1150 150v650M1290 150v650M1430 150v650" stroke="#2f3823" stroke-width="8"/><g stroke="#2f3823" stroke-width="6"><path d="M1040 200h80M1040 222h80M1180 200h80M1180 222h80M1320 200h80M1320 222h80M1460 200h80M1460 222h80"/></g><g fill="#c9b27c"><circle cx="1130" cy="480" r="9"/><circle cx="1270" cy="480" r="9"/><circle cx="1410" cy="480" r="9"/><circle cx="1550" cy="480" r="9"/></g></g>
    <path d="M380 230h230" stroke="#6b4e2e" stroke-width="16"/><g fill="#5b6340"><path d="M400 238c-20 60-24 140-14 220h84c10-80 6-160-14-220z"/><path d="M510 238c-20 60-24 140-14 220h84c10-80 6-160-14-220z"/></g><path d="M404 330h52M514 330h52M404 390h52M514 390h52" stroke="#3b4128" stroke-width="8"/>
    <path d="M270 110L1300 420v480H700L270 580z" fill="url(#${p}b)"/>`,

  back: (p) => `<defs><linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef6"/><stop offset=".7" stop-color="#ffeeb8"/><stop offset="1" stop-color="#ffd98a"/></linearGradient><radialGradient id="${p}o" cx="50%" cy="38%" r="62%"><stop offset=".35" stop-color="#ffe9b0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="900" fill="#3d352b"/><rect y="790" width="1600" height="110" fill="#2a241c"/><path d="M420 790h760l220 110H200z" fill="#ffdf9a" opacity=".5"/>
    <rect x="360" y="50" width="880" height="620" fill="url(#${p}s)"/><path d="M360 520c120-70 220-20 330-54s220-50 330-10 160 10 220-10v224H360z" fill="#f3dfa0"/><path d="M360 580c160-40 260 0 420-20s300-30 460-6v116H360z" fill="#e4c97e"/>
    <path d="M650 50v620M950 50v620M360 300h880" stroke="#4d4030" stroke-width="18"/><rect x="360" y="50" width="880" height="620" fill="none" stroke="#4d4030" stroke-width="30"/><rect x="330" y="670" width="940" height="30" fill="#57483a"/>
    <g fill="#1f1a14"><path d="M60 230h210v580H60z"/><path d="M1350 160h200v650h-200z"/></g><g stroke="#3d352b" stroke-width="7"><path d="M165 230v580M1350 320h200M1350 480h200M1350 640h200"/></g><g fill="#120f0b">${helmet(1410, 312, '#120f0b')}${helmet(1500, 312, '#120f0b')}</g>
    <rect width="1600" height="900" fill="url(#${p}o)"/>`,
};

/** One view of the room with one person in it. */
export function roomView({ stand, who }) {
  const p = `s${uid++}`;
  return `${VIEWS[stand](p)}${figure(p, who, stand, PLACES[stand].face.x)}`;
}

/** A soldier with a backpack who walks to the left. Feet at (0, 0), about 270 high. */
function walker(x, y, s, stride, colour = '#5f6840') {
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10-130l${18 + stride} 66 ${14} 60" stroke="#3d4429" stroke-width="28" fill="none"/><path d="M${22 + stride + 14}-6h-20" stroke="#1f1a14" stroke-width="20"/>
    <path d="M36-232c30 0 46 22 46 56s-14 52-40 52H22z" fill="#3a4028"/><path d="M52-226v98" stroke="#262b1a" stroke-width="5"/>
    <path d="M4-130l${-26 - stride} 60 ${6} 62" stroke="${colour}" stroke-width="30" fill="none"/><path d="M${-26 - stride + 10}-6h-26" stroke="#1f1a14" stroke-width="20"/>
    <path d="M-22-222c20-16 46-12 54 4 8 34 4 66-4 92h-46c-10-30-14-66-4-96z" fill="${colour}"/><path d="M-14-214c14 30 26 52 40 62" stroke="#3a4028" stroke-width="9" fill="none"/>
    <path d="M-2-204l-22 46-26 14" stroke="#6f7a4b" stroke-width="20" fill="none"/><circle cx="-54" cy="-142" r="11" fill="#b97c55"/>
    <path d="M-26-262c0-18 12-26 26-26s24 10 24 28-10 32-24 32-26-14-26-34z" fill="#b97c55"/><path d="M-32-262c-2-34 12-46 34-46s34 16 32 48c-20-6-40-8-66-2z" fill="#4a5132"/>
  </g>`;
}

/** The yard, seen from inside the open shed: a wall with the map, the door post, and the force going out. */
export function yardView() {
  const p = `s${uid++}`;
  return `<defs><linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f9fc4"/><stop offset=".62" stop-color="#cfe3df"/><stop offset="1" stop-color="#ffe6b6"/></linearGradient><linearGradient id="${p}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b77d"/><stop offset="1" stop-color="#a87e48"/></linearGradient><radialGradient id="${p}o"><stop offset="0" stop-color="#fffbe0"/><stop offset=".25" stop-color="#fff0b8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe6b6" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="520" fill="url(#${p}s)"/><circle cx="620" cy="430" r="190" fill="url(#${p}o)"/>
    <g fill="#fff" opacity=".7"><path d="M860 190c10-30 60-34 80-10 30-16 70 0 70 24 20 0 30 26 6 30H850c-26-4-20-42 10-44zM1240 130c10-24 50-28 66-8 24-12 56 0 56 20 16 0 24 20 6 24h-134c-20-4-16-34 6-36z"/></g>
    <path d="M430 520c90-60 170-90 270-66s180-60 300-40 200 60 320 20 200-10 280 14v72z" fill="#8f9f86"/><path d="M430 520c120-34 220-46 330-26s240-40 380-20 280 8 460 20v26z" fill="#6f8460"/>
    <rect y="520" width="1600" height="380" fill="url(#${p}g)"/><path d="M430 520h1170" stroke="#5f7050" stroke-width="5"/>
    <path d="M1600 610c-300-20-520 0-760 60s-300 120-330 230h560c60-120 240-200 530-220z" fill="#e8cf9c" opacity=".75"/>
    <g fill="#3f5a3a"><path d="M1440 520c-10-70 0-120 24-150 40 10 60 80 44 150z"/><path d="M1510 520c-6-50 4-90 22-110 30 8 44 60 34 110z"/><path d="M1376 520c-6-40 0-70 16-90 26 10 36 50 28 90z"/></g>
    <g stroke="#5d6b74" stroke-width="7" fill="none"><path d="M690 520l14-150M770 520l-14-150M694 470h72M700 420h60"/></g><path d="M684 306h92v66h-92z" fill="#8a98a0"/><path d="M676 308l54-34 54 34z" fill="#6f7c84"/>
    <g stroke="#7f8a6b" stroke-width="5"><path d="M820 520v-46M900 520v-46M980 520v-46M1060 520v-46M1140 520v-46M1220 520v-46M1300 520v-46"/><path d="M800 486h520M800 502h520" stroke-width="2.500"/></g>
    <g fill="#7a5a32" opacity=".35"><ellipse cx="985" cy="704" rx="70" ry="10"/><ellipse cx="1085" cy="698" rx="70" ry="10"/><ellipse cx="1185" cy="706" rx="70" ry="10"/><ellipse cx="1285" cy="700" rx="70" ry="10"/></g>
    ${walker(1290, 698, 0.86, 10, '#667046')}${walker(1185, 704, 0.9, -4, '#5f6840')}${walker(1082, 698, 0.87, 12, '#69734a')}${walker(980, 706, 0.92, 2, '#5f6840')}
    <path d="M944 560V404" stroke="#4d4030" stroke-width="7"/><path d="M946 408c30-14 46 12 78-2v46c-30 14-48-12-78 2z" fill="#d9482b"/>
    <path d="M0 0h1600v64H480v836H0z" fill="#cdbb98"/><path d="M430 0h50v900h-50z" fill="#6b5236"/><path d="M430 0h1170v30H430z" fill="#5a4530"/><path d="M430 64h1170" stroke="#6b5236" stroke-width="14"/><path d="M0 800h430v100H0z" fill="#8f7a5c"/><path d="M0 800h430" stroke="#6b5236" stroke-width="7"/>
    <path d="M480 74v826" stroke="#000" stroke-opacity=".25" stroke-width="12"/>
    ${wallMap(90, 170, 294, 300)}
    <rect x="60" y="640" width="330" height="22" fill="#7a5a38"/><path d="M90 662v140M360 662v140" stroke="#5a4028" stroke-width="16"/>${helmet(150, 640)}${helmet(270, 640)}`;
}
