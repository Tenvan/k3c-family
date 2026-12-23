// Taverne: windschiefes Haus mit vorkragendem Giebel, warmen Fenstern, Gaube, Kamin und einem großen Krug als Schild.
import { glied, kurve, zufall, type Pt } from '../../core';
import { HOLZ, HOLZ_FRISCH, LEINEN, STUFEN, stimme, type Stoff } from '../shared/build/materials';
import { fass, fassliegend } from './goods';
import { fachwerk, fenster, kragarm, laterne, tuer } from './openings';
import { dachflaeche, first, ortgang, sparren, type Dachfeld, type Giebel } from './roofs';
import { Haus } from './sheet';
import { balken, blockwand } from './timber';
import { fleckig, GEBAELK, PUTZ, STAHL, type Nr } from './tones';
import { kristalle, wimpel } from './trims';
import { gaube } from './turrets';
import { hauswand, kante, mauerfeld, schornstein } from './walls';

interface Plan { st: Stoff; traufe: number; first: number; giebel: Giebel; boden: number }

function plan(nr: Nr): Plan {
  const t = (nr - 1) / 4, traufe = -88 - 12 * t;
  return { st: STUFEN[nr], traufe, first: -142 - 22 * t, boden: -62, giebel: { x: -76, b: 50, traufe: traufe - 12, spitze: -160 - 28 * t, ueber: nr === 1 ? 6 : 9 } };
}

/** Putzfeld mit Fachwerk, je Stufe auf Holz, Stein oder Quadern. */
function wandfeld(h: Haus, x0: number, x1: number, y0: number, y1: number, st: Stoff, s: number, felder: number): void {
  if (st.nr === 1) return blockwand(h, { x0, x1, y0, y1 }, s, HOLZ, 5.2, 3);
  h.form([[x0, y1], [x0, y0], [x1, y0], [x1, y1]], { f: fleckig(PUTZ, s, 18, 0.8), rund: 3, ao: 0.4, aoR: 3, win: 1.2 });
  fachwerk(h, { x0, x1, y0, y1 }, felder, st, s + 1, 2.7);
}

/** Haupthaus mit Traufe nach vorn: Fenster, Dach, Gaube, Kamin. */
function haupthaus(h: Haus, p: Plan): void {
  const st = p.st, f: Dachfeld = { a: [-80, p.first], b: [104, p.first + 2], c: [116, p.traufe + 4], d: [-80, p.traufe + 4], hang: st.nr < 3 ? 5 : 2.5 };
  wandfeld(h, -44, 104, p.traufe, -34, st, 3, 5);
  if (st.nr > 1) mauerfeld(h, { x0: -44, x1: 106, y0: -36, y1: 0 }, st, 5);
  else blockwand(h, { x0: -44, x1: 104, y0: -36, y1: 1 }, 5, HOLZ, 5.2, 3);
  fenster(h, 62, -57, 25, 27, st, 6);
  fenster(h, 91, -57, 14, 27, st, 7);
  tuer(h, 14, 38, 78, st, 8, true);
  schornstein(h, 82, p.first - 26, p.first + 30, 9, st, 9);
  sparren(h, f, st, 10);
  dachflaeche(h, f, st, 11);
  first(h, f.a, f.b, st, 12, f.hang);
  if (st.nr >= 2) gaube(h, 38, p.traufe - 9, 27, st, 13);
}

/** Vorkragender Giebel: unten zurückgesetzt, oben breiter, darunter Knaggen. */
function giebelhaus(h: Haus, p: Plan): void {
  const { x, b, traufe, spitze } = p.giebel, st = p.st, g = GEBAELK[st.nr as Nr], u = b - 7, y = p.boden;
  hauswand(h, { x0: x - u, x1: x + u, y0: y, y1: 0 }, st, 20, 34);
  fenster(h, x, -33, 36, 28, st, 21);
  wandfeld(h, x - b, x + b, traufe, y, st, 22, 4);
  h.form(kurve([[x - b, traufe + 1, 1], [x, spitze, 1], [x + b, traufe + 1, 1]], true, 3), st.nr === 1 ? { f: stimme(HOLZ, -0.7), rund: 4 } : { f: fleckig(PUTZ, 23, 16, 0.8), rund: 3, ao: 0.4, aoR: 3 });
  if (st.nr === 1) blockwand(h, { x0: x - b * 0.62, x1: x + b * 0.62, y0: traufe - 20, y1: traufe }, 24, HOLZ, 4.6, 1);
  for (const q of [-1, 1]) balken(h, [x + q * b * 0.52, traufe, x, spitze + 14], 2.3, 25 + q, g);
  balken(h, [x, traufe, x, spitze + 6], 2.5, 27, g);
  balken(h, [x - b - 3, traufe, x + b + 3, traufe], 3.2, 28, g);
  for (const q of [-1, 1]) fenster(h, x + q * 20, (traufe + y) / 2 + 1, 22, 25, st, 29 + q);
  fenster(h, x, traufe - 15, 15, 17, st, 32, { bogen: st.nr >= 3 });
  balken(h, [x - b - 5, y, x + b + 5, y], 4, 33, g, { ao: 0.7, aoR: 7 });
  for (const q of [-1, 1]) balken(h, [x + q * (u - 3), y + 21, x + q * (b + 1), y + 4], 2.6, 34 + q, g);
  ortgang(h, p.giebel, st, 36);
  if (st.nr >= 3) for (const q of [-1, 1]) kante(h, [x + q * (b + 5) - 3, y, x + q * (b + 5) + 3, y], 4.2, st);
}

