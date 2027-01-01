// Grüner Ritter: ruht mit der Axt auf der Schulter, schreitet schwer, holt mit beiden Händen aus und schlägt die Axt in den Boden. Zeiten wie beim Höhlentroll.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { bewaffnet, schritt, type Mass, type Waffenhaltung } from '../foes/skeleton';

export const MASS: Mass = { bein: [230, 214], arm: [206, 200], rumpf: 250, schulterN: [-104, -92], schulterF: [118, -88], huefteN: [-60, 30], huefteF: [64, 24], knoechel: 58, ballen: 94, ferse: 58 };
const K = MASS.knoechel;
export const STAND: Waffenhaltung = {
  hx: -8, hy: -434, pw: 2, bw: 5, dehn: 1, tw: 0, kx: 50, ky: -188, kw: 4, maul: 0, ohr: 0, nx: 0, ny: 0, vx: 236, vy: -404,
  anx: -124, any: -K, and: 0, afx: 120, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 216, kvorn: 1, aw: 40, al: 232, zwei: 0, keule: 1, lx: 0, ly: 0,
};
/** Abstand der zweiten Hand am Schaft. */
const GRIFF = -96;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

/** Stand: langsamer, tiefer Atem; der Umhang regt sich, einmal hebt er den Blick. */
export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u), z = Math.max(0, welle(u, 1, 0.62)) ** 6;
  return fertig({ ...STAND, hy: STAND.hy + 9 - 11 * a, bw: STAND.bw - 3 * a, dehn: 1 + 0.035 * a, ky: STAND.ky - 6 * (0.5 - 0.5 * welle(u, 1, 1 / 6)), kw: STAND.kw + 3 * welle(u, 1, 0.3) - 7 * z, kwi: STAND.kwi + 2.4 * welle(u, 1, 0.58), vx: STAND.vx + 8 * welle(u, 1, 0.4), vy: STAND.vy + 10 * welle(u, 1, 0.2), schw: 3 * welle(u, 1, 0.4), weh: 5 * welle(u, 1, 0.45) });
}

/** Gang: Jeder Tritt sackt schwer ein, Schultern und Geweih wiegen nach. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.6, hub: 92 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 148 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 182 })), k = welle(u, 1, 0.05);
  return fertig({
    ...STAND, hx: 6 * welle(u, 2, 0.3), hy: -424 + 15 * welle(u, 2, 0.06), pw: 4 + 3 * k, bw: 12 + 4 * welle(u, 2, 0.12), dehn: 1 - 0.025 * welle(u, 2, 0.08), tw: -24 * k, kx: 54, ky: -184 + 8 * welle(u, 2, 0.16), kw: 3 + 4 * welle(u, 2, 0.2),
    aw: 40 - 5 * k, al: 234, kwi: 217 + 4 * welle(u, 2, 0.2) - 3 * k, vx: 200 + 96 * k, vy: -396 - 34 * welle(u, 1, 0.08), anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 5 + 8 * welle(u, 2, 0.28), weh: 12 + 7 * welle(u, 2, 0.32),
  });
}

/** Die Axt trifft auf Bild 7. */
export const SCHLAG = 7;
export const SCHLAGBILDER = 14;
const HIEB: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1.4, { hx: -26, hy: -398, bw: 14, pw: 6, kw: 10, aw: 54, al: 236, kwi: 210, vx: 220, vy: -470, schw: -5, weh: 8 }],
  [3.2, { hx: -46, hy: -430, bw: -8, pw: -4, dehn: 1.03, aw: 128, al: 330, kwi: 214, vx: 190, vy: -720, zwei: 0.85, kw: -6, tw: -26, schw: 10, weh: -12 }],
  [5, { hx: -62, hy: -446, bw: -20, pw: -8, dehn: 1.06, aw: 160, al: 392, kwi: 232, zwei: 1, kw: -12, tw: -10, afx: 158, afy: -146, afd: -16, schw: 4, weh: -6 }, 'aus'],
  [6, { hx: 10, hy: -428, bw: 4, pw: 2, dehn: 1.04, aw: 136, al: 400, kwi: 168, kw: -6, tw: 8, afx: 250, afy: -104, afd: -12, and: 12, any: -78, schw: -14, weh: 22 }, 'wucht'],
  [SCHLAG, { hx: 84, hy: -352, bw: 42, pw: 18, dehn: 0.98, kx: 66, ky: -192, kw: 4, aw: 53, al: 388, kwi: 66, tw: 20, afx: 306, afy: -K, afd: 0, and: 30, any: -106, schw: -18, weh: 34 }, 'gerade'],
  // Der Aufprall läuft durch den Leib, dann stemmt er die Axt aus der Erde
  [8, { hy: -330, bw: 46, dehn: 0.94, aw: 50, kwi: 64, schw: 12, weh: -8 }, 'aus'],
  [9.4, { hy: -338, bw: 44, dehn: 0.96, kw: 8, schw: 2, weh: 6 }],
  [12, { hx: 30, hy: -404, bw: 16, pw: 8, dehn: 1, kx: 52, ky: -188, kw: 2, aw: 62, al: 292, kwi: 146, zwei: 0.5, vx: 230, vy: -480, tw: 6, and: 6, any: -66, afx: 214, afy: -108, afd: -9, schw: 8, weh: -6 }],
  [14.2, { hx: 2, hy: -424, bw: 7, pw: 3, aw: 44, al: 244, kwi: 206, zwei: 0, vx: 238, vy: -410, and: 0, any: -K, afx: 120, afy: -K, afd: 0, tw: 0, schw: -4, weh: 4 }],
  [16, { ...STAND }, 'aus'],
];
export function schlaegt(i: number): Waffenhaltung {
  const h = stuetzen(HIEB, STAND, i < 9 ? i : 9 + ((i - 9) * 7) / (SCHLAGBILDER - 9)), z = Math.sin(i * 7) * glatt(7, 7.4, i) * glatt(9.4, 7.8, i);
  return fertig({ ...h, bw: h.bw + z, kw: h.kw + 2 * z });
}

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 7 }],
  [1.4, { hx: -56, hy: -432, bw: -16, pw: -8, kw: -20, aw: 70, al: 290, kwi: 226, vx: 340, vy: -640, afx: 160, afy: -100, afd: -14, schw: 14, weh: -18 }, 'aus'],
  [3.8, { hx: -92, hy: -410, bw: -2, pw: 0, kw: 6, aw: 40, al: 320, vx: 220, vy: -400, anx: -210, afx: 80, afy: -K, afd: 0, schw: -8, weh: 10 }],
  [6.6, { hx: -84, hy: -262, bw: 10, pw: 8, kw: 16, aw: 20, al: 340, vx: 190, vy: -230, anx: -270, any: -76, and: 56, afx: 60, afy: -K, afd: 0, schw: 8, weh: -14 }, 'wucht'],
  [9.4, { hx: -70, hy: -244, bw: 34, pw: 16, dehn: 0.92, kw: 28, vx: 250, vy: -120, schw: -4, weh: 8 }, 'wucht'],
  [14, { hy: -238, bw: 40, kw: 32 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Auf den Knien gleitet ihm die Axt über die Schulter nach hinten. */
const LOS = 3.4;
export function stirbt(i: number): Waffenhaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 3.2);
  return { ...h, keule: 0, kvorn: 0, ny: Math.min(h.ny, -60), roll: mix(1, -0.35, glatt(0.3, 1, fall)), kwi: mix(m.kwi, 269, fall ** 1.5), lx: m.nx - 150 * fall, ly: mix(m.ny, -66, fall * fall) };
}
