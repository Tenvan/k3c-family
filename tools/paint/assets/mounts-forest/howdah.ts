// Tragsitz und Prunk des Elefanten: weinrote Decke mit Goldborte und Krone, geschnitzter Sitz mit hoher Lehne, Stirntuch mit Edelstein, Glockenband.
import { fbm, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import { um, type Abb, type P2 } from '../king/chain';
import { GOLD, GOLD_HELL, LEDER, SCHABRACKE, TAU } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import { auf } from './foliage';
import { RING, type Elefant } from './elephantPose';

const HOLZ = hex('#6b3c20');
const HOLZ_D = hex('#331a10');
const POLSTER = hex('#a02a36');
const NACHTBLAU = hex('#22386f');

/** Schwung einer Troddel an der Stelle x. */
const schwung = (e: Elefant, x: number) => (e.gang === 'stand' ? 2 : 11) * Math.sin(TAU * ((e.gang === 'stand' ? 1 : 2) * e.phase - 0.3) + x / 60) + (e.gang === 'stand' ? 0 : 6);
/** Goldtroddel: Knopf und Fransen. */
function troddel(b: Figurenblatt, [x, y]: P2, l: number, s: number): void {
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) * 3.4;
    b.strich([[x + v * 0.6, y + 4, 3], [x + v - s * 0.5, y + l * 0.55, 3.4], [x + v * 1.5 - s, y + l - Math.abs(v), 1.4]], i % 2 ? GOLD : hex('#b97a28'));
  }
  b.strich([[x - 2, y, 6.5], [x + 2, y, 6.5]], GOLD_HELL, { glanz: 1 });
}
const KRONE: Pt[] = [[-46, 28, 1], [-54, -30, 1], [-28, -6, 1], [-15, -46, 1], [0, -10, 1], [15, -46, 1], [28, -6, 1], [54, -30, 1], [46, 28, 1], [0, 34]];

const DECKE: Pt[] = [[356, 122], [450, 104], [560, 102], [680, 116], [752, 136], [764, 260], [760, 400], [746, 540, 1], [650, 570], [556, 598, 1], [456, 570], [352, 540, 1], [338, 400], [342, 250]];
const SAUM: P2[] = [[352, 540], [404, 558], [456, 572], [506, 586], [556, 598], [604, 586], [650, 572], [700, 556], [746, 540]];
/** Decke schwingt unten mit dem Schritt. */
const deckenAbb = (e: Elefant): Abb => (x, y) => {
  const t = klemme((y - 200) / 400), [X, Y] = e.R(x, y);
  return [X - schwung(e, x * 0.4) * 0.8 * t * t, Y + (e.gang === 'stand' ? 0 : 3 * t * Math.sin(TAU * 2 * e.phase + x / 70))];
};
export function prunkdecke(b: Figurenblatt, e: Elefant): void {
  const D = deckenAbb(e), stoff = (x: number, y: number): RGB => mix3(SCHABRACKE[0], SCHABRACKE[1], klemme(fbm(x / 60, y / 44, 3, 18) * 1.3 - 0.2)), innen = (k: number): Gl[] => SAUM.map(([x, y]) => [mix(554, x, k), mix(330, y, k), 4]);
  b.teil('schabracke').flaeche(DECKE, D, { f: stoff, rund: 40, ao: 0.5, aoR: 20, win: 1.5 });
  for (const x of [404, 486, 620, 708]) b.falte([[x + 6, 150, 9], [x - 4, 340, 14], [x, 540, 17]], D, 0.45, 16, 0.08);
  // Borte: Gold, nachtblaues Band, Gold
  b.zug(innen(0.9), D, NACHTBLAU).zug(innen(0.86).map(([x, y]): Gl => [x, y, 15]), D, NACHTBLAU).zug(innen(0.97), D, GOLD, { glanz: 0.8 }).zug(innen(0.77), D, GOLD, { glanz: 0.8 });
  for (let i = 0; i < 11; i++) {
    const [x, y] = auf(SAUM, (i + 0.5) / 11), u = mix(554, x, 0.865), v = mix(330, y, 0.865);
    b.zug([[u - 6, v, 1], [u, v, 7], [u + 6, v, 1]], D, i % 2 ? GOLD_HELL : GOLD, { glanz: 0.7 });
  }
  b.zug([[362, 200, 4.5], [356, 340, 4.5], [366, 500, 4.5]], D, GOLD, { glanz: 0.8 }).zug([[744, 210, 4.5], [746, 350, 4.5], [734, 500, 4.5]], D, GOLD, { glanz: 0.8 });
  b.flaeche(KRONE.map(([x, y, k]): Pt => [554 + x * 1.15, 392 + y * 1.15, k]), D, { f: (_x, y) => mix3(GOLD_HELL, hex('#bd7f2c'), klemme((y - 350) / 90)), rund: 10, ao: 0.4, aoR: 7, glanz: 0.9, win: 1.4 }, 5);
  b.zug([[506, 412, 4], [554, 419, 4], [602, 412, 4]], D, hex('#fff0b8'), { glanz: 1 }).knopf(554, 396, 7, D, hex('#b0202c'));
  for (let i = 0; i <= 10; i++) {
    const [x, y] = auf(SAUM, i / 10);
    troddel(b, D(x, y + 2), 40, schwung(e, x));
  }
}

