// Schwert im Stein (B-1418): Findling mit Moos zwischen zwei Menhiren. Das Schwert ist ein eigenes Blatt: ruhend, rufend (Blutmond) oder fort.
// Dazu das Königsschwert in der Hand; seine Mitte liegt auf dem Griff.
import { fbm, glied, kurve, type Gl, type RGB } from '../../core';
import { BLAU, GOLD, HOLZ, stimme } from '../shared/build/materials';
import { seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, seilbund, stange } from '../houses/timber';
import { GRUEN, STAHL } from '../houses/tones';
import { abschluss } from '../houses-britannien/home';
import { FELDSTEIN } from '../houses-britannien/stuffs';
import { spirale } from '../things-worlds/carving';
import { bild, schaden } from './common';

const D = 1.08, BREIT = 190, HOCH = 250, BLASS: RGB = [0.5, 0.84, 0.95];
const stein = (seed: number, k = 0) => (X: number, Y: number): RGB => stimme(FELDSTEIN, (fbm(X / 9, Y / 8, 4, seed) - 0.5) * 2.2 + k);

function menhir(h: Haus, [x, w, o, n]: readonly [number, number, number, number], i: number): void {
  h.form(kurve([[x - w, 6, 1], [x - w * 1.08, o * 0.42], [x - w * 0.84 + n, o * 0.8, 1], [x - w * 0.36 + n, o * 0.97, 1], [x + w * 0.3 + n, o, 1], [x + w * 0.76 + n, o * 0.84, 1], [x + w * 0.94, o * 0.46], [x + w * 1.08, 6, 1]], true, 5), { f: stein(20 + i, 0.1), rund: 8, ao: 0.6, aoR: 8 });
  for (let k = 0; k < 4; k++) h.wulst(glied([[x - w * 0.6 + k * w * 0.42, o * 0.86, 0.8], [x - w * 0.5 + k * w * 0.4, o * 0.4, 2.4], [x - w * 0.66 + k * w * 0.44, 0, 1]]), k % 2 ? 0.5 : -0.5, 3, k % 2 ? 0.14 : -0.14);
  h.form(kurve([[x - w * 0.8 + n, o * 0.8], [x - w * 0.36 + n, o * 0.97, 1], [x + w * 0.3 + n, o, 1], [x + w * 0.72 + n, o * 0.85], [x + w * 0.2 + n, o * 0.9], [x - w * 0.3 + n, o * 0.82]], true, 5), { f: (X, Y) => stimme(GRUEN, (fbm(X / 4, Y / 3, 3, i) - 0.5) * 2 + 0.2), rund: 3, ao: 0.4, aoR: 3, a: 0.9 });
  spirale(h, { x: x + n * 0.7, y: o * 0.7, r: w * 0.5, f: BLASS, d: 1.3, licht: 0.75 });
}

function huegel(h: Haus): void {
  h.form(kurve([[-84, 8, 1], [-70, -12], [-40, -30], [0, -36], [42, -30], [70, -11], [84, 8, 1]], true, 8), { f: (x, y) => stimme(GRUEN, (fbm(x / 8, y / 5, 4, 3) - 0.5) * 2.2 - 0.1), rund: 16, ao: 0.6, aoR: 8 });
}

function findling(h: Haus): void {
  h.form(kurve([[-52, -14, 1], [-58, -44], [-46, -70, 1], [-28, -82, 1], [-14, -97, 1], [18, -96, 1], [32, -78, 1], [48, -66, 1], [57, -38], [50, -12, 1], [0, -6]], true, 5), { f: (x, y) => (y < -70 + 10 * Math.sin(x / 9) && fbm(x / 7, y / 6, 3, 9) > 0.46 ? stimme(GRUEN, 0.3) : stein(31, 0.3)(x, y)), rund: 12, ao: 0.7, aoR: 9 });
  for (const [i, p] of ([[[-28, -82, 0.8], [-18, -58, 2.6], [-32, -22, 1]], [[32, -78, 0.8], [17, -56, 2.6], [28, -18, 1]], [[-46, -70, 0.6], [-39, -50, 2], [-48, -24, 0.8]], [[48, -66, 0.6], [37, -46, 2], [45, -22, 0.8]]] as Gl[][]).entries()) h.wulst(glied(p), i % 2 ? 0.6 : -0.6, 4, i % 2 ? 0.16 : -0.16);
  h.form(kurve([[-13, -92, 1], [-4, -99], [6, -99], [14, -92, 1], [2, -88]], true, 4), { f: [0.1, 0.1, 0.11], rund: 2, ao: 0.4, aoR: 3 });
}

