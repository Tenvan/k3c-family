// Zackige Risse, die sich verzweigen: dunkle Kluft mit heller Bruchkante, auf Wunsch mit Licht darin.
import { hash2, type RGB } from '../../core';
import type { Bau } from '../shared/build/sheet';

/** Beginn, Richtung (0 = nach rechts, π/2 = nach unten), Länge, halbe Breite am Anfang; `licht` leuchtet im Riss. */
export interface Kluft { x: number; y: number; w: number; l: number; d: number; seed: number; licht?: RGB; ast?: number }

export function kluft(b: Bau, q: Kluft): void {
  const alt = b.letzte, n = Math.max(3, Math.round(q.l / 11)), m: [number, number, number][] = [[q.x, q.y, q.d]];
  for (let i = 1; i <= n; i++) {
    const [x, y] = m[i - 1], w = q.w + (hash2(i, q.seed) - 0.5) * 2.1, s = (q.l / n) * (0.6 + 0.8 * hash2(i, q.seed + 1));
    m.push([x + Math.cos(w) * s, y + Math.sin(w) * s, q.d * (1 - i / n) * (0.6 + 0.8 * hash2(i, q.seed + 2)) + 0.25]);
  }
  const seite = (e: number, k: number, dx: number, dy: number): [number, number][] => m.map(([x, y, d]) => [x - Math.sin(q.w) * e * d * k + dx, y + Math.cos(q.w) * e * d * k + dy]);
  const zug = (k: number, dx = 0, dy = 0) => [...seite(1, k, dx, dy), ...seite(-1, k, dx, dy).reverse()];
  b.form(zug(1.5, 0.7, 1), { f: [0.72, 0.72, 0.66], a: 0.38, nur: true, rund: 1, ao: 0 });
  b.form(zug(1), { f: [0.06, 0.065, 0.075], nur: true, lk: 0.2, rund: 1.5, flach: -0.6, ao: 0.25, aoR: q.d * 1.6 });
  if (q.licht) b.leuchte(q.licht);
  const ast = q.ast ?? 2;
  for (let i = 0; i < ast; i++) {
    const [x, y, d] = m[Math.min(n - 1, 1 + Math.floor(hash2(i, q.seed + 3) * (n - 1)))], v = i % 2 ? 1 : -1;
    kluft(b, { x, y, w: q.w + v * (0.7 + 0.5 * hash2(i, q.seed + 4)), l: q.l * (0.28 + 0.2 * hash2(i, q.seed + 5)), d: d * 0.65, seed: q.seed + 17 * (i + 1), licht: q.licht, ast: ast > 2 ? 1 : 0 });
  }
  b.letzte = alt;
}
