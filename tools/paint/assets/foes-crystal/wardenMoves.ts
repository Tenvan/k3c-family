// Kristallherz-Wächter: Atmen mit pulsierendem Herzen, Schlag mit dem Stützarm, Ruf mit geöffneter Brust und der Einsturz.
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { KNOECHEL, type Haltung } from './wardenPose';

export const STAND: Haltung = {
  hx: 0, hy: -846, bw: 4, atem: 0, kx: 452, ky: -330, kw: 6, maul: 0.12, horn: 0, nx: -520, ny: -330, nd: 6, vx: 700, vy: -136, vd: -10, ev: 1, anx: 150, any: -KNOECHEL, afx: -300, afy: -KNOECHEL,
  krn: 0.08, krv: 0, sx: 0, sy: 0, sw: 0, offen: 0, glut: 0.75, phase: 0, wog: 1, seit: 0, bruch: 0, stoss: 0, beben: 0,
};
/** Stand: Der Leib hebt und senkt sich über dem Stützarm, Türme, Kopf und freie Faust ziehen nach, das Herz schlägt. */
export function steht(u: number): Haltung {
  const a = 0.5 - 0.5 * welle(u);
  return { ...STAND, atem: a, hy: STAND.hy - 26 * a, bw: STAND.bw + 1.8 * welle(u, 1, 0.3), kx: STAND.kx + 14 * welle(u, 1, 0.6), kw: STAND.kw + 5 * welle(u, 1, 0.4), maul: 0.08 + 0.26 * a, ny: STAND.ny - 30 * (0.5 - 0.5 * welle(u, 1, 0.2)), nx: STAND.nx + 16 * welle(u, 1, 0.45), nd: STAND.nd + 4 * welle(u, 1, 0.5), krn: 0.05 + 0.14 * a, offen: 0.04 + 0.14 * a, glut: 0.55 + 0.5 * a ** 1.5, phase: u };
}

/** Die Stützfaust trifft auf Bild 6 den Boden, gut 5 Units vor dem Fußpunkt; dort schießen Kristalle empor. */
export const SCHLAG = 6;
export const SCHLAGBILDER = 14;
const SCHLAEGE: Stuetze<Haltung>[] = [
  [0, {}],
  [1.4, { hx: -16, hy: -800, bw: 12, kw: 20, maul: 0, glut: 0.45, nx: -490, ny: -290 }, 'aus'],
  // Er bäumt sich auf und stemmt den Stützarm hoch vor die Stirn; der nahe Arm schwingt als Gegengewicht nach vorn, die Hörner legen sich an
  [2.6, { hx: -60, hy: -862, bw: -6, kw: 2, maul: 0.5, horn: 5, vx: 960, vy: -680, vd: -72, ev: 0.4, glut: 0.9, nx: -430, ny: -320, nd: -8, offen: 0.2 }],
  [3.5, { hx: -96, hy: -900, bw: -12, kw: -7, horn: 12, vx: 900, vy: -1420, vd: -132, ev: 0, nx: -390, nd: -14, maul: 0.8 }, 'gerade'],
  [4.7, { hx: -112, hy: -914, bw: -15, kw: -8, horn: 16, vx: 640, vy: -1735, vd: -172, ev: -0.5, maul: 1, glut: 1.5, nx: -380, ny: -350, nd: -18, krn: 0.3, offen: 0.4 }, 'aus'],
  [5.2, { hx: -20, hy: -880, bw: -4, vx: 780, vy: -1670, vd: -156, nx: -430 }, 'wucht'],
  [5.5, { hx: 70, hy: -850, bw: 8, vx: 1000, vy: -1340, vd: -112, ev: -0.2, nx: -520, ny: -390, nd: 10 }, 'gerade'],
  [5.75, { hx: 130, hy: -812, bw: 15, vx: 1130, vy: -780, vd: -66, ev: 0.3 }, 'gerade'],
  [SCHLAG, { hx: 180, hy: -772, bw: 21, kx: 446, kw: -10, horn: 0, vx: 1120, vy: -132, vd: -16, ev: 0.7, nx: -620, ny: -500, nd: 40, krn: 0.6, glut: 1.7, maul: 0.9, beben: 1 }, 'gerade'],
  [7, { hy: -756, bw: 24, kw: 0, nx: -640, ny: -540, nd: 48, beben: 0.7 }, 'aus'],
  [8.8, { hx: 168, hy: -766, bw: 21, maul: 0.5, glut: 1, nx: -500, ny: -330, nd: 4, krn: 0.1, beben: 0.1 }, 'wucht'],
  [11.2, { hx: 40, hy: -834, bw: 6, kx: 452, kw: 8, vx: 860, vy: -330, vd: -30, ev: 1, glut: 0.8, maul: 0.2, offen: 0, beben: 0 }],
  [12.8, { hx: 4, hy: -838, bw: 5, vx: 706, vy: -136, vd: -10 }, 'wucht'],
  [14, { ...STAND }],
];
/** Die Kristalle brechen mit dem Treffer durch und zerspringen, wenn er die Faust löst. */
const BRICHT = 10.1;
export function schlaegt(i: number): Haltung {
  const h = stuetzen(SCHLAEGE, STAND, i), v = stuetzen(SCHLAEGE, STAND, Math.max(0, i - 1));
  return { ...h, sx: 0.55 * (v.hx - h.hx), sy: 0.55 * (v.hy - h.hy), sw: 0.5 * (v.bw - h.bw), phase: i / SCHLAGBILDER, stoss: 1, seit: i < SCHLAG ? 0 : i - SCHLAG + 1.25, bruch: Math.max(0, i - BRICHT) };
}

