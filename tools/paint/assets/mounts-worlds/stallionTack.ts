// Zeug des Rappen: rote Seidenquasten auf Brust und Kruppe, Lackschabracke mit goldener Blüte, Sattel aus Schwarzlack, gebundene Mähne und Schweif.
import { fbm, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import { frac, um, type Abb, type P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';

export const SEIDE = hex('#c4262e');
const SEIDE_D = hex('#6d0f1c');
const SEIDE_H = hex('#f0604c');
const LACK = hex('#1c1a22');
const LACK_H = hex('#4c4a5c');
export const GOLD = hex('#eabb50');
const GOLD_H = hex('#ffe39a');
export const HAAR = hex('#15151d');
export const HAAR_H = hex('#56607c');

/** Quaste: Knoten und Fransen, die mit dem Gang schwingen. */
export function quaste(b: Figurenblatt, [x, y]: P2, l: number, schwung: number, lk = 1): void {
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) / 2, u = x + v * 5 - schwung * 0.5, e = x + v * 10 - schwung;
    b.strich([[x + v * 3, y + 4, 4], [u, y + l * 0.55, 4.6], [e, y + l * (1 - 0.12 * Math.abs(v)), 1.6]], mix3(i % 2 ? SEIDE : SEIDE_D, SEIDE_H, i === 3 ? 0.55 : 0.15), { lk });
  }
  b.strich([[x - 1, y, 6.5], [x + 1, y + 3, 6.5]], GOLD, { glanz: 1, lk });
}
/** Pendel einer Quaste an der Stelle x. */
export const pendel = (h: Haltung, x: number, l = 1) => l * ((h.gang === 'stand' ? 1.2 : h.gang === 'schritt' ? 5 : 11) * Math.sin(TAU * ((h.gang === 'stand' ? 1 : 2) * h.phase - 0.3) + x / 45) + (h.gang === 'galopp' ? 12 : h.gang === 'trab' ? 6 : 0));

/** Riemen mit Quasten, entlang einer Linie in Ruhelage. */
function quastenriemen(b: Figurenblatt, h: Haltung, m: Abb, p: Gl[], orte: P2[], l: number): void {
  b.zug(p.map(([x, y, w]) => [x, y + 2, w + 3]), m, SEIDE_D).zug(p, m, SEIDE).zug(p.map(([x, y]) => [x, y - 3, 1.6]), m, GOLD);
  for (const [x, y] of orte) quaste(b, m(x, y + 6), l, pendel(h, x));
}
/** Hinter Decke und Reiter: Kruppen- und Brustgeschirr. */
export function geschirr(b: Figurenblatt, h: Haltung): void {
  b.teil('rumpf');
  quastenriemen(b, h, h.R, [[470, 470, 6], [380, 486, 6.5], [300, 520, 6.5], [236, 560, 6]], [[424, 480], [372, 492], [322, 514], [276, 540]], 64);
  quastenriemen(b, h, h.N, [[690, 462, 6], [760, 514, 7], [824, 546, 7], [862, 548, 6]], [[728, 492], [766, 520], [806, 540], [844, 550]], 62);
}

/** Kopfzeug: Zaum aus roter Seide mit goldener Stirnplatte und Quasten am Backenstück; der Stirnschopf ist gebunden. */
export function kopfzeug(b: Figurenblatt, h: Haltung): void {
  const { K } = h;
  b.teil('pferdekopf').zug([[934, 206, 5], [944, 268, 5], [1000, 398, 4.5]], K, SEIDE).zug([[974, 354, 5], [1004, 332, 5], [1028, 314, 5]], K, SEIDE).zug([[898, 262, 5], [920, 238, 5], [966, 226, 5]], K, SEIDE);
  b.zug([[974, 351, 1.4], [1004, 329, 1.4], [1028, 311, 1.4]], K, GOLD_H).zug([[936, 206, 1.4], [946, 268, 1.4], [1002, 398, 1.4]], K, GOLD_H);
  b.form(kurve(([[958, 214], [978, 218], [996, 250], [1002, 276, 1], [984, 262], [964, 236]] as Pt[]).map(([x, y, e]) => [...K(x, y), e] as Pt)), { f: GOLD, rund: 8, ao: 0.4, aoR: 6, glanz: 1 });
  b.zug([[1002, 402, 7], [1009, 409, 7]], K, GOLD, { glanz: 1 });
  quaste(b, K(950, 300), 46, pendel(h, 950, 0.8));
  b.zug([[930, 192, 7], [940, 176, 8], [946, 158, 2]], K, HAAR).zug([[929, 195, 5], [940, 194, 5]], K, SEIDE, { glanz: 0.6 });
}

