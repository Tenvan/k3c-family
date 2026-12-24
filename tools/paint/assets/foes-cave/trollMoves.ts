// Höhlentroll: stützt sich auf die Faust, stampft langsam, reißt die Keule über den Kopf und zerschlägt den Boden.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { bewaffnet, schritt, type Waffenhaltung } from '../foes/skeleton';
import { MASS } from './trollBody';

const K = MASS.knoechel;
/** Knöchel der Stützfaust über dem Boden. */
const FAUST = 62;
export const STAND: Waffenhaltung = {
  hx: -10, hy: -350, pw: 0, bw: 0, dehn: 1, tw: 0, kx: 226, ky: -104, kw: 2, maul: 0.08, ohr: 0, nx: 0, ny: 0, vx: 436, vy: -FAUST,
  anx: -96, any: -K, and: 0, afx: 150, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 220, kvorn: 1, aw: 42, al: 186, zwei: 0, keule: 1, lx: 0, ly: 0,
};
/** Abstand der zweiten Hand am Griff. */
const GRIFF = -84;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

/** Zwei Bilder, die Kopf und Bart dem Buckel hinterherlaufen. */
const NACH = 2 / 12;
/** Stand: Tiefer Atem hebt Buckel und Keule; beim Ausatmen sinkt er schwer auf die Faust. Der Kopf folgt später, einmal schnaubt er. */
export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u), spaet = 0.5 - 0.5 * welle(u, 1, NACH), z = Math.max(0, welle(u, 1, 0.62)) ** 6;
  return fertig({
    ...STAND, hx: STAND.hx + 12 - 24 * a, hy: STAND.hy + 12 - 17 * a, bw: STAND.bw + 2 - 4.5 * a, dehn: 1 + 0.07 * a, kx: STAND.kx + 5 * welle(u, 1, 0.3), ky: STAND.ky + 12 * a - 20 * spaet, kw: STAND.kw + 5 - 9 * spaet - 5 * z,
    maul: 0.06 + 0.12 * a + 0.3 * z, ohr: -12 * z + 3 * welle(u, 1, 0.2), aw: STAND.aw + 2 * a, kwi: STAND.kwi + 3 * welle(u, 1, 0.6), schw: 4 * welle(u, 1, 0.4), weh: 8 * welle(u, 1, 0.42),
  });
}

