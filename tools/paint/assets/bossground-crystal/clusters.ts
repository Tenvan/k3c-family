// Umgebung des Herzens: schräge Riesenkristalle, eine aufgeschlagene Druse, Büschel am Rand und ganz vorn.
import { fbm, hash2, hex, klemme, kurve, mix, mix3, type Ebenen, type Pt } from '../../core';
import { haufen, type Klotz } from '../depths/common';
import { Bau } from '../shared/build/sheet';
import { bueschel, edel, EIS, FELS, TIEF, VIOLETT } from './gem';

/** Drei Riesen, die sich zum Herzen neigen, dazwischen kleinere. */
export function riesen(): Ebenen {
  const b = new Bau(430, 500, 18);
  edel(b, [-88, 6, 350, 74, -0.16, 1], TIEF, 0.45, 0.25);
  edel(b, [10, 6, 470, 92, 0.13, 2], EIS, 0.5, 0.22);
  edel(b, [104, 6, 330, 66, 0.4, 3], VIOLETT, 0.5, 0.25);
  edel(b, [-124, 8, 214, 48, -0.46, 4], EIS, 0.55, 0.3);
  edel(b, [58, 8, 236, 50, 0.24, 5], TIEF, 0.5, 0.3);
  edel(b, [-34, 8, 192, 44, -0.1, 6], VIOLETT, 0.55, 0.3);
  haufen(b, [[-110, 10, 120, 54, 16, 21], [98, 10, 130, 60, 16, 22], [0, 11, 120, 44, 16, 23]] as Klotz[], FELS);
  bueschel(b, -58, 9, 110, 82, 7, 40, [EIS, VIOLETT], 0.65);
  bueschel(b, 142, 9, 92, 70, 6, 60, [EIS, TIEF], 0.65);
  return b.fertig();
}

/** Aufgeschlagene Druse: raue Schale, Bänder aus Achat, innen ein Rasen violetter Spitzen. */
export function geode(): Ebenen {
  const b = new Bau(330, 230, 16);
  const oval = (k: number, seed: number): Pt[] => Array.from({ length: 16 }, (_v, i): Pt => { const a = (i / 16) * 6.2832, r = 1 + (hash2(i, seed) - 0.5) * 0.12; return [-10 + Math.cos(a) * 112 * k * r, -96 + Math.sin(a) * 98 * k * r]; });
  b.form(kurve(oval(1.08, 1)), { f: (x, y) => mix3(FELS[1], FELS[2], klemme(fbm(x / 12, y / 12, 4, 3) * 1.6 - 0.5)), rund: 26, ao: 0.7, aoR: 16 });
  for (const [i, f] of ['#8f9fc8', '#3f4c86', '#c6cff0', '#6a55b0', '#e8defc'].entries()) b.form(kurve(oval(0.92 - i * 0.045, 2)), { f: hex(f), rund: 2.5, flach: -0.2, ao: 0.3, aoR: 4, glanz: 0.6 });
  b.form(kurve(oval(0.7, 2)), { f: hex('#1d1546'), rund: 12, flach: -0.7, ao: 0.4 }).leuchte((x, y) => { const k = 0.4 * klemme(1.1 - Math.hypot((x + 10) / 80, (y + 96) / 70)); return [0.55 * k, 0.3 * k, k]; });
  const L = Array.from({ length: 64 }, (_v, i) => { const a = hash2(i, 12) * 6.2832, r = 0.62 + 0.42 * hash2(i, 13); return { a, r, i }; }).sort((p, q) => q.r - p.r);
  for (const q of L) edel(b, [-10 + Math.cos(q.a) * q.r * 74, -96 + Math.sin(q.a) * q.r * 64, 24 + 22 * hash2(q.i, 14), 10 + 6 * hash2(q.i, 15), Math.atan2(-Math.cos(q.a), Math.sin(q.a)) + (hash2(q.i, 16) - 0.5) * 0.3, 400 + q.i], q.i % 4 ? VIOLETT : EIS, 0.7, 0.7);
  bueschel(b, 110, 8, 90, 84, 6, 80, [VIOLETT, EIS], 0.6);
  haufen(b, [[-120, 9, 74, 40, 14, 91], [18, 10, 110, 34, 14, 92], [-46, 10, 70, 26, 12, 93]] as Klotz[], FELS);
  return b.fertig();
}

export function rand(): Ebenen {
  const b = new Bau(300, 210, 16);
  bueschel(b, -20, 6, 210, 190, 10, 500, [EIS, TIEF, VIOLETT], 0.55);
  haufen(b, [[-84, 10, 86, 40, 14, 521], [70, 10, 96, 42, 14, 522], [0, 11, 70, 26, 12, 523]] as Klotz[], FELS);
  bueschel(b, 64, 10, 90, 60, 6, 540, [EIS, VIOLETT], 0.7);
  return b.fertig();
}

export function vorn(): Ebenen {
  const b = new Bau(280, 72, 14);
  for (const [i, x] of [-104, -42, 30, 96].entries()) bueschel(b, x, 9, 50 + 12 * hash2(i, 1), mix(34, 58, hash2(i, 2)), 5, 600 + i * 20, i % 2 ? [EIS, VIOLETT] : [EIS, TIEF], 0.7);
  haufen(b, [[-72, 12, 60, 20, 12, 641], [2, 12, 70, 20, 12, 642], [70, 12, 56, 18, 12, 643]] as Klotz[], FELS);
  return b.fertig();
}