function bau(): Haus {
  const h = new Haus(BREIT, HOCH);
  for (const [i, m] of ([[-60, 15, -150, 4], [61, 14, -128, -3]] as const).entries()) menhir(h, m, i);
  huegel(h);
  findling(h);
  spirale(h, { x: -23, y: -50, r: 11, f: BLASS, d: 1.4, licht: 0.7 });
  spirale(h, { x: 23, y: -45, r: 9, f: BLASS, d: 1.3, licht: 0.7 });
  h.licht(0, -92, 70, 0.22, undefined, [0.55, 0.85, 1]);
  abschluss(h, 1, { gras: [-76, 76], seed: 70 });
  h.merke('griff', 0, -180);
  return h;
}

/** Das Schwert, die Klinge steckt bei y -92 im Stein; `ruf` lässt sie glühen, `hub` zieht sie so weit heraus. */
function schwert(h: Haus, ruf: boolean, hub = 0): void {
  h.form([[-6, -92], [-7, -176 - hub], [7, -176 - hub], [6, -92]], { f: stimme(STAHL, ruf ? 1.2 : 0.7), rund: 3, glanz: 0.9, ao: 0.3, aoR: 3 }).leuchte(ruf ? (_x, y) => { const k = 0.6 + 0.4 * Math.sin(y / 14); return [0.6 * k, 0.9 * k, k]; } : [0.14, 0.22, 0.26]);
  h.strich([[0, -94, 1.2], [0, -172 - hub, 1.2]], stimme(STAHL, -0.2), { glanz: 0.6 });
  h.form(glied([[-33, -174 - hub, 3.4], [-20, -180 - hub, 4.4], [0, -181 - hub, 5.4], [20, -180 - hub, 4.4], [33, -174 - hub, 3.4]], 6), { f: stimme(GOLD, 0.2), rund: 3.4, glanz: 0.8, ao: 0.5, aoR: 4 });
  if (ruf) h.leuchte([0.7, 0.5, 0.2], 0.7);
  h.form(glied([[0, -183 - hub, 4.4], [0, -212 - hub, 4]]), { f: (_x, y) => stimme(BLAU, Math.sin(y * 1.3) * 0.7), rund: 3, ao: 0.4, aoR: 3 });
  h.form(Array.from({ length: 18 }, (_v, i): [number, number] => [Math.cos(i * 0.349) * 9.4, -221 - hub + Math.sin(i * 0.349) * 9.4]), { f: stimme(GOLD, 0.3), rund: 4, glanz: 0.8 }).form(Array.from({ length: 12 }, (_v, i): [number, number] => [Math.cos(i * 0.5236) * 4.6, -221 - hub + Math.sin(i * 0.5236) * 4.6]), { f: [0.45, 0.86, 1], rund: 3, glanz: 1 }).leuchte([0.35, 0.8, 1], ruf ? 1.4 : 0.8);
}

function klinge(ruf: boolean, hub = 0): Haus {
  const h = new Haus(BREIT, HOCH + hub);
  schwert(h, ruf, hub);
  if (!ruf) return h;
  for (const [x, y, l] of [[-20, -88, 0.6], [-9, -84, 0.3], [11, -84, -0.3], [22, -87, -0.6]]) h.strich([[x * 0.5, -94, 1.6], [x, y, 1.2], [x * 1.3 - l * 6, y + 14, 0.2]], [0.7, 0.95, 1], { a: 0.9 }).leuchte([0.5, 0.9, 1], 1.2);
  h.licht(0, -135 - hub, 105, 1, undefined, [0.5, 0.85, 1]);
  return h;
}

