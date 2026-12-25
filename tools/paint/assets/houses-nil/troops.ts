// Truppen am Nil: Kaserne, Rüstkammer und das Lager der Nomaden, bei denen neue Untertanen warten.
import { fbm, glied, kurve } from '../../core';
import { BLAU, HOLZ, LEINEN, SEIL, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { helm, ruestung, schwert, speer, uebungspuppe } from '../houses/weapons';
import { sack } from '../houses/goods';
import { laterne } from '../houses/openings';
import { Haus } from '../houses/sheet';
import { balken, stange } from '../houses/timber';
import { DUNKELHOLZ, ROT, STAHL } from '../houses/tones';
import { axt } from '../houses/tools';
import { banner, kristalle, wimpel } from '../houses/trims';
import { koenigsbild, schrift } from './columns';
import { anteil, block, gitter, halle, krug, pforte, stoff } from './home';
import { fluegelsonne, rundzinnen, sandfuss } from './parts';
import { LAPIS, OCKER, OCKERROT, PALMHOLZ, type Nr } from './stuffs';

/** Langer Schild mit rundem Kopf, wie ihn die Fußtruppen am Nil trugen; Rinderfell oder bemaltes Leder. */
function langschild(h: Haus, x: number, y: number, b: number, hoch: number, feld: Ton, rand: Ton, s: number): void {
  const p = (d: number) => kurve([[x - b + d, y - d, 1], [x - b * 0.92 + d, y - hoch * 0.62], [x, y - hoch + d], [x + b * 0.92 - d, y - hoch * 0.62], [x + b - d, y - d, 1]], true, 7);
  h.form(p(0), { f: stimme(rand, 0.1), rund: 2, ao: 0.6, aoR: 5, glanz: 0.4 });
  h.form(p(2.4), { f: (X, Y) => stimme(feld, fbm(X / 7, Y / 8, 2, s) > 0.56 ? -0.7 : 0.25), rund: 3, ao: 0.3, aoR: 2 });
  h.form(kurve([[x - 3, y - hoch * 0.45], [x, y - hoch * 0.52], [x + 3, y - hoch * 0.45], [x, y - hoch * 0.38]], true, 5), { f: stimme(rand, 0.6), rund: 2, glanz: 0.6, ao: 0.5, aoR: 2 });
}

export function kaserne(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), traufe = -84 - 8 * t, h = new Haus(292, 222), rand = nr <= 2 ? STAHL : st.zier;
  block(h, { x0: -72, x1: 126, oben: traufe - 8 - 4 * t, st, seed: 10, zinnen: 10 });
  block(h, { x0: -132, x1: -76, oben: -124 - 26 * t, st, seed: 12, anlauf: 8, zinnen: 4, sims: 11 });
  gitter(h, -104, -92 - 18 * t, 7, 18, st, 1);
  if (nr > 2) schrift(h, -104, -72 - 10 * t, 3, 5.4, 2);
  pforte(h, -104, 13, 46, st, 14);
  for (const x of [-46, 92]) gitter(h, x, traufe + 30, 8, 10, st, 0.8);
  for (const [i, x] of [-48, -14, 20].entries()) { for (const q of [-1, 1]) speer(h, x + q * 5, 0, 84, q * 0.09, 20 + x + q); langschild(h, x, 0, 13.5, 47 + (i % 2) * 3, i % 2 ? OCKER : LEINEN, rand, 30 + i); }
  laterne(h, -66, -72, st, 'licht', { r: 76 });
  if (nr >= 2) laterne(h, 50, traufe + 5, st, 'licht2', { r: 66, k: 0.8 });
  uebungspuppe(h, 99, 2, 82 + nr, 50, nr >= 4 ? BLAU : ROT);
  if (nr >= 2) wimpel(h, -104, -138 - 28 * t, 38 + nr, 30, 51, st);
  if (nr >= 3) fluegelsonne(h, 27, traufe + 14, 22, st);
  if (nr === 5) kristalle(h, 34, traufe - 24, 22, 53, { n: 5 });
  sandfuss(h, -136, 134, 54);
  return h;
}

/** Waffen in der linken, Rüstungen in der rechten Halle; mit jeder Stufe wird es mehr. */
function waffen(h: Haus, nr: Nr, st: Stoff): void {
  const rot = nr >= 3 ? ROT : undefined;
  for (const y of [-68, -22]) balken(h, [-130, y, -46, y], 2.4, 10 + y, PALMHOLZ);
  for (const [i, x] of [-122, -108].entries()) schwert(h, [x, -72, Math.PI, 0.86], 12 + i, st.zier);
  axt(h, [-86, -27, 0, 0.98], 15, 1);
  for (let i = 0; i < Math.min(3, nr); i++) speer(h, -58 + i * 6, 0, 74 + i * 3, 0.03 * (i - 1), 17 + i, i === 1);
  for (const [i, x] of [-122, -100, -78].entries()) if (i < nr) helm(h, x, -24.5, 15, 20 + i, STAHL, st.zier);
  ruestung(h, 71, 1, 80, 30, STAHL, st.zier, rot);
  ruestung(h, 117, 1, 80, 31, nr >= 3 ? { ...STAHL, g: st.zier.g } : { ...STAHL, g: HOLZ.h }, st.zier, nr >= 2 ? BLAU : undefined);
  balken(h, [54, 1, 134, 1], 3, 32, DUNKELHOLZ);
  langschild(h, 94, 1, 11, 38, nr >= 3 ? LAPIS : LEINEN, st.zier, 33);
}

