// Waffen und Übungsgerät: Bogen, Pfeil, Zielscheibe, Schwert, Speer, Hellebarde, Schilde, Helm, Rüstung, Übungspuppe.
import { fbm, glied, kurve, zufall, type Gl, type Pt, type RGB } from '../../core';
import { GOLD, HOLZ, LEINEN, SEIL, SEIL_D, STROH, stimme, type Ton } from '../shared/build/materials';
import { metall } from './goods';
import type { Haus } from './sheet';
import { DUNKELHOLZ, fleckig, LEDER, ROT, STAHL } from './tones';
import { balken, stange, type Strecke } from './timber';
import { dreh, lege, type Lage } from './tools';

/** Grobes Sackleinen der Übungspuppe. */
const SACK: Ton = { g: [0.6, 0.48, 0.32], d: [0.34, 0.25, 0.16], h: [0.74, 0.61, 0.42] };

/** Bogen mit Sehne: Mitte des Griffs (x, y), w = 0 wölbt sich nach oben; k = halbe Spannweite. */
export function bogen(h: Haus, [x, y, w, k]: Lage, s: number, t: Ton = HOLZ, dick = 0.045, sehne = 1): void {
  const p: Gl[] = ([[-1, 0.5, 0.4], [-0.9, 0.56, 0.6], [-0.62, 0.3, 0.9], [-0.3, 0.07, 1.1], [0, 0.03, 1.25], [0.3, 0.07, 1.1], [0.62, 0.3, 0.9], [0.9, 0.56, 0.6], [1, 0.5, 0.4]] as Gl[]).map(([u, v, d]) => [...dreh(u, v, x, y, w, k), d * dick * k]);
  h.strich([[...dreh(-0.93, 0.55, x, y, w, k), 0.55 * sehne], [...dreh(0, 0.575, x, y, w, k), 0.55 * sehne], [...dreh(0.93, 0.55, x, y, w, k), 0.55 * sehne]], stimme(LEINEN, 0.6), { ao: 0.2, aoR: 1 });
  stange(h, p, s, t, { rund: dick * k * 0.9 });
  h.strich([[...dreh(-0.1, 0.035, x, y, w, k), dick * k * 1.35], [...dreh(0.1, 0.035, x, y, w, k), dick * k * 1.35]], LEDER.g, { ao: 0.4, aoR: 1.4 });
  for (const u of [-0.98, 0.98]) h.strich([[...dreh(u, 0.5, x, y, w, k), dick * k * 0.6], [...dreh(u * 0.94, 0.56, x, y, w, k), dick * k * 0.7]], stimme(GOLD, 0), { glanz: 0.4 });
}

/** Pfeil von der Nocke zur Spitze; d = halbe Schaftdicke. */
export function pfeil(h: Haus, [x0, y0, x1, y1]: Strecke, d: number, s: number, spitze: Ton = STAHL, feder: RGB = stimme(ROT, 0.3)): void {
  const l = Math.hypot(x1 - x0, y1 - y0), w = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, f = d * 3.1;
  stange(h, [[x0, y0, d], [x1, y1, d]], s);
  for (const q of [-1, 1]) h.form(kurve(lege([[0, -1], [q * f, d * 2.4], [q * f, l * 0.1 + f], [0, l * 0.14 + f, 1]], x0, y0, w).map(([a, b, e]) => [2 * x0 - a, 2 * y0 - b, e]), true, 4), { f: feder, rund: 1, ao: 0.3, aoR: 1.4, win: w });
  h.form(kurve(lege([[0, -d * 6.5, 1], [d * 2.7, d * 1.5, 1], [0, 0, 1], [-d * 2.7, d * 1.5, 1]], x1, y1, w), true, 3), { f: metall(spitze, s), rund: d, ao: 0.4, aoR: 2, glanz: 0.6 });
}

const kreis = (x: number, y: number, r: number, n = 14): Pt[] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r]);

