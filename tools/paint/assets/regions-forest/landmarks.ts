// Wahrzeichen im Wald (B-1394): Wurzelbogen, hohler Baumriese, verfallener Wachturm, Turm aus Findlingen.
import { fbm, glatt } from '../../core';
import { fugen, geroell, rau, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { bogen, kasten, oval, trapez, type Umriss } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-wald');

/** Dicker Ast oder Wurzel von (x0, y0) nach (x1, y1), in der Mitte um `biegt` nach oben gewölbt. */
export function wurzel(x0: number, y0: number, x1: number, y1: number, d0: number, d1: number, biegt: number, seed: number, z = 0): Teil {
  const b = Math.abs(x1 - x0) / 2 + d0 + 12, x = (x0 + x1) / 2, y = (y0 + y1) / 2 - biegt / 2, h = Math.abs(y1 - y0) / 2 + Math.abs(biegt) / 2 + d0 + 12;
  const P = Array.from({ length: 25 }, (_v, i) => { const t = i / 24; return [x0 + (x1 - x0) * t - x, y0 + (y1 - y0) * t - biegt * 4 * t * (1 - t) - y + Math.sin(t * 9 + seed) * 5, d0 + (d1 - d0) * t] as const; });
  return { x, y, b, h, z, seed, rund: Math.min(d0, 26), amp: 11, sx: 40, sy: 9, fac: 0.15, d: (u, v) => {
    let best = -99;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay, ad] = P[i - 1], [bx, by] = P[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.max(best, ad - Math.hypot(u - ax - dx * t, v - ay - dy * t));
    }
    return best;
  } };
}

const BOGEN: Wahrzeichen[] = [
  { weit: 250, hoch: 330, seed: 5701, moos: 0.75, teile: [
    wurzel(-190, 0, 176, 0, 40, 30, 260, 1), wurzel(-150, 0, 130, -30, 15, 11, 246, 8, 16), wurzel(-215, 0, 60, -190, 26, 13, 90, 2, 10), wurzel(212, 0, -30, -205, 24, 12, 84, 3, 14), wurzel(-120, 0, -168, -120, 20, 14, 10, 4, 18), wurzel(130, 0, 176, -100, 17, 13, 10, 5, 18), wurzel(20, -240, 60, -318, 15, 5, 10, 6), wurzel(-40, -240, -110, -300, 14, 4, 14, 7), ...geroell(210, 9, 8),
  ] },
  { weit: 230, hoch: 260, seed: 5731, moos: 0.8, teile: [
    wurzel(-170, 0, 190, -20, 34, 40, 190, 1), wurzel(-128, 0, 150, -20, 13, 10, 178, 8, 16), wurzel(-196, 0, 20, -150, 22, 10, 60, 2, 10), wurzel(190, 0, 160, -90, 40, 30, 0, 3, 8), wurzel(208, 0, 80, -170, 20, 9, 30, 4, 16), wurzel(70, -190, 130, -250, 13, 4, 8, 5), ...geroell(190, 8, 9),
  ] },
];

/** Stumpf eines Baumriesen mit Höhlung und Wurzelanläufen. */
const stumpf = (b: number, h: number, seed: number, loch: number): Teil[] => [
  { x: 0, y: -h / 2, b: b * 1.7, h: h / 2 + 6, rund: 40, amp: 26, sx: 13, sy: 90, fac: 0.2, gross: 10, seed, d: (u, v) => {
    const t = 0.5 - v / h, zack = 1 - 0.1 * Math.abs(Math.sin(u / 17 + seed)) - 0.3 * glatt(-b, b, u), w = b * (0.86 + 0.7 * Math.max(0, 1 - t * 3.4) ** 2);
    return Math.min(w - Math.abs(u) + (fbm(v / 40, 3, 2, seed) - 0.5) * 16, (zack - t) * h, -(1 - Math.hypot((u - loch) / (b * 0.34), (v - h * 0.2) / (h * 0.32))) * b * 0.4);
  } },
  { x: loch, y: -h * 0.3, b: b * 0.5, h: h * 0.38, z: -34, rund: 30, amp: 10, sx: 9, sy: 60, seed: seed + 1, d: oval(b * 0.44, h * 0.36) },
  ...[-1, 1].flatMap((s) => [wurzel(s * b * 0.7, -34, s * b * 1.62, 0, 22, 9, 12, seed + s, 14), wurzel(s * b * 0.35, -20, s * b * 1.05, 2, 18, 8, 8, seed + 4 * s, 26)]),
];
const RIESE: Wahrzeichen[] = [
  { weit: 200, hoch: 250, seed: 5751, moos: 0.7, teile: stumpf(104, 236, 11, 10), muster: (x, y) => 1 - 0.75 * glatt(0, 0.4, 1 - Math.hypot((x - 10) / 36, (y + 71) / 76)) },
  { weit: 216, hoch: 170, seed: 5762, moos: 0.85, teile: [...stumpf(92, 150, 12, -22), wurzel(74, -60, 180, -10, 28, 20, 6, 9, 20)], muster: (x, y) => 1 - 0.75 * glatt(0, 0.4, 1 - Math.hypot((x + 22) / 32, (y + 45) / 48)) },
];

