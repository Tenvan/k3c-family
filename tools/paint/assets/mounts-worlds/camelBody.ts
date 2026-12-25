// Kamel: Rumpf mit Höcker hinter dem Sattel, Hals im S, waagerechter Kopf mit langer Schnauze und hängender Lippe, lange Beine mit dicken Knien und breiten Ballen, Zottelhaar.
import { fbm, glatt, hex, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import type { Kamel, Kamelbein } from './camelPose';

const SAND = hex('#c08d50');
const SAND_H = hex('#ecca8e');
const SAND_D = hex('#85582f');
export const ZOTTEL = hex('#5f3d22');
const BALLEN = hex('#4a3323');

/** Fell in Ruhelage: warm gewölkt, oben ausgebleicht, zum Bauch dunkler. */
export function fell(x: number, y: number, k = 1): RGB {
  const n = fbm(x / 64 + 7, y / 52 + 7, 3, 14) - 0.5, c = mix3(mix3(SAND, n > 0 ? SAND_H : SAND_D, Math.abs(n) * 1.25), SAND_H, 0.3 * glatt(560, 420, y));
  const d = mix3(c, SAND_D, 0.45 * glatt(620, 720, y) * glatt(1000, 800, y));
  return [d[0] * k, d[1] * k, d[2] * k];
}
const fern = (x: number, y: number): RGB => mix3(fell(x, y, 0.7), hex('#39353c'), 0.3);

const RUMPF: Pt[] = [
  // Kruppe, Höcker hinter dem Sattel, Sitz, Widerrist
  [262, 556], [276, 512], [296, 470], [322, 414], [350, 354], [384, 304], [422, 280], [460, 290], [494, 334], [522, 394], [554, 438], [620, 450], [700, 456], [764, 480], [820, 512],
  // Nacken: erst hinab, dann steil hinauf zum Genick
  [872, 540], [916, 546], [950, 520], [970, 466], [980, 400], [988, 334], [1004, 276], [1034, 244],
  // Kehle und Brust
  [1070, 280], [1066, 344], [1062, 420], [1056, 500], [1038, 578], [1002, 640], [948, 684], [886, 720], [820, 742], [740, 728],
  [640, 716], [540, 690], [450, 660], [380, 652], [300, 664], [254, 636], [244, 590],
];
export function rumpf(b: Figurenblatt, k: Kamel, r: () => number): void {
  const { N, R } = k, zurueck: Abb = k.h.rN;
  b.teil('rumpf').flaeche(RUMPF, N, { f: (X, Y) => (X > 860 ? fell(X, Y) : fell(...zurueck(X, Y))), rund: 70, win: (X, Y) => (X > 940 && Y < 540 ? 1.6 : X < 530 && Y < 480 ? 1.35 : 0.2 + (Y - 560) / 600) });
  // Halsmuskel, Schulter, Rippen, Flanke, Becken
  b.falte([[1022, 300, 12], [1018, 420, 20], [996, 540, 32], [900, 630, 40]], N, 0.6, 20, 0.1).falte([[1000, 320, 6], [994, 440, 9], [966, 536, 13], [900, 574, 10]], N, -0.5, 12, -0.14);
  b.falte([[770, 540, 30], [820, 610, 52], [812, 690, 40]], R, 0.7, 26, 0.12).falte([[748, 560, 12], [752, 650, 16], [780, 710, 12]], R, -0.6, 16, -0.2);
  b.falte([[430, 560, 14], [440, 630, 16], [420, 656, 10]], R, -0.6, 18, -0.2).falte([[330, 530, 40], [320, 600, 46]], R, 0.5, 30, 0.1);
  // Höcker: Licht auf der Kuppe, Schatten am Fuß
  b.falte([[380, 372, 22], [416, 326, 32], [456, 366, 22]], R, 0.75, 24, 0.16).falte([[356, 474, 10], [420, 496, 16], [500, 470, 12]], R, -0.55, 18, -0.16);
  for (let i = 0; i < 5; i++) b.falte([[520 + i * 48, 520, 5], [512 + i * 48, 620, 8], [530 + i * 48, 690, 5]], R, 0.28, 10, 0.04);
  zotteln(b, k, r);
}

/** Punkt auf einem Linienzug, t = 0..1. */
const auf = (z: P2[], t: number): P2 => {
  const i = Math.min(z.length - 2, Math.floor(t * (z.length - 1))), f = t * (z.length - 1) - i;
  return [mix(z[i][0], z[i + 1][0], f), mix(z[i][1], z[i + 1][1], f)];
};
const KEHLE: P2[] = [[1064, 312], [1062, 380], [1058, 450], [1050, 520], [1030, 586], [994, 640], [940, 682], [880, 714], [840, 728]];
const NACKEN: P2[] = [[1000, 280], [986, 340], [978, 410], [966, 470], [944, 518]];
const KUPPE: P2[] = [[300, 470], [326, 412], [352, 356], [384, 308], [422, 284], [460, 294], [490, 332], [512, 376]];

/** Zottelhaar auf Höcker, Nacken und unter dem Hals. */
function zotteln(b: Figurenblatt, k: Kamel, r: () => number): void {
  const { N, h } = k, weh = (x: number) => (h.gang === 'stand' ? 1 : 5) * Math.sin(TAU * (2 * h.phase) + x / 40);
  const reihe = (n: number, ort: (t: number) => P2, l: number, w: (t: number) => number, hell: number) => {
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n, [x, y] = ort(t), q = l * (0.6 + r() * 0.7), v = w(t) + (r() - 0.5) * 0.7, c = Math.cos(v) * q + weh(x), s = Math.sin(v) * q;
      b.zug([[x, y, 5], [x + c * 0.5, y + s * 0.5, 4.5], [x + c, y + s, 0.7]], N, mix3(ZOTTEL, SAND, hell * r()));
    }
  };
  // Wolle auf dem Höcker: am Scheitel dicht, an den Flanken kurz und in Fallrichtung
  reihe(60, (t) => auf(KUPPE, t), 17, (t) => mix(2.25, 0.95, t), 0.85);
  for (const [tief, l] of [[16, 24], [36, 22], [60, 18]]) reihe(24, (t) => { const [x, y] = auf(KUPPE, 0.26 + 0.6 * t); return [x, y + tief * (0.7 + 0.6 * r())]; }, l, (t) => mix(2.1, 1.05, t), 1.5);
  // Halsbart nur unten am Bogen, zur Kehle kurz
  reihe(58, (t) => auf(KEHLE, t), 34, () => 1.65, 0.45);
  reihe(34, (t) => auf(NACKEN, t), 17, () => 2.15, 0.8);
  reihe(12, (t) => [mix(780, 850, t), mix(570, 680, r())], 26, () => 1.7, 1.6);
}