/** Zielscheibe aus Stroh auf einem Dreibein, mit steckenden Pfeilen. */
export function zielscheibe(h: Haus, x: number, y: number, r: number, s: number, pfeile = 3, rand: Ton = STROH): void {
  const m = y - r * 1.52, z = zufall(s);
  for (const [a, b] of [[-0.72, -0.25], [0.72, 0.25], [0.12, 0]] as const) balken(h, [x + a * r, y + 1, x + b * r, m - r * 1.15], 2.3, s + a * 10);
  h.form(kurve(kreis(x, m, r), true, 4), { f: (a, b) => stimme(rand, (fbm(Math.atan2(b - m, a - x) * 4, Math.hypot(a - x, b - m) / 2, 3, s) - 0.5) * 2.4), rund: r * 0.2, ao: 0.6, aoR: 4, win: (a, b) => Math.atan2(b - m, a - x) + 1.57 });
  for (const [q, t] of [[0.84, LEINEN], [0.64, ROT], [0.43, LEINEN], [0.22, ROT]] as const) h.form(kurve(kreis(x, m, r * q), true, 4), { f: fleckig(t, s, 7), rund: 1.2, ao: 0.15, aoR: 1, win: (a, b) => Math.atan2(b - m, a - x) + 1.57 });
  for (let i = 0; i < pfeile; i++) {
    const a = z() * 6.28, q = r * (0.06 + z() * 0.42), X = x + Math.cos(a) * q, Y = m + Math.sin(a) * q, l = 14 + z() * 4;
    h.strich([[X, Y, 1], [X - l, Y - l * (0.1 + z() * 0.25), 0.9]], stimme(HOLZ, 0.7), { ao: 0.5, aoR: 2 });
    h.strich([[X - l * 0.68, Y - l * 0.16 - 1.6, 1.7], [X - l, Y - l * 0.24 - 1.6, 1.4]], stimme(i % 2 ? ROT : LEINEN, 0.4), { ao: 0.3, aoR: 1 });
  }
}

/** Schwert; (x, y) ist der Knauf, w = 0 zeigt die Klinge nach oben. Länge 58 bei Maßstab 1. */
export function schwert(h: Haus, [x, y, w, k]: Lage, s: number, griff: Ton = GOLD): void {
  const P = (p: Pt[]) => lege(p, x, y, w, k);
  h.form(kurve(P([[-3, -15, 1], [3, -15, 1], [2.5, -52, 1], [0, -59, 1], [-2.5, -52, 1]]), true, 3), { f: metall(STAHL, s), rund: 1.6 * k, ao: 0.5, aoR: 2, glanz: 0.7, win: w + 1.57 });
  h.strich([[...dreh(0, -17, x, y, w, k), 0.5 * k], [...dreh(0, -50, x, y, w, k), 0.4 * k]], stimme(STAHL, -0.6));
  stange(h, [[...dreh(0, -2, x, y, w, k), 1.7 * k], [...dreh(0, -14, x, y, w, k), 1.7 * k]], s, LEDER);
  h.strich([[...dreh(-9, -14, x, y, w, k), 1.5 * k], [...dreh(0, -15, x, y, w, k), 1.7 * k], [...dreh(9, -14, x, y, w, k), 1.5 * k]], griff.g, { ao: 0.5, aoR: 2, glanz: 0.5 });
  h.strich([[...dreh(0, 0, x, y, w, k), 2.4 * k], [...dreh(0, -1, x, y, w, k), 2.4 * k]], stimme(griff, 0.4), { glanz: 0.6 });
}

/** Speer oder Hellebarde, `lang` Punkte; w = 0 steht senkrecht. */
export function speer(h: Haus, x: number, y: number, lang: number, w: number, s: number, blatt = false): void {
  const [x1, y1] = dreh(0, -lang, x, y, w);
  stange(h, [[x, y, 1.5], [x1, y1, 1.3]], s, HOLZ);
  h.form(kurve(lege([[-2.6, 1, 1], [-3.6, -6], [0, -17, 1], [3.6, -6], [2.6, 1, 1]], x1, y1, w), true, 4), { f: metall(STAHL, s), rund: 1.8, ao: 0.4, aoR: 2, glanz: 0.7, win: 1.57 });
  if (blatt) h.form(kurve(lege([[1, 3, 1], [9, -1], [15, -3, 1], [16, 7], [13, 17, 1], [7, 12], [1, 13, 1]], x1, y1, w), true, 4), { f: metall(STAHL, s + 1), rund: 2, ao: 0.5, aoR: 2, glanz: 0.6, win: 1.2 });
  else h.strich([[x1 - 2.4, y1 + 3, 1.3], [x1 + 2.4, y1 + 3, 1.3]], SEIL_D);
}

