// Freistehende Bäume der Welt Britannien: Eichen, Birke und windschiefer Weißdorn, dazu schottische Kiefern an der Stelle der Tannen.
import { klemme, zufall, type Ebenen, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { ballen } from '../landscape/foliage';
import { baumholz, laubbaum, type Baum } from '../landscape/leafTrees';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';

const BAEUME: Baum[] = [
  // Junge Eiche, breiter als hoch
  { h: 320, stamm: 34, neigung: -10, gabel: 0.2, blatt: 5.2, seed: 811, wolken: [[-0.04, 0.88, 0.14], [-0.28, 0.79, 0.14], [0.26, 0.8, 0.14], [-0.5, 0.63, 0.13], [0.5, 0.65, 0.13], [-0.24, 0.6, 0.12], [0.22, 0.6, 0.13], [0.64, 0.46, 0.09], [-0.64, 0.45, 0.09], [0, 0.72, 0.14]] },
  // Königseiche: mächtiger Stamm, weit ausladend
  { h: 390, stamm: 64, neigung: 14, gabel: 0.18, blatt: 5.6, seed: 812, wolken: [[0.04, 0.89, 0.12], [-0.22, 0.83, 0.13], [0.28, 0.82, 0.13], [-0.46, 0.69, 0.13], [0.5, 0.68, 0.13], [-0.66, 0.5, 0.1], [0.7, 0.5, 0.11], [-0.28, 0.62, 0.12], [0.26, 0.6, 0.12], [0, 0.72, 0.14], [-0.44, 0.47, 0.08], [0.46, 0.45, 0.08]] },
  // Hohe Birke, locker belaubt
  { h: 480, stamm: 20, neigung: 22, gabel: 0.36, blatt: 4.4, seed: 813, wolken: [[0.05, 0.93, 0.08], [-0.06, 0.84, 0.09], [0.13, 0.8, 0.09], [-0.13, 0.7, 0.09], [0.17, 0.66, 0.09], [0.02, 0.62, 0.09], [-0.17, 0.55, 0.08], [0.2, 0.5, 0.08], [0.02, 0.46, 0.07]] },
  // Weißdorn auf der Klippe, vom Westwind gelegt
  { h: 250, stamm: 21, neigung: 62, gabel: 0.3, blatt: 4.4, seed: 824, wolken: [[0.24, 0.84, 0.12], [0.02, 0.8, 0.11], [0.48, 0.78, 0.13], [0.7, 0.67, 0.12], [0.86, 0.56, 0.08], [0.36, 0.64, 0.13], [0.58, 0.54, 0.09]] },
];
const JUNG: Baum[] = [
  { h: 150, stamm: 8, neigung: 12, gabel: 0.26, blatt: 4.4, seed: 831, wolken: [[0.05, 0.87, 0.14], [-0.17, 0.74, 0.14], [0.22, 0.72, 0.14], [0.02, 0.62, 0.14], [0.3, 0.55, 0.09]] },
  { h: 112, stamm: 6, neigung: -8, gabel: 0.26, blatt: 4.2, seed: 832, wolken: [[-0.04, 0.85, 0.15], [0.16, 0.7, 0.15], [-0.2, 0.68, 0.14], [0.02, 0.55, 0.13]] },
];

/** Schottische Kiefer: langer, kahler Stamm mit Aststümpfen, oben eine schiefe Krone aus flachen, dichten Nadelwolken. Alles in der Farbreihe des Laubs. */
interface Kiefer { h: number; neig: number; seed: number }
/** Wolken der Krone: [quer in Höhe, Höhe, Größe], von hinten nach vorn. */
const WOLKEN: [number, number, number][] = [[-0.02, 0.8, 0.15], [0.13, 0.86, 0.12], [-0.14, 0.9, 0.11], [0.03, 0.96, 0.12], [-0.21, 0.76, 0.1], [0.23, 0.76, 0.11], [0.08, 0.7, 0.1], [-0.13, 0.64, 0.075], [0.19, 0.6, 0.065], [-0.17, 0.52, 0.045]];

function kiefer({ h, neig, seed }: Kiefer): Ebenen {
  const weit = Math.ceil(h * 0.4 + Math.abs(neig)) + 24, b = new Tonbild(weit * 2, Math.ceil(h * 1.06) + 40), r = zufall(seed), fx = weit, fy = b.h - 16, s = seed % 2 ? 1 : -1, d = 2 + h * 0.021;
  const X = (t: number) => fx + neig * t ** 1.5 + Math.sin(t * 4.4 + seed) * h * 0.022 * t, P = (t: number): [number, number] => [X(t), fy + 3 - h * t], dick = (t: number) => d * (1 - t * 0.62) + h * 0.018 * Math.exp(-t * 26);
  const lagen = WOLKEN.map(([u, t, g]) => ({ t, x: X(t) + u * s * h * (0.85 + r() * 0.3), y: fy - h * (t - 0.02 + r() * 0.02), g: g * h * (0.9 + r() * 0.2) }));
  for (const k of lagen) { const t = Math.max(0.36, k.t - 0.09); b.zug([[...P(t), dick(t) * 0.5], [(X(t) + k.x) / 2, k.y + h * 0.05, 1.2 + h * 0.006], [k.x, k.y, 0.9]], () => [0.1, 0.5, 0.45]); }
  b.zug(Array.from({ length: 14 }, (_v, i): Knoten => [...P((i / 13) * 0.94), dick((i / 13) * 0.94)]), () => [0.1, 0.5, 0.5]);
  // Rinde: unten dunkle Schuppen, oben heller, im Licht fast golden
  for (let i = 0; i < h * 1.5; i++) { const t = r() * 0.9, v = r() * 2 - 1; b.strich(X(t) + v * dick(t) * 0.8, fy + 3 - h * t, 1.57 + v * 0.4, 2 + d * 0.4, 0.9 + d * 0.12, [klemme(0.1 + t * 0.28 + r() * 0.16), pm(v * 0.8), 0.5], 0.8, i, { sperre: true }); }
  for (const t of [0.3, 0.38, 0.46]) b.zug([[...P(t), 1.4 + h * 0.004], [X(t) + s * h * 0.05, fy - h * (t + 0.01), 0.7]], () => [0.12, 0.5, 0.45]);
  for (const k of [...lagen].sort((p, o) => o.y - p.y)) ballen(b, [k.x, k.y, k.g * 1.2, k.g * 0.5], Math.round(k.g * k.g * 0.42), 2.6 + h * 0.0022, Math.floor(k.x * 9 + seed), { hell: 0.86 + r() * 0.12, haengt: -0.3, tiefen: 0.7 });
  return { farbe: b.ebene(), fx, fy };
}
const KIEFERN: Kiefer[] = [{ h: 180, neig: 10, seed: 901 }, { h: 260, neig: -20, seed: 902 }, { h: 350, neig: 26, seed: 903 }, { h: 450, neig: -30, seed: 904 }, { h: 560, neig: 40, seed: 905 }];

export const baeume = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'laubbaum', BAEUME, laubbaum), ...BAEUME.map((q, i) => ruhend(`laubbaum-${i + 1}-stamm`, () => baumholz(q))),
  ...reihe(ruhend, 'jungbaum', JUNG, laubbaum), ...JUNG.map((q, i) => ruhend(`jungbaum-${i + 1}-stamm`, () => baumholz(q))),
  ...reihe(ruhend, 'tanne', KIEFERN, kiefer),
];