/** Runder Wachturm, oben ausgebrochen, mit Tor und Fensterschlitz. */
const turm = (b: number, h: number, seed: number, schief: number): Umriss => (u, v) => {
  const t = 0.5 - v / h, bruch = Math.round((0.74 + 0.3 * (fbm(Math.round(u / 15) * 0.31, seed, 2, seed) - 0.5) - schief * (u / b) * 0.2) * (h / 15)) / (h / 15);
  return Math.min(b * (1.08 - 0.1 * t) - Math.abs(u), (bruch - t) * h);
};
const mauer = (b: number, h: number) => (x: number, y: number) => {
  const licht = Math.abs(x) < b ? 1.12 - 0.62 * glatt(-0.2, 1, x / b) : 1, tor = Math.min(bogen(b * 0.3, h * 0.34)(x + b * 0.1, y), 6), schlitz = Math.min(kasten(5, 19)(x - b * 0.2, y + h * 0.56), 4);
  return fugen(x, y, 30, 15, 5) * licht * (tor > 0 || schlitz > 0 ? 0.12 : 1);
};
const TURM: Wahrzeichen[] = [
  { weit: 170, hoch: 330, seed: 5771, moos: 0.6, strich: 0.45, muster: mauer(84, 316), teile: [
    { x: 0, y: -158, b: 110, h: 164, rund: 60, amp: 5, sx: 22, sy: 9, d: turm(84, 316, 1, 1) }, { x: 0, y: -14, b: 130, h: 22, z: 10, d: trapez(112, 96, 16) }, ...geroell(150, 13, 3, 20),
  ] },
  { weit: 190, hoch: 220, seed: 5782, moos: 0.8, strich: 0.45, muster: mauer(90, 210), teile: [
    { x: 0, y: -105, b: 116, h: 112, rund: 62, amp: 5, sx: 22, sy: 9, d: turm(90, 210, 3, -1.3) }, { x: 128, y: -34, b: 60, h: 46, z: -10, d: (u, v) => Math.min(44 - Math.abs(u), v + 14 - Math.round(u / 15) * 7.5, 40 - v) }, ...geroell(170, 16, 4, 22),
  ] },
];

/** Übereinander liegende Findlinge: [x, y, halbe Breite, halbe Höhe]. */
export const findlinge = (l: readonly (readonly [number, number, number, number])[], seed: number): Teil[] => l.map(([x, y, b, h], i) => ({
  x, y, b: b * 1.25, h: h * 1.3, z: i * 5, k: 1.5, rund: Math.min(b, h) * 0.75, amp: 20, sx: 46, sy: 34, fac: 0.6, gross: 12, seed: seed + i * 5, d: rau((u, v) => (1 - (Math.abs(u / b) ** 2.6 + Math.abs(v / h) ** 2.6) ** (1 / 2.6)) * Math.min(b, h), seed + i, 6),
}));
const STAPEL: Wahrzeichen[] = [
  { weit: 180, hoch: 270, seed: 5791, moos: 0.75, teile: [...findlinge([[-50, -48, 88, 56], [66, -40, 72, 46], [8, -124, 104, 40], [-10, -192, 58, 34], [6, -242, 30, 20]], 21), ...geroell(160, 9, 5)] },
  { weit: 210, hoch: 190, seed: 5802, moos: 0.85, teile: [...findlinge([[-96, -50, 70, 58], [92, -46, 78, 54], [0, -128, 168, 36], [40, -172, 34, 16]], 31), ...geroell(190, 9, 6)] },
];

export const waldzeichen = [...mal('wurzelbogen', BOGEN), ...mal('baumriese', RIESE), ...mal('wachturm', TURM), ...mal('findlinge', STAPEL)];
