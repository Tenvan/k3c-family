// Ratten-Königin: Sie hockt und reibt sich die Pfoten, watschelt mit schwingendem Wanst, wirft sich auf den Feind und kreischt nach ihrem Volk.
import { glatt, klemme } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { TAU } from '../foes/rig';
import { FUSS, schritt, type Haltung } from './ratQueenPose';

const K = FUSS.knoechel;
export const STAND: Haltung = {
  hx: -230, hy: -430, rw: 52, rb: -34, dehn: 1, wx: 30, wy: 0, voll: 1, kw: 12, maul: 0.06, ohr: 0, schnur: 0, krone: 0,
  nx: 520, ny: -735, nd: 14, vx: 610, vy: -770, vd: 22, klaue: 0.35, anx: -150, any: -K, and: 0, afx: 70, afy: -K, afd: 0,
  sw: 176, sk: 13, sa: 0.1, sph: 0, schw: 0, weh: 0, glut: 0.7, zottig: 1, bebt: 0, volk: 0,
};

/** Stand: Sie reibt zweimal je Atemzug die Pfoten, schnuppert, ein Ohr zuckt, der Wanst hebt sich und sackt nach. */
export function steht(u: number): Haltung {
  const a = 0.5 - 0.5 * welle(u), reibt = TAU * 2 * u, schnuppert = Math.sin(TAU * 4 * u) * glatt(0.3, 0.45, u) * glatt(0.95, 0.75, u);
  return {
    ...STAND, hy: STAND.hy - 16 * a, rw: STAND.rw + 2.4 * welle(u, 1, 0.55), dehn: 1 + 0.03 * a, voll: 1 + 0.055 * a, wx: 30 + 16 * a, wy: 24 * welle(u, 1, 0.68), kw: STAND.kw + 5 * welle(u, 1, 0.68) + 1.6 * schnuppert, maul: 0.05 + 0.1 * a, ohr: 0.6 * Math.max(0, welle(u, 1, 0.22)) ** 10, schnur: schnuppert,
    nx: STAND.nx + 26 * Math.cos(reibt), ny: STAND.ny - 20 * a + 20 * Math.sin(reibt), nd: STAND.nd + 7 * Math.sin(reibt), vx: STAND.vx - 24 * Math.cos(reibt), vy: STAND.vy - 20 * a - 18 * Math.sin(reibt), vd: STAND.vd - 7 * Math.sin(reibt),
    sa: 0.16, sph: u, schw: 3 * welle(u, 1, 0.6), weh: 16 * welle(u, 1, 0.75), glut: 0.6 + 0.35 * a,
  };
}

/** Watschelgang: Sie wiegt sich über das Standbein, bei jedem Tritt sackt der Leib; Wanst und Lampe schwingen eine Achtelrunde, der Umhang zwei Bilder später nach. */
export function lauf(u: number, weg: number): Haltung {
  const m = { weg, stand: 0.58, hub: 165 }, n = gangfuss(u, schritt({ ...m, vorn: 130 })), f = gangfuss(u + 0.5, schritt({ ...m, vorn: 240 })), k = welle(u, 1, 0.04);
  return {
    ...STAND, hx: -190, hy: -520 + 24 * welle(u, 2, 0.1), rw: 41 + 2.6 * welle(u, 2, 0.2) + 3 * welle(u, 1, 0.32), rb: -36, wx: 6 + 22 * welle(u, 2, 0.36), wy: 34 * welle(u, 2, 0.22) - 34, voll: 0.84 - 0.02 * welle(u, 2, 0.1), zottig: 0.42, kw: 9 + 4 * welle(u, 2, 0.32) - 3 * welle(u, 1, 0.4), maul: 0.16 + 0.1 * welle(u, 2, 0.2), ohr: 0.25 + 0.15 * welle(u, 2, 0.3), schnur: 0.5 * welle(u, 2, 0.4),
    nx: 510 - 105 * k, ny: -550 - 34 * k, nd: 22 + 12 * k, vx: 640 + 105 * k, vy: -590 + 34 * k, vd: 22 - 12 * k, klaue: 0.3,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, sw: 180 - 5 * welle(u, 1, 0.32), sk: 12, sa: 0.42, sph: u + 0.4, schw: 7 * welle(u, 2, 0.4) - 3, weh: -40 + 58 * welle(u, 2, 0.24), glut: 0.75,
  };
}

