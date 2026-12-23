// Portal der Gegner, Steine: zwei einwärts geneigte Findlinge mit Runen, schwebende Bruchstücke des Sturzes, Wurzeln, die alles umklammern.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { kippe, lage, type Farbe, type P2 } from './common';
import { brocken } from './rock';

const D = hex('#625a74'), DD = hex('#2b2639'), H = hex('#948ca4'), WURZEL = [hex('#493539'), hex('#80645f')];
/** Mitte und Halbmesser der Öffnung. */
export const OEFFNUNG = { x: 0, y: -128, a: 62, h: 122 };

const felsfarbe = (s: number): Farbe => (x, y) => {
  const n = fbm(x / 15 + s, y / 34, 4, 6) - 0.5, k = fbm(x / 4, y / 7, 2, s + 9) - 0.5;
  return mix3(mix3(D, n > 0 ? H : DD, klemme(Math.abs(n) * 2.6)), DD, klemme(k * 1.3));
};

/** Fläche eines Findlings: Umriss, Neigung der Normalen und Ton. */
interface Seite { p: Pt[]; n: P2; ton: number }

/** Findlinge als Folge behauener Flächen, dunkle zuerst. */
const FINDLINGE: { seed: number; rand: Pt[]; seiten: Seite[] }[] = [
  { seed: 3, rand: [[-119, 6, 1], [-121, -60], [-113, -150], [-100, -232], [-74, -299, 1], [-57, -262, 1], [-60, -196], [-69, -128], [-58, -52], [-54, 6, 1]], seiten: [
    { p: [[-119, 6, 1], [-121, -60], [-113, -150], [-100, -232], [-74, -299, 1], [-88, -214, 1], [-97, -140, 1], [-101, -58, 1], [-104, 6, 1]], n: [-0.72, -0.18], ton: 0.8 },
    { p: [[-74, -299, 1], [-57, -262, 1], [-60, -196], [-69, -128], [-58, -52], [-54, 6, 1], [-66, 6, 1], [-70, -60, 1], [-79, -132, 1], [-70, -210, 1]], n: [0.72, 0.05], ton: 0.72 },
    { p: [[-96, -178, 1], [-88, -206, 1], [-76, -196, 1], [-82, -170, 1]], n: [-0.1, -0.7], ton: 1.35 }] },
  { seed: 8, rand: [[56, 6, 1], [52, -46], [63, -112], [57, -176], [54, -224, 1], [68, -263, 1], [82, -250, 1], [98, -196], [109, -120], [116, -52], [121, 6, 1]], seiten: [
    { p: [[56, 6, 1], [52, -46], [63, -112], [57, -176], [54, -224, 1], [68, -263, 1], [67, -214, 1], [70, -166, 1], [74, -108, 1], [66, -48, 1], [70, 6, 1]], n: [-0.72, 0.05], ton: 0.72 },
    { p: [[68, -263, 1], [82, -250, 1], [98, -196], [109, -120], [116, -52], [121, 6, 1], [107, 6, 1], [101, -60, 1], [95, -128, 1], [84, -200, 1]], n: [0.72, -0.18], ton: 0.95 },
    { p: [[74, -140, 1], [86, -150, 1], [94, -124, 1], [82, -112, 1]], n: [0.1, 0.65], ton: 0.62 }] },
];

/** Runen: Striche in Einheiten 1, je Rune Mitte, Größe und Neigung. */
const ZEICHEN: P2[][][] = [
  [[[0, 1], [0, -1]], [[0, -1], [0.6, -0.4], [0, 0.1]]],
  [[[-0.5, 1], [-0.5, -1], [0.5, 0], [-0.5, 0.2]], [[0.5, 0], [0.5, 1]]],
  [[[0, 1], [0, -1]], [[-0.6, -0.5], [0, 0.1], [0.6, -0.5]]],
  [[[-0.5, -1], [0.5, -0.2], [-0.5, 0.3], [0.5, 1]]],
  [[[0, 1], [0, -1]], [[-0.55, 0.1], [0.55, -0.6]], [[-0.55, 0.7], [0.55, 0]]],
];
const LAGEN: [number, number, number, number][] = [[-84, -34, 10, 0.02], [-84, -72, 10, 0.03], [-85, -110, 10, 0.08], [-84, -152, 9, 0.12], [-75, -232, 7.6, 0.2], [86, -28, 10, 0.02], [87, -66, 10, -0.04], [83, -100, 9, -0.06], [78, -182, 8, -0.12], [73, -222, 6.6, -0.16]];