/** Ruf: Er sammelt Licht, richtet sich auf, die Brustplatten weichen vom Herzen; ringsum wachsen Kristalle. */
export const RUFBILDER = 14;
export const RUFBILD = 5;
/** Hier fällt der Stützarm zurück auf den Boden. */
export const NIEDER = 11;
/** Kurz vor Bild 3 reißt der Boden; der Aufprall der Faust lässt die Kristalle zerspringen. */
const REISST = 2.7, SPRINGT = 10.7;
const RUFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [2.2, { hx: 10, hy: -786, bw: 13, kw: 26, maul: 0, glut: 0.3, offen: -0.06, nx: -470, ny: -260, nd: -8 }],
  [3.6, { hx: -30, hy: -856, bw: -2, kw: 2, maul: 0.5, glut: 1, offen: 0.4, vx: 860, vy: -500, vd: -52, ev: 0.7, nx: -660, ny: -520, nd: 44, krn: 0.6 }, 'gerade'],
  [RUFBILD, { hx: -70, hy: -900, bw: -12, kw: -14, maul: 1, glut: 1.7, offen: 0.8, vx: 870, vy: -810, vd: -86, ev: 0.3, nx: -760, ny: -780, nd: 78, krn: 1, krv: 0.5, beben: 0.5 }, 'aus'],
  // Solange er ruft, wächst er: Arme, Kopf und Brust steigen weiter
  [9, { hx: -92, hy: -940, bw: -15, kx: 440, ky: -360, kw: -28, offen: 1.25, vx: 850, vy: -1240, vd: -126, ev: 0, nx: -770, ny: -1010, nd: 104, krv: 0.5, beben: 1.2 }, 'gerade'],
  [10, { hx: -40, hy: -880, bw: -4, kw: 0, vx: 900, vy: -760, vd: -70, ev: 0.6, nx: -700, ny: -640, nd: 50, krn: 0.7, krv: 0.2, offen: 0.6 }, 'wucht'],
  [NIEDER, { hx: 10, hy: -800, bw: 10, kx: 452, ky: -330, kw: 14, maul: 0.3, glut: 1, offen: 0, vx: 706, vy: -132, vd: -10, ev: 1, nx: -520, ny: -300, nd: 4, krn: 0.1, krv: 0, beben: 0.6 }, 'gerade'],
  [14, { ...STAND }, 'aus'],
];
export function ruft(i: number): Haltung {
  const h = stuetzen(RUFEN, STAND, i), z = i > 4.6 && i < 9.4 ? Math.cos(Math.PI * i) : 0;
  return { ...h, kw: h.kw + 2.5 * z, vy: h.vy + 12 * z, ny: h.ny - 12 * z, glut: h.glut + 0.18 * z, phase: i / RUFBILDER, seit: Math.max(0, i - REISST), bruch: Math.max(0, i - SPRINGT) };
}

export const TODBILDER = 16;
export const TODTAKT = 12;
/** Bild, auf dem er in die Knie bricht, auf dem der Stützarm wegbricht, auf dem der Rumpf vornüber aufschlägt und auf dem der große Turm liegt. */
export const KNIET = 3.6, WEGBRICHT = 4.6, LIEGT = 7, TURMLIEGT = 10;
const STERBEN: Stuetze<Haltung>[] = [
  [0, { glut: 1 }],
  [1.3, { hx: -50, hy: -880, bw: -10, kw: -30, maul: 1, glut: 1.7, offen: 0.8, vx: 760, vy: -300, vd: -30, nx: -640, ny: -480, nd: 36, krn: 0.9, beben: 0.8 }, 'aus'],
  [2.6, { hx: -20, hy: -836, bw: 4, kw: 16, maul: 0.5, glut: 0.35, offen: 0.5, vx: 780, vy: -132, vd: -10, nx: -560, ny: -330, nd: 8, krn: 0.4, beben: 0.4 }],
  // Das Herz erlischt, die Knie geben nach
  [KNIET, { hx: 60, hy: -660, bw: 17, kw: 32, maul: 0.3, glut: 0.12, offen: 0.3, vx: 850, vy: -128, vd: 6, nx: -470, ny: -180, nd: -6, beben: 0.6 }, 'wucht'],
  [WEGBRICHT, { hx: 80, hy: -640, bw: 22, kw: 36, beben: 1.2 }, 'aus'],
  // Ohne Stütze kippt der Rumpf vornüber aufs Gesicht
  [6, { hx: 146, hy: -536, bw: 41, kw: 46, nx: -360, ny: -130, nd: 14 }, 'wucht'],
  [LIEGT, { hx: 210, hy: -330, bw: 62, kx: 420, ky: -330, kw: 58, maul: 0.7, nx: -250, ny: -96, nd: 40, beben: 0.8 }, 'gerade'],
  [8, { hy: -352, bw: 59, nx: -220, beben: 0.5 }, 'aus'],
  [9.2, { hx: 220, hy: -300, bw: 64, kw: 66, maul: 0.3, beben: 0 }, 'wucht'],
];
export const stirbt = (i: number): Haltung => ({ ...stuetzen(STERBEN, STAND, i), phase: Math.min(i, KNIET) / TODBILDER, wog: i < 3 ? 1 - i / 3 : 0 });
