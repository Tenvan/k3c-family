// Handwerk in Sengoku: Zimmerei, Bogenbauer und Schwertschmiede in fünf Stufen; Merkpunkte wie die Häuser des Waldes.
import { glied, kurve, reihe, zufall } from '../../core';
import { FEUER } from '../shared/build/flames';
import { HOLZ_FRISCH, LEINEN, SEIL, stimme } from '../shared/build/materials';
import { eimer, holzstoss, streu } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { glutbett } from '../houses/smithy';
import { balken, stange, stirn } from '../houses/timber';
import { ROT, RUSS, STAHL } from '../houses/tones';
import { amboss, hammer, saege, saegebock, werkbank } from '../houses/tools';
import { bogen, pfeil, schwert } from '../houses/weapons';
import { beschlag, lampion, rohr } from './goods';
import { abschluss, halle, haus, mato, schild } from './home';
import { dach, fachwand, giebel, papier, schiebetuer, vorhang } from './parts';
import { anteil, ART, BAMBUS, INDIGO, ZEDER, ZINNOBER, type Nr } from './stuffs';

export function werkstatt(nr: Nr): Haus {
  const t = anteil(nr), traufe = -84 - 12 * t, hoch = 48 + 8 * t, h = new Haus(300, 214);
  haus(h, nr, { x: 88, w: 36, traufe: traufe - 30, h: 34 + 4 * t, seed: 10, n: 3, first: 20, ueber: 17, unten: 2, bretter: 30 });
  papier(h, nr, 88, traufe + 2, 14, 18);
  schiebetuer(h, nr, 66, 110, 0, 50, 2, 1);
  halle(h, nr, { x0: -128, x1: 40, oben: traufe, pfosten: [-126, -72, 38], licht: 0.8, seed: 12 });
  saege(h, [-104, -70, 1.2, 0.8], 14);
  hammer(h, [-112, -36, 0.1, 0.7], 15);
  // Rauchabzug: kleines Dach über dem First
  fachwand(h, nr, { x0: -76, x1: -40, oben: traufe - hoch - 12, unten: traufe - hoch + 8, n: 4, seed: 16, dick: 1.8 });
  dach(h, nr, { x: -58, y: traufe - hoch - 10, h: 16, first: 14, traufe: 27, wand: 18, seed: 17, ecke: 5 });
  dach(h, nr, { x: -44, y: traufe + 3, h: hoch, first: 62, traufe: 104, wand: 84, seed: 18 });
  if (nr >= 2) h.merke('rauch', -58, traufe - 76 - 12 * t);
  if (nr >= 4) giebel(h, -96, traufe - 4, 24, 26, nr, 19);
  lampion(h, -60, traufe + 16, 'licht', 1.1, 92);
  werkbank(h, -40, 0, 66, 40, 80);
  balken(h, [-66, -47, -20, -47], 2.8, 81, HOLZ_FRISCH);
  hammer(h, [-14, -46, 1.36, 0.6], 82);
  saegebock(h, 12, 3, 40, 24, 84);
  stange(h, [[-12, -29, 5.4], [36, -31, 5]], 85, ZEDER);
  stirn(h, -12, -29, 5.2, 86, HOLZ_FRISCH);
  for (const [i, x] of [-138, -132, -125].entries()) balken(h, [x, 4, x + 10, -92 - i * 6], 2.8, 87 + i, i % 2 ? HOLZ_FRISCH : ZEDER);
  schild(h, nr, 58, traufe - 2, 9, 26, [[-0.8, -0.8, 0.8, -0.8], [0, -0.8, 0, 0.8], [-0.8, 0.1, 0.8, 0.1]]);
  if (nr >= 3) { balken(h, [118, -88 - 8 * t, 134, -88 - 8 * t], 1.8, 91, ART[nr].holz); lampion(h, 126, -62 - 6 * t, 'licht2', 1, 64, 0.45); }
  abschluss(h, nr, { first: [-44, traufe - hoch + 2, 62], kristall: [134, 2, 20], gras: [-136, 132], seed: 90 });
  streu(h, -70, 40, 46, 92, HOLZ_FRISCH);
  return h;
}

