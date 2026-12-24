// Schmelz-Titan: Er wandert nicht. Atem der Esse, ein Schlag über den Kopf, der Ruf mit dem Hammerstiel, der schwere Sturz auf die Knie.
import { klemme, mix } from '../../core';
import { stuetzen, welle, type Stuetze } from '../foes/keys';
import { MASS, type Titanhaltung } from './titanBody';
import { KOPF } from './titanHammer';

const K = MASS.knoechel;
export const STAND: Titanhaltung = {
  hx: 0, hy: -650, pw: 0, bw: 2, dehn: 1, tw: 0, kx: 40, ky: -448, kw: 0, maul: 0, ohr: 0, nx: -770, ny: -600, vx: 880, vy: -720,
  anx: -300, any: -K, and: 0, afx: 290, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 158, stiel: 660, kvorn: 1, zwei: 0, los: 0, lx: 0, ly: 0, glut: 0.55, feuer: 0.8, krone: 0.7, pha: 0, griff: -230,
  knieN: 0, knieF: 0, klapp: 0, blick: 0.3,
};
/** Atem: Der Rumpf hebt sich um 0,15 Units, die Schulterplatten klappen ein bis zwei Bilder später nach, der Hammer wippt, einmal je Umlauf wandert der Blick. */
export function steht(u: number): Titanhaltung {
  const hub = (v: number) => 0.5 - 0.5 * welle(v), a = hub(u), spaet = hub(u - 0.14);
  return {
    ...STAND, hx: 9 * welle(u, 1, 0.75), hy: STAND.hy - 22 * a, pw: 1.2 * welle(u, 1, 0.75), dehn: 1 + 0.03 * a, bw: STAND.bw + 1.4 * welle(u, 1, 0.1), kw: 3 * welle(u, 1, 0.62), ky: STAND.ky + 6 * (a - spaet),
    ny: STAND.ny - 26 * spaet, nx: STAND.nx - 18 * spaet, vx: STAND.vx + 6 * a, vy: STAND.vy - 24 * a, kwi: STAND.kwi + 1.9 * welle(u, 1, 0.66), klapp: 9 * (spaet - a) + 2.5 * spaet, blick: 0.5 - 0.5 * welle(u, 1, 0.12),
    glut: 0.46 + 0.2 * a, feuer: 0.7 + 0.25 * a, krone: 0.65 + 0.15 * a, schw: 2.4 * welle(u, 1, 0.45), pha: u,
  };
}

/** Der Hammer trifft auf Bild 6 den Boden. */
export const SCHLAG = 6;
const HIEB: Stuetze<Titanhaltung>[] = [
  [0, {}],
  [1.6, { hx: 40, hy: -595, bw: 8, pw: 2, vx: 700, vy: -800, kwi: 163, stiel: 600, nx: -700, ny: -760, kw: 6, feuer: 0.55, krone: 0.45, schw: -4, klapp: -3 }],
  [3.4, { hx: -50, hy: -664, bw: -7, pw: -2, dehn: 1.03, vx: 600, vy: -1800, kwi: 204, stiel: 510, nx: -810, ny: -600, kw: -8, feuer: 1, krone: 0.9, glut: 0.7, afx: 320, afy: -140, afd: -10, schw: 8, klapp: 9 }],
  [4.6, { hx: -70, bw: -10, dehn: 1.05, vx: 560, vy: -1830, kwi: 226, nx: -820, ny: -580, kw: -10, feuer: 1.1, krone: 1.05, afx: 370, afy: -200, afd: -14, schw: 4, klapp: 7 }, 'aus'],
  [5.2, { hx: 20, hy: -650, bw: 4, pw: 2, vx: 740, vy: -1620, kwi: 168, kw: 0, zwei: 0.2, nx: -600, ny: -820, afx: 400, afy: -130, afd: -8, weh: 0.35, schw: -10, klapp: 2 }, 'wucht'],
  [SCHLAG, { hx: 120, hy: -510, bw: 23, pw: 8, dehn: 0.97, vx: 760, vy: -540, kwi: 76, stiel: 600, zwei: 1, kw: 2, glut: 0.9, feuer: 1.2, afx: 440, afy: -K, afd: 0, and: 14, any: -128, weh: 0.5, schw: -12, klapp: -6 }, 'gerade'],
  [7, { hy: -488, bw: 25, dehn: 0.95, vy: -526, kwi: 78, weh: 0, schw: 9, klapp: 7 }, 'aus'],
  [9, { hy: -500, bw: 24, vy: -534, kwi: 77, feuer: 0.9, krone: 0.7, schw: 0, klapp: 0 }],
  [11.4, { hx: 40, hy: -600, bw: 11, pw: 3, dehn: 1, vx: 740, vy: -650, kwi: 128, zwei: 0.5, nx: -420, ny: -760, afx: 330, and: 0, any: -K, kw: 0, glut: 0.6, feuer: 0.8, schw: 6 }],
  [14, { ...STAND }, 'aus'],
];
export const schlaegt = (i: number): Titanhaltung => {
  const h = stuetzen(HIEB, STAND, i);
  return { ...h, kvorn: i > 2.4 && i < 4.9 ? 0 : 1, pha: i / 14 };
};

