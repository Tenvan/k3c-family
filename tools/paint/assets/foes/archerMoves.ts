// Goblin-Bogenschütze: Lauf mit Pfeil auf der Sehne, lauernder Stand, Schuss mit neuem Pfeil aus dem Köcher, Sturz auf den Rücken.
import { glatt, klemme, mix } from '../../core';
import { MASS, type Schuetzengerippe, type Schuetzenhaltung } from './archerBody';
import { PFEIL, SEHNE } from './archerBow';
import { gangfuss, stuetzen, welle, type Stuetze } from './keys';
import { kreuz, zwischen, type P2 } from './rig';
import { gerippe as knochen, schritt } from './skeleton';

const K = MASS.knoechel;
export const STAND: Schuetzenhaltung = {
  hx: 0, hy: -480, pw: 3, bw: 16, dehn: 1, tw: 0, kx: 84, ky: -118, kw: 2, maul: 0.1, ohr: 0, nx: 60, ny: -500, vx: 304, vy: -470,
  anx: -140, any: -K, and: 0, afx: 136, afy: -K, afd: 0, schw: 15, weh: 0, bo: 55, zug: 26, sehne: 0, bogen: 1, lx: 0, ly: 0, nock: 1, pfeil: 1, pw2: 0, zipf: 0,
};

/** Kerbe des Pfeils auf der Sehne. */
const kerbe = (h: Schuetzenhaltung): P2 => kreuz([h.vx, h.vy], h.bo)(SEHNE - h.zug, 0);

export function gerippe(h: Schuetzenhaltung): Schuetzengerippe {
  const [nx, ny] = zwischen([h.nx, h.ny], kerbe(h), klemme(h.nock)), an = h.bogen > 0.5, g = knochen({ ...h, nx, ny }, MASS), fest = h.nock > 0.97 && an;
  // Beim Spannen wandert der Ellbogen auf die Linie des Pfeils
  if (fest) g.armN.ellbogen = zwischen(g.armN.ellbogen, kreuz([nx, ny], h.bo)(-206, -26), glatt(70, 230, h.zug));
  return { ...g, fest, bogenkreuz: kreuz(an ? [h.vx, h.vy] : [h.lx, h.ly], h.bo) };
}

/** Spitze des Pfeils in der Hand oder null, wenn gerade keiner da ist. */
export function pfeilspitze(g: Schuetzengerippe): P2 | null {
  const { h } = g;
  return h.pfeil > 0.5 ? kreuz(g.armN.hand, h.nock > 0.5 ? h.bo : h.pw2)(PFEIL, 0) : null;
}

export function lauf(u: number, weg: number): Schuetzenhaltung {
  const m = { weg, stand: 0.48, hub: 104 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 232 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 262 }));
  return {
    ...STAND, hy: -468 + 14 * welle(u, 2, 0.1), pw: 9, bw: 27 + 2.5 * welle(u, 2, 0.18), kx: 90, ky: -112 + 9 * welle(u, 2, 0.6), kw: -8 + 2.5 * welle(u, 2, 0.3), ohr: 5 * welle(u, 2, 0.3), tw: -12 * welle(u, 1, 0.02),
    vx: 322 + 16 * welle(u, 1, 0.55), vy: -452 + 12 * welle(u, 2, 0.16), bo: 57 + 3 * welle(u, 2, 0.22), zug: 28, anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh,
    schw: 27 + 7 * welle(u, 2, 0.34), weh: 10 + 14 * welle(u, 2, 0.4), zipf: -34 + 26 * welle(u, 2, 0.36),
  };
}

/** Stand: Er wittert, der Zipfel pendelt, die Bogenhand hebt und senkt sich. */
export function steht(u: number): Schuetzenhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return { ...STAND, hy: STAND.hy + 6 * a, bw: STAND.bw + 2 * a, kw: STAND.kw + 4 * welle(u, 1, 0.35), ohr: 10 * Math.max(0, welle(u, 1, 0.65)) ** 6, vy: STAND.vy + 10 * a, bo: STAND.bo + 2 * a, schw: 15 + 3 * welle(u, 1, 0.3), weh: 4 * welle(u, 1, 0.45), zipf: 10 * welle(u, 1, 0.5) };
}

