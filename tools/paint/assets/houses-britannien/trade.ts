// Handwerk in Britannien: Stellmacherei, Langbogenbauer und Hufschmiede in fünf Stufen; Merkpunkte wie die Häuser des Waldes.
import { glied, kurve, reihe, zufall } from '../../core';
import { FEUER } from '../shared/build/flames';
import { wand } from '../shared/build/masonry';
import { EISEN, HOLZ_FRISCH, LEINEN, STROH, stimme } from '../shared/build/materials';
import { oeffnung, tuer } from '../shared/build/openings';
import { eimer, fass, holzstoss, streu } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { glutbett } from '../houses/smithy';
import { balken, stange, stirn } from '../houses/timber';
import { LEDER, ROT, RUSS, STAHL } from '../houses/tones';
import { amboss, axt, hammer, saege, saegebock, werkbank } from '../houses/tools';
import { bogen, pfeil, schwert, zielscheibe } from '../houses/weapons';
import { abschluss, halle, haus, lampe, zunftschild } from './home';
import { giebel, kreuzfenster, schornstein, traufdach } from './parts';
import { anteil, ART, EICHE, EICHE_ALT, type Nr } from './stuffs';

/** Wagenrad mit zehn Speichen und Eisenreif, leicht angelehnt. */
export function wagenrad(h: Haus, x: number, y: number, r: number, seed: number): void {
  const ring = (q: number, d: number) => glied(Array.from({ length: 25 }, (_v, i): [number, number, number] => [x + Math.cos(i * 0.2618) * q * 0.94, y + Math.sin(i * 0.2618) * q, d]), 3);
  for (let i = 0; i < 10; i++) { const w = i * 0.6283 + seed; stange(h, [[x + Math.cos(w) * 3, y + Math.sin(w) * 3, 1.9], [x + Math.cos(w) * (r - 3) * 0.94, y + Math.sin(w) * (r - 3), 1.4]], seed + i, HOLZ_FRISCH); }
  h.form(ring(r - 3, 2.8), { f: (X, Y) => stimme(EICHE_ALT, Math.sin(Math.atan2(Y - y, X - x) * 6) * 0.4), rund: 2.2, ao: 0.6, aoR: 4 }).form(ring(r, 1.1), { f: stimme(EISEN, 0.1), rund: 1, glanz: 0.5, ao: 0.4, aoR: 2 });
  stirn(h, x, y, r * 0.2, seed, EICHE_ALT);
}

export function werkstatt(nr: Nr): Haus {
  const t = anteil(nr), traufe = -84 - 12 * t, hoch = 48 + 8 * t, h = new Haus(300, 214), { holz } = ART[nr];
  haus(h, nr, { x: 92, w: 38, traufe: traufe - 16, h: 52 + 6 * t, seed: 10, n: 4, sockel: 40, muster: '.vv.', giebel: true, vor: 3 });
  tuer(h, { x: 80, y: 2, w: 10, h: 36, art: 'rund', stoff: ART[nr].stoff, seed: 11 });
  kreuzfenster(h, nr, 92, traufe + 22, 12, 18);
  halle(h, nr, { x0: -130, x1: 52, oben: traufe, pfosten: [-128, -38, 50], licht: 0.85, seed: 12 });
  saege(h, [-104, -70, 1.2, 0.8], 14);
  for (const [i, x] of [-22, -6, 10].entries()) (i % 2 ? axt : hammer)(h, [x, -60, 0.1, 0.62], 15 + i);
  if (nr > 1) { schornstein(h, nr, -58, -148 - 20 * t, traufe - 10, 9, 20, 2); h.merke('rauch', -58, -160 - 20 * t); }
  traufdach(h, nr, { x0: -134, x1: 54, traufe: traufe + 2, first: traufe - hoch, seed: 18, ein: 12, ueber: 9 });
  if (nr >= 3) giebel(h, nr, { x: -104, y: traufe - 2, halb: 22, hoch: 34, seed: 19, fenster: true });
  lampe(h, nr, -60, traufe + 16, 'licht', 1.05, 92);
  werkbank(h, -30, 0, 66, 38, 80);
  balken(h, [-56, -45, -12, -45], 2.6, 81, HOLZ_FRISCH);
  hammer(h, [-4, -44, 1.36, 0.6], 82);
  saegebock(h, 20, 3, 40, 24, 84);
  stange(h, [[-4, -29, 5], [44, -31, 4.6]], 85, HOLZ_FRISCH);
  wagenrad(h, -104, -21, 23, 3);
  if (nr > 1) wagenrad(h, 124, -17, 19, 5);
  for (const [i, x] of [-142, -136].entries()) balken(h, [x, 4, x + 9, -92 - i * 8], 2.6, 87 + i, i % 2 ? HOLZ_FRISCH : holz);
  if (nr >= 3) lampe(h, nr, 122, -59 - 5 * (nr - 3), 'licht2', 0.95, 64, 0.5);
  if (nr >= 3) balken(h, [106, -75 - 5 * (nr - 3), 126, -75 - 5 * (nr - 3)], 1.8, 91, holz);
  abschluss(h, nr, { first: [92, traufe - 74 - 6 * t], kristall: [140, 2, 20], gras: [-138, 136], seed: 90 });
  streu(h, -80, 50, 50, 92, HOLZ_FRISCH);
  return h;
}

