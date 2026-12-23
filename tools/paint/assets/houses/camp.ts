// Landstreicherlager: ein großes und ein kleines Zelt um eine kalte Feuerstelle, dazu Sitzstamm, Wäscheleine und Bündel.
// Stufe 1 steht im Wald, 2 in der Höhle (graue Zelte, Laterne, Leuchtpilze), 3 in den übrigen Biomen (dunkle Zelte, Laterne).
// Das Feuer ist ein eigener Film; hier liegt nur die Stelle mit Asche und schwacher Glut.
import { fbm, glied, klemme, kurve, mix3, zufall, type RGB } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { HOLZ, HOLZ_FRISCH, LEINEN, SEIL, STEIN, stimme, STUFEN, type Ton } from '../shared/build/materials';
import { fass, sack, streu } from './goods';
import { laterne } from './openings';
import { Haus } from './sheet';
import { balken, seilbund, stange, stirn } from './timber';
import { DUNKELZELT, firstzelt, HOEHLENZELT, leine, spitzzelt, WALDZELT, type Zeltstoff } from './tents';
import { fleckig, GRUEN, maser, RINDE, ROT } from './tones';

const FX = 38;
const RUSS: RGB = [0.13, 0.1, 0.09];

/** Feuerstelle: Steinkranz, Asche, verkohlte Scheite und ein Rest Glut. */
function feuerstelle(h: Haus, x: number): void {
  const r = zufall(7);
  const steine = (vorn: boolean) => {
    for (let i = 0; i < (vorn ? 8 : 7); i++) {
      const w = (i + 0.5) / (vorn ? 8 : 7), X = x - 25 + w * 50, b = 3.8 + r() * 1.8, y = vorn ? 2 + Math.sin(w * Math.PI) * 3 : -3 - Math.sin(w * Math.PI) * 3;
      h.form(kurve([[X - b, y + 1.6], [X - b * 0.6, y - b * 0.9], [X + b * 0.5, y - b], [X + b, y], [X + b * 0.4, y + b * 0.6]]), { f: (a, c) => mix3(stimme(STEIN, (fbm(a / 4, c / 4, 2, i) - 0.4) * 1.6), RUSS, vorn ? 0.1 : 0.4), rund: 2.4, ao: 0.5, aoR: 2.4 });
    }
  };
  steine(false);
  h.form(kurve([[x - 20, 1], [x - 14, -4], [x, -6], [x + 14, -4], [x + 20, 1], [x, 4]]), { f: (a, c) => mix3(RUSS, [0.42, 0.38, 0.35], klemme(fbm(a / 6, c / 4, 3, 2) * 1.5 - 0.35)), rund: 3, ao: 0.3 });
  for (const [i, [a, b, c, d]] of [[-18, 0, 10, -9], [18, 0, -9, -10], [-3, 2, 4, -12]].entries()) {
    h.form(glied([[x + a, b, 3.2], [x + c, d, 2.4]]), { f: (X, Y) => mix3(maser(i + 3, HOLZ)(X, Y), RUSS, 0.72), rund: 2.4, ao: 0.5, aoR: 2, win: Math.atan2(d - b, c - a) });
    h.leuchte((X, Y) => { const k = klemme(fbm(X / 3 + i * 7, Y / 2.4, 3, 9) * 4 - 2.1) * klemme(1 - Math.abs(X - x) / 16); return [k * 0.9, k * 0.34, k * 0.08]; });
  }
  steine(true);
  h.licht(x, -8, 46, 0.3, 'feuer');
}

/** Sitzstamm mit Decke, von der Seite. */
function sitzstamm(h: Haus, x: number, s: number, decke: Ton): void {
  h.form(glied([[x - 22, -6, 6.8], [x, -6.6, 7.2], [x + 20, -6, 6.6]]), { f: maser(s, RINDE, 0), rund: 6, ao: 0.5, aoR: 4, win: 0 });
  stirn(h, x + 22, -6, 6.6, s + 1, HOLZ_FRISCH);
  h.form(kurve([[x - 12, -14.5, 1], [x + 6, -15, 1], [x + 8, -3, 1], [x - 2, -1.6], [x - 13, -4, 1]]), { f: fleckig(decke, s + 2, 5), rund: 3.4, ao: 0.4, aoR: 2, win: 1.57 });
}

