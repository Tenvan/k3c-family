// Lager: breite Scheune mit Mansarddach, offen in drei Feldern voller Kisten, Fässer und Säcke; Kran am Giebel, Ladeluke im Dach.
import { kurve } from '../../core';
import { EISEN, HOLZ_FRISCH, KRISTALLLICHT, KUPFER, LEINEN, SEIL, STROH, STUFEN, stimme, type Stoff } from '../shared/build/materials';
import { fass, fassliegend, kiste, metall, sack, streu } from './goods';
import { laterne } from './openings';
import { dachflaeche, first, ortgang, sparren, type Dachfeld } from './roofs';
import { Haus } from './sheet';
import { balken, bretter, innen, stange } from './timber';
import { ALTHOLZ, DUNKELHOLZ, GEBAELK, LEDER, type Nr } from './tones';
import { kristalle, wimpel } from './trims';
import { dachreiter } from './turrets';
import { kante, mauerfeld, pfosten } from './walls';

interface Plan { st: Stoff; traufe: number; knick: number; first: number }

const plan = (nr: Nr): Plan => {
  const t = (nr - 1) / 4;
  return { st: STUFEN[nr], traufe: -84 - 10 * t, knick: -128 - 16 * t, first: -154 - 24 * t };
};

/** Offener Raum mit Rückwand; ab Stufe 2 gemauerte Wangen und Sockel. */
function raum(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr];
  innen(h, [[-124, 1, 1], [-124, p.traufe, 1], [124, p.traufe, 1], [124, 1, 1]], g);
  bretter(h, [-122, 122], () => p.traufe + 2, () => -1, 3, DUNKELHOLZ, { lk: 0.7 });
  if (st.nr >= 3) for (const q of [-1, 1]) mauerfeld(h, { x0: q * 117 - 11, x1: q * 117 + 11, y0: p.traufe, y1: 0 }, st, 5 + q);
  balken(h, [-120, -48, -44, -48], 2, 7, g);
  h.dunkle([[-124, p.traufe - 4], [124, p.traufe - 4], [124, p.traufe + 13], [-124, p.traufe + 13]], 0.45, 6);
}

/** Barren und Kristalle zeigen, was die Siedlung inzwischen fördert. */
function schatz(h: Haus, x: number, y: number, st: Stoff): void {
  if (st.nr === 5) {
    kiste(h, x, y, 30, 17, 60);
    kristalle(h, x, y - 14, 20, 61, { n: 5 });
    h.licht(x, y - 24, 46, 0.4, undefined, KRISTALLLICHT);
    return;
  }
  const t = st.nr === 3 ? KUPFER : EISEN;
  for (const [i, u, v] of [[0, -11, 0], [1, 0, 0], [2, 11, 0], [3, -5.5, 7], [4, 5.5, 7], [5, 0, 14]]) {
    h.form(kurve([[x + u - 5.6, y - v, 1], [x + u - 4, y - v - 6.4, 1], [x + u + 4, y - v - 6.4, 1], [x + u + 5.6, y - v, 1]], true, 3), { f: metall(t, 62 + i), rund: 2, ao: 0.5, aoR: 2, glanz: 0.6 }).neige(0, -0.1);
  }
}

/** Vorräte: links Kisten, in der Mitte Fässer, rechts Säcke; mit jeder Stufe voller. */
function vorraete(h: Haus, p: Plan): void {
  const st = p.st, n = st.nr;
  if (n >= 2) for (const [i, x] of [-112, -92, -70].entries()) sack(h, x, -49, 18, 17, 10 + i, 0, i === 1 ? ALTHOLZ : LEINEN);
  kiste(h, -98, 0, 38, 32, 12, HOLZ_FRISCH);
  kiste(h, -62, 1, 30, 25, 13, HOLZ_FRISCH);
  if (n >= 2) kiste(h, -72, -25, 24, 19, 14, HOLZ_FRISCH);
  fassliegend(h, -22, 1, 17, 20, st.zier);
  fassliegend(h, 13, 1, 17, 21, st.zier);
  fassliegend(h, -4.5, -28.5, 16, 22, st.zier);
  sack(h, 60, 0, 30, 36, 30, -2);
  sack(h, 104, 0, 30, 34, 31, 3);
  sack(h, 82, 2, 32, 38, 32, 1, STROH);
  if (n >= 2) sack(h, 72, -31, 25, 25, 33, 2);
  if (n >= 4) sack(h, 96, -30, 23, 24, 34, -2);
}

