// Versorgung in Britannien: Wirtshaus, Zehntscheune und Kapelle an der heiligen Quelle in fünf Stufen; die Baumschule ist das Rundhaus aus `things-worlds/`.
import { fbm, glied, kurve, type RGB } from '../../core';
import { efeu } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { GOLD, HOLZ_FRISCH, KRISTALLLICHT, stimme } from '../shared/build/materials';
import { oeffnung, tuer } from '../shared/build/openings';
import { eimer, fass, fassliegend, kiste, sack } from '../houses/goods';
import { beet, kraut } from '../houses/plants';
import { Haus } from '../houses/sheet';
import { balken, leiter } from '../houses/timber';
import { GRUEN } from '../houses/tones';
import { abschluss, haus, hochkreuz, lampe, laternenpfahl, zunftschild } from './home';
import { fachwerk, giebel, kreuzfenster, masswerk, schornstein, strebe, traufdach } from './parts';
import { anteil, ART, EICHE_ALT, HEIDE, LAUB, type Nr } from './stuffs';

/** Bierkrug mit Schaum. */
function krug(h: Haus, x: number, y: number, k: number): void {
  h.form([[x - 4 * k, y + 5 * k], [x - 3.6 * k, y - 4 * k], [x + 3 * k, y - 4 * k], [x + 3.4 * k, y + 5 * k]], { f: stimme(GOLD, 0.2), rund: 2 * k, glanz: 0.5, ao: 0.5, aoR: 2 });
  h.strich([[x + 3.4 * k, y - 2 * k, 0.9 * k], [x + 6.6 * k, y - 1 * k, 0.9 * k], [x + 6.2 * k, y + 3 * k, 0.9 * k], [x + 3.4 * k, y + 3.4 * k, 0.9 * k]], stimme(GOLD, 0));
  h.strich([[x - 3.6 * k, y - 5 * k, 1.9 * k], [x, y - 6 * k, 2.1 * k], [x + 3 * k, y - 5 * k, 1.8 * k]], [0.96, 0.92, 0.82]);
}

export function taverne(nr: Nr): Haus {
  const t = anteil(nr), eg = 54, oben = -100 - 12 * t, h = new Haus(300, 230), { stoff, holz } = ART[nr];
  schornstein(h, nr, 82, -162 - 22 * t, -90, 11, 40, 3);
  h.merke('rauch', 82, -174 - 22 * t);
  // Küche rechts, davor Fässer
  haus(h, nr, { x: 88, w: 44, traufe: -66 - 5 * t, h: 48 + 6 * t, seed: 41, n: 4, sockel: 22, muster: 'v..v', ein: 8 });
  kreuzfenster(h, nr, 104, -30, 12, 20);
  // Gaststube: Mauer unten, vorkragendes Obergeschoss mit zwei Giebeln
  wand(h, { x0: -118, x1: 48, oben: -eg, unten: 4, stoff, seed: 10, dicht: 0.9 });
  fachwerk(h, nr, { x0: -124, x1: 54, oben, unten: -eg + 1, n: 8, seed: 11, muster: 'x.vv.vv.', dick: 2.4 });
  h.dunkle([[-118, -eg], [48, -eg], [48, -eg + 12], [-118, -eg + 12]], 0.55, 5);
  for (let x = -114; x < 50; x += 12) balken(h, [x, -eg + 5, x, -eg], 2.1, 200 + x, holz);
  traufdach(h, nr, { x0: -124, x1: 54, traufe: oben + 1, first: oben - 42 - 6 * t, seed: 15, ein: 10 });
  for (const [i, x] of [-79, 10].entries()) { giebel(h, nr, { x, y: oben + 1, halb: 38, hoch: 46 + 8 * t, seed: 16 + i, fenster: true }); kreuzfenster(h, nr, x, -eg - 11, 15, 22); }
  // Erker mit Butzenscheiben, Tür, Bank
  h.form([[-108, -10], [-112, -16], [-112, -44], [-62, -44], [-62, -16], [-66, -10]], { f: stimme(holz, 0), rund: 5, ao: 0.6, aoR: 5 });
  for (const x of [-101, -87, -73]) kreuzfenster(h, nr, x, -18, 5.4, 22, 1.1);
  h.form([[-116, -42], [-108, -51], [-66, -51], [-58, -42]], { f: stimme(stoff.dach, 0.1), rund: 3, ao: 0.6, aoR: 4 }).neige(0, -0.4);
  tuer(h, { x: -38, y: 2, w: 13, h: 44, art: 'rund', stoff, seed: 18 });
  kreuzfenster(h, nr, 20, -18, 13, 24, 1.05);
  lampe(h, nr, -14, -44, 'licht', 1.05, 78, 0.65);
  if (nr >= 3) lampe(h, nr, 41, -58, 'licht2', 0.95, 66, 0.5);
  zunftschild(h, nr, -138, -70 - 4 * t, 11, -120, () => krug(h, -139, -70 - 4 * t, 1.1));
  if (nr > 1) efeu(h, { x: 46, y: 2, hoch: 60 + 10 * t, breit: 12, zug: -3, n: 90, seed: 60 });
  balken(h, [-2, -11, 44, -11], 2.6, 30, EICHE_ALT);
  for (const x of [4, 38]) balken(h, [x, 4, x, -10], 2.2, 30 + x, EICHE_ALT);
  krug(h, 14, -18, 0.8);
  for (const [x, y, b] of [[116, 4, 25], [138, 4, 22]] as const) fass(h, x, y, b, 28, 31 + x);
  fassliegend(h, 76, -8, 12, 35);
  abschluss(h, nr, { first: [-79, oben - 64 - 8 * t], kristall: [-140, 2, 18], gras: [-136, 142], seed: 52 });
  return h;
}

