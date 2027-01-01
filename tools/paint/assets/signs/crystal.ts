// Kristallhöhle: geschliffene Platte im Fels, Silbertuch, eigenes Licht.
import { glied, zufall, type RGB } from '../../core';
import { kristall } from '../shared/build/crystals';
import { stimme } from '../shared/build/materials';
import { fleck, geroell, rolle, ton, type P, type Schildblatt } from './kit';

export const FELS = ton('#4c5570', '#232a42', '#8691b4'), SILBER = ton('#7f93b8', '#3b4a72', '#cfe0f6');

export function fels(b: Schildblatt, x: number, y: number, w: number, h: number, seed: number): void {
  const r = zufall(seed), p: P[] = [[x - w, y]], n = 6;
  for (let i = 0; i <= n; i++) p.push([x - w * 0.92 + (i / n) * w * 1.84 + (r() - 0.5) * w * 0.16, y - h * (0.45 + 0.6 * Math.sin((i / n) * 2.9 + 0.12)) * (0.8 + r() * 0.35)]);
  p.push([x + w, y]);
  b.form(p, { f: fleck(FELS, seed, 6), rund: 3, ao: 0.4, aoR: 4 });
  for (let i = 1; i < n; i++) b.wulst(glied([[p[i + 1][0], p[i + 1][1], 0.5], [p[i + 1][0] + (r() - 0.5) * 8, y, 1]]), i % 2 ? -0.9 : 0.8, 1.4, i % 2 ? -0.35 : 0.2);
}
export function kristallhoehle(b: Schildblatt, zu: boolean): void {
  const TUCH = ton('#4a5c94', '#232c56', '#95acdc'), C: RGB = [0.36, 0.82, 1];
  kristall(b, { x: -1, y: 4, h: 64, b: 9.4, seed: 3, neig: 0.03, k: 0.8 });
  if (zu) rolle(b, { x: 0, y: -36, w: 14.4, r: 5.6, tuch: TUCH, borte: stimme(SILBER, 0.9), band: stimme(SILBER, 0.6), stab: SILBER.g, knauf: stimme(SILBER, 0.9), seed: 61, zipfel: 9.6 });
  fels(b, 0, 9, 17, 14, 4);
  kristall(b, { x: 14, y: 5, h: 19, b: 3.4, seed: 5, neig: 0.3, k: 0.9 }); kristall(b, { x: -14, y: 6, h: 14, b: 2.8, seed: 8, neig: -0.34, k: 0.9 });
  geroell(b, [[-16, 7, 3], [-8, 8, 3.8], [1.6, 7.6, 3], [9.6, 8.2, 4], [17.4, 7, 2.8]], FELS, 6);
  b.licht(0, -54, 46, 0.7, undefined, C); b.licht(0, -8, 44, 0.5, undefined, C);
}
