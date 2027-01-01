// Gegenden der Mine (B-1393): Zielgruppe und Bausteine aus Balken; der Aufbau der Panoramen steht in `shared/region/panorama.ts`.
import type { Relief } from '../cave/relief';
import { form, stuecke, type Form } from '../shared/region/panorama';
import { kasten } from '../shared/region/shapes';

export * from '../shared/region/panorama';
export const gegend = stuecke('gegend-mine');

/** Glattes Bauteil: kaum Unruhe, klare Kanten. */
export const GLATT: Partial<Form> = { rund: 4, amp: 2, sx: 30, sy: 6, fac: 0.15, k: 1 };

/** Balken zwischen zwei Punkten. */
export function balken(R: Relief, x0: number, y0: number, x1: number, y1: number, dick: number, z = 10): void {
  const l = Math.hypot(x1 - x0, y1 - y0) / 2, c = (x1 - x0) / 2 / l, s = (y1 - y0) / 2 / l;
  form(R, { ...GLATT, x: (x0 + x1) / 2, y: (y0 + y1) / 2, b: Math.abs(x1 - x0) / 2 + dick, h: Math.abs(y1 - y0) / 2 + dick, z, seed: Math.round(x0 + y1), d: (u, v) => kasten(l, dick / 2)(u * c + v * s, v * c - u * s) });
}

/** Fachwerkturm: zwei Stiele, je Geschoss Riegel und Kreuz. */
export function turm(R: Relief, x: number, fuss: number, oben: number, unten: number, spitze: number, dick: number, z = 10): void {
  const n = Math.max(2, Math.round((fuss - oben) / (unten + spitze))), h = (fuss - oben) / n, b = (y: number) => spitze + ((unten - spitze) * (y - oben)) / (fuss - oben);
  balken(R, x - unten, fuss, x - spitze, oben, dick, z);
  balken(R, x + unten, fuss, x + spitze, oben, dick, z);
  for (let i = 0; i < n; i++) {
    const y = oben + i * h, a = b(y), c = b(y + h);
    balken(R, x - a - dick, y, x + a + dick, y, dick * 0.9, z + 1);
    balken(R, x - a, y, x + c, y + h, dick * 0.6, z - 1);
    balken(R, x + a, y, x - c, y + h, dick * 0.6, z - 1);
  }
}
