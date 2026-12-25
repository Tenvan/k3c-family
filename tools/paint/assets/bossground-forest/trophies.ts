// Beute am Lager: Pfähle mit Schädeln und Helm, das zerrissene Königsbanner und gekreuzte Speere. Dazu die Palisade, die den Platz schließt.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl } from '../../core';
import { hirsch, kopf, roehre, stier } from '../bossground/skulls';
import { HOLZ, SEIL } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken, pfahl, seilbund } from '../shared/build/timber';
import { metall, STAHL, STAHL_D, STAHL_H } from '../things/common';
import { grasfuss } from './grass';
import { schild } from './tipi';

const BLAU = hex('#2f4c8c'), BLAU_D = hex('#182548'), GOLD = hex('#d8a545'), CREME = hex('#dccba2'), SCHWARZ = hex('#221a1a'), BLUT = hex('#7c2a20');
const ALT = { g: hex('#6b5140'), d: hex('#36271f'), h: hex('#957557') };

/** Federbund an einer Schnur. */
function federn(b: Bau, x: number, y: number, n: number, l: number): void {
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, ex = x + u * l * 0.55 + 3, ey = y + l * (1 - 0.18 * Math.abs(u));
    b.form(glied([[x, y, 1], [(x + ex) / 2 + u * 2, (y + ey) / 2, l * 0.12], [ex, ey, 0.5]]), { f: (_X, Y) => mix3(i % 2 ? CREME : BLUT, SCHWARZ, glatt(ey - l * 0.4, ey - l * 0.22, Y)), rund: 2, ao: 0.5, aoR: 2 });
  }
}

/** Zerfetztes Banner des Königs an einer Querstange. */
function banner(b: Bau, x: number, y: number): void {
  balken(b, [x - 34, y - 1], [x + 36, y + 3], 2.6, 71, { ton: ALT });
  const falte = (X: number) => Math.sin((X - x) / 6.2) * 0.5 + Math.sin((X - x) / 14 + 1) * 0.5, stoff = (X: number, Y: number) => mix3(mix3(BLAU, BLAU_D, klemme(0.35 - falte(X) * 0.45 + fbm(X / 6, Y / 12, 2, 3) * 0.4)), hex('#4a3a2c'), 0.55 * glatt(y + 62, y + 112, Y));
  b.form(kurve([[x - 29, y, 1], [x + 30, y + 3, 1], [x + 28, y + 46], [x + 31, y + 82, 1], [x + 22, y + 74, 1], [x + 16, y + 108, 1], [x + 9, y + 84, 1], [x + 1, y + 97, 1], [x - 3, y + 68, 1], [x - 13, y + 118, 1], [x - 19, y + 88, 1], [x - 27, y + 95, 1], [x - 26, y + 44]]), { f: stoff, rund: 5, ao: 0.55, aoR: 5, win: 1.57 });
  const tuch = b.letzte;
  for (let i = 0; i < 6; i++) b.wulst(glied([[x - 23 + i * 9.4, y + 4, 1.6], [x - 24 + i * 9.8, y + 92, 2.6]]), i % 2 ? 0.8 : -0.8, 3, i % 2 ? 0.1 : -0.12);
  b.form(kurve([[x - 15, y + 48, 1], [x - 18, y + 26, 1], [x - 8, y + 36, 1], [x, y + 20, 1], [x + 9, y + 37, 1], [x + 18, y + 27, 1], [x + 15, y + 49, 1]]), { f: (X, Y) => mix3(GOLD, hex('#7c5320'), klemme(fbm(X / 4, Y / 6, 2, 8) * 1.4 - 0.4)), rund: 2, ao: 0.2, schnitt: true });
  b.letzte = tuch;
  for (const [X, Y, r] of [[x + 14, y + 60, 6], [x - 14, y + 64, 4.4]]) b.form(kurve([[X - r, Y], [X, Y - r * 1.4], [X + r * 0.8, Y - r * 0.2], [X + r * 0.2, Y + r * 1.2]]), { f: SCHWARZ, rund: 2, flach: -0.6, lk: 0.3, ao: 0 });
}

/** Verbeulter Helm eines Königssoldaten auf einem Pfahl. */
function helm(b: Bau, x: number, y: number): void {
  b.form(kurve([[x - 17, y + 6, 1], [x - 17, y - 10], [x - 6, y - 25], [x + 8, y - 24], [x + 17, y - 9], [x + 18, y + 7, 1], [x + 7, y + 4], [x + 5, y + 20, 1], [x - 2, y + 20, 1], [x - 3, y + 4]]), { f: metall(STAHL, STAHL_D, STAHL_H, 1.4, 16, 4), rund: 9, glanz: 0.6, ao: 0.6, aoR: 4 });
  b.wulst(glied([[x + 4, y - 20, 2], [x + 11, y - 9, 3]]), -1, 3, -0.35);
  b.strich([[x - 17, y - 2, 1.6], [x, y - 5, 1.6], [x + 18, y - 1, 1.6]], hex('#8c6a34'), { glanz: 0.5 });
}

