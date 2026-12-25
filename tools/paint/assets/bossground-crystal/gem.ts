// Edelsteine des Herzplatzes: Farben, Kristalle mit eigenem Licht und kleine Büschel.
import { glied, hash2, klemme, mix, type RGB } from '../../core';
import { kristall, toene, type Edelstein, type Kristall, type Toene } from '../depths/common';
import type { Bau } from '../shared/build/sheet';

export const EIS: Edelstein = { toene: toene('#2b7ba3', '#0f3355', '#c4f3fb'), licht: [0.26, 0.78, 1] };
export const TIEF: Edelstein = { toene: toene('#2a4f94', '#101d4a', '#a5c8f5'), licht: [0.3, 0.52, 1] };
export const VIOLETT: Edelstein = { toene: toene('#6650b4', '#241c5c', '#dccdff'), licht: [0.62, 0.42, 1] };
export const FELS: Toene = toene('#3d4d72', '#182039', '#7d94bd');
/** Licht des Herzens. */
export const ROSA: RGB = [1, 0.3, 0.62];

/** Kristall mit Licht im Innern: `k` = Stärke, `hoch` = Lage des hellsten Punkts (0 Fuß, 1 Spitze). */
export function edel(b: Bau, q: Kristall, e: Edelstein, k = 0.5, hoch = 0.3): void {
  const [x, y, l, br, w] = q, c = Math.cos(w), s = Math.sin(w);
  kristall(b, q, e);
  if (k <= 0) return;
  b.form(glied([[x + s * br * 0.6, y - c * br * 0.6, br * 0.42], [x + s * l * 0.5, y - c * l * 0.5, br * 0.4], [x + s * l * 0.92, y - c * l * 0.92, br * 0.08]], 5), { f: e.toene[2], a: 0.1, nur: true, rund: 0, ao: 0 });
  b.leuchte((X, Y) => {
    const u = ((X - x) * c + (Y - y) * s) / (br * 0.42), v = ((X - x) * s - (Y - y) * c) / l, a = k * klemme(1 - Math.abs(u)) ** 1.3 * Math.exp(-(((v - hoch) / 0.36) ** 2));
    return [e.licht[0] * a, e.licht[1] * a, e.licht[2] * a];
  });
}

/** Büschel: große in der Mitte, kleine außen und vorn. */
export function bueschel(b: Bau, x: number, y: number, breit: number, hoch: number, n: number, seed: number, arten: readonly Edelstein[], k = 0.5): void {
  const L = Array.from({ length: n }, (_v, i) => { const u = mix(-1, 1, (i + 0.5) / n) + (hash2(i, seed) - 0.5) * 0.24, h = hoch * (1 - Math.abs(u) ** 1.5 * 0.68) * (0.62 + 0.5 * hash2(i, seed + 1)); return { u, h, i }; }).sort((p, q) => q.h - p.h);
  for (const q of L) edel(b, [x + q.u * breit * 0.5, y - 3 + 6 * (1 - q.h / hoch), q.h, q.h * (0.17 + 0.07 * hash2(q.i, seed + 2)) + 4, q.u * 0.62 + (hash2(q.i, seed + 3) - 0.5) * 0.16, seed + q.i * 3], arten[q.i % arten.length], k);
}
