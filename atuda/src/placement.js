// The short "placement test" of the second door (אלונים): 8 questions of the game's own, in two versions so that the second
// attempt is not the same test. Nothing here is copied from the Technion's test. Every answer is computed from the numbers
// of the question, and .devtools/atuda-bot.js checks them again in another way.
//
// A question: { id, q: [parts], options: [text], answer: index, why, data }. A part in {braces} is a formula (left to right).

const VERSIONS = [
  { rem: { a: 3, b: 5, r: 7 }, abs: { a: 2, b: 1 }, pow: 4, quant: 0, choose: 6, max: 1, log: { base: 2, c: 2, k: 3, x: 4 }, seq: 2027 },
  { rem: { a: 2, b: 4, r: 6 }, abs: { a: 3, b: 3 }, pow: 6, quant: 1, choose: 7, max: 2, log: { base: 2, c: 6, k: 4, x: 8 }, seq: 2028 },
];
export const PLACEMENT_VERSIONS = VERSIONS.length;
export const PLACEMENT_NEED = 6; // of 8, like the official 75

const SUP = { 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };
const SUB = { 2: '₂', 3: '₃' };
const frac = (n) => (n === 0.5 ? '½' : String(n).replace('-', '−'));

/** (1 + i)^n as [real, imaginary]. */
function power(n) {
  let [re, im] = [1, 0];
  for (let k = 0; k < n; k++) [re, im] = [re - im, re + im];
  return [re, im];
}
const complexText = ([re, im]) => (im === 0 ? frac(re) : re === 0 ? `${im === 1 ? '' : im === -1 ? '−' : frac(im)}i` : `${frac(re)} + ${frac(im)}i`);

/** How many real solutions ||x| − a| = b has (a > 0, b ≥ 0). */
function absSolutions(a, b) {
  let count = 0;
  for (const t of new Set([a + b, a - b])) count += t > 0 ? 2 : t === 0 ? 1 : 0;
  return count;
}

const QUANTIFIERS = [
  {
    text: 'לכל x קיים y כך ש־{x + y = 0}',
    logic: { outer: 'all', first: 'x', not: false },
    options: [
      { text: 'קיים x כך שלכל y מתקיים {x + y ≠ 0}', logic: { outer: 'some', first: 'x', not: true } },
      { text: 'קיים y כך שלכל x מתקיים {x + y = 0}', logic: { outer: 'some', first: 'y', not: false } },
      { text: 'לכל x ולכל y מתקיים {x + y ≠ 0}', logic: { outer: 'every', first: 'x', not: true } },
      { text: 'לכל x קיים y כך ש־{x + y ≠ 0}', logic: { outer: 'all', first: 'x', not: true } },
    ],
  },
  {
    text: 'קיים x כך שלכל y מתקיים {x · y = 0}',
    logic: { outer: 'some', first: 'x', not: false },
    options: [
      { text: 'לכל x קיים y כך ש־{x · y ≠ 0}', logic: { outer: 'all', first: 'x', not: true } },
      { text: 'קיים x כך שלכל y מתקיים {x · y ≠ 0}', logic: { outer: 'some', first: 'x', not: true } },
      { text: 'לכל x ולכל y מתקיים {x · y ≠ 0}', logic: { outer: 'every', first: 'x', not: true } },
      { text: 'לכל y קיים x כך ש־{x · y = 0}', logic: { outer: 'all', first: 'y', not: false } },
    ],
  },
];

/** Put the right answer among the wrong ones, in a random place. */
function mix(right, wrong, rand) {
  const options = [...new Set([right, ...wrong])].slice(0, 4);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, answer: options.indexOf(right) };
}

