// Grubengeist: Schweben mit pendelnder Laterne, Flug, Laternenhieb mit Schrei, Verlöschen. Die Wellen der Schleppe laufen je Umlauf genau einmal durch.
import { glatt } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { STAND, type Pose } from './ghostPose';

export const schwebt = (u: number): Pose => ({
  ...STAND, x: 10 * welle(u, 1, 0.3), y: -8 - 26 * welle(u), bw: STAND.bw + 3 * welle(u, 1, 0.2), kw: STAND.kw + 6 * welle(u, 1, 0.36), maul: 0.4 + 0.24 * welle(u, 1, 0.5),
  aw: STAND.aw + 5 * welle(u, 1, 0.14), al: STAND.al + 8 * welle(u, 1, 0.6), pendel: 8 + 9 * welle(u, 1, 0.45), licht: 1 + 0.1 * welle(u, 2, 0.1), nw: STAND.nw + 7 * welle(u, 1, 0.25), nl: STAND.nl + 12 * welle(u, 1, 0.5), nd: STAND.nd + 14 * welle(u, 1, 0.4), ph: u,
});

export const fliegt = (u: number): Pose => ({
  ...STAND, x: 12 * welle(u, 1, 0.1), y: 34 - 30 * welle(u), bw: 27 + 4 * welle(u, 1, 0.22), kw: -21 + 5 * welle(u, 1, 0.4), maul: 0.6 + 0.2 * welle(u, 1, 0.3),
  aw: 103 + 6 * welle(u, 1, 0.16), al: 344, pendel: -9 + 10 * welle(u, 1, 0.4), licht: 1.05 + 0.1 * welle(u, 2), nw: 45 + 9 * welle(u, 1, 0.3), nl: 270 + 14 * welle(u, 1, 0.6), nd: 12 + 13 * welle(u, 1, 0.45), zug: 1.02 + 0.08 * welle(u, 1, 0.5), wind: 0.95, ph: u, lang: 1.08,
});

/** Die Laterne trifft auf Bild 7. */
export const HIEB = 7;
export const HIEBBILDER = 16;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, {}],
  // Er sinkt ein und holt die Laterne über den Helm nach hinten
  [1.9, { x: -30, y: 24, bw: 1, kw: 6, maul: 0.15, aw: 138, al: 322, pendel: 26, licht: 0.7, nw: 64, nl: 256, zug: 0.4 }],
  [3, { x: -58, y: -14, bw: -9, kw: 8, maul: 0.4, aw: 160, al: 344, pendel: 120, licht: 0.95, sf: 40, ef: -0.4, nw: 82, nl: 290, zug: 0.12 }, 'gerade'],
  // Der Leib biegt sich fortlaufend zurück, die Schleppe schwingt nach vorn, das Licht wächst
  [4, { x: -84, y: -42, bw: -18, kw: 14, maul: 0.7, aw: 203, al: 300, pendel: 214, licht: 1.3, sf: 104, ef: 0.9, nw: 94, nl: 314, nd: 8, zug: -0.1 }, 'gerade'],
  [5, { x: -100, y: -58, bw: -29, kw: 21, maul: 0.95, aw: 224, al: 290, pendel: 248, licht: 1.8, ef: 1, nw: 104, nl: 330, zug: -0.36 }, 'aus'],
  // Umkehr: Der Leib kippt schon nach vorn, der Arm steht über dem Helm, die Laterne hängt noch zurück
  [6, { x: -4, y: -12, bw: -1, kw: 0, maul: 1.1, aw: 171, al: 348, pendel: 214, licht: 1.9, sf: 30, ef: 0.1, nw: 44, nl: 300, nd: -4, zug: 0.02 }, 'gerade'],
  // Hieb: Arm und Laterne strecken sich nach vorn, die Klaue reißt hinter den Rücken
  [HIEB, { x: 112, y: 50, bw: 29, kw: -22, maul: 1.15, aw: 77, al: 344, pendel: 92, licht: 2, sf: 0, ef: -1, nw: -42, nl: 296, nd: -20, zug: 0.86 }, 'gerade'],
  [8, { x: 130, y: 74, bw: 34, aw: 62, pendel: 52, licht: 1.5, maul: 0.9, nw: -48, zug: 1.05 }, 'aus'],
  [9.6, { x: 120, y: 58, bw: 27, kw: -16, aw: 62, al: 320, pendel: -26, licht: 1, maul: 0.5, nw: 4 }],
  [12, { x: 56, y: 6, bw: 13, kw: -4, aw: 88, al: 310, pendel: 22, nw: 50, nl: 268, nd: 10, zug: 0.7 }],
  [14, { x: 14, y: -26, bw: 6, aw: 104, pendel: -14, maul: 0.42 }],
  [16, { ...STAND, y: -34 }, 'aus'],
];
/** Anfang und Ende treffen die Schwebe, der Hieb verschiebt nur die Haltung dazwischen. */
export function schlaegt(i: number): Pose {
  const h = stuetzen(ANGRIFF, { ...STAND, y: -34 }, i), bebt = Math.sin(i * 8.5) * glatt(3.6, 4.6, i) * glatt(6.4, 5.8, i);
  return { ...h, kw: h.kw + 3 * bebt, pendel: h.pendel + 4 * bebt, ph: i / 16 };
}

/** Tod: Der Treffer reißt ihn hoch, die Laterne verlischt, dann stürzt die leere Hülle zu Boden. */
const STERBEN: Stuetze<Pose>[] = [
  [0, { y: -34 }],
  [1.5, { x: -78, y: -92, bw: -24, kw: -16, maul: 1.2, aw: 126, al: 344, pendel: 40, licht: 1.8, nw: 108, nl: 330, nd: 10, zug: -0.25 }, 'aus'],
  [3.6, { x: -104, y: -60, bw: -8, kw: 6, maul: 0.9, aw: 88, al: 300, pendel: -18, licht: 0.95, nw: 60, nl: 280, zug: 0.1 }],
  [6.15, { x: -99, y: 200, bw: 17, kw: 15, maul: 0.6, aw: 62, al: 300, pendel: 2, licht: 0.8, nw: 36, nl: 296, zug: 0.85, wind: 0.65, lang: 0.93 }, 'wucht'],
  // Aufprall: Das Licht bricht ein, flackert ein letztes Mal und ist aus
  [7.38, { x: -96, y: 340, bw: 28, kw: 18, maul: 0.5, aw: 52, pendel: 10, licht: 0.22, nw: 28, nl: 300, zug: 1.1, wind: 0.5, lang: 0.9 }, 'gerade'],
  [8.62, { y: 372, bw: 44, kw: 10, aw: 66, al: 320, pendel: 62, licht: 0.62, nw: 40, wind: 0.25, maul: 0.3 }, 'aus'],
  [9.85, { licht: 0.06 }, 'gerade'],
  [11, { licht: 0 }, 'gerade'],
  [16, { y: 392, bw: 48, kw: 12, wind: 0.1 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), ph: i / 16 });
