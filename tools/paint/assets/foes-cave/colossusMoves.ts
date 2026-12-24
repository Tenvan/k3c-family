// Höhlen-Koloss: Er wacht vor dem Ausgang. Mahlender Atem, ein Schlag mit dem ganzen Gewicht, ein Ruf, der die Steine hebt, und der Einsturz.
import { klemme } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import type { Haltung } from './colossusPose';

export const STAND: Haltung = { hx: 0, hy: 0, bw: 2, atem: 0, kx: 330, ky: -570, kw: 4, maul: 0.1, vx: 530, vy: -172, vd: -6, nx: -500, ny: -166, nd: 6, glut: 0.62, weh: 0, beben: 0, los: 0, hebt: 0, eb: 1, hinter: 0, wog: 0, phase: 0 };

/** Stand: Der Buckel hebt sich, Schultern, Brust und Kopf folgen Block für Block, die Risse glimmen mit dem Atem auf. */
export function steht(u: number): Haltung {
  const a = 0.5 - 0.5 * welle(u);
  return { ...STAND, atem: a, wog: 1, phase: u, hy: -10 * a, bw: STAND.bw + 1.6 * welle(u, 1, 0.3), kx: STAND.kx + 10 * welle(u, 1, 0.6), kw: STAND.kw + 5 * welle(u, 1, 0.38), maul: 0.06 + 0.3 * a, glut: 0.5 + 0.42 * a, vd: STAND.vd + 2.5 * welle(u, 1, 0.45), nd: STAND.nd - 2 * welle(u, 1, 0.55), weh: 7 * welle(u, 1, 0.2) };
}

/** Die Faust trifft auf Bild 6 auf. */
export const SCHLAG = 6;
export const SCHLAGBILDER = 14;
const SCHLAEGE: Stuetze<Haltung>[] = [
  [0, {}],
  [1.2, { hx: -10, hy: 22, bw: 8, kw: 12, maul: 0, glut: 0.4, vx: 560, weh: -6 }],
  // Die Faust geht in weitem Bogen hoch und verschwindet hinter dem Kopf: Augen und Maul bleiben frei
  [2, { hx: -30, hy: 4, bw: -2, kw: 2, maul: 0.3, glut: 0.8, vx: 716, vy: -660, vd: -70, eb: 0.2, weh: 14 }],
  [3.1, { hx: -64, hy: -12, bw: -10, kw: -4, maul: 0.7, glut: 1.1, vx: 520, vy: -1330, vd: -160, eb: -0.9, weh: 12 }],
  [4.4, { hx: -80, hy: -18, bw: -14, kw: -6, maul: 1, glut: 1.45, vx: -36, vy: -1430, vd: -240, eb: -1, hinter: 1, nx: -540, weh: 4 }, 'aus'],
  // Der Leib wirft sich nach vorn, die Faust hängt noch über dem Kopf nach
  [5, { hx: 30, hy: -6, bw: 3, kw: -4, vx: 380, vy: -1470, vd: -176, nx: -500, weh: 20 }, 'wucht'],
  [5.25, { hx: 70, hy: 4, bw: 8, vx: 740, vy: -1290, vd: -136, eb: -0.6, hinter: 0.6 }, 'gerade'],
  [5.5, { hx: 110, hy: 16, bw: 14, vx: 985, vy: -960, vd: -96, eb: -0.2, hinter: 0, ny: -300, nd: 20 }, 'gerade'],
  [5.75, { hx: 143, hy: 30, bw: 19, vx: 1085, vy: -560, vd: -56, eb: 0.2, ny: -390, nd: 28 }, 'gerade'],
  [SCHLAG, { hx: 176, hy: 44, bw: 24, kx: 322, kw: -12, maul: 0.9, vx: 1070, vy: -168, vd: -16, eb: 0.6, nx: -250, ny: -480, nd: 36, atem: 0, glut: 1.8, weh: -26, beben: 1 }, 'gerade'],
  [7, { hy: 60, bw: 26, kw: -2, ny: -450, weh: 20, beben: 0.8 }, 'aus'],
  [8.6, { hx: 160, hy: 54, bw: 22, maul: 0.5, glut: 1.1, nx: -420, ny: -166, nd: 6, weh: -8, beben: 0.2 }, 'wucht'],
  [11, { hx: 60, hy: 18, bw: 8, kw: 6, maul: 0.3, vx: 760, vy: -360, vd: -26, eb: 1, nx: -490, glut: 0.8, weh: 8, beben: 0 }],
  [13, { hx: 2, hy: 6, bw: 3, kx: 330, nx: -500, vx: 534, vy: -172, vd: -6, kw: 6, weh: -4 }, 'wucht'],
  [14, STAND],
];
export const schlaegt = (i: number): Haltung => ({ ...stuetzen(SCHLAEGE, STAND, i), los: 0 });