/** Boden und Lehne des Tragsitzes, liegen hinter dem König. */
export function sitzHinten(b: Figurenblatt, e: Elefant): void {
  const { R } = e, holz = (x: number, y: number): RGB => mix3(HOLZ, HOLZ_D, klemme(fbm(x / 60, y / 9, 3, 28) * 1.3 - 0.2));
  // Gurte über den Rücken, Polster darunter
  b.teil('sattel').flaeche([[418, 132], [520, 112], [640, 116], [752, 140], [748, 168], [640, 158], [520, 156], [424, 168]], R, { f: hex('#d9b98a'), rund: 14, ao: 0.4 });
  b.zug([[438, -58, 12], [476, 0, 16], [506, 70, 16], [516, 130, 14]], R, POLSTER, { rund: 12, ao: 0.3 });
  b.flaeche([[470, 150], [446, 60], [416, -30], [392, -84], [416, -100], [452, -64], [480, 6], [504, 90], [508, 150]], R, { f: holz, rund: 16, ao: 0.3, win: 1.3 });
  b.zug([[410, -78, 3.5], [434, -28, 3.5], [462, 60, 3.5], [482, 146, 3.5]], R, GOLD, { glanz: 0.9 }).knopf(402, -94, 16, R, GOLD).zug([[397, -99, 4], [401, -101, 3.6]], R, hex('#fff0b8'), { glanz: 1 });
}
const WAND: Pt[] = [[450, 66], [500, 84], [580, 92], [660, 84], [716, 54], [742, 6], [762, 12], [758, 80], [738, 152], [600, 166], [464, 156]];
/** Seitenwand vor dem Schoß des Königs: Schnitzwerk mit Goldrand, Polsterkante, vorn hochgezogen. */
export function sitzVorn(b: Figurenblatt, e: Elefant): void {
  const { R } = e;
  b.teil('sattel').zug([[458, 70, 13], [520, 86, 14], [590, 90, 14], [664, 80, 13], [712, 56, 10]], R, POLSTER, { ao: 0.5, rund: 12 });
  b.flaeche(WAND.map(([x, y, k]): Pt => [x, y + 8, k]), R, { f: (x, y) => mix3(HOLZ, HOLZ_D, klemme(fbm(x / 60, y / 9, 3, 29) * 1.3 - 0.25)), rund: 20, ao: 0.4, win: 0.05 });
  b.zug([[452, 78, 4], [500, 94, 4], [580, 102, 4], [660, 94, 4], [718, 64, 4], [744, 14, 4]], R, GOLD, { glanz: 1 }).zug([[466, 154, 4], [600, 166, 4], [738, 152, 4]], R, GOLD, { glanz: 1 });
  // Sonnenräder und Ranken als Beschlag
  for (const x of [512, 596, 680]) {
    const y = x === 596 ? 134 : 128;
    for (let i = 0; i < 8; i++) {
      const w = (i / 8) * TAU, c = Math.cos(w), s = Math.sin(w);
      b.zug([[x + c * 7, y + s * 7, 3], [x + c * 19, y + s * 17, 1]], R, i % 2 ? GOLD_HELL : GOLD, { glanz: 0.9 });
    }
    b.knopf(x, y, 6.5, R, x === 596 ? hex('#b0202c') : GOLD_HELL);
  }
  for (const x of [554, 638]) b.zug([[x - 16, 142, 2.4], [x, 122, 3.4], [x + 16, 142, 2.4]], R, GOLD, { glanz: 0.8 });
  b.knopf(753, 2, 13, R, GOLD).zug([[749, -3, 3.6], [752, -5, 3.4]], R, hex('#fff0b8'), { glanz: 1 });
  for (const x of [478, 726]) troddel(b, R(x, 158), 44, schwung(e, x) * 0.7);
}
/** Bauch- und Schwanzgurt, unter der Decke. */
export function gurte(b: Figurenblatt, e: Elefant): void {
  const { R } = e;
  b.teil('rumpf').zug([[190, 300, 7], [270, 262, 8], [360, 236, 8]], R, LEDER).zug([[190, 297, 2], [270, 259, 2], [360, 233, 2]], R, GOLD).zug([[540, 580, 12], [546, 650, 12], [552, 698, 11]], R, LEDER);
}