/** Großer Holzkrug mit Schaum; (x, y) Mitte, k Maßstab, Höhe rund 40. */
function krug(h: Haus, x: number, y: number, k: number, st: Stoff, s: number): void {
  const P = (p: Pt[]): [number, number][] => kurve(p.map(([u, v, e]): Pt => [x + u * k, y + v * k, e]), true, 6), z = zufall(s);
  h.form(glied([[x + 11 * k, y - 10 * k, 2.4 * k], [x + 22 * k, y - 9 * k, 2.6 * k], [x + 23 * k, y + 5 * k, 2.6 * k], [x + 11 * k, y + 9 * k, 2.4 * k]]), { f: stimme(HOLZ, -0.2), rund: 2 * k, ao: 0.4, aoR: 2 });
  h.form(P([[-12, -15, 1], [12, -15, 1], [14.5, 17, 1], [-14.5, 17, 1]]), { f: (a, b) => stimme(HOLZ_FRISCH, Math.sin(a * 1.4) * 0.35 + (b - y) * 0.004 - 0.1), rund: 10 * k, ao: 0.6, aoR: 4, win: 1.57 });
  for (const u of [-8, -3, 3, 8]) h.wulst(glied([[x + u * k, y - 14 * k, 0.4], [x + u * 1.18 * k, y + 16 * k, 0.4]]), -1, 0.7, -0.5);
  for (const v of [-9, 11]) h.strich([[x - 13.4 * k, y + v * k, 1.9 * k], [x, y + (v + 1.4) * k, 2 * k], [x + 13.4 * k, y + v * k, 1.9 * k]], stimme(st.nr === 1 ? STAHL : st.zier, 0.2), { ao: 0.5, aoR: 1.6, glanz: 0.6 });
  for (let i = 0; i < 9; i++) {
    const a = x + (-13 + i * 3.3) * k, r = (4.2 + z() * 2.4) * k, b = y - (17 + Math.sin((i / 8) * 3.14) * 5) * k;
    h.form(kurve([[a - r, b], [a, b - r], [a + r, b], [a, b + r]], true, 5), { f: stimme(LEINEN, 0.9 - z() * 0.4).map((v) => v * 1.06) as [number, number, number], rund: r * 0.7, ao: 0.35, aoR: 2 });
  }
  h.strich([[x - 9 * k, y - 14 * k, 2.6 * k], [x - 9.4 * k, y - 3 * k, 1.8 * k], [x - 9 * k, y + 1 * k, 1.2 * k]], stimme(LEINEN, 0.8), { ao: 0.3, aoR: 1.4 });
}

/** Krugschild am Kragarm, Laterne, Fässer und Bank. */
function vorplatz(h: Haus, p: Plan): void {
  const st = p.st, y = p.traufe + 2, k = 0.86 + st.nr * 0.03;
  kragarm(h, [103, y + 26, 133, y], st, 40);
  for (const q of [-8, 8]) h.strich([[122 + q, y, 0.8], [122 + q * 0.9, y + 11, 0.8]], stimme(st.zier, 0), { glanz: 0.4 });
  krug(h, 117.5, y + 32, k, st, 41);
  laterne(h, -16, p.boden + 2, st, 'licht', { r: 74 });
  if (st.nr >= 3) laterne(h, 41, -72, st, 'licht2', { r: 62, k: 0.8 });
  fassliegend(h, 94, 3, 13, 42, st.zier);
  fassliegend(h, 121, 3, 13, 43, st.zier);
  fassliegend(h, 107.5, -18.5, 12, 44, st.zier);
  fass(h, 47, 3, 22, 29, 45, st.zier);
  krug(h, 46, -37, 0.42, st, 47);
  if (st.nr >= 4) wimpel(h, p.giebel.x, p.giebel.spitze - 4, 26, 28, 50, st);
  if (st.nr === 5) kristalle(h, 40, p.first + 2, 22, 51, { n: 5 });
}

export function taverne(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(300, 230);
  haupthaus(h, p);
  giebelhaus(h, p);
  vorplatz(h, p);
  return h;
}
