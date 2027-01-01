// Schattenkrieger und Schattenmeister: tiefer Sprint mit nachgezogenen Armen, lauernder Dreipunktstand, Sprunghieb von unten, Handzeichen, Tod. Takte und Weg wie beim Wolf.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { plus, richtung } from '../foes/rig';
import { bewaffnet, schritt, type Mass, type Waffenhaltung } from '../foes/skeleton';

/** `kwf` = Winkel der zweiten Klinge in der fernen Hand, `zeichen` = Finger zum Handzeichen gestreckt. */
export interface Schattenhaltung extends Waffenhaltung { kwf: number; zeichen: number }

export const MASS: Mass = { bein: [232, 226], arm: [204, 198], rumpf: 216, schulterN: [-44, -66], schulterF: [62, -62], huefteN: [-34, 16], huefteF: [40, 12], knoechel: 46, ballen: 74, ferse: 46 };
const K = MASS.knoechel;
/** Abstand von der Hand bis zur Spitze des Kurzschwerts. */
export const KLINGE = 372;

/** Lauernder Stand: eine Hand am Boden, das Kurzschwert verkehrt herum vor der Brust. */
export const STAND: Schattenhaltung = {
  hx: -40, hy: -322, pw: 22, bw: 40, dehn: 1, tw: 10, kx: 44, ky: -134, kw: -2, maul: 0, ohr: 0, nx: 0, ny: 0, vx: 300, vy: -106,
  anx: -236, any: -K, and: 0, afx: 92, afy: -K, afd: 0, schw: 0, weh: 0, kwi: -98, kvorn: 1, aw: 66, al: 232, zwei: 0, keule: 1, lx: 0, ly: 0, kwf: 74, zeichen: 0,
};
/** Setzt die nahe Hand aus Armwinkel und Reichweite. */
export const fertig = (h: Schattenhaltung): Schattenhaltung => ({ ...h, ...bewaffnet(h, MASS, -50) });

/** Sprint: Leib fast waagerecht, Arme gestreckt nach hinten, lange Flugphasen. `weg` = Einheiten je Umlauf. */
export function lauf(u: number, weg: number): Schattenhaltung {
  const m = { weg, stand: 0.24, hub: 176 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 196 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 214 }));
  return fertig({
    ...STAND, hx: 0, hy: -378 - 20 * welle(u, 2, 0.4), pw: 34 + 3 * welle(u, 2, 0.1), bw: 64 + 3 * welle(u, 2, 0.2), dehn: 1 + 0.02 * welle(u, 2, 0.4), tw: 20 * welle(u, 1, 0.52), kx: 26, ky: -136, kw: 6 + 2 * welle(u, 2, 0.3),
    aw: -84 + 9 * welle(u, 1, 0.1) + 3 * welle(u, 2, 0.2), al: 380, kwi: -98 + 7 * welle(u, 1, 0.2), vx: -132 + 30 * welle(u, 1, 0.6), vy: -462 + 26 * welle(u, 2, 0.24), kwf: -78 + 7 * welle(u, 1, 0.7),
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 46 + 8 * welle(u, 2, 0.34), weh: 26 + 10 * welle(u, 2, 0.3),
  });
}

/** Stand: flacher Atem, der Kopf wittert, die Klinge wandert ein wenig. */
export function steht(u: number): Schattenhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return fertig({ ...STAND, hy: STAND.hy + 8 * a, bw: STAND.bw + 2 * a, kw: STAND.kw + 5 * welle(u, 1, 0.3), aw: STAND.aw - 3 * a, kwi: STAND.kwi + 4 * welle(u, 1, 0.5), kwf: STAND.kwf + 4 * welle(u, 1, 0.6), schw: 3 * welle(u, 1, 0.4), weh: 3 * a });
}