const TUCH: Pt[] = [[944, 104], [986, 68], [1044, 60], [1096, 92], [1128, 158], [1146, 236], [1150, 296, 1], [1112, 250], [1070, 190], [1010, 150], [958, 142]];
/** Stirntuch mit Goldborte und Edelstein, daran der Ring für den Zügel. */
export function stirntuch(b: Figurenblatt, e: Elefant): void {
  const { K } = e;
  b.teil('pferdekopf').flaeche(TUCH, K, { f: (x, y) => mix3(SCHABRACKE[0], SCHABRACKE[1], fbm(x / 40, y / 30, 3, 38)), rund: 22, ao: 0.45, aoR: 12, win: 0.8 });
  b.zug([[952, 138, 5], [1012, 146, 5], [1070, 184, 5], [1114, 246, 5], [1148, 292, 3]], K, GOLD, { glanz: 0.9 }).zug([[958, 120, 2], [1018, 128, 2], [1078, 166, 2], [1122, 228, 2]], K, GOLD_HELL, { glanz: 0.6 });
  for (const [x, y] of [[982, 148], [1040, 168], [1088, 212], [1126, 268]]) troddel(b, K(x, y), 32, schwung(e, x) * 0.6);
  b.form(kurve(([[1096, 128], [1114, 146], [1120, 178], [1100, 160]] as Pt[]).map(([x, y]): Pt => K(x, y))), { f: hex('#1e4fb0'), rund: 9, glanz: 1, ao: 0.5, aoR: 6 });
  b.zug([[1096, 126, 3], [1116, 144, 3], [1122, 180, 3], [1099, 161, 3], [1095, 128, 3]], K, GOLD, { glanz: 1 }).zug([[1104, 140, 2], [1109, 146, 1.6]], K, hex('#cfe4ff'), { glanz: 1 });
  const [rx, ry] = RING;
  b.zug(Array.from({ length: 11 }, (_v, i): Gl => [rx + 11 * Math.cos((i / 10) * TAU), ry + 11 * Math.sin((i / 10) * TAU), 3.4]), K, GOLD, { glanz: 1 });
}
/** Halsband mit großer Glocke vor der Brust. */
export function glocke(b: Figurenblatt, e: Elefant): void {
  const { R } = e, band: Gl[] = [[862, 500, 9], [884, 560, 10], [908, 586, 8], [930, 582, 3]], [x, y] = R(908, 590), w = -schwung(e, 908) * 0.016, G: Abb = (u, v) => um(u, v, [0, 0], [x, y], w);
  b.teil('rumpf').zug(band, R, SCHABRACKE[0]).zug(band.map(([u, v]): Gl => [u - 5, v + 6, 2.4]), R, GOLD, { glanz: 0.8 });
  b.form(kurve(([[-9, 0], [9, 0], [18, 34], [30, 58], [-30, 58], [-18, 34]] as Pt[]).map(([u, v]): Pt => G(u, v))), { f: GOLD, rund: 18, ao: 0.45, glanz: 1 });
  b.strich([[...G(-28, 57), 4], [...G(28, 57), 4]], GOLD_HELL, { glanz: 1 }).strich([[...G(0, 60), 8], [...G(0, 66), 8]], LEDER);
}
