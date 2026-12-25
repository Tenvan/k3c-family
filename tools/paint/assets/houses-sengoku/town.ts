// Versorgung in Sengoku: Schenke, Reisspeicher, Badehaus der Heiler und Baumgarten (Baumschule) in fünf Stufen.
import { fbm, kurve, type RGB } from '../../core';
import { HOLZ_FRISCH, KRISTALLLICHT, stimme } from '../shared/build/materials';
import { eimer, holzstoss, sack } from '../houses/goods';
import { beet, kraut, topf } from '../houses/plants';
import { Haus } from '../houses/sheet';
import { balken, leiter } from '../houses/timber';
import { GRUEN } from '../houses/tones';
import { baum, beschlag, lampion, reisballen, rohr, sakefass, steinlampe } from './goods';
import { abschluss, haus, rautenwand, schild, schirm } from './home';
import { dach, fachwand, giebel, papier, schiebetuer, vorhang } from './parts';
import { anteil, ART, FELS, INDIGO, KIEFERNGRUEN, ZEDER, ZINNOBER, type Nr } from './stuffs';

export function taverne(nr: Nr): Haus {
  const t = anteil(nr), vor = -76 - 6 * t, oben = -126 - 16 * t, h = new Haus(300, 230);
  // Küche rechts mit Rauchabzug
  haus(h, nr, { x: 88, w: 30, traufe: vor - 16, h: 32 + 4 * t, seed: 40, n: 3, first: 18, ueber: 17, unten: 2, bretter: 30 });
  fachwand(h, nr, { x0: 70, x1: 94, oben: -150 - 18 * t, unten: vor - 40, n: 3, seed: 43, dick: 1.8 });
  dach(h, nr, { x: 82, y: -148 - 18 * t, h: 14, first: 10, traufe: 21, wand: 12, seed: 44, ecke: 5 });
  h.merke('rauch', 82, -172 - 22 * t);
  papier(h, nr, 92, -34, 11, 22);
  // Gaststube mit Obergeschoss und Balkon
  fachwand(h, nr, { x0: -106, x1: 42, oben, unten: vor - 18, n: 5, seed: 10 });
  for (let i = 0; i < 5; i++) papier(h, nr, -91 + i * 29.6, vor - 26, 10, vor - 40 - oben > 24 ? 22 : 18, 1.1);
  for (const y of [vor - 18, vor - 29]) balken(h, [-114, y, 50, y], 1.7, 11 - y, ART[nr].holz);
  for (let i = 0; i <= 10; i++) balken(h, [-114 + i * 16.4, vor - 14, -114 + i * 16.4, vor - 31], 1.3, 14 + i, ART[nr].holz);
  dach(h, nr, { x: -32, y: oben + 3, h: 44 + 8 * t, first: 58, traufe: 98, wand: 74, seed: 15 });
  if (nr >= 3) giebel(h, -32, oben - 3, 34, 32 + 6 * t, nr, 16, nr > 3);
  fachwand(h, nr, { x0: -116, x1: 52, oben: vor, unten: -8, n: 5, seed: 17, bretter: 18 });
  schiebetuer(h, nr, -80, -20, -9, vor * -1 - 14, 3, 1);
  papier(h, nr, 16, -28, 20, 30);
  papier(h, nr, -98, -28, 11, 30);
  dach(h, nr, { x: -32, y: vor + 4, h: 20, first: 86, traufe: 106, wand: 84, seed: 18, ecke: 7 });
  vorhang(h, -80, -20, vor + 12, 20, 19, INDIGO);
  h.form([[-120, 3], [-120, -8], [56, -8], [56, 3]], { f: (X, Y) => stimme(ART[nr].holz, (fbm(X / 12, Y / 2, 2, 7) - 0.5) + 0.1), rund: 2, ao: 0.6, aoR: 4 });
  for (const x of [-124, -92, -8]) lampion(h, x, vor + 27, x === -8 ? 'licht' : undefined, 1.15, x === -8 ? 74 : 46, x === -8 ? 0.5 : 0.24);
  if (nr >= 3) lampion(h, 45, vor + 25, 'licht2', 1.15, 62, 0.45);
  // Bank mit rotem Tuch unter dem Schirm, Fässer
  schirm(h, 20, 3, 34, 58 + nr, nr > 3 ? INDIGO : ZINNOBER);
  h.form([[-6, -10], [-4, -17], [42, -17], [44, -10]], { f: stimme(ZINNOBER, 0.2), rund: 2, ao: 0.6, aoR: 4 });
  for (const x of [0, 38]) balken(h, [x, 3, x, -11], 2, 30 + x, ZEDER);
  for (const [x, y, w] of [[106, 4, 14], [134, 4, 13], [120, -20, 13]] as const) sakefass(h, x, y, w, 25, 31 + x);
  schild(h, nr, 60, vor + 8, 8, 30, [[-0.8, -0.8, 0.8, -0.8], [-0.7, -0.8, -0.7, 0.8], [0.7, -0.8, 0.7, 0.8], [-0.7, 0, 0.7, 0], [-0.7, 0.8, 0.7, 0.8]]);
  abschluss(h, nr, { first: [-32, oben - 39 - 8 * t, 58], kristall: [-138, 2, 20], gras: [-134, 140], seed: 52 });
  return h;
}