export function lager(nr: Nr): Haus {
  const t = anteil(nr), seite = -80 - 8 * t, mitte = -112 - 14 * t, h = new Haus(312, 236), { stoff, holz } = ART[nr];
  // Lange Scheune mit Strebepfeilern
  wand(h, { x0: -146, x1: 146, oben: -46, unten: 4, stoff, seed: 10, dicht: 0.85 });
  fachwerk(h, nr, { x0: -146, x1: 146, oben: seite, unten: -45, n: 14, seed: 11, muster: 'v', dick: 2.2 });
  for (const x of [-142, -104, 104, 142]) strebe(h, stoff, x, -54, 4, 7, 12 + x);
  traufdach(h, nr, { x0: -146, x1: 146, traufe: seite + 1, first: seite - 50 - 6 * t, seed: 16, ein: 16, ueber: 8 });
  // Querhaus mit Kranbalken
  wand(h, { x0: -46, x1: 46, oben: -76, unten: 4, stoff, seed: 20, dicht: 0.9 });
  fachwerk(h, nr, { x0: -50, x1: 50, oben: mitte, unten: -75, n: 6, seed: 21, muster: 'xv..vx' });
  giebel(h, nr, { x: 0, y: mitte + 1, halb: 50, hoch: 66 + 8 * t, seed: 22, ueber: 9 });
  h.form(oeffnung(0, 2, 30, 74, 'rund'), { f: [0.14, 0.09, 0.06], rund: 3, lk: 0.6, ao: 0.7, aoR: 6 }).leuchte((x, y) => { const v = 0.75 * Math.exp(-((x / 24) ** 2) - ((y + 32) / 34) ** 2); return [v, v * 0.62, v * 0.28]; });
  for (const [i, [x, y]] of ([[-13, 1], [9, 1], [-3, -19]] as const).entries()) sack(h, x, y, 22, 22, 24 + i, i % 2 ? 0.1 : -0.1);
  for (const q of [-1, 1]) { h.form([[q * 30, 3], [q * 30, -56], [q * 45, -52], [q * 45, 4]], { f: (X, Y) => stimme(holz, (fbm(X / 3, Y / 20, 2, q + 4) - 0.5) + 0.3), rund: 3, ao: 0.6, aoR: 5 }); for (const y of [-12, -42]) h.strich([[q * 31, y, 1.7], [q * 44, y + 1, 1.6]], stimme(stoff.zier, 0.1), { glanz: 0.4, ao: 0.4, aoR: 2 }); }
  balken(h, [0, mitte - 24, 0, mitte - 28], 3, 28, holz);
  lampe(h, nr, 0, -114 - 14 * t, 'licht', 1.1, 96, 0.55);
  for (const q of [-1, 1]) {
    tuer(h, { x: q * 82, y: 2, w: 12, h: 40, art: 'rund', stoff, seed: 30 + q });
    lampe(h, nr, q * 83, -66 - 9 * t, q < 0 ? 'licht2' : 'licht3', 0.95, 78, 0.5);
    if (nr >= 3) giebel(h, nr, { x: q * 96, y: seite - 2, halb: 20, hoch: 28 + 4 * t, seed: 34 + q, fenster: true });
  }
  kiste(h, 58, 4, 24, 20, 40);
  kiste(h, 60, -16, 18, 15, 41);
  fass(h, -60, 4, 22, 27, 42);
  fass(h, 124, 4, 21, 26, 43);
  sack(h, -122, 4, 21, 22, 44, 0.2);
  leiter(h, [-118, 4, -108, seite + 6], 7, 45, EICHE_ALT);
  abschluss(h, nr, { first: [0, mitte - 84 - 8 * t], kristall: [-148, 2, 18], gras: [-146, 146], seed: 96 });
  return h;
}

