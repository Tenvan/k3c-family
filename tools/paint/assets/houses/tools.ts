// Werkzeug und Möbel der Handwerker: Hammer, Axt, Säge, Winkel, Werkbank, Sägebock, Amboss. Winkel w: 0 = Stiel zeigt nach oben.
import { glied, kurve, type Pt } from '../../core';
import { HOLZ, stimme, type Ton } from '../shared/build/materials';
import { metall } from './goods';
import type { Haus } from './sheet';
import { DUNKELHOLZ, STAHL } from './tones';
import { balken, stange } from './timber';

/** Dreht und schiebt Punkte: (x, y) Griffende, w Winkel, k Maßstab. */
export function lege(p: Pt[], x: number, y: number, w: number, k = 1): Pt[] {
  const c = Math.cos(w), q = Math.sin(w);
  return p.map(([u, v, e]) => [x + (u * c - v * q) * k, y + (u * q + v * c) * k, e]);
}
/** Dasselbe für einen einzelnen Punkt. */
export const dreh = (u: number, v: number, x: number, y: number, w: number, k = 1): [number, number] => {
  const [[a, b]] = lege([[u, v]], x, y, w, k);
  return [a, b];
};

function stiel(h: Haus, lang: number, d: number, [x, y, w, k]: Lage, s: number, t: Ton): void {
  const [x1, y1] = dreh(0, -lang, x, y, w, k);
  stange(h, [[x, y, d * k], [(x + x1) / 2, (y + y1) / 2, d * 0.86 * k], [x1, y1, d * k]], s, t);
}

/** Lage eines Werkzeugs: Griffende x, y, Winkel, Maßstab. */
export type Lage = [number, number, number, number];

/** Hammer mit schwerem Kopf; Länge 40 bei Maßstab 1. */
export function hammer(h: Haus, l: Lage, s: number, kopf: Ton = STAHL, t: Ton = HOLZ, glanz = 0.4): void {
  stiel(h, 38, 1.9, l, s, t);
  const [x, y, w, k] = l;
  h.form(kurve(lege([[-11, -42, 1], [10, -42, 1], [12, -39], [12, -31], [10, -28, 1], [-11, -28, 1], [-13, -31], [-13, -39]], x, y, w, k), true, 4), { f: metall(kopf, s), rund: 4 * k, ao: 0.5, aoR: 3 * k, glanz, win: w });
  for (const u of [-7.5, 6.5]) h.wulst(glied([[...dreh(u, -42, x, y, w, k), 0.5 * k], [...dreh(u, -28, x, y, w, k), 0.5 * k]]), -1, 0.8 * k, -0.4);
}

/** Axt mit breiter Schneide nach links (`seite` -1) oder rechts. */
export function axt(h: Haus, l: Lage, s: number, seite = 1, kopf: Ton = STAHL, t: Ton = HOLZ): void {
  stiel(h, 42, 1.7, l, s, t);
  const [x, y, w, k] = l, u = (v: number) => v * seite;
  h.form(kurve(lege([[u(-3), -40, 1], [u(3), -40, 1], [u(10), -44], [u(17), -49, 1], [u(19), -37], [u(15), -25, 1], [u(9), -30], [u(3), -32, 1], [u(-3), -32, 1]], x, y, w, k), true, 5), { f: metall(kopf, s), rund: 2.6 * k, ao: 0.5, aoR: 2.4 * k, glanz: 0.45, win: w + 1.2 });
  h.strich([[...dreh(u(16.4), -47, x, y, w, k), 0.7 * k], [...dreh(u(18), -37, x, y, w, k), 1.1 * k], [...dreh(u(14.6), -26, x, y, w, k), 0.7 * k]], stimme(kopf, 1), { glanz: 0.8 });
}

