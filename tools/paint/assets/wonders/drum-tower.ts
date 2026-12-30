// Trommelturm (B-1418): Steinsockel, offene Halle mit mannshoher Trommel. Drei Zustände liegen als eigene Blätter darüber: der Trommler im Takt, das
// Signallicht mit Fahne auf der gerufenen Seite und das Tuch über der ruhenden Trommel.
import { fbm, glied, kurve, type Gl, type Pt } from '../../core';
import { GOLD, LEINEN, SEIL, stimme } from '../shared/build/materials';
import { kiste } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { lampion } from '../houses-sengoku/goods';
import { abschluss } from '../houses-sengoku/home';
import { dach, fachwand, giebel, papier, schiebetuer, steinwall } from '../houses-sengoku/parts';
import { ART, BAMBUS_ALT, INDIGO, LACK, ZINNOBER } from '../houses-sengoku/stuffs';
import { bild, film, geruest, schaden } from './common';

const D = 1.05, BREIT = 200, HOCH = 390, Y = -212, { holz, stein } = ART[4];
const kreis = (x: number, y: number, r: number, n = 28): [number, number][] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);

function fell(h: Haus): void {
  h.form(kreis(0, Y, 31), { f: (x, y) => stimme(LEINEN, (fbm(x / 12, y / 12, 2, 6) - 0.5) - 0.1), rund: 5, ao: 0.4, aoR: 3 });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; h.form(glied([[Math.cos(a) * 3, Y + Math.sin(a) * 3, 3], [Math.cos(a + 0.5) * 13, Y + Math.sin(a + 0.5) * 13, 7], [Math.cos(a + 1.5) * 20, Y + Math.sin(a + 1.5) * 20, 0.6]], 6), { f: stimme(LACK, 0.1), rund: 1.4, ao: 0 }); }
}

function trommel(h: Haus): void {
  h.form(kreis(0, Y, 38), { f: stimme(ZINNOBER, -0.1), rund: 6, ao: 0.7, aoR: 6, glanz: 0.3 });
  fell(h);
  for (const [x, y] of kreis(0, Y, 34, 24)) h.strich([[x, y, 1.5], [x + 0.4, y, 1.5]], GOLD.h, { glanz: 0.7 });
}

function unterbau(h: Haus): void {
  steinwall(h, { x0: -60, x1: 60, oben: -70, anlauf: 16, ton: stein, seed: 3, lage: 15 });
  fachwand(h, 4, { x0: -50, x1: 50, oben: -138, unten: -69, n: 4, seed: 4, bretter: 34 });
}

function gelaender(h: Haus): void {
  for (const y of [-162, -176]) balken(h, [-60, y, 60, y], 2, 12 - y, ZINNOBER);
  for (let i = 0; i <= 8; i++) balken(h, [-60 + i * 15, -158, -60 + i * 15, -178], 1.6, 20 + i, ZINNOBER);
}

function turm(): Haus {
  const h = new Haus(BREIT, HOCH);
  unterbau(h);
  for (const x of [-26, 26]) papier(h, 4, x, -112, 14, 18);
  dach(h, 4, { x: 0, y: -135, h: 26, first: 56, traufe: 80, wand: 50, seed: 5 });
  h.form([[-46, -160], [-46, -262], [46, -262], [46, -160]], { f: [0.13, 0.08, 0.06], rund: 5, lk: 0.5 }).leuchte((x, y) => { const v = 0.5 * Math.exp(-((x / 34) ** 2) - ((y + 214) / 40) ** 2); return [v, v * 0.6, v * 0.26]; });
  trommel(h);
  for (const x of [-48, 48]) balken(h, [x, -158, x, -266], 4, 10 + x, holz);
  gelaender(h);
  dach(h, 4, { x: 0, y: -262, h: 68, first: 32, traufe: 80, wand: 48, seed: 30, ecke: 12 });
  giebel(h, 0, -266, 38, 44, 4, 31, true);
  schiebetuer(h, 4, -18, 18, 2, 48, 2, 0);
  for (const q of [-1, 1]) lampion(h, q * 66, -108, q < 0 ? 'licht' : 'licht2', 1.4, 80, 0.5);
  abschluss(h, 4, { first: [0, -325, 32], gras: [-82, 82], seed: 50 });
  h.merke('trommel', 0, Y).merke('links', -86, -292).merke('rechts', 86, -292);
  return h;
}