/** Auf diesem Bild schlägt sie mit Klauen und Zähnen auf. */
export const SCHLAG = 6;
export const SCHLAGBILDER = 14;
const SPRUNG: Stuetze<Haltung>[] = [
  [0, {}],
  [1.5, { hx: -270, hy: -390, rw: 45, wy: 20, voll: 1.05, kw: 20, maul: 0.1, ohr: 0.7, nx: 380, ny: -600, vx: 470, vy: -640, klaue: 0, sw: 184, sk: 10, schw: 6, weh: 24, glut: 0.5 }],
  [3.2, { hx: -260, hy: -470, rw: 72, rb: -24, dehn: 1.05, wx: 10, wy: -20, voll: 1, kw: -10, maul: 0.7, nx: 470, ny: -790, nd: -50, vx: 590, vy: -1220, vd: -10, klaue: 1, sw: 168, sk: 17, schw: -10, weh: -30, glut: 1 }],
  [4.5, { hx: -250, hy: -486, rw: 80, rb: -26, dehn: 1.07, wy: -34, kw: -16, maul: 1, nx: 440, ny: -900, nd: -64, vx: 500, vy: -1420, vd: -20, schw: -4, weh: 34, glut: 1.3 }, 'aus'],
  // Die Hüfte ist schon vorn, Kopf und Klauen hängen nach; die Hinterfüße stoßen sich ab
  [5.2, { hx: -90, hy: -500, rw: 56, rb: -20, wx: -20, wy: -10, kw: -8, nx: 680, ny: -900, nd: -30, vx: 760, vy: -1190, vd: -6, anx: -210, and: 22, any: -118, zottig: 0.7, schw: -20, weh: -40 }, 'wucht'],
  [SCHLAG, { hx: 50, hy: -462, rw: 17, rb: -12, dehn: 1.04, wx: 20, wy: -10, voll: 0.84, kw: 13, maul: 0.75, ohr: 1, nx: 960, ny: -112, nd: 26, vx: 1070, vy: -120, vd: 18, klaue: 0.9, anx: -390, and: 0, any: -K, afx: -120, zottig: 0.62, sw: 188, sk: 15, schw: -34, weh: -110, glut: 1.5 }, 'gerade'],
  [7, { hy: -436, rw: 14, wx: 40, wy: 20, voll: 0.88, kw: 19, maul: 0.1, klaue: 0.6, schw: 10, weh: -64 }, 'aus'],
  [8, { hy: -450, wx: 14, wy: -6, kw: 14, maul: 0.45, schw: -4, weh: 84 }],
  [9, { hy: -444, wx: 24, wy: 8, kw: 20, maul: 0.06, weh: 26, glut: 1 }],
  [10.2, { hx: -60, hy: -452, rw: 26, kw: 14, nx: 800, ny: -240, vx: 900, vy: -260, anx: -290, any: -150, and: 10, afx: -20, weh: 60 }],
  [11.4, { hx: -140, hy: -420, rw: 38, rb: -30, dehn: 1, wx: 0, wy: 20, voll: 1, kw: 10, ohr: 0.4, nx: 660, ny: -440, nd: 20, vx: 750, vy: -470, vd: 24, klaue: 0.3, anx: -160, any: -K, and: 0, afx: 70, zottig: 0.9, sw: 186, sk: 13, schw: 12, weh: 20 }],
  [13, { hx: -226, hy: -424, rw: 51, rb: -34, wx: 36, wy: 22, kw: 13, maul: 0.08, ohr: 0, nx: 530, ny: -720, vx: 618, vy: -756, zottig: 1, sw: 177, sk: 13, schw: -4, weh: -16, glut: 0.8 }],
  [14, STAND],
];
export const schlaegt = (i: number): Haltung => ({ ...stuetzen(SPRUNG, STAND, i), sa: 0.2, sph: i / 14 });