/** Stange mit Querholz: trägt die Wäscheleine und je nach Biom die Laterne. */
function mast(h: Haus, nr: number): void {
  stange(h, [[FX - 22, 3, 2.6], [FX - 20, -80, 2.3], [FX - 21, -148, 1.8]], 60, HOLZ);
  if (nr === 1) return;
  balken(h, [FX - 23, -140, FX + 2, -142], 2, 61);
  seilbund(h, FX - 21, -140, 3.4, 62, 0.5);
  h.strich([[FX - 1, -141, 0.7], [FX - 1, -128, 0.7]], SEIL);
  laterne(h, FX - 1, -128, STUFEN[1], 'licht', { gross: 1.15, r: 108, k: 1 });
}

/** Leuchtpilze der Höhle: türkise Hüte zwischen Zelt und Feuer. */
function pilze(h: Haus, x: number, y: number, s: number): void {
  const r = zufall(s);
  for (let i = 0; i < 5; i++) {
    const X = x + (i - 2) * 5.5 + r() * 2, hoch = 8 + r() * 11, b = 3.4 + r() * 2.6;
    stange(h, [[X, y, 1.3], [X + r() * 2, y - hoch, 1]], s + i, { g: [0.62, 0.64, 0.6], d: [0.34, 0.4, 0.42], h: [0.8, 0.82, 0.78] });
    h.form(kurve([[X - b, y - hoch + 1], [X - b * 0.5, y - hoch - b * 0.8], [X + b * 0.5, y - hoch - b * 0.85], [X + b, y - hoch + 0.6], [X, y - hoch + 1.8]]), { f: [0.22, 0.5, 0.52], rund: 2.2, ao: 0.4, aoR: 2 });
    h.leuchte([0.16, 0.46, 0.48], 0.9);
  }
  h.licht(x, y - 12, 34, 0.32, undefined, [0.3, 0.85, 0.9]);
}

function habe(h: Haus, nr: number, z: Zeltstoff): void {
  fass(h, -8, 3, 19, 26, 70);
  sack(h, 62, 2, 21, 22, 71, 1, nr === 1 ? LEINEN : z.bahn);
  sack(h, -150, 4, 20, 19, 72, -1);
  stange(h, [[-14, 3, 1.7], [-22, -66, 1.3]], 73, HOLZ);
  streu(h, -120, 130, 24, 75, HOLZ);
}

/** Lager für ein Biom: nr 1 Wald, 2 Höhle, 3 übrige. */
export function rekrutierungslager(nr: number): Haus {
  const h = new Haus(336, 216), z = [WALDZELT, HOEHLENZELT, DUNKELZELT][nr - 1];
  firstzelt(h, -76, 0.86, z, 3);
  spitzzelt(h, 108, 88, 134, z, 20);
  mast(h, nr);
  leine(h, [FX - 20, -106, 98, -112], nr === 3 ? [[0.36, 20, 26, ROT], [0.7, 15, 19, LEINEN]] : [[0.36, 20, 26, GRUEN], [0.7, 15, 19, nr === 1 ? ROT : LEINEN]], 30);
  habe(h, nr, z);
  sitzstamm(h, 88, 40, nr === 2 ? ROT : nr === 1 ? { g: [0.55, 0.28, 0.2], d: [0.3, 0.14, 0.12], h: [0.72, 0.42, 0.3] } : GRUEN);
  feuerstelle(h, FX);
  if (nr === 2) pilze(h, -146, 3, 50);
  if (nr === 1) fussgras(h, -150, 150, 40, 51, 8);
  return h;
}