export function placementTest(version, rand = Math.random) {
  const v = VERSIONS[version % VERSIONS.length];
  const m = v.rem.r - 1 + v.rem.a - v.rem.b;
  const sols = absSolutions(v.abs.a, v.abs.b);
  const pow = power(v.pow);
  const quant = QUANTIFIERS[v.quant];
  const pairs = (v.choose * (v.choose - 1)) / 2;
  const seqIndex = (v.seq - 1) % 3; // the sequence repeats every three terms: 2, −1, ½
  const seqTerms = ['2', '−1', '½'];
  const quantOptions = mix(quant.options[0].text, quant.options.slice(1).map((o) => o.text), rand);
  return [
    {
      id: 'rem',
      q: `השארית של {x³ − ${v.rem.a}x² + mx + ${v.rem.b}} בחלוקה ב־{(x − 1)} היא ${v.rem.r}. מהו {m}?`,
      ...mix(String(m), [String(m - 2), String(m - 1), String(m + 2)], rand),
      why: `מציבים {x = 1}: {1 − ${v.rem.a} + m + ${v.rem.b} = ${v.rem.r}}.`,
      data: v.rem,
    },
    {
      id: 'abs',
      q: `כמה פתרונות ממשיים יש למשוואה {||x| − ${v.abs.a}| = ${v.abs.b}} ?`,
      ...mix(String(sols), ['1', '2', '3', '4', '5'].filter((s) => s !== String(sols)).slice(-3), rand),
      why: `{|x|} שווה ל־${v.abs.a + v.abs.b} או ל־${v.abs.a - v.abs.b}, וסופרים את הפתרונות של כל אחד.`,
      data: v.abs,
    },
    {
      id: 'pow',
      q: `כמה זה {(1 + i)${SUP[v.pow]}} ?`,
      ...mix(complexText(pow), [[-pow[0], -pow[1]], [-pow[1], pow[0]], [pow[1], -pow[0]]].map(complexText), rand),
      why: `{(1 + i)² = 2i}, ומשם מעלים בחזקת ${v.pow / 2}.`,
      data: { n: v.pow },
    },
    {
      id: 'quant',
      q: `מהי השלילה של המשפט: "${quant.text}"?`,
      long: true,
      ...quantOptions,
      why: 'הופכים כל "לכל" ל"קיים" ולהפך, ושוללים את מה שבסוף.',
      data: { logic: quant.logic, options: quantOptions.options.map((text) => quant.options.find((o) => o.text === text).logic) },
    },
    {
      id: 'choose',
      q: `כמה תת־קבוצות בנות 2 איברים יש לקבוצה בת ${v.choose} איברים?`,
      ...mix(String(pairs), [String(v.choose * 2), String(v.choose * (v.choose - 1)), String(v.choose * v.choose)], rand),
      why: `{${v.choose} · ${v.choose - 1} ÷ 2 = ${pairs}}. הסדר לא חשוב.`,
      data: { n: v.choose },
    },
    {
      id: 'max',
      q: v.max === 1 ? 'באיזה {x} יש לפונקציה {f(x) = x · e⁻ˣ} מקסימום?' : 'באיזה {x} יש לפונקציה {f(x) = x · e⁻²ˣ} מקסימום?',
      ...mix(frac(1 / v.max), v.max === 1 ? ['0', 'e', 'אין'] : ['0', '1', '2'], rand),
      why: v.max === 1 ? 'הנגזרת {(1 − x) · e⁻ˣ} מתאפסת ב־{x = 1}.' : 'הנגזרת {(1 − 2x) · e⁻²ˣ} מתאפסת ב־{x = ½}.',
      data: { k: v.max },
    },
    {
      id: 'log',
      q: `{log${SUB[v.log.base]}x + log${SUB[v.log.base]}(x − ${v.log.c}) = ${v.log.k}}. מהו {x}?`,
      ...mix(String(v.log.x), [`−${v.log.x - v.log.c}`, `${v.log.x} או −${v.log.x - v.log.c}`, String(v.log.x * 2)], rand),
      why: `{x(x − ${v.log.c}) = ${v.log.base ** v.log.k}}, והפתרון השלילי לא בתחום.`,
      data: v.log,
    },
    {
      id: 'seq',
      q: `{a₁ = 2} , {aₙ₊₁ = 1 ÷ (1 − aₙ)}. מהו האיבר ה־${v.seq} בסדרה?`,
      ...mix(seqTerms[seqIndex], [...seqTerms.filter((_, k) => k !== seqIndex), '0'], rand),
      why: 'הסדרה חוזרת כל שלושה איברים: {2 , −1 , ½}.',
      data: { n: v.seq },
    },
  ];
}
