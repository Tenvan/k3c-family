// Splitter-Titan: Schweben, Gleiten, Splitterwurf, Ruf und Zerbersten.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import type { Haltung } from './titanPose';

export const STAND: Haltung = {
  hx: 0, hy: -812, bw: 5, schw: -8, kx: 288, ky: -322, kw: 4, maul: 0.15, dorn: 0, nx: -236, ny: -530, nd: 12, vx: 446, vy: -560, vd: -14, krn: 0.25, krv: 0.3, weit: 0.12, glut: 0.75, phase: 0, wog: 1,
  ring: 1, rhoch: 0, rdreh: 0, rk: 1, sam: 0, wurf: 0, flug: 0, ww: 0, seit: 0, bruch: 0, spur: 0, beben: 0, los: 0,
};
/** Schweben: Der Leib steigt und sinkt, die Steine folgen einer nach dem anderen, der Ring dreht um einen Splitter weiter. */
export function steht(u: number): Haltung {
  const a = 0.5 - 0.5 * welle(u);
  return { ...STAND, hy: STAND.hy - 34 * a, bw: STAND.bw + 1.8 * welle(u, 1, 0.3), kw: STAND.kw + 4 * welle(u, 1, 0.4), maul: 0.1 + 0.2 * a, ny: STAND.ny - 38 * (0.5 - 0.5 * welle(u, 1, 0.14)), vy: STAND.vy - 38 * (0.5 - 0.5 * welle(u, 1, 0.18)), nd: STAND.nd + 5 * welle(u, 1, 0.4), vd: STAND.vd - 5 * welle(u, 1, 0.5), schw: STAND.schw + 6 * welle(u, 1, 0.45), weit: 0.06 + 0.24 * a, glut: 0.6 + 0.35 * a, phase: u, rdreh: u / 7 };
}

/** Gleiten: weit vorgelehnt, zwei Schübe je Umlauf; die Arme rudern gegeneinander, der Zapfen schleift hinterher. */
export function gleitet(u: number): Haltung {
  const s = welle(u, 2, 0.08), k = welle(u, 1, 0.05);
  return {
    ...STAND, hx: 60 + 12 * s, hy: STAND.hy + 14 + 26 * welle(u, 2, 0.2), bw: 21 + 3 * s, schw: 12 + 8 * welle(u, 2, 0.3), kx: 306, ky: -294, kw: -6 + 4 * welle(u, 2, 0.32), maul: 0.3 + 0.15 * s,
    nx: -70 + 250 * k, ny: -560 - 70 * Math.abs(Math.sin(Math.PI * 2 * (u - 0.05))), nd: 14 - 34 * k, vx: 350 - 200 * k, vy: -590 - 60 * Math.abs(Math.sin(Math.PI * 2 * (u - 0.05))), vd: -4 + 30 * k, krn: 0.4 + 0.3 * k, krv: 0.4 - 0.3 * k,
    weit: 0.12 + 0.14 * klemme(s), glut: 0.8 + 0.15 * s, phase: u, wog: 0.6, ring: 0.86, rhoch: 60, rdreh: u / 7, spur: 1,
  };
}

/** Der Splitter verlässt die Hand auf Bild 6. */
export const WURFBILD = 6;
export const WURFBILDER = 14;
const WERFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [1.3, { hx: -20, hy: -770, bw: 12, kw: 12, maul: 0, nx: -330, ny: -480, nd: 34, glut: 0.6, sam: 0.25, rhoch: 40, krn: 0.9, vx: 420, vy: -520 }, 'aus'],
  // Die Dornen stellen sich auf, die Hand steht frei dahinter; über ihr fließen die Splitter zu einem Speer zusammen, die ferne Hand zielt
  [3, { hx: -40, hy: -826, bw: -5, schw: 6, kw: 4, maul: 0.4, dorn: 26, nx: -720, ny: -1040, nd: 112, sam: 1, wurf: 0.7, ww: -8, glut: 1, vx: 560, vy: -860, vd: -74, krv: 0.8, weit: 0.2 }],
  [4.6, { hx: -66, hy: -846, bw: -11, schw: 14, kw: 2, maul: 0.8, dorn: 30, nx: -776, ny: -1190, nd: 130, wurf: 1, ww: 2, glut: 1.3, vx: 590, vy: -930, vd: -84, krn: 0.4 }, 'aus'],
  [5, { hx: -44, bw: -6, nx: -690, ny: -1330, nd: 156 }, 'wucht'],
  [5.35, { hx: 6, hy: -838, bw: 3, dorn: 20, nx: -330, ny: -1500, nd: 184, ww: 3, vx: 530, vy: -750, vd: -50, rk: 0 }, 'gerade'],
  [5.7, { hx: 62, hy: -824, bw: 14, schw: -8, dorn: 8, nx: 130, ny: -1440, nd: 222, ww: 5, vx: 400, vy: -640, vd: -20 }, 'gerade'],
  [WURFBILD, { hx: 110, hy: -806, bw: 24, schw: -20, kx: 300, kw: -10, maul: 1, dorn: 0, nx: 470, ny: -1080, nd: 258, krn: 1, ww: 7, flug: 170, glut: 1.5, vx: 260, vy: -560, vd: 6, weit: 0.32 }, 'gerade'],
  // Ab hier zeichnet das Spiel den Splitter selbst
  [WURFBILD + 0.01, { wurf: 0, flug: 0, sam: 0 }],
  [7, { hx: 128, hy: -786, bw: 32, schw: -10, nx: 520, ny: -620, nd: 318, ww: 6, vx: 150, vy: -540 }, 'gerade'],
  [8.6, { hx: 116, hy: -776, bw: 31, schw: 10, nx: 380, ny: -430, nd: 350, maul: 0.5, glut: 0.7, krn: 0.6, weit: 0.24 }, 'aus'],
  [11.4, { hx: 36, hy: -822, bw: 12, schw: 0, kx: 288, nx: -40, ny: -500, nd: 366, vx: 380, vy: -560, rk: 0.7, rhoch: 0, glut: 0.7, weit: 0.12, kw: 6, maul: 0.2 }],
  [14, { ...STAND, nd: STAND.nd + 360 }, 'aus'],
];
export const wirft = (i: number): Haltung => ({ ...stuetzen(WERFEN, STAND, i), phase: i / WURFBILDER, rdreh: i / WURFBILDER / 7 });

