// Lava-Golem: schwerer Stand mit pumpender Glut, stampfender Gang, Schlag mit beiden Fäusten, Feuerruf, Erstarren und Zerbrechen.
import { MASS, type Golemhaltung } from './golemBody';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { schritt } from '../foes/skeleton';

const K = MASS.knoechel;
export const STAND: Golemhaltung = {
  hx: -50, hy: -500, pw: 6, bw: 20, dehn: 1, tw: 0, kx: 236, ky: -66, kw: -4, maul: 0.15, ohr: 0, nx: 0, ny: 0, vx: 0, vy: 0,
  anx: -230, any: -K, and: 0, afx: 190, afy: -K, afd: 0, schw: 0, weh: 0, aw: -12, al: 720, fw: 6, fl: 610, zk: 0, zx: 520, zy: -150, zb: 170, glut: 0.52, pha: 0, offen: 0, feuer: 0.5, seit: 0,
};
/** Stand: Die Glut pumpt, die Fäuste hängen unter den Schultern und pendeln dem Atem hinterher. */
export function steht(u: number): Golemhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return { ...STAND, hy: STAND.hy + 12 * a, bw: STAND.bw + 2.5 * a, dehn: 1 + 0.035 * a, ky: STAND.ky + 10 * a, kw: STAND.kw + 4 * welle(u, 1, 0.36), maul: 0.15 + 0.3 * a, aw: STAND.aw + 3 * welle(u, 1, 0.3), fw: STAND.fw - 5 * welle(u, 1, 0.42), fl: STAND.fl - 24 * a, glut: 0.5 + 0.2 * a, feuer: 0.5 + 0.12 * a, pha: u };
}

/** Knöchelbahnen zur Lage u; der ferne Fuß geht eine halbe Runde versetzt. */
const FUSS = { stand: 0.6, hub: 120 };
export const TRITT = { nah: 190, fern: 270 };
const fuss = (u: number, weg: number, vorn: number) => gangfuss(u, schritt(MASS, { ...FUSS, weg, vorn }));

/** Gang: Jeder Tritt lässt den ganzen Leib einsacken. Der nahe Arm schwingt hinter der Hüfte, der ferne mit gebeugtem Ellbogen vor der Brust; keine Faust kommt dem Boden nahe. */
export function lauf(u: number, weg: number): Golemhaltung {
  const n = fuss(u, weg, TRITT.nah), f = fuss(u + 0.5, weg, TRITT.fern), k = welle(u, 1, 0.02), sack = welle(u, 2, 0.09);
  return {
    ...STAND, hx: 10, hy: STAND.hy + 8 + 18 * sack + 6 * welle(u, 4, 0.05), pw: 9, bw: 26 + 3.5 * welle(u, 2, 0.16), dehn: 1 - 0.03 * welle(u, 2, 0.12), tw: -44 * k, ky: STAND.ky + 14 * welle(u, 2, 0.22), kw: -9 + 5 * welle(u, 2, 0.26), maul: 0.3 + 0.2 * welle(u, 2, 0.2),
    aw: -36 - 17 * k, al: 600 + 40 * k, fw: 13 + 15 * k, fl: 495, anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, seit: 90, weh: 0.42 + 0.1 * welle(u, 2, 0.3), glut: 0.58 + 0.1 * sack, feuer: 0.62 + 0.1 * sack, pha: u,
  };
}

/** Beide Fäuste treffen auf Bild 6 den Boden, die nahe 4,5, die ferne gut 5 Units vor dem Fußpunkt. */
export const SCHLAG = 6;
const HIEB: Stuetze<Golemhaltung>[] = [
  [0, {}],
  // In die Knie, beide Fäuste nach hinten unten
  [1.2, { hx: -70, hy: -430, bw: 34, pw: 10, aw: -38, al: 600, fw: -22, fl: 560, kw: 2, maul: 0.05, feuer: 0.3 }, 'aus'],
  [2, { hx: -84, hy: -424, bw: 33, aw: -46, al: 610, fw: -28, fl: 560, kw: 0, feuer: 0.35 }],
  [3, { hx: -90, hy: -486, bw: 12, pw: 2, dehn: 1.03, aw: 84, al: 590, fw: 98, fl: 580, kw: -10, maul: 0.5, glut: 0.7, feuer: 0.6, weh: -0.15 }, 'gerade'],
  [4, { hx: -108, hy: -522, bw: -8, pw: -5, dehn: 1.08, aw: 172, al: 720, fw: 178, fl: 710, kw: -17, maul: 1, glut: 0.88, feuer: 0.95, weh: 0.05, afx: 240, afy: -180, afd: -14 }, 'aus'],
  [5, { hx: -96, bw: -11, aw: 180, al: 735, fw: 186, fl: 725, kw: -20, glut: 0.95, feuer: 1.05, afx: 280, afy: -200 }, 'aus'],
  [SCHLAG, { hx: 215, hy: -400, bw: 43, pw: 20, dehn: 1, tw: 150, ky: -120, aw: 68, al: 780, fw: 66, fl: 780, zk: 1, zx: 1130, zy: -132, zb: 165, kw: -28, afx: 470, afy: -K, afd: 0, and: 30, any: -140, maul: 0.8, glut: 1, weh: 0.7 }, 'gerade'],
  [7, { hy: -376, bw: 46, dehn: 0.96, zy: -122, maul: 0.55, weh: 0.1 }, 'aus'],
  [9, { hy: -392, bw: 44, glut: 0.75, feuer: 0.6, kw: -20, maul: 0.35, weh: 0 }],
  [11.2, { hx: 60, hy: -462, bw: 30, pw: 11, dehn: 1, tw: 40, ky: -80, zk: 0, aw: 24, al: 640, fw: 32, fl: 620, afx: 330, afy: -120, and: 10, any: -96, kw: -8, glut: 0.6, weh: -0.1 }],
  [12.4, { hx: 0, hy: -486, afx: 210, afy: -K, tw: 0, bw: 24 }],
  [14, { ...STAND }, 'aus'],
];
export const schlaegt = (i: number): Golemhaltung => ({ ...stuetzen(HIEB, STAND, i), pha: i / 14 });

