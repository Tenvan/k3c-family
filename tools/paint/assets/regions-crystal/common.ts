// Gegenden der Kristallhöhle (B-1393): Zielgruppe und Kristallformen; der Aufbau der Panoramen steht in `shared/region/panorama.ts`.
import type { Relief } from '../cave/relief';
import { form, stuecke } from '../shared/region/panorama';

export * from '../shared/region/panorama';
export const gegend = stuecke('gegend-kristall');

/** Säulenkristall mit Spitze: vom Fuß zur Spitze, drei ebene Flächen, die mittlere steht vor. */
export function kristall(R: Relief, x0: number, y0: number, x1: number, y1: number, b: number, z: number, seed: number, spitz = 1.7): void {
  const l = Math.hypot(x1 - x0, y1 - y0), c = (x1 - x0) / l, s = (y1 - y0) / l, um = b * 1.2;
  const lage = (u: number, v: number) => ({ laengs: u * c + v * s + l / 2, quer: v * c - u * s });
  const mitte = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, b: Math.abs(x1 - x0) / 2 + um, h: Math.abs(y1 - y0) / 2 + um };
  const rand = (q: number, a: number, w: number, versatz: number) => Math.min(w - Math.abs(q - versatz), (l - a) / spitz - Math.abs(q - versatz) * (w / b) * 0.9, a + b);
  form(R, { ...mitte, rund: b * 0.3, amp: 1.5, sx: 80, sy: 80, fac: 0.05, z, k: 1, seed, d: (u, v) => { const g = lage(u, v); return rand(g.quer, g.laengs, b, 0); } });
  form(R, { ...mitte, rund: 2, amp: 1, sx: 80, sy: 80, fac: 0.05, z: z + b * 0.22, k: 1, seed: seed + 1, d: (u, v) => { const g = lage(u, v); return Math.min(rand(g.quer, g.laengs, b * 0.46, -b * 0.16), (l - g.laengs) / spitz - b * 0.16); } });
}