/** Gang: Die Faust setzt kurz nach dem nahen Fuß weit vorn auf und bleibt vor dem fernen; bei jedem Tritt sackt der Leib schwer nach, Bauch und Kopf laufen hinterher. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.62, hub: 74 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 74 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 200 })), v = gangfuss(u + 0.8, { weg, stand: 0.6, hub: 120, vorn: 598, knoechel: 0, ballen: 0, ferse: 0 }), k = welle(u, 1, 0.05);
  return fertig({
    ...STAND, hx: 6 * welle(u, 2, 0.3), hy: -338 + 15 * welle(u, 2, 0.06) + 5 * welle(u, 4, 0.04), pw: 3 * k, bw: 9 + 4.5 * welle(u, 2, 0.12) - 2.5 * k, dehn: 1 - 0.04 * welle(u, 2, 0.08), tw: -22 * k,
    kx: 230, ky: -98 + 13 * welle(u, 2, 0.17), kw: 5 + 5 * welle(u, 2, 0.22), maul: 0.12 + 0.12 * welle(u, 2, 0.16), ohr: 7 * welle(u, 2, 0.28), aw: 41 + 5 * k, al: 188, kwi: 221 + 4.5 * welle(u, 2, 0.2) - 3 * k,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, vx: v.x, vy: Math.min(v.y, 0) - FAUST, schw: 3 + 8 * welle(u, 2, 0.28), weh: 6 + 6 * welle(u, 2, 0.3),
  });
}

/** Die Keule trifft auf Bild 7. */
export const SCHLAG = 7;
export const SCHLAGBILDER = 14;
const AUSHOLEN: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1.4, { hx: -20, hy: -318, bw: 9, pw: 4, kw: 10, aw: 12, al: 214, kwi: 214, maul: 0.02, schw: -4, weh: 6 }],
  // Er stemmt sich von der Faust hoch, die Keule geht hinter dem Buckel nach oben
  [3.2, { hx: -36, hy: -356, bw: -14, pw: -6, dehn: 1.05, aw: -92, al: 380, kwi: 196, kx: 220, ky: -116, kw: 2, vx: 350, vy: -470, maul: 0.5, schw: 10, weh: -12, ohr: -14 }],
  [5, { hx: -56, hy: -374, bw: -25, pw: -11, dehn: 1.1, aw: -164, al: 470, kwi: 212, kw: 6, vx: 330, vy: -760, zwei: 0.9, afx: 178, afy: -110, afd: -14, maul: 1, schw: 4, weh: -4 }, 'aus'],
  [6, { hx: 6, hy: -358, bw: -6, pw: 0, dehn: 1.05, aw: -196, al: 480, kwi: 176, kw: 6, zwei: 1, afx: 250, afy: -80, afd: -10, maul: 0.9, schw: -14, weh: 20, ohr: 14 }, 'wucht'],
  [SCHLAG, { hx: 72, hy: -300, bw: 24, pw: 12, dehn: 0.97, kx: 214, ky: -196, kw: -14, aw: -309, al: 440, kwi: 58, afx: 290, afy: -K, afd: 0, and: 22, any: -84, maul: 0.7, schw: -18, weh: 30, ohr: 26 }, 'gerade'],
  // Der Aufprall läuft durch den Leib, dann hängt er schwer über der Keule
  [8, { hy: -276, bw: 28, dehn: 0.92, aw: -312, al: 430, kwi: 62, schw: 12, weh: -14, ohr: -12, maul: 0.45 }, 'aus'],
  [9.4, { hy: -286, bw: 26, dehn: 0.95, kw: -8, schw: 2, weh: 4, ohr: 2, maul: 0.3 }],
  [12, { hx: 26, hy: -330, bw: 10, pw: 6, dehn: 0.98, kx: 222, ky: -120, kw: 0, aw: -300, al: 330, kwi: 150, zwei: 0.2, vx: 400, vy: -320, and: 4, any: -K, afx: 236, afy: -84, afd: -8, schw: 8, weh: -8 }],
  [14.2, { hx: 0, hy: -340, bw: 4, pw: 2, aw: -308, al: 200, kwi: 206, zwei: 0, vx: 440, vy: -FAUST - 30, afx: 150, afy: -K, afd: 0, schw: -4, weh: 4, maul: 0.15 }],
  [16, { ...STAND, aw: STAND.aw - 360 }, 'aus'],
];
/** Nach dem Schlag läuft der Rückweg gerafft. */
export function schlaegt(i: number): Waffenhaltung {
  const h = stuetzen(AUSHOLEN, STAND, i < 9 ? i : 9 + ((i - 9) * 7) / (SCHLAGBILDER - 9)), z = Math.sin(i * 7) * (glatt(4, 4.6, i) * glatt(5.6, 5.2, i) + 1.3 * glatt(7, 7.4, i) * glatt(9.4, 7.8, i));
  return fertig({ ...h, bw: h.bw + z, kw: h.kw + 1.6 * z, kwi: h.kwi + (i > 6 ? 0 : 1.6 * z) });
}

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 3 }],
  [1.4, { hx: -52, hy: -352, bw: -18, pw: -8, kw: -22, maul: 1, aw: 70, al: 330, kwi: 236, vx: 420, vy: -520, afx: 180, afy: -96, afd: -14, schw: 14, weh: -18, ohr: 20 }, 'aus'],
  [3.8, { hx: -86, hy: -332, bw: -4, pw: 0, kw: 4, maul: 0.7, aw: 40, al: 340, vx: 330, vy: -330, anx: -190, afx: 110, afy: -K, afd: 0, schw: -8, weh: 10, ohr: -8 }],
  // Die Knie brechen weg, er fällt auf die Fäuste, dann aufs Gesicht
  [6.4, { hx: -80, hy: -214, bw: 16, pw: 10, kw: 14, vx: 330, vy: -FAUST, anx: -250, any: -92, and: 52, afx: 60, afy: -70, afd: 30, schw: 8, weh: -12 }, 'wucht'],
  [9, { hx: -60, hy: -176, bw: 48, pw: 20, dehn: 0.9, kw: 6, aw: 60, al: 330, vx: 460, vy: -FAUST + 8, maul: 0.3, weh: 8, schw: -4, ohr: 14 }, 'wucht'],
  [14, { hy: -168, bw: 53, kw: 10, maul: 0.2, ohr: 4 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Einknicken rutscht ihm die Keule von der Schulter nach hinten. */
const LOS = 3.4;
export function stirbt(i: number): Waffenhaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 2.8);
  return { ...h, keule: 0, kvorn: 0, ny: Math.min(h.ny, -46), kwi: mix(m.kwi, 268, fall ** 1.6), lx: m.nx - 90 * fall, ly: mix(m.ny, -84, fall * fall) };
}