export function lager(nr: Nr): Haus {
  const t = anteil(nr), mitte = -122 - 16 * t, seite = -78 - 10 * t, h = new Haus(312, 236), z = beschlag(nr);
  for (const q of [-1, 1]) {
    haus(h, nr, { x: q * 90, w: 38, traufe: seite, h: 38 + 6 * t, seed: 10 + q, n: 2, first: 22, ueber: 20, unten: 2, bretter: 0 });
    rautenwand(h, q * 90 - 37, q * 90 + 37, -30, 2, 12 + q);
    papier(h, nr, q * 104, seite + 34, 8, 12);
  }
  haus(h, nr, { x: 0, w: 46, traufe: mitte, h: 48 + 8 * t, seed: 14, n: 2, first: 26, ueber: 26, unten: 2, bretter: 0 });
  giebel(h, 0, mitte - 2, 28, 34 + 6 * t, nr, 17);
  rautenwand(h, -45, 45, -40, 2, 18);
  // Dicke Speichertüren mit Beschlag, eine Hälfte offen
  h.form([[-24, 2], [-24, -84], [24, -84], [24, 2]], { f: [0.14, 0.09, 0.06], rund: 3, lk: 0.6, ao: 0.7, aoR: 6 }).leuchte((x, y) => { const v = 0.7 * Math.exp(-((x / 20) ** 2) - ((y + 34) / 38) ** 2); return [v, v * 0.62, v * 0.28]; });
  reisballen(h, 0, 1, 3, 3, 7.4, 22);
  for (const q of [-1, 1]) { h.form([[q * 24, 3], [q * 24, -86], [q * 41, -82], [q * 41, 4]], { f: (X, Y) => stimme(ART[nr].holz, (fbm(X / 3, Y / 20, 2, q + 4) - 0.5) + 0.2), rund: 3, ao: 0.6, aoR: 5 }); for (const y of [-14, -44, -74]) h.strich([[q * 25, y, 1.7], [q * 40, y + 1, 1.7]], stimme(z, 0.2), { glanz: 0.5, ao: 0.4, aoR: 2 }); }
  for (const q of [-1, 1]) schiebetuer(h, nr, q * 80 - 13, q * 80 + 13, 1, 44, 2, q > 0 ? 0 : 1);
  lampion(h, 0, mitte + 18, 'licht', 1.2, 96, 0.4);
  lampion(h, -84, seite + 16, 'licht2', 1, 80, 0.45);
  lampion(h, 82, seite + 16, 'licht3', 1, 80, 0.45);
  reisballen(h, 62, 4, 3, 2, 8.4, 23);
  reisballen(h, -124, 4, 2, 2, 8.4, 24);
  sack(h, -58, 4, 20, 22, 25, 0.2);
  leiter(h, [122, 4, 112, seite + 12], 7, 26, ZEDER);
  abschluss(h, nr, { first: [0, mitte - 43 - 8 * t, 26], fahne: [140, 110], kristall: [-142, 2, 18], gras: [-140, 142], seed: 96 });
  return h;
}

