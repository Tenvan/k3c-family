// Versorgung am Nil: Schenke, Kornspeicher, Heiltempel und Palmschule (Baumschule) in fünf Stufen.
import { fbm, glied, klemme, kurve, type RGB } from '../../core';
import { KRISTALLLICHT, SEIL, stimme, type Ton } from '../shared/build/materials';
import { eimer, sack, seilrolle } from '../houses/goods';
import { laterne } from '../houses/openings';
import { beet, kraut, topf } from '../houses/plants';
import { Haus } from '../houses/sheet';
import { balken, leiter, stange } from '../houses/timber';
import { GRUEN } from '../houses/tones';
import { kristalle } from '../houses/trims';
import { saeule, schrift } from './columns';
import { anteil, block, gitter, halle, kornkuppel, korb, kroenung, krug, pforte, stoff, TON_ROT, windfang } from './home';
import { boeschung, fluegelsonne, hohlkehle, rundzinnen, sandfuss } from './parts';
import { palmdach, vordach } from './roofs';
import { LAPIS, LEHM, OCKER, OCKERROT, PALMHOLZ, TUERKIS, type Nr } from './stuffs';

const PALMGRUEN: Ton = { g: [0.36, 0.5, 0.22], d: [0.15, 0.27, 0.14], h: [0.62, 0.72, 0.34] };
const GERSTE: Ton = OCKER;
const DATTEL: Ton = { g: [0.5, 0.24, 0.12], d: [0.26, 0.12, 0.08], h: [0.74, 0.42, 0.2] };

export function taverne(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), oben = -104 - 12 * t, h = new Haus(300, 230);
  block(h, { x0: -128, x1: 58, oben, st, seed: 10, zinnen: 9 });
  block(h, { x0: 62, x1: 116, oben: oben + 24, st, seed: 12, dunkel: 0.06 });
  // Dachterrasse mit Sonnensegel und Krügen
  for (const x of [-112, -30]) balken(h, [x, oben - 6, x, oben - 50 - 20 * t], 2.2, 13 + x, PALMHOLZ);
  vordach(h, { x0: -114, x1: -28, y0: oben - 56 - 20 * t, y1: oben - 40 - 16 * t, streifen: nr > 2 ? LAPIS : OCKERROT, seed: 14, fuss: oben - 4 });
  for (const [x, b, hoch] of [[-88, 8, 22], [-70, 6.5, 18], [-52, 8, 21]] as const) krug(h, x, oben - (nr < 3 ? 2 : 9), b, hoch, 20 + x);
  // Kochstelle mit Rauchabzug rechts
  h.form(kurve([[70, oben + 18, 1], [73, oben - 34 - 6 * t], [72, oben - 62 - 10 * t, 1], [92, oben - 62 - 10 * t, 1], [91, oben - 34 - 6 * t], [94, oben + 18, 1]], true, 6), { f: (X, Y) => stimme(st.mauer, (fbm(X / 6, Y / 5, 2, 15) - 0.6) * 1.4), rund: 8, ao: 0.5, aoR: 5 });
  h.merke('rauch', 82, -174 - 22 * t);
  for (const x of [-104, 20]) gitter(h, x, -44, 8, 24, st, 1);
  pforte(h, -56, 16, 58, st, 16);
  gitter(h, 88, -36, 9, 20, st, 1);
  vordach(h, { x0: -84, x1: 6, y0: -84, y1: -64, streifen: nr > 2 ? TUERKIS : OCKERROT, seed: 17 });
  // Schild: großer Krug am Balken
  balken(h, [98, oben + 38, 136, oben + 32], 2.4, 18, PALMHOLZ);
  for (const q of [-5, 5]) h.strich([[122 + q, oben + 34, 0.8], [122 + q * 0.6, oben + 44, 0.8]], SEIL);
  krug(h, 122, oben + 76, 11, 32, 19, nr > 2 ? st.zier : TON_ROT);
  laterne(h, -16, -59, st, 'licht', { r: 74 });
  if (nr >= 3) laterne(h, 41, -72, st, 'licht2', { r: 62, k: 0.8 });
  for (const [x, b, hoch] of [[104, 11, 34], [126, 11, 32], [44, 9, 26]] as const) krug(h, x, 4, b, hoch, 30 + x);
  krug(h, 115, 6, 9, 24, 35, OCKER);
  // Bank mit Bechern
  h.form(glied([[-28, -17, 2.4], [30, -17, 2.4]]), { f: stimme(PALMHOLZ, 0.35), rund: 2, ao: 0.6, aoR: 4, win: 0 });
  for (const x of [-22, 24]) balken(h, [x, 2, x, -16], 2, 40 + x, PALMHOLZ);
  for (const x of [-12, 2, 14]) krug(h, x, -19, 3, 7, 44 + x, OCKER, false);
  kroenung(h, nr, [[34, oben - 13]], [[6, oben - 13, 20]], 50);
  sandfuss(h, -132, 128, 52);
  return h;
}