export function bogner(nr: Nr): Haus {
  const t = anteil(nr), traufe = -86 - 8 * t, hoch = 60 + 14 * t, h = new Haus(262, 224), r = zufall(50), x = -34;
  haus(h, nr, { x, w: 64, traufe, h: hoch, seed: 10, n: 4, fuss: 10, first: 40, ueber: 24 });
  giebel(h, x, traufe - 3, 34, 38 + 8 * t, nr, 13);
  // Offenes Fenster mit Bögen, daneben der Eingang mit Vorhang
  h.form([[-92, -18], [-92, -66], [-42, -66], [-42, -18]], { f: [0.16, 0.1, 0.07], rund: 2, lk: 0.6, ao: 0.6, aoR: 5 }).leuchte([0.24, 0.14, 0.05]);
  for (const y of [-62, -22]) balken(h, [-92, y, -42, y], 1.7, 20 - y, ZEDER);
  for (const [i, f] of [BAMBUS, ZEDER, HOLZ_FRISCH].entries()) bogen(h, [-85 + i * 16, -42, -Math.PI / 2, 30], 22 + i, f, 0.085, 1.2);
  schiebetuer(h, nr, -30, 14, -11, 50, 2, 0);
  vorhang(h, -30, 14, -66, 18, 24, INDIGO);
  lampion(h, x, -58 - 6 * t, 'licht', 1.05, 84);
  // Übungsstand: Zielscheibe vor Sandwall unter einem kleinen Dach
  for (const q of [58, 122]) balken(h, [q, 3, q, -70 - 6 * t], 2.4, 30 + q, ART[nr].holz);
  h.form(kurve([[60, 4, 1], [64, -30], [90, -46], [116, -30], [122, 4, 1]], true, 8), { f: (X, Y) => stimme({ g: [0.62, 0.5, 0.34], d: [0.4, 0.31, 0.22], h: [0.78, 0.66, 0.48] }, Math.sin(X * 0.5 + Y) * 0.3 + (r() - 0.5) * 0.6), rund: 14, ao: 0.5, aoR: 7 });
  mato(h, 90, -34, 17 + nr);
  for (const [i, [a, c]] of ([[84, -40], [96, -30], [90, -26], [99, -42]] as const).entries()) if (i < nr) pfeil(h, [a + 24, c - 4 - i * 2, a, c], 0.8, 40 + i, STAHL, stimme(ROT, 0.3));
  dach(h, nr, { x: 90, y: -68 - 6 * t, h: 20 + 4 * t, first: 20, traufe: 40, wand: 32, seed: 45, ecke: 6 });
  // Köcherkorb und Bambus zum Trocknen
  for (let i = 0; i < 8; i++) { const X = 26 + i * 2.2, n = (r() - 0.5) * 8; h.strich([[X, -24, 0.9], [X + n, -50 - r() * 6, 0.9]], stimme(BAMBUS, 0.4), { ao: 0.3, aoR: 1 }).strich([[X + n * 0.86, -46, 1.9], [X + n * 1.05, -54, 1.3]], stimme(i % 3 ? LEINEN : ROT, 0.3), { ao: 0.4, aoR: 1.2 }); }
  h.form(kurve([[24, 3, 1], [22, -26, 1], [46, -26, 1], [44, 3, 1]], true, 4), { f: (X, Y) => stimme(ZEDER, Math.sin(X * 1.4 + Math.floor(Y / 4)) * 0.5 + 0.2), rund: 7, ao: 0.6, aoR: 4 });
  for (const [i, X] of [-116, -110, -104].entries()) rohr(h, X, 4, X + 12, -84 - i * 7, 2.6, 60 + i);
  abschluss(h, nr, { first: [x, traufe - hoch + 5, 40], kristall: [-112, 2, 20], gras: [-116, 122], seed: 53 });
  return h;
}