/** Heilige Quelle: gefasstes Becken mit Steinbogen, darüber das Hochkreuz. */
function quelle(h: Haus, nr: Nr, x: number, licht: RGB): void {
  const { stoff } = ART[nr];
  hochkreuz(h, nr, x, -26, 84 + nr * 5);
  wand(h, { x0: x - 34, x1: x + 34, oben: -34, unten: 4, stoff, seed: 60, dicht: 0.95 });
  h.form(kurve([[x - 28, -32], [x, -38], [x + 28, -32], [x, -27]], true, 8), { f: (a, b) => stimme({ g: [0.2, 0.42, 0.44], d: [0.07, 0.17, 0.2], h: [0.6, 0.84, 0.8] }, (fbm(a / 6, b / 2, 2, 4) - 0.4) * 2), rund: 2, glanz: 0.8, ao: 0.3, aoR: 2 }).leuchte([licht[0] * 0.75, licht[1] * 0.75, licht[2] * 0.75]);
  h.form(oeffnung(x, 0, 13, 20, 'rund'), { f: [0.08, 0.14, 0.16], rund: 2, lk: 0.5, ao: 0.5, aoR: 4 }).leuchte([licht[0] * 0.3, licht[1] * 0.3, licht[2] * 0.3]);
  for (const u of [-3, 0, 3]) h.strich([[x + u, -28, 0.8], [x + u * 1.4, -8, 1], [x + u * 1.7, 2, 1.3]], [0.7, 0.88, 0.92], { glanz: 0.6, a: 0.85 });
  h.licht(x, -36, 60 + nr * 3, 0.5 + nr * 0.05, 'brunnen', licht);
  for (const [i, u] of [-24, 23].entries()) { h.strich([[x + u, -35, 2], [x + u + 0.4, -39, 1.8]], [0.95, 0.9, 0.78]); h.form(glied([[x + u, -40, 1.3], [x + u, -46, 0.4]]), { f: [1, 0.8, 0.4], ao: 0 }).leuchte([1, 0.62 + i * 0.05, 0.2]); }
}

export function heilplatz(nr: Nr): Haus {
  const t = anteil(nr), traufe = -82 - 8 * t, h = new Haus(292, 216), { stoff, holz } = ART[nr], licht: RGB = nr === 5 ? KRISTALLLICHT : [0.3, 0.62, 0.55], x = -84;
  // Kapelle: Giebel mit hohem Fenster, dahinter das Schiff
  wand(h, { x0: -60, x1: -8, oben: traufe + 14, unten: 4, stoff, seed: 10, dicht: 0.9 });
  traufdach(h, nr, { x0: -70, x1: -6, traufe: traufe + 15, first: traufe - 26 - 6 * t, seed: 12, ein: 2, ueber: 6 });
  wand(h, { x0: x - 42, x1: x + 42, oben: traufe, unten: 4, stoff, seed: 14, dicht: 0.9 });
  giebel(h, nr, { x, y: traufe + 1, halb: 42, hoch: 60 + 10 * t, seed: 15, stein: true, ueber: 7 });
  masswerk(h, nr, x, -46, 13, 58 + 8 * t, 1.1);
  tuer(h, { x: x - 1, y: 2, w: 12, h: 38, art: 'spitz', stoff, seed: 16 });
  if (nr > 2) for (const q of [-1, 1]) strebe(h, stoff, x + q * 44, traufe + 6, 4, 6, 17 + q, 24 + 6 * t);
  // Glockenstuhl
  for (const q of [-1, 1]) balken(h, [-34 + q * 9, traufe - 20, -34 + q * 9, traufe - 48 - 6 * t], 2.2, 20 + q, holz);
  h.form(kurve([[-41, traufe - 28 - 6 * t, 1], [-38, traufe - 38 - 6 * t], [-34, traufe - 42 - 6 * t], [-30, traufe - 38 - 6 * t], [-27, traufe - 28 - 6 * t, 1]], true, 5), { f: stimme(GOLD, -0.1), rund: 5, glanz: 0.6, ao: 0.6, aoR: 4 });
  giebel(h, nr, { x: -34, y: traufe - 46 - 6 * t, halb: 12, hoch: 13, seed: 24, ueber: 4 });
  for (const y of [-34]) masswerk(h, nr, -26, y, 6, 26, 1);
  lampe(h, nr, -20, -66 - 9 * t, 'licht2', 0.95, 76, 0.5);
  quelle(h, nr, 36, licht);
  // Kräutergarten der Heiler
  for (const [i, X] of [84, 95, 106, 117, 128].entries()) kraut(h, X, -13, 19 + nr + (i % 2) * 7, 70 + i, i % 2 ? LAUB : GRUEN, ([[0.6, 0.4, 0.86], [0.96, 0.86, 0.5], [0.94, 0.66, 0.76], [0.92, 0.92, 0.86], stimme(HEIDE, 0.4)] as RGB[])[i]);
  beet(h, 78, 134, 3, 14, 74, HOLZ_FRISCH);
  laternenpfahl(h, nr, 118, -61 - 8 * t, 'licht', 1);
  eimer(h, -6, 4, 14, 76, [0.3, 0.6, 0.6]);
  abschluss(h, nr, { kristall: [72, 3, 18], gras: [-138, 138], seed: 84 });
  h.form(glied([[-6, 4, 2.4], [8, 2, 3], [30, 3, 2.4]]), { f: stimme(stoff.mauer, 0), rund: 2, ao: 0.4, aoR: 3 });
  return h;
}
