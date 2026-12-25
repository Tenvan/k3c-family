// Der Grund unter klarem Wasser: helle Felsplatten, nach vorn größer, dazwischen Nester von Kristallen, die von innen leuchten.
// Volle Farbe, denn unter Wasser fällt kein Bodenlicht darauf. Die Nester liegen am Ufer und am unteren Rand; die Mitte bleibt ruhig.
import { Bild, glatt, hex, klemme, mix3, reihe, ringfbm, skaliere, zufall, type Ebenen, type RGB } from '../../core';
import { maleFels } from '../cave/limestone';
import { Relief } from '../cave/relief';
import { Grund, ringweit } from '../crystal/common';
import { p, prismen, type Prisma } from '../crystal/prism';
import { BREITE, GEH } from '../river/common';

/** Oberste Bildzeile und Höhe in Punkten des Vorbilds; gemalt wird voll, abgelegt in Zweifünfteln: Durch das Wasser sieht man nicht mehr. */
const OBEN = 675, HOCH = 405;
/** Verkleinerung der abgelegten Fassung. */
export const KLEIN = 1 / 3;
const FELS = ['#04101f', '#0a2744', '#16507a', '#2f86a8', '#7fcfdc'].map(hex), KRISTALL = ['#0a2a52', '#1766a0', '#38b4d8', '#9aeaf4', '#f2ffff'].map(hex);

/** Nest: Mitte, Fuß, Größe, Zahl der Prismen, Beifarbe. */
type Nest = readonly [x: number, y: number, k: number, n: number, gf?: 'gruen' | 'rosa'];
const NESTER: readonly Nest[] = [
  [205, 778, 0.62, 6], [292, 748, 0.34, 4, 'rosa'], [905, 788, 0.82, 8, 'gruen'], [1640, 752, 0.4, 4], [1748, 782, 0.7, 7, 'rosa'],
  [2470, 790, 0.86, 8], [2562, 750, 0.36, 4, 'gruen'], [3290, 768, 0.55, 5],
  [640, 1046, 1.15, 8, 'gruen'], [1905, 1058, 1.25, 9], [3075, 1050, 1.1, 7, 'rosa'],
];

function nest([x, y, k, n, gf]: Nest, seed: number): Prisma[] {
  const r = zufall(seed);
  return Array.from({ length: n }, (_v, i) => {
    const haupt = i === n >> 1, u = haupt ? (r() - 0.5) * 0.3 : (r() - 0.5) * 2, h = haupt ? 92 : 22 + 44 * (1 - Math.abs(u) * 0.6) * (0.5 + 0.8 * r());
    return p(x + u * k * 34, y + (r() - 0.35) * 12 * k, h * k, (haupt ? 25 : 9 + 12 * r()) * k, u * 0.75 + (r() - 0.5) * 0.3, seed + i, { glut: 0.5 + 0.5 * r(), gv: 0.38, gf: i % 2 ? gf : undefined });
  });
}

/** Schein der Nester auf den Felsen daneben. */
const schein = (x: number, y: number): number => NESTER.reduce((s, [nx, ny, k]) => s + 0.85 * Math.exp(-((ringweit(x, nx) / (105 * k)) ** 2) - ((y - ny + 12 * k) / (46 * k)) ** 2), 0);

function platten(): Bild {
  const R = new Relief(BREITE, HOCH, OBEN, true), r = zufall(3099);
  R.masse(() => 60, { rund: 4, amp: 26, sx: 150, sy: 34, seed: 3100, fac: 0.7, gross: 14 });
  for (let i = 0; i < 480; i++) {
    const t = r() ** 1.2, s = 3 + r() ** 2.4 * 24 * (0.5 + t);
    R.stein(r() * BREITE, OBEN + 24 + t * 372, s * 1.6, s * 0.75, 3200 + i, 30);
  }
  return maleFels(R, { seed: 3101, moos: 0, strich: 1, form: 0.3, zuwachs: true, werte: (q) => [q.ton * 0.5, klemme(0.1 + q.ton * 0.62 - 0.32 * q.ny), 0.8] }).ebene();
}

export function bett(): Ebenen {
  const fels = platten(), K = new Grund(BREITE, HOCH, 0, OBEN, true), b = new Bild(BREITE, HOCH);
  prismen(K, NESTER.flatMap((q, i) => nest(q, 700 + i * 23)), { l: 12, br: 2.2, saum: 0.9, hell: 1, dritte: 0.6, durch: 0.12 });
  for (let y = 0, i = 0; y < HOCH; y++) for (let x = 0; x < BREITE; x++, i += 4) {
    // Zur Mitte des Flusses hin wird es tiefer und dunkler, am unteren Rand kommt der Grund wieder herauf
    const a = Math.max(fels.d[i + 3], 0.01), s = schein(x, y + OBEN), tief = 1 - 0.42 * glatt(90, 190, y) * glatt(390, 270, y);
    const t = klemme((fels.d[i] / a + 0.8 * (fels.d[i + 1] / a)) * tief + 0.28 * s), f = reihe(FELS, t), k = K.ton.d[i + 3];
    const q = k > 0.004 ? reihe(KRISTALL, klemme(1.25 * (K.ton.d[i] / k) + 0.16)) : f, c: RGB = mix3(f, q, k);
    for (let n = 0; n < 3; n++) b.d[i + n] = Math.min(1, c[n] + K.glut.d[i + n] * 1.1);
    // Oben läuft der Grund weich unter das Ufer
    b.d[i + 3] = glatt(0, 10, y + (ringfbm(x, 1, BREITE, 40, 1, 2, 7) - 0.5) * 4);
    for (let n = 0; n < 3; n++) b.d[i + n] *= b.d[i + 3];
  }
  return { farbe: skaliere(b, BREITE * KLEIN, HOCH * KLEIN), fx: 0, fy: (GEH - OBEN) * KLEIN };
}