/** Kalebasse, das Zeichen der Heiler. */
function kalebasse(h: Haus, x: number, y: number, r: number, nr: Nr): void {
  const t = nr > 2 ? ART[nr].stoff.zier : { g: [0.72, 0.5, 0.26], d: [0.42, 0.27, 0.13], h: [0.9, 0.72, 0.46] } as const;
  h.form(kurve([[x, y + r * 1.4], [x - r, y + r * 0.6], [x - r * 0.5, y - r * 0.2], [x - r * 0.6, y - r * 0.8], [x - r * 0.1, y - r * 1.5, 1], [x + r * 0.1, y - r * 1.5, 1], [x + r * 0.6, y - r * 0.8], [x + r * 0.5, y - r * 0.2], [x + r, y + r * 0.6]], true, 6), { f: stimme({ g: [...t.g], d: [...t.d], h: [...t.h] }, 0.2), rund: r * 0.7, glanz: 0.5, ao: 0.6, aoR: 4 });
  h.strich([[x - r * 0.5, y - r * 0.24, 1.2], [x + r * 0.5, y - r * 0.24, 1.2]], stimme(ZINNOBER, 0.3));
}

/** Dampfendes Becken aus Findlingen, in das Wasser aus einem Bambusrohr läuft. */
function quelle(h: Haus, x: number, nr: Nr, licht: RGB): void {
  h.form(kurve([[x - 30, -28], [x, -36], [x + 30, -28], [x, -22]], true, 8), { f: (a, b) => stimme({ g: [0.2, 0.42, 0.42], d: [0.07, 0.17, 0.2], h: [0.6, 0.84, 0.8] }, (fbm(a / 6, b / 2, 2, 4) - 0.4) * 2), rund: 2, glanz: 0.8, ao: 0.3, aoR: 2 }).leuchte([licht[0] * 0.75, licht[1] * 0.75, licht[2] * 0.75]);
  h.licht(x, -36, 56 + nr * 3, 0.5 + nr * 0.05, 'brunnen', licht);
  for (const [i, [u, w, g]] of ([[-30, 13, 28], [-9, 13, 23], [12, 12, 24], [31, 13, 30]] as const).entries()) h.form(kurve([[x + u - w, 4, 1], [x + u - w * 0.9, -g * 0.6], [x + u - w * 0.2, -g], [x + u + w * 0.7, -g * 0.8], [x + u + w, 4, 1]], true, 6), { f: (X, Y) => stimme(FELS, (fbm(X / 6, Y / 5, 3, i + 3) - 0.5) * 1.8), rund: 9, ao: 0.6, aoR: 5 });
  rohr(h, x + 44, 3, x + 44, -56, 2.8, 60);
  rohr(h, x + 47, -52, x + 17, -44, 2.4, 61);
  h.strich([[x + 17, -43, 1.1], [x + 15, -31, 1.5]], [0.72, 0.9, 0.92], { glanz: 0.6 });
}

export function heilplatz(nr: Nr): Haus {
  const t = anteil(nr), traufe = -90 - 10 * t, hoch = 52 + 10 * t, h = new Haus(292, 216), licht: RGB = nr === 5 ? KRISTALLLICHT : [0.3, 0.62, 0.55], x = 32;
  baum(h, 112, 2, 112 + nr * 6, 70, 'kirsche', -0.2);
  haus(h, nr, { x: -70, w: 52, traufe, h: hoch, seed: 10, n: 4, fuss: 12, first: 34, ueber: 22 });
  giebel(h, -70, traufe - 3, 34, 36 + 6 * t, nr, 13, nr > 2);
  kalebasse(h, -70, traufe - 14 - 3 * t, 5.6, nr);
  schiebetuer(h, nr, -96, -44, -13, 56, 3, 1);
  vorhang(h, -96, -44, traufe + 9, 18, 14, KIEFERNGRUEN);
  // Schutzdach über der Quelle
  for (const q of [-1, 1]) balken(h, [x + q * 36, 3, x + q * 34, -92 - nr * 3], 2.6, 20 + q, ART[nr].holz);
  quelle(h, x, nr, licht);
  dach(h, nr, { x, y: -88 - nr * 3, h: 26 + 5 * t, first: 20, traufe: 52, wand: 36, seed: 23, ecke: 8 });
  for (const [i, X] of [86, 97, 108, 119].entries()) kraut(h, X, -13, 20 + nr + (i % 2) * 6, 70 + i, i % 2 ? KIEFERNGRUEN : GRUEN, i % 2 ? [0.52, 0.42, 0.86] : [0.94, 0.7, 0.76]);
  beet(h, 80, 128, 3, 14, 74, ZEDER);
  steinlampe(h, 138, 4, 44, 75);
  balken(h, [132, 3, 132, -82 - nr * 2], 2, 79, ART[nr].holz);
  balken(h, [134, -80 - nr * 2, 114, -80 - nr * 2], 1.7, 80, ART[nr].holz);
  lampion(h, 118, -62 - nr * 2, 'licht', 1, 74, 0.45, [1, 0.66, 0.3]);
  lampion(h, -24, traufe + 20, 'licht2', 1.05, 78, 0.45, [1, 0.66, 0.3]);
  eimer(h, -8, 4, 14, 76, [0.3, 0.6, 0.6]);
  holzstoss(h, -134, 4, 2, 3, 4.6, 77, HOLZ_FRISCH);
  abschluss(h, nr, { first: [-70, traufe - hoch + 5, 34], kristall: [70, 3, 18], gras: [-136, 138], seed: 84 });
  return h;
}

