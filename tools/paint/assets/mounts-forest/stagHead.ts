// Kopf des Hirschs: keilförmig, helle Kehle, dunkler Nasenspiegel, große Lauscher; darüber das weit ausgelegte Geweih mit Moos und Bartflechten.
import { fbm, glatt, hex, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { pendel } from '../mounts-worlds/stallionTack';
import { blatt, flechte, LAUB, moos } from './foliage';
import { BAUCH, fell, MAEHNE_D } from './stagBody';

/** Maul, an dem der Zaum sitzt. */
export const MAUL: P2 = [1024, 346];

const KOPF: Pt[] = [
  [896, 226], [918, 200], [954, 196], [986, 216], [1016, 250], [1054, 282], [1086, 306], [1098, 324], [1094, 344], [1074, 358], [1040, 362], [1004, 360], [966, 350], [928, 334], [902, 300],
];
/** Lauscher, der sich um seinen Ansatz dreht. */
const lauscher = (K: Abb, x0: number, y0: number, w: number): Abb => (x, y) => {
  const c = Math.cos(w), s = Math.sin(w), dx = x - x0, dy = y - y0;
  return K(x0 + dx * c - dy * s, y0 + dx * s + dy * c);
};
const kopffarbe = (x: number, y: number): RGB => mix3(mix3(fell(x, 520), hex('#5d3a26'), 0.5 * glatt(1010, 1070, x)), BAUCH, 0.75 * glatt(326, 350, y - (x - 1000) * 0.08));

export function kopf(b: Figurenblatt, h: Haltung): void {
  const { K } = h, nah = lauscher(K, 906, 236, h.ohr[0] * 0.8), fern = lauscher(K, 930, 210, h.ohr[1] * 0.8);
  b.teil('pferdekopf').glied([[930, 212, 9], [914, 172, 17], [892, 134, 3]], fern, { f: hex('#4a2f22'), rund: 9, lk: 0.5 });
  b.flaeche(KOPF, K, { f: (X, Y) => kopffarbe(...h.rK(X, Y)), rund: 32, win: 0.7 });
  // Backe, Jochbein, Nasenrücken, Tränengrube
  b.falte([[930, 280, 26], [960, 316, 20]], K, 0.7, 14, 0.12).falte([[968, 226, 9], [1010, 262, 9], [1060, 300, 8]], K, 0.5, 8, 0.12).falte([[972, 300, 9], [1020, 330, 8]], K, -0.5, 10, -0.18).falte([[992, 262, 5], [1012, 280, 3]], K, -0.8, 5, -0.35);
  // Nasenspiegel, heller Ring dahinter, Lippe
  for (let i = 0; i < 9; i++) b.zug([[1066 - (i % 3) * 5, 300 + i * 5.4, 4], [1048 - (i % 3) * 6, 296 + i * 6, 0.8]], K, BAUCH, { a: 0.5 });
  b.flaeche([[1070, 298], [1092, 308], [1100, 324], [1094, 338], [1076, 334], [1068, 314]], K, { f: hex('#17110f'), rund: 10, ao: 0.2, aoR: 4, glanz: 0.8 });
  b.zug([[1086, 318, 2], [1091, 324, 2.4]], K, hex('#050303')).zug([[1084, 304, 1.6], [1092, 310, 1.6]], K, hex('#8d8a94'), { glanz: 1 }).zug([[1088, 344, 1.6], [1058, 346, 2], [1030, 342, 1]], K, hex('#22140f'));
  // Auge mit hellem Ring und Braue
  b.zug([[962, 250, 5], [980, 240, 8], [1004, 260, 4]], K, BAUCH, { a: 0.6 }).zug([[964, 262, 3], [982, 268, 5], [1000, 264, 2]], K, BAUCH, { a: 0.5 });
  b.zug([[972, 252, 8], [982, 252, 10], [993, 256, 6]], K, hex('#0f0908'), { glanz: 0.6 }).zug([[976, 247, 3.4], [979, 247, 3]], K, hex('#fff2d8'), { glanz: 1 }).zug([[989, 258, 1.8], [991, 258, 1.6]], K, hex('#8a6a50'));
  b.zug([[962, 246, 1.6], [976, 239, 2.6], [996, 248, 1.6]], K, hex('#3c2519'));
  b.glied([[912, 238, 11], [874, 206, 22], [828, 186, 3]], nah, { f: (x, y) => fell(x, y - 0, 1), rund: 11, ao: 0.45, aoR: 10 });
  b.zug([[900, 230, 6], [872, 209, 12], [838, 191, 2]], nah, mix3(BAUCH, hex('#b98a6a'), 0.45));
  for (let i = 0; i < 7; i++) b.zug([[900 - i * 4, 238 - i * 3, 3], [880 - i * 4, 222 - i * 3, 3.4], [862 - i * 3, 206 - i * 2, 0.7]], nah, i % 2 ? hex('#fff0d2') : BAUCH);
  // Stirnlocke
  for (let i = 0; i < 12; i++) b.zug([[920 + i * 4, 200 - i * 0.2, 5], [930 + i * 4.4, 214 + (i % 3) * 3, 4.5], [940 + i * 4.6, 230 + (i % 4) * 4, 0.8]], K, mix3(MAEHNE_D, hex('#8a5e40'), (i % 5) / 6));
}

const HORN = hex('#a98a62');
const HORN_H = hex('#f3e0b6');
const HORN_D = hex('#5a4129');
/** Stange und Sprossen: Mittellinien in Ruhelage. Stange nach hinten oben, Sprossen nach vorn, oben die Krone. */
const STANGE: Gl[] = [[930, 206, 15], [912, 150, 13], [880, 92, 12.5], [858, 24, 12], [858, -50, 12], [884, -118, 12]];
const SPROSSEN: Gl[][] = [
  [[918, 176, 10], [962, 158, 9], [1004, 124, 7.5], [1020, 76, 1.5]],
  [[898, 124, 9], [944, 104, 8], [980, 64, 6.5], [990, 20, 1.5]],
  [[859, 30, 10], [906, 8, 8.5], [946, -34, 7], [958, -86, 1.5]],
  [[862, -62, 9], [834, -110, 8], [826, -168, 1.5]],
  [[880, -112, 11], [882, -164, 8.5], [866, -222, 1.5]],
  [[884, -114, 11], [920, -156, 9], [934, -218, 1.5]],
  [[894, -128, 9], [946, -138, 7.5], [984, -176, 1.5]],
];
const GABEL: P2 = [930, 206];

function geweih(b: Figurenblatt, m: Abb, fern: boolean): void {
  const farbe = (X: number, Y: number): RGB => {
    const n = fbm(X / 9, Y / 34, 3, 71), c = mix3(HORN, n > 0.5 ? HORN_H : HORN_D, Math.abs(n - 0.5) * 1.5);
    return fern ? mix3([c[0] * 0.6, c[1] * 0.6, c[2] * 0.6], hex('#2c3340'), 0.25) : c;
  };
  const art = { f: farbe, rund: 9, lk: fern ? 0.5 : 1, ao: fern ? 0 : 0.35, aoR: 8, win: -1.2, glanz: fern ? 0 : 0.25 };
  for (const s of SPROSSEN) {
    b.glied(s, m, art);
    const [[x0, y0], [x1, y1, w]] = s.slice(-2), an = (t: number, q: number): Gl => [mix(x0, x1, t), mix(y0, y1, t), q];
    // Spitzen blank gescheuert
    b.zug([an(0.35, w * 1.4), an(0.7, 3.4), an(1, 1)], m, fern ? hex('#8c8064') : hex('#fff3d2'));
  }
  b.glied(STANGE, m, art);
  if (fern) return;
  // Rosenstock und Längsrillen
  for (let i = 0; i < 9; i++) b.zug([[914 + i * 4, 200 + (i % 2) * 4, 4.5], [915 + i * 4, 206 + (i % 3) * 3, 4]], m, i % 2 ? HORN_D : HORN);
  for (const q of [-5, 1, 6]) b.zug(STANGE.map(([x, y]): Gl => [x + q, y, 1.3]), m, q === 1 ? HORN_H : HORN_D, { a: 0.7 });
}

/** Beide Stangen; die abgewandte steht weiter vorn und ist kühler. */
export function geweihe(b: Figurenblatt, h: Haltung): void {
  const { K } = h, hinten: Abb = (x, y) => K(GABEL[0] + 18 + (x - GABEL[0]) * 0.86 + (GABEL[1] - y) * 0.2, GABEL[1] - 6 + (y - GABEL[1]) * 0.93);
  b.teil('pferdekopf');
  geweih(b, hinten, true);
  flechte(b, hinten(906, 8), 34, pendel(h, 1000, 0.7), 92);
}
export function geweihNah(b: Figurenblatt, h: Haltung): void {
  const { K } = h;
  b.teil('pferdekopf');
  geweih(b, K, false);
  moos(b, K, [[926, 196], [912, 158], [902, 132]], 34, 9, 81);
  moos(b, K, [[852, 34], [858, 16], [872, 14]], 16, 7, 82);
  moos(b, K, [[874, -104], [888, -122], [898, -128]], 16, 7, 83);
  for (const [x, y, l, s] of [[934, 172, 30, 1], [868, 20, 40, 3], [842, -96, 28, 5], [946, 102, 30, 6]]) flechte(b, K(x, y), l, pendel(h, x + y, 0.7), 84 + s);
  for (const [x, y, w, f] of [[884, 96, 2.5, 0], [874, 66, 2.2, 3], [862, -20, 2.6, 1], [880, -106, 0.4, 4], [904, 130, 0.6, 2], [862, 10, 0.7, 5]]) blatt(b, K(x, y), w + pendel(h, y) * 0.015, 30, LAUB[f], f % 2 === 0);
}
