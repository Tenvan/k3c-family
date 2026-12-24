// Feuergeist: schwebt, zieht mit wehender Flamme dahin, schleudert Feuer; am Ende erlischt die Flamme und die Rüstung fällt.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { STAND, type Pose } from './spiritPose';

export function schwebt(p: number): Pose {
  return {
    ...STAND, y: -26 - 26 * welle(p, 1, 0.1), bw: 3 + 1.6 * welle(p, 1, 0.35), pw: 4 * welle(p, 1, 0.55), kw: 2.4 * welle(p, 1, 0.45), vy: STAND.vy + 24 * welle(p, 1, 0.25), vx: STAND.vx + 10 * welle(p, 1, 0.5), vd: 10 + 4 * welle(p, 1, 0.3),
    ny: STAND.ny + 22 * welle(p, 1, 0.4), nx: STAND.nx - 14 * welle(p, 1, 0.6), zug: 0.12 + 0.05 * welle(p, 1, 0.7), ph: p,
  };
}

/** Er wirft sich nach vorn und zieht die Flamme hinter sich her. */
export function zieht(p: number): Pose {
  return {
    ...STAND, y: -20 - 30 * welle(p, 1, 0.1), bw: 17 + 2 * welle(p, 1, 0.3), pw: 20 + 5 * welle(p, 1, 0.5), kw: -8 + 2 * welle(p, 1, 0.4), vx: 610 + 24 * welle(p, 1, 0.35), vy: -930 + 26 * welle(p, 1, 0.2), vd: 26 + 5 * welle(p, 1, 0.3),
    nx: -560 - 20 * welle(p, 1, 0.55), ny: -560 + 34 * welle(p, 1, 0.45), nd: 208, nf: 0.3, kugel: 0.9, zug: 1 + 0.12 * welle(p, 1, 0.6), ph: p,
  };
}

/** Das Feuer verlässt die Hand auf Bild 8 (0,5 s), wie der Pfeil des Goblinschützen. */
export const WURF = 8;
const ANGRIFF: Stuetze<Pose>[] = [
  [0, { y: -30 }],
  [2, { x: -20, y: 16, bw: -3, pw: 6, kw: 2, vx: 380, vy: -1390, vd: -18, vf: 0.2, nx: -340, ny: -640, dreh: 0.35, kugel: 1.12, zug: 0, schopf: 0.75 }],
  // Die Hand holt weit nach hinten aus, die Kugel wächst bis zum Wurf stetig
  [4, { x: -70, y: -14, bw: -14, pw: 13, kw: 9, vx: -270, vy: -1400, vd: -52, nx: 60, ny: -800, nd: 100, nf: 0.2, dreh: 1, kugel: 1.35, ab: 150, zug: -0.1, schopf: 0.4 }],
  [7, { x: -110, y: -46, bw: -20, pw: 16, kw: 13, vx: -310, vy: -1340, vd: -66, nx: 130, ny: -860, kugel: 1.95, zug: -0.2, schopf: 0.32, feuer: 1.12 }, 'gerade'],
  [WURF, { x: 170, y: 24, bw: 33, pw: -14, kw: -18, vx: 730, vy: -930, vd: 78, vf: 0, nx: -470, ny: -600, nd: 214, nf: 0.8, dreh: 0, kugel: 1.85, ab: 135, zug: 0.8, schopf: 0.8, feuer: 1.1 }, 'wucht'],
  [9.2, { x: 190, y: 50, bw: 38, pw: -4, kw: -20, vx: 620, vy: -600, vd: 134, kugel: 0, ab: 120, zug: 0.4, feuer: 0.9 }, 'aus'],
  [11.4, { x: 110, y: 14, bw: 18, pw: 6, kw: -6, vx: 540, vy: -740, vd: 90, nx: -420, ny: -560, nd: 184, zug: 0.05, schopf: 0.9 }],
  [13.8, { x: 10, y: -36, bw: 2, pw: 2, kw: 2, vx: 600, vy: -1090, vd: 16, kugel: 0.6, zug: 0.1, feuer: 1, schopf: 1 }],
  [16, { ...STAND, y: -30 }],
];
export const wirft = (i: number): Pose => ({ ...stuetzen(ANGRIFF, STAND, i), ph: i / 16 });

/** Bilder je Sekunde des Tods; die Rüstung birst bei Bild 4. */
export const TODFPS = 16;
export const BRUCH = 4;
const STERBEN: Stuetze<Pose>[] = [
  [0, { y: -20 }],
  [1.4, { x: -90, y: -40, bw: -20, pw: 16, kw: -16, vx: 500, vy: -1290, vd: -10, nx: -520, ny: -860, nd: 230, nf: 0, kugel: 0.5, zug: -0.6, feuer: 1.3 }, 'aus'],
  [BRUCH, { x: -70, y: -70, bw: -9, pw: 6, kw: -26, vx: 540, vy: -1080, nx: -560, ny: -760, kugel: 0, zug: 0, feuer: 1.35 }],
  [9, { y: -40, kw: 0, feuer: 0.55 }, 'wucht'],
  [13, { feuer: 0.12 }],
  [16, { feuer: 0 }],
];
export const stirbt = (i: number): Pose => ({ ...stuetzen(STERBEN, STAND, i), ph: klemme(i / 16), bersten: Math.max(0, i - BRUCH) / TODFPS });
