// Heilplatz: Haus mit weiß-grüner Zeltbahn und hängenden Kräutern, in der Mitte der Brunnen unter eigenem Dach, rechts das Kräuterbeet.
// Das Licht ist sanft und grüngolden, damit man den Ort nachts von Werkstätten und Taverne unterscheidet.
import { fbm, glied, kurve, type Pt, type RGB } from '../../core';
import { HOLZ, KRISTALLLICHT, SEIL, STUFEN, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { eimer } from './goods';
import { fenster, laterne } from './openings';
import { beet, buendel, kraut, topf } from './plants';
import { dachflaeche, first, sparren, type Dachfeld } from './roofs';
import { Haus } from './sheet';
import { balken, bretter, innen, stange } from './timber';
import { DUNKELHOLZ, fleckig, GEBAELK, GRUEN, type Nr } from './tones';
import { kristalle, wimpel } from './trims';
import { zeltdach } from './turrets';
import { kante, mauerfeld, pfosten } from './walls';

interface Plan { st: Stoff; traufe: number; first: number }
const SANFT: RGB = [0.95, 0.85, 0.42];
const WEISS: Ton = { g: [0.8, 0.76, 0.66], d: [0.56, 0.52, 0.45], h: [0.92, 0.89, 0.8] };
const SALBEI: Ton = { g: [0.42, 0.52, 0.4], d: [0.2, 0.28, 0.2], h: [0.66, 0.74, 0.58] };
const LILA: RGB = [0.62, 0.42, 0.72];

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], traufe: -96 - 10 * t, first: -140 - 24 * t };
};

/** Offene Stube mit Bett, Regal und Kräutern. */
function stube(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr];
  innen(h, [[-128, 1, 1], [-128, p.traufe, 1], [-18, p.traufe, 1], [-18, 1, 1]], g);
  if (st.nr < 3) bretter(h, [-126, -20], () => p.traufe + 2, () => -1, 3, DUNKELHOLZ, { lk: 0.9 });
  else mauerfeld(h, { x0: -127, x1: -19, y0: p.traufe, y1: 0 }, { ...st, mauer: { ...st.mauer, g: stimme(st.mauer, -0.3) } }, 3);
  if (st.nr >= 2) fenster(h, -102, -58, 20, 24, st, 5, { bogen: st.nr >= 3, k: 0.8 });
  balken(h, [-80, -50, -26, -50], 2, 6, g);
  for (const [i, f] of ([[0.5, 0.75, 0.45], [0.35, 0.6, 0.72], [0.8, 0.6, 0.3], [0.5, 0.75, 0.45]] as RGB[]).entries()) flasche(h, -72 + i * 13, -52, 0.9 + (i % 2) * 0.25, f, st.nr >= 2);
  // Bett mit weißem Laken
  for (const q of [-118, -62]) balken(h, [q, 1, q, -30 + (q < -100 ? -8 : 0)], 2.4, 10 + q, g);
  h.form(kurve([[-119, -13, 1], [-119, -22], [-104, -24], [-62, -21, 1], [-61, -11, 1]], true, 5), { f: fleckig(WEISS, 11, 9, 0.6), rund: 5, ao: 0.6, aoR: 4, win: 0.1 });
  h.form(kurve([[-117, -22], [-112, -30], [-101, -29], [-99, -22], [-108, -20]], true, 5), { f: stimme(WEISS, 0.5), rund: 4, ao: 0.5, aoR: 3 });
  h.form(kurve([[-93, -23, 1], [-62, -21.5, 1], [-61, -7, 1], [-78, -5], [-93, -7, 1]], true, 5), { f: fleckig(GRUEN, 12, 8, 0.7), rund: 4, ao: 0.4, aoR: 2 });
  balken(h, [-119, -10, -61, -9], 2.6, 13, g);
}

/** Bauchige Flasche; auf höheren Stufen glimmt der Trank. */
function flasche(h: Haus, x: number, y: number, k: number, f: RGB, glimmt: boolean): void {
  h.form(kurve([[x - 4 * k, y, 1], [x - 4.6 * k, y - 5 * k], [x - 1.4 * k, y - 9 * k], [x - 1.3 * k, y - 13 * k, 1], [x + 1.3 * k, y - 13 * k, 1], [x + 1.4 * k, y - 9 * k], [x + 4.6 * k, y - 5 * k], [x + 4 * k, y, 1]], true, 4), { f: [f[0] * 0.7, f[1] * 0.7, f[2] * 0.7], rund: 2.4, ao: 0.5, aoR: 2, glanz: 0.7 });
  if (glimmt) h.leuchte([f[0] * 0.55, f[1] * 0.55, f[2] * 0.4]);
  h.strich([[x, y - 13.4 * k, 1.2], [x, y - 14.6 * k, 1.1]], HOLZ.h);
}