/** Torbau in der Mitte als kleiner Pylon. */
function torbau(h: Haus, nr: Nr, st: Stoff, t: number): void {
  for (const q of [-1, 1]) block(h, { x0: q > 0 ? 17 : -40, x1: q > 0 ? 40 : -17, oben: -128 - 26 * t, st, seed: 40 + q, anlauf: 6, sims: 10, band: false });
  block(h, { x0: -18, x1: 18, oben: -100 - 18 * t, st, seed: 43, anlauf: 0 });
  pforte(h, 0, 14, 62, st, 44);
  fluegelsonne(h, 0, -84 - 14 * t, 20, st);
  if (nr >= 3) for (const q of [-1, 1] as const) koenigsbild(h, q * 31, -42, 56, q > 0 ? -1 : 1, true, st.mauer.g);
}

export function ruestkammer(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), traufe = -91 - 10 * t, h = new Haus(336, 226);
  halle(h, { x0: -150, x1: -38, dach: traufe, st, seed: 10, saeulen: [-146, -42], licht: 0.8 });
  halle(h, { x0: 38, x1: 150, dach: traufe, st, seed: 11, saeulen: [42, 146], licht: 0.8 });
  for (const q of [-1, 1]) rundzinnen(h, { x0: q * 94 - 52, x1: q * 94 + 52, y: traufe - (nr > 2 ? 19 : 13), n: 6, h: 10, stoff: st, seed: 12 + q, leuchtet: false });
  waffen(h, nr, st);
  torbau(h, nr, st, t);
  for (const [i, x] of [-90, 95].entries()) laterne(h, x, traufe + 5, st, i ? 'licht2' : 'licht', { r: 88 });
  if (nr >= 4) for (const q of [-1, 1]) banner(h, q * 144, traufe + 14, 13, 40, 60 + q);
  if (nr >= 3) for (const q of [-1, 1]) wimpel(h, q * 29, -139 - 26 * t, 30 + nr * 2, 22, 62 + q, st);
  if (nr === 5) for (const q of [-1, 1]) kristalle(h, q * 94, traufe - 26, 18, 64 + q, { n: 3 });
  sandfuss(h, -150, 150, 66);
  return h;
}

/** Schwarzes Zelt der Wüste: breite, durchhängende Bahn über niedrigen Stangen, vorn offen. */
function wuestenzelt(h: Haus, x: number, w: number, hoch: number, t: Ton, s: number): void {
  h.form(kurve([[x - w * 0.86, 2, 1], [x - w * 0.6, -hoch * 0.66], [x, -hoch * 0.92], [x + w * 0.6, -hoch * 0.66], [x + w * 0.86, 2, 1]], true, 6), { f: [0.2, 0.13, 0.09], rund: 4, lk: 0.5, ao: 0.4, aoR: 5 }).leuchte((X, Y) => { const v = Math.max(0, 1 - Math.hypot((X - x) / (w * 0.7), (Y + hoch * 0.2) / (hoch * 0.7))) * 0.32; return [v, v * 0.52, v * 0.2]; });
  h.form(kurve([[x - w * 0.5, 2, 1], [x - w * 0.44, -9], [x + w * 0.5, -10], [x + w * 0.56, 2, 1]], true, 4), { f: (X) => stimme(Math.floor(X / 7) % 2 ? OCKERROT : OCKER, -0.3), rund: 3, ao: 0.4, aoR: 3 });
  const kamm = [[-1, -hoch * 0.3], [-0.55, -hoch * 0.78], [0, -hoch], [0.55, -hoch * 0.8], [1, -hoch * 0.32]] as const, saum = [[1.08, -hoch * 0.18], [0.55, -hoch * 0.52], [0, -hoch * 0.7], [-0.55, -hoch * 0.5], [-1.08, -hoch * 0.16]] as const;
  h.form(kurve([...kamm, ...saum].map(([u, v], i): [number, number, number] => [x + u * w, v, i === 0 || i === 4 || i === 5 || i === 9 ? 1 : 0]), true, 7), { f: (X, Y) => stimme(t, (fbm(X / 5, Y / 22, 3, s) - 0.5) * 1.6 + (Math.floor((Y + X * 0.08) / 6) % 3 === 0 ? 0.5 : 0)), rund: 7, ao: 0.6, aoR: 7, win: 0.1 }).neige(0, -0.25);
  for (const u of [-0.55, 0, 0.55]) { stange(h, [[x + u * w, 3, 1.6], [x + u * w, -hoch * (1 - 0.21 * Math.abs(u) * 2) - 4, 1.4]], s + u * 9, PALMHOLZ); }
  for (const q of [-1, 1]) { h.strich([[x + q * w * 1.04, -hoch * 0.24, 0.8], [x + q * w * 1.32, 3, 0.8]], SEIL, { ao: 0.3, aoR: 1 }); balken(h, [x + q * w * 1.32, 5, x + q * w * 1.29, -5], 1.4, s + q, PALMHOLZ); }
}