/** Der Hieb trifft auf Bild 5, wie der Biss des Wolfs. */
export const HIEB = 5;
const ANGRIFF: Stuetze<Schattenhaltung>[] = [
  [0, {}],
  [2.2, { hx: -130, hy: -262, pw: 34, bw: 62, aw: -76, al: 380, kwi: -112, vx: 190, vy: -108, kwf: -60, kw: -6, schw: -12, weh: -10 }],
  [3.7, { hx: 96, hy: -512, pw: 22, bw: 30, dehn: 1.06, aw: -62, al: 392, kwi: -76, vx: 330, vy: -930, kwf: 150, kw: 2, anx: -240, any: -190, and: 64, afx: 300, afy: -330, afd: -6, schw: 40, weh: 30, tw: -30 }, 'wucht'],
  [HIEB, { hx: 262, hy: -352, pw: 20, bw: 34, dehn: 1, aw: 88, al: 398, kwi: 84, vx: 110, vy: -560, kwf: 250, kw: -2, anx: 40, any: -96, and: 46, afx: 440, afy: -K, afd: 0, schw: 20, weh: 26, tw: 44 }, 'gerade'],
  [6.4, { hx: 292, hy: -300, bw: 44, aw: 118, kwi: 132, vx: 60, vy: -470, kwf: 262, anx: 20, any: -K, and: 0, schw: -16, weh: -14 }, 'aus'],
  [7.8, { hx: 286, hy: -306, bw: 42, aw: 112, kwi: 126, schw: 4, weh: 0 }],
  [8.8, { hx: 266, hy: -284, bw: 48, aw: 104, kwi: 130, kwf: 268 }],
  [10.6, { hx: 120, hy: -424, pw: 10, bw: 22, aw: 80, al: 280, kwi: 210, vx: 230, vy: -470, kwf: 300, tw: 20, anx: -130, any: -120, and: -6, afx: 250, afy: -130, afd: -8, schw: -24, weh: -20 }],
  [12.4, { hx: -10, hy: -396, pw: 14, bw: 28, aw: 70, al: 240, kwi: 250, vx: 290, vy: -260, kwf: 400, anx: -240, any: -60, and: 0, afx: 130, afy: -90, afd: -4, schw: -10, weh: -10, tw: 10 }, 'gerade'],
  [14, { ...STAND, kwi: 260, kwf: 434, hy: -286, bw: 46, schw: 10, weh: 8 }, 'aus'],
  [16, { ...STAND, kwi: 262, kwf: 434 }],
];
export const springt = (i: number): Schattenhaltung => fertig(stuetzen(ANGRIFF, STAND, i));

/** Handzeichen: Er richtet sich auf, stellt die Klinge senkrecht vor das Gesicht und legt zwei Finger daran. */
export function beschwoert(p: number): Schattenhaltung {
  const auf = glatt(0.06, 0.26, p) * (1 - glatt(0.78, 0.97, p)), bebt = auf * Math.sin(Math.PI * 14 * p), h = fertig({
    ...STAND, hx: mix(STAND.hx, -60, auf), hy: mix(STAND.hy, -372, auf) + 5 * welle(p, 2) * auf, pw: mix(22, 6, auf), bw: mix(40, 4, auf), kx: mix(44, 30, auf), ky: mix(-134, -150, auf), kw: mix(-2, 6, auf) + bebt,
    aw: mix(STAND.aw, 74, auf), al: mix(STAND.al, 236, auf), kwi: mix(-98, -180, auf) + bebt * 0.8, tw: mix(10, 4, auf), schw: 6 * auf + 5 * welle(p, 2, 0.3) * auf, weh: 20 * auf + 8 * welle(p, 3, 0.2) * auf, zeichen: auf,
  }), g = plus([h.nx, h.ny], richtung(h.kwi, 96));
  return { ...h, vx: mix(h.vx, g[0] - 6, auf), vy: mix(h.vy, g[1], auf) - 90 * Math.sin(Math.PI * auf), kwf: mix(STAND.kwf, 196, auf) };
}

const STERBEN: Stuetze<Schattenhaltung>[] = [
  [0, { bw: 30 }],
  [1.3, { hx: -90, hy: -380, pw: -6, bw: -20, kw: -30, aw: 130, al: 380, kwi: -210, vx: 250, vy: -830, kwf: 170, afx: 130, afy: -130, afd: -24, schw: -30, weh: -30, tw: 30 }, 'aus'],
  [3.4, { hx: -140, hy: -330, pw: 6, bw: 12, kw: 14, aw: 40, al: 340, kwi: -290, vx: 190, vy: -400, kwf: 100, afx: 30, afy: -K, afd: 0, anx: -250, schw: 20, weh: 16, tw: -10 }],
  [6.6, { hx: -130, hy: -236, pw: 20, bw: 52, kw: 36, aw: 20, al: 360, vx: 150, vy: -104, kwf: 80, anx: -330, any: -62, and: 56, afx: -60, afy: -58, afd: 50, schw: -10, weh: -6 }, 'wucht'],
  [9, { hy: -206, bw: 74, kw: 62, vx: 240, vy: -70, schw: 6, weh: 6 }, 'aus'],
  [16, { hy: -200, bw: 78 }],
];
/** Beim Taumeln entgleitet ihm die Klinge. */
const LOS = 3.4;
export function stirbt(i: number): Schattenhaltung {
  const h = fertig(stuetzen(STERBEN, STAND, i));
  if (i <= LOS) return h;
  const m = fertig(stuetzen(STERBEN, STAND, LOS)), t = klemme((i - LOS) / 3);
  return { ...h, keule: 0, kwi: mix(m.kwi, -270, t) + 24 * Math.sin(Math.PI * t), lx: m.nx + 90 * t, ly: mix(m.ny, -22, t * t) };
}