const KOPF: Pt[] = [
  [998, 268], [1000, 230], [1024, 206], [1058, 198], [1090, 206], [1116, 224], [1156, 235], [1204, 241], [1234, 253], [1248, 277], [1246, 305], [1230, 326], [1212, 313],
  [1168, 303], [1122, 304], [1090, 312], [1052, 316], [1016, 302],
];
export function kopf(b: Figurenblatt, k: Kamel): void {
  const { K, h } = k, kau = h.gang === 'stand' ? 4 * Math.sin(TAU * 3 * h.phase) : 0, ohr = (dx: number, w: number): Abb => (x, y) => K(x + dx + w * (y - 210) * 0.4, y);
  b.teil('pferdekopf').glied([[1026, 212, 8], [1018, 192, 9], [1006, 176, 2]], ohr(12, h.ohr[1]), { f: SAND_D, rund: 7, lk: 0.6 });
  // Unterkiefer mit hängender Lippe, kaut im Stand
  b.flaeche([[1044, 296], [1096, 296], [1160, 300 + kau * 0.6], [1206, 312 + kau], [1224, 331 + kau], [1216, 348 + kau], [1192, 346 + kau], [1148, 332 + kau * 0.8], [1096, 326 + kau * 0.4], [1056, 320]], K, { f: fell(1000, 640, 0.92), rund: 13, ao: 0.3 });
  b.flaeche(KOPF, K, { f: (X, Y) => fell(X, Y - 60), rund: 30, win: 0.25 });
  // Backe, Jochbogen, Nasenrücken
  b.falte([[1034, 270, 20], [1070, 284, 20]], K, 0.6, 12, 0.1).falte([[1080, 254, 7], [1128, 268, 8], [1196, 278, 8]], K, -0.45, 9, -0.12).falte([[1036, 216, 10], [1078, 212, 12], [1120, 234, 8], [1180, 248, 8]], K, 0.6, 8, 0.12);
  // Wollschopf, schweres Lid mit langen Wimpern, Nüster, gespaltene Lippe
  for (let i = 0; i < 18; i++) b.zug([[1010 + i * 3, 208 - i * 0.5, 4], [1004 + i * 3.4, 194 - (i % 4) * 3, 3], [996 + i * 4, 188 - (i % 3) * 5, 0.8]], K, mix3(ZOTTEL, SAND, (i % 5) / 6));
  b.zug([[1068, 234, 7], [1084, 238, 7]], K, hex('#1c1110')).zug([[1074, 231, 2.4], [1077, 232, 2.2]], K, hex('#ffe9c0'), { glanz: 1 }).zug([[1056, 232, 3.4], [1073, 222, 5.4], [1094, 234, 2.4]], K, SAND_D).zug([[1080, 242, 2], [1098, 250, 0.8]], K, hex('#2a1912'));
  b.zug([[1214, 257, 2], [1228, 262, 4.6], [1236, 272, 2]], K, hex('#2e1b14')).zug([[1236, 309, 2.4], [1206, 307, 2.8], [1148, 307, 2.4], [1104, 300, 1.4]], K, hex('#3f2418')).zug([[1242, 287, 1.4], [1236, 307, 2]], K, hex('#4a2c1e'));
  b.glied([[1024, 218, 10], [1012, 198, 10], [1000, 184, 2]], ohr(0, h.ohr[0]), { f: SAND, rund: 8, ao: 0.45, aoR: 7 }).zug([[1020, 212, 3.4], [1012, 198, 4], [1004, 188, 1]], ohr(0, h.ohr[0]), ZOTTEL);
}

