// Wahrzeichen in Britannien (B-1394): Hochkreuz, Giebel einer Klosterruine, Hünengrab, Turm aus der Eisenzeit.
import { glatt } from '../../core';
import { findlinge } from '../regions-forest/landmarks';
import { fugen, geroell, rau, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { bei, gedreht, kasten, kreis, ohne, trapez, vereint, type Umriss } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-britannien');
const STEIN: Partial<Teil> = { rund: 10, amp: 5, sx: 20, sy: 14, fac: 0.4, k: 1 };
const huegel = (x: number, b: number, h: number, z = 0): Teil => ({ x, y: 0, b, h, z, rund: 34, amp: 12, sx: 40, sy: 12, fac: 0.1, k: 10, d: (u, v) => (1 - Math.hypot(u / b, Math.min(0, v) / h)) * h });

/** Kreuz mit Ring auf einem Stufensockel, um `w` geneigt. */
const kreuz = (x: number, h: number, w: number, z = 0): Teil[] => {
  const s = h * 0.16, f = (d: Umriss, dz: number, rund = 9): Teil => ({ ...STEIN, rund, x, y: -h * 0.5, b: h * 0.4 + Math.abs(w) * h * 0.5, h: h * 0.56, z: z + dz, d: gedreht(w, d) });
  const mitte = -h * 0.24;
  return [f(bei(0, mitte, ohne(kreis(s * 1.42), kreis(s * 0.98))), 0, 6), f(vereint(bei(0, h * 0.06, trapez(s * 0.62, s * 0.42, h * 0.5)), bei(0, mitte, kasten(s * 1.75, s * 0.42)), bei(0, mitte, kreis(s * 0.6))), 10), { ...STEIN, x, y: -h * 0.05, b: h * 0.24, h: h * 0.07, z: z + 14, d: trapez(h * 0.2, h * 0.16, h * 0.055) }];
};
/** Flechtband auf Schaft und Armen. */
const geflecht = (x: number, y: number) => 1 - 0.3 * glatt(0.25, 0.05, Math.abs(Math.sin(x * 0.16 + Math.sin(y * 0.12) * 1.7))) * glatt(-10, -40, y);
const KREUZ: Wahrzeichen[] = [
  { weit: 170, hoch: 310, seed: 11701, moos: 0.5, strich: 0.5, muster: geflecht, teile: [...kreuz(0, 290, 0.03), huegel(0, 150, 20, 10), ...geroell(140, 7, 1)] },
  { weit: 200, hoch: 240, seed: 11714, moos: 0.7, strich: 0.5, muster: geflecht, teile: [...kreuz(-60, 220, -0.13), ...kreuz(100, 150, 0.17, 10), huegel(0, 190, 22, 20), ...geroell(170, 8, 2)] },
];

/** Spitzbogen: halbe Breite, Höhe über v = 0. */
const spitz = (b: number, h: number): Umriss => (u, v) => { const r = b * 2, m = h - Math.sqrt(3) * b; return v > -m ? Math.min(b - Math.abs(u), -v) : r - Math.hypot(Math.abs(u) + b, v + m); };
/** Giebelwand mit Fenstern; das Mauerwerk bricht zu einer Seite ab. */
const giebel = (b: number, h: number, fenster: readonly (readonly [number, number, number, number])[], bruch: number): Pick<Wahrzeichen, 'teile' | 'muster'> => ({
  teile: [{ ...STEIN, amp: 4, x: 0, y: -h / 2, b: b + 4, h: h / 2 + 4, d: (u, v) => {
    const y = v - h / 2, stufe = Math.round((u * bruch) / 18) * 18, oben = Math.max(Math.abs(u) * 0.95, stufe * 1.3);
    return Math.min(b - Math.abs(u), y + h - oben, ...fenster.map(([x, f, w, t]) => -spitz(w, t)(u - x, y + f)));
  } }, ...[-1, 1].filter((s) => s * bruch <= 0).map((s): Teil => ({ ...STEIN, x: s * b, y: -h * 0.28, b: 22, h: h * 0.3, z: 14, d: (u, v) => Math.min(17 - Math.abs(u), v + h * 0.28 - Math.abs(u) * 0.8) }))],
  muster: (x, y) => { const rand = Math.max(...fenster.map(([m, f, w, t]) => spitz(w + 9, t + 12)(x - m, y + f))); return rand > 0 ? 1.18 : fugen(x, y, 28, 14, 13); },
});
const KLOSTER: Wahrzeichen[] = [
  { weit: 200, hoch: 370, seed: 11731, moos: 0.45, strich: 0.45, ...giebel(150, 350, [[0, 0, 44, 120], [-44, 150, 30, 110], [44, 150, 30, 110]], 0) },
  { weit: 210, hoch: 290, seed: 11744, moos: 0.65, strich: 0.45, ...giebel(160, 280, [[-76, 60, 32, 130], [14, 60, 32, 130]], 1) },
];
KLOSTER[0].teile.push(...geroell(180, 9, 3)); KLOSTER[1].teile.push(...geroell(190, 15, 4, 20));

/** Hünengrab: Tragsteine und eine schwere, schräge Platte. */
const traeger = (x: number, h: number, b: number, w: number, seed: number, z = 0): Teil => ({ ...STEIN, x, y: -h / 2, b: b * 1.5 + 14, h: h / 2 + 8, z, rund: 18, amp: 13, d: rau(gedreht(w, trapez(b, b * 0.72, h / 2)), seed, 6) });
const platte = (x: number, y: number, b: number, h: number, w: number, seed: number): Teil => ({ ...STEIN, x, y, b: b * 1.15, h: h * 1.6 + b * Math.abs(w), z: 20, rund: 20, amp: 18, sx: 44, d: rau(gedreht(w, (u, v) => (1 - (Math.abs(u / b) ** 3 + Math.abs(v / h) ** 3) ** (1 / 3)) * h), seed, 7) });
const GRAB: Wahrzeichen[] = [
  { weit: 220, hoch: 230, seed: 11761, moos: 0.7, teile: [traeger(-100, 146, 26, 0.06, 1), traeger(98, 118, 30, -0.05, 2), traeger(10, 120, 20, 0.02, 3, -24), platte(0, -160, 176, 34, 0.12, 4), huegel(0, 206, 18, 14), ...geroell(200, 8, 5)] },
  { weit: 230, hoch: 180, seed: 11774, moos: 0.85, teile: [huegel(60, 170, 104, -30), traeger(-126, 104, 24, -0.08, 5), traeger(-20, 96, 26, 0.05, 6), platte(-70, -120, 118, 26, -0.08, 7), ...findlinge([[110, -22, 40, 26], [174, -16, 30, 20]], 95), ...geroell(200, 8, 6)] },
];

/** Broch: runder Turm aus Bruchstein, geschweift, mit niedriger Tür. */
const broch = (b: number, h: number, bruch: number): Pick<Wahrzeichen, 'teile' | 'muster'> => ({
  teile: [{ ...STEIN, rund: b * 0.7, amp: 6, sx: 16, sy: 7, x: 0, y: -h / 2, b: b * 1.1, h: h / 2 + 4, d: (u, v) => { const t = 0.5 - v / h; return Math.min(b * (1 - 0.34 * t + 0.14 * t * t) - Math.abs(u), v + h / 2 - Math.max(0, Math.round((u * bruch + b * 0.1) / 12) * 9)); } }],
  muster: (x, y) => (Math.min(18 - Math.abs(x + b * 0.2), y + 50) > 0 && y < 0 ? (y < -44 ? 1.2 : 0.1) : fugen(x, y, 24, 9, 15) * (1.12 - 0.5 * glatt(-0.3, 1, x / b))),
});
const BROCH: Wahrzeichen[] = [
  { weit: 180, hoch: 290, seed: 11791, moos: 0.45, strich: 0.4, ...broch(140, 270, 0.7) }, { weit: 200, hoch: 180, seed: 11804, moos: 0.7, strich: 0.4, ...broch(150, 160, -0.9) },
];
BROCH[0].teile.push(...geroell(160, 10, 7)); BROCH[1].teile.push(...geroell(180, 14, 8, 20));

export const britannienzeichen = [...mal('hochkreuz', KREUZ), ...mal('kloster', KLOSTER), ...mal('huenengrab', GRAB), ...mal('broch', BROCH)];
