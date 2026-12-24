// Eisenkäfer: Flügeldecken aus vier geschmiedeten, überlappenden Platten mit Mittelnaht, aus den Fugen glimmt die Esse in seinem Leib.
import { glatt, glied, hex, klemme, kurve, mix, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, TAU, type P2 } from '../foes/rig';
import { beine } from './beetleLegs';
import { kopf } from './beetleHead';
import type { Gerippe } from './beetlePose';
import { glut } from './ember';
import { dorn, eisen, kante, kratzer, niete, platte, STAHL } from './iron';

/** Fugen zwischen den Platten, von hinten nach vorn, samt den Enden. */
const FUGEN = [0, 0.22, 0.46, 0.71, 1];
/** Deckpanzer: s 0 hinten .. 1 vorn, v 0 Unterkante .. 1 Grat; Ergebnis im Leibkreuz. Die Unterkante hängt je Platte im Bogen durch und zieht sich hinten herab. */
export function kuppel(s: number, v: number): P2 {
  const t = klemme(s) * 2 - 1, hoch = 566 * Math.max(0, 1 - Math.abs(t * 0.98 + 0.02) ** 2.5) ** 0.56, k = Math.max(1, FUGEN.findIndex((q) => q >= klemme(s, 0.001))), lage = (klemme(s) - FUGEN[k - 1]) / (FUGEN[k] - FUGEN[k - 1]);
  const saum = 22 * Math.sin(Math.PI * klemme(lage)) + 34 * glatt(0.3, 0, s);
  return [-272 + t * 550 + 46 * Math.sin(Math.PI * v) * (0.4 + t * 0.6) - 26 * v * t, 18 + saum * (1 - v) - hoch * v];
}

/** Bauch: dunkle Segmente, zwischen denen es glimmt; er liegt im Schatten der Platten. */
function bauch(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g, f = eisen(STAHL, K(0, 0), 0.34);
  platte(b, K, [[-740, 10], [-560, 70], [-240, 92], [60, 80], [230, 30], [180, -60], [-700, -60]], { f, rund: 50, lk: 0.5, glanz: 0.2 });
  for (let i = 0; i < 5; i++) {
    const x = -600 + i * 165, t = 0.42 + 0.12 * Math.sin(TAU * (o.ph + i * 0.2));
    b.strich(G([[x, 24, 4], [x + 14, 60, 8], [x + 8, 84, 3]], K), glut(t), { ao: 0.4, aoR: 10, lk: 0.6 });
  }
}

/** Zug quer über die Kuppel an der Stelle s, von unten zum Grat. */
const quer = (g: Gerippe, s: number, breit: (v: number) => number, von = 0, bis = 1): Gl[] => Array.from({ length: 9 }, (_q, i) => {
  const v = mix(von, bis, i / 8);
  return [...g.K(...kuppel(s + 0.02 * Math.sin(Math.PI * v), v)), breit(v)];
});

