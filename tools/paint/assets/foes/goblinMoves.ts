// Goblin: stapfender Lauf, lauernder Stand, Keulenschlag über den Kopf auf den Boden, Tod.
import { glatt, klemme, mix } from '../../core';
import { MASS } from './goblinBody';
import { gangfuss, stuetzen, welle, type Stuetze } from './keys';
import { bewaffnet, schritt, type Waffenhaltung } from './skeleton';

const K = MASS.knoechel;
/** Breiter Stand, geduckt, Keule hinten. */
export const STAND: Waffenhaltung = {
  hx: -6, hy: -394, pw: 5, bw: 17, dehn: 1, tw: 0, kx: 154, ky: -124, kw: -5, maul: 0.25, ohr: 0, nx: 0, ny: 0, vx: 330, vy: -420,
  anx: -150, any: -K, and: 0, afx: 150, afy: -K, afd: 0, schw: 0, weh: 0, kwi: -100, kvorn: 1, aw: -20, al: 396, zwei: 0, keule: 1, lx: 0, ly: 0,
};
/** Abstand der zweiten Hand am Griff. */
const GRIFF = -62;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

/** Lauf: Er stapft, jeder Tritt sackt ein; die Keule schwingt nach. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.43, hub: 120 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 262 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 292 })), k = welle(u, 1, 0.03);
  return {
    ...STAND, hx: 0, hy: -392 + 18 * welle(u, 2, 0.09) + 7 * welle(u, 4, 0.06), pw: 8 + 3 * welle(u, 2, 0.2), bw: 24 + 5 * welle(u, 2, 0.14), dehn: 1 - 0.035 * welle(u, 2, 0.12),
    kx: 156, ky: -120 + 16 * welle(u, 2, 0.2), kw: -4 + 6 * welle(u, 2, 0.24), maul: 0.3 + 0.22 * welle(u, 2, 0.17), ohr: 13 + 6 * welle(u, 2, 0.32), tw: -34 * welle(u, 1, 0.02),
    nx: -120 - 92 * k, ny: -318 + 24 * welle(u, 2, 0.12), kwi: 262 + 11 * welle(u, 1, 0.16) + 7 * welle(u, 2, 0.24), vx: 262 + 138 * k, vy: -372 - 74 * welle(u, 1, 0.06) + 20 * welle(u, 2, 0.12),
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: -7 + 11 * welle(u, 2, 0.32), weh: 16 + 13 * welle(u, 2, 0.34),
  };
}

/** Stand: schwerer Atem, die freie Klaue öffnet sich, die Ohren zucken. */
export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u), z = Math.max(0, welle(u, 1, 0.7)) ** 8;
  return fertig({ ...STAND, hy: STAND.hy + 8 * a, bw: STAND.bw + 3 * a, dehn: 1 + 0.02 * a, ky: STAND.ky + 8 * a, kw: STAND.kw + 5 * welle(u, 1, 0.4), maul: 0.18 + 0.2 * a, ohr: 9 * z, vy: STAND.vy + 14 * a, vx: STAND.vx + 8 * welle(u, 1, 0.3), kwi: STAND.kwi + 4 * welle(u, 1, 0.55), schw: 2 * welle(u, 1, 0.5), weh: 3 * a });
}

