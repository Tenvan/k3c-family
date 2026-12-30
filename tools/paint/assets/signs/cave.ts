// Höhle: Tropfstein, Fellrolle mit Knochen, Leuchtpilze.
import { glatt, glied, hash2, hex, klemme, kurve, mix3, zufall, type Pt, type RGB } from '../../core';
import { SEIL, stimme } from '../shared/build/materials';
import { bodenschatten, fleck, geroell, rolle, ton, type Schildblatt } from './kit';

export const TROPF = ton('#8f9a90', '#4c5a56', '#c6cfbe'), TUERKIS: RGB = [0.3, 0.95, 0.86];

export function pilz(b: Schildblatt, x: number, y: number, h: number, r: number, w: number): void {
  b.form(glied([[x, y, r * 0.2], [x + w * h * 0.5, y - h * 0.5, r * 0.17], [x + w * h, y - h, r * 0.16]]), { f: hex('#a9d8cc'), rund: 1, ao: 0.4, aoR: 1.6 }).leuchte([0.08, 0.28, 0.26]);
  const X = x + w * h, Y = y - h;
  b.form(kurve([[X - r, Y + r * 0.16, 1], [X - r * 0.74, Y - r * 0.5], [X, Y - r * 0.82], [X + r * 0.74, Y - r * 0.5], [X + r, Y + r * 0.16, 1], [X, Y + r * 0.3]]), { f: hex('#4fb8ab'), rund: r * 0.5, ao: 0.4, aoR: 2, glanz: 0.4 }).leuchte((_u, v) => { const k = 0.3 + 0.75 * klemme((v - Y + r * 0.7) / r); return [TUERKIS[0] * k, TUERKIS[1] * k, TUERKIS[2] * k]; });
}
export const HOEHLENSTEIN = ton('#6d6350', '#35302a', '#a59a7f'), HOEHLENGRAS: [RGB, RGB] = [hex('#3d4527'), hex('#7d8046')];
export const KNOCHEN = ton('#d8c9a4', '#8d7a56', '#f6ecd0');
export function tropf(b: Schildblatt, x: number, w: number, h: number, seed: number): void {
  const p: Pt[] = [], q: Pt[] = [], z = (n: number) => hash2(n, seed, 5);
  for (let i = 0; i <= 6; i++) { const v = i / 6, br = w * (1 - 0.93 * v ** 0.75) * (1 + 0.1 * Math.sin(i * 2.6 + seed)); p.push([x - br + (hash2(i, seed) - 0.5) * 1.6, -h * v]); q.unshift([x + br + (hash2(i, seed + 1) - 0.5) * 1.6, -h * v]); }
  // Der Fuß läuft breit und ungleich in den Boden aus
  const fuss: Pt[] = [[x + w * 1.24, 2.4 + 2 * z(1)], [x + w * 0.7, 5 + 2.4 * z(2)], [x + w * 0.1, 3.6 + 2 * z(3)], [x - w * 0.55, 5.4 + 2.2 * z(4)], [x - w * 1.22, 2 + 2 * z(5)]];
  b.form(kurve([...p, ...q, ...fuss], true, 5), { f: (X, Y) => { const c = fleck(TROPF, seed, 5)(X, Y), n = glatt(-9, 5, Y + 3 * hash2(X | 0, seed)); return mix3(c, hex('#4a4232'), 0.8 * n); }, rund: w * 0.7, ao: 0.4, aoR: 4 });
  for (let i = 1; i < 6; i++) { const y = (-h * i) / 6.4 + 2, br = w * (1 - 0.93 * (i / 6.4) ** 0.75); b.wulst(glied([[x - br, y - 1, 0.8], [x, y + 2, 1.4], [x + br, y - 1, 0.8]]), i % 2 ? 0.9 : -0.8, 1.3, i % 2 ? 0.12 : -0.26); }
}
export function hoehle(b: Schildblatt, zu: boolean): void {
  const FELL = ton('#7d6248', '#3f2e22', '#b0906a'), haare = (x: number, y: number, w: number, r: number, n: number, seed: number) => { const z = zufall(seed); for (let i = 0; i < n; i++) { const X = x + (z() - 0.5) * 2 * w, Y = y + (z() - 0.5) * 1.7 * r; b.strich([[X, Y, 0.5], [X + (z() - 0.5) * 2, Y + 2.6, 0.2]], stimme(FELL, (z() - 0.4) * 2)); } };
  const bein = fleck(KNOCHEN, 6, 5);
  for (const q of [-1, 1]) b.form(glied([[0, -20, 2.6], [q * 7, -30, 2.4], [q * 12.4, -44, 2], [q * 11, -56, 1.4], [q * 7.4, -63, 0.4]]), { f: bein, rund: 2, ao: 0.4, aoR: 2, win: 1.4 });
  for (const q of [-1, 1]) b.form(glied([[q * 12.2, -46, 1.6], [q * 17, -53, 1.1], [q * 18.4, -60, 0.3]]), { f: bein, rund: 1.4, ao: 0.4, aoR: 1.6 });
  b.form(glied([[-1, 6, 4], [0.6, -10, 3.4], [0, -23, 3.3]]), { f: bein, rund: 3, ao: 0.4, aoR: 2, win: 1.5 });
  for (const y of [-19, -21.4, -23.8]) b.strich([[-3.6, y, 0.9], [0, y + 1, 1.1], [3.6, y - 0.4, 0.9]], SEIL, { ao: 0.4, aoR: 1 });
  bodenschatten(b, 0, 23, 4.5); tropf(b, -10, 7, 15, 3); tropf(b, 9, 8, 11, 7);
  if (zu) rolle(b, { x: 0, y: -36.5, w: 14, r: 5.8, tuch: FELL, band: SEIL, stab: KNOCHEN.d, knauf: stimme(KNOCHEN, 0.3), borte: stimme(FELL, 0.8), seed: 41, zipfel: 8, glanz: 0.2 });
  if (zu) { haare(0, -36.5, 13, 5.4, 60, 3); haare(0, -27, 12, 4, 34, 5); }
  if (zu) for (const s of [-0.46, 0.46]) b.strich([[s * 14 - 0.5, -42.4, 1], [s * 14 + 0.8, -36.5, 1.25], [s * 14 - 0.5, -30.6, 1]], SEIL, { ao: 0.5, aoR: 1.4 });
  pilz(b, -14, 4, 14, 6.6, -0.12); pilz(b, 14.6, 4.4, 9.4, 5, 0.2);
  geroell(b, [[-18.6, 4.4, 3.2], [-8, 5.6, 3.6], [2.6, 5, 4.2], [11, 6, 3], [18.8, 4.6, 2.8], [-1.6, 7, 2]], HOEHLENSTEIN, 11, { von: -23, bis: 23, n: 30, f: HOEHLENGRAS, h: 9 });
  pilz(b, -5, 5, 6.4, 3.6, 0.1);
  b.licht(-15, -12, 76, 1.3, undefined, TUERKIS); b.licht(14, -6, 50, 1, undefined, TUERKIS);
}