/** Eine Platte von s0 bis s1: Ihr hinterer Rand liegt über der nächsten, darunter klafft die Fuge mit der Glut. */
function deckplatte(b: Fellblatt, g: Gerippe, nr: number): void {
  const { K, o } = g, auf = klemme(o.spalt), s0 = FUGEN[nr], s1 = Math.min(1, FUGEN[nr + 1] + 0.03), mitte = K(-255, -40), hub = nr ? 13 + 9 * auf : 0;
  if (nr) {
    const heiss = 0.52 + 0.22 * auf + 0.08 * Math.sin(TAU * (o.ph + nr * 0.3)), offen = 11 + 15 * auf;
    b.form(glied(quer(g, s0 - 0.018, () => offen + 13), 4), { f: hex('#0b090d'), rund: 8, lk: 0.4, ao: 0.7, aoR: 26, nur: true });
    b.feinform(glied(quer(g, s0 - 0.014, (v) => offen * (0.5 + 0.5 * Math.sin(Math.PI * v))), 4) as P2[], { f: (x, y) => glut(heiss + 0.16 * Math.sin(x * 0.05 + y * 0.031 + nr)), rund: 6, lk: 0.6, ao: 0, nur: true }, 0.8);
  }
  // Umriss: hinterer Rand hoch, Grat nach vorn, vorderer Rand herab, Saum zurück; der hintere Rand steht über
  const heb = (s: number, v: number): P2 => {
    const [x, y] = K(...kuppel(s, v)), k = hub * glatt(0.13, 0, s - s0) * glatt(0.1, 0.75, v), dx = x - mitte[0], dy = y - mitte[1], d = Math.hypot(dx, dy) || 1;
    return [x + (dx / d) * k, y + (dy / d) * k];
  };
  const rand: Pt[] = [], N = 8;
  for (let i = 0; i < N; i++) rand.push([...heb(s0 + 0.02 * Math.sin((Math.PI * i) / N), i / N), i ? 0 : 1] as Pt);
  for (let i = 0; i <= N; i++) rand.push([...heb(mix(s0, s1, i / N), 1), i === 0 ? 1 : 0] as Pt);
  for (let i = N; i >= 0; i--) rand.push([...heb(mix(s0 + 0.004, s1, i / N), 0), i === N ? 1 : 0] as Pt);
  const ton = eisen(STAHL, K(0, 0), 1, 0.2), oben = K(-265, -330);
  const f = (x: number, y: number): RGB => {
    const c = ton(x, y), k = mix(0.7, 1.32, glatt(120, -190, y - oben[1])) * (0.95 + 0.05 * nr);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  b.feinform(kurve(rand, true, 2) as P2[], { f, rund: 150, ao: 0.75, aoR: 26, glanz: 0.8, win: (x) => 0.35 + (x - mitte[0]) / 900 }, 0.4);
  schmiede(b, g, nr, s0, s1);
}

/** Beulen, Kratzer mit hellem Grat, Nieten: je Platte ein paar an festen Stellen. */
const BEULEN: [number, number, number][][] = [[[0.6, 0.5, 34]], [[0.35, 0.36, 40], [0.72, 0.62, 28]], [[0.6, 0.4, 38]], [[0.32, 0.5, 34], [0.6, 0.3, 26]]];
const KRATZER: [number, number, number, number][][] = [[[0.5, 0.72, 46, 40]], [[0.4, 0.68, 60, 66], [0.55, 0.7, 44, 50]], [[0.3, 0.6, 74, 60]], [[0.35, 0.66, 40, 78]]];
function schmiede(b: Fellblatt, g: Gerippe, nr: number, s0: number, s1: number): void {
  const { K } = g, an = (t: number, v: number) => kuppel(mix(s0, s1, t), v), naht = (v: number): Gl[] => Array.from({ length: 5 }, (_q, i) => [...an(0.03 + i * 0.235, v), 5]);
  for (const [t, v, r] of BEULEN[nr]) b.wulst(glied(G([[...an(t, v), r], [...an(t + 0.12, v - 0.05), r * 0.8]] as Gl[], K)), -0.42, r * 0.7, -0.16);
  // Mittelnaht der Flügeldecken: Der Käfer ist leicht von oben gesehen, die ferne Hälfte liegt dahinter
  const dach: Pt[] = [...naht(0.85).map(([x, y]): Pt => [...K(x, y)]), ...naht(0.985).reverse().map(([x, y]): Pt => [...K(x, y)])];
  b.form(kurve(dach, true, 3), { f: eisen(STAHL, K(0, 0), 0.72, 0.2), rund: 16, ao: 0, nur: true, glanz: 0.5, win: 0 });
  b.haar(G(naht(0.85).map(([x, y]): Gl => [x, y, 7]), K), hex('#14161b'), hex('#14161b'), { deck: 0.9, nk: 0.3, lk: 0.6, fein: 0.8 });
  // Enger Glanzstreifen auf der Schulter der Platte
  b.haar(G(naht(0.775).map(([x, y], i): Gl => [x, y, [2, 8, 11, 8, 2][i]]), K), STAHL.hell, STAHL.hell, { deck: 0.75, nk: 0.2, glanz: 1.4, fein: 0.5 });
  for (const [t, v, dx, dy] of KRATZER[nr]) kratzer(b, K, an(t, v), [dx, dy], 5.5, STAHL);
  if (nr) {
    kante(b, (x, y) => [x, y], quer(g, s0 + 0.004, (v) => 4 + 4 * v, 0.03, 0.97), STAHL, 0.95);
    for (const v of [0.12, 0.36, 0.6]) niete(b, K(...kuppel(s0 + 0.05, v)), 15, STAHL);
  }
  // Heller Saum im Bogen der Platte
  kante(b, K, Array.from({ length: 5 }, (_q, i): Gl => {
    const [x, y] = an(0.06 + i * 0.22, 0.012);
    return [x, y - 7, 6];
  }), STAHL, 0.75);
}

/** Halsschild: gewölbte Platte mit Grat, hinten schiebt es sich unter den Deckpanzer. */
function halsschild(b: Fellblatt, g: Gerippe): void {
  const { K, o } = g, f = eisen(STAHL, K(400, 0), 1.02), d = 12 * klemme(o.spalt);
  platte(b, K, [[250 + d, 20], [236 + d, -190], [262 + d, -300], [330 + d, -330], [330, 30]], { f: (_x, y) => glut(0.42 + 0.14 * klemme(o.spalt) + 0.1 * Math.sin(y * 0.03 + TAU * o.ph)), rund: 14, lk: 0.6, glanz: 0 });
  platte(b, K, [[292 + d, 16, 1], [272 + d, -120], [300 + d, -334, 1], [420 + d, -330], [540 + d, -246], [600 + d, -110], [588 + d, 20, 1], [520 + d, 74], [400 + d, 66]], { f, rund: 88, ao: 0.6, glanz: 0.8, win: 0.6 });
  b.wulst(glied(G([[330 + d, -300, 10], [440 + d, -262, 15], [545 + d, -150, 10]], K)), 0.8, 14, 0.18).wulst(glied(G([[350 + d, -40, 16], [470 + d, -60, 20], [560 + d, -40, 10]], K)), -0.5, 20, -0.16);
  kante(b, K, [[296 + d, 6, 6], [282 + d, -130, 9], [308 + d, -322, 6]], STAHL);
  kante(b, K, [[330 + d, 52, 3], [430 + d, 60, 6], [530 + d, 60, 5], [580 + d, 18, 3]], STAHL, 0.7);
  // Vorderrand: ein aufgebogener Kragen, der das Halsschild vom Kopf trennt
  b.haar(G([[470 + d, -276, 4], [556 + d, -196, 12], [580 + d, -90, 13], [562 + d, 30, 8]], K), hex('#1b2027'), hex('#1b2027'), { deck: 0.8, nk: 0.4, lk: 0.6, fein: 0.6 });
  kante(b, K, [[486 + d, -284, 4], [580 + d, -196, 9], [604 + d, -92, 9], [588 + d, 20, 5]], STAHL, 0.95);
  kante(b, K, [[340 + d, -268, 3], [430 + d, -236, 8], [510 + d, -150, 3]], STAHL, 0.6);
  kratzer(b, K, [400 + d, -190], [60, 74], 5, STAHL);
  for (const [x, y] of [[322, -40], [318, -140], [332, -236]]) niete(b, K(x + d, y), 12, STAHL);
  // Zwei Dornen auf dem Grat
  for (const [x, y, dx, dy, q] of [[372, -312, 40, -104, 30], [482, -272, 66, -84, 26]]) {
    const [ax, ay] = K(x + d, y), [ex, ey] = K(x + d + dx, y + dy);
    dorn(b, [ax, ay], [ex - ax, ey - ay], q, STAHL, 1.1);
  }
}

export function male(b: Fellblatt, g: Gerippe): void {
  beine(b, g, 'f');
  bauch(b, g);
  kopf(b, g);
  halsschild(b, g);
  for (let i = 0; i < 4; i++) deckplatte(b, g, i);
  beine(b, g, 'n');
}