/** Rundschild mit Buckel; `feld` und `gegen` färben die Viertel. */
export function rundschild(h: Haus, x: number, y: number, r: number, s: number, feld: Ton, gegen: Ton, rand: Ton): void {
  h.form(kurve(kreis(x, y, r), true, 4), { f: metall(rand, s), rund: 2.2, ao: 0.65, aoR: 4, glanz: 0.5 });
  h.form(kurve(kreis(x, y, r * 0.86), true, 4), { f: (a, b) => stimme((a > x) === (b > y) ? feld : gegen, (fbm(a / 3, b / 12, 3, s) - 0.5) * 1.8), rund: r * 0.5, ao: 0.5, aoR: 1.4, win: 1.57 });
  h.form(kurve(kreis(x, y, r * 0.27), true, 4), { f: metall(rand, s + 1), rund: r * 0.2, ao: 0.6, aoR: 2, glanz: 0.7 });
  for (let i = 0; i < 6; i++) h.strich([[x + Math.cos(i * 1.047 + 0.5) * r * 0.93, y + Math.sin(i * 1.047 + 0.5) * r * 0.93, 0.8], [x + Math.cos(i * 1.047 + 0.5) * r * 0.93 + 0.2, y + Math.sin(i * 1.047 + 0.5) * r * 0.93, 0.8]], stimme(rand, 1), { glanz: 0.6 });
}

/** Langer Wappenschild, unten spitz; b breit. */
export function wappenschild(h: Haus, x: number, y: number, b: number, s: number, feld: Ton, rand: Ton): void {
  const p = (q: number): Pt[] => [[x - b * 0.5 * q, y - b * 0.58 * q, 1], [x, y - b * 0.64 * q], [x + b * 0.5 * q, y - b * 0.58 * q, 1], [x + b * 0.46 * q, y + b * 0.12], [x, y + b * 0.72 * q, 1], [x - b * 0.46 * q, y + b * 0.12]];
  h.form(kurve(p(1), true, 6), { f: metall(rand, s), rund: 2.4, ao: 0.65, aoR: 5, glanz: 0.5 });
  h.form(kurve(p(0.84), true, 6), { f: fleckig(feld, s, 9), rund: b * 0.24, ao: 0.4, aoR: 1.4, win: 1.57 });
}

/** Strichrichtung rund um (x, y), damit Blech blank bleibt statt auszufransen. */
const rundum = (x: number, y: number) => (a: number, b: number) => Math.atan2(b - y, a - x) + 1.57;

/** Helm mit Nasenschutz, (x, y) = untere Mitte, b breit. */
export function helm(h: Haus, x: number, y: number, b: number, s: number, t: Ton = STAHL, zier: Ton = GOLD): void {
  const w = b / 2;
  h.form(kurve([[x - w, y, 1], [x - w * 1.02, y - b * 0.5], [x - w * 0.62, y - b * 0.98], [x, y - b * 1.16], [x + w * 0.62, y - b * 0.98], [x + w * 1.02, y - b * 0.5], [x + w, y, 1]], true, 6), { f: metall(t, s), rund: w * 0.8, ao: 0.55, aoR: 3, glanz: 0.7, win: rundum(x, y - b * 0.4) });
  h.form(kurve([[x - w * 0.72, y, 1], [x - w * 0.74, y - b * 0.42, 1], [x + w * 0.74, y - b * 0.42, 1], [x + w * 0.72, y, 1]], true, 3), { f: [0.06, 0.05, 0.06], rund: 1, lk: 0.4, ao: 0 });
  h.strich([[x, y - b * 0.5, 1.3], [x, y - b * 0.08, 1]], stimme(t, 0.5), { glanz: 0.7 });
  h.strich([[x - w * 0.5, y - b * 0.62, 0.5], [x - w * 0.36, y - b * 0.9, 0.9], [x - w * 0.05, y - b * 1.06, 0.4]], stimme(t, 1), { glanz: 0.9 });
  h.strich([[x - w, y - b * 0.46, 1.2], [x, y - b * 0.52, 1.3], [x + w, y - b * 0.46, 1.2]], stimme(zier, 0.1), { glanz: 0.5, ao: 0.4, aoR: 1 });
}

