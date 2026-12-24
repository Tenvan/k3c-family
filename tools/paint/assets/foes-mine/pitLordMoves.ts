// Gruben-Fürst: Er stützt sich auf die Hacke und wacht. Mahlender Atem, ein Hieb über den Kopf hinweg, ein Ruf, der den Schacht beben lässt, und der Einsturz.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { STIEL, type Haltung } from './pitLordPose';

export const STAND: Haltung = {
  hx: 0, hy: 0, bw: 10, atem: 0, kx: 236, ky: -700, kw: 2, maul: 0, sx: 698, sy: -690, pw: 6, griff: 955, hinter: 0, nx: -400, ny: -390, nd: 0, zwei: 0, nab: 215, rad: 0,
  tw: -16, lw: 0, glut: 0.7, weh: 0, beben: 0, los: 0, hebt: 0, wog: 0, phase: 0,
};
export const STANDBILDER = 12;

/** Stand: Buckel, Schultern, Brust und Kopf heben sich nacheinander, der Kern glüht mit, die Lampe pendelt, die freie Hand ballt sich. */
export function steht(u: number): Haltung {
  const a = 0.5 - 0.5 * welle(u);
  return {
    ...STAND, atem: a, wog: 1, phase: u, hy: -12 * a, bw: STAND.bw + 1.8 * welle(u, 1, 0.3), kx: STAND.kx + 10 * welle(u, 1, 0.6), kw: STAND.kw + 5 * welle(u, 1, 0.42), maul: 0.16 * a,
    sx: STAND.sx + 5 * welle(u, 1, 0.3), sy: STAND.sy - 16 * a, pw: STAND.pw + 1.4 * welle(u, 1, 0.45), nx: STAND.nx + 14 * welle(u, 1, 0.4), ny: STAND.ny - 26 * a, nd: 9 * welle(u, 1, 0.55),
    tw: STAND.tw + 1.6 * welle(u, 1, 0.4), lw: 10 * welle(u, 1, 0.65), glut: 0.55 + 0.5 * a, weh: 4 * welle(u, 1, 0.7), rad: 3 * welle(u, 1, 0.35),
  };
}