/** Bilder des Rufs und das Bild, ab dem das Feuer am Boden steht. */
export const RUFBILDER = 12;
export const FEUER_AB = 5;
const RUF: Stuetze<Golemhaltung>[] = [
  [0, {}],
  [1.8, { hx: -30, hy: -436, bw: 38, pw: 12, aw: 20, al: 600, fw: 30, fl: 560, kw: 12, maul: 0, feuer: 0.2, glut: 0.45 }],
  [3, { hx: -50, hy: -458, bw: 26, pw: 6, aw: -4, fw: 52, fl: 470, kw: 2, maul: 0.35, offen: 0.3 }],
  [4, { hx: -68, hy: -494, bw: 11, pw: 1, dehn: 1.03, aw: -30, al: 610, fw: 78, fl: 510, kw: -12, maul: 0.7, offen: 0.7, glut: 0.8, feuer: 0.8 }, 'gerade'],
  // Etwas über das Ziel hinaus, dann zurück und bis Bild 9 langsam weiter hinauf
  [5, { hx: -84, hy: -524, bw: -3, pw: -4, dehn: 1.08, aw: -60, al: 630, fw: 106, fl: 580, kw: -27, maul: 1, offen: 1, glut: 1, feuer: 1.25 }, 'gerade'],
  [6, { hx: -78, hy: -514, bw: 1, dehn: 1.05, aw: -53, fw: 98, kw: -21 }],
  [9, { bw: -3, dehn: 1.07, aw: -70, fw: 116, fl: 590, kw: -26, maul: 0.9, feuer: 1.15 }],
  [10.4, { hx: -62, bw: 10, dehn: 1.02, aw: -36, al: 660, fw: 62, fl: 520, kw: -10, offen: 0.5, maul: 0.5, feuer: 0.8, glut: 0.7 }],
  [12, { ...STAND }],
];
export const ruft = (i: number): Golemhaltung => {
  const h = stuetzen(RUF, STAND, i), z = i > 4.6 && i < 9.5 ? Math.sin(i * 2.6) : 0;
  return { ...h, kw: h.kw + 2.5 * z, bw: h.bw + 1.2 * z, aw: h.aw + 1.5 * z, fw: h.fw - 1.5 * z, pha: i / RUFBILDER };
};

const STERBEN: Stuetze<Golemhaltung>[] = [
  [0, { glut: 0.7 }],
  [1.2, { hx: -100, hy: -480, bw: -4, pw: -6, kw: -24, maul: 1, aw: -28, fw: 58, al: 580, fl: 560, offen: 1, afx: 220, afy: -130, afd: -14, weh: -0.3, glut: 0.95, feuer: 0.9 }, 'aus'],
  [3.4, { hx: -110, hy: -470, bw: 26, pw: 4, kw: 6, maul: 0.6, aw: 6, fw: 24, afx: 130, afy: -K, afd: 0, weh: 0.1, glut: 0.5, feuer: 0.35 }],
  [5.4, { hx: -70, hy: -330, bw: 34, pw: 10, kw: 16, anx: -330, any: -112, and: 44, afx: 190, maul: 0.4, offen: 0.3, zk: 0.92, zx: 260, zy: -140, zb: 230, glut: 0.28, feuer: 0.08 }, 'wucht'],
  [7, { hy: -312, bw: 44, kw: 24, glut: 0.16, feuer: 0 }, 'aus'],
  [13, { hy: -300, bw: 52, kw: 32, maul: 0.2, glut: 0.05 }],
];
/** Bild, bei dem die Knie aufschlagen. */
export const STURZ = 5.4;
export const stirbt = (i: number): Golemhaltung => ({ ...stuetzen(STERBEN, STAND, i), pha: i / 14 });
