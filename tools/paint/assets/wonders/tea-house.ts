// Teehaus (B-1418): kleines Haus auf Pfählen über dem Teich mit roter Brücke, Kirsche und Papierschirm. Der wartende Meister ist ein eigenes Blatt.
import { fbm, glied, kurve, type Pt } from '../../core';
import { GOLD, LEINEN, stimme } from '../shared/build/materials';
import { holzstoss } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { baum, lampion, steinlampe } from '../houses-sengoku/goods';
import { abschluss, haus, schirm } from '../houses-sengoku/home';
import { fachwand, giebel, schiebetuer, sockel, vorhang } from '../houses-sengoku/parts';
import { BAMBUS_ALT, FELS, INDIGO, LACK, MATTE, ton, ZINNOBER } from '../houses-sengoku/stuffs';
import { bild, film, geruest, schaden } from './common';

const D = 1.3, BREIT = 270, X = 3, W = 58;

function teich(h: Haus): void {
  h.form(kurve([[-123, 6], [-96, -6], [0, -9], [90, -6], [123, 6]], true, 8), { f: (x, y) => stimme({ g: [0.2, 0.4, 0.46], d: [0.08, 0.18, 0.26], h: [0.62, 0.8, 0.8] }, (fbm(x / 26, y / 2, 3, 4) - 0.45) * 2.2), rund: 2, glanz: 0.7, ao: 0.3, aoR: 3 });
}

function bruecke(h: Haus): void {
  const M = -88, L = 34, Y = (u: number) => -6 - 27 * (1 - u * u), us = Array.from({ length: 9 }, (_q, i) => i / 4 - 1);
  for (const v of [-20, -9]) h.form(glied(us.map((u) => [M + u * L, Y(u) + v, 1.7]), 4), { f: stimme(ZINNOBER, 0.2), rund: 1.6, ao: 0.5, aoR: 3 });
  for (const [i, u] of us.entries()) if (i % 2 === 0) { balken(h, [M + u * L, Y(u), M + u * L, Y(u) - 25], 2.1, 80 + i, ZINNOBER); h.strich([[M + u * L - 2, Y(u) - 26, 2], [M + u * L + 2, Y(u) - 26, 2]], GOLD.g, { glanz: 0.6 }); }
  h.form(glied(us.map((u) => [M + u * L * 1.03, Y(u) + 2, 3.8]), 4), { f: stimme(ZINNOBER, -0.2), rund: 3, ao: 0.6, aoR: 5 });
}

function steine(h: Haus): void {
  for (const [x, w] of [[-54, 11], [76, 12], [109, 11]]) h.form(kurve([[x - w, 7], [x - w * 0.7, -w * 0.6], [x + w * 0.2, -w * 0.9], [x + w, 7]], true, 6), { f: (a, c) => stimme(FELS, (fbm(a / 6, c / 5, 3, x) - 0.5) * 1.8), rund: 8, ao: 0.6, aoR: 5 });
}

function teehaus(): Haus {
  const h = new Haus(BREIT, 260);
  baum(h, 60, 0, 198, 71, 'kirsche', -0.12);
  haus(h, 5, { x: X, w: W, traufe: -106, h: 58, seed: 10, n: 4, fuss: 20, first: 36, ueber: 26 });
  giebel(h, X, -110, 36, 42, 5, 12);
  schiebetuer(h, 5, X - 42, X + 40, -21, 60, 3, 1);
  vorhang(h, X - 14, X + 13, -88, 16, 13, INDIGO);
  sockel(h, 2, X - W - 12, X + W + 12, -20, 14);
  lampion(h, X - W - 9, -84, 'licht', 1.3, 76, 0.5);
  lampion(h, X + W + 9, -84, 'licht2', 1.3, 76, 0.5);
  teich(h);
  bruecke(h);
  steine(h);
  steinlampe(h, 110, 2, 48, 90);
  schirm(h, 85, -8, 26, 58);
  abschluss(h, 5, { first: [X, -159, 36], gras: [-118, 118], seed: 95 });
  h.merke('gast', 84, -12);
  return h;
}

