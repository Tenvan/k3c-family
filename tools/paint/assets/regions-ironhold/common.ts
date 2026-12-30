// Gegenden des Eisenstollens (B-1393): Zielgruppe und Bauteile aus Eisen; der Aufbau der Panoramen steht in `shared/region/panorama.ts`.
import type { Relief } from '../cave/relief';
import { form, stuecke, type Form } from '../shared/region/panorama';
import { kasten } from '../shared/region/shapes';

export * from '../shared/region/panorama';
export const gegend = stuecke('gegend-eisen');

/** Glattes Blech und grobes Mauerwerk. */
export const BLECH: Partial<Form> = { rund: 9, amp: 2, sx: 40, sy: 8, fac: 0.1, k: 1 };
export const MAUER: Partial<Form> = { rund: 12, amp: 6, sx: 16, sy: 7, fac: 0.5, k: 1 };

/** Träger oder Rohr zwischen zwei Punkten; `rund` wölbt ihn zum Rohr. */
export function traeger(R: Relief, x0: number, y0: number, x1: number, y1: number, dick: number, z = 10, rund = 3): void {
  const l = Math.hypot(x1 - x0, y1 - y0) / 2, c = (x1 - x0) / 2 / l, s = (y1 - y0) / 2 / l;
  form(R, { ...BLECH, rund, x: (x0 + x1) / 2, y: (y0 + y1) / 2, b: Math.abs(x1 - x0) / 2 + dick, h: Math.abs(y1 - y0) / 2 + dick, z, seed: Math.round(x0 + y1), d: (u, v) => kasten(l, dick / 2)(u * c + v * s, v * c - u * s) });
}

/** Rohr mit Flanschen. */
export function rohr(R: Relief, x0: number, y0: number, x1: number, y1: number, dick: number, z = 10): void {
  traeger(R, x0, y0, x1, y1, dick, z, dick * 0.3);
  const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / (dick * 4)));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, dx = ((x1 - x0) / l) * dick * 0.13, dy = ((y1 - y0) / l) * dick * 0.13;
    const nx = ((y1 - y0) / l) * dick * 0.62, ny = ((x0 - x1) / l) * dick * 0.62;
    form(R, { ...BLECH, rund: 4, x, y, b: dick, h: dick, z: z + dick * 0.12, d: (u, v) => Math.min(dick * 0.62 - Math.abs((u * nx + v * ny) / (dick * 0.62)), dick * 0.13 - Math.abs((u * dx + v * dy) / (dick * 0.13))) });
  }
}

/** Kette aus abwechselnd liegenden und stehenden Gliedern. */
export function kette(R: Relief, x: number, y0: number, y1: number, g: number, z = 10): void {
  for (let i = 0, y = y0; y < y1; i++, y += g * 1.5) {
    const quer = i % 2;
    form(R, { ...BLECH, rund: 3, x, y: y + g, b: g, h: g * 1.2, z, d: (u, v) => (quer ? g * 0.2 - Math.abs(u) + Math.min(0, g - Math.abs(v)) : g * 0.2 - Math.abs(Math.hypot(u / 0.62, v) - g * 0.82) * 0.8) });
  }
}
