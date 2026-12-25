// „Waldwand“ der Welt Sengoku: hinten ein Bambushain, davor alte Kirschbäume unter einem geschlossenen Blütendach.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { GEH } from '../landscape/common';
import { pm, Tonbild } from '../landscape/toneImage';
import { stamm, type Stamm } from '../landscape/trunks';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { bambuswolke, halm, halmlage, type Halm } from './bamboo';
import { bluetenballen, bluetenzweig, zweigton } from './blossom';

const OBEN = -60, FUSS = GEH + 5;

/** Bambusstand: Halme als [Versatz am Fuß, halbe Dicke, Versatz der Spitze]. */
interface Stand { seed: number; halme: [number, number, number][] }

function stand(q: Stand): Ebenen {
  const weit = Math.ceil(Math.max(...q.halme.map(([x, d, n]) => Math.max(Math.abs(x), Math.abs(x + n)) + d + 34))), b = new Tonbild(weit * 2, FUSS - OBEN + 24), r = zufall(q.seed);
  q.halme.forEach(([x, dick, neig], i) => {
    const s: Halm = { h: FUSS - OBEN, dick, neig, seed: q.seed + i * 5 };
    halm(b, weit + x, FUSS - OBEN, s);
    // Dünne Seitenzweige an den Knoten, Knotenwurzeln am Fuß
    for (let k = 0; k < 4; k++) { const [mx, my] = halmlage(s, 0.35 + r() * 0.5), w = r() < 0.5 ? 1 : -1, l = 14 + r() * 18; b.zug([[weit + x + mx, FUSS - OBEN + my, 1], [weit + x + mx + w * l * 0.6, FUSS - OBEN + my - l * 0.6, 0.8], [weit + x + mx + w * l, FUSS - OBEN + my - l * 0.7, 0.4]], () => [0.3, pm(w * 0.5), 1]); }
    for (let k = 0; k < 6; k++) { const u = r() * 2 - 1; b.zug([[weit + x + u * dick, FUSS - OBEN - 5 - r() * 4, 0.9], [weit + x + u * dick * 2, FUSS - OBEN + 2, 0.5]], () => [0.2, 0.5, 0.4]); }
  });
  return { farbe: b.ebene(), fx: weit, fy: GEH - OBEN };
}

const TIEF: Stand[] = [
  { seed: 41, halme: [[-24, 5, -18], [2, 6.4, 10], [24, 5.4, 26]] }, { seed: 99, halme: [[-14, 6, 12], [12, 5, -14]] }, { seed: 157, halme: [[-30, 5, -30], [-6, 6.6, 6], [16, 5, 20], [36, 4.6, 34]] }, { seed: 219, halme: [[-10, 6.4, -10], [14, 5.4, 18]] }, { seed: 325, halme: [[-20, 5.4, 16], [4, 5, -6], [26, 6, 8]] },
];
/** Kirschstämme der Mitte und vorn, mit Ästen, die ins Blütendach greifen. */
const MITTE: Stamm[] = [
  { b: 32, neigung: 38, seed: 518, wurzeln: 5, moos: 0.3, wetter: 1, aeste: [{ y: 250, s: -1, l: 190, dick: 0.3 }, { y: 180, s: 1, l: 170, dick: 0.28 }] }, { b: 27, neigung: -46, seed: 500, wurzeln: 4, moos: 0.2, aeste: [{ y: 300, s: 1, l: 180, dick: 0.3 }] },
  { b: 35, neigung: -24, seed: 570, wurzeln: 5, moos: 0.4, aeste: [{ y: 220, s: 1, l: 180, dick: 0.32 }, { y: 290, s: -1, l: 150, dick: 0.24 }] }, { b: 24, neigung: 60, seed: 522, wurzeln: 4, moos: 0.2, aeste: [{ y: 260, s: -1, l: 170, dick: 0.32 }] },
];
const VORN: Stamm[] = [
  { b: 62, neigung: -56, seed: 623, wurzeln: 7, moos: 0.45, aeste: [{ y: 300, s: 1, l: 260, dick: 0.3 }, { y: 210, s: -1, l: 230, dick: 0.26 }] }, { b: 54, neigung: 74, seed: 629, wurzeln: 6, moos: 0.3, wetter: 1, aeste: [{ y: 340, s: -1, l: 250, dick: 0.32 }] },
  { b: 78, neigung: 30, seed: 631, wurzeln: 8, moos: 0.6, aeste: [{ y: 260, s: -1, l: 280, dick: 0.28 }, { y: 330, s: 1, l: 230, dick: 0.24 }] }, { b: 96, neigung: -34, seed: 637, wurzeln: 9, moos: 0.6, wetter: 1, aeste: [{ y: 290, s: 1, l: 300, dick: 0.26 }, { y: 350, s: -1, l: 240, dick: 0.2 }] },
  { b: 58, neigung: 52, seed: 653, wurzeln: 6, moos: 0.3, aeste: [{ y: 280, s: 1, l: 240, dick: 0.3 }] },
];