/** Dach der Stube, darunter die gestreifte Zeltbahn mit Bogenkante und dem grünen Zeichen. */
function dach(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], f: Dachfeld = { a: [-116, p.first], b: [-32, p.first + 1], c: [-6, p.traufe + 2], d: [st.nr === 1 ? -129 : -136.5, p.traufe + 2], hang: st.nr < 3 ? 3 : 1 };
  for (const [i, x] of [-127, -19].entries()) pfosten(h, x, p.traufe, 0, st, 20 + i, 4.4);
  balken(h, [-134, p.traufe, -10, p.traufe], 4, 22, g);
  for (const [i, x] of [-86, -70, -54, -38].entries()) buendel(h, x, p.traufe + 26, 20 + (i % 2) * 5, 23 + i, i % 2 ? SALBEI : GRUEN);
  sparren(h, f, st, 28);
  dachflaeche(h, f, st, 29);
  first(h, f.a, f.b, st, 30, f.hang);
  bahn(h, -134, -10, p.traufe + 3, 21);
  zeichen(h, -74, (p.first + p.traufe) / 2 + 2, 15 + st.nr * 0.6, st);
}

/** Zeltbahn mit Bögen, abwechselnd weiß und grün. */
function bahn(h: Haus, x0: number, x1: number, y: number, tief: number): void {
  const n = 8, b = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const l = x0 + i * b, t = i % 2 ? GRUEN : WEISS;
    h.form(kurve([[l, y - 4, 1], [l + b, y - 4, 1], [l + b, y + tief * 0.6, 1], [l + b / 2, y + tief], [l, y + tief * 0.6, 1]], true, 5), { f: fleckig(t, 40 + i, 9, 0.7), rund: 4, ao: 0.4, aoR: 4, win: 1.57 }).neige(0, -0.12);
  }
}

/** Grünes Kreuz auf hellem Schild: das Zeichen des Heilers. */
function zeichen(h: Haus, x: number, y: number, r: number, st: Stoff): void {
  const kreis = (q: number): Pt[] => Array.from({ length: 12 }, (_v, i) => [x + Math.cos(i * 0.5236) * q, y + Math.sin(i * 0.5236) * q]), k = r * 0.26, l = r * 0.68;
  h.form(kurve(kreis(r + 2), true, 5), { f: stimme(st.nr === 1 ? HOLZ : st.zier, 0), rund: 2, ao: 0.6, aoR: 5, glanz: st.zierGlanz });
  h.form(kurve(kreis(r), true, 5), { f: fleckig(WEISS, 50, 9, 0.6), rund: 3, ao: 0.4, aoR: 1.4 });
  h.form(kurve([[x - k, y - k, 1], [x - k * 1.1, y - l, 1], [x + k * 1.1, y - l, 1], [x + k, y - k, 1], [x + l, y - k * 1.1, 1], [x + l, y + k * 1.1, 1], [x + k, y + k, 1], [x + k * 1.1, y + l, 1], [x - k * 1.1, y + l, 1], [x - k, y + k, 1], [x - l, y + k * 1.1, 1], [x - l, y - k * 1.1, 1]], true, 3), { f: fleckig(GRUEN, 51, 5, 0.8), rund: 2.4, ao: 0.4, aoR: 1.6 });
  h.leuchte([0.1, 0.2, 0.05], 0.8);
}

