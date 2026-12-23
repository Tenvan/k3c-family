// Kristalle der fünften Stufe: spitze Prismen mit drei Flächen, hellen Graten und eigenem Licht im Glutbild.
// `kristall` malt ein Prisma, `druse` ein ganzes Nest am Fuß einer Mauer; `k` regelt die Stärke des Leuchtens.
import { glied, mix3, zufall, type RGB } from '../../../core';
import { KRISTALL, KRISTALLLICHT, stimme } from './materials';
import type { Bau } from './sheet';

export interface Kristall { x: number; y: number; h: number; b: number; seed: number; neig?: number; k?: number }

export function kristall(b: Bau, o: Kristall): void {
  const { x, y, h, b: w } = o, r = zufall(o.seed * 7 + 3), n = o.neig ?? 0, k = o.k ?? 1, sp = 0.62 + r() * 0.16, g1 = -0.35 + r() * 0.3, g2 = g1 + 0.62 + r() * 0.2;
  const ort = (u: number, v: number): [number, number] => [x + n * h * v + u * w * (0.72 + 0.28 * Math.min(1, v / sp)), y - h * v], spitze: [number, number] = [x + n * h + (g1 + g2) * w * 0.3, y - h];
  const licht = (staerke: number) => (_X: number, Y: number): RGB => { const v = (y - Y) / h, s = k * staerke * (0.35 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.8))); return [KRISTALLLICHT[0] * s, KRISTALLLICHT[1] * s, KRISTALLLICHT[2] * s]; };
  const flaechen: [number, number, number, number, number][] = [[-1, g1, -0.2, 0.24, -0.55], [g1, g2, 0.4, 0.4, 0], [g2, 1, -0.7, 0.13, 0.6]];
  for (const [a, e, ton, glut, nx] of flaechen) {
    const f = (_X: number, Y: number) => mix3(stimme(KRISTALL, ton), KRISTALL.d, 0.45 * (1 - (y - Y) / h));
    b.form([ort(a, 0), ort(a, sp), spitze, ort(e, sp), ort(e, 0)], { f, rund: 1, glanz: 0.8, ao: a === -1 ? 0.4 : 0, aoR: 2, win: 1.5 - n }).neige(nx, -0.12).leuchte(licht(glut));
  }
  for (const u of [g1, g2]) {
    const [ax, ay] = ort(u, 0.05), [mx, my] = ort(u, sp);
    b.form(glied([[ax, ay, 0.4], [mx, my, 0.55], [...spitze, 0.3]], 4), { f: KRISTALL.h, rund: 0.8, ao: 0, glanz: 0.9 }).leuchte(licht(0.95));
  }
}

/** Nest aus Kristallen am Boden oder auf einem Sims, die mittleren am höchsten. */
export function druse(b: Bau, x: number, y: number, breit: number, hoch: number, n: number, seed: number, k = 1): void {
  const r = zufall(seed), l = Array.from({ length: n }, (_v, i) => ({ u: ((i + 0.5) / n) * 2 - 1 + (r() - 0.5) * 0.2, z: r() })).sort((p, q) => q.z - p.z);
  for (const { u, z } of l) kristall(b, { x: x + u * breit, y: y + 2 * (1 - z), h: hoch * (1 - 0.62 * Math.abs(u)) * (0.75 + 0.35 * r()), b: hoch * 0.085 * (0.8 + 0.5 * r()), neig: u * 0.42, seed: seed + Math.round(z * 90), k });
}