type Maler = (p: Pt[]) => [number, number][];

/** Brustplatte mit Grat, Bauchreifen, Gürtel und Glanzlichtern. */
function brustplatte(h: Haus, [x, y, k]: [number, number, number], P: Maler, s: number, t: Ton, zier: Ton): void {
  const g = (u: number, v: number, d: number): Gl => [x + u * k, y + v * k, d * k];
  h.form(P([[-13, -63, 1], [-5, -65], [5, -65], [13, -63, 1], [16, -50], [11, -39, 1], [0, -36, 1], [-11, -39, 1], [-16, -50]]), { f: metall(t, s), rund: 9 * k, ao: 0.55, aoR: 4, glanz: 0.7, win: rundum(x, y - 48 * k) });
  h.wulst(glied([g(0, -62, 0.6), g(0, -38, 0.6)]), 1.4, 1.6 * k, 0.3);
  h.strich([g(-8.5, -60, 0.4), g(-10, -52, 1), g(-6.5, -43, 0.4)], stimme(t, 1), { glanz: 0.9 }).strich([g(9, -58, 0.3), g(10, -52, 0.7), g(7, -45, 0.3)], stimme(t, 0.7), { glanz: 0.9 });
  for (const v of [-45, -41]) h.strich([g(-13, v - 1, 0.5), g(0, v + 1.6, 0.6), g(13, v - 1, 0.5)], stimme(t, -0.9), { ao: 0.3, aoR: 1 });
  h.strich([g(-12.5, -38.5, 1.7), g(0, -36, 1.9), g(12.5, -38.5, 1.7)], LEDER.g, { ao: 0.4, aoR: 1.4 });
  h.strich([g(-1.4, -36.4, 2), g(1.4, -36.4, 2)], zier.h, { glanz: 0.6 });
  h.strich([g(-12, -63, 0.9), g(0, -65.4, 1), g(12, -63, 0.9)], zier.g, { glanz: 0.6 });
}

/** Rüstung auf einem Ständer: Fuß, Kettenhemd, Brustplatte, Schulterstücke, Helm; hoch Punkte. */
export function ruestung(h: Haus, x: number, y: number, hoch: number, s: number, t: Ton = STAHL, zier: Ton = GOLD, busch?: Ton): void {
  const k = hoch / 86, P: Maler = (p) => kurve(lege(p, x, y, 0, k), true, 6), g = (u: number, v: number, d: number): Gl => [x + u * k, y + v * k, d * k];
  for (const q of [-1, 1]) stange(h, [g(0, -10, 2), g(q * 13, 0, 1.9)], s + q, DUNKELHOLZ);
  stange(h, [g(0, -4, 2.4), g(0, -34, 2.4)], s, DUNKELHOLZ);
  h.form(P([[-12, -40, 1], [12, -40, 1], [15, -21, 1], [8, -17], [0, -19], [-8, -17], [-15, -21, 1]]), { f: (_a, b) => stimme(STAHL, Math.sin((b * 2.1) / k) * 0.4 - 0.62), rund: 5 * k, ao: 0.5, aoR: 4, glanz: 0.2, win: 0 });
  brustplatte(h, [x, y, k], P, s, t, zier);
  for (const q of [-1, 1]) for (const [i, v] of [0, 4.6, 9].entries()) {
    h.form(P([[q * 9, -65 + v, 1], [q * (17 - i * 0.6), -64.5 + v], [q * (22.5 - i), -58 + v], [q * (21.5 - i), -54 + v, 1], [q * 11, -57 + v, 1]]), { f: metall(t, s + q + i), rund: 2.4 * k, ao: 0.6, aoR: 2, glanz: 0.7, win: 0 });
    if (!i) h.strich([g(q * 11, -63.4, 0.4), g(q * 16, -62.8, 0.9), g(q * 20, -59, 0.4)], stimme(t, 1), { glanz: 0.9 });
  }
  if (busch) h.form(P([[-2, -84], [-9, -90], [-18, -86], [-22, -74], [-14, -78], [-6, -80]]), { f: fleckig(busch, s, 4), rund: 3 * k, ao: 0.4, aoR: 2, win: 0.6 });
  helm(h, x, y - 66 * k, 16 * k, s + 4, t, zier);
}