const HAUT: [number, number, number] = [0.74, 0.54, 0.4], ROBE = ton('#4a3a5c', '#241b32', '#7a6a90');

/** Der Meister sitzt mit Strohhut auf der Matte, das Schwert am Boden neben sich, und hebt ab und zu die Schale; Dampf steigt auf. */
function gast(i: number): Haus {
  const h = new Haus(BREIT, 260), t = (i / 12) * 6.2832, atem = Math.sin(t) * 0.7, trinkt = Math.max(0, Math.sin(t - 0.8)) ** 2, x = 80, y = -9;
  h.form(kurve([[x - 24, y + 4, 1], [x - 20, y - 2, 1], [x + 25, y - 2, 1], [x + 29, y + 4, 1]], true, 2), { f: (a) => stimme(MATTE, Math.sin(a * 1.4) * 0.5), rund: 1.6, ao: 0.6, aoR: 4 });
  // Sitzender Körper: breite Knie, Umhang, nach links zum Haus gewandt
  h.form(kurve([[x - 19, y - 1, 1], [x - 21, y - 7], [x - 10, y - 12], [x - 9, y - 26], [x - 5, y - 33 - atem], [x + 5, y - 33 - atem], [x + 11, y - 22], [x + 14, y - 8], [x + 17, y - 1, 1]] as Pt[], true, 6), { f: (a, c) => stimme(ROBE, Math.sin(a * 0.5 + c * 0.12) * 0.45 + (fbm(a / 5, c / 6, 2, 4) - 0.5) * 0.6), rund: 8, ao: 0.7, aoR: 5 });
  h.strich([[x - 6, y - 32, 1.5], [x - 2, y - 22, 1.7], [x - 8, y - 12, 1.3]], stimme(LEINEN, 0.4), { ao: 0.3, aoR: 1 });
  h.strich([[x - 11, y - 13, 2], [x, y - 12, 2.2], [x + 12, y - 13, 2]], GOLD.g, { ao: 0.4, aoR: 2 });
  const hand: [number, number] = [x - 15 + trinkt * 5, y - 15 - trinkt * 16];
  h.form(glied([[x + 1, y - 27, 4.6], [x - 7, y - 18 - trinkt * 3, 4.2], [hand[0], hand[1], 2.4]], 5), { f: stimme(ROBE, 0.35), rund: 3, ao: 0.6, aoR: 3 });
  h.form(kurve([[hand[0] - 4.4, hand[1] - 5, 1], [hand[0] + 3, hand[1] - 5, 1], [hand[0] + 1.6, hand[1]], [hand[0] - 3, hand[1]]], true, 4), { f: [0.36, 0.52, 0.42], rund: 2, glanz: 0.6, ao: 0.4, aoR: 2 });
  // Bart, Gesicht und Kegelhut
  h.form(kurve([[x - 7, y - 34 - atem], [x - 7.5, y - 41 - atem], [x + 3, y - 43 - atem], [x + 5, y - 35 - atem], [x - 1, y - 31 - atem]] as Pt[], true, 5), { f: HAUT, rund: 4, ao: 0.6, aoR: 3 });
  h.form(kurve([[x - 7.6, y - 36 - atem, 1], [x - 1, y - 35 - atem], [x - 3, y - 27 - atem], [x - 6, y - 23 - atem, 1]] as Pt[], true, 4), { f: stimme(LEINEN, 0.8), rund: 2, ao: 0.4, aoR: 2 });
  h.form(kurve([[x - 19, y - 38 - atem, 1], [x - 1, y - 55 - atem, 1], [x + 16, y - 40 - atem, 1], [x - 1, y - 38 - atem]] as Pt[], true, 5), { f: (a, c) => stimme(BAMBUS_ALT, Math.sin((a - x) * 0.9 + c * 0.6) * 0.45 + 0.2), rund: 5, ao: 0.7, aoR: 4 }).neige(0, -0.2);
  // Schwert auf der Matte, Kanne mit Dampf
  h.form(glied([[x + 2, y + 1, 1.9], [x + 20, y - 1.6, 1.8], [x + 33, y - 6, 1.2]], 5), { f: stimme(LACK, 0.4), rund: 1.6, glanz: 0.6, ao: 0.5, aoR: 2 }).strich([[x + 1, y + 1, 2.1], [x - 7, y + 1.4, 1.8]], INDIGO.h);
  h.form(kurve([[x - 31, y + 3, 1], [x - 33, y - 4], [x - 28, y - 9], [x - 23, y - 4], [x - 24, y + 3, 1]], true, 5), { f: stimme(LACK, 0.5), rund: 4, glanz: 0.5, ao: 0.6, aoR: 3 }).leuchte([0.16, 0.06, 0.02]);
  for (let k = 0; k < 3; k++) { const u = (i / 12 + k / 3) % 1; h.strich([[x - 28 + Math.sin(u * 7 + k) * 2, y - 11 - u * 26, 1.2 + u * 2], [x - 28 + Math.sin(u * 7 + k + 0.8) * 3, y - 18 - u * 26, 0.6]], [0.92, 0.94, 0.94], { a: 0.4 * Math.sin(u * 3.1416), ao: 0 }); }
  h.licht(x - 28, y - 2, 46, 0.5, undefined, [1, 0.62, 0.3]);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, 260);
  teich(h);
  for (const x of [-52, -18, 18, 52]) balken(h, [X + x, 4, X + x, -108], 3.2, 20 + x, ton('#6e4a34', '#372420', '#9c7250'));
  sockel(h, 2, X - W - 12, X + W + 12, -20, 14);
  fachwand(h, 5, { x0: X - W, x1: X, oben: -104, unten: -21, n: 2, seed: 11, bretter: 16 });
  for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; balken(h, [X + u * 84, -102, X + u * 36, -156], 2.2, 60 + i, BAMBUS_ALT); }
  balken(h, [X - 42, -157, X + 42, -157], 3, 70, BAMBUS_ALT);
  geruest(h, { x0: X - 84, x1: X + 84, hoch: 170, lagen: [56, 118], seed: 30, t: BAMBUS_ALT, leiterX: 20 });
  bruecke(h);
  steine(h);
  holzstoss(h, 104, 4, 4, 2, 5, 90);
  abschluss(h, 2, { gras: [-118, 118], seed: 95 });
  return h;
}