/** Runder Brunnen mit Winde, Eimer und kleinem Dach; das Wasser schimmert. */
function brunnen(h: Haus, p: Plan): void {
  const st = p.st, x = 32, g = GEBAELK[st.nr as Nr], hoch = 88 + st.nr * 4, licht: RGB = st.nr === 5 ? KRISTALLLICHT : [0.3, 0.62, 0.55];
  h.form(kurve([[x - 27, -32], [x, -38], [x + 27, -32], [x, -27]], true, 8), { f: (a, b) => stimme({ g: [0.16, 0.34, 0.38], d: [0.05, 0.12, 0.16], h: [0.5, 0.75, 0.75] }, (fbm(a / 6, b / 2, 2, 4) - 0.4) * 2), rund: 2, glanz: 0.8, ao: 0.3, aoR: 2 });
  h.leuchte([licht[0] * 0.75, licht[1] * 0.75, licht[2] * 0.75]);
  h.licht(x, -36, 56 + st.nr * 3, 0.5 + st.nr * 0.05, 'brunnen', licht);
  for (const q of [-1, 1]) balken(h, [x + q * 24, -20, x + q * 24, -hoch], 2.8, 60 + q, g);
  stange(h, [[x - 28, -68, 2.6], [x + 30, -68, 2.6]], 62, HOLZ);
  h.strich([[x + 30, -68, 1.2], [x + 34, -68, 1.2], [x + 34, -60, 1.2], [x + 39, -60, 1.2]], stimme(st.zier, 0));
  h.strich([[x, -66, 0.8], [x, -52, 0.8]], SEIL);
  eimer(h, x, -38, 14, 63, [0.2, 0.4, 0.42]);
  mauerfeld(h, { x0: x - 29, x1: x + 29, y0: -30, y1: 1 }, st, 64);
  h.waehle([[x - 29, -30], [x - 12, -30], [x - 12, 1], [x - 29, 1]]).neige(-0.4, 0).waehle([[x + 12, -30], [x + 29, -30], [x + 29, 1], [x + 12, 1]]).neige(0.4, 0);
  h.form(glied([[x - 31, -30, 3.4], [x, -26.5, 3.8], [x + 31, -30, 3.4]]), { f: (a, b) => stimme(st.nr === 1 ? STUFEN[2].mauer : st.mauer, (fbm(a / 7, b / 4, 2, 5) - 0.35) * 1.6), rund: 2.6, ao: 0.5, aoR: 3, win: 0 });
  if (st.nr >= 3) kante(h, [x - 30, -20, x + 30, -20], 1.8, st);
  if (st.nr === 1) dachflaeche(h, { a: [x - 24, -hoch - 26], b: [x + 24, -hoch - 26], c: [x + 38, -hoch + 5], d: [x - 38, -hoch + 5], hang: 2 }, st, 65);
  else zeltdach(h, x, -hoch - 38 - st.nr * 2, -hoch + 3, 40, st, 65);
}

/** Beet, Töpfe und Lichter; auf Stufe 5 wachsen Kristalle zwischen den Kräutern. */
function garten(h: Haus, p: Plan): void {
  const st = p.st, n = st.nr;
  for (const [i, x] of [84, 96, 108, 120].entries()) kraut(h, x, -14, 22 + n + (i % 2) * 7, 70 + i, i % 2 ? SALBEI : GRUEN, i % 2 ? LILA : i ? undefined : [0.92, 0.88, 0.6]);
  beet(h, 74, 130, 3, 15, 74, n >= 3 ? DUNKELHOLZ : HOLZ);
  topf(h, -4, 3, 17, 75);
  kraut(h, -4, -11, 18, 76, SALBEI, LILA);
  if (n >= 2) { topf(h, 66, 5, 13, 77); kraut(h, 66, -5, 15, 78, GRUEN, [0.92, 0.88, 0.6]); }
  balken(h, [131, 3, 131, -76 - n * 2], 2.4, 79, GEBAELK[st.nr as Nr]);
  balken(h, [133, -74 - n * 2, 115, -74 - n * 2], 1.9, 80, GEBAELK[st.nr as Nr]);
  laterne(h, 118, -72 - n * 2, st, 'licht', { r: 74, k: 0.75 });
  laterne(h, -28, p.traufe + 16, st, 'licht2', { r: 78, k: 0.75, gross: 0.9 });
  h.licht(-76, -52, 74, 0.45, undefined, SANFT);
  if (n >= 4) wimpel(h, -114, p.first + 2, 34, 26, 81, st);
  if (n === 5) kristalle(h, -46, p.first + 1, 20, 82, { n: 3 });
  if (n === 5) kristalle(h, 103, -12, 26, 83, { n: 5 });
}

export function heilplatz(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(292, 216);
  stube(h, p);
  dach(h, p);
  brunnen(h, p);
  garten(h, p);
  return h;
}
