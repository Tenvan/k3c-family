// Schmiede und Hof des Ninja-Dojos: Lehmofen mit Glut, Amboss mit glühender Klinge, Schleifstein und Strohpfahl.
import { fbm, glatt, glied, kurve, reihe } from '../../core';
import { halle } from '../houses-sengoku/home';
import { dach, fachwand } from '../houses-sengoku/parts';
import { FELS, ton, ZEDER } from '../houses-sengoku/stuffs';
import type { Haus } from '../houses/sheet';
import { glutbett } from '../houses/smithy';
import { balken } from '../houses/timber';
import { RUSS, STAHL } from '../houses/tones';
import { amboss, hammer } from '../houses/tools';
import { FEUER } from '../shared/build/flames';
import { DUNKEL, SEIL, stimme } from '../shared/build/materials';

/** Schleifstein in einem Bock mit Kurbel, darunter der Wassertrog. */
export function schleifstein(h: Haus, x: number, y: number, r: number): void {
  for (const q of [-1, 1]) balken(h, [x - q * 4, y - r - 9, x + q * 17, y + 1], 2.4, 140 + q, ZEDER);
  h.form(kurve([[x - 17, y - 1, 1], [x - 19, y - 10, 1], [x + 19, y - 10, 1], [x + 17, y - 1, 1]], true, 3), { f: stimme(ZEDER, 0.1), rund: 3, ao: 0.6, aoR: 4 });
  const m = y - r - 8;
  h.form(Array.from({ length: 26 }, (_v, i): [number, number] => [x + Math.cos(i * 0.2417) * r * 0.94, m + Math.sin(i * 0.2417) * r]), { f: (a, c) => stimme(FELS, 0.25 + Math.sin(Math.hypot(a - x, c - m) * 1.5) * 0.18 + (fbm(a / 3, c / 3, 2, 3) - 0.5) * 1.1), rund: 4, ao: 0.7, aoR: 5, glanz: 0.35 });
  for (const q of [-1, 1]) balken(h, [x + q * 1.5, m, x + q * 21, y + 2], 2.3, 144 + q, ZEDER);
  h.form(glied([[x - 1, m, 3], [x + 1, m, 3]]), { f: stimme(STAHL, 0.2), rund: 2, glanz: 0.7, ao: 0.6, aoR: 2 });
  h.strich([[x, m, 1.4], [x + 9, m + 7, 1.4], [x + 14, m + 6, 1.7]], stimme(STAHL, -0.1), { ao: 0.6, aoR: 2, glanz: 0.5 });
}

/** Glühende Klinge auf dem Amboss: leicht gekrümmt, vorn spitz, hinten die dunkle Angel in der Zange, deren Griffe auf einem Holzklotz ruhen. (x, y) = Ansatz der Klinge. */
function gluehklinge(h: Haus, x: number, y: number): void {
  h.form(kurve([[x - 25, 3, 1], [x - 24, y + 10, 1], [x - 13, y + 10, 1], [x - 12, 3, 1]], true, 3), { f: stimme(ZEDER, 0.1), rund: 4, ao: 0.6, aoR: 4, win: 1.57 });
  // Zange: zwei Schenkel, ein Niet, vorn das Maul um die Angel
  for (const q of [-1, 1]) h.form(glied([[x - 1, y + 0.6 + q * 1.7, 1], [x - 6, y + 1.6 + q * 1.5, 1.4], [x - 9, y + 2.6, 1.3], [x - 17, y + 6 - q * 2, 1.2], [x - 27, y + 9 - q * 3.2, 1.1]], 4), { f: stimme(STAHL, q * 0.2 - 0.1), rund: 1, ao: 0.5, aoR: 2, glanz: 0.6 });
  h.strich([[x - 9, y + 2.6, 1.7], [x - 8.6, y + 2.6, 1.7]], stimme(STAHL, 0.7), { glanz: 0.8 });
  h.strich([[x - 5, y + 1, 1], [x + 2, y + 0.4, 1.1]], [0.2, 0.08, 0.05], { ao: 0 }).leuchte([0.3, 0.07, 0.02], 0.7);
  // Oben die gekrümmte Schneide, unten der Rücken: höchstens drei Punkte dick
  const n = 9, l = 42, auf = (t: number) => y - 1.3 - 5.4 * t * t, dick = (t: number) => 3 * (1 - 0.18 * t) * (t > 0.84 ? 1 - ((t - 0.84) / 0.16) ** 1.4 : 1);
  const rand = Array.from({ length: n + 1 }, (_v, i): [number, number] => { const t = i / n; return [x + l * t, auf(t)]; }), innen = Array.from({ length: n }, (_v, i): [number, number] => { const t = (n - 1 - i) / n; return [x + l * t, auf(t) + dick(t)]; });
  h.form([...rand, ...innen], { f: [0.62, 0.26, 0.1], rund: 0.6, ao: 0.5, aoR: 3 }).leuchte((a) => reihe(FEUER, 0.4 + 0.42 * glatt(x - 2, x + 20, a) - 0.12 * glatt(x + 26, x + l, a)), 0.85);
}