/** Trommler von hinten in der Halle, schlägt abwechselnd links und rechts; das Fell bebt in Ringen. */
function schlag(i: number): Haus {
  const h = new Haus(BREIT, HOCH), t = i / 8, a = Math.sin(t * 6.2832), welle = (t * 2) % 1, haut: [number, number, number] = [0.72, 0.5, 0.36];
  h.form(kreis(0, Y, 7 + welle * 22), { f: stimme(LEINEN, 0.5), rund: 1, ao: 0, a: 0.5 * (1 - welle) }).leuchte([1, 0.62, 0.24], 0.9 * (1 - welle));
  h.form(kreis(0, Y, 4 + welle * 17), { f: stimme(LEINEN, -0.1), rund: 1, ao: 0, a: 0.5 * (1 - welle) });
  h.licht(0, Y, 60, 0.6 + 0.7 * (1 - welle), undefined, [1, 0.66, 0.3]);
  // Beine und Schurz verdeckt das Geländer; der Körper federt mit
  const y = Y + 40 + Math.abs(a) * 1.5;
  h.form(kurve([[-10, y + 14, 1], [-9, y - 4], [-13, y - 20], [-6, y - 26, 1], [6, y - 26, 1], [13, y - 20], [9, y - 4], [10, y + 14, 1]] as Pt[], true, 5), { f: (x, v) => stimme(INDIGO, Math.sin(x * 0.7 + v * 0.1) * 0.4 + 0.1), rund: 6, ao: 0.7, aoR: 5 });
  h.strich([[-10, y - 3, 2], [0, y - 1.6, 2.2], [10, y - 3, 2]], stimme(LEINEN, 0.3), { ao: 0.4, aoR: 2 });
  h.form(kurve([[-6, y - 28], [-7, y - 36], [0, y - 43], [7, y - 36], [6, y - 28], [0, y - 25]] as Pt[], true, 5), { f: [0.09, 0.07, 0.07], rund: 5, ao: 0.6, aoR: 3 });
  h.strich([[-7, y - 34, 1.6], [0, y - 33, 1.7], [7, y - 34, 1.6]], ZINNOBER.h, { ao: 0.3, aoR: 1 });
  for (const q of [-1, 1]) {
    const hoch = Math.max(0, a * q), hand: [number, number] = [q * (20 - 3 * hoch), y - 27 - hoch * 24], spitze: [number, number] = [q * (9 + 9 * hoch), hand[1] - 13 - 4 * hoch];
    h.form(glied([[q * 10, y - 20, 4.2], [q * 20, y - 17 - hoch * 8, 3.4], [hand[0], hand[1], 2.8]] as Gl[], 5), { f: haut, rund: 3, ao: 0.5, aoR: 3 });
    h.strich([[hand[0] + q * 2, hand[1] + 3, 1.9], [spitze[0], spitze[1], 1.7]], stimme(BAMBUS_ALT, 0.5), { ao: 0.5, aoR: 2 });
  }
  gelaender(h);
  return h;
}

/** Signal auf der gerufenen Seite: wehende Fahne an der Traufe und glühender Lampion. `q` = -1 links, 1 rechts. */
function signal(q: -1 | 1, i: number): Haus {
  const h = new Haus(BREIT, HOCH), w = (u: number) => Math.sin(u * 5 - (i / 8) * 6.2832) * 3.2 * u, X = q * 60, y = -298;
  balken(h, [X, -262, X + q * 3, y - 38], 2, 5, BAMBUS_ALT);
  const o: Pt[] = [], u: Pt[] = [];
  for (let k = 0; k <= 6; k++) { const v = k / 6; o.push([X + q * (3 + v * 27), y - 36 + w(v), 0]); u.unshift([X + q * (3 + v * (k === 6 ? 22 : 27)), y - 13 + w(v) + v * 2, 0]); }
  h.form(kurve([...o, ...u].map(([a, b], k): Pt => [a, b, k % 7 === 0 || k % 7 === 6 ? 1 : 0]), true, 3), { f: (x, c) => stimme(ZINNOBER, 0.3 + Math.sin((x - X) * 0.35 - i * 0.78) * 0.5 + (fbm(x / 5, c / 5, 2, 3) - 0.5) * 0.4), rund: 3, ao: 0.4, aoR: 3 }).leuchte([0.3, 0.07, 0.02]);
  h.form(kreis(X + q * 15, y - 24 + w(0.5), 5.4, 14), { f: stimme(LEINEN, 0.6), rund: 1, ao: 0 }).leuchte([0.4, 0.3, 0.16]);
  lampion(h, q * 74, -236, undefined, 1.7, 90, 1.1, [1, 0.42, 0.16]);
  return h;
}