/** Mähne: kurz geschnitten und in Zöpfe gebunden, jeder mit roter Seide; im Galopp schlagen die Zöpfe hoch. */
export function maehne(b: Figurenblatt, h: Haltung, flug: number): void {
  b.teil('maehne');
  const kamm: Gl[] = [[944, 196, 9], [900, 200, 17], [848, 226, 20], [800, 272, 20], [756, 328, 18], [716, 380, 10]];
  b.glied(kamm, h.N, { f: HAAR, rund: 16, ao: 0.35, win: 2.4 });
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = mix(938, 720, t), y = mix(198, 372, t ** 0.86);
    b.zug([[x + 6, y + 6, 4], [x - 6, y - 12, 4], [x - 14, y - 24 + 6 * Math.sin(i * 2.3), 0.8]], h.N, mix3(HAAR, HAAR_H, frac(i * 0.37) * 0.9));
  }
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7, x = mix(912, 728, t), y = mix(222, 378, t ** 0.86), l = 84 - 16 * t, w = flug * (0.95 + 0.25 * Math.sin(TAU * (h.phase - 0.2 * t))), an = h.N(x, y), q = (k: number): P2 => {
      const [u, v] = h.maehne(x - 4 * k, y + l * k, k * 0.8);
      return um(u, v, an, an, w * k);
    };
    b.strich([[...an, 9], [...q(0.35), 8.5], [...q(0.6), 5.5]], mix3(HAAR, HAAR_H, 0.25), { rund: 8, ao: 0.4, aoR: 6 });
    b.strich([[...q(0.6), 5], [...q(0.8), 8], [...q(1.06), 1]], mix3(HAAR, HAAR_H, 0.4));
    b.strich([[...q(0.54), 7], [...q(0.64), 7]], SEIDE, { glanz: 0.5 });
  }
}

/** Schweif: an der Rübe in rote Seide gewickelt, darunter ein langer schwarzer Fall. */
export function schweif(b: Figurenblatt, h: Haltung, r: () => number): void {
  const { W } = h, form: Pt[] = [[262, 448], [214, 446], [174, 486], [156, 560], [136, 670], [98, 780], [57, 862], [118, 850], [140, 880], [176, 846], [202, 860], [222, 780], [232, 670], [230, 560], [250, 500]];
  b.teil('schweif').flaeche(form, W, { f: HAAR, rund: 26, win: 1.75 });
  for (let i = 0; i < 44; i++) {
    const t = r(), e = r(), unten = 852 - Math.abs(t - 0.5) * 50 + e * 34;
    b.zug([[238 - t * 40, 520 + t * 20, 5], [180 + t * 46, 600 + t * 20, 6 + r() * 5], [140 + t * 84, 710, 5 + r() * 5], [74 + t * 132 - e * 20, unten, 0.8]], W, mix3(HAAR, HAAR_H, r() ** 1.5 * 0.9));
  }
  b.glied([[256, 456, 15], [216, 462, 20], [190, 500, 21], [182, 540, 18]], W, { f: SEIDE, rund: 16, ao: 0.4, win: 0.6 });
  for (let i = 0; i < 5; i++) {
    const t = i / 4, x = mix(238, 184, t ** 0.7), y = mix(456, 536, t);
    b.zug([[x - 17, y + 2 + 6 * t, 2], [x + 14, y + 12 * t + 8, 2]], W, i % 2 ? SEIDE_D : GOLD);
  }
  quaste(b, W(180, 548), 70, pendel(h, 180));
}

const DECKE: Pt[] = [[470, 404], [580, 420], [700, 388], [728, 470], [726, 570], [712, 636], [660, 662], [560, 662], [484, 640], [462, 540]];
const lack = (x: number, y: number): RGB => mix3(LACK, LACK_H, klemme(fbm(x / 60 + 5, y / 34 + 5, 3, 8) * 0.8 - 0.1));

/** Schabracke aus Lackleder mit Goldrand und Blüte, darauf der Sattel aus Schwarzlack mit Goldkante. */
export function schabracke(b: Figurenblatt, h: Haltung): void {
  const { D, R } = h, rand = (k: number): Gl[] => DECKE.slice(3).concat([DECKE[0]]).map(([x, y]) => [mix(596, x, k), mix(520, y, k), 4]);
  b.teil('schabracke').flaeche(DECKE, D, { f: (X, Y) => lack(...h.rD(X, Y)), rund: 26, ao: 0.5, win: 1.5, glanz: 0.6 });
  b.falte([[540, 430, 10], [530, 640, 16]], D, 0.5, 12);
  b.zug(rand(0.985), D, SEIDE, { nur: true }).zug(rand(0.93), D, GOLD, { glanz: 0.8 });
  // Kirschblüte aus Blattgold in einem Ring
  const ring = Array.from({ length: 13 }, (_v, i): Gl => [566 + 47 * Math.cos((i / 12) * TAU), 556 + 47 * Math.sin((i / 12) * TAU), 4]);
  b.zug(ring, D, GOLD, { glanz: 0.7 });
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * TAU - Math.PI / 2, c = Math.cos(w), q = Math.sin(w);
    b.zug([[566 + c * 11, 556 + q * 11, 5], [566 + c * 22, 556 + q * 22, 10], [566 + c * 31, 556 + q * 31, 5]], D, i % 2 ? GOLD : GOLD_H, { glanz: 0.6 });
  }
  b.knopf(566, 556, 6, D, SEIDE);
  for (let i = 0; i < 6; i++) quaste(b, D(492 + i * 38, 640 + 18 * Math.sin((i / 5) * Math.PI)), 34, h.franse(i) * 1.2);
  b.teil('sattel').flaeche([[474, 388], [500, 384], [524, 412], [600, 420], [676, 392], [700, 344], [722, 344], [716, 400], [700, 432], [640, 450], [540, 452], [480, 434], [462, 400]], R, { f: lack, rund: 14, glanz: 0.9 });
  b.zug([[466, 396, 3], [482, 380, 3.5], [500, 384, 3], [526, 412, 2.4]], R, GOLD, { glanz: 1 }).zug([[676, 392, 2.4], [698, 346, 3], [712, 338, 4], [724, 350, 3], [716, 400, 2.4]], R, GOLD, { glanz: 1 });
}