/** Zugespitzter Speer mit Steinklinge. */
function speer(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], seed: number): void {
  const w = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): [number, number, number] => [x1 + u * c - v * s, y1 + u * s + v * c, 1];
  balken(b, [x0, y0], [x1, y1], 2.1, seed, { ton: ALT });
  b.form(kurve([p(-3, -4), p(8, -6.5), p(26, 0), p(8, 6.5), p(-3, 4)]), { f: (x, y) => mix3(hex('#77787c'), hex('#3b3c42'), fbm(x / 4, y / 4, 2, seed)), rund: 3, glanz: 0.3, ao: 0.5, aoR: 2 });
  seilbund(b, x1 - c * 4, y1 - s * 4, 3.4, seed, 0.3);
  federn(b, x1 - c * 12, y1 - s * 12, 3, 17);
}

export function trophaeen(): Ebenen {
  const b = new Bau(250, 270, 14);
  speer(b, [-22, 4], [66, -196], 81);
  speer(b, [72, 4], [-10, -206], 82);
  pfahl(b, { x: 88, w: 6, h: 148, neig: 5, seed: 12, ton: ALT });
  stier(b, { x: 93, y: -138, s: 0.86, w: 0.06, seed: 9, moos: 0.3 });
  federn(b, 92, -94, 3, 26);
  pfahl(b, { x: 28, w: 6.6, h: 214, neig: -2, seed: 14, ton: ALT });
  banner(b, 27, -172);
  hirsch(b, { x: 26, y: -198, s: 0.7, seed: 11 }, 0.75);
  pfahl(b, { x: -46, w: 6, h: 118, neig: -4, seed: 16, ton: ALT });
  helm(b, -50, -106);
  pfahl(b, { x: -92, w: 5.6, h: 162, neig: -7, seed: 18, ton: ALT });
  kopf(b, { x: -99, y: -154, s: 0.95, w: -0.1, seed: 15 }, true);
  federn(b, -97, -122, 4, 30);
  schild(b, -56, -26, 24, 5);
  kopf(b, { x: -6, y: -11, s: 0.7, w: 0.25, seed: 21, moos: 0.5 });
  kopf(b, { x: 18, y: -9, s: 0.62, w: -0.3, seed: 22, moos: 0.4 }, true);
  roehre(b, [-30, 3], [44, 6], 2.8, 31, 0.4);
  roehre(b, [36, -2], [74, 8], 2.6, 33, 0.3);
  grasfuss(b, -104, 100, 13, 24, 13);
  return b.fertig();
}

/** Palisade aus dicken, schief stehenden Pfählen mit Querholz, Stacheln und Schädeln. */
export function palisade(): Ebenen {
  const b = new Bau(290, 240, 14), n = 10;
  for (let i = 0; i < n; i++) pfahl(b, { x: -112 + i * 25, w: 10 + hash2(i, 5) * 3.5, h: 128 + hash2(i, 6) * 52 + (i === 3 ? 26 : 0), neig: (hash2(i, 7) - 0.5) * 12, seed: 40 + i * 3, ton: i % 3 ? HOLZ : ALT, bruch: i === 7, spitze: 24 });
  balken(b, [-126, -44], [128, -52], 5.6, 91, { ton: ALT });
  balken(b, [-124, -98], [126, -90], 5.2, 92, { ton: ALT });
  for (let i = 0; i < n; i += 2) {
    seilbund(b, -112 + i * 25, -45 - i * 0.7, 9, 60 + i);
    seilbund(b, -112 + i * 25 + 25, -96, 8, 70 + i);
  }
  for (const [x, y, l, w] of [[-92, -4, 92, -0.62], [-30, -2, 84, -0.5], [44, -3, 90, 0.52], [104, -2, 88, 0.66]]) {
    const e: [number, number] = [x + Math.sin(w) * l, y - Math.cos(w) * l * 0.72], m: Gl[] = [[x, y + 7, 6], [(x + e[0]) / 2, (y + e[1]) / 2, 5.4], [...e, 0.8]];
    b.form(glied(m), { f: (X, Y) => mix3(ALT.g, ALT.h, klemme(fbm(X / 5, Y / 18, 3, l) * 1.6 - 0.3)), rund: 5, ao: 0.65, aoR: 5, win: w - 1.57 });
  }
  stier(b, { x: -36, y: -128, s: 0.92, seed: 24 });
  kopf(b, { x: 38, y: -94, s: 0.82, w: 0.1, seed: 26 }, true);
  b.strich([[-86, -96, 0.9], [-84, -74, 0.9]], SEIL);
  federn(b, -84, -76, 4, 30);
  federn(b, 92, -86, 3, 26);
  grasfuss(b, -126, 126, 17, 28, 17);
  return b.fertig();
}
