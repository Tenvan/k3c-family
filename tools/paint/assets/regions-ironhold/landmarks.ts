// Wahrzeichen des Eisenstollens (B-1394): Basaltsäulen, gestürzter Schmelztiegel, Kopf eines eisernen Riesen, Schlot mit Ketten.
import { fbm, glatt } from '../../core';
import { balken } from '../regions-mine/landmarks';
import { fugen, geroell, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { bei, bogen, gedreht, kasten, kreis, ohne, oval, trapez, vereint } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-eisen');
const EISEN: Partial<Teil> = { rund: 16, amp: 5, sx: 34, sy: 22, fac: 0.35, k: 1 };

/** Sechseckige Säulen dicht an dicht, zur Mitte `mitte` höher. */
const basalt = (weit: number, hoch: number, mitte: number, seed: number): Teil[] => {
  const n = Math.round(weit / 15);
  return Array.from({ length: n }, (_v, i): Teil => {
    const x = -weit + 15 + i * 30 * (weit / (n * 15)), t = Math.abs(x - mitte) / (weit * 1.05), h = Math.max(26, hoch * (1 - t ** 1.4) * (0.72 + 0.5 * fbm(i * 1.7, 3, 1, seed)));
    return { x, y: -h / 2, b: 19, h: h / 2 + 4, z: (i % 3) * 9, rund: 7, amp: 4, sx: 60, sy: 26, fac: 0.5, k: 1, d: (u, v) => Math.min(16.5 - Math.abs(u), v + h / 2 - Math.max(0, Math.abs(u) - 7) * 0.7) };
  });
};
const glieder = (x: number, y: number) => 1 - 0.32 * glatt(0.42, 0.5, Math.abs((((y + Math.floor(x / 30) * 13) / 46) % 1)));
const BASALT: Wahrzeichen[] = [
  { weit: 230, hoch: 330, seed: 7701, moos: 0, muster: glieder, teile: [...basalt(206, 320, 40, 1), ...geroell(210, 12, 1, 18)] },
  { weit: 250, hoch: 220, seed: 7714, moos: 0, muster: glieder, teile: [...basalt(230, 212, -90, 2), ...geroell(230, 14, 2, 20)] },
];

/** Tiegel mit Rand, Schnauze und Zapfen, um `w` gekippt. */
const tiegel = (x: number, y: number, s: number, w: number): Teil[] => {
  const f = (d: Teil['d'], z: number, rund = 30): Teil => ({ ...EISEN, rund, x, y, b: s * 1.6, h: s * 1.5, z, d: gedreht(w, d) });
  return [f((u, v) => Math.min((1 - Math.hypot(u / s, Math.max(0, v) / (s * 0.95))) * s, v + s * 0.8), 0, 60), f(bei(0, -s * 0.8, kasten(s * 1.1, s * 0.12)), 20, 9), f(bei(0, -s * 0.1, kasten(s * 1.02, s * 0.07)), 34, 5), f(bei(0, -s * 0.35, kreis(s * 0.2)), 40, 14), f(bei(s * 1.16, -s * 0.86, trapez(s * 0.12, s * 0.3, s * 0.16)), 12, 8)];
};
const nieten = (x: number, y: number) => 1 - 0.22 * glatt(0.3, 0.1, Math.hypot(((x / 26) % 1) - 0.5 * Math.sign(x), ((y / 60) % 1) + 0.5));
const TIEGEL: Wahrzeichen[] = [
  { weit: 220, hoch: 250, seed: 7731, moos: 0, muster: nieten, teile: [...tiegel(-10, -112, 116, 0.42), ...geroell(200, 12, 3, 22), balken(-190, 0, -96, -196, 9, -14), balken(-60, -214, -96, -196, 8, -14)] },
  { weit: 210, hoch: 270, seed: 7744, moos: 0, muster: nieten, teile: [...tiegel(0, -126, 96, 0), balken(-88, -244, -88, -190, 4, 10), balken(88, -244, 88, -190, 4, 10), balken(-150, 0, -116, -252, 10, -10), balken(150, 0, 116, -252, 10, -10), balken(-140, -246, 140, -246, 11, 6), balken(-150, 0, -60, -40, 8, 10), balken(150, 0, 60, -40, 8, 10), ...geroell(180, 9, 4)] },
];

/** Halb versunkener Kopf: Helm, Augenschlitz, Gitter vor dem Mund. */
const kopf = (s: number, w: number): Teil[] => {
  const f = (d: Teil['d'], z: number, rund = 20): Teil => ({ ...EISEN, rund, x: 0, y: -s * 0.8, b: s * 1.5, h: s * 1.5, z, d: gedreht(w, d) });
  const helm = vereint(bei(0, -s * 0.2, oval(s * 0.92, s * 0.9)), bei(0, s * 0.5, trapez(s * 0.7, s * 0.92, s * 0.66)));
  return [f(ohne(helm, bei(0, -s * 0.02, kasten(s * 0.66, s * 0.13))), 0, 54), f(bei(0, -s * 0.02, kasten(s * 0.7, s * 0.17)), -50, 6), f(bei(0, -s * 0.24, kasten(s * 0.86, s * 0.09)), 20, 8), f(bei(0, -s * 0.62, trapez(s * 0.12, s * 0.07, s * 0.46)), 24, 9), f(bei(0, s * 0.3, trapez(s * 0.13, s * 0.09, s * 0.22)), 26, 9), ...[-1, 1].map((e) => f(bei(e * s * 0.96, -s * 0.1, kreis(s * 0.24)), 16, 14))];
};
const gitter = (s: number, w: number) => (X: number, Y: number) => {
  const x = X * Math.cos(w) + (Y + s * 0.8) * Math.sin(w), y = (Y + s * 0.8) * Math.cos(w) - X * Math.sin(w);
  const schlitz = Math.abs(y + s * 0.02) < s * 0.13 && Math.abs(x) < s * 0.66, mund = y > s * 0.5 && y < s * 0.98 && Math.abs(x) < s * 0.5 && Math.abs((((x / (s * 0.17)) % 1) + 1) % 1 - 0.5) < 0.2;
  return schlitz ? 0.1 : mund ? 0.25 : 1;
};
const KOPF: Wahrzeichen[] = [
  { weit: 200, hoch: 280, seed: 7761, moos: 0, muster: gitter(140, 0.22), teile: [...kopf(140, 0.22), ...geroell(180, 14, 5, 26)] },
  { weit: 190, hoch: 240, seed: 7774, moos: 0, muster: gitter(112, -0.6), teile: [...kopf(112, -0.6), ...geroell(170, 13, 6, 24)] },
];

/** Schlot aus Ziegeln mit Eisenreifen und Feuerloch. */
const schlot = (b: number, h: number, bruch: number): Pick<Wahrzeichen, 'teile' | 'muster'> => ({
  teile: [{ ...EISEN, rund: b * 0.8, sx: 20, sy: 9, x: 0, y: -h / 2, b: b * 1.4, h: h / 2 + 4, d: (u, v) => { const t = 0.5 - v / h; return Math.min(b * (1.2 - 0.62 * t + 0.1 * glatt(0.93, 0.95, t)) - Math.abs(u), v + h / 2 - bruch * Math.max(0, Math.round((u + b * 0.3) / 12) * 12)); } }, ...(bruch ? [0.3] : [0.3, 0.55, 0.8]).map((t): Teil => ({ ...EISEN, rund: 5, x: 0, y: -h * t, b: b * 1.3, h: 9, z: 12, d: kasten(b * (1.24 - 0.62 * t), 7) }))],
  muster: (x, y) => (bogen(b * 0.42, b * 1.1)(x, y) > 0 ? 0.12 : fugen(x, y, 22, 11, 9) * (1.1 - 0.5 * glatt(-0.2, 1, x / b))),
});
const SCHLOT: Wahrzeichen[] = [
  { weit: 150, hoch: 400, seed: 7791, moos: 0, strich: 0.45, ...schlot(82, 384, 0) }, { weit: 160, hoch: 250, seed: 7804, moos: 0, strich: 0.45, ...schlot(92, 236, 0.9) },
];
SCHLOT[0].teile.push(...geroell(130, 9, 7)); SCHLOT[1].teile.push(...geroell(150, 15, 8, 20));

export const eisenzeichen = [...mal('basalt', BASALT), ...mal('tiegel', TIEGEL), ...mal('eisenkopf', KOPF), ...mal('schlot', SCHLOT)];