/** Bäumchen in der Schale: Kiefer oder Kirsche. */
function schale(h: Haus, x: number, y: number, hoch: number, seed: number, art: 'kiefer' | 'kirsche'): void {
  baum(h, x, y - 6, hoch, seed, art, seed % 2 ? 0.2 : -0.2);
  h.form(kurve([[x - 9, y, 1], [x - 12, y - 8, 1], [x + 12, y - 8, 1], [x + 9, y, 1]], true, 3), { f: stimme(seed % 2 ? INDIGO : ZINNOBER, 0), rund: 4, glanz: 0.4, ao: 0.6, aoR: 4 });
}

export function farm(nr: Nr): Haus {
  const t = anteil(nr), traufe = -62 - 8 * t, h = new Haus(250, 170);
  haus(h, nr, { x: -80, w: 27, traufe, h: 36 + 8 * t, seed: 10, n: 3, first: 14, ueber: 16, unten: 2, bretter: 14 });
  schiebetuer(h, nr, -96, -66, 1, 44, 2, 0);
  // Setzlinge auf Moos, hinten Bambuszaun
  for (let i = 0; i < 17; i++) rohr(h, -28 + i * 8.4, 3, -28 + i * 8.4, -31 - (i % 2) * 4, 2, 30 + i);
  rohr(h, -32, -22, 112, -23, 1.8, 48);
  for (const [i, x] of [16, 52, 88].entries()) baum(h, x, 1, 56 + nr * 9 + (i % 2) * 12, 50 + i, i % 2 ? 'kiefer' : 'kirsche', i % 2 ? -0.14 : 0.12);
  // Regal mit Bonsai
  balken(h, [-50, -30, -4, -30], 2.2, 55, ZEDER);
  for (const x of [-46, -8]) balken(h, [x, 3, x, -30], 1.8, 56 + x, ZEDER);
  schale(h, -38, -32, 24 + nr, 61, 'kiefer');
  schale(h, -14, -32, 21 + nr, 62, 'kirsche');
  for (const [i, x] of [-36, -18].entries()) { topf(h, x, 3, 11, 63 + i); kraut(h, x, -7, 13 + nr, 65 + i, KIEFERNGRUEN); }
  h.form(kurve([[-2, 5, 1], [10, -5], [52, -7], [96, -5], [114, 5, 1]], true, 6), { f: (X, Y) => stimme(GRUEN, (fbm(X / 6, Y / 3, 2, 8) - 0.5) * 1.8 - 0.1), rund: 5, ao: 0.4, aoR: 4 });
  lampion(h, -26, -52 - 4 * t, 'licht', 0.95, 64, 0.45);
  balken(h, [-50, -30, -50, -66 - 4 * t], 1.7, 70, ZEDER);
  balken(h, [-52, -65 - 4 * t, -22, -65 - 4 * t], 1.5, 71, ZEDER);
  if (nr >= 2) { balken(h, [114, 3, 114, -56 - nr], 1.8, 72, ART[nr].holz); balken(h, [116, -54 - nr, 100, -54 - nr], 1.5, 73, ART[nr].holz); lampion(h, 104, -40 - nr * 0.6, 'licht2', 0.9, 60, 0.42); }
  if (nr >= 3) steinlampe(h, 70, 4, 34 + nr * 2, 74);
  abschluss(h, nr, { first: [-80, traufe - 31 - 8 * t, 14], kristall: [34, 2, 14], gras: [-112, 116], seed: 75 });
  return h;
}