export function bogner(nr: Nr): Haus {
  const t = anteil(nr), traufe = -84 - 8 * t, h = new Haus(262, 224), r = zufall(50), x = -48, { holz, stoff } = ART[nr];
  // Anbau rechts mit Schleppdach, darunter die Stäbe aus Eibe
  halle(h, nr, { x0: 12, x1: 74, oben: -62 - 5 * t, pfosten: [72], licht: 0.7, seed: 8 });
  for (let i = 0; i < 9; i++) stange(h, [[22 + i * 5, 2, 1.3], [24 + i * 5 + (r() - 0.5) * 6, -52 - r() * 4, 1]], 30 + i, i % 3 ? HOLZ_FRISCH : EICHE_ALT);
  traufdach(h, nr, { x0: 8, x1: 76, traufe: -62 - 5 * t, first: -92 - 8 * t, seed: 9, ein: 4, ueber: 7 });
  haus(h, nr, { x, w: 58, traufe, h: 74 + 10 * t, seed: 10, n: 5, sockel: 30, muster: 'v...v', giebel: true, vor: 4 });
  tuer(h, { x: -14, y: 2, w: 12, h: 42, art: nr > 3 ? 'spitz' : 'rund', stoff, seed: 12 });
  // Offener Laden mit Bögen
  h.form([[-94, -28], [-94, -70], [-38, -70], [-38, -28]], { f: [0.16, 0.1, 0.07], rund: 2, lk: 0.6, ao: 0.6, aoR: 5 }).leuchte([0.5, 0.31, 0.12]);
  for (const [i, f] of [HOLZ_FRISCH, EICHE_ALT, HOLZ_FRISCH, ROT].entries()) if (i < 2 + nr / 2) bogen(h, [-84 + i * 12, -47, -Math.PI / 2, 19], 22 + i, f, 0.09, 0.8);
  for (const y of [-72, -27]) balken(h, [-98, y, -34, y], 2, 20 - y, holz);
  h.form([[-98, -27], [-34, -27], [-31, -20], [-101, -20]], { f: stimme(EICHE_ALT, 0.2), rund: 2, ao: 0.6, aoR: 5 });
  h.form(kurve([[-100, -73, 1], [-32, -73, 1], [-28, -62, 1], [-39, -60], [-50, -62], [-61, -60], [-72, -62], [-83, -60], [-94, -62], [-104, -62, 1]], true, 4), { f: (X) => stimme(Math.floor((X + 200) / 11) % 2 ? LEINEN : ROT, 0.1), rund: 3, ao: 0.6, aoR: 5 }).neige(0, -0.3);
  lampe(h, nr, -32, -60 - 6 * t, 'licht', 1, 84);
  zunftschild(h, nr, 28, traufe - 6, 12, 8, () => { bogen(h, [25, traufe - 6, -Math.PI / 2, 8], 40, HOLZ_FRISCH, 0.14, 0.7); pfeil(h, [20, traufe - 6, 36, traufe - 6], 0.7, 41); });
  for (const q of [86, 116]) balken(h, [101 + (q - 101) * 0.5, -52, q, 4], 2, 60 + q, EICHE_ALT);
  zielscheibe(h, 101, -36, 20 + nr * 0.8, 44, Math.min(5, nr + 1), STROH);
  for (let i = 0; i < 7; i++) pfeil(h, [-111 + i * 2.6, -8, -112 + i * 3.2 + (r() - 0.5) * 3, -40 - r() * 5], 0.7, 70 + i, STAHL, i % 2 ? LEINEN.h : stimme(ROT, 0.3));
  fass(h, -104, 4, 22, 26, 71);
  abschluss(h, nr, { first: [x, traufe - 92 - 10 * t], kristall: [74, 3, 18], gras: [-120, 122], seed: 53 });
  return h;
}