/** Alle Runen als Züge mit ihrer Nummer; die Steine tragen sie als Kerbe, der Wirbel lässt sie glühen. */
export const RUNEN: P2[][][] = LAGEN.map(([x, y, s, w], i) => { const l = lage(x, y, w, s); return ZEICHEN[(i * 3) % 5].map((z) => l.li(z)); });
/** Bruchstücke des Sturzes: x, y (unten), Breite, Höhe. */
const SCHWEBEND: [number, number, number, number][] = [[-38, -252, 27, 25], [-9, -273, 32, 24], [27, -262, 24, 22], [45, -285, 11, 10], [-30, -287, 9, 9]];

function findling(b: Blatt, { seed, rand, seiten }: (typeof FINDLINGE)[number]): void {
  const f = felsfarbe(seed), r = zufall(seed);
  b.form(kurve(rand), { f, rund: 13, ao: 0.6, aoR: 8, win: 1.5 });
  const ganz = b.letzte;
  for (const s of seiten) {
    b.letzte = ganz;
    b.form(kurve(s.p), { f: (x, y) => f(x, y).map((c) => c * s.ton) as RGB, rund: 5, ao: 0, nur: true, schnitt: true, win: 1.5 });
    kippe(b, ...s.n);
  }
  b.letzte = ganz;
  const [x0, x1] = [Math.min(...rand.map((p) => p[0])), Math.max(...rand.map((p) => p[0]))];
  for (let i = 0; i < 26; i++) {
    const x = x0 + r() * (x1 - x0), y = -r() * 270, l = 10 + r() * 26, d = (r() - 0.5) * 9;
    b.wulst(glied([[x, y, 0.4], [x + d, y - l * 0.5, 1 + r()], [x + d * 0.6, y - l, 0.3]]), r() < 0.65 ? -1.1 : 0.9, 1.5, r() < 0.65 ? -0.55 : 0.4);
  }
}

/** Wurzel, die am Stein hinaufkriecht und sich oben ringelt. */
function wurzel(b: Blatt, r: () => number, i: number): void {
  const s = i % 2 ? 1 : -1, p: Gl[] = [], n = 9;
  let x = s * (54 + r() * 72), y = 7;
  const steil = 9 + r() * 11, dick = 2.6 + r() * 2.8;
  for (let k = 0; k <= n; k++) {
    p.push([x, y, dick * (1 - k / (n + 1)) + 0.5]);
    x += (r() - 0.5) * 17 - s * (k < 5 ? 2.4 : -1.2);
    y -= steil * (0.6 + r() * 0.8);
  }
  b.form(glied(p), { f: (u, v) => mix3(WURZEL[0], WURZEL[1], klemme(fbm(u / 3, v / 9, 2, i) * 1.8 - 0.4)), rund: 2.8, ao: 0.55, aoR: 3 });
}

/** Die Steine als Blatt; `nurForm` spart die Oberfläche, wenn nur die Deckung gebraucht wird. */
export function portalsteine(S = 3): Blatt {
  const b = new Blatt(276, 342, S, -138, -309), r = zufall(6);
  for (const [x, h, w, seed] of [[-108, 84, 40, 4], [110, 104, 36, 5]]) brocken(b, { x, y: 5, b: w, h, n: 14, seed, f: felsfarbe(seed), tief: 0.3 });
  for (const q of FINDLINGE) findling(b, q);
  for (const rune of RUNEN) for (const z of rune) {
    b.strich(z.map(([x, y]) => [x + 0.8, y + 0.9, 1.5]), H, { nur: true });
    b.strich(z.map(([x, y]) => [x, y, 1.4]), hex('#0e0b14'), { nur: true, lk: 0.3 });
  }
  for (let i = 0; i < 15; i++) wurzel(b, r, i);
  for (const [x, y, w, h] of SCHWEBEND) brocken(b, { x, y, b: w, h, n: 13, seed: Math.round(x + 90), f: felsfarbe(2), tief: 0.5, ao: 0 });
  for (const [x, w, h, s] of [[-122, 20, 12, 1], [-52, 22, 13, 2], [54, 24, 14, 3], [122, 16, 11, 7], [-90, 16, 9, 8], [92, 18, 10, 9]]) brocken(b, { x: klemme(x, -114, 114), y: 7, b: w, h, n: 12, seed: s, f: felsfarbe(s) });
  return b;
}