type Kettenglied = [x: number, y: number, breite: number, k: number];
const ballen = (b: Figurenblatt, B: Kamelbein, lk: number): void => {
  const c = Math.cos(B.fw), s = Math.sin(B.fw), [x, y] = B.fuss, p: Pt[] = [[-22, -34], [16, -36], [40, -14], [44, -2, 1], [-30, 0, 1], [-32, -14]];
  b.form(kurve(p.map(([u, v, e]) => [x + u * c - v * s, y + u * s + v * c, e])), { f: (X, Y) => mix3(BALLEN, SAND_D, 0.5 * glatt(y - 10, y - 34, Y) + 0.1 * Math.sin(X)), rund: 15, lk, ao: 0.35 });
  b.strich([[x + 36 * c, y + 36 * s - 4, 2.4], [x + 30 * c + 14 * s, y + 30 * s - 16 * c, 1]], hex('#241610'), { lk });
};

const SCHENKEL: [number, number, number][] = [[300, 508, 0], [390, 528, 0.5], [430, 610, 1], [440, 690, 1.6], [404, 748, 2], [336, 778, 2.3], [288, 812, 2.8], [238, 816, 2.9], [234, 780, 2.7], [276, 740, 2.2], [292, 690, 1.8], [252, 620, 1], [248, 548, 0.2]];
const SCHIENBEIN: Kettenglied[] = [[268, 782, 24, 2.7], [258, 812, 29, 3], [264, 862, 18, 3], [270, 920, 18, 3.2], [273, 944, 23, 3.7], [276, 976, 21, 4]];
const SAEULE: Kettenglied[] = [[806, 624, 48, 0], [806, 680, 41, 0], [802, 742, 28, 0], [800, 786, 30, 0.35], [800, 816, 33, 0.6], [803, 852, 20, 1], [806, 912, 18, 1.1], [806, 940, 23, 1.6], [810, 976, 21, 2]];