/** Ruf: Sie bläht sich auf, wirft den Kopf in den Nacken und kreischt, schnappt nach Luft und kreischt noch einmal; ringsum graben sich Ratten aus dem Boden. */
export const RUFBILDER = 14;
/** Auf diesem Bild ist sie am lautesten: Hier erscheinen die Ratten. */
export const RUF = 6;
const RUFEN: Stuetze<Haltung>[] = [
  [0, {}],
  [2, { hx: -250, hy: -390, rw: 46, wy: 34, voll: 1.1, kw: 26, maul: 0, ohr: 0.6, nx: 430, ny: -640, vx: 520, vy: -680, klaue: 0, sw: 184, sk: 11, schw: 5, weh: 20, glut: 0.35 }],
  [4.2, { hx: -240, hy: -462, rw: 66, rb: -30, dehn: 1.05, wx: 20, wy: -20, voll: 1.02, kw: -26, maul: 0.9, ohr: 0.9, nx: 520, ny: -940, nd: -20, vx: 700, vy: -920, vd: -24, klaue: 1, sw: 160, sk: 13, schw: -9, weh: -40, glut: 1.3 }, 'aus'],
  [RUF, { hy: -474, rw: 70, dehn: 1.08, kw: -42, maul: 1, nx: 540, ny: -1130, vx: 740, vy: -1100, sw: 152, sk: 16, weh: 30, glut: 1.9 }, 'aus'],
  // Luft holen: Der Kopf ruckt nach vorn, Arme und Wanst sacken
  [7, { hx: -226, hy: -444, rw: 63, dehn: 1.04, wy: 16, voll: 1.06, kw: -17, maul: 0.42, nx: 575, ny: -985, vx: 755, vy: -960, klaue: 0.45, sw: 160, weh: 44, glut: 1 }],
  [8, { hx: -240, hy: -478, rw: 72, dehn: 1.09, wy: -26, voll: 1.02, kw: -46, maul: 1, nx: 520, ny: -1190, vx: 710, vy: -1170, klaue: 1.1, sw: 147, sk: 17, schw: -6, weh: -30, glut: 1.9 }, 'aus'],
  [9.6, { rw: 73, kw: -42, ny: -1160, vy: -1130, weh: 16, glut: 1.6 }],
  [11.6, { hx: -234, hy: -410, rw: 50, rb: -34, dehn: 0.99, wx: 34, wy: 40, voll: 1.03, kw: 16, maul: 0.2, ohr: 0.2, nx: 560, ny: -680, nd: 20, vx: 660, vy: -720, vd: 24, klaue: 0.5, sw: 180, sk: 13, schw: 8, weh: 30, glut: 1 }],
  [13, { hx: -230, hy: -432, rw: 52, dehn: 1, wx: 28, wy: -10, voll: 1, kw: 11, maul: 0.08, ohr: 0, nx: 526, ny: -730, vx: 612, vy: -764, klaue: 0.35, sw: 176, sk: 13, schw: -3, weh: -10, glut: 0.8 }],
  [14, STAND],
];
export function ruft(i: number): Haltung {
  const h = stuetzen(RUFEN, STAND, i), bebt = h.maul > 0.85 ? Math.cos(Math.PI * i) : 0;
  return { ...h, bebt, kw: h.kw + 4 * bebt, hx: h.hx + 10 * bebt, wy: h.wy + 26 * bebt, nx: h.nx + 16 * bebt, ny: h.ny + 16 * bebt, vx: h.vx - 16 * bebt, vy: h.vy + 16 * bebt, klaue: h.klaue + 0.2 * bebt, schnur: bebt, sa: 0.2, sph: i / 14, glut: h.glut + 0.2 * bebt, volk: i };
}

/** Bild, auf dem der Wanst am Boden aufschlägt; danach erst rollt die Krone davon. */
export const AUFSCHLAG = 7;
const STERBEN: Stuetze<Haltung>[] = [
  [0, { maul: 0.3 }],
  [1.5, { hx: -290, hy: -440, rw: 70, rb: -30, wx: -30, wy: -30, kw: -34, maul: 1, ohr: 1, nx: 420, ny: -1040, nd: -30, vx: 560, vy: -1000, vd: -20, klaue: 1, afx: 110, afy: -130, afd: -12, sw: 165, sk: 12, schw: 12, weh: 60, glut: 1.5 }, 'aus'],
  [3, { hx: -275, hy: -410, rw: 54, wx: 40, wy: 30, kw: 10, maul: 0.7, nx: 480, ny: -620, nd: 20, vx: 600, vy: -640, vd: 30, klaue: 0.6, afx: 80, afy: -K, afd: 0, schw: -8, weh: -50, glut: 0.9 }],
  // Sie fängt sich mit den Händen ab, dann knicken die Arme ein
  [4.4, { hx: -262, hy: -386, rw: 42, wx: 50, wy: 20, voll: 0.96, kw: 24, maul: 0.45, nx: 520, ny: -250, nd: 24, vx: 650, vy: -220, vd: 20, klaue: 0.9, schw: 4, weh: -10, glut: 0.7 }],
  [5.7, { hx: -250, hy: -352, rw: 30, rb: -30, wx: 50, wy: 20, voll: 0.92, kw: 30, maul: 0.6, nx: 540, ny: -86, nd: 26, vx: 690, vy: -84, vd: 16, sw: 180, sk: 9, schw: -10, weh: 40, glut: 0.5, krone: 0 }],
  [AUFSCHLAG, { hx: -272, hy: -296, rw: 14, rb: -24, dehn: 1.02, wx: 60, wy: 60, voll: 0.88, zottig: 0.8, kw: 20, maul: 0.35, sw: 182, sk: 11, schw: -14, weh: -40, glut: 0.35, krone: 0.16 }, 'wucht'],
  [8, { hx: -290, hy: -276, rw: 9, rb: -16, wy: 70, kw: 10, ohr: 0.6, schw: 6, weh: 24, glut: 0.2, krone: 0.62 }, 'aus'],
  [9, { hy: -268, rw: 8, kw: 13, weh: 0, krone: 1 }, 'gerade'],
  [10.2, { krone: 1.22 }, 'aus'],
  [13, { hy: -256, rw: 6, voll: 0.84, kw: 11, maul: 0.2, sw: 182, glut: 0, krone: 1.3 }],
];
export const stirbt = (i: number): Haltung => ({ ...stuetzen(STERBEN, STAND, i), sa: 0.16 * klemme(1.4 - i / 7), sph: i / 14 });
