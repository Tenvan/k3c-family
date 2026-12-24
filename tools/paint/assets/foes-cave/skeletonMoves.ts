// Skelett: klappernder Stand, ruckender Gang, Schwerthieb von oben; im Tod fällt es auseinander.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { kreuz, type P2 } from '../foes/rig';
import { bewaffnet, gerippe, schritt, type Arm, type Waffenhaltung } from '../foes/skeleton';
import { MASS, type Knochengerippe } from './skeletonBody';

const K = MASS.knoechel;
/** Krummer Stand, Schwert vor sich, die leere Klaue vorgestreckt. */
export const STAND: Waffenhaltung = {
  hx: -14, hy: -486, pw: 6, bw: 15, dehn: 1, tw: 0, kx: 74, ky: -204, kw: 4, maul: 0.12, ohr: 0, nx: 0, ny: 0, vx: 236, vy: -500,
  anx: -104, any: -K, and: 0, afx: 84, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 128, kvorn: 1, aw: 34, al: 262, zwei: 0, keule: 1, lx: 0, ly: 0,
};
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, -40);
/** Klappern: kurzes Zittern, das nach einem Stoß bei Phase v ausklingt. */
const klapper = (u: number, v: number, n = 5) => {
  const t = (((u - v) % 1) + 1) % 1;
  return Math.sin(t * n * Math.PI * 4) * Math.exp(-t * 9) * glatt(0, 0.04, t);
};

/** Zwei Bilder, die der Schädel dem Brustkorb hinterherläuft. */
const NACH = 2 / 12;
/** Stand: Es wankt und hebt sich in den Knien, der Schädel nickt nach, in Bild 5 und 6 klappert der Kiefer. */
export function steht(u: number): Waffenhaltung {
  const w = welle(u), i = u * 12, z = Math.max(0, welle(u, 1, 0.34)) ** 5, k = klapper(u, 0.36), schnapp = klemme(1 - Math.abs(i - 4)) * 0.75 + klemme(1 - Math.abs(i - 6)) * 0.6 - klemme(1 - Math.abs(i - 5)) * 0.1;
  return fertig({
    ...STAND, hx: STAND.hx + 7 * w, hy: STAND.hy + 11 - 11 * w, dehn: 1 + 0.022 * w, bw: STAND.bw - 2.4 * w, tw: 7 * welle(u, 1, 0.3), ky: STAND.ky - 7 * welle(u, 1, NACH), kw: STAND.kw - 5.5 * welle(u, 1, NACH) - 4 * z + 3 * k,
    maul: klemme(0.1 + 0.12 * z + schnapp), aw: STAND.aw + 4 * welle(u, 1, 0.3), kwi: STAND.kwi + 6 * welle(u, 1, 0.42) + 2 * k, vx: STAND.vx + 13 * welle(u, 1, 0.55), vy: STAND.vy + 20 * welle(u, 1, 0.35), schw: 3 * welle(u, 1, 0.4), weh: 5 * welle(u, 1, 0.5),
  });
}