export function lager(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), dach = -83 - 10 * t, h = new Haus(312, 236);
  for (const [x, w, hoch] of [[-46, 32, 150 + 22 * t], [46, 32, 150 + 22 * t]] as const) kornkuppel(h, x, w, hoch, st, 10 + x, 0.14);
  kornkuppel(h, 0, 38, 166 + 26 * t, st, 11, 0.04);
  block(h, { x0: -128, x1: -52, oben: dach - 26 - 8 * t, st, seed: 13, zinnen: 4 });
  block(h, { x0: 52, x1: 128, oben: dach - 26 - 8 * t, st, seed: 14, zinnen: 4 });
  halle(h, { x0: -58, x1: 58, dach: -92 - 14 * t, st, seed: 15, saeulen: [-54, 54], licht: 1 });
  h.licht(0, -113 - 16 * t, 96, 0.4, 'licht');
  // Kornhaufen und Säcke in der Halle
  h.form(kurve([[-44, 2, 1], [-30, -24], [-10, -40], [14, -28], [34, 2, 1]], true, 8), { f: (X, Y) => stimme(GERSTE, (fbm(X / 1.6, Y / 1.5, 2, 5) - 0.5) * 2.2), rund: 12, ao: 0.5, aoR: 6 });
  for (const [x, y, b] of [[30, 2, 24], [47, 3, 21], [38, -21, 21]] as const) sack(h, x, y, b, 24, 20 + x);
  gitter(h, -92, dach + 38, 11, 9, st, 0.7);
  gitter(h, 92, dach + 38, 11, 9, st, 0.7);
  pforte(h, -92, 13, 34, st, 24);
  pforte(h, 92, 13, 34, st, 25);
  laterne(h, -84, dach + 5, st, 'licht2', { r: 80, k: 0.85 });
  laterne(h, 82, dach + 5, st, 'licht3', { r: 80, k: 0.85 });
  leiter(h, [-22, 4, -8, -120 - 14 * t], 8, 26, PALMHOLZ);
  korb(h, 64, 4, 13, 16, 27, GERSTE);
  korb(h, -62, 4, 12, 15, 28, DATTEL);
  krug(h, 124, 4, 10, 32, 29);
  krug(h, -122, 4, 10, 30, 31, OCKER);
  if (nr >= 3) fluegelsonne(h, 0, -92 - 14 * t - 2, 1 + 26, st);
  kroenung(h, nr, [[-112, dach - 40 - 8 * t], [112, dach - 40 - 8 * t]], [[-72, dach - 40 - 8 * t, 18], [72, dach - 40 - 8 * t, 18]], 91);
  sandfuss(h, -132, 132, 96);
  return h;
}

/** Zeichen der Heiler: Lebensschleife auf runder Scheibe. */
function schleife(h: Haus, x: number, y: number, r: number, f: RGB, glanz: number): void {
  const w = (p: [number, number, number][]) => h.form(glied(p.map(([u, v, d]) => [x + u * r, y + v * r, d * r]), 5), { f, rund: 2, glanz, ao: 0.6, aoR: 3 });
  w([[0, 0.05, 0.15], [-0.42, -0.42, 0.16], [-0.3, -0.9, 0.17], [0, -1.05, 0.17], [0.3, -0.9, 0.17], [0.42, -0.42, 0.16], [0, 0.05, 0.15]]);
  w([[0, 0, 0.15], [0, 1, 0.19]]);
  w([[-0.68, 0.12, 0.19], [0, 0.1, 0.14], [0.68, 0.12, 0.19]]);
  h.leuchte([0.14, 0.2, 0.06], 0.6);
}