/** Esse: Lehmofen mit Feuerloch, darüber ein hölzerner Rauchturm; Glut am selben Merkpunkt wie in der Waldschmiede. */
function esse(h: Haus, nr: Nr): void {
  const x = -99, oben = -170 - 22 * anteil(nr), { fach } = ART[nr];
  fachwand(h, nr, { x0: x - 26, x1: x + 26, oben, unten: -70, n: 3, seed: 20, bretter: 34 });
  for (let i = 0; i < 4; i++) h.strich([[x - 20, oben + 10 + i * 6, 1.3], [x + 20, oben + 10 + i * 6, 1.3]], stimme(ART[nr].holz, -0.8));
  dach(h, nr, { x, y: oben + 2, h: 24, first: 16, traufe: 40, wand: 26, seed: 21, ecke: 7 });
  h.merke('rauch', x, oben - 24);
  h.form(kurve([[x - 42, 3, 1], [x - 41, -42], [x - 30, -78, 1], [x + 30, -78, 1], [x + 41, -42], [x + 42, 3, 1]], true, 7), { f: (X, Y) => stimme(fach, Math.sin(X * 0.31 + Y * 0.12) * 0.15 - 0.5 - Math.max(0, 1 - Math.hypot(X - x, Y + 62) / 26) * 0.9), rund: 20, ao: 0.6, aoR: 8 });
  for (const y of [-74, -8]) h.form(glied([[x - (y < -50 ? 33 : 43), y, 2.6], [x, y + 3, 2.8], [x + (y < -50 ? 33 : 43), y, 2.6]]), { f: stimme(nr > 2 ? ART[nr].stoff.zier : ZEDER, 0.1), rund: 2.2, glanz: ART[nr].stoff.zierGlanz, ao: 0.5, aoR: 3 });
  h.form(kurve([[x - 23, -24, 1], [x - 23, -46], [x, -62], [x + 23, -46], [x + 23, -24, 1]], true, 8), { f: RUSS, rund: 5, lk: 0.5, ao: 0.7, aoR: 7 }).leuchte((X, Y) => reihe(FEUER, 0.1 + 0.36 * Math.max(0, 1 - Math.hypot(X - x, Y + 26) / 40)), 0.5);
  glutbett(h, x, -26, 44, 17, 9);
  // Strohseil mit Papierstreifen: Die Schmiede gilt als heiliger Ort
  h.form(glied([[x - 32, -68, 2.6], [x, -62, 3], [x + 32, -68, 2.6]]), { f: (X) => stimme(LEINEN, Math.sin(X * 1.3) * 0.6 - 0.3), rund: 2.2, ao: 0.5, aoR: 3 });
  for (const u of [-18, 0, 18]) h.strich([[x + u, -62, 1.8], [x + u + 3, -57, 1.8], [x + u, -52, 1.8]], LEINEN.h, { ao: 0.3, aoR: 1.4 });
  h.licht(x, -38, 128, 1.45, 'glut', [1, 0.46, 0.16]);
}

export function schmiede(nr: Nr): Haus {
  const t = anteil(nr), traufe = -90 - 10 * t, hoch = 46 + 10 * t, h = new Haus(304, 226);
  halle(h, nr, { x0: -54, x1: 126, oben: traufe, pfosten: [-50, 66, 122], licht: 0.85, seed: 12 });
  for (const y of [traufe + 26, traufe + 40]) balken(h, [-34, y, 30, y], 1.6, 13 - y, ZEDER);
  for (const [i, x] of [-26, -8, 10, 26].entries()) if (i < 2 + nr / 2) schwert(h, [x, traufe + 18, Math.PI + 0.12, 0.72], 13 + i, beschlag(nr));
  esse(h, nr);
  dach(h, nr, { x: 38, y: traufe + 3, h: hoch, first: 66, traufe: 108, wand: 90, seed: 18 });
  if (nr >= 3) giebel(h, 38, traufe - 3, 32, hoch * 0.7, nr, 19, nr > 3);
  // Kastengebläse mit Schubstange
  h.form([[-52, 3], [-52, -22], [-14, -22], [-14, 3]], { f: (X, Y) => stimme(ZEDER, Math.sin(Y * 0.9) * 0.3 + (X % 9 < 1 ? -0.5 : 0.1)), rund: 2.4, ao: 0.6, aoR: 4 });
  balken(h, [-14, -11, 4, -11], 1.6, 23, HOLZ_FRISCH);
  amboss(h, 34, 2, 1.1, 51, STAHL);
  h.strich([[25, -43.4, 1.7], [44, -43.6, 1.5], [60, -44, 0.6]], [0.5, 0.2, 0.1], { ao: 0 });
  h.waehle([[25, -45], [60, -45], [60, -42], [25, -42]]).leuchte((x) => reihe(FEUER, 0.42 + 0.5 * Math.max(0, 1 - Math.abs(x - 50) / 22)), 0.8);
  werkbank(h, 98, 0, 42, 34, 50);
  h.strich([[80, -40, 1.7], [98, -41.5, 1.5], [114, -40, 0.5]], stimme(STAHL, 0.4), { ao: 0.5, aoR: 2, glanz: 0.7 });
  hammer(h, [16, 1, -0.32, 0.72], 52);
  eimer(h, 68, 4, 17, 54, [0.1, 0.16, 0.2]);
  h.licht(46, -46, 74, 0.75, undefined, [1, 0.5, 0.2]);
  if (nr >= 2) lampion(h, 114, traufe + 18, 'licht', 1.05, 78);
  holzstoss(h, 136, 4, 3, 3, 5, 56, ZEDER);
  abschluss(h, nr, { first: [38, traufe - hoch + 5, 66], kristall: [-138, 2, 20], gras: [-138, 140], seed: 58 });
  for (const q of [0, 1]) h.strich([[60 + q * 6, traufe + 8, 0.7], [60 + q * 6, traufe + 24, 0.7]], SEIL);
  h.form([[56, traufe + 24], [56, traufe + 40], [70, traufe + 40], [70, traufe + 24]], { f: stimme(ZINNOBER, 0), rund: 2, ao: 0.5, aoR: 3 });
  return h;
}
