// Wahrzeichen der Mine (B-1394): gemauerter Stollenbogen, versunkenes Zahnrad, Förderturm aus Balken, Loren auf dem Abraum.
import { glatt } from '../../core';
import { findlinge } from '../regions-forest/landmarks';
import { fugen, geroell, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { bogen, gedreht, kasten, kreis, ohne, trapez, zahnrad, bei } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-mine');
const GLATT: Partial<Teil> = { rund: 6, amp: 3, sx: 40, sy: 6, fac: 0.1, k: 1 };
/** Balken von Punkt zu Punkt, halbe Dicke d. */
export function balken(x0: number, y0: number, x1: number, y1: number, d: number, z = 0): Teil {
  const l = Math.hypot(x1 - x0, y1 - y0) / 2, w = Math.atan2(y1 - y0, x1 - x0);
  return { ...GLATT, x: (x0 + x1) / 2, y: (y0 + y1) / 2, b: Math.abs(x1 - x0) / 2 + d + 3, h: Math.abs(y1 - y0) / 2 + d + 3, z, d: gedreht(w, kasten(l, d)) };
}

/** Portal aus Quadern mit Keilsteinen um die Öffnung. */
const portal = (b: number, h: number, w: number, t: number, bruch: number): Pick<Wahrzeichen, 'teile' | 'muster'> => ({
  teile: [
    { x: 0, y: -h / 2, b: b + 4, h: h / 2 + 4, rund: 12, amp: 5, sx: 24, sy: 12, fac: 0.3, d: (u, v) => Math.min(ohne(kasten(b, h / 2), bei(0, h / 2, bogen(w, t)))(u, v), v + h / 2 - Math.max(0, Math.round((u * bruch) / 22) * 11)) },
    { x: 0, y: -h + 5, b: b * 0.96, h: 12, z: 8, ...GLATT, d: (u, v) => Math.min(b * (0.2 + (bruch ? 0 : 0.75)) - Math.abs(u + (bruch ? b * 0.6 : 0)), 9 - Math.abs(v)) },
  ],
  muster: (x, y) => { const d = -bogen(w, t)(x, y), wi = Math.atan2(y + t - w, x) * 7, keil = d > 0 && d < 24; return keil ? 1.18 * (0.62 + 0.38 * glatt(0.04, 0.2, Math.abs((((y > w - t ? y / 24 : wi) % 1) + 1) % 1 - 0.5) < 0.42 ? 1 : 0)) : fugen(x, y, 34, 18, 7); },
});
const BOGEN: Wahrzeichen[] = [
  { weit: 220, hoch: 300, seed: 6701, moos: 0.2, strich: 0.45, ...portal(188, 270, 104, 200, 0) },
  { weit: 220, hoch: 260, seed: 6714, moos: 0.35, strich: 0.45, ...portal(180, 236, 92, 160, 0.7) },
];
BOGEN[0].teile.push(...geroell(200, 8, 1, 14)); BOGEN[1].teile.push(...geroell(200, 14, 2, 20));

const rad = (r: number, x: number, y: number, dreh: number, z = 0): Teil => ({ x, y, b: r + 14, h: r + 14, z, rund: 9, amp: 5, sx: 22, sy: 22, fac: 0.3, d: ohne(zahnrad(r, 18, 15, r * 0.24, 6, dreh), kreis(r * 0.07)) });
const RAEDER: Wahrzeichen[] = [
  { weit: 230, hoch: 290, seed: 6731, moos: 0.15, teile: [rad(168, -20, -104, 0.2), rad(66, 150, -48, 0.5, 14), ...geroell(200, 14, 3, 22)] },
  { weit: 220, hoch: 230, seed: 6744, moos: 0.25, teile: [rad(140, 46, -66, 0.7), balken(-180, 0, -60, -150, 9, 12), balken(-150, 0, -60, -150, 8, 8), ...geroell(196, 12, 4, 20)] },
];

/** Förderturm: vier Streben, Riegel, Kreuze, Seilscheibe. */
function turm(b: number, h: number, stufen: number, schief: number): Teil[] {
  const X = (s: number, t: number) => s * b * (1 - 0.62 * t) + schief * t * h, l: Teil[] = [];
  for (const s of [-1, 1]) l.push(balken(X(s, 0), 0, X(s, 1), -h, 9, 8));
  for (let i = 0; i < stufen; i++) { const t = i / stufen, n = (i + 1) / stufen; l.push(balken(X(-1, t), -h * t, X(1, n), -h * n, 5), balken(X(1, t), -h * t, X(-1, n), -h * n, 5), balken(X(-1, n) - 10, -h * n, X(1, n) + 10, -h * n, 7, 12)); }
  return [...l, { ...rad(44, X(0, 1), -h - 30, 0.3, 20), d: ohne(kreis(44), (u, v) => Math.min(33 - Math.hypot(u, v), Math.abs(u) - 4, Math.abs(v) - 4)) }];
}
const TURM: Wahrzeichen[] = [
  { weit: 190, hoch: 420, seed: 6761, moos: 0.05, teile: [...turm(120, 330, 3, 0), balken(60, -330, 172, 0, 8, 4), ...geroell(170, 9, 5)] },
  { weit: 180, hoch: 320, seed: 6774, moos: 0.15, teile: [...turm(100, 236, 2, 0.09), balken(-150, 0, -70, -120, 7, 14), ...geroell(160, 12, 6, 20)] },
];

/** Lore: Kasten auf zwei Rädern, gedreht. */
const lore = (x: number, y: number, s: number, w: number): Teil[] => [
  { ...GLATT, rund: 10, x, y, b: s * 1.3, h: s * 1.2, z: 60, d: gedreht(w, bei(0, -s * 0.1, (u, v) => trapez(s * 0.62, s * 0.95, s * 0.5)(u, v))) }, { ...GLATT, x, y, b: s * 1.4, h: s * 1.3, z: 66, d: gedreht(w, bei(0, -s * 0.58, kasten(s, s * 0.09))) },
  ...[-0.42, 0.42].map((u): Teil => ({ ...GLATT, x: x + Math.cos(w) * u * s - Math.sin(w) * s * 0.52, y: y + Math.sin(w) * u * s + Math.cos(w) * s * 0.52, b: s * 0.3, h: s * 0.3, z: 70, d: ohne(kreis(s * 0.25), kreis(s * 0.07)) })),
];
const LOREN: Wahrzeichen[] = [
  { weit: 220, hoch: 210, seed: 6791, moos: 0.15, teile: [...findlinge([[-60, -40, 130, 50], [70, -34, 110, 46], [0, -92, 84, 40]], 41), ...lore(26, -146, 56, -0.35), ...geroell(200, 12, 7)] },
  { weit: 230, hoch: 160, seed: 6804, moos: 0.1, teile: [...lore(-96, -46, 62, 0), ...lore(74, -62, 58, 1.25), ...findlinge([[150, -26, 60, 32], [-10, -20, 54, 26]], 51), ...geroell(210, 12, 8)] },
];

export const minenzeichen = [...mal('portal', BOGEN), ...mal('zahnrad', RAEDER), ...mal('foerderturm', TURM), ...mal('loren', LOREN)];