/** Auf diesem Bild schlägt die Hacke in den Boden. */
export const SCHLAG = 6;
export const SCHLAGBILDER = 14;
const SCHLAEGE: Stuetze<Haltung>[] = [
  [0, {}],
  // Er duckt sich, die freie Hand packt mit zu
  [1.1, { hx: 40, hy: 34, bw: 22, kw: 4, sx: 560, sy: -710, pw: 4, griff: 920, hinter: 1, zwei: 1, nab: 120, nx: 300, ny: -600, rad: 14, glut: 0.45, lw: -12, weh: -5 }],
  // Beide Arme reißen die Hacke hoch, die nahe Hand rutscht dabei am Stiel nach oben; das Rad dreht mit der Schulter nach hinten
  [2.1, { hx: -10, hy: 4, bw: 4, kw: 2, maul: 0.3, sx: 330, sy: -1330, pw: -36, griff: 740, hinter: 1, nab: -150, rad: -34, tw: -14, lw: 12, glut: 0.9, weh: 6 }],
  [3.2, { hx: -60, hy: -14, bw: -8, kx: 250, ky: -665, kw: -4, maul: 0.7, sx: 110, sy: -1570, pw: -62, griff: 620, nab: -230, rad: -70, tw: -4, lw: 14, glut: 1.2, weh: 10 }],
  [4.5, { hx: -74, hy: -20, bw: -12, kw: -8, maul: 1, sx: 20, sy: -1560, pw: -80, griff: 610, rad: -84, tw: -2, lw: 6, glut: 1.6, weh: 4 }, 'aus'],
  // Der Leib wirft sich nach vorn, die Hacke hängt noch nach
  [5, { hx: 10, hy: -6, bw: 4, kw: -4, sx: 280, sy: -1560, pw: -38, griff: 560, nab: -110, rad: -60, lw: 20, weh: -8 }, 'wucht'],
  [5.25, { hx: 44, bw: 10, sx: 470, sy: -1450, pw: -6, griff: 590, nab: -40, hinter: 0.6 }, 'gerade'],
  [5.5, { hx: 76, hy: 14, bw: 16, sx: 640, sy: -1180, pw: 34, griff: 650, nab: 70, hinter: 0, rad: -10 }, 'gerade'],
  [5.75, { hx: 100, hy: 28, bw: 21, sx: 610, sy: -800, pw: 70, griff: 710, nab: 170 }, 'gerade'],
  [SCHLAG, { hx: 124, hy: 42, bw: 26, ky: -690, kw: -14, maul: 0.9, sx: 470, sy: -430, pw: 101, griff: 760, nab: 250, rad: 26, tw: -2, lw: -34, glut: 2, weh: -16, beben: 1 }, 'gerade'],
  [7, { hy: 58, bw: 28, kw: -4, sy: -414, rad: 32, tw: -8, lw: -46, weh: 14, beben: 0.7 }, 'aus'],
  [8.4, { hx: 112, hy: 48, bw: 24, kw: 2, maul: 0.4, sx: 462, sy: -424, pw: 100, rad: 24, tw: -18, lw: 26, glut: 1.2, weh: -8, beben: 0.2 }],
  // Er reißt die Spitze aus dem Boden
  [9.4, { hx: 70, hy: 30, bw: 14, kw: 8, sx: 500, sy: -600, pw: 82, griff: 800, rad: 8, lw: 30, beben: 0 }, 'wucht'],
  [10.5, { hx: 40, hy: 20, bw: 12, sx: 570, sy: -740, pw: 46, griff: 880, zwei: 0.9, nx: 0, ny: -470 }, 'gerade'],
  [11.8, { hx: 10, hy: 6, bw: 8, ky: -700, maul: 0.1, sx: 668, sy: -760, pw: 16, griff: 945, zwei: 0, nx: -300, ny: -430, nd: 0, rad: 0, tw: -14, lw: -18, glut: 0.8, weh: 4 }],
  [13, { hx: 0, hy: 6, bw: 11, kx: 236, kw: 4, sx: 698, sy: -686, pw: 6, griff: 955, nx: -404, ny: -380, tw: -17, lw: 9, weh: -2 }, 'wucht'],
  [14, STAND],
];
export const schlaegt = (i: number): Haltung => ({ ...stuetzen(SCHLAEGE, STAND, i), los: 0 });