/** Handsäge, Blatt nach unten rechts. */
export function saege(h: Haus, l: Lage, s: number, kopf: Ton = STAHL): void {
  const [x, y, w, k] = l, zahn: Pt[] = Array.from({ length: 15 }, (_v, i) => [6 + i * 2.2, i % 2 ? 7.2 - i * 0.25 : 9.6 - i * 0.25, 1]);
  h.form(kurve(lege([[3, -4, 1], [38, 0, 1], [38, 5, 1], ...zahn.reverse(), [3, 9, 1]], x, y, w, k), true, 2), { f: metall(kopf, s), rund: 1.8, ao: 0.5, aoR: 2, glanz: 0.4, win: w });
  h.form(kurve(lege([[-7, -5], [2, -7], [5, 1], [3, 10], [-6, 9], [-10, 2]], x, y, w, k), true, 4), { f: stimme(HOLZ, 0.3), rund: 2.4, ao: 0.4, aoR: 2 });
  h.form(kurve(lege([[-4.6, -1], [0, -1], [0, 4], [-4.6, 4]], x, y, w, k), true, 4), { f: [0.09, 0.07, 0.06], rund: 1, ao: 0 });
}

/** Werkbank mit dicker Platte, Schraubstock und Ablage; b breit, hoch. */
export function werkbank(h: Haus, x: number, y: number, b: number, hoch: number, s: number, t: Ton = HOLZ): void {
  const l = x - b / 2, r = x + b / 2;
  h.dunkle([[l, y - 8], [r, y - 8], [r, y + 2], [l, y + 2]], 0.5, 4);
  for (const q of [l + 7, r - 7]) balken(h, [q, y, q, y - hoch], 3.6, s + q, t);
  balken(h, [l + 5, y - 11, r - 5, y - 11], 2.6, s + 1, DUNKELHOLZ);
  balken(h, [l - 3, y - hoch, r + 3, y - hoch], 4.4, s + 2, t, { ao: 0.65, aoR: 6 });
  h.waehle([[l - 3, y - hoch - 5], [r + 3, y - hoch - 5], [r + 3, y - hoch - 1], [l - 3, y - hoch - 1]]).neige(0, -0.4);
}

/** Sägebock mit aufgelegtem Stamm. */
export function saegebock(h: Haus, x: number, y: number, b: number, hoch: number, s: number): void {
  for (const q of [-1, 1]) for (const v of [-1, 1]) balken(h, [x + q * b * 0.34 - v * 9, y, x + q * b * 0.34 + v * 6, y - hoch - 6], 2.1, s + q * 3 + v);
  balken(h, [x - b * 0.36, y - hoch * 0.42, x + b * 0.36, y - hoch * 0.42], 1.8, s + 9);
}

/** Amboss auf einem Holzklotz; k Maßstab. */
export function amboss(h: Haus, x: number, y: number, k: number, s: number, kopf: Ton): void {
  h.form(kurve([[x - 11 * k, y, 1], [x - 10 * k, y - 18 * k, 1], [x + 10 * k, y - 18 * k, 1], [x + 11 * k, y, 1]], true, 3), { f: stimme(HOLZ, -0.35), rund: 6 * k, ao: 0.5, aoR: 4 });
  for (const v of [5, 14]) h.strich([[x - 11 * k, y - v * k, 1.2], [x + 11 * k, y - v * k, 1.2]], stimme(kopf, -0.3), { glanz: 0.3 });
  h.form(kurve(lege([[-9, -18, 1], [-6, -23], [-6, -28], [-12, -31], [-15, -33, 1], [-15, -39, 1], [12, -39, 1], [26, -36.5, 1], [14, -31], [6, -28], [6, -23], [9, -18, 1]], x, y, 0, k), true, 5), { f: metall(kopf, s), rund: 3.6 * k, ao: 0.6, aoR: 4, glanz: 0.55, win: 0 });
  h.strich([[x - 14 * k, y - 38.4 * k, 1], [x + 13 * k, y - 38.4 * k, 1], [x + 24 * k, y - 36.6 * k, 0.5]], stimme(STAHL, 0.8), { glanz: 0.9 });
}
