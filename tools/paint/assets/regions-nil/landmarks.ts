// Wahrzeichen in Ägypten (B-1394): Tor aus Lotossäulen, Kopf eines Königs im Sand, liegender Widder, Pylon mit Obelisk.
import { glatt } from '../../core';
import { fugen, geroell, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { bei, gedreht, kasten, kreis, ohne, oval, trapez, vereint } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-nil');
const STEIN: Partial<Teil> = { rund: 14, amp: 5, sx: 26, sy: 12, fac: 0.4, k: 1 };
const teil = (x: number, y: number, b: number, h: number, d: Teil['d'], z = 0, rund = 14): Teil => ({ ...STEIN, x, y, b, h, d, z, rund });
/** Sandwehe am Fuß. */
const sand = (x: number, b: number, h: number): Teil => ({ x, y: 0, b, h, z: 60, rund: 16, amp: 4, sx: 60, sy: 6, fac: 0, k: 6, d: (u, v) => (1 - Math.hypot(u / b, Math.min(0, v) / h)) * h });

/** Lotossäule, `bruch` 0 = ganz. */
const saeule = (x: number, h: number, b: number, bruch = 0): Teil => teil(x, -h / 2, b * 1.6, h / 2 + 4, (u, v) => {
  const t = 0.5 - v / h, w = t > 0.95 ? b * 1.3 : t > 0.8 ? b * (0.9 + 0.62 * glatt(0.8, 0.94, t)) : t < 0.05 ? b * 1.4 : b * (1 - 0.1 * t);
  return Math.min(w - Math.abs(u), h / 2 - Math.abs(v), bruch ? h * (bruch - t) + u * 0.6 : 99);
}, 0, b * 0.9);
/** Bildreihen auf Schaft und Balken. */
const zeichen = (hoch: number) => (x: number, y: number) => {
  const reihe = Math.abs(((((y / 34) % 1) + 1) % 1) - 0.5) > 0.44 ? 0.72 : 1, bild = Math.sin(x * 0.42) * Math.sin(y * 0.37 + Math.floor(y / 34) * 2) > 0.62 && y > -hoch * 0.78 ? 0.74 : 1;
  return reihe * bild;
};
const TOR: Wahrzeichen[] = [
  { weit: 210, hoch: 330, seed: 9701, moos: 0.06, strich: 0.5, muster: zeichen(290), teile: [saeule(-120, 276, 30), saeule(116, 276, 30), teil(-2, -292, 186, 22, kasten(180, 17), 6, 6), teil(-2, -315, 200, 12, kasten(192, 8), 14, 4), sand(-130, 78, 22), sand(120, 88, 28), ...geroell(180, 6, 1)] },
  { weit: 220, hoch: 310, seed: 9714, moos: 0.12, strich: 0.5, muster: zeichen(270), teile: [saeule(-140, 262, 28), saeule(-40, 262, 28), saeule(66, 262, 28, 0.55), teil(-88, -278, 92, 22, (u, v) => Math.min(86 - Math.abs(u) - (v > 0 ? 0 : 8 * Math.abs(Math.sin(v))), 16 - Math.abs(v)), 6, 6), teil(150, -24, 64, 40, gedreht(1.42, kasten(24, 56)), 10, 20), sand(-90, 130, 24), sand(140, 80, 26), ...geroell(190, 9, 2)] },
];

/** Kopf mit Königstuch; Gesicht aus Brauen, Nase, Lippen, Bart. */
const koenig = (s: number, w: number): Teil[] => {
  const f = (d: Teil['d'], z: number, rund = 14): Teil => ({ ...STEIN, rund, x: 0, y: -s * 0.86, b: s * 1.5, h: s * 1.6, z, d: gedreht(w, d) });
  return [
    f(vereint(bei(0, -s * 0.42, oval(s * 0.84, s * 0.5)), bei(0, s * 0.3, trapez(s * 1.02, s * 0.76, s * 0.76))), 0, 30), f(bei(0, s * 0.02, (u, v) => (1 - Math.hypot(u / (s * 0.52), v / (s * (v > 0 ? 0.72 : 0.56)))) * s * 0.5), 26, 34),
    f(bei(0, s * 0.04, trapez(s * 0.12, s * 0.055, s * 0.2)), 62, 10), f(bei(0, s * 0.38, oval(s * 0.2, s * 0.06)), 56, 6), ...[-1, 1].map((e) => f(bei(e * s * 0.23, -s * 0.2, oval(s * 0.17, s * 0.045)), 58, 6)),
    f(bei(0, s * 0.84, trapez(s * 0.1, s * 0.14, s * 0.2)), 50, 8), f(bei(0, -s * 0.72, trapez(s * 0.09, s * 0.15, s * 0.2)), 50, 9),
  ];
};
const tuch = (s: number, w: number) => (X: number, Y: number) => {
  const q = Y + s * 0.86, x = X * Math.cos(w) + q * Math.sin(w), y = q * Math.cos(w) - X * Math.sin(w), gesicht = Math.hypot(x / (s * 0.52), y / (s * (y > 0 ? 0.72 : 0.56))) < 1;
  const aug = Math.min(...[-1, 1].map((e) => Math.hypot((x - e * s * 0.23) / (s * 0.15), (y + s * 0.09) / (s * 0.05))));
  return gesicht ? (aug < 1 ? 0.35 : 1.06) : Math.abs((((y / (s * 0.13)) % 1) + 1) % 1 - 0.5) < 0.2 ? 0.66 : 1;
};
const KOENIG: Wahrzeichen[] = [
  { weit: 190, hoch: 300, seed: 9731, moos: 0.04, strich: 0.45, muster: tuch(140, 0.16), teile: [...koenig(140, 0.16), sand(-60, 130, 34), sand(90, 100, 24)] },
  { weit: 210, hoch: 230, seed: 9744, moos: 0.08, strich: 0.45, muster: tuch(124, -0.75), teile: [...koenig(124, -0.75), sand(30, 170, 30), ...geroell(180, 7, 3, 20)] },
];

/** Liegender Widder auf einem Sockel, wie an den Tempelstraßen. */
const widder = (s: number, kopf: boolean): Teil[] => [
  teil(0, -s * 0.2, s * 1.7, s * 0.24, kasten(s * 1.6, s * 0.2), 0, 6), teil(-s * 0.3, -s * 0.78, s * 1.2, s * 0.5, vereint(oval(s * 0.98, s * 0.4), bei(-s * 0.6, s * 0.06, oval(s * 0.46, s * 0.42)), bei(s * 0.5, s * 0.02, kasten(s * 0.3, s * 0.34))), 10, 40),
  teil(s * 0.86, -s * 0.5, s * 0.7, s * 0.12, kasten(s * 0.62, s * 0.09), 26, 9), teil(-s * 0.76, -s * 0.52, s * 0.6, s * 0.14, kasten(s * 0.4, s * 0.1), 30, 9),
  ...(kopf ? [teil(s * 0.66, -s * 1.2, s * 0.5, s * 0.5, bei(0, 0, trapez(s * 0.3, s * 0.24, s * 0.34)), 14, 22), teil(s * 0.92, -s * 1.42, s * 0.6, s * 0.4, gedreht(0.3, oval(s * 0.42, s * 0.2)), 26, 22), teil(s * 0.66, -s * 1.42, s * 0.36, s * 0.36, ohne(kreis(s * 0.27), kreis(s * 0.1)), 40, 10)] : [teil(s * 0.6, -s * 1.04, s * 0.4, s * 0.3, (u, v) => Math.min(s * 0.26 - Math.abs(u), v + s * 0.12 + u * 0.4), 14, 20)]),
];
const WIDDER: Wahrzeichen[] = [
  { weit: 230, hoch: 240, seed: 9761, moos: 0.05, strich: 0.5, teile: [...widder(134, true), sand(-150, 80, 24)] },
  { weit: 220, hoch: 180, seed: 9774, moos: 0.12, strich: 0.5, teile: [...widder(126, false), sand(-120, 110, 34), sand(150, 70, 20), teil(178, -26, 44, 34, gedreht(0.5, oval(40, 24)), 40, 18), ...geroell(200, 7, 4)] },
];

const quader = (x: number, y: number) => fugen(x, y, 40, 20, 11) * zeichen(400)(x, y);
const PYLON: Wahrzeichen[] = [
  { weit: 230, hoch: 330, seed: 9791, moos: 0.05, strich: 0.5, muster: quader, teile: [teil(-122, -130, 100, 136, trapez(92, 74, 130), 0, 10), teil(96, -130, 100, 136, trapez(92, 74, 130), 0, 10), teil(-122, -266, 92, 14, kasten(84, 9), 8, 5), teil(96, -266, 92, 14, kasten(84, 9), 8, 5), teil(-13, -190, 50, 26, kasten(46, 18), -8, 6), sand(-150, 90, 24), sand(130, 100, 20)] },
  { weit: 190, hoch: 330, seed: 9804, moos: 0.08, strich: 0.5, muster: quader, teile: [teil(-66, -110, 110, 116, (u, v) => Math.min(94 - 0.09 * (110 - v) - Math.abs(u), v + 110 - Math.max(0, Math.round((u + 20) / 20) * 20)), 0, 10), teil(104, -152, 34, 162, (u, v) => Math.min(26 - 0.045 * (152 - v) - Math.abs(u), (v + 152) * 0.55 - Math.abs(u) * 0.9 + 2, 152 - v), 12, 9), teil(104, -10, 46, 16, kasten(40, 12), 20, 6), sand(-60, 120, 26), ...geroell(170, 9, 5, 20)] },
];

export const nilzeichen = [...mal('saeulentor', TOR), ...mal('koenigskopf', KOENIG), ...mal('widder', WIDDER), ...mal('pylon', PYLON)];