/** Gang: steif und ruckig, jeder Tritt läuft klappernd durch Schultern, Kopf und Kiefer. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.5, hub: 92 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 188 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 214 })), k = welle(u, 1, 0.03), r = klapper(u * 2, 0.06, 3);
  return fertig({
    ...STAND, hx: 0, hy: -470 + 15 * welle(u, 2, 0.05), pw: 9 + 4 * k, bw: 21 + 4 * welle(u, 2, 0.12), tw: -26 * k, kx: 80, ky: -200 + 7 * welle(u, 2, 0.14), kw: 3 + 6 * welle(u, 2, 0.2) + 3 * r, maul: 0.2 + 0.2 * welle(u, 2, 0.12) + 0.14 * r,
    aw: 40 - 17 * k, al: 270, kwi: 126 - 9 * welle(u, 1, 0.12) + 4 * r, vx: 206 + 96 * k, vy: -470 - 46 * welle(u, 1, 0.08) + 12 * r,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: 9 + 12 * welle(u, 2, 0.3), weh: 18 + 9 * welle(u, 2, 0.36),
  });
}

/** Der Hieb trifft auf Bild 6. */
export const HIEB = 6;
export const HIEBBILDER = 14;
const HIEBWEG: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1.4, { hx: -36, hy: -462, bw: 24, pw: 10, kw: 10, aw: 58, al: 250, kwi: 96, tw: 14, vx: 210, vy: -440, maul: 0.05, schw: -4 }],
  [3, { hx: -66, hy: -492, bw: -4, pw: 0, kw: -14, aw: 142, al: 330, kwi: 214, tw: -34, vx: 260, vy: -640, afx: 96, afy: -92, afd: -14, maul: 0.7, schw: 12, weh: -10 }, 'aus'],
  [4.4, { hx: -74, hy: -500, bw: -12, kw: -18, aw: 160, al: 344, kwi: 246, tw: -42, vx: 290, vy: -690, afx: 112, afy: -124, afd: -18, maul: 1, schw: 4, weh: -4 }, 'aus'],
  [5.2, { hx: 20, hy: -470, bw: 14, pw: 6, kw: 0, aw: 112, al: 380, kwi: 160, tw: 10, vx: 160, vy: -500, afx: 214, afy: -90, afd: -14, and: 10, any: -54, maul: 0.9, schw: -16, weh: 22 }, 'wucht'],
  [HIEB, { hx: 78, hy: -418, bw: 40, pw: 20, kx: 88, ky: -198, kw: -10, aw: 56, al: 378, kwi: 74, tw: 44, vx: 10, vy: -400, afx: 254, afy: -K, afd: 0, and: 30, any: -84, maul: 0.6, schw: -18, weh: 34 }, 'gerade'],
  [7, { hx: 86, hy: -404, bw: 46, aw: 26, al: 372, kwi: 34, tw: 52, vx: -40, vy: -420, maul: 0.35, schw: 10, weh: 14 }, 'aus'],
  [8.6, { hy: -410, bw: 44, aw: 22, kwi: 28, kw: -14, maul: 0.7, weh: -4, schw: 4 }],
  // Es richtet sich in Rucken wieder auf
  [11.4, { hx: 28, hy: -462, bw: 28, pw: 12, kx: 78, ky: -202, kw: 8, aw: 30, al: 300, kwi: 82, tw: 14, vx: 180, vy: -430, and: 4, any: -K, afx: 176, afy: -86, afd: -10, maul: 0.15, schw: 8, weh: -8 }],
  [13.4, { hx: -4, hy: -478, bw: 13, kw: -2, aw: 38, al: 264, kwi: 134, tw: -4, vx: 244, vy: -520, afx: 84, afy: -K, afd: 0, schw: -5, weh: 6, maul: 0.4 }],
  [16, { ...STAND }, 'aus'],
];
/** Nach dem Hieb läuft der Rückweg gerafft. */
export function schlaegt(i: number): Waffenhaltung {
  const h = stuetzen(HIEBWEG, STAND, i < 8 ? i : 8 + ((i - 8) * 8) / (HIEBBILDER - 8)), z = Math.sin(i * 8) * (glatt(3, 3.6, i) * glatt(4.6, 4.2, i) + 1.6 * glatt(6.2, 6.8, i) * glatt(9.4, 7, i));
  return fertig({ ...h, kwi: h.kwi + 2.4 * z, kw: h.kw + 2.6 * z, maul: klemme(h.maul + 0.08 * z) });
}

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 20 }],
  [1.4, { hx: -58, hy: -478, bw: -20, pw: -8, kw: -30, maul: 1, aw: 88, al: 330, kwi: 190, vx: 330, vy: -780, afx: 130, afy: -110, afd: -20, schw: 24, weh: -26, tw: 26 }, 'aus'],
  [3.4, { hx: -104, hy: -470, bw: -6, kw: -8, aw: 50, al: 330, kwi: 150, vx: 250, vy: -560, afx: 60, afy: -K, afd: 0, anx: -170, schw: -10, weh: 10, tw: 0 }],
  // Die Gelenke geben nach: Becken und Brust sacken senkrecht zusammen
  [6.4, { hx: -96, hy: -118, bw: 20, pw: 24, dehn: 0.86, anx: -300, any: -K, and: 6, afx: 170, afy: -K, afd: -6, vx: 200, vy: -60, schw: 26, weh: -30 }, 'wucht'],
  [8, { hx: -92, hy: -84, bw: 52, pw: 30, dehn: 0.62, vx: 220, vy: -30, schw: 10, weh: 10 }, 'aus'],
  [14, { hy: -76, bw: 58, dehn: 0.56 }],
];

/** Freier Fall mit einem Aufspringer: Höhe über dem Boden zur Zeit t (Bilder), von y0 bis `boden`. */
function fall(y0: number, boden: number, t: number): number {
  const g = 27, auf = Math.sqrt(Math.max(1, (boden - y0) / g));
  if (t <= auf) return y0 + g * t * t;
  const s = (t - auf) / (auf * 0.62);
  return s < 1 ? boden - (boden - y0) * 0.15 * 4 * s * (1 - s) : boden;
}
/** Bewegt einen Arm als starres Stück: dreht um den Ellbogen und fällt. */
function loesen(a: Arm, t: number, [weg, dreh]: P2): Arm {
  const e: P2 = [a.ellbogen[0] + weg * Math.min(t, 7), fall(a.ellbogen[1], -30, t)], flach = klemme(t / 5), w = dreh * Math.min(t, 6);
  const um = (p: P2): P2 => {
    const [x, y] = kreuz([0, 0], w)(p[0] - a.ellbogen[0], p[1] - a.ellbogen[1]);
    return [e[0] + x, Math.min(-22, e[1] + y * mix(1, 0.25, flach))];
  };
  return { schulter: um(a.schulter), ellbogen: e, hand: um(a.hand) };
}

/** Bild, bei dem die Gelenke reißen. */
const LOS = 3.6;
export function stirbt(i: number): Knochengerippe {
  const h = fertig(stuetzen(STERBEN, STAND, i)), g = gerippe(h, MASS), t = i - LOS;
  if (t <= 0) return g;
  const alt = gerippe(fertig(stuetzen(STERBEN, STAND, LOS)), MASS), armN = loesen(alt.armN, t, [10, 13]), armF = loesen(alt.armF, t + 0.5, [16, -11]), roll = Math.min(t, 8);
  const kopf = kreuz([alt.hals[0] + 24 * roll, fall(alt.hals[1], -96, Math.max(0, t - 0.3))], alt.h.kw + 16 * roll), liegt = klemme(t / 4.2);
  const lage = { ...h, keule: 0, kwi: mix(alt.h.kwi, 86, liegt ** 1.5), lx: alt.h.nx + 22 * Math.min(t, 6), ly: fall(alt.h.ny, -26, t) };
  return { ...g, h: lage, armN, armF, kopf, hals: kopf(0, 0) };
}