export function heilplatz(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), traufe = -96 - 10 * t, h = new Haus(292, 216), licht: RGB = nr === 5 ? KRISTALLLICHT : [0.3, 0.62, 0.55];
  block(h, { x0: -118, x1: 6, oben: traufe - 24 - 14 * t, st, seed: 10, zinnen: 6, dunkel: 0.06 });
  halle(h, { x0: -132, x1: -2, dach: traufe, st, seed: 12, saeulen: [-126, -98, -48, -8], licht: 1.1 });
  pforte(h, -73, 13, 56, st, 16);
  h.licht(-76, -52, 74, 0.45, undefined, [0.95, 0.85, 0.42]);
  schleife(h, -73, traufe - 7 - 6 * t, 11 + nr * 0.5, stimme(nr > 2 ? st.zier : TUERKIS, 0.3), st.zierGlanz);
  // Heiliges Becken mit Lotos unter einem Baldachin
  const x = 32, hoch = 88 + nr * 4;
  for (const q of [-1, 1]) saeule(h, { x: x + q * 27, y0: -8, y1: -hoch, d: 3.4, stoff: st, seed: 60 + q, kopf: 'knospe' });
  if (nr < 3) palmdach(h, { x0: x - 42, x1: x + 42, first: -hoch - 28, traufe: -hoch + 2, schmal: 7, seed: 61 });
  else { boeschung(h, { x0: x - 31, x1: x + 31, oben: -hoch - 6, unten: -hoch + 1, stoff: st, seed: 62, stab: false }); hohlkehle(h, { x0: x - 31, x1: x + 31, y: -hoch - 6, h: 10, stoff: st }); rundzinnen(h, { x0: x - 34, x1: x + 34, y: -hoch - 18, n: 5, h: 8, stoff: st, seed: 63, leuchtet: false }); }
  h.form(kurve([[x - 27, -32], [x, -38], [x + 27, -32], [x, -27]], true, 8), { f: (a, b) => stimme({ g: [0.16, 0.36, 0.4], d: [0.05, 0.13, 0.17], h: [0.5, 0.77, 0.77] }, (fbm(a / 6, b / 2, 2, 4) - 0.4) * 2), rund: 2, glanz: 0.8, ao: 0.3, aoR: 2 }).leuchte([licht[0] * 0.75, licht[1] * 0.75, licht[2] * 0.75]);
  h.licht(x, -36, 56 + nr * 3, 0.5 + nr * 0.05, 'brunnen', licht);
  for (const [u, k] of [[-11, 1], [7, 1.25]] as const) for (const q of [-1, -0.5, 0, 0.5, 1]) h.form(glied([[x + u, -33, 1.2], [x + u + q * 5 * k, -39 * 1 - (1 - Math.abs(q)) * 5 * k, 1.8], [x + u + q * 7 * k, -42 - (1 - Math.abs(q)) * 8 * k, 0.3]]), { f: [0.86, 0.72, 0.78], rund: 1.4, ao: 0.3, aoR: 1.4 });
  boeschung(h, { x0: x - 30, x1: x + 30, oben: -29, unten: 2, stoff: st, seed: 64, anlauf: 3 });
  h.form(glied([[x - 33, -30, 3], [x, -27, 3.3], [x + 33, -30, 3]]), { f: stimme(nr > 3 ? st.zier : st.mauer, 0.4), rund: 2.6, glanz: nr > 3 ? st.zierGlanz : 0, ao: 0.5, aoR: 3, win: 0 });
  if (nr > 1) for (const u of [-6, 6, 18]) schrift(h, x + u, -14, 1, 5, 4 + u);
  for (const [i, X] of [84, 96, 108, 120].entries()) kraut(h, X, -14, 22 + nr + (i % 2) * 7, 70 + i, i % 2 ? PALMGRUEN : GRUEN, i % 2 ? [0.36, 0.5, 0.86] : [0.92, 0.86, 0.6]);
  beet(h, 74, 130, 3, 15, 74, PALMHOLZ);
  krug(h, -4, 4, 8, 22, 75);
  krug(h, -20, 4, 7, 19, 76, TUERKIS);
  balken(h, [131, 3, 131, -76 - nr * 2], 2.4, 79, PALMHOLZ);
  balken(h, [133, -74 - nr * 2, 115, -74 - nr * 2], 1.9, 80, PALMHOLZ);
  laterne(h, 118, -72 - nr * 2, st, 'licht', { r: 74, k: 0.75 });
  laterne(h, -28, traufe + 16, st, 'licht2', { r: 78, k: 0.75, gross: 0.9 });
  kroenung(h, nr, [[-104, traufe - 38 - 14 * t]], [[-40, traufe - 38 - 14 * t, 18]], 81);
  if (nr === 5) kristalle(h, 103, -12, 24, 83, { n: 5 });
  sandfuss(h, -130, 126, 84);
  return h;
}

/** Schöpfbaum: Pfosten, langer Hebel mit Lehmgewicht hinten und Eimer vorn. */
function schoepfbaum(h: Haus, x: number, hoch: number): void {
  for (const q of [-5, 5]) balken(h, [x + q, 3, x + q * 0.6, -hoch], 2.6, 20 + q, PALMHOLZ);
  stange(h, [[x - 40, -hoch + 26, 2.6], [x, -hoch + 2, 2.4], [x + 74, -hoch - 38, 1.4]], 23, PALMHOLZ);
  h.form(kurve([[x - 52, -hoch + 30], [x - 44, -hoch + 18], [x - 33, -hoch + 24], [x - 36, -hoch + 38], [x - 47, -hoch + 41]], true, 6), { f: (X, Y) => stimme(LEHM, (fbm(X / 4, Y / 4, 2, 6) - 0.5) * 1.6), rund: 6, ao: 0.5, aoR: 4 });
  h.strich([[x + 74, -hoch - 38, 0.8], [x + 75, -44, 0.8]], SEIL);
  eimer(h, x + 75, -30, 13, 25, [0.2, 0.4, 0.42]);
}

