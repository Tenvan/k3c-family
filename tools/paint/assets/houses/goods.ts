// Vorräte und Kleinkram vor den Häusern: Fass, Kiste, Sack, Holzstoß, Eimer, Scheite. Alles steht mit dem Fuß auf (x, y).
import { fbm, glied, kurve, mix3, zufall, type Gl, type Pt } from '../../core';
import { EISEN, HOLZ, LEINEN, SEIL, SEIL_D, stimme, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { ALTHOLZ, fleckig, maser } from './tones';
import { balken, bretter, stirn } from './timber';

/** Stehendes Fass, b breit, hoch; Reifen aus Eisen oder Kupfer. */
export function fass(h: Haus, x: number, y: number, b: number, hoch: number, s: number, reif: Ton = EISEN, t: Ton = HOLZ): void {
  const w = b / 2, p: Pt[] = [[x - w * 0.8, y, 1], [x - w, y - hoch * 0.5], [x - w * 0.8, y - hoch, 1], [x + w * 0.8, y - hoch, 1], [x + w, y - hoch * 0.5], [x + w * 0.8, y, 1]];
  h.dunkle([[x - w, y - 5], [x + w, y - 5], [x + w, y + 3], [x - w, y + 3]], 0.4, 3);
  h.form(kurve(p, true, 8), { f: maser(s, t), rund: w * 0.75, ao: 0.55, aoR: 4, win: 1.57 });
  for (let i = -2; i <= 2; i++) {
    const X = x + Math.sin(i * 0.5) * w * 0.98;
    h.wulst(glied([[X * 0.98 + x * 0.02, y - 1, 0.35], [x + (X - x) * 1.12, y - hoch * 0.5, 0.35], [X, y - hoch + 1, 0.35]]), -0.7, 0.6, -0.5);
  }
  for (const v of [0.14, 0.32, 0.7, 0.88]) {
    const q = w * (1 - 0.2 * (Math.abs(v - 0.5) * 2) ** 2) + 0.4;
    h.strich([[x - q, y - hoch * v - 0.6, 1.25], [x, y - hoch * v + 1.6, 1.35], [x + q, y - hoch * v - 0.6, 1.25]], stimme(reif, 0), { rund: 1.2, ao: 0.4, aoR: 1.2, glanz: 0.4 });
  }
  h.form(kurve([[x - w * 0.8, y - hoch], [x, y - hoch - 2.6], [x + w * 0.8, y - hoch], [x, y - hoch + 1.8]], true, 6), { f: maser(s + 2, ALTHOLZ, 0), rund: 1.4, ao: 0.4, aoR: 1.2 }).neige(0, -0.3);
}

/** Liegendes Fass, von vorn auf den Boden gesehen. */
export function fassliegend(h: Haus, x: number, y: number, r: number, s: number, reif: Ton = EISEN): void {
  const k = (q: number): Pt[] => Array.from({ length: 12 }, (_v, i) => [x + Math.cos(i * 0.5236) * q, y - r + Math.sin(i * 0.5236) * q]);
  h.form(kurve(k(r), true, 4), { f: maser(s, HOLZ, 0), rund: r * 0.3, ao: 0.6, aoR: 4 });
  h.form(kurve(k(r - 1.6), true, 4), { f: stimme(reif, -0.2), rund: 1.4, ao: 0.3, aoR: 1, glanz: 0.4 });
  h.form(kurve(k(r - 3.4), true, 4), { f: maser(s + 1, HOLZ, Math.PI / 2, 0.45), rund: 1.6, ao: 0.6, aoR: 1.6 });
  for (let i = -2; i <= 2; i++) h.wulst(glied([[x + i * r * 0.32, y - r - Math.sqrt(1 - (i * 0.32) ** 2) * (r - 4), 0.35], [x + i * r * 0.32, y - r + Math.sqrt(1 - (i * 0.32) ** 2) * (r - 4), 0.35]]), -0.7, 0.6, -0.5);
  h.strich([[x, y - r * 0.6, 1.8], [x + 0.4, y - r * 0.52, 1.8]], stimme(HOLZ, 0.8), { ao: 0.5, aoR: 1.4 });
}

/** Holzkiste mit Rahmen und Strebe. */
export function kiste(h: Haus, x: number, y: number, b: number, hoch: number, s: number, t: Ton = HOLZ): void {
  const l = x - b / 2, r = x + b / 2;
  h.dunkle([[l, y - 4], [r, y - 4], [r, y + 3], [l, y + 3]], 0.4, 3);
  h.form([[l, y], [l, y - hoch], [r, y - hoch], [r, y]], { f: stimme(t, -0.8), rund: 2, ao: 0.5, aoR: 4 });
  bretter(h, [l + 1, r - 1], () => y - hoch + 1, () => y - 1, s, t, { breit: 7 });
  balken(h, [l + 3, y - 3, r - 3, y - hoch + 3], 1.9, s + 1, t);
  for (const q of [y - 2.2, y - hoch + 2.2]) balken(h, [l, q, r, q], 2.3, s + q, t);
  for (const q of [l + 2, r - 2]) balken(h, [q, y, q, y - hoch], 2.2, s + q, t);
}

/** Voller Sack mit zugebundenem Zipfel, `neig` kippt ihn. */
export function sack(h: Haus, x: number, y: number, b: number, hoch: number, s: number, neig = 0, t: Ton = LEINEN): void {
  const w = b / 2, X = x + neig, o = y - hoch;
  h.dunkle([[x - w, y - 4], [x + w, y - 4], [x + w, y + 3], [x - w, y + 3]], 0.4, 3);
  h.form(kurve([[X - w * 0.35, o - hoch * 0.13], [X, o - hoch * 0.02], [X + w * 0.4, o - hoch * 0.15], [X + w * 0.24, o + hoch * 0.1]], true, 5), { f: fleckig(t, s, 6), rund: 2, ao: 0.4, aoR: 2 });
  h.form(kurve([[X - w * 0.2, o + hoch * 0.03], [X + w * 0.22, o + hoch * 0.03], [x + w * 0.86, y - hoch * 0.52], [x + w, y - hoch * 0.14], [x + w * 0.72, y + 0.5], [x - w * 0.74, y + 0.5], [x - w, y - hoch * 0.16], [x - w * 0.84, y - hoch * 0.54]], true, 6), { f: fleckig(t, s, 9), rund: w * 0.7, ao: 0.55, aoR: 4, win: 1.5 });
  for (const q of [-0.5, -0.1, 0.4]) h.wulst(glied([[X + q * w * 0.4, o + hoch * 0.08, 0.6], [x + q * w * 1.1, y - hoch * 0.5, 1.2], [x + q * w * 1.4, y - hoch * 0.24, 0.4]]), -0.9, 1.3, -0.35);
  h.strich([[X - w * 0.26, o + hoch * 0.04, 1.1], [X + w * 0.28, o + hoch * 0.03, 1.1]], SEIL_D, { ao: 0.5, aoR: 1.4 });
}

/** Gestapelte Stämme mit den Köpfen nach vorn, in Lagen; `n` Stämme unten. */
export function holzstoss(h: Haus, x: number, y: number, n: number, lagen: number, r: number, s: number, t: Ton = HOLZ): void {
  const z = zufall(s), b = (n - 1) * r * 1.9;
  h.form(kurve([[x - b / 2 - r * 0.6, y, 1], [x - b / 2 + (lagen - 1) * r * 0.7, y - lagen * r * 1.55, 1], [x + b / 2 - (lagen - 1) * r * 0.7, y - lagen * r * 1.55, 1], [x + b / 2 + r * 0.6, y, 1]], true, 3), { f: [0.07, 0.05, 0.04], rund: 4, lk: 0.3, ao: 0.5, aoR: 4 });
  for (let l = 0; l < lagen; l++) for (let i = 0; i < n - l; i++) {
    const X = x - b / 2 + l * r * 0.95 + i * r * 1.9 + (z() - 0.5) * 1.4, q = r * (0.86 + z() * 0.22);
    stirn(h, X, y - r - l * r * 1.66, q, s + l * 11 + i, t);
  }
}

/** Eimer mit Henkel und Reif. */
export function eimer(h: Haus, x: number, y: number, b: number, s: number, inhalt?: [number, number, number]): void {
  const w = b / 2, hoch = b * 0.95;
  h.strich([[x - w, y - hoch, 0.8], [x - w * 0.6, y - hoch * 1.7, 0.8], [x + w * 0.6, y - hoch * 1.7, 0.8], [x + w, y - hoch, 0.8]], stimme(EISEN, 0));
  h.form(kurve([[x - w * 0.76, y, 1], [x - w, y - hoch, 1], [x + w, y - hoch, 1], [x + w * 0.76, y, 1]], true, 3), { f: maser(s), rund: w * 0.7, ao: 0.5, aoR: 3 });
  for (const v of [0.22, 0.78]) h.strich([[x - w * (0.78 + 0.2 * v), y - hoch * v, 1], [x, y - hoch * v + 1, 1.1], [x + w * (0.78 + 0.2 * v), y - hoch * v, 1]], stimme(EISEN, 0.1), { glanz: 0.4 });
  h.form(kurve([[x - w, y - hoch], [x, y - hoch - 1.8], [x + w, y - hoch], [x, y - hoch + 1.7]], true, 5), { f: inhalt ?? [0.09, 0.07, 0.06], rund: 1, ao: 0, glanz: inhalt ? 0.6 : 0 });
}

/** Seilrolle, liegend oder am Haken. */
export function seilrolle(h: Haus, x: number, y: number, r: number, s: number): void {
  const z = zufall(s);
  for (let i = 0; i < 4; i++) {
    const q = r * (1 - i * 0.16), p: Gl[] = Array.from({ length: 9 }, (_v, k) => [x + Math.cos(k * 0.785) * q + z() * 0.6, y + Math.sin(k * 0.785) * q * 0.95, 1.1]);
    h.strich(p, mix3(SEIL, SEIL_D, z() * 0.8), { ao: 0.4, aoR: 1.2 });
  }
}

/** Sägespäne, Kiesel oder Stroh am Fuß eines Baus. */
export function streu(h: Haus, x0: number, x1: number, n: number, s: number, t: Ton): void {
  const z = zufall(s);
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * z(), y = 1 + z() * 4, l = 1.4 + z() * 2.4, w = (z() - 0.5) * 1.2;
    h.strich([[x, y, 0.9], [x + l, y + w, 0.7]], stimme(t, z() * 1.6 - 0.6), { ao: 0.3, aoR: 1 });
  }
}

/** Metall mit weichem Schimmer, für Werkzeug und Kessel. */
export const metall = (t: Ton, s: number) => (x: number, y: number) => stimme(t, (fbm(x / 9, y / 8, 2, s) - 0.5) * 1.5);