/** Strohseil mit Papierstreifen um den ältesten Stamm: Er gilt als heilig. */
function heilig(q: Stamm): Ebenen {
  const e = stamm(q), b = new Tonbild(e.farbe.w, e.farbe.h), y = 476 - OBEN, r = zufall(9), halb = q.b * 0.56, mitte = e.fx + q.neigung * 0.05 - 3;
  for (let i = 0; i < 34; i++) { const u = (i / 33) * 2 - 1, X = mitte + u * halb, Y = y + (1 - u * u) * 9; b.strich(X, Y, 0.9, 5.5, 2.2, [0.62 + r() * 0.2 - Math.abs(u) * 0.2, pm(u * 0.8), 0], 1, i, { form: 1 }); }
  for (const u of [-0.55, 0, 0.55]) {
    const X = mitte + u * halb, Y = y + (1 - u * u) * 9 + 5;
    for (const [k, dx] of [0, 5, 0, 5].entries()) b.zug([[X + dx - 3, Y + k * 8, 4], [X + dx - 1, Y + k * 8 + 8, 4]], () => [0.96, 0.5, 0]);
    b.zug([[X - 11, Y - 2, 1.6], [X - 11, Y + 17, 2.4]], () => [0.55, 0.5, 0]);
  }
  const z = b.ebene(), d = e.farbe.d;
  for (let i = 0; i < d.length; i += 4) { const a = z.d[i + 3]; for (let k = 0; k < 4; k++) d[i + k] = z.d[i + k] + d[i + k] * (1 - a); }
  return e;
}

/** Blütendach: Breite, Höhe, Größe der Tupfen, hängende Zweige. */
interface Dach { w: number; h: number; tupfen: number; seed: number; hell: number; zweige: number }
const RAND = 140;

function dach(q: Dach): Ebenen {
  const b = new Tonbild(q.w + RAND * 2, q.h + RAND * 2), r = zufall(q.seed), lagen: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) { const x = RAND + r() * q.w, y = RAND + r() * q.h * 0.5; b.zug([[x, y, 4], [x + (r() - 0.5) * 120, y + 30 + r() * 50, 2.4], [x + (r() - 0.5) * 220, y + 60 + r() * 90, 0.8]], zweigton); }
  for (let j = 0; j < 4; j++) {
    const n = Math.round(q.w / 66) + (j % 2);
    for (let i = 0; i < n; i++) { const u = (i + 0.5 + (r() - 0.5) * 0.7) / n, seite = Math.abs(u - 0.5) * 2; lagen.push([RAND + u * q.w, RAND + ((j + 0.5 + (r() - 0.5) * 0.7) / 4) * q.h * 0.62 + seite ** 2 * 24, (34 + r() * 22) * (1 - 0.25 * seite ** 3)]); }
  }
  for (let i = 0; i < q.zweige; i++) bluetenzweig(b, RAND + ((i + r()) / q.zweige) * q.w, RAND + q.h * (0.4 + r() * 0.2), 1.57 + (r() - 0.5) * 1.8, q.h * (0.26 + r() * 0.3), q.tupfen, 0.1, r, q.hell - 0.02);
  for (const [x, y, g] of lagen.sort((p, s) => s[1] - p[1])) bluetenballen(b, x, y, g * 1.3, g * 0.82, q.tupfen, Math.floor(x * 7 + y * 3), q.hell);
  return { farbe: b.ebene(), fx: b.w / 2, fy: b.h / 2 };
}

const KRONEN: Dach[] = [
  { w: 390, h: 320, tupfen: 3.4, seed: 221, hell: 0.03, zweige: 13 }, { w: 370, h: 330, tupfen: 3.4, seed: 232, hell: 0, zweige: 11 }, { w: 420, h: 300, tupfen: 3.6, seed: 223, hell: 0.05, zweige: 15 },
  { w: 360, h: 330, tupfen: 3.4, seed: 224, hell: 0.01, zweige: 10 }, { w: 400, h: 340, tupfen: 3.8, seed: 225, hell: 0.03, zweige: 13 }, { w: 350, h: 310, tupfen: 3.2, seed: 236, hell: 0, zweige: 11 },
];

/** Bambuslaub über den hinteren Halmen. */
function bambusdach([w, h, seed]: readonly [number, number, number]): Ebenen {
  const b = new Tonbild(w + RAND * 2, h + RAND * 2), r = zufall(seed);
  for (let i = 0; i < 6; i++) bambuswolke(b, RAND + ((i + 0.5) / 6) * w, RAND + h * (0.24 + r() * 0.4), h * (0.36 + r() * 0.12), 9, seed + i, -0.02);
  return { farbe: b.ebene(), fx: b.w / 2, fy: b.h / 2 };
}

export const hain = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'stamm-tief', TIEF, stand), ...reihe(ruhend, 'stamm-mitte', MITTE, stamm), ...reihe(ruhend, 'stamm-vorn', VORN, (q) => (q.b === 96 ? heilig(q) : stamm(q))),
  ...reihe(ruhend, 'krone', KRONEN, dach), ...reihe(ruhend, 'krone-tief', [[330, 230, 201], [300, 245, 202], [350, 220, 203]] as const, bambusdach),
];
