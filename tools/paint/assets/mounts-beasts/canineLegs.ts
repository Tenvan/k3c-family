// Läufe der Reithunde: kräftige Schulter und Keule, schlanke Mittelhand, breite Pfote mit Zehen und Krallen. Die Kennzahl k ist die Lage auf der Gelenkkette.
import { glied, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';
import type { Lauf } from './caninePose';

/** Farben und Bau der Läufe einer Art. */
export interface Laufart {
  fell: (x: number, y: number) => RGB; fern: (x: number, y: number) => RGB; tief: RGB; hell: RGB; kralle: RGB;
  /** Dicke gegenüber dem Wolf, Länge der Behänge (0 = kurzes Fell), Größe der Pfote. */
  dick: number; behang: number; pfote: number;
}
type Glieder = [x: number, y: number, breite: number, k: number][];
const EINS: Abb = (x, y) => [x, y];
const an = (L: Lauf, dick: number) => (p: Glieder): Gl[] => p.map(([x, y, w, k]) => [...L.kette.punkt(x, y, k), w * dick]);

/** Mittelpfote: hinten rund und vom Boden gelöst, der Hund steht auf Zehen und Ballen. */
const PFOTE: Pt[] = [[-8, -10], [-16, -26], [-12, -46], [4, -56], [24, -50], [40, -32], [44, -10], [36, 1], [6, 1]];
/** Zehen von hinten nach vorn: Mitte, halbe Länge, halbe Höhe. Dazwischen bleibt je ein dunkler Spalt. */
const ZEHEN: [number, number, number, number][] = [[7, -13, 15, 14], [28, -17, 18, 18], [48, -14, 17, 15]];
const SPALTEN: Pt[][] = [[[14, -34], [17, -18], [16, -2]], [[37, -32], [40, -17], [38, -2]]];
/** Beim Abstoßen rollt die Pfote über die Zehen ab: Sie hebt sich so weit, dass die Spitze auf dem Boden bleibt. */
const BODEN = 1001;
function pfote(b: Figurenblatt, L: Lauf, a: Laufart, lk: number, fern: boolean): void {
  const c = Math.cos(L.w), s = Math.sin(L.w), g = a.pfote, x = L.ballen[0], y = Math.min(L.ballen[1], BODEN - Math.max(0, 69 * s * g)), P: Abb = (u, v) => [x + (u * c - v * s) * g, y + (u * s + v * c) * g];
  const f = (fern ? a.fern : a.fell)(800, 940);
  b.flaeche(PFOTE, P, { f, rund: 15, lk, ao: 0.35, aoR: 10, win: 0.35 + L.w });
  for (const [u, v, l, q] of ZEHEN) {
    b.zug([[u + l * 0.5, -10, 4.4], [u + l * 0.95, -6, 3.4], [u + l * 1.25, 1, 0.8]], P, a.kralle, { lk, glanz: 0.6 });
    b.flaeche([[u - l, v + q * 0.7], [u - l * 0.7, v - q * 0.7], [u, v - q], [u + l * 0.8, v - q * 0.4], [u + l, v + q * 0.5], [u + l * 0.6, v + q], [u - l * 0.7, v + q]], P, { f, rund: 10, lk, ao: 0.8, aoR: 9, win: 0.4 + L.w });
    // Helle Zehenkuppe
    b.zug([[u - l * 0.3, v - q * 0.62, 2], [u + l * 0.25, v - q * 0.55, 4.6], [u + l * 0.72, v - q * 0.05, 2]], P, mix3(f, a.hell, fern ? 0.25 : 0.6), { lk, nur: true });
  }
  for (const s of SPALTEN) b.zug(s.map(([u, v], i): Gl => [u, v, [1.4, 3.6, 3][i]]), P, mix3(a.tief, [0, 0, 0], 0.35), { lk: lk * 0.4, nur: true });
}

const ARM: Glieder = [[838, 520, 50, 0], [820, 590, 56, 0], [790, 660, 44, 0.2], [770, 706, 33, 0.6], [774, 760, 27, 1], [781, 816, 22, 1], [787, 862, 24, 1.4], [792, 896, 18.5, 1.8], [800, 928, 19, 2], [812, 950, 16, 2]];
export function vorderlauf(b: Figurenblatt, L: Lauf, a: Laufart, fern: boolean): void {
  const G = an(L, a.dick), lk = fern ? 0.42 : 1, k = L.kette, f = (X: number, Y: number) => (fern ? a.fern : a.fell)(...k.ruhe(X, Y));
  b.teil(fern ? 'vorderbeinFern' : 'vorderbein');
  pfote(b, L, a, lk, fern);
  b.form(glied(G(fern ? ARM.slice(2) : ARM)), { f, rund: 30, lk, ao: fern ? 0.25 : 0.4, aoR: 20, win: (X, Y) => (k.ruhe(X, Y)[1] < 700 ? 1.9 + k.d[0] : 1.5 + k.d[1]) });
  if (!fern) {
    b.falte(G([[846, 540, 22, 0], [832, 610, 26, 0], [796, 676, 18, 0.2]]), EINS, 0.6, 18, 0.1).falte(G([[790, 560, 10, 0], [768, 640, 14, 0], [752, 690, 9, 0.2]]), EINS, -0.6, 14, -0.2);
    b.falte(G([[786, 730, 8, 1], [792, 840, 6, 1]]), EINS, 0.6, 7, 0.1).falte(G([[784, 856, 10, 1.4], [788, 876, 10, 1.6]]), EINS, 0.5, 7, 0.08);
  }
  if (!fern && !a.behang) schulterfell(b, L, a);
  haare(b, L, a, [[752, 700, 0.6], [772, 850, 1.3]], fern);
}

const KEULE: [number, number, number][] = [
  [262, 462, 0], [352, 446, 0.1], [430, 510, 0.3], [462, 606, 0.45], [456, 680, 0.62], [410, 730, 0.9], [350, 764, 1], [304, 800, 1.2], [288, 834, 1.6], [264, 850, 1.7], [234, 832, 1.55], [238, 796, 1.3], [272, 748, 1], [278, 690, 0.8],
  [246, 620, 0.4], [232, 540, 0.1],
];
const MITTELFUSS: Glieder = [[258, 806, 22, 1.5], [264, 846, 21, 1.8], [272, 896, 18, 2], [281, 930, 18.5, 2], [294, 950, 16, 2]];
export function hinterlauf(b: Figurenblatt, L: Lauf, a: Laufart, fern: boolean): void {
  const k = L.kette, G = an(L, a.dick), lk = fern ? 0.38 : 1, f = (X: number, Y: number) => (fern ? a.fern : a.fell)(...k.ruhe(X, Y));
  b.teil(fern ? 'hinterbeinFern' : 'hinterbein');
  pfote(b, L, a, lk, fern);
  b.form(glied(G(MITTELFUSS)), { f, rund: 18, lk, ao: 0.2, win: 1.5 + k.d[2] });
  b.form(kurve(KEULE.map(([x, y, q]): Pt => k.punkt(x, y, q))), { f, rund: fern ? 40 : 54, lk, ao: fern ? 0.2 : 0.42, aoR: 24, win: (X, Y) => (k.ruhe(X, Y)[1] < 700 ? 2.1 + k.d[0] : 2.5 + k.d[1]) });
  if (!fern) {
    b.falte(G([[320, 520, 44, 0], [372, 610, 50, 0.3], [400, 690, 28, 0.7]]), EINS, 0.6, 26, 0.12).falte(G([[262, 600, 10, 0.4], [292, 690, 12, 0.8], [276, 756, 8, 1]]), EINS, -0.55, 12, -0.2);
    b.falte(G([[246, 800, 7, 1.4], [252, 832, 8, 1.6]]), EINS, 0.7, 7, 0.12).falte(G([[288, 776, 6, 1.1], [268, 812, 6, 1.4]]), EINS, -0.5, 7, -0.18);
  }
  if (!fern) flankenschatten(b, L, a);
  haare(b, L, a, [[272, 676, 0.75], [246, 780, 1.2]], fern);
}

/** Die Vorderkante der Keule liegt an der Flanke: Fell ohne Streiflicht, sonst blitzt sie beim Schwingen auf. */
function flankenschatten(b: Figurenblatt, L: Lauf, a: Laufart): void {
  for (let i = 0; i < 72; i++) {
    const t = ((i * 7) % 72) / 71, y = 456 + 254 * t, x = 432 + 34 * Math.sin(t ** 0.8 * Math.PI) - 32 * t ** 4 + 10 - ((i * 3) % 5) * 17, k = 0.16 + 0.56 * t;
    b.strich([[...L.kette.punkt(x + 4, y - 18, k), 12], [...L.kette.punkt(x, y + 6, k), 14], [...L.kette.punkt(x - 14, y + 34, k), 3]], mix3(a.fell(x, y), a.tief, 0.22 + 0.1 * (i % 3)), { win: 2.5, lk: 0.7, nur: true });
  }
}

/** Kurzes Fell hat keine Krause: Striche vom Rumpf her nehmen der Schulter ihre runde Kante. */
function schulterfell(b: Figurenblatt, L: Lauf, a: Laufart): void {
  for (let i = 0; i < 64; i++) {
    const t = ((i * 13) % 64) / 63, w = -2.9 + 2.75 * t, q = 0.7 + 0.42 * (((i * 5) % 7) / 6), x = 838 + Math.cos(w) * 62 * q, y = 522 + Math.sin(w) * 62 * q;
    b.strich([[...L.kette.punkt(x + 5, y - 20, 0), 6], [...L.kette.punkt(x, y + 4, 0), 13], [...L.kette.punkt(x - 8, y + 36, 0), 2]], mix3(a.fell(x, y), a.tief, 0.12 * (i % 3)), { win: 1.8, lk: 0.72, nur: true });
  }
}

/** Behang an der Rückseite eines Laufs zwischen zwei Stellen der Kette. */
function haare(b: Figurenblatt, L: Lauf, a: Laufart, [von, bis]: [Gl, Gl], fern: boolean): void {
  if (!a.behang) return;
  const r = zufall(fern ? 71 : 72), n = 13;
  for (let i = 0; i < n; i++) {
    const t = 1 - i / (n - 1), x = von[0] + (bis[0] - von[0]) * t + r() * 14, y = von[1] + (bis[1] - von[1]) * t, k = von[2] + (bis[2] - von[2]) * t, l = a.behang * (30 + 16 * r()) * (1 - 0.45 * t), p = (u: number, v: number) => L.kette.punkt(u, v, k);
    const grund = (fern ? a.fern : a.fell)(x, y), f = fern ? grund : mix3(grund, r() < 0.45 ? a.hell : a.tief, 0.5 * r());
    b.strich([[...p(x + 18, y - 10), 7], [...p(x - 4, y + l * 0.45), 7], [...p(x - 16, y + l), 0.7]], f, { lk: fern ? 0.4 : 1 });
  }
}