/** Ruf: Er duckt sich und sammelt Glut, richtet sich auf und brüllt; ringsum steigen Steine aus dem Boden. */
export const RUFBILDER = 14;
/** Auf diesem Bild ist der Ruf am stärksten: Hier erscheinen die Gerufenen. */
export const RUF = 6;
/** Hier fallen die Fäuste zurück auf den Boden. */
export const NIEDER = 10.4;
const RUFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [2.4, { hy: 46, bw: 12, kw: 22, maul: 0, glut: 0.25, vd: -10, nd: 10, weh: -8, beben: 0.3 }],
  [4.6, { hx: -20, hy: -14, bw: -7, kx: 340, ky: -590, kw: -20, maul: 0.9, glut: 1.5, vx: 650, vy: -440, vd: -40, nx: -580, ny: -440, nd: 40, weh: 20, beben: 1, hebt: 0.5 }, 'aus'],
  // Er wächst, solange er brüllt: Leib, Kopf und Fäuste steigen mit den Steinen
  [8.2, { hx: -34, hy: -46, bw: -13, kx: 336, ky: -634, kw: -34, maul: 1.05, vx: 676, vy: -690, vd: -66, nx: -606, ny: -690, nd: 64, weh: 10, hebt: 0.95, glut: 1.8 }, 'gerade'],
  [9.2, { hy: -40, kw: -30, beben: 1.7, hebt: 1.02 }],
  [NIEDER, { hx: 0, hy: 40, bw: 7, kx: 330, ky: -570, kw: 10, maul: 0.3, vx: 540, vy: -168, vd: -6, nx: -506, ny: -162, nd: 6, glut: 1.1, weh: -18, beben: 0.8, hebt: 1.25 }, 'wucht'],
  [14, { ...STAND, hebt: 1.6 }, 'aus'],
];
export function ruft(i: number): Haltung {
  const h = stuetzen(RUFEN, STAND, i);
  // Kurz vor dem Absetzen zittert der ganze Turm
  const zittert = i > 8.4 && i < 9.8 ? Math.cos(Math.PI * i) : 0;
  return { ...h, hx: h.hx + 12 * zittert, kw: h.kw + 3 * zittert, vy: h.vy + 14 * zittert, ny: h.ny - 14 * zittert, los: 0, glut: h.glut + 0.22 * h.maul * Math.sin(i * 2.6), weh: h.weh + 7 * h.maul * Math.sin(i * 2.1) };
}

export const TODBILDER = 15;
export const TODTAKT = 12;
/** Ab hier halten die Blöcke nicht mehr zusammen. */
const LOS = 2.4;
/** Bild, auf dem der Haufen am Boden liegt. */
export const AUFPRALL = 8;
const STERBEN: Stuetze<Haltung>[] = [
  [0, { glut: 1 }],
  [1.8, { hx: -30, hy: -20, bw: -11, kw: -26, maul: 1, vx: 580, vy: -420, vd: -34, nx: -510, ny: -240, nd: 20, glut: 2, beben: 1, weh: 18 }, 'aus'],
  [2.6, { hx: -40, hy: 10, bw: -6, kw: -4, maul: 0.6, vx: 560, vy: -260, vd: -16, glut: 1.3, beben: 1.4, weh: -10 }],
];
export const stirbt = (i: number): Haltung => ({ ...stuetzen(STERBEN, STAND, Math.min(i, 2.6)), beben: i < LOS ? klemme(i) * 1.4 : 0, los: Math.max(0, i - LOS) / TODTAKT });