/** Asche und Glut an derselben Stelle wie im Waldlager; das Feuer selbst ist ein eigener Film. */
export function feuerstelle(h: Haus, x: number): void {
  for (let i = 0; i < 9; i++) { const w = (i / 8) * Math.PI, X = x + Math.cos(w) * 23, y = 3 - Math.sin(w) * 5; h.form(kurve([[X - 4.4, y + 2], [X - 2, y - 4], [X + 3, y - 3.6], [X + 4.6, y + 1.6]], true, 4), { f: stimme({ g: [0.6, 0.47, 0.33], d: [0.33, 0.24, 0.17], h: [0.78, 0.64, 0.47] }, Math.sin(i * 7) * 0.5), rund: 3, ao: 0.6, aoR: 3 }); }
  h.form(kurve([[x - 19, 3], [x - 10, -3], [x, -5], [x + 10, -3], [x + 19, 3], [x, 5]], true, 5), { f: (a, c) => stimme({ g: [0.2, 0.17, 0.16], d: [0.09, 0.07, 0.07], h: [0.42, 0.38, 0.35] }, fbm(a / 4, c / 3, 2, 3) * 2 - 1), rund: 3, ao: 0.4, aoR: 2 });
  for (const [a, b, c, d] of [[-14, 1, 9, -8], [14, 1, -8, -9]]) h.form(glied([[x + a, b, 2.8], [x + c, d, 2]]), { f: stimme(PALMHOLZ, -1), rund: 2, ao: 0.5, aoR: 2 }).leuchte((X, Y) => { const k = Math.max(0, fbm(X / 3, Y / 2.4, 3, 9) * 4 - 2.2); return [k * 0.9, k * 0.34, k * 0.08]; });
  h.licht(x, -8, 46, 0.3, 'feuer');
}

const ZIEGENHAAR: Ton = { g: [0.27, 0.2, 0.17], d: [0.12, 0.09, 0.09], h: [0.46, 0.36, 0.3] };
/** Zeltbahn je Stufe: heller Wollstoff, Ziegenhaar, rotes Tuch (Oberwelt, Höhle, übrige Biome wie im Wald). */
const BAHN: Record<1 | 2 | 3, Ton> = { 1: LEINEN, 2: { g: [0.5, 0.49, 0.53], d: [0.26, 0.26, 0.32], h: [0.7, 0.69, 0.72] }, 3: ZIEGENHAAR };

export function rekrutierungslager(nr: Nr): Haus {
  const n = Math.min(3, nr) as 1 | 2 | 3, h = new Haus(336, 216);
  wuestenzelt(h, -84, 62, 92, BAHN[n], 10);
  wuestenzelt(h, 112, 34, 60, n === 1 ? OCKERROT : BAHN[n], 11);
  stange(h, [[16, 3, 2.6], [18, -80, 2.3], [17, -146, 1.8]], 60, PALMHOLZ);
  balken(h, [14, -139, 42, -141], 2, 61, PALMHOLZ);
  h.strich([[17, -120, 0.8], [-40, -92, 0.8]], SEIL);
  for (const [i, x] of [-26, -10, 5].entries()) h.form(kurve([[x - 6, -108 + i * 4, 1], [x + 6, -112 + i * 3, 1], [x + 7, -88 + i * 3, 1], [x - 5, -84 + i * 3, 1]], true, 4), { f: stimme([OCKERROT, LEINEN, LAPIS][i], 0.1), rund: 3, ao: 0.4, aoR: 3 });
  if (n > 1) { h.strich([[37, -141, 0.7], [37, -128, 0.7]], SEIL); laterne(h, 37, -125, stoff(1), 'licht', { gross: 1.15, r: 108, k: 1 }); }
  // Teppich, Wasserkrüge und Reisebündel
  h.form(kurve([[-22, 5, 1], [-14, -2, 1], [8, -2, 1], [12, 5, 1]], true, 3), { f: (X) => stimme(Math.floor(X / 4) % 2 ? OCKERROT : LAPIS, 0), rund: 1.6, ao: 0.4, aoR: 2 });
  krug(h, -150, 4, 9, 27, 40);
  krug(h, 72, 4, 9, 26, 41);
  krug(h, 84, 5, 7, 20, 42, OCKER);
  sack(h, -4, -1, 20, 15, 43, 0.3);
  feuerstelle(h, 38);
  sandfuss(h, -150, 146, 44);
  return h;
}