export function farm(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), oben = -74 - 10 * t, h = new Haus(250, 170);
  schoepfbaum(h, 30, 94 + 12 * t);
  block(h, { x0: -108, x1: -46, oben, st, seed: 10, zinnen: 4 });
  windfang(h, -88, oben - 12 - 4 * t, 11, 19, st, 12);
  pforte(h, -80, 11, 44, st, 13);
  balken(h, [-10, 3, -10, -64 - 6 * t], 2.2, 14, PALMHOLZ);
  balken(h, [-8, -61 - 6 * t, -30, -61 - 6 * t], 1.9, 15, PALMHOLZ);
  laterne(h, -24, -56 - 6 * t, st, 'licht', { r: 64, k: 0.8, gross: 0.85 });
  for (const [i, x] of [-52, -38, -25].entries()) { topf(h, x, 3, 11, 15 + i); jungpalme(h, x, -8, 24 + i * 3, 18 + i, 0.3); }
  boeschung(h, { x0: -6, x1: 112, oben: -8, unten: 4, stoff: st, seed: 41, anlauf: 2, stab: false });
  for (const [i, x] of [14, 50, 86].entries()) jungpalme(h, x, -7, 44 + nr * 7 + (i % 2) * 9, 30 + i);
  for (const [i, x] of [26, 38, 62, 74, 98].entries()) kraut(h, x, -7, 12 + nr, 50 + i, i % 2 ? GRUEN : PALMGRUEN);
  h.strich([[-4, -3, 1.6], [110, -3, 1.6]], [0.24, 0.48, 0.52], { glanz: 0.7 });
  if (nr >= 3) h.form(glied([[-7, -9, 1.6], [113, -9, 1.6]]), { f: stimme(st.zier, 0.2), rund: 1.6, glanz: st.zierGlanz, ao: 0.5, aoR: 2 });
  if (nr >= 2) { for (const s of [[111, 2, 111, -52 - nr], [113, -49 - nr, 100, -49 - nr]] as const) balken(h, [s[0], s[1], s[2], s[3]], 1.8, 61, PALMHOLZ); laterne(h, 105, -46 - nr, st, 'licht2', { r: 60, k: 0.75, gross: 0.85 }); }
  seilrolle(h, 0, 2, 7, 62);
  kroenung(h, nr, [[-58, oben - 12]], [[-104, oben - 10, 14]], 63);
  sandfuss(h, -112, 114, 64);
  return h;
}

/** Junge Dattelpalme: kurzer Schuppenstamm, darüber ein lockerer Schopf aus gebogenen Wedeln. */
export function jungpalme(h: Haus, x: number, y: number, hoch: number, seed: number, stamm = 0.46): void {
  const s = Math.sin(seed * 5) * 3, k = hoch * 0.56, oy = y - hoch * stamm;
  h.form(glied([[x, y, hoch * 0.06], [x + s, oy, hoch * 0.045]]), { f: (X, Y) => stimme(PALMHOLZ, Math.sin(Y * 1.4 + X * 0.6) * 0.5), rund: 3, ao: 0.6, aoR: 4 });
  for (const [i, w] of [-3.0, -0.14, -2.55, -0.6, -2.1, -1.05, -1.57].entries()) {
    const c = Math.cos(w), q = Math.sin(w), p = (u: number): [number, number] => [x + s + c * k * u + Math.sin(seed + i) * 2 * u, oy + q * k * u + (Math.abs(c) * 0.75 + 0.05) * k * u * u];
    for (let j = 2; j <= 9; j++) for (const e of [-1, 1]) {
      const u = j / 9, [a, b] = p(u), l = k * 0.3 * Math.sin(Math.PI * klemme(u * 0.72 + 0.2)), n = Math.atan2(q + (Math.abs(c) * 1.5 + 0.1) * u, c) + e * 0.62;
      h.strich([[a, b, 0.62], [a + Math.cos(n) * l * 0.6, b + Math.sin(n) * l * 0.6 + l * 0.05, 0.6], [a + Math.cos(n) * l, b + Math.sin(n) * l + l * 0.2, 0.15]], stimme(PALMGRUEN, (i / 7 - 0.35) * 1.2 + (e < 0 ? 0.35 : -0.25)), { ao: 0.25, aoR: 1 });
    }
    h.strich([[...p(0), 1], [...p(0.5), 0.8], [...p(1), 0.3]], stimme(PALMGRUEN, 0.7));
  }
}
