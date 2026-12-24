// Waldhäuptling: Er wandert nicht, er wacht. Schwerer Atem, ein Schlag mit dem ganzen Baum, langsames Zusammensinken.
import { klemme, mix } from '../../core';
import { MASS } from './chiefBody';
import { stuetzen, welle, type Stuetze } from './keys';
import { bewaffnet, type Waffenhaltung } from './skeleton';

const K = MASS.knoechel;
export const STAND: Waffenhaltung = {
  hx: -20, hy: -640, pw: 5, bw: 20, dehn: 1, tw: 0, kx: 262, ky: -196, kw: 6, maul: 0.1, ohr: 0, nx: 0, ny: 0, vx: 540, vy: -470,
  anx: -230, any: -K, and: 0, afx: 230, afy: -K, afd: 0, schw: 0, weh: 0, kwi: -58, kvorn: 0, aw: -10, al: 700, zwei: 0, keule: 1, lx: 0, ly: 0,
};
/** Abstand der zweiten Hand am Stamm (zum Griffende hin). */
const GRIFF = -170;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return fertig({ ...STAND, hy: STAND.hy + 10 * a, bw: STAND.bw + 2 * a, dehn: 1 + 0.025 * a, kw: STAND.kw + 3.5 * welle(u, 1, 0.36), ky: STAND.ky + 10 * a, maul: 0.08 + 0.28 * a, vy: STAND.vy + 20 * a, kwi: STAND.kwi - 0.8 * a, schw: 2.5 * welle(u, 1, 0.4), weh: 5 * welle(u, 1, 0.3) });
}

/** Der Baum schlägt auf Bild 5 ein. */
export const SCHLAG = 5;
/** Bilder des Schlags; der Weg zurück läuft gerafft. */
export const SCHLAGBILDER = 12;
const AUSHOLEN: Stuetze<Waffenhaltung>[] = [
  [0, { kvorn: 1 }],
  [0.9, { hx: -50, bw: 12, aw: -58, al: 400, kwi: -84, kvorn: 1, maul: 0.3 }],
  [2, { hx: -90, hy: -650, bw: 2, pw: -2, dehn: 1.03, aw: -116, al: 430, kwi: -142, vx: 120, vy: -1240, zwei: 0.7, kw: -10, maul: 0.7, afx: 260, afy: -150, afd: -14, schw: 10, weh: -14, kvorn: 1 }],
  [3.4, { hx: -110, hy: -680, bw: -12, pw: -5, dehn: 1.06, aw: -158, al: 430, kwi: -160, zwei: 1, kw: -14, maul: 1, afx: 300, afy: -230, afd: -20, schw: 3, weh: -4, kvorn: 1 }, 'aus'],
  [4.2, { hx: 40, hy: -650, bw: 18, pw: 4, dehn: 1.03, aw: -222, al: 480, kwi: -198, kw: 0, afx: 420, afy: -130, afd: -14, and: 12, any: -110, maul: 0.9, schw: -16, weh: 28, kvorn: 1 }, 'wucht'],
  [SCHLAG, { hx: 110, hy: -540, bw: 46, pw: 20, dehn: 0.96, ky: -260, kw: -18, aw: -326, al: 700, kwi: -282, afx: 450, afy: -K, afd: 0, and: 28, any: -160, maul: 0.7, schw: -20, weh: 36, kvorn: 1 }, 'gerade'],
  [6, { hy: -512, bw: 50, dehn: 0.93, kwi: -279, schw: 14, weh: -12, maul: 0.5 }, 'aus'],
  [8, { hy: -526, bw: 48, kwi: -282, schw: 3, weh: 5 }],
];
const ZURUECK: Stuetze<Waffenhaltung>[] = [
  [8, { hx: 110, hy: -526, bw: 48, pw: 20, dehn: 0.94, ky: -260, kw: -18, aw: 34, al: 700, kwi: 78, zwei: 1, afx: 450, and: 28, any: -160, maul: 0.5, schw: 3, weh: 5, kvorn: 1, vx: 760, vy: -500 }],
  [10.4, { hx: 20, hy: -610, bw: 28, pw: 10, dehn: 1, aw: 44, al: 430, kwi: 44, zwei: 0.4, ky: -215, kw: -4, and: 6, any: -100, afx: 380, afy: -140, afd: -12, schw: 10, weh: -8, maul: 0.3, kvorn: 1 }],
  [11.6, { aw: -10, al: 300, kwi: 0, zwei: 0.1, kvorn: 1 }],
  [12.8, { hx: -20, hy: -630, bw: 21, pw: 6, aw: -14, al: 520, kwi: -40, zwei: 0, and: 0, any: -K, afx: 236, afy: -K, afd: 0, schw: -5, weh: 6, kvorn: 1, vx: 560, vy: -500 }],
  [14, { ...STAND, kvorn: 1 }, 'aus'],
];
export const schlaegt = (i: number): Waffenhaltung => {
  const h = i < 8 ? stuetzen(AUSHOLEN, STAND, i) : stuetzen(ZURUECK, STAND, 8 + ((i - 8) * 6) / (SCHLAGBILDER - 8));
  return fertig({ ...h, kvorn: i > 0.9 && i < 10.6 ? 1 : 0 });
};

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 24 }],
  [1.3, { hx: -70, hy: -640, bw: -4, pw: -4, kw: -22, maul: 1, aw: -26, vx: 640, vy: -980, afx: 260, afy: -140, afd: -16, schw: 16, weh: -20 }, 'aus'],
  [3.4, { hx: -110, hy: -600, bw: 16, pw: 4, kw: 6, maul: 0.7, vx: 470, vy: -560, afx: 150, afy: -K, afd: 0, schw: -8, weh: 12 }],
  [6.4, { hx: -100, hy: -390, bw: 32, pw: 10, kw: 20, vx: 420, vy: -300, anx: -370, any: -100, and: 56, afx: 170, maul: 0.5 }, 'wucht'],
  [11, { hy: -372, bw: 48, kw: 34, vx: 460, vy: -170, maul: 0.2 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Einknicken fällt ihm der Baum aus der Hand. */
const LOS = 3.4;
export function stirbt(i: number): Waffenhaltung {
  const h = roh(i);
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 2.6);
  return { ...h, keule: 0, kvorn: 0, kwi: mix(m.kwi, -84, fall * fall), lx: m.nx + 60 * fall, ly: mix(m.ny, -120, fall * fall) };
}