/** Die Sehne schnellt auf Bild 8 los (0,5 s): Das Spiel steigt bei Bogenschützen nach 0,45 s in den Angriff ein, dann fliegt auch der Pfeil. */
export const SCHUSS = 8;
export const SCHUSSBILDER = 18;
/** Letztes Stützbild des Spannens und des Ladens. */
const GESPANNT = 5;
const GELADEN = 16;
const ANSCHLAG: Partial<Schuetzenhaltung> = { vx: 524, vy: -772, bo: -1, zug: 264, hy: -472, bw: 1, pw: -2, tw: -48, kx: 68, ky: -122, kw: 0, maul: 0 };
const SPANNEN: Stuetze<Schuetzenhaltung>[] = [
  [0, {}],
  [2, { ...ANSCHLAG, vx: 492, vy: -786, bo: -9, zug: 84, bw: 6, tw: -30, schw: 24, zipf: -20, weh: 12 }],
  [4, { ...ANSCHLAG, bw: -1, schw: 9, zipf: 6, weh: -4 }],
  [GESPANNT, { zug: 272, bw: -2.5, kw: 1, schw: 15, zipf: 0, weh: 0 }],
];
const AN_DER_SEHNE = kerbe({ ...STAND, zug: 0 });
const LADEN: Stuetze<Schuetzenhaltung>[] = [
  [GESPANNT, { ...ANSCHLAG, bw: -2.5, nock: 0, pfeil: 0, zug: 0, nx: 130, ny: -772, schw: 15 }],
  [5.6, { nx: -54, ny: -806, vx: 552, vy: -774, bo: 5, bw: 5, tw: -60, schw: 30, zipf: -30, weh: 16, maul: 0.7, ohr: 10 }, 'aus'],
  [6.8, { nx: -84, ny: -790, vx: 540, vy: -752, bo: 21, bw: 7, kw: -4, schw: 8, zipf: 16, weh: -10, ohr: -6 }],
  [8.2, { nx: -120, ny: -880, vx: 490, vy: -690, bo: 30, maul: 0.3, schw: 16, zipf: 0, weh: 0, ohr: 0 }],
  [10, { nx: -158, ny: -940, vx: 400, vy: -570, bo: 44, bw: 9, tw: -34, kw: 4 }],
  [11.4, { nx: -40, ny: -1070, pw2: 112, bw: 6, vx: 352, vy: -520, bo: 50 }, 'aus'],
  [13.2, { nx: 176, ny: -760, pw2: 62, bw: 14, tw: -8, vx: 314, vy: -482, bo: 54 }],
  [14.8, { nx: AN_DER_SEHNE[0], ny: AN_DER_SEHNE[1], pw2: 55, bw: 16, tw: 0, vx: STAND.vx, vy: STAND.vy, bo: 55, zug: 0 }],
  [16, { ...STAND, nx: AN_DER_SEHNE[0], ny: AN_DER_SEHNE[1] }],
];
export function schiesst(i: number): Schuetzenhaltung {
  if (i < SCHUSS) return stuetzen(SPANNEN, STAND, (i * GESPANNT) / SCHUSS);
  const s = (i - SCHUSS) / 16, t = mix(GESPANNT, GELADEN, (i - SCHUSS) / (SCHUSSBILDER - SCHUSS)), fest = t >= 14.8;
  return { ...stuetzen(LADEN, STAND, t), nock: fest ? 1 : 0, pfeil: t > 10.4 ? 1 : 0, zug: fest ? 26 * klemme(t - 14.8) : 0, sehne: 46 * Math.exp(-s * 8) * Math.cos(s * 82) };
}

const STERBEN: Stuetze<Schuetzenhaltung>[] = [
  [0, { bw: 20 }],
  [1.3, { hx: -40, bw: -16, pw: -8, kw: -30, maul: 1, vx: 404, vy: -860, bo: -30, zug: 0, nx: -60, ny: -640, tw: 24, afx: 158, afy: -96, afd: -20, schw: -8, weh: -26, zipf: 40, ohr: 14 }, 'aus'],
  [3.4, { hx: -110, hy: -462, bw: 8, pw: 4, kw: 12, maul: 0.6, vx: 236, vy: -520, bo: 20, nx: 40, ny: -690, tw: -10, afx: -10, afy: -K, afd: 0, anx: -260, schw: 30, weh: 18, zipf: -30, ohr: -8 }],
  [5, { hx: -160, hy: -440, bw: -16, kw: -20, vx: 150, vy: -640, nx: -40, ny: -700, schw: -6, weh: -8, zipf: 10 }],
  [8, { hx: -330, hy: -150, bw: -78, pw: -64, kw: -58, anx: -130, any: -62, and: -18, afx: -14, afy: -96, afd: -30, vx: -210, vy: -420, nx: -320, ny: -330, schw: -70, weh: 0, zipf: 20, ohr: 40 }, 'wucht'],
  [9, { hy: -112, bw: -91, pw: -84, kx: 92, ky: -124, kw: -66, vx: -196, vy: -170, nx: -200, ny: -60, afy: -K, any: -K, and: 0, afd: 0, schw: -84, maul: 0.7, ohr: 58, zipf: 0 }, 'aus'],
  [16, { maul: 0.4 }],
];
/** Beim Taumeln fällt ihm der Bogen aus der Hand. */
const LOS = 4;
export function stirbt(i: number): Schuetzenhaltung {
  const h = { ...stuetzen(STERBEN, STAND, i), nock: i < 0.6 ? 1 : 0, pfeil: i < 0.6 ? 1 : 0 };
  if (i <= LOS) return h;
  const m = stuetzen(STERBEN, STAND, LOS), fall = klemme((i - LOS) / 4), auf = klemme((i - LOS - 4) / 2.4);
  return { ...h, bogen: 0, lx: m.vx + 60 * fall, ly: mix(m.vy, -34, fall * fall) - 30 * Math.sin(Math.PI * auf), bo: mix(m.bo, 84, fall) + 5 * Math.sin(Math.PI * auf) };
}
