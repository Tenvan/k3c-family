// Sengoku: Tafel unter geschwungenem Dach, Rollbild, Papierlaterne.
import { glied, hex, kurve, mix3, zufall } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { stimme } from '../shared/build/materials';
import { balken } from '../shared/build/timber';
import { fleck, LACK, ring, rolle, ton, type Schildblatt } from './kit';
import { giebel } from './lantern';

export const JADE = ton('#a9b795', '#66745a', '#dbe4c4'), SCHWARZ = ton('#2b2422', '#120e0e', '#5a4c46');

export function lampion(b: Schildblatt, x: number, y: number, s: number, r: number, k: number): void {
  b.strich([[x, y, 0.6], [x, y + 3 * s, 0.6]], SCHWARZ.g);
  b.form(kurve([[x - 3.4 * s, y + 3.4 * s], [x - 6.4 * s, y + 8 * s], [x - 6 * s, y + 14 * s], [x - 3.4 * s, y + 18 * s], [x + 3.4 * s, y + 18 * s], [x + 6 * s, y + 14 * s], [x + 6.4 * s, y + 8 * s], [x + 3.4 * s, y + 3.4 * s]]), { f: hex('#c8482c'), rund: 4 * s, ao: 0.4, aoR: 2 }).leuchte((X, Y) => { const q = 0.3 + 0.75 * Math.exp(-(((X - x) / (4.4 * s)) ** 2) - ((Y - y - 11 * s) / (5.4 * s)) ** 2); return [q, q * 0.5, q * 0.18]; });
  for (let i = 0; i < 4; i++) { const Y = y + (6 + i * 3.2) * s, w = (i === 0 || i === 3 ? 5.2 : 6.3) * s; b.strich([[x - w, Y, 0.35], [x, Y + 0.7, 0.4], [x + w, Y, 0.35]], hex('#5c1712'), { a: 0.7 }); }
  for (const Y of [3.2, 18.4]) ring(b, x, y + Y * s, 3.6 * s, 0.9 * s, SCHWARZ.g, 0.5);
  b.licht(x, y + 11 * s, r, k, undefined, [1, 0.55, 0.26]);
}
export function bambus(b: Schildblatt, x: number, y: number, h: number, neig: number, seed: number): void {
  const t = ton('#8f9450', '#4c552c', '#cfd08a');
  b.form(glied([[x, y, 1.5], [x + neig * 0.5, y - h * 0.5, 1.4], [x + neig, y - h, 1.1]]), { f: fleck(t, seed, 5), rund: 1.2, ao: 0.4, aoR: 1.6, win: 1.5 });
  for (const v of [0.3, 0.62]) b.strich([[x + neig * v - 1.8, y - h * v, 0.5], [x + neig * v + 1.8, y - h * v, 0.5]], stimme(t, 0.8));
  const r = zufall(seed);
  for (let i = 0; i < 6; i++) { const v = 0.45 + r() * 0.55, s = r() < 0.5 ? -1 : 1, l = 5 + r() * 5; b.strich([[x + neig * v, y - h * v, 0.5], [x + neig * v + s * l * 0.5, y - h * v - 1.4, 1.25], [x + neig * v + s * l, y - h * v + 2.5, 0.2]], mix3(hex('#48602c'), hex('#8fa04c'), r())); }
}
export function sengoku(b: Schildblatt, zu: boolean): void {
  const dach = ton('#3a3532', '#1b1817', '#6d655e');
  balken(b, [0, 8], [0, -56], 2.7, 21, { ton: LACK });
  ring(b, 0, -12, 3, 1.2, SCHWARZ.g, 0.5);
  if (zu) rolle(b, { x: 0, y: -39.6, w: 13.6, r: 5.2, tuch: JADE, vorn: ton('#33463f', '#18231f', '#5f7a6a'), borte: hex('#e6d3a4'), band: LACK.g, stab: SCHWARZ.g, knauf: SCHWARZ.h, seed: 15, zipfel: 10.5 });
  giebel(b, 0, -49.6, 21, 10, 2, dach, 3, 1);
  b.strich([[-2.4, -60.6, 1.5], [2.4, -60.6, 1.5]], stimme(LACK, 0.1), { ao: 0.4, aoR: 1.4 });
  lampion(b, 18.4, -49.6, 0.96, 80, 1.4);
  bambus(b, -11, 5, 21, -4, 5); fussgras(b, -12, 11, 12, 13, 7);
}
