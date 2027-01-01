// Wegelagerer: geduckter Stand, schleichender Lauf mit Sack auf dem Buckel, Dolchstoß, Tod. Zeiten wie beim Gierling.
import { klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { schritt, type Haltung, type Mass } from '../foes/skeleton';

export const MASS: Mass = { bein: [215, 205], arm: [172, 166], rumpf: 205, schulterN: [-26, -72], schulterF: [46, -66], huefteN: [-28, 16], huefteF: [30, 12], knoechel: 42, ballen: 66, ferse: 42 };
const K = MASS.knoechel;
/** Dazu: Winkel der nahen Hand gegen den Unterarm, Dolch gezogen (1) und sein Winkel, Sack auf dem Rücken (0) oder frei bei lx/ly (1), sein Schwung. */
export interface Diebhaltung extends Haltung { nw: number; klinge: number; kwi: number; sack: number; lx: number; ly: number; sw: number }

export const STAND: Diebhaltung = {
  hx: -70, hy: -368, pw: 16, bw: 44, dehn: 1, tw: 0, kx: 46, ky: -156, kw: 4, maul: 0, ohr: 0, nx: 322, ny: -388, vx: 256, vy: -452,
  anx: -176, any: -K, and: 0, afx: 84, afy: -K, afd: 0, schw: 0, weh: 0, nw: 6, klinge: 0, kwi: 90, sack: 0, lx: 0, ly: 0, sw: 0,
};

/** Lauern: Er wiegt sich, die langen Finger spielen, der Kopf ruckt einmal zum Opfer. */
export function steht(u: number): Diebhaltung {
  const a = 0.5 - 0.5 * welle(u), z = Math.max(0, welle(u, 1, 0.66)) ** 8;
  return {
    ...STAND, hx: STAND.hx + 8 * welle(u, 1, 0.3), hy: STAND.hy + 12 * a, bw: STAND.bw + 3 * a, kx: STAND.kx + 10 * z, ky: STAND.ky + 7 * a - 8 * z, kw: STAND.kw + 5 * a - 14 * z,
    nx: STAND.nx + 14 * welle(u, 1, 0.35), ny: STAND.ny + 16 * a + 8 * welle(u, 2, 0.2), nw: STAND.nw + 13 * welle(u, 2, 0.1), vx: STAND.vx + 4 * a, vy: STAND.vy + 12 * a, schw: 2 * welle(u, 1, 0.5), weh: 4 * welle(u, 1, 0.55), sw: 3 * welle(u, 1, 0.45),
  };
}

/** Lauf: weit vorgebeugt auf leisen Sohlen, der Sack hüpft nach. */
export function lauf(u: number, weg: number): Diebhaltung {
  const m = { weg, stand: 0.36, hub: 128 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 148 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 168 })), k = welle(u, 1, 0.02), auf = welle(u, 2, 0.34);
  return {
    ...STAND, hx: -54, hy: -384 - 20 * auf, pw: 18 + 3 * k, bw: 50 + 4 * welle(u, 2, 0.12), tw: -20 * k, kx: 48, ky: -154 + 8 * welle(u, 2, 0.2), kw: 0 + 5 * welle(u, 2, 0.25),
    nx: 232 - 150 * k, ny: -352 - 34 * welle(u, 1, 0.55) - 14 * auf, nw: 10 - 26 * k, vx: 280, vy: -454 - 20 * auf,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 16 + 9 * welle(u, 2, 0.3), weh: 26 + 10 * welle(u, 2, 0.36), sw: 9 * welle(u, 2, 0.02),
  };
}

