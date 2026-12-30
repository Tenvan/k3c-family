// Wahrzeichen in Sengoku (B-1394): Torii, Steinlaternen, steinerne Pagode, Glocke im Gestell.
import { glatt } from '../../core';
import { findlinge, wurzel } from '../regions-forest/landmarks';
import { balken } from '../regions-mine/landmarks';
import { geroell, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { kasten, ohne, oval, trapez } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-sengoku');
const STEIN: Partial<Teil> = { rund: 12, amp: 5, sx: 22, sy: 16, fac: 0.4, k: 1 };
const teil = (x: number, y: number, b: number, h: number, d: Teil['d'], z = 0, rund = 12): Teil => ({ ...STEIN, x, y, b, h, d, z, rund });
/** Geschwungener Balken oder Dach: in der Mitte tief, an den Enden hoch. */
const schwung = (x: number, y: number, b: number, d: number, hub: number, z = 10, unten = 1): Teil => teil(x, y, b + 8, d + hub + 8, (u, v) => { const t = (u / b) ** 2; return Math.min(b * unten + (1 - unten) * b * ((v + d) / (2 * d)) - Math.abs(u), d - Math.abs(v + hub * t)); }, z, d);
/** Dach einer Laterne: unten weit, oben schmal, Ecken hochgezogen. */
const dach = (x: number, y: number, b: number, h: number, z = 14): Teil => teil(x, y, b * 1.2, h * 1.5, (u, v) => Math.min((b - Math.abs(u)) * 0.8, h - v - (Math.abs(u) / b) ** 3 * h * 0.7, v + h - (Math.abs(u) / b) ** 0.7 * h * 1.5), z, 10);

const torii = (b: number, h: number, stumpf = false): Teil[] => [
  balken(-b, 0, -b * 0.88, -h, 15, 4), balken(b, 0, b * 0.88, stumpf ? -h * 0.62 : -h, 15, 4), teil(-b, -7, 26, 12, kasten(23, 10), 12), teil(b, -7, 26, 12, kasten(23, 10), 12),
  ...(stumpf ? [balken(-b * 1.36, -h - 10, b * 0.5, -h * 0.98, 13, 14), balken(b * 0.3, -14, b * 1.5, -34, 13, 30)] : [balken(-b * 1.2, -h * 0.76, b * 1.2, -h * 0.76, 9, 10), schwung(0, -h - 6, b * 1.5, 11, 15), schwung(0, -h - 27, b * 1.58, 9, 18, 20), teil(0, -h * 0.88, 14, 26, kasten(11, h * 0.1), 14, 5)]),
];
const TORII: Wahrzeichen[] = [
  { weit: 230, hoch: 330, seed: 10701, moos: 0.3, teile: [...torii(128, 268), ...geroell(180, 7, 1)] },
  { weit: 220, hoch: 250, seed: 10714, moos: 0.75, teile: [...torii(120, 220, true), ...geroell(190, 10, 2, 20)] },
];

/** Steinlaterne; `s` = Höhe. */
const laterne = (x: number, s: number, z = 0): Teil[] => [
  teil(x, -s * 0.05, s * 0.24, s * 0.06, trapez(s * 0.22, s * 0.18, s * 0.05), z), teil(x, -s * 0.28, s * 0.13, s * 0.2, (u, v) => Math.min(s * (0.085 + 0.02 * Math.cos(v / 9)) - Math.abs(u), s * 0.19 - Math.abs(v)), z, 14), teil(x, -s * 0.49, s * 0.22, s * 0.05, trapez(s * 0.13, s * 0.2, s * 0.04), z + 8, 7),
  teil(x, -s * 0.61, s * 0.17, s * 0.1, ohne(kasten(s * 0.145, s * 0.085), kasten(s * 0.07, s * 0.05)), z + 4, 7), teil(x, -s * 0.61, s * 0.09, s * 0.07, kasten(s * 0.08, s * 0.06), z - 20, 5), dach(x, -s * 0.76, s * 0.29, s * 0.085, z + 14), teil(x, -s * 0.9, s * 0.08, s * 0.09, (u, v) => Math.min(s * 0.055 * Math.sqrt(Math.max(0, (v + s * 0.08) / (s * 0.08))) - Math.abs(u), s * 0.07 - v), z + 16, 8),
];
const glimmt = (l: readonly (readonly [number, number])[]) => (x: number, y: number) => (l.some(([m, s]) => Math.abs(x - m) < s * 0.07 && Math.abs(y + s * 0.61) < s * 0.05) ? 1.6 : 1);
const LATERNEN: Wahrzeichen[] = [
  { weit: 190, hoch: 290, seed: 10731, moos: 0.55, muster: glimmt([[-40, 276], [96, 180]]), teile: [...laterne(-40, 276), ...laterne(96, 180, 20), ...findlinge([[-140, -20, 40, 26]], 81), ...geroell(170, 8, 3)] },
  { weit: 220, hoch: 220, seed: 10744, moos: 0.7, muster: glimmt([[-130, 170], [0, 210], [130, 150]]), teile: [...laterne(-130, 170), ...laterne(0, 210, 10), ...laterne(130, 150), ...geroell(200, 9, 4)] },
];

/** Pagode aus Stein: Dächer werden nach oben kleiner. */
const pagode = (n: number, b: number, h: number, kippt = 0): Teil[] => Array.from({ length: n }, (_v, i) => {
  const s = 1 - (i / n) * 0.5, y = -26 - i * h, x = kippt * i * i;
  return [teil(x, y - h * 0.16, b * 0.6 * s, h * 0.46, kasten(b * 0.46 * s, h * 0.42), i * 4, 8), dach(x, y - h * 0.72, b * s, h * 0.26, 12 + i * 4)];
}).flat().concat([teil(0, -14, b * 1.1, 18, trapez(b * 0.92, b * 0.8, 15)), teil(kippt * n * n, -34 - n * h, 14, 40, (u, v) => Math.min(6 + 3 * Math.cos(v / 4) - Math.abs(u), 36 - Math.abs(v)), 20, 6)]);
const PAGODE: Wahrzeichen[] = [
  { weit: 150, hoch: 400, seed: 10761, moos: 0.6, teile: [...pagode(5, 96, 60), ...geroell(130, 8, 5)] },
  { weit: 160, hoch: 260, seed: 10774, moos: 0.8, teile: [...pagode(3, 104, 58, 3), ...findlinge([[116, -22, 38, 28]], 91), ...geroell(140, 10, 6, 20)] },
];

/** Tempelglocke im Balkengestell. */
const glocke = (x: number, y: number, s: number): Teil[] => [
  teil(x, y, s * 0.8, s * 1.1, (u, v) => { const t = 0.5 - v / (2 * s); return Math.min(s * (0.62 - 0.1 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.72) ** 2 * 11)) - Math.abs(u), s - Math.abs(v)); }, 20, s * 0.55), teil(x, y + s * 0.84, s * 0.8, s * 0.14, kasten(s * 0.68, s * 0.1), 34, 7), teil(x, y - s * 1.08, s * 0.2, s * 0.16, ohne(oval(s * 0.17, s * 0.15), oval(s * 0.08, s * 0.07)), 30, 6),
];
const bronze = (m: number, y0: number, s: number) => (x: number, y: number) => (Math.abs(x - m) < s * 0.6 && Math.abs(y - y0) < s ? (Math.abs((((y - y0) / (s * 0.44)) % 1 + 1) % 1 - 0.5) > 0.45 || Math.abs(Math.abs(x - m) - s * 0.2) < 2 ? 0.6 : 0.92) : 1.05 - 0.1 * glatt(-60, 0, y));
const GLOCKE: Wahrzeichen[] = [
  { weit: 190, hoch: 320, seed: 10791, moos: 0.3, muster: bronze(0, -128, 78), teile: [balken(-140, 0, -104, -240, 12, 4), balken(140, 0, 104, -240, 12, 4), balken(-126, -232, 126, -232, 11, 8), balken(-130, -60, 130, -60, 6, -6), ...glocke(0, -128, 78), dach(0, -274, 176, 34, 24), ...geroell(160, 6, 7)] },
  { weit: 200, hoch: 210, seed: 10804, moos: 0.75, muster: bronze(20, -82, 78), teile: [...glocke(20, -82, 78), balken(-170, 0, -40, -150, 11, 2), balken(-150, -10, 170, -26, 10, 40), wurzel(60, -160, 110, 0, 9, 14, 20, 3, 50), ...geroell(170, 9, 8, 18)] },
];

export const sengokuzeichen = [...mal('torii', TORII), ...mal('steinlaterne', LATERNEN), ...mal('steinpagode', PAGODE), ...mal('glocke', GLOCKE)];