export function hinterbein(b: Figurenblatt, B: Kamelbein, weg: boolean): void {
  const { kette } = B, G = (p: Kettenglied[]): Gl[] => p.map(([x, y, w, q]) => [...kette.punkt(x, y, q), w]), f = (X: number, Y: number) => (weg ? fern : fell)(...kette.ruhe(X, Y)), lk = weg ? 0.42 : 1, E: Abb = (x, y) => [x, y];
  b.teil(weg ? 'hinterbeinFern' : 'hinterbein').glied(G(SCHIENBEIN), E, { f, rund: 18, lk, ao: 0.3, win: 1.6 + kette.d[3] });
  ballen(b, B, lk);
  b.form(kurve(SCHENKEL.map(([x, y, q]): Pt => kette.punkt(x, y, q))), { f, rund: 46, lk, ao: weg ? 0.2 : 0.4, aoR: 22, win: 1.8 + kette.d[2] * 0.6 });
  if (weg) return;
  b.falte(G([[330, 560, 36, 0.6], [372, 640, 38, 1.2], [390, 700, 22, 1.7]]), E, 0.6, 24, 0.1).falte(G([[270, 600, 8, 0.8], [300, 690, 10, 1.7], [286, 752, 8, 2]]), E, -0.5, 12, -0.18);
  b.falte(G([[246, 794, 9, 2.8], [250, 822, 9, 3]]), E, 0.7, 7, 0.14);
}
export function vorderbein(b: Figurenblatt, B: Kamelbein, weg: boolean): void {
  const { kette } = B, G = (p: Kettenglied[]): Gl[] => p.map(([x, y, w, q]) => [...kette.punkt(x, y, q), w]), f = (X: number, Y: number) => (weg ? fern : fell)(...kette.ruhe(X, Y)), lk = weg ? 0.42 : 1, E: Abb = (x, y) => [x, y];
  b.teil(weg ? 'vorderbeinFern' : 'vorderbein').glied(G(SAEULE), E, { f, rund: 26, lk, ao: weg ? 0.2 : 0.4, aoR: 18, win: 1.55 + kette.d[0] });
  ballen(b, B, lk);
  if (weg) return;
  // Hornhaut am Knie, Sehne, Haarfransen am Oberarm
  b.falte(G([[806, 640, 20, 0], [812, 700, 15, 0]]), E, 0.6, 14, 0.1).falte(G([[812, 788, 10, 0.4], [814, 816, 11, 0.6]]), E, 0.8, 8, -0.18).falte(G([[796, 850, 4, 1], [800, 920, 4, 1]]), E, 0.6, 6);
  const r = zufall(63);
  for (let i = 0; i < 16; i++) {
    const x = 770 + r() * 70, y = 640 + r() * 90;
    b.strich(G([[x, y, 4, 0], [x - 4, y + 22, 4, 0], [x - 6 + r() * 8, y + 44, 0.7, 0]]), mix3(ZOTTEL, SAND, 0.2 + r() * 0.7));
  }
}

/** Dünner Schweif mit dunkler Quaste. */
export function schweif(b: Figurenblatt, k: Kamel, r: () => number): void {
  b.teil('schweif').glied([[262, 556, 13], [232, 590, 11], [214, 660, 9], [204, 728, 9]], k.W, { f: SAND_D, rund: 9 });
  for (let i = 0; i < 22; i++) {
    const v = r() - 0.5;
    b.zug([[206 + v * 14, 680 + r() * 40, 5], [200 + v * 52, 770, 7], [194 + v * 56, 830 + r() * 34, 0.9]], k.W, mix3(ZOTTEL, hex('#2a1a12'), r()));
  }
}
