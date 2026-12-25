// Was der Koloss zerschlagen hat: geborstene Säule, liegende Trommeln, Tropfsteine, das Gerippe eines Riesentiers und die Stücke ganz vorn.
import { glied, hash2, kurve, zufall, type Ebenen } from '../../core';
import { kluft } from '../bossground/cracks';
import { hirsch, knochen, kopf, rippe, roehre, stier } from '../bossground/skulls';
import { Bau } from '../shared/build/sheet';
import { brocken } from '../things/rock';
import { bart, bruch, kalk, stumpf, zapfen } from './karst';

/** Schutt am Fuß eines Stücks. */
function schutt(b: Bau, x0: number, x1: number, n: number, g: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const s = g * (0.35 + r() * 0.9);
    brocken(b, { x: x0 + r() * (x1 - x0), y: 5 + r() * 5, b: s * 1.4, h: s, n: 10, seed: seed + i, f: i % 3 ? kalk(seed + i, 0.4) : bruch(seed + i) });
  }
}

export function saeule(): Ebenen {
  const b = new Bau(270, 480, 16);
  zapfen(b, { x: -82, y: 6, l: 150, b: 26, auf: true, seed: 11, neig: -6 });
  stumpf(b, 4, 8, 372, 56, 7, 12);
  bart(b, -26, -346, 60, 58, 22, 3);
  bart(b, 44, -362, 40, 80, 18, 4);
  zapfen(b, { x: 76, y: 8, l: 104, b: 22, auf: true, seed: 12, neig: 5 });
  schutt(b, -116, 118, 13, 26, 41);
  return b.fertig();
}

/** Zwei umgestürzte Säulentrommeln, vorn die Bruchfläche mit Ringen wie bei einem Baum. */
export function truemmer(): Ebenen {
  const b = new Bau(400, 190, 16);
  const trommel = (x: number, y: number, l: number, w: number, dreh: number, seed: number) => {
    const c = Math.cos(dreh) * l, s = Math.sin(dreh) * l;
    b.form(glied([[x, y, w], [x + c * 0.5, y + s * 0.5, w * 1.05], [x + c, y + s, w * 0.96]]), { f: (X, Y) => kalk(seed, 0.75)(Y * 1.1, X), rund: w * 0.6, ao: 0.6, aoR: 14, win: dreh });
    for (let i = 0; i < 9; i++) b.wulst(glied([[x, y - w * 0.88 + i * w * 0.22, 2], [x + c * 0.5, y + s * 0.5 - w * 0.92 + i * w * 0.23, 2.4], [x + c, y + s - w * 0.84 + i * w * 0.21, 1.6]]), i % 2 ? 1 : -1.1, 4, i % 2 ? 0.1 : -0.26);
    b.dunkle(kurve([[x, y + w * 0.4], [x + c, y + s + w * 0.4], [x + c, y + s + w * 1.2], [x, y + w * 1.2]]), 0.5, 12);
    kluft(b, { x: x + c * 0.35, y: y + s * 0.35 - w, w: 1.2, l: w * 1.6, d: 4.4, seed, ast: 3 });
    kluft(b, { x: x + c * 0.75, y: y + s * 0.75 - w, w: 1.9, l: w * 1.3, d: 3.6, seed: seed + 3 });
    const ring = (k: number) => kurve(Array.from({ length: 12 }, (_v, i): [number, number] => [x + Math.cos(i * 0.5236) * w * 0.46 * k, y + Math.sin(i * 0.5236) * w * 0.98 * k * (1 + (hash2(i, seed) - 0.5) * 0.1)]));
    b.form(ring(1), { f: bruch(seed), rund: 5, ao: 0.5, aoR: 5 }).neige(-0.4, 0);
    for (const k of [0.74, 0.5, 0.26]) b.wulst(ring(k), k > 0.6 ? -0.5 : 0.5, 3, k > 0.6 ? -0.12 : 0.06);
  };
  trommel(-52, -56, 150, 54, -0.1, 21);
  for (const [x, h, w, i] of [[112, 118, 62, 1], [146, 74, 58, 2], [98, 54, 52, 3], [172, 40, 44, 4]]) brocken(b, { x, y: 7, b: w, h, n: 16, seed: 770 + i, f: i % 2 ? bruch(i) : kalk(i, 0.7) });
  bart(b, 10, -106, 100, 30, 26, 6);
  trommel(-128, -34, 60, 37, 0.06, 24);
  schutt(b, -184, 186, 16, 24, 57);
  return b.fertig();
}