/** Tragwerk und Mansarddach aus steiler Unter- und flacher Oberfläche. */
function dach(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], hang = st.nr < 3 ? 3 : 1;
  const unten: Dachfeld = { a: [-113, p.knick], b: [113, p.knick], c: [134, p.traufe + 4], d: [-134, p.traufe + 4], hang, neig: [0, -0.2] };
  const oben: Dachfeld = { a: [-86, p.first], b: [86, p.first], c: [117, p.knick + 3], d: [-117, p.knick + 3], hang, neig: [0, -0.5] };
  for (const [i, x] of [-124, -43, 40, 124].entries()) {
    if (i % 3 || st.nr < 3) pfosten(h, x, p.traufe, 0, st, 40 + i, 4.8);
    for (const q of [-1, 1]) if (Math.abs(x + q * 24) < 124) balken(h, [x + q * 3, p.traufe + 25, x + q * 20, p.traufe + 3], 2.4, 45 + i * 2 + q, g);
  }
  balken(h, [-132, p.traufe + 1, 132, p.traufe + 1], 4.4, 50, g);
  sparren(h, unten, st, 51);
  dachflaeche(h, unten, st, 52);
  dachflaeche(h, oben, st, 53);
  first(h, oben.a, oben.b, st, 54, hang);
}

/** Ladeluke: Giebel im Dach mit offenem Boden, Heu und Licht. */
function luke(h: Haus, p: Plan): void {
  const st = p.st, g = GEBAELK[st.nr as Nr], b = 27, y = p.traufe - 6, traufe = p.knick + 4, spitze = p.first - 9;
  h.dunkle([[-b - 5, traufe], [b + 5, traufe], [b + 5, y + 5], [-b - 5, y + 5]], 0.5, 5);
  bretter(h, [-b, b], (x) => spitze + (Math.abs(x) / b) * (traufe - spitze), () => y, 70, g);
  innen(h, [[-15, y - 1, 1], [-15, traufe + 2, 1], [15, traufe + 2, 1], [15, y - 1, 1]], g, 0.9);
  sack(h, -7, y - 1, 15, 16, 71, 0, STROH);
  sack(h, 6, y - 1, 14, 13, 72, 1);
  for (const q of [-1, 1]) balken(h, [q * 16, y, q * 16, traufe + 1], 2, 73 + q, g);
  balken(h, [-20, traufe + 1, 20, traufe + 1], 2.6, 75, g);
  balken(h, [-b - 3, y, b + 3, y], 3, 76, g);
  ortgang(h, { x: 0, b, traufe, spitze, ueber: 7 }, st, 77);
  laterne(h, 0, traufe + 2, st, 'licht', { gross: 0.72, r: 64, k: 0.9 });
}

/** Kran am rechten Giebel: Ausleger, Rolle, Seil und schwebender Sack. */
function kran(h: Haus, p: Plan): void {
  const y = p.knick - 6, x = 137, g = GEBAELK[p.st.nr as Nr];
  balken(h, [104, y + 28, 128, y + 2], 2.4, 80, g);
  balken(h, [86, y + 1, x + 4, y - 3], 3.4, 81, g);
  if (p.st.nr >= 3) kante(h, [x - 1, y - 3, x + 5, y - 3.3], 4, p.st);
  h.form(kurve([[x - 5, y + 6], [x, y + 1], [x + 5, y + 6], [x, y + 11]], true, 6), { f: stimme(p.st.zier, 0.1), rund: 2.4, ao: 0.5, aoR: 2, glanz: 0.4 });
  stange(h, [[x - 3.6, y + 7, 0.8], [x - 3.2, y + 45, 0.8]], 82, LEDER);
  h.strich([[x + 3.4, y + 7, 0.7], [118, p.traufe + 40, 0.7]], SEIL, { ao: 0.3, aoR: 1 });
  sack(h, x - 4, y + 78, 24, 25, 83);
  h.strich([[x - 3.2, y + 40, 1.2], [x - 3.6, y + 52, 1.4]], SEIL, { ao: 0.4, aoR: 1.4 });
}

function vorplatz(h: Haus, p: Plan): void {
  const st = p.st;
  laterne(h, -84, p.traufe + 5, st, 'licht2', { r: 80, k: 0.85 });
  laterne(h, 82, p.traufe + 5, st, 'licht3', { r: 80, k: 0.85 });
  fass(h, 40, 4, 24, 32, 90, st.zier);
  if (st.nr >= 3) schatz(h, -40, 4, st);
  if (st.nr >= 4) for (const q of [-1, 1]) wimpel(h, q * 84, p.first + 2, 34, 26, 91 + q, st);
  if (st.nr >= 3) dachreiter(h, 52, p.first + 4, 15 + st.nr, st, 94, false);
  if (st.nr === 5) kristalle(h, -50, p.first + 1, 21, 95, { n: 5 });
  streu(h, -120, 120, 60, 96, STROH);
}

export function lager(nr: Nr): Haus {
  const p = plan(nr), h = new Haus(312, 226);
  raum(h, p);
  vorraete(h, p);
  dach(h, p);
  luke(h, p);
  kran(h, p);
  vorplatz(h, p);
  return h;
}
