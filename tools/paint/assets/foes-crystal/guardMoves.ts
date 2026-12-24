// Kristallwächter: Posten im Stand, schwerer Marsch, Überkopfhieb mit dem Speer in den Boden, Zusammenbruch.
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { bewaffnet, schritt } from '../foes/skeleton';
import { MASS, SPEER, type Ritterhaltung } from './guardBody';

const K = MASS.knoechel;
export const STAND: Ritterhaltung = {
  hx: 0, hy: -690, pw: 2, bw: 5, dehn: 1, tw: 0, kx: 34, ky: -176, kw: 2, maul: 0, ohr: 0, nx: 0, ny: 0, vx: 330, vy: -900,
  anx: -150, any: -K, and: 0, afx: 150, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 181, kvorn: 1, aw: -36, al: 470, zwei: 0, keule: 1, lx: 0, ly: 0, griff: 1130, schild: 4, dorn: 0, dh: 0, dx: 0, zer: 0, atem: 0, glut: 1, ph: 0, bruch: 0,
};
const fertig = (h: Ritterhaltung) => ({ ...h, ...bewaffnet(h, MASS, -300) }) as Ritterhaltung;
const RUHE = fertig(STAND);
/** Der Schuh des Speers steht am Boden: Die Hand rutscht am Schaft, der Speer bleibt stehen. */
const gestuetzt = (h: Ritterhaltung): Ritterhaltung => ({ ...h, griff: SPEER + h.ny - 6 });

/** Stand: Er atmet schwer durch die ganze Rüstung, der Schild sinkt nach, der Helm folgt zwei Bilder später und sucht den Weg ab. */
export function steht(p: number): Ritterhaltung {
  const w = welle(p, 1, 0.3), spaet = welle(p, 1, 0.47);
  return gestuetzt({
    ...STAND, hx: 10 * welle(p, 1, 0.1), hy: STAND.hy + 12 - 20 * w, bw: 6 - 3 * w, dehn: 1 + 0.032 * w, atem: 50 * w, tw: 10 * welle(p, 1, 0.2), kw: 3 - 7 * spaet, ky: STAND.ky - 10 * spaet,
    nx: RUHE.nx, ny: RUHE.ny - 14 * w, vx: STAND.vx + 14 * spaet, vy: STAND.vy - 36 * spaet, schild: 4 + 4 * spaet, schw: 5 * welle(p, 1, 0.55), weh: 6 * spaet, glut: 0.84 + 0.16 * w, ph: p,
  });
}

/** Marsch: Jeder Tritt sackt nach, die Rüstung schwingt träge hinterher; der Speer wird hinter dem Bein frei über dem Boden getragen, der Schild bleibt oben. */
export function marschiert(p: number, weg: number): Ritterhaltung {
  const s = { weg, stand: 0.6, hub: 96 }, n = gangfuss(p, schritt(MASS, { ...s, vorn: 132 })), f = gangfuss(p + 0.5, schritt(MASS, { ...s, vorn: 292 }));
  // Kurz nach jedem Aufsetzen am tiefsten, danach hebt er sich über das Standbein
  const sack = welle(p, 2, 0.1), nach = welle(p, 2, 0.2), dreh = welle(p, 1, 0.02);
  return fertig({
    ...STAND, hx: 16 * welle(p, 2, 0.3), hy: -646 + 24 * sack, pw: 4 + 3 * dreh, bw: 13 + 3 * nach, dehn: 1 - 0.018 * nach, tw: -34 * dreh, kw: -3 + 5 * nach, ky: STAND.ky + 12 * nach, atem: -40 * nach,
    aw: -54 + 11 * dreh, al: 440, kwi: 185 + 3 * welle(p, 1, 0.1), griff: 1270, vx: 356 + 30 * dreh, vy: -872 + 30 * nach, schild: 6 + 5 * dreh,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 13 * welle(p, 1, 0.3) + 5 * nach, weh: -9 * nach, ph: p,
  });
}

