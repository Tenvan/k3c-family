// Zeug des Hirschs: moosgrüne Decke mit goldener Eiche und Blättersaum, Moospolster unter dem Sattel, Brustgirlande aus Laub und Beeren, Zaum mit Goldring.
import { fbm, hex, klemme, kurve, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { P2 } from '../king/chain';
import { GOLD, GOLD_HELL, LEDER } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { pendel } from '../mounts-worlds/stallionTack';
import { auf, blatt, eichel, LAUB, moos, ranke } from './foliage';
import { MAUL } from './stagHead';

const TANNE = hex('#3a6b3a');
const TANNE_D = hex('#16301f');
const TANNE_H = hex('#4f7c42');
const TUCH: Pt[] = [[468, 404], [580, 420], [704, 388], [728, 470], [724, 560], [704, 622], [600, 640], [484, 620], [460, 520]];
const SAUM: P2[] = [[462, 560], [484, 614], [540, 630], [600, 636], [656, 630], [702, 616], [722, 560]];
const SATTEL: Pt[] = [[480, 392], [520, 414], [600, 420], [676, 392], [704, 352], [718, 370], [706, 420], [640, 446], [540, 448], [476, 430], [462, 380]];

const stoff = (x: number, y: number): RGB => {
  const n = fbm(x / 46 + 4, y / 30 + 4, 3, 37);
  return mix3(mix3(TANNE_D, TANNE, klemme(n * 1.6 - 0.1)), TANNE_H, klemme(n * 2 - 1.1));
};
export function satteldecke(b: Figurenblatt, h: Haltung): void {
  const { D, R } = h;
  b.teil('schabracke').flaeche(TUCH, D, { f: (X, Y) => stoff(...h.rD(X, Y)), rund: 26, ao: 0.45, win: 1.5 });
  b.falte([[530, 430, 8], [520, 620, 14]], D, 0.6, 10).falte([[660, 430, 8], [672, 620, 12]], D, 0.6, 10);
  b.zug([[470, 540, 3.4], [492, 594, 3.4], [600, 612, 3.4], [698, 596, 3.4], [714, 540, 3.4]], D, GOLD, { glanz: 0.8 });
  eiche(b, h);
  // Saum aus überlappenden Blättern
  for (let i = 0; i < 17; i++) {
    const t = (i + 0.5) / 17, [x, y] = auf(SAUM, t), w = 1.57 + (0.5 - t) * 0.9 - h.franse(i) * 0.03 + ((i * 0.37) % 1 - 0.5) * 0.5;
    blatt(b, D(x, y - 4), w, 40 + 9 * ((i * 0.61) % 1), LAUB[(i * 2 + (i % 5)) % LAUB.length], i % 3 !== 1);
  }
  moos(b, R, [[462, 398], [500, 420], [560, 440], [640, 440], [700, 410], [716, 374]], 90, 13, 44);
  b.teil('sattel').flaeche(SATTEL, R, { f: LEDER, rund: 14, ao: 0.5 });
  b.zug([[466, 386, 2.6], [482, 402, 2.6], [522, 420, 2.4], [600, 427, 2.4], [676, 400, 2.6], [704, 360, 3]], R, GOLD, { glanz: 0.9 });
}
/** Goldenes Eichenblatt mit zwei Eicheln als Stickerei auf der Decke. */
function eiche(b: Figurenblatt, h: Haltung): void {
  const { D } = h, [x, y] = D(536, 596), [u, v] = D(540, 480), w = Math.atan2(v - y, u - x);
  blatt(b, [x, y], w, 104, GOLD_HELL);
  eichel(b, D(508, 566), 28, 0.5);
  eichel(b, D(574, 566), 28, -0.5);
}

/** Girlande um die Brust und Ranke über die Kruppe. */
export function girlanden(b: Figurenblatt, h: Haltung): void {
  b.teil('rumpf');
  ranke(b, h, h.R, [[474, 456], [410, 466], [340, 488], [280, 520], [240, 552]], { n: 15, l: 34, seed: 61, beeren: 3 });
}
export function brustkranz(b: Figurenblatt, h: Haltung): void {
  const z: P2[] = [[692, 462], [744, 506], [806, 546], [866, 562], [922, 540]];
  b.teil('maehne').zug(z.map(([x, y]): Gl => [x, y - 5, 7]), h.N, hex('#5a3a22'));
  ranke(b, h, h.N, z, { n: 19, l: 38, seed: 62, beeren: 4 });
  for (const [x, y] of [[770, 532], [838, 566]]) eichel(b, h.N(x, y), 30, -pendel(h, x) * 0.02);
}

/** Zaum: schmales Leder mit Goldring, an der Backe ein Zweig. */
export function zaum(b: Figurenblatt, h: Haltung): void {
  const { K } = h, [mx, my] = MAUL;
  b.teil('pferdekopf').zug([[918, 214, 4], [936, 270, 4], [986, 326, 4], [mx, my, 4]], K, LEDER).zug([[986, 326, 4], [1014, 292, 4], [1034, 266, 4]], K, LEDER).zug([[914, 214, 4], [944, 214, 4], [976, 210, 4]], K, LEDER);
  b.zug([[mx - 3, my - 3, 6.5], [mx + 3, my + 3, 6.5]], K, GOLD, { glanz: 1 }).knopf(986, 326, 5.5, K, GOLD_HELL);
  b.form(kurve(([[950, 206], [966, 214], [970, 232, 1], [956, 224]] as Pt[]).map(([x, y, e]): Pt => [...K(x, y), e])), { f: GOLD, rund: 6, glanz: 1, ao: 0.3, aoR: 5 });
  for (const [x, y, w, i] of [[936, 272, 2, 0], [940, 280, 1.3, 3], [932, 262, 2.6, 2]]) blatt(b, K(x, y), w + pendel(h, x) * 0.012, 28, LAUB[i], false);
}
