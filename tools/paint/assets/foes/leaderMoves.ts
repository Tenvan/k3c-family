// Goblin-Anführer: schwerer Schritt, drohender Stand mit geschulterter Axt, gewaltiger Hieb, langsamer Fall auf die Knie.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from './keys';
import { MASS } from './leaderBody';
import { bewaffnet, schritt, type Waffenhaltung } from './skeleton';

const K = MASS.knoechel;
export const STAND: Waffenhaltung = {
  hx: -10, hy: -528, pw: 5, bw: 14, dehn: 1, tw: 0, kx: 196, ky: -146, kw: -4, maul: 0.2, ohr: 0, nx: 0, ny: 0, vx: 360, vy: -560,
  anx: -190, any: -K, and: 0, afx: 186, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 216, kvorn: 1, aw: 8, al: 440, zwei: 0, keule: 1, lx: 0, ly: 0,
};
/** Abstand der zweiten Hand am Schaft (zum Knauf hin). */
const GRIFF = -120;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return fertig({ ...STAND, hy: STAND.hy + 9 * a, bw: STAND.bw + 2.5 * a, dehn: 1 + 0.02 * a, ky: STAND.ky + 8 * a, kw: STAND.kw + 4 * welle(u, 1, 0.38), maul: 0.15 + 0.22 * a, ohr: 8 * Math.max(0, welle(u, 1, 0.7)) ** 8, kwi: STAND.kwi + 2.5 * welle(u, 1, 0.55), vy: STAND.vy + 16 * a, schw: 2 * welle(u, 1, 0.45), weh: 4 * a });
}

/** Schwerer Gang: Jeder Tritt lässt ihn einsacken, die Axt liegt auf der Schulter. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.54, hub: 116 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 330 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 366 })), k = welle(u, 1, 0.04);
  return fertig({
    ...STAND, hx: 0, hy: -524 + 18 * welle(u, 2, 0.1) + 6 * welle(u, 4, 0.06), pw: 7, bw: 21 + 3.5 * welle(u, 2, 0.16), dehn: 1 - 0.025 * welle(u, 2, 0.12), ky: STAND.ky + 14 * welle(u, 2, 0.22), kw: -6 + 5 * welle(u, 2, 0.26), maul: 0.25 + 0.16 * welle(u, 2, 0.17),
    ohr: 6 * welle(u, 2, 0.34), tw: -30 * k, aw: 6 - 14 * k, kwi: 214 + 5 * welle(u, 2, 0.24), vx: 330 + 130 * k, vy: -560 - 60 * k,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: -5 + 9 * welle(u, 2, 0.32), weh: 12 + 10 * welle(u, 2, 0.36),
  });
}

/** Die Axt schlägt auf Bild 5 ein. */
export const HIEB = 5;
const AUSHOLEN: Stuetze<Waffenhaltung>[] = [
  [0, { kwi: -144 }],
  [2, { hx: -70, hy: -530, bw: -4, pw: -2, dehn: 1.03, aw: -138, al: 470, kwi: -142, vx: 60, vy: -1000, zwei: 0.8, tw: -30, maul: 0.7, kw: -16, afx: 200, afy: -110, afd: -14, schw: 10, weh: -12 }],
  [3.3, { hx: -86, hy: -560, bw: -16, pw: -6, dehn: 1.06, aw: -166, al: 480, kwi: -152, zwei: 1, tw: 0, maul: 1, kw: -14, afx: 226, afy: -190, afd: -20, schw: 4, weh: -4, ohr: -16 }, 'aus'],
  [4.2, { hx: 40, hy: -530, bw: 16, pw: 4, dehn: 1.03, aw: -222, al: 520, kwi: -186, kw: -2, afx: 320, afy: -96, afd: -14, and: 14, any: -78, maul: 0.9, ohr: 16, schw: -18, weh: 26 }, 'wucht'],
  [HIEB, { hx: 96, hy: -430, bw: 50, pw: 22, dehn: 0.96, ky: -196, kw: -24, aw: -326, al: 490, kwi: -280, afx: 352, afy: -K, afd: 0, and: 30, any: -108, maul: 0.7, ohr: 30, schw: -20, weh: 34 }, 'gerade'],
  [6, { hy: -404, bw: 54, dehn: 0.93, kwi: -277, ohr: -14, schw: 14, weh: -10, maul: 0.5 }, 'aus'],
  [8, { hy: -416, bw: 52, kwi: -280, ohr: 4, schw: 3, weh: 5 }],
];
const ZURUECK: Stuetze<Waffenhaltung>[] = [
  [8, { hx: 96, hy: -416, bw: 52, pw: 22, dehn: 0.94, ky: -196, kw: -24, aw: 34, al: 490, kwi: 80, zwei: 1, afx: 352, and: 30, any: -108, maul: 0.5, ohr: 4, schw: 3, weh: 5, vx: 560, vy: -400 }],
  [10.6, { hx: 30, hy: -500, bw: 26, pw: 10, dehn: 1, aw: 50, al: 400, kwi: 140, zwei: 1, ky: -160, kw: -10, and: 8, any: -70, afx: 300, afy: -96, afd: -12, schw: 12, weh: -8, tw: 20, maul: 0.3 }],
  [13.4, { hx: -6, hy: -520, bw: 16, pw: 6, aw: 12, al: 420, kwi: 206, zwei: 0, tw: -8, and: 0, any: -K, afx: 192, afy: -K, afd: 0, schw: -6, weh: 6, vx: 366, vy: -570 }],
  [16, STAND, 'aus'],
];
/** Bilder des Hiebs; der Weg zurück läuft gerafft. */
export const HIEBBILDER = 13;
export const schlaegt = (i: number): Waffenhaltung => {
  const h = i < 8 ? stuetzen(AUSHOLEN, STAND, i) : stuetzen(ZURUECK, STAND, 8 + ((i - 8) * 8) / (HIEBBILDER - 8)), z = Math.sin(i * 7) * glatt(2.7, 3.1, i) * glatt(3.8, 3.4, i);
  return fertig({ ...h, kwi: h.kwi + z * 1.5 });
};

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 18 }],
  [1.4, { hx: -60, hy: -524, bw: -12, pw: -6, kw: -30, maul: 1, aw: -30, al: 470, kwi: 200, vx: 470, vy: -940, afx: 214, afy: -106, afd: -18, ohr: 26, schw: 18, weh: -22, tw: 20 }, 'aus'],
  [4, { hx: -130, hy: -500, bw: 6, pw: 2, kw: 8, maul: 0.7, aw: 0, al: 440, kwi: 190, vx: 300, vy: -560, afx: 60, afy: -K, afd: 0, anx: -290, and: 10, any: -68, ohr: -10, schw: -8, weh: 10, tw: -12 }],
  [7.6, { hx: -120, hy: -320, bw: 26, pw: 10, kw: 24, vx: 220, vy: -260, anx: -330, any: -66, and: 58, afx: 90, afy: -K, afd: 0, ohr: -26, maul: 0.4 }, 'wucht'],
  [13, { hy: -300, bw: 48, kw: 42, vx: 260, vy: -150, ohr: -50, maul: 0.2 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Einknicken entgleitet ihm die Axt. */
const LOS = 4;
export function stirbt(i: number): Waffenhaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 3.4);
  return { ...h, keule: 0, kvorn: 0, kwi: mix(m.kwi, 268, fall * fall), lx: m.nx - 40 * fall, ly: mix(m.ny, -60, fall * fall) };
}