/** Der Dolch trifft auf Bild 5, wie der Krallenhieb des Gierlings. */
export const STICH = 5;
const ANGRIFF: Stuetze<Diebhaltung>[] = [
  [0, {}],
  // Griff an den Gürtel
  [1.4, { hx: -96, hy: -330, bw: 46, kw: -4, nx: 76, ny: -372, nw: 30, vx: 236, vy: -424, tw: 10, schw: -4, kwi: 200 }],
  // Ausholen: tief geduckt, die Klinge weit hinten
  [3, { hx: -128, hy: -306, bw: 34, pw: 8, kx: 58, ky: -150, kw: -12, nx: -196, ny: -506, nw: 20, kwi: 150, vx: 210, vy: -420, tw: -34, afx: 92, schw: 6, weh: -12, sw: -8 }, 'aus'],
  [4, { hx: 0, hy: -372, bw: 46, pw: 14, kw: -4, nx: 150, ny: -560, kwi: 104, vx: 300, vy: -450, tw: 10, afx: 240, afy: -110, afd: -14, and: 22, any: -74, schw: 20, weh: 30, sw: 12 }, 'wucht'],
  [STICH, { hx: 128, hy: -300, bw: 44, pw: 20, kx: 40, ky: -160, kw: -12, nx: 590, ny: -366, nw: 0, kwi: 87, vx: 380, vy: -360, tw: 46, afx: 330, afy: -K, afd: 0, and: 36, any: -90, anx: -140, schw: 26, weh: 44, sw: 16 }, 'gerade'],
  [6.2, { hx: 142, hy: -290, bw: 47, nx: 604, ny: -350, kwi: 84, schw: 4, weh: 10, sw: -12 }, 'aus'],
  // Er dreht die Klinge, zieht sie heraus und huscht zurück
  [7.6, { hx: 120, hy: -304, bw: 45, nx: 520, ny: -366, kwi: 92, kw: -4, weh: -8, sw: 4 }],
  [10.4, { hx: -20, hy: -392, bw: 40, pw: 14, kx: 46, ky: -156, kw: 2, nx: 270, ny: -450, kwi: 120, vx: 262, vy: -470, tw: 8, afx: 190, afy: -84, afd: -8, and: 6, any: -66, anx: -160, schw: -10, weh: -14, sw: -8 }],
  [13, { hx: -74, hy: -338, bw: 48, kw: 8, nx: 84, ny: -380, nw: 30, kwi: 196, afx: 84, afy: -K, afd: 0, and: 0, any: -K, anx: -176, vx: 250, vy: -432, tw: 0, schw: 6, weh: 6, sw: 5 }],
  [16, STAND, 'aus'],
];
export const sticht = (i: number): Diebhaltung => ({ ...stuetzen(ANGRIFF, STAND, i), klinge: i >= 1.5 && i < 13 ? 1 : 0 });

const STERBEN: Stuetze<Diebhaltung>[] = [
  [0, { bw: 46 }],
  [1.3, { hx: -120, hy: -372, bw: 8, pw: 0, kw: -32, nx: 190, ny: -690, nw: -10, vx: 250, vy: -560, afx: 110, afy: -100, afd: -18, schw: -16, weh: -30, sw: -14, tw: 20 }, 'aus'],
  [3.4, { hx: -176, hy: -344, bw: 20, pw: 8, kw: 6, nx: 130, ny: -500, vx: 160, vy: -620, afx: 10, afy: -K, afd: 0, anx: -270, schw: 8, weh: 12 }],
  // Die Knie geben nach, er langt noch nach seinem Sack und fällt aufs Gesicht
  [6.6, { hx: -170, hy: -210, bw: 44, pw: 26, kw: 20, nx: 190, ny: -240, nw: 20, vx: 220, vy: -260, anx: -300, any: -62, and: 52, afx: -60, afy: -62, afd: 48, schw: 4, weh: -18, tw: 0 }, 'wucht'],
  [9, { hx: -150, hy: -130, bw: 82, pw: 52, kx: 30, ky: -130, kw: 30, nx: 330, ny: -40, nw: 14, vx: 300, vy: -60, anx: -340, any: -34, and: 70, afx: -250, afy: -34, afd: 70, schw: 10, weh: 10 }, 'wucht'],
  [16, { hy: -122, kw: 34 }],
];
/** Bild, in dem ihm der Sack entgleitet, und seine Falldauer. */
export const SACK_LOS = 2;
const FALL = 4;
export const LIEGT: [number, number] = [-330, -112];
/** Liegt der Sack frei, bleibt er, wo er gefallen ist. */
export function stirbt(i: number, von: [number, number]): Diebhaltung {
  const h = stuetzen(STERBEN, STAND, i), t = klemme((i - SACK_LOS) / FALL);
  if (i <= SACK_LOS) return h;
  return { ...h, sack: 1, lx: mix(von[0], LIEGT[0], t ** 0.8), ly: mix(von[1], LIEGT[1], t * t) - 26 * Math.sin(Math.PI * klemme((i - SACK_LOS - FALL) / 2)), sw: -40 * t };
}