/** Esse: breiter Kamin aus Bruchstein mit Feuerbogen; Glut am selben Merkpunkt wie in der Waldschmiede. */
function esse(h: Haus, nr: Nr): void {
  const x = -99, oben = -170 - 24 * anteil(nr), { stoff } = ART[nr];
  wand(h, { x0: x - 17, x1: x + 17, oben, unten: -88, stoff, seed: 21, dicht: 0.9 });
  h.form([[x - 21, oben + 4], [x - 21, oben - 3], [x + 21, oben - 3], [x + 21, oben + 4]], { f: stimme(stoff.mauer, 0.5), rund: 2, ao: 0.6, aoR: 4 });
  wand(h, { x0: x - 42, x1: x + 42, oben: -74, unten: 4, stoff, seed: 22, dicht: 0.95 });
  h.form([[x - 45, -72], [x - 19, -96], [x + 19, -96], [x + 45, -72]], { f: stimme(stoff.mauer, 0.1), rund: 5, ao: 0.6, aoR: 5 }).neige(0, -0.35);
  balken(h, [x - 38, -64, x + 38, -64], 4, 23, ART[nr].holz);
  h.form(oeffnung(x, -20, 26, 40, 'rund'), { f: RUSS, rund: 5, lk: 0.5, ao: 0.7, aoR: 7 }).leuchte((X, Y) => reihe(FEUER, 0.1 + 0.36 * Math.max(0, 1 - Math.hypot(X - x, Y + 26) / 40)), 0.5);
  glutbett(h, x, -23, 46, 18, 9);
  h.merke('rauch', x, oben - 14);
  h.licht(x, -38, 128, 1.45, 'glut', [1, 0.46, 0.16]);
}

/** Hufeisen als Zunftzeichen. */
const hufeisen = (h: Haus, x: number, y: number, r: number): void => void h.form(glied([[x - r * 0.7, y + r, 1.8], [x - r, y, 2.4], [x - r * 0.6, y - r * 0.8, 2.6], [x, y - r * 1.1, 2.8], [x + r * 0.6, y - r * 0.8, 2.6], [x + r, y, 2.4], [x + r * 0.7, y + r, 1.8]], 5), { f: stimme(STAHL, 0.3), rund: 1.6, glanz: 0.6, ao: 0.5, aoR: 3 });

export function schmiede(nr: Nr): Haus {
  const t = anteil(nr), traufe = -88 - 9 * t, hoch = 48 + 10 * t, h = new Haus(304, 226), { holz, stoff } = ART[nr];
  halle(h, nr, { x0: -58, x1: 128, oben: traufe, pfosten: [-54, 60, 126], licht: 0.85, seed: 12 });
  for (const y of [traufe + 20]) balken(h, [-40, y, 48, y], 1.7, 13 - y, EICHE_ALT);
  for (const [i, x] of [-32, -14, 4, 22, 40].entries()) if (i < 2 + nr / 2) schwert(h, [x, traufe + 18, Math.PI + 0.08, 0.68], 13 + i, stoff.zier);
  esse(h, nr);
  traufdach(h, nr, { x0: -58, x1: 130, traufe: traufe + 2, first: traufe - hoch, seed: 18, ein: 14, ueber: 9 });
  if (nr >= 2) giebel(h, nr, { x: 42, y: traufe - 2, halb: 28, hoch: 40 + 8 * t, seed: 19, fenster: true });
  // Blasebalg am Pfosten
  h.form(kurve([[-46, -27, 1], [-12, -44, 1], [-7, -34], [-12, -20, 1], [-46, -24, 1]], true, 4), { f: (X, Y) => stimme(LEDER, Math.sin(Math.atan2(Y + 26, X + 50) * 26) * 0.7), rund: 4, ao: 0.6, aoR: 4 });
  for (const [y, e] of [[-27, -46], [-24, -18]]) stange(h, [[-48, y, 1.6], [-6, e, 2.4]], 23 - e, EICHE_ALT);
  h.strich([[-60, -26, 0.8], [-46, -25.6, 2]], stimme(STAHL, 0), { glanz: 0.5 });
  balken(h, [-10, -45, 8, -52], 1.6, 23, HOLZ_FRISCH);
  balken(h, [-26, 3, -26, -18], 2.4, 24, holz);
  amboss(h, 32, 2, 1.1, 51, STAHL);
  h.strich([[23, -43.4, 1.7], [42, -43.6, 1.5], [58, -44, 0.6]], [0.5, 0.2, 0.1], { ao: 0 });
  h.waehle([[23, -45], [58, -45], [58, -42], [23, -42]]).leuchte((x) => reihe(FEUER, 0.42 + 0.5 * Math.max(0, 1 - Math.abs(x - 48) / 22)), 0.8);
  h.licht(44, -46, 74, 0.75, undefined, [1, 0.5, 0.2]);
  werkbank(h, 96, 0, 42, 34, 50);
  for (const [i, x] of [86, 98, 110].entries()) hufeisen(h, x, -40 - (i % 2), 4.4);
  hammer(h, [14, 1, -0.32, 0.72], 52);
  eimer(h, 66, 4, 17, 54, [0.1, 0.16, 0.2]);
  if (nr >= 2) lampe(h, nr, 114, -76 - 2 * (nr - 2), 'licht', 1, 78);
  zunftschild(h, nr, 140, traufe + 6, 10, 122, () => hufeisen(h, 140, traufe + 5, 5));
  holzstoss(h, 138, 4, 3, 3, 5, 56, EICHE);
  abschluss(h, nr, { first: [42, traufe - 57 - 8 * t], kristall: [-142, 2, 20], gras: [-142, 142], seed: 58 });
  return h;
}