/** Der Aufschlag liegt auf Bild 5. */
export const SCHLAG = 5;
const AUSHOLEN: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1, { hx: -40, hy: -340, bw: 30, pw: 12, kw: -14, aw: -60, al: 410, kwi: -78, vx: 200, vy: -420, tw: -40, maul: 0.2, schw: -6 }],
  [2, { hx: -76, hy: -392, bw: 0, pw: -2, dehn: 1.04, aw: -130, al: 418, kwi: -96, vx: 20, vy: -780, zwei: 0.8, tw: -24, maul: 0.7, kw: -18, afx: 158, afy: -108, afd: -16, schw: 10, weh: -12 }],
  [3.1, { hx: -84, hy: -428, bw: -17, pw: -6, dehn: 1.09, aw: -166, al: 410, kwi: -116, zwei: 1, tw: 0, maul: 1, kw: -16, afx: 180, afy: -174, afd: -21, schw: 4, weh: -4, ohr: -16 }, 'aus'],
  [4.1, { hx: 36, hy: -396, bw: 18, pw: 4, dehn: 1.05, aw: -226, al: 438, kwi: -160, kw: -2, afx: 262, afy: -96, afd: -14, and: 14, any: -78, maul: 0.9, ohr: 20, schw: -18, weh: 26 }, 'wucht'],
  [SCHLAG, { hx: 88, hy: -316, bw: 54, pw: 24, dehn: 0.95, kx: 150, ky: -176, kw: -26, aw: -329, al: 408, kwi: -283, afx: 292, afy: -K, afd: 0, and: 30, any: -104, maul: 0.7, ohr: 34, schw: -20, weh: 34 }, 'gerade'],
  [6, { hy: -288, bw: 58, dehn: 0.91, aw: -325, al: 404, kwi: -275, ohr: -14, schw: 16, weh: -10, maul: 0.5, and: 34 }, 'aus'],
  [7.4, { hy: -300, bw: 56, dehn: 0.93, aw: -329, al: 408, kwi: -283, ohr: 6, schw: 4, weh: 6 }],
];
const ZURUECK: Stuetze<Waffenhaltung>[] = [
  [7.4, { hx: 88, hy: -300, bw: 56, pw: 24, dehn: 0.93, kx: 150, ky: -176, kw: -26, aw: 31, al: 408, kwi: 77, zwei: 1, afx: 292, and: 34, any: -108, maul: 0.5, ohr: 6, schw: 4, weh: 6, vx: 470, vy: -300 }],
  [8.8, { hy: -310, bw: 50, maul: 0.8, kw: -30, kwi: 84 }],
  // Keule über die Schulter zurück: erst anheben, dann kippt sie nach hinten in die Ausgangslage
  [11.4, { hx: 10, hy: -372, bw: 16, pw: 6, dehn: 1.02, aw: 62, al: 300, kwi: 168, zwei: 0.6, kx: 158, ky: -124, kw: -8, and: 6, any: -66, afx: 240, afy: -100, afd: -12, schw: 14, weh: -10, tw: 26, maul: 0.3, vx: 330, vy: -560 }],
  [13.8, { hx: -20, hy: -364, bw: 19, pw: 8, aw: 4, al: 330, kwi: 236, zwei: 0, tw: -14, and: 0, any: -K, afx: 156, afy: -K, afd: 0, schw: -8, weh: 8, vx: 335, vy: -425 }],
  [16, { ...STAND, kwi: 260 }, 'aus'],
];
/** Bilder des Schlags; der Weg zurück läuft gerafft. */
export const SCHLAGBILDER = 14;
export function schlaegt(i: number): Waffenhaltung {
  const h = i < 7.4 ? stuetzen(AUSHOLEN, STAND, i) : stuetzen(ZURUECK, STAND, 7.4 + ((i - 7.4) * 8.6) / (SCHLAGBILDER - 7.4)), z = Math.sin(i * 7) * glatt(2.6, 3, i) * glatt(3.7, 3.3, i);
  return fertig({ ...h, kwi: h.kwi + z * 2, kw: h.kw + z });
}

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 24 }],
  [1.3, { hx: -56, hy: -384, bw: -16, pw: -8, kw: -34, maul: 1, aw: -56, al: 420, kwi: -124, vx: 420, vy: -760, afx: 176, afy: -110, afd: -20, ohr: 30, schw: 22, weh: -26, tw: 20 }, 'aus'],
  [3.6, { hx: -150, hy: -352, bw: 4, pw: 2, kw: 10, maul: 0.75, aw: -20, al: 392, kwi: -94, vx: 230, vy: -360, afx: 10, afy: -K, afd: 0, anx: -240, and: 16, any: -76, ohr: -12, schw: -10, weh: 12, tw: -16 }],
  [5.2, { hx: -196, hy: -362, bw: -6, kw: -14, vx: 150, vy: -440, anx: -330, any: -K, and: 0, ohr: 12, schw: 10, weh: -8, tw: 10 }],
  [8.6, { hy: -272, hx: -176, bw: 32, pw: 12, kw: 32, aw: 10, al: 410, vx: 80, vy: -200, anx: -300, any: -62, and: 50, afx: -100, afy: -60, afd: 46, ohr: -34, maul: 0.35 }, 'wucht'],
  [13, { hy: -244, bw: 58, kw: 50, vx: 120, vy: -120, ohr: -58, maul: 0.2 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Taumeln entgleitet ihm die Keule. */
const LOS = 4;
export function stirbt(i: number): Waffenhaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 3.2), auf = klemme((i - LOS - 3.2) / 2.6);
  return { ...h, keule: 0, kwi: mix(m.kwi, -91, fall) + 5 * Math.sin(Math.PI * auf), lx: m.nx - 80 * fall - 30 * auf, ly: mix(m.ny, -92, fall * fall) - 34 * Math.sin(Math.PI * auf) };
}