/** Ruf: Er rammt die Hacke zweimal in den Boden; beim zweiten Mal brüllt er in den Nacken, der freie Arm hebt sich zur Seite, der Kern lodert, ringsum steigt Gestein auf. */
export const RUFBILDER = 14;
/** Auf diesem Bild ist der Ruf am stärksten: Hier erscheinen die Gerufenen. */
export const RUF = 6;
/** Hier schlägt das Stielende auf. */
export const RAMMT = [3.4, RUF];
const RUFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [2.2, { hx: 10, hy: -16, bw: 4, kw: 10, sx: 644, sy: -950, pw: -2, nx: -340, ny: -470, nd: 30, rad: -8, glut: 0.3, lw: 14, weh: 6 }],
  [RAMMT[0], { hx: 20, hy: 34, bw: 16, kw: 14, sx: 698, sy: -672, pw: 6, nx: -430, ny: -450, nd: 0, rad: 10, tw: -8, lw: -24, glut: 0.9, weh: -12, beben: 0.8, hebt: 0.06 }, 'gerade'],
  [4.8, { hx: -4, hy: -12, bw: 3, kw: -2, maul: 0.35, sx: 640, sy: -860, pw: -1, nx: -620, ny: -680, nd: 10, rad: -14, tw: -14, lw: 18, glut: 0.8, weh: 10, beben: 0.3, hebt: 0.24 }],
  [RUF, { hx: -10, hy: 8, bw: -2, kx: 206, ky: -712, kw: -18, maul: 1, sx: 690, sy: -668, pw: 5, nx: -820, ny: -980, nd: 26, rad: -30, tw: -8, lw: -22, glut: 2, weh: -10, beben: 1.3, hebt: 0.48 }, 'gerade'],
  // Er wächst, solange er brüllt
  [7.2, { hx: -26, hy: -26, bw: -7, kx: 164, ky: -724, kw: -30, nx: -880, ny: -1170, nd: 44, rad: -42, tw: -12, lw: 14, weh: 12, hebt: 0.7 }, 'aus'],
  [9, { hx: -30, hy: -34, bw: -9, kx: 156, kw: -35, maul: 1.08, nx: -880, ny: -1215, nd: 58, rad: -46, tw: -10, lw: 16, glut: 2.1, weh: 8, beben: 1.5, hebt: 1 }],
  [10.8, { hx: 6, hy: 34, bw: 15, kx: 236, ky: -700, kw: 10, maul: 0.25, sx: 698, sy: -680, pw: 6, nx: -440, ny: -450, nd: 10, rad: 8, tw: -10, lw: -26, glut: 1.1, weh: -14, beben: 0.6, hebt: 1.22 }, 'wucht'],
  [12.4, { hy: -4, bw: 9, kw: 1, maul: 0.05, sy: -692, nx: -400, ny: -396, nd: 0, rad: 0, tw: -17, lw: 14, glut: 0.8, weh: 5, beben: 0, hebt: 1.5 }],
  [14, { ...STAND, hebt: 1.6 }],
];
/** Der gerammte Stiel federt um sein Ende im Boden und zittert, solange er brüllt. */
function federt(h: Haltung, i: number): Partial<Haltung> {
  if (i < RUF || i > 9.6) return {};
  const pw = h.pw + 3.4 * Math.exp(-(i - RUF) * 0.55) * Math.cos(Math.PI * i) - 0.9 * (i - RUF), w = (pw * Math.PI) / 180, lang = STIEL - h.griff;
  return { pw, sx: 619 + lang * Math.sin(w), sy: 28 - lang * Math.cos(w) };
}
export function ruft(i: number): Haltung {
  const h = stuetzen(RUFEN, STAND, i), bebt = h.maul > 0.7 ? Math.cos(Math.PI * i) : 0;
  return { ...h, ...federt(h, i), los: 0, hx: h.hx + 8 * bebt, kw: h.kw + 3 * bebt, ny: h.ny + 16 * bebt, lw: h.lw + 12 * bebt, glut: h.glut + 0.25 * h.maul * Math.sin(i * 2.6), weh: h.weh + 5 * bebt };
}

export const TODBILDER = 15;
export const TODTAKT = 12;
/** Ab hier halten die Blöcke nicht mehr zusammen. */
const LOS = 3.4;
/** Bild, auf dem der Haufen am Boden liegt. */
export const AUFPRALL = 8;
const STERBEN: Stuetze<Haltung>[] = [
  [0, { glut: 1 }],
  [1.4, { hx: -40, rad: -20, hy: -20, bw: -8, kw: -24, maul: 1, sx: 646, sy: -720, pw: -2, nx: -520, ny: -640, nd: 20, tw: -10, lw: 12, glut: 2.2, beben: 1, weh: 14 }, 'aus'],
  // Die Knie geben nach, er sackt an der Hacke herunter
  [3.4, { hx: 20, hy: 110, bw: 16, kw: 16, maul: 0.5, sx: 656, sy: -690, pw: 3, nx: -380, ny: -300, nd: 0, tw: -6, lw: -30, glut: 1.4, beben: 1.4, weh: -14 }, 'wucht'],
];
export const stirbt = (i: number): Haltung => ({ ...stuetzen(STERBEN, STAND, Math.min(i, LOS)), hinter: i > LOS ? 1 : 0, beben: i < LOS ? klemme(i) * 1.4 : 0, los: Math.max(0, i - LOS) / TODTAKT });
