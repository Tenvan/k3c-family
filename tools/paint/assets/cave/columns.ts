// Tropfsteinsäulen in drei Tiefen, Art „stamm“: Oben öffnen sie sich zum Gewölbe, damit benachbarte Säulen Bögen bilden.
import { fbm, glatt, klemme, zufall, type Ebenen } from '../../core';
import { familie, GEH, OBEN } from './common';
import { haenger, saeule, steher } from './dripstone';
import { alsStamm, maleFels } from './limestone';
import { Relief } from './relief';

/** Halbe Breite, Weite des Gewölbes nach links und rechts, Höhe seines Ansatzes, Beisäulen [Versatz, halbe Breite], Steher am Fuß [Versatz, Höhe]. */
interface Form { b: number; links: number; rechts: number; bogen: number; seed: number; neben?: readonly (readonly [number, number])[]; steher?: readonly (readonly [number, number])[]; zapfen: readonly [zahl: number, lang: number]; moos: number; strich: number; taille?: number }

/** Der Fuß steht etwas unter der Gehlinie, dort deckt ihn das Moos. */
const FUSS = GEH + 8;

function male(q: Form): Ebenen {
  const rand = Math.ceil(q.b * 1.7 + 14), fx = Math.max(q.links, rand), w = Math.ceil(fx + Math.max(q.rechts, rand)), R = new Relief(w, FUSS - OBEN + 6, OBEN), r = zufall(q.seed);
  // Gewölbe: von der Säule steigt die Unterkante nach beiden Seiten bis über den Bildrand
  const kante = new Float32Array(w).map((_v, x) => {
    const weit = x < fx ? q.links : q.rechts, t = klemme((Math.abs(x + 0.5 - fx) - q.b * 0.55) / Math.max(1, weit - q.b * 0.55));
    const buckel = (fbm(x / 46, 3, 3, q.seed + 9) - 0.5) * (18 + q.b * 0.4) * glatt(0, 0.15, t);
    return OBEN + (q.bogen - OBEN) * (1 - (1 - (1 - t) ** 1.55) ** 0.72) * glatt(1, 0.85, t) + buckel * glatt(1, 0.8, t);
  });
  for (const [dx, b] of q.neben ?? []) saeule(R, fx + dx, { b, oben: OBEN, unten: FUSS - 2, seed: q.seed + Math.round(dx), z: -q.b * 0.3 });
  saeule(R, fx, { b: q.b, oben: OBEN, unten: FUSS, seed: q.seed, taille: q.taille, neig: (r() - 0.5) * q.b * 0.4 });
  // Das Gewölbe kommt nach den Pfeilern und wächst weich um sie herum
  R.masse((x, y) => kante[Math.floor(x)] - y, { rund: Math.min(60, q.b * 0.9 + 16), amp: 14 + q.b * 0.4, sx: 40 + q.b * 0.5, sy: 70 + q.b * 0.6, seed: q.seed + 2, fac: 0.14, gross: q.b * 0.3, k: 44, z: -14 });
  haenger(R, kante, q.zapfen[0], q.zapfen[1], q.seed + 3, { frei: (x) => Math.abs(x - fx) < q.b * 0.9 || kante[Math.floor(x)] < OBEN + 24 });
  for (const [dx, l] of q.steher ?? []) steher(R, fx + dx, FUSS, l, l * 0.2 + 3, q.seed + Math.round(l), q.b * 0.4);
  const b = maleFels(R, { seed: q.seed + 5, moos: q.moos, blaettchen: 26 * q.moos, strich: q.strich, fuge: 0.1, form: 0.75, dunkel: (_x, y) => 0.72 + 0.28 * glatt(OBEN, 260, y), werte: alsStamm });
  return { farbe: b.ebene(), fx, fy: GEH - OBEN };
}

const TIEF: Form[] = [
  { b: 13, links: 90, rechts: 70, bogen: 190, seed: 41, zapfen: [10, 46], moos: 0.3, strich: 0.62 },
  { b: 8, links: 60, rechts: 80, bogen: 160, seed: 52, zapfen: [8, 40], moos: 0.3, strich: 0.6 },
  { b: 18, links: 100, rechts: 110, bogen: 220, seed: 63, zapfen: [12, 60], moos: 0.35, strich: 0.65, neben: [[30, 7]] },
  { b: 10, links: 80, rechts: 60, bogen: 150, seed: 74, zapfen: [8, 70], moos: 0.3, strich: 0.6, steher: [[-26, 60]] },
];

const MITTE: Form[] = [
  { b: 34, links: 190, rechts: 170, bogen: 250, seed: 161, zapfen: [22, 80], moos: 0.55, strich: 0.75, neben: [[-74, 15]] },
  { b: 24, links: 150, rechts: 190, bogen: 210, seed: 172, zapfen: [20, 100], moos: 0.5, strich: 0.72, steher: [[52, 86], [74, 48]] },
  { b: 40, links: 210, rechts: 180, bogen: 270, seed: 183, zapfen: [24, 90], moos: 0.6, strich: 0.78, neben: [[78, 14]], steher: [[-70, 60]] },
  { b: 19, links: 150, rechts: 140, bogen: 180, seed: 194, zapfen: [18, 120], moos: 0.5, strich: 0.7 },
];

const VORN: Form[] = [
  { b: 92, links: 360, rechts: 330, bogen: 250, seed: 273, zapfen: [18, 130], moos: 0.62, strich: 0.95, taille: 0.8, neben: [[-156, 36]], steher: [[128, 92]] },
  { b: 122, links: 340, rechts: 390, bogen: 290, seed: 284, zapfen: [18, 150], moos: 0.66, strich: 1, taille: 0.84, steher: [[-168, 70], [160, 118]] },
  { b: 72, links: 300, rechts: 280, bogen: 210, seed: 295, zapfen: [16, 170], moos: 0.6, strich: 0.92, taille: 0.78, neben: [[118, 28]] },
  { b: 84, links: 340, rechts: 310, bogen: 240, seed: 306, zapfen: [18, 120], moos: 0.64, strich: 0.95, taille: 0.8, neben: [[-138, 30], [140, 22]], steher: [[-180, 60]] },
];

export const saeulen = [...familie('saeule-tief', TIEF, male), ...familie('saeule-mitte', MITTE, male), ...familie('saeule-vorn', VORN, male)];