/** Königsschwert in der Faust: Griff bei (0, 0), die Klinge weist nach oben und leicht nach vorn. */
function inDerHand(): Haus {
  const h = new Haus(90, 110, 40), w = 0.42, c = Math.cos(w), s = Math.sin(w), P = (u: number, v: number): [number, number] => [v * s + u * c, -v * c + u * s];
  h.form([P(-3.3, 8), P(-3, 58), P(0, 68), P(3, 58), P(3.3, 8)], { f: stimme(STAHL, 0.9), rund: 2, glanz: 0.9, ao: 0.4, aoR: 2 }).leuchte([0.26, 0.5, 0.6]);
  h.strich([[...P(0, 9), 0.8], [...P(0, 56), 0.7]], stimme(STAHL, -0.4), { glanz: 0.6 });
  h.form(glied([[...P(-11, 9), 1.6], [...P(0, 6.6), 2.3], [...P(11, 9), 1.6]], 4), { f: GOLD.h, rund: 1.8, glanz: 0.9, ao: 0.5, aoR: 2 });
  h.form(glied([[...P(0, 5), 1.9], [...P(0, -7), 1.8]]), { f: BLAU.g, rund: 1.6, ao: 0.3, aoR: 1 });
  h.form(Array.from({ length: 12 }, (_v, i): [number, number] => { const [x, y] = P(0, -9.6); return [x + Math.cos(i * 0.5236) * 3.4, y + Math.sin(i * 0.5236) * 3.4]; }), { f: [0.45, 0.86, 1], rund: 2, glanz: 1, ao: 0.4, aoR: 1.4 }).leuchte([0.35, 0.8, 1]);
  h.licht(...P(0, 34), 40, 0.35, undefined, [0.55, 0.85, 1]);
  return h;
}

/** Der Stein hängt noch am Dreibock, der Hügel ist aufgeschüttet. */
function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  menhir(h, [-60, 15, -150, 4], 0);
  huegel(h);
  findling(h);
  for (const [i, [x0, x1]] of [[-66, -6], [70, 5], [22, 0]].entries()) stange(h, [[x0, 5, 3.4], [x1, -206, 2.4]], 30 + i, HOLZ);
  seilbund(h, 0, -196, 8, 41);
  for (const q of [-1, 1]) h.strich([[0, -190, 1.6], [q * 26, -90, 1.6], [q * 42, -50, 1.4]], [0.72, 0.63, 0.48], { ao: 0.6, aoR: 2 });
  h.strich([[-46, -52, 1.8], [0, -46, 2], [47, -52, 1.8]], [0.72, 0.63, 0.48], { ao: 0.6, aoR: 2 });
  balken(h, [30, 4, 82, -6], 3, 50, HOLZ);
  seilrolle(h, -34, 2, 8, 61);
  abschluss(h, 1, { gras: [-76, 76], seed: 70 });
  return h;
}

export const schwertbau = [
  bild('gebaeude-paper/schwertimstein', D, { stand: bau }),
  bild('gebaeude-paper/geruest-schwertimstein', D, { stand: baustelle }),
  bild('objekte/schwert-im-stein', D, { stand: () => klinge(false), ruf: () => klinge(true), halb: () => klinge(true, 14), hoch: () => klinge(true, 32) }),
  bild('objekte/koenigsschwert', 1, { stand: inDerHand }),
  ...schaden('schwertimstein', { breit: 176, hoch: 160, dichte: D, bruch: '#d6d0ba', stellen: [
    { ab: 1, art: 'riss', x: -30, y: -72, b: 3, h: 52, w: 1.3 }, { ab: 1, art: 'loch', x: 62, y: -104, b: 8, h: 9 },
    { ab: 2, art: 'riss', x: 34, y: -70, b: 3, h: 54, w: 1.8 }, { ab: 2, art: 'loch', x: -62, y: -120, b: 9, h: 11 }, { ab: 2, art: 'loch', x: 42, y: -34, b: 10, h: 9 },
    { ab: 3, art: 'riss', x: 2, y: -86, b: 4, h: 70, w: 1.5 }, { ab: 3, art: 'loch', x: -38, y: -34, b: 13, h: 11 }, { ab: 3, art: 'russ', x: 40, y: -40, b: 12, h: 34 }, { ab: 3, art: 'riss', x: 62, y: -84, b: 2.6, h: 60, w: 1.6 },
  ] }),
];