export const teebau = [
  bild('gebaeude-paper/teehaus', D, { stand: teehaus }),
  bild('gebaeude-paper/geruest-teehaus', D, { stand: baustelle }),
  film('objekte/teehaus-gast', D, { stand: [12, 5, gast] }),
  ...schaden('teehaus', { breit: 256, hoch: 210, dichte: D, bruch: '#c9b48c', holz: true, stellen: [
    { ab: 1, art: 'loch', x: X - 40, y: -122, b: 14, h: 10 }, { ab: 1, art: 'loch', x: X + 26, y: -58, b: 9, h: 13 }, { ab: 1, art: 'riss', x: -88, y: -30, b: 2.4, h: 26, w: 1.2 },
    { ab: 2, art: 'loch', x: X + 46, y: -126, b: 17, h: 12 }, { ab: 2, art: 'loch', x: X - 32, y: -50, b: 10, h: 15 }, { ab: 2, art: 'loch', x: -74, y: -26, b: 10, h: 7 },
    { ab: 3, art: 'loch', x: X + 4, y: -136, b: 18, h: 13 }, { ab: 3, art: 'russ', x: X + 2, y: -146, b: 16, h: 36 }, { ab: 3, art: 'russ', x: X - 30, y: -62, b: 12, h: 32 }, { ab: 3, art: 'riss', x: X + 52, y: -96, b: 3, h: 66, w: 1.6 },
  ] }),
];