/** Offene Schwertschmiede unter eigenem Ziegeldach: Lehmofen mit Glut, Amboss mit glühender Klinge. */
export function schmiede(h: Haus): void {
  const x = 87, o = 126;
  fachwand(h, 2, { x0: o - 14, x1: o + 14, oben: -126, unten: -74, n: 2, seed: 160, dick: 2 });
  for (const v of [0, 7, 14]) { h.strich([[o - 9, -115 + v, 1.7], [o + 9, -115 + v, 1.7]], DUNKEL).waehle([[o - 9, -117 + v], [o + 9, -117 + v], [o + 9, -113.5 + v], [o - 9, -113.5 + v]]).leuchte([0.42, 0.17, 0.05]); }
  dach(h, 2, { x: o, y: -124, h: 15, first: 9, traufe: 25, wand: 14, seed: 162, ecke: 4 });
  halle(h, 2, { x0: 35, x1: 153, oben: -70, pfosten: [151], licht: 0.5, seed: 163 });
  h.form(kurve([[o - 27, 3, 1], [o - 27, -30], [o - 15, -54], [o + 9, -56], [o + 23, -34], [o + 24, 3, 1]], true, 7), { f: (a, c) => stimme(ton('#9a7d5c', '#54402e', '#c0a47c'), Math.sin(a * 0.4 + c * 0.15) * 0.2 - 0.3 + (fbm(a / 6, c / 6, 2, 9) - 0.5)), rund: 14, ao: 0.6, aoR: 7 });
  h.form(kurve([[o - 19, -10, 1], [o - 19, -27], [o - 5, -40], [o + 11, -27], [o + 11, -10, 1]], true, 7), { f: RUSS, rund: 4, lk: 0.5, ao: 0.7, aoR: 5 }).leuchte((a, c) => reihe(FEUER, 0.14 + 0.4 * Math.max(0, 1 - Math.hypot(a - o + 4, c + 14) / 30)), 0.6);
  glutbett(h, o - 4, -11, 29, 12, 19);
  h.licht(o - 4, -22, 122, 0.95, 'glut', [1, 0.44, 0.15]);
  dach(h, 2, { x: x + 6, y: -70, h: 27, first: 42, traufe: 74, wand: 58, seed: 165, ecke: 7 });
  amboss(h, 65, 3, 0.86, 51, STAHL);
  gluehklinge(h, 55, -32);
  hammer(h, [89, 3, 0.2, 0.55], 168);
}

/** Strohpfahl für Schlagübungen mit frischen Schnitten. */
export function uebungspfahl(h: Haus, x: number, y: number, hoch: number): void {
  balken(h, [x, y + 2, x + 1, y - hoch], 2.4, 180, ZEDER);
  h.form(glied([[x + 0.4, y - hoch * 0.34, 6.4], [x + 0.6, y - hoch * 0.66, 7], [x + 1, y - hoch + 1, 6]]), { f: (a, c) => stimme(ton('#b7995c', '#6d5530', '#e0c88c'), (fbm(a / 1.6, c / 14, 2, 4) - 0.5) * 2), rund: 5, ao: 0.6, aoR: 4, win: 1.57 });
  for (const v of [0.4, 0.62, 0.86]) for (const q of [0, 2]) h.strich([[x - 6.4, y - hoch * v + q, 1], [x + 7.6, y - hoch * v + q - 0.8, 1]], SEIL, { ao: 0.5, aoR: 1.6 });
  for (const v of [0.52, 0.75]) h.strich([[x - 6, y - hoch * v - 3, 0.3], [x + 1, y - hoch * v, 1.1], [x + 7, y - hoch * v + 3.4, 0.4]], [0.24, 0.16, 0.08], { ao: 0 });
}
