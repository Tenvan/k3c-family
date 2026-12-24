// Geröll und Erz: einzelne Brocken mit Bruchflächen, Schutt am Fuß der Pfosten, Halden und beladene Loren.
import { fbm, hash2, klemme, reihe, zufall, type RGB, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { familie, FELS, KUPFER, PATINA } from './common';

/** Brocken mit Mitte (x, y) und Halbmesser g; `erz` glänzt kupfern, manchmal mit Grünspan. */
export function brocken(b: Bau, x: number, y: number, g: number, seed: number, erz = false, lk = 1): void {
  const n = 6 + Math.floor(hash2(seed, 1) * 3), sp = hash2(seed, 5), gruen = erz && hash2(seed, 6) < 0.3;
  const p = Array.from({ length: n }, (_v, i): [number, number] => {
    const a = (i / n) * 6.2832 + hash2(seed, 2) * 6, R = g * (0.74 + 0.42 * hash2(seed, 10 + i));
    return [x + Math.cos(a) * R * 1.12, y + Math.sin(a) * R * 0.84];
  });
  const farbe = (X: number, Y: number): RGB => {
    const t = 0.36 + (fbm(X / (g * 0.5), Y / (g * 0.5), 3, seed) - 0.5) * 0.8 + (sp - 0.5) * 0.3;
    return gruen && fbm(X / 5, Y / 5, 2, seed + 3) > 0.5 ? reihe(PATINA, t) : reihe(erz ? KUPFER : FELS, t);
  };
  b.form(p, { f: farbe, rund: g * 0.3, ao: 0.5, aoR: Math.max(3, g * 0.5), glanz: erz ? 0.8 : 0.1, win: sp * 3, lk });
  // Bruchflächen: je Sektor eine eigene Neigung
  b.jeder((i, a, X, Y) => {
    if (a < 0.4) return;
    const w = Math.floor((Math.atan2(Y - y - g * 0.1, X - x) + 3.2) * 1.1 + sp * 5);
    b.nx[i] = klemme(b.nx[i] * 0.7 + (hash2(w, seed, 3) - 0.5) * 0.9, -0.95, 0.95);
    b.ny[i] = klemme(b.ny[i] * 0.7 + (hash2(w, seed, 4) - 0.55) * 0.9, -0.95, 0.95);
  });
}

/** Schutt um einen Fuß: außen kleine Steine, innen größere. */
export function rubble(b: Bau, x: number, breit: number, zahl: number, seed: number): void {
  const r = zufall(seed), L = Array.from({ length: zahl }, (_v, i) => ({ u: (r() + r() - 1) * breit, y: 8 - r() * 12, g: 2.5 + r() ** 2 * 8, i })).sort((p, q) => p.y - q.y);
  for (const q of L) brocken(b, x + q.u, q.y - q.g * 0.3, q.g * (1.2 - 0.6 * Math.abs(q.u / breit)), seed + q.i, hash2(seed, q.i) < 0.12, 0.8);
}

/** Halde: Haufen aus Brocken, hinten hoch, vorn klein. */
export function halde(b: Bau, x: number, y: number, breit: number, hoch: number, zahl: number, g: number, seed: number, erz: number): void {
  const r = zufall(seed), L = Array.from({ length: zahl }, (_v, i) => {
    const u = r() + r() - 1;
    return { x: x + u * breit, y: y - hoch * (1 - Math.abs(u) ** 1.3) * Math.sqrt(r()) + 1, g: g * (0.45 + r() * 0.9), i };
  }).sort((p, q) => p.y - q.y);
  for (const q of L) brocken(b, q.x, q.y - q.g * 0.3, q.g, seed + q.i, hash2(q.i, seed) < erz);
}

const HALDEN = [{ w: 210, h: 58, n: 120, g: 10, seed: 610, erz: 0.75 }, { w: 170, h: 40, n: 90, g: 9, seed: 640, erz: 0.15 }, { w: 120, h: 34, n: 60, g: 8, seed: 670, erz: 0.9 }] as const;
export const halden: Stueck[] = familie('halde', HALDEN, (q) => {
  const b = new Bau(q.w + 40, q.h + 24, 14);
  halde(b, 0, 6, q.w / 2, q.h, q.n, q.g, q.seed, q.erz);
  return b.fertig();
});