/** Ruf: Er sinkt zusammen, dann reißt er die Arme hoch; Splitterring und Bodenkristalle steigen, der Kern gleißt. */
export const RUFBILDER = 14;
export const RUFBILD = 5;
/** Bei Bild 3 reißt der Boden, kurz nach Bild 10 zerspringen die Kristalle; vor Bild 14 sind sie fort. */
const REISST = 2.7, SPRINGT = 10.2;
const RUFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [2.2, { hy: -716, bw: 20, kw: 24, maul: 0, nx: -60, ny: -470, nd: -30, vx: 330, vy: -500, vd: 30, krn: 0, krv: 0, weit: -0.02, glut: 0.35, ring: 0.62, rhoch: 40, schw: 14 }],
  [3.4, { hy: -800, bw: 6, kw: 4, maul: 0.5, nx: -380, ny: -680, nd: 60, vx: 560, vy: -720, vd: -60, krn: 0.6, krv: 0.6, weit: 0.35, glut: 1, ring: 0.9, rhoch: 150 }, 'gerade'],
  [RUFBILD, { hx: -30, hy: -872, bw: -12, kw: -26, maul: 1, nx: -560, ny: -860, nd: 100, vx: 640, vy: -900, vd: -96, krn: 0.8, krv: 0.8, weit: 0.7, glut: 1.6, ring: 1.24, rhoch: 330, schw: -6, beben: 0.4 }, 'aus'],
  // Er wächst, solange er ruft: Hände, Ring und Brustplatten steigen und weichen weiter auseinander
  [9, { hx: -44, hy: -930, bw: -20, kx: 274, ky: -342, kw: -40, nx: -540, ny: -1250, nd: 158, vx: 600, vy: -1290, vd: -156, krn: 1.2, krv: 1.2, weit: 1.05, rhoch: 640, ring: 1.3, beben: 1.1 }, 'gerade'],
  [11, { hx: 0, hy: -776, bw: 12, kx: 288, ky: -322, kw: 10, maul: 0.3, nx: -300, ny: -560, nd: 24, vx: 470, vy: -570, vd: -20, krn: 0.4, krv: 0.4, weit: 0.05, glut: 0.9, ring: 1, rhoch: 40, beben: 0 }],
  [14, { ...STAND }, 'aus'],
];
export function ruft(i: number): Haltung {
  const h = stuetzen(RUFEN, STAND, i), z = i > 4.6 && i < 9.6 ? Math.cos(Math.PI * i) : 0;
  return { ...h, kw: h.kw + 2.5 * z, vy: h.vy + 12 * z, ny: h.ny - 12 * z, glut: h.glut + 0.14 * z, phase: i / RUFBILDER, rdreh: (3 * i) / RUFBILDER / 7, seit: Math.max(0, i - REISST), bruch: Math.max(0, i - SPRINGT) };
}

export const TODBILDER = 14;
export const TODTAKT = 12;
/** Ab hier hält der Kern die Steine nicht mehr. */
export const LOS = 2.6;
const STERBEN: Stuetze<Haltung>[] = [
  [0, { glut: 0.9 }],
  [1.2, { hx: -60, hy: -840, bw: -16, kw: -30, maul: 1, nx: -470, ny: -820, nd: 70, vx: 500, vy: -900, vd: -80, krn: 1, krv: 1, weit: 1, glut: 1.7, ring: 1.3, beben: 0.8 }, 'aus'],
  [LOS, { hx: -60, hy: -800, bw: 2, kw: 12, maul: 0.4, nx: -380, ny: -560, nd: 30, vx: 440, vy: -600, vd: -30, weit: 0.7, glut: 0.15, beben: 1.4 }],
];
/** Der Kern flackert und erlischt, dann stürzt alles in einen Haufen. */
export const stirbt = (i: number): Haltung => ({ ...stuetzen(STERBEN, STAND, Math.min(i, LOS)), phase: Math.min(i, LOS) / TODBILDER, wog: i < LOS ? 1 : 0, beben: i < LOS ? Math.min(i, 1.4) : 0, los: Math.max(0, i - LOS) / TODTAKT, rdreh: Math.min(i, LOS) / 20 });
