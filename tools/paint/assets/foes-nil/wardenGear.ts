// Ausrüstung des Grabwächters: Königskeule mit goldener Birne und der hohe Schild mit gerundeter Oberkante.
import { fbm, glied, hex, klemme, kurve, mix3, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { fleck, GOLD, GOLD_D, GOLD_H, gold, KARNEOL, LAPIS, TUERKIS } from './tones';

/** Keule von der Hand bis zum Dorn, so lang wie das Schwert des Skeletts. */
export const KEULE = 470;

/** Königskeule: langer Stiel mit Goldbändern, oben die schwere Birne aus Gold mit Dornen. w = Richtung vom Griff zum Kopf. */
export function keule(b: Fellblatt, ort: P2, w: number, lk = 1): void {
  const A = kreuz(ort, 180 - w), K: Abb = (x, y) => {
    const [u, v] = A(x, y);
    return [u, Math.min(-3, v)];
  }, win = ((90 - w) * Math.PI) / 180;
  b.feinform(glied(G([[0, 92, 13], [0, 0, 12], [0, -330, 14]], K)), { f: fleck(hex('#8a4a2c'), hex('#3a1c12'), 24, 5, ort), rund: 11, lk, ao: 0.5, aoR: 9, win, glanz: 0.2 }, 0.55);
  for (const y of [90, 40, -44, -150, -258]) b.form(glied(G([[0, y - 7, 16], [0, y + 7, 16]], K)), { f: GOLD, rund: 11, lk, ao: 0.5, aoR: 7, glanz: 0.7 });
  for (const s of [-1, 1]) for (const y of [-350, -396]) b.haar(G([[s * 44, y, 15], [s * 74, y - 6, 8], [s * 96, y - 14, 1]], K), GOLD_D, GOLD_H, { lk, glanz: 0.8 });
  b.haar(G([[0, -424, 18], [0, -450, 9], [0, -KEULE, 1]], K), GOLD_D, GOLD_H, { lk, glanz: 0.9 });
  b.feinform(kurve(F([[-20, -298], [-50, -332], [-62, -378], [-40, -420], [0, -434], [40, -420], [62, -378], [50, -332], [20, -298]], K)), { f: gold(15, ort), rund: 42, lk, ao: 0.6, aoR: 12, glanz: 0.9, win: win + 0.5 }, 0.6);
  for (const s of [-0.62, 0, 0.62]) b.wulst(glied(G([[s * 34, -310, 3], [s * 84, -372, 5], [s * 40, -424, 3]], K)), -0.9, 8, -0.32);
  b.form(glied(G([[-44, -322, 9], [0, -312, 11], [44, -322, 9]], K)), { f: LAPIS, rund: 9, lk, ao: 0.5, aoR: 7, glanz: 0.8 });
}

/** Kuhfell: große dunkle Flecken auf hellem Grund. */
const kuhfell = ([ox, oy]: P2) => (x: number, y: number): RGB => {
  const n = fbm((x - ox) / 74 + 40, (y - oy) / 74 + 40, 2, 27), f = fbm((x - ox) / 8 + 60, (y - oy) / 40 + 60, 2, 28);
  return mix3(mix3(hex('#ead9b0'), hex('#b89460'), f), mix3(hex('#7a3a24'), hex('#3c1a14'), f), klemme((n - 0.57) * 14));
};

/** Hoher Schild, oben rund, unten gerade; im Blatt fest, das Muster hängt an der Mitte. `w` Drehung in Grad, `schmal` = Anteil der Breite (Blick von der Seite). */
export function schild(b: Fellblatt, mitte: P2, w: number, schmal: number, lk: number): void {
  const A = kreuz(mitte, w), K: Abb = (x, y) => {
    const [u, v] = A(x * schmal, y);
    return [u, Math.min(-4, v)];
  }, form = (s: number): Pt[] => [[-112 * s, 214 * s, 1], [-120 * s, 0], [-118 * s, -120 * s], [-84 * s, -204 * s], [0, -240 * s], [84 * s, -204 * s], [118 * s, -120 * s], [120 * s, 0], [112 * s, 214 * s, 1], [0, 222 * s]];
  // Kante: der Schild ist dick, seine Rückseite schaut hinten hervor
  b.form(kurve(F(form(1).map(([x, y, e]) => [x - 20, y + 5, e] as Pt), K)), { f: hex('#5a3420'), rund: 16, lk: lk * 0.8, ao: 0.5 });
  b.form(kurve(F(form(1), K)), { f: gold(31, mitte), rund: 26, lk, ao: 0.6, glanz: 0.7, win: 1.5 });
  b.form(kurve(F(form(0.85), K)), { f: kuhfell(mitte), rund: 54, lk, ao: 0.45, aoR: 10, win: 1.5 });
  // Udjat-Auge aus Gold und Lapis als Wappen
  b.form(kurve(F([[-88, -44, 1], [-14, -104], [88, -50, 1], [0, 0]], K)), { f: GOLD_H, rund: 12, lk, ao: 0.6, aoR: 9, glanz: 0.5 });
  b.form(glied(G([[-5, -52, 31], [7, -52, 31]], K)), { f: LAPIS, rund: 18, lk, ao: 0.5, aoR: 6, glanz: 0.9 });
  b.form(glied(G([[-90, -108, 9], [-8, -152, 15], [90, -112, 9]], K)), { f: LAPIS, rund: 10, lk, ao: 0.5, aoR: 7, glanz: 0.7 });
  b.form(glied(G([[-4, 0, 11], [-14, 50, 11], [-26, 66, 5]], K)), { f: LAPIS, rund: 10, lk, ao: 0.5, aoR: 7, glanz: 0.7 });
  b.form(glied(G([[44, -14, 9], [78, 34, 10], [50, 62, 9], [28, 44, 6]], K)), { f: LAPIS, rund: 9, lk, ao: 0.5, aoR: 7, glanz: 0.7 });
  for (const [i, y] of [100, 130, 160].entries()) b.form(glied(G([[-94, y, 9], [0, y + 6, 10], [94, y, 9]], K)), { f: [LAPIS, KARNEOL, TUERKIS][i], rund: 8, lk, ao: 0.4, aoR: 6, glanz: 0.6 });
  for (const [x, y] of [[-102, 150], [-108, 20], [-104, -110], [102, 150], [108, 20], [104, -110], [0, -220]]) b.form(glied(G([[x - 3, y, 8], [x + 3, y, 8]], K)), { f: GOLD_H, rund: 8, lk, ao: 0.4, aoR: 4, glanz: 0.9 });
}