/** Tuch über der Trommel, mit Seil gebunden: Sie ruht. */
function ruhe(): Haus {
  const h = new Haus(BREIT, HOCH);
  h.form(kurve([[-39, -164, 1], [-42, -196], [-37, -238], [-18, -253], [0, -255], [18, -253], [37, -238], [42, -196], [39, -164, 1], [20, -168], [0, -163], [-20, -168]] as Pt[], true, 6), { f: (x, y) => stimme(INDIGO, Math.sin(x * 0.42 + Math.sin(y * 0.05) * 2) * 0.55 - 0.1), rund: 12, ao: 0.7, aoR: 6 });
  h.form(kreis(0, Y, 13), { f: stimme(LEINEN, 0.2), rund: 1, ao: 0, a: 0.9 }).form(kreis(0, Y, 9), { f: stimme(INDIGO, -0.2), rund: 1, ao: 0, a: 0.95 });
  for (const v of [-190, -232]) h.strich([[-40, v, 1.5], [0, v + 4, 1.7], [40, v, 1.5]], SEIL, { ao: 0.5, aoR: 2 });
  gelaender(h);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  unterbau(h);
  for (const x of [-48, -16, 16, 48]) balken(h, [x, -138, x, -236 - Math.abs(x)], 3.6, 10 + x, holz);
  balken(h, [-56, -160, 56, -160], 3, 21, holz);
  balken(h, [-56, -238, 56, -238], 3, 22, holz);
  geruest(h, { x0: -72, x1: 72, hoch: 302, lagen: [66, 134, 204, 268], seed: 30, t: BAMBUS_ALT, leiterX: -20 });
  kiste(h, 58, 5, 28, 20, 60);
  abschluss(h, 2, { gras: [-82, 82], seed: 50 });
  return h;
}

export const trommelbau = [
  bild('gebaeude-paper/trommelturm', D, { stand: turm }),
  bild('gebaeude-paper/geruest-trommelturm', D, { stand: baustelle }),
  film('objekte/trommelturm-schlag', D, { stand: [8, 12, schlag] }),
  film('objekte/trommelturm-signal', D, { links: [8, 9, (i) => signal(-1, i)], rechts: [8, 9, (i) => signal(1, i)] }),
  bild('objekte/trommelturm-ruhe', D, { stand: ruhe }),
  ...schaden('trommelturm', { breit: 190, hoch: 340, dichte: D, bruch: '#c9b48c', holz: true, stellen: [
    { ab: 1, art: 'loch', x: -34, y: -284, b: 13, h: 10 }, { ab: 1, art: 'riss', x: 34, y: -64, b: 2.8, h: 50, w: 1.8 }, { ab: 1, art: 'loch', x: 27, y: -110, b: 9, h: 11 },
    { ab: 2, art: 'loch', x: 38, y: -276, b: 16, h: 12 }, { ab: 2, art: 'loch', x: -48, y: -147, b: 14, h: 7 }, { ab: 2, art: 'riss', x: -44, y: -58, b: 3, h: 48, w: 1.2 },
    { ab: 3, art: 'loch', x: 2, y: -300, b: 17, h: 15 }, { ab: 3, art: 'russ', x: 0, y: -310, b: 15, h: 38 }, { ab: 3, art: 'loch', x: 50, y: -30, b: 14, h: 13 }, { ab: 3, art: 'russ', x: -26, y: -118, b: 13, h: 34 },
  ] }),
];