export function tropfsteine(): Ebenen {
  const b = new Bau(260, 330, 14);
  for (const [x, l, w, s] of [[-34, 292, 34, 1], [40, 208, 29, 2], [-86, 168, 26, 3], [88, 122, 23, 4], [4, 140, 25, 5], [-56, 88, 19, 6], [60, 74, 17, 7], [-108, 60, 14, 8]]) zapfen(b, { x, y: 7, l, b: w, auf: true, seed: 90 + s, neig: (hash2(s, 2) - 0.5) * 14 });
  schutt(b, -112, 112, 9, 17, 73);
  return b.fertig();
}

/** Riesiges Gerippe: Rückgrat, sechs Rippenpaare, davor ein Berg aus Schädeln und Knochen. */
export function gerippe(): Ebenen {
  const b = new Bau(420, 260, 16), r = zufall(5);
  for (let i = 0; i < 6; i++) rippe(b, -132 + i * 48, 4, 150 + 62 * Math.sin((i + 0.8) * 0.55), 1, 8.4, 30 + i, 0.5);
  b.form(glied([[-168, -34, 9], [-96, -58, 12], [0, -70, 13], [96, -54, 11], [170, -14, 6]]), { f: knochen(12, 0.8), rund: 8, ao: 0.6, aoR: 7 });
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = -160 + t * 320, y = -36 - Math.sin(t * Math.PI * 0.94) * 34 + (t > 0.7 ? (t - 0.7) * 52 : 0);
    b.form(kurve([[x - 7, y + 9], [x - 5, y - 9], [x + 1, y - 25 - hash2(i, 3) * 7, 1], [x + 7, y - 8], [x + 8, y + 9]]), { f: knochen(60 + i, 0.5), rund: 5, ao: 0.5, aoR: 4 });
  }
  for (let i = 0; i < 6; i++) rippe(b, -112 + i * 47, 10, 132 + 58 * Math.sin((i + 0.8) * 0.55), -1, 9, 44 + i, 0.35);
  for (let i = 0; i < 22; i++) {
    const x = -90 + r() * 190, y = 6 - r() * 26, w = (r() - 0.5) * 1.6, l = 26 + r() * 34;
    roehre(b, [x, y], [x + Math.cos(w) * l, y + Math.sin(w) * l * 0.5], 3 + r() * 1.7, 100 + i, 0.35);
  }
  for (const [x, y, s, w, i] of [[-44, -22, 0.95, -0.2, 1], [22, -30, 1.1, 0.15, 2], [68, -14, 0.8, 0.5, 3], [-84, -10, 0.72, -0.5, 4], [-8, -6, 0.85, 0.05, 5]]) kopf(b, { x, y, s, w, seed: 130 + i, moos: 0.4 }, i % 2 === 0);
  stier(b, { x: 118, y: -26, s: 1.05, w: 0.35, seed: 9, moos: 0.6 });
  return b.fertig();
}

/** Niedrige Stücke vor den Figuren: Zapfenstümpfe, Schädel, Steine. */
export function vorn(): Ebenen {
  const b = new Bau(270, 66, 14);
  schutt(b, -122, 122, 12, 20, 91);
  for (const [x, l, w, s] of [[-88, 52, 13, 1], [-64, 34, 10, 2], [96, 44, 12, 3], [74, 26, 8, 4]]) zapfen(b, { x, y: 9, l, b: w, auf: true, seed: 160 + s });
  hirsch(b, { x: 8, y: -12, s: 0.62, w: 1.2, seed: 5, moos: 0.6 }, 0.55);
  roehre(b, [-34, 6], [-4, 10], 3, 8, 0.5);
  return b.fertig();
}
