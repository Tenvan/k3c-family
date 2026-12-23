// Baumschule: kleines Pflanzhaus links, rechts Reihen junger Bäume in Beeten hinter einem Flechtzaun; niedrig und grün.
import { kurve } from '../../core';
import { HOLZ, STUFEN, type Stoff, type Ton } from '../shared/build/materials';
import { eimer } from './goods';
import { fenster, laterne, tuer } from './openings';
import { beet, flechtzaun, kraut, setzling, topf } from './plants';
import { dachflaeche, ortgang, sparren, type Dachfeld, type Giebel } from './roofs';
import { Haus } from './sheet';
import { balken, bretter } from './timber';
import { DUNKELHOLZ, GEBAELK, GRUEN, type Nr } from './tones';
import { kristalle, wimpel } from './trims';
import { hauswand, kante, mauerfeld } from './walls';

interface Plan { st: Stoff; giebel: Giebel }
/** Laub der Setzlinge: Buche, Birke, junge Eiche. */
const LAUB: Ton[] = [GRUEN, { g: [0.5, 0.55, 0.24], d: [0.22, 0.28, 0.13], h: [0.74, 0.76, 0.4] }, { g: [0.24, 0.42, 0.26], d: [0.1, 0.2, 0.14], h: [0.46, 0.62, 0.36] }];

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], giebel: { x: -77, b: 31, traufe: -66 - 6 * t, spitze: -110 - 20 * t, ueber: nr === 1 ? 1 : 7 } };
};

/** Pflanzhaus mit Tür und Rundfenster; seitlich ein Schleppdach über dem Pflanztisch. */
function pflanzhaus(h: Haus, p: Plan): void {
  const { x, b, traufe, spitze } = p.giebel, st = p.st, g = GEBAELK[st.nr as Nr], f: Dachfeld = { a: [x + 6, traufe - 15], b: [-16, traufe - 13], c: [-6, traufe + 9], d: [x + 6, traufe + 9], hang: st.nr < 3 ? 2 : 0.5 };
  h.form(kurve([[x + b, 0, 1], [x + b, traufe + 6, 1], [-14, traufe + 6, 1], [-14, 0, 1]], true, 3), { f: [0.09, 0.07, 0.06], rund: 4, lk: 0.5 });
  bretter(h, [x + b, -15], () => traufe + 6, () => -1, 3, DUNKELHOLZ, { lk: 0.8 });
  hauswand(h, { x0: x - b, x1: x + b, y0: traufe, y1: 0 }, st, 4, 22);
  bretter(h, [x - b, x + b], (X) => spitze + (Math.abs(X - x) / b) * (traufe - spitze), () => traufe + 1, 5, st.nr >= 3 ? DUNKELHOLZ : g);
  balken(h, [x - b - 2, traufe, x + b + 2, traufe], 3, 6, g);
  fenster(h, x, traufe - 14, 13, 14, st, 7, { bogen: st.nr >= 3, k: 0.9 });
  tuer(h, x - 2, 32, 60, st, 8, st.nr >= 3);
  balken(h, [-15, 0, -15, traufe + 8], 3, 9, g);
  sparren(h, f, st, 10);
  dachflaeche(h, f, st, 11);
  ortgang(h, p.giebel, st, 12);
  balken(h, [-46, -29, -16, -29], 3, 13, HOLZ);
  for (const q of [-43, -20]) balken(h, [q, 0, q, -28], 2, 14 + q, g);
  for (const [i, q] of [-41, -31, -21].entries()) {
    topf(h, q, -31, 9, 15 + i);
    kraut(h, q, -38, 11 + (i % 2) * 3, 18 + i, LAUB[i]);
  }
}

/** Schlanke Jungbäume in einer Reihe, davor Sämlinge in Beeten; mit den Stufen höher. */
function pflanzung(h: Haus, p: Plan): void {
  const n = p.st.nr, hinten = [12, 49, 86], vorn = [20, 55, 88];
  flechtzaun(h, -4, 112, 0, 14, 40);
  for (const [i, x] of hinten.entries()) setzling(h, x, -4, 58 + n * 8 + (i % 2) * 10, 30 + i, LAUB[i % 3], 0.155 + n * 0.005);
  if (n >= 3) mauerfeld(h, { x0: -8, x1: 113, y0: -8, y1: 2 }, p.st, 41);
  for (const [i, x] of vorn.entries()) {
    for (const q of [-7, 0, 7]) kraut(h, x + q, -9, 12 + n + (q ? 0 : 5), 50 + i * 3 + q, LAUB[(i + 1) % 3]);
    beet(h, x - 13, x + 13, 4, 11, 55 + i, n >= 4 ? DUNKELHOLZ : HOLZ);
    if (n >= 3) kante(h, [x - 14, -7, x + 14, -7], 1.5, p.st);
  }
}

function vorplatz(h: Haus, p: Plan): void {
  const st = p.st, n = st.nr;
  laterne(h, -24, p.giebel.traufe + 9, st, 'licht', { r: 64, k: 0.8, gross: 0.85 });
  eimer(h, -30, 4, 14, 60, [0.2, 0.36, 0.4]);
  if (n >= 2) laterne(h, 105, -46 - n, st, 'licht2', { r: 60, k: 0.75, gross: 0.85 });
  if (n >= 2) for (const s of [[109, 2, 109, -52 - n], [111, -49 - n, 100, -49 - n]] as const) balken(h, [s[0], s[1], s[2], s[3]], 1.8, 61, GEBAELK[st.nr as Nr]);
  if (n >= 4) wimpel(h, p.giebel.x, p.giebel.spitze - 3, 22, 22, 62, st);
  if (n === 5) kristalle(h, -3, -2, 22, 63, { n: 3 });
}

export function farm(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(250, 170);
  pflanzhaus(h, p);
  pflanzung(h, p);
  vorplatz(h, p);
  return h;
}