/** Übungspuppe: Strohsack auf einem Pfahl, Querholz mit Schild und Holzschwert. */
export function uebungspuppe(h: Haus, x: number, y: number, hoch: number, s: number, schild: Ton): void {
  const k = hoch / 84, P = (p: Pt[]) => kurve(lege(p, x, y, 0, k), true, 6), z = zufall(s);
  balken(h, [x, y + 1, x + 1, y - 78 * k], 3 * k, s, DUNKELHOLZ);
  for (const q of [-1, 1]) balken(h, [x + q * 15 * k, y + 1, x, y - 15 * k], 2 * k, s + q, DUNKELHOLZ);
  balken(h, [x - 27 * k, y - 55 * k, x + 27 * k, y - 57 * k], 2.4 * k, s + 3);
  h.form(P([[-12, -61], [0, -64], [12, -61], [14, -44], [11, -27], [0, -24], [-11, -27], [-14, -44]]), { f: fleckig(SACK, s, 6), rund: 9 * k, ao: 0.6, aoR: 4, win: 1.5 });
  h.form(P([[-7.5, -68], [-8, -77], [0, -84], [8, -77], [7.5, -68], [0, -63]]), { f: fleckig(SACK, s + 2, 5), rund: 6 * k, ao: 0.5, aoR: 3 });
  helm(h, x, y - 73 * k, 18 * k, s + 9, { ...STAHL, g: stimme(STAHL, -0.5) });
  h.strich([[x - 6 * k, y - 70 * k, 1], [x + 6 * k, y - 70 * k, 1]], SEIL_D);
  for (const v of [-34, -50]) h.strich([[x - 13 * k, y + v * k, 1.2], [x, y + (v + 2) * k, 1.4], [x + 13 * k, y + v * k, 1.2]], SEIL, { ao: 0.5, aoR: 1.4 });
  h.strich([[x - 7 * k, y - 66 * k, 1.1], [x + 7 * k, y - 66 * k, 1.1]], SEIL_D, { ao: 0.4, aoR: 1 });
  for (let i = 0; i < 16; i++) {
    const [u, v] = [[-27, -55], [27, -57], [-10, -27], [10, -27]][i % 4], a = (z() - 0.5) * 1.6 + (i % 4 < 2 ? (i % 4 ? 0 : Math.PI) : 1.57);
    h.strich([[x + u * k, y + v * k, 1], [x + u * k + Math.cos(a) * 8 * k, y + v * k + Math.sin(a) * 8 * k, 0.4]], stimme(STROH, z() * 1.6 - 0.7), { ao: 0.2, aoR: 1 });
  }
  rundschild(h, x - 25 * k, y - 50 * k, 11.5 * k, s + 5, schild, LEINEN, STAHL);
  stange(h, [[x + 27 * k, y - 50 * k, 1.6 * k], [x + 30 * k, y - 86 * k, 1.5 * k]], s + 7, HOLZ);
  h.strich([[x + 23 * k, y - 57 * k, 1.4 * k], [x + 32 * k, y - 58 * k, 1.4 * k]], stimme(HOLZ, -0.4));
}