/** Der Speer schlägt auf Bild 7 ein. */
export const SCHLAG = 7;
/** 15 Bilder passen gerade noch in eine Zeile des Blatts. */
export const SCHLAGBILDER = 15;
/** Bild, in dem die Bodenkristalle zersplittern; ein Bild vorher sind sie gerissen. */
export const SPLITTERT = 11.5;
const ANGRIFF: Stuetze<Ritterhaltung>[] = [
  [0, { griff: SPEER + RUHE.ny - 6 }],
  [2, { hx: -60, hy: -640, bw: -2, kw: 8, tw: -30, aw: -100, al: 480, kwi: 194, griff: 1000, vx: 380, vy: -940, schild: 2, schw: 10, weh: 8, atem: 20 }],
  // Er lehnt sich Bild für Bild weiter zurück und zieht das Knie hoch, Herz und Klinge laden sich auf
  [3, { hx: -84, hy: -676, pw: -3, bw: -8, dehn: 1.02, kw: 4, tw: -38, aw: -132, al: 500, kwi: 204, griff: 860, kvorn: 0, vx: 350, vy: -990, schild: -4, afx: 190, afy: -120, afd: -6, weh: -4, atem: 40, glut: 1.15 }, 'gerade'],
  [4, { hx: -108, hy: -702, pw: -6, bw: -14, dehn: 1.04, kw: 0, tw: -46, aw: -156, al: 515, kwi: 214, griff: 760, vx: 340, vy: -1030, schild: -10, afx: 220, afy: -180, afd: -12, schw: 16, weh: -12, atem: 60, glut: 1.35 }, 'gerade'],
  [5, { hx: -128, hy: -716, pw: -9, bw: -20, dehn: 1.05, kw: -5, tw: -54, aw: -174, al: 520, kwi: 224, griff: 700, vx: 470, vy: -1090, schild: -20, afx: 260, afy: -215, afd: -16, schw: 20, weh: -18, atem: 75, glut: 1.65 }, 'gerade'],
  [6, { hx: 40, hy: -680, pw: 4, bw: 10, dehn: 1.03, kw: -4, tw: 10, aw: -226, kwi: 150, vx: 520, vy: -1080, schild: -4, afx: 380, afy: -110, schw: -8, weh: 14 }, 'gerade'],
  // Der Schaft liegt schräg vor Hüfte und Schild, das Gesicht bleibt frei
  [SCHLAG, { hx: 170, hy: -560, pw: 16, bw: 34, dehn: 0.97, kw: 0, tw: 60, aw: -348, al: 400, kwi: 46, griff: 800, kvorn: 1, vx: 830, vy: -1000, schild: 8, afx: 440, afy: -K, afd: 0, anx: -160, any: -K - 34, and: 26, schw: -26, weh: 30, atem: -40, dorn: 0.42, dh: 0, dx: 1060, glut: 1.4 }, 'gerade'],
  [8.6, { hy: -540, bw: 38, al: 385, griff: 780, kw: 6, vy: -940, schild: 16, dorn: 1, dh: 0.75, schw: 8, weh: -12, glut: 1.2 }, 'aus'],
  [9.2, { dh: 1 }],
  [11, { hy: -552, bw: 33, vy: -980, schild: 8, kw: -6, atem: 30, schw: 0, weh: 4 }],
  // Er stemmt sich hoch, zieht den Speer flach über den Boden heraus und stellt ihn neben sich wieder auf
  [12, { hx: 110, hy: -600, pw: 10, bw: 22, dehn: 1, kw: 0, tw: 20, aw: -372, al: 420, kwi: 84, griff: 960, vx: 560, vy: -900, schild: 8, afx: 330, afy: -K - 40, afd: 8, schw: 12, glut: 1 }, 'gerade'],
  [13, { hx: 40, hy: -668, pw: 5, bw: 9, kw: 3, tw: -20, aw: -408, al: 470, kwi: 110, griff: 1000, vx: 380, vy: -850, schild: 6, afx: 200, afy: -K - 30, afd: 4, anx: -150, any: -K, and: 0, schw: 6 }, 'gerade'],
  [SCHLAGBILDER - 1, { ...STAND, aw: -396, kwi: 175, dorn: 1, dh: 1, dx: 1060, griff: SPEER + RUHE.ny - 6 }, 'aus'],
];
export const schlaegt = (i: number): Ritterhaltung => fertig({ ...stuetzen(ANGRIFF, STAND, i), zer: Math.max(0, (i - SPLITTERT) / 16), ph: i / SCHLAGBILDER });

/** Bild (von 20), in dem die Rüstung nachgibt: Da kniet er schon. */
export const BRICHT = 6.4;
export const STERBEBILDER = 20;
const STERBEN: Stuetze<Ritterhaltung>[] = [
  [0, { griff: SPEER + RUHE.ny - 6 }],
  [1.6, { hx: -90, hy: -670, pw: -8, bw: -15, kw: -20, tw: -40, aw: -56, kwi: 201, griff: 1080, vx: 480, vy: -1010, schild: -22, anx: -230, schw: 18, weh: -20, glut: 1.5 }, 'aus'],
  [4.6, { hx: -60, hy: -440, pw: 6, bw: 24, kw: 26, tw: 10, aw: -30, al: 500, kwi: 214, griff: 1010, vx: 330, vy: -500, schild: 16, anx: -430, any: -K - 40, and: 56, afx: 190, schw: -16, weh: 18, glut: 0.8 }, 'wucht'],
  [BRICHT, { hy: -426, bw: 30, kw: 34, schw: 0, weh: -4, glut: 1.7 }, 'aus'],
];
export const stirbt = (i: number): Ritterhaltung => ({ ...fertig(stuetzen(STERBEN, STAND, Math.min(i, BRICHT))), bruch: Math.max(0, (i - BRICHT) / 16), ph: i / STERBEBILDER });