/** Der Stiel stößt auf Bild 6 auf: Die Esse lodert, das Portal antwortet. */
export const STOSS = 6;
const RUF: Stuetze<Titanhaltung>[] = [
  [0, {}],
  [1.8, { hy: -590, bw: 7, vx: 800, vy: -760, kwi: 170, stiel: 500, nx: -650, ny: -760, kw: 7, feuer: 0.45, krone: 0.4, glut: 0.4, klapp: -4 }],
  [4, { hx: -30, hy: -676, bw: -7, pw: -2, dehn: 1.06, vx: 910, vy: -1960, kwi: 183, stiel: 280, nx: -900, ny: -800, kw: -12, feuer: 0.95, krone: 0.9, glut: 0.75, schw: 5, klapp: 9 }, 'aus'],
  [5, { vy: -2010, bw: -9, dehn: 1.07, kwi: 185, kw: -14, feuer: 1.05, krone: 1, klapp: 7 }, 'aus'],
  [STOSS, { hx: 20, hy: -515, bw: 8, pw: 2, dehn: 0.95, vx: 860, vy: -500, kwi: 178, stiel: 500, nx: -880, ny: -760, kw: 8, feuer: 1.3, krone: 1.3, glut: 1, schw: -10, klapp: -7 }, 'gerade'],
  [7.6, { hy: -570, bw: -2, dehn: 1.02, nx: -960, ny: -1560, kw: -8, schw: 7, klapp: 8 }, 'aus'],
  [10, { hy: -630, bw: -6, dehn: 1.05, nx: -985, ny: -1900, kw: -13, feuer: 1.25, krone: 1.2, schw: 0, klapp: 6 }],
  [12, { hx: 10, hy: -620, bw: 0, dehn: 1.01, nx: -860, ny: -1000, vx: 850, vy: -640, kwi: 168, stiel: 570, kw: -2, feuer: 1, krone: 0.9, glut: 0.7, klapp: 0 }],
  [14, { ...STAND }],
];
export const ruft = (i: number): Titanhaltung => {
  const h = stuetzen(RUF, STAND, i), z = i > STOSS && i < 11 ? Math.sin(i * 2.4) : 0;
  return { ...h, hx: h.hx + 9 * z, kw: h.kw + 2 * z, bw: h.bw + 0.9 * z, kwi: h.kwi - 1.3 * z, klapp: h.klapp - 2.5 * z, ny: h.ny + 16 * z, pha: i / 14 };
};

const STERBEN: Stuetze<Titanhaltung>[] = [
  [0, { glut: 0.7, feuer: 1.1 }],
  [1.3, { hx: -80, hy: -640, bw: -9, pw: -3, kw: -14, vx: 800, vy: -800, kwi: 154, stiel: 620, nx: -840, ny: -560, afx: 330, afy: -160, afd: -12, feuer: 1.35, krone: 1, glut: 1, schw: 10, weh: -0.2, klapp: 9 }, 'aus'],
  [3, { hx: -40, hy: -590, bw: 5, pw: 2, kw: 8, vx: 730, vy: -660, kwi: 148, stiel: 600, nx: -560, ny: -820, afx: 290, afy: -K, afd: 0, feuer: 0.65, krone: 0.55, glut: 0.65, schw: -6, weh: 0.1, klapp: -4 }],
  [5, { hx: 30, hy: -455, bw: 9, pw: 4, kw: 14, vx: 640, vy: -620, nx: -520, ny: -640, anx: -340, afx: 330, afy: -110, afd: 40, knieF: 1, feuer: 0.34, krone: 0.2, glut: 0.36, schw: 8, klapp: 6 }, 'wucht'],
  [6, { hx: 0, hy: -350, bw: 11, pw: 2, kw: 18, vx: 600, vy: -400, nx: -600, ny: -420, anx: -300, any: -110, and: 40, knieN: 1, feuer: 0.24, krone: 0.08, glut: 0.26, schw: -8, klapp: 10 }, 'wucht'],
  [7.4, { hy: -322, bw: 20, kw: 27, vy: -330, ny: -330, feuer: 0.12, krone: 0, glut: 0.15, schw: 2, klapp: -4 }, 'aus'],
  [13, { hx: 20, hy: -300, bw: 31, kw: 34, ny: -240, vy: -200, feuer: 0.03, glut: 0.04, klapp: 0 }],
];
/** Bilder, bei denen erst das eine, dann das andere Knie aufschlägt. */
export const KNIET: [number, number] = [5, 6];
/** Bild, bei dem ihm der Hammer entgleitet, und Bild, bei dem dessen Kopf aufschlägt. */
const LOS = 3;
export const LIEGT = 5.4;
/** Hammer am Boden: Der Kopf steckt auf seiner Ecke im Boden, der Stiel lehnt schräg zu ihm zurück. */
const RUHT = { x: 1130, kwi: 24 };
export function stirbt(i: number): Titanhaltung {
  const h = { ...stuetzen(STERBEN, STAND, i), pha: i / 14 };
  if (i <= LOS) return h;
  const m = stuetzen(STERBEN, STAND, LOS), fall = klemme((i - LOS) / (LIEGT - LOS)) ** 1.8, w = (RUHT.kwi * Math.PI) / 180, tief = -KOPF.h * 0.62 - 40;
  return { ...h, los: 1, kwi: mix(m.kwi, RUHT.kwi, fall), lx: mix(m.vx, RUHT.x - Math.sin(w) * m.stiel, fall) - 170 * Math.sin(Math.PI * fall), ly: mix(m.vy, tief - Math.cos(w) * m.stiel, fall), stiel: m.stiel };
}
