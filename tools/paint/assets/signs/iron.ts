// Eisenstollen: genietetes Eisen, Rolle aus Lamellen, Glut dahinter.
import { fbm, glatt, glied, hex, kurve, mix3, type Pt, type RGB } from '../../core';
import { EISEN, stimme } from '../shared/build/materials';
import { fleck, niete, ton, type P, type Schildblatt } from './kit';

export const ROST = ton('#5a4a44', '#2b2422', '#8d7467'), GLUT: RGB = [1, 0.46, 0.12];

export function lamellen(b: Schildblatt, x: number, y: number, w: number, r: number): void {
  // Rolltor: Walze aus Eisenlatten, unten hängt die erste Latte heraus
  b.form([[x - w * 0.95, y], [x + w * 0.95, y], [x + w * 0.95, y + r + 4.6], [x - w * 0.95, y + r + 4.6]], { f: fleck(EISEN, 7, 4), rund: 1.6, ao: 0.4, aoR: 2, glanz: 0.5 });
  b.strich([[x - w * 0.93, y + r + 3.8, 0.7], [x + w * 0.93, y + r + 3.8, 0.7]], hex('#ff8a34')).leuchte([0, 0, 0], 0);
  b.form(glied([[x - w * 0.9, y + r + 3.9, 0.6], [x + w * 0.9, y + r + 3.9, 0.6]]), { f: hex('#ff9a3c'), rund: 0.6, ao: 0 }).leuchte([0.95, 0.42, 0.1]);
  b.form(glied([[x - w, y, r], [x + w, y, r]]), { f: fleck(EISEN, 3, 5, 1.6), rund: r * 0.95, ao: 0.6, aoR: 3, glanz: 0.75, win: 0 });
  for (const v of [-0.62, -0.2, 0.24, 0.66]) b.wulst(glied([[x - w, y + r * v, 0.5], [x + w, y + r * v, 0.5]]), -1, 0.7, -0.7);
  for (const s of [-1, 1]) { b.form(kurve(Array.from({ length: 12 }, (_v, i): Pt => [x + s * (w + 0.8) + Math.cos((i / 12) * 6.283) * r * 0.42, y + Math.sin((i / 12) * 6.283) * r * 1.16])), { f: fleck(ROST, 4, 4), rund: 1.4, glanz: 0.6, ao: 0.5, aoR: 2 }); niete(b, x + s * (w + 1.2), y, r * 0.3, stimme(EISEN, 0.8)); }
}
export function kette(b: Schildblatt, p0: P, p1: P, durch: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t + durch * 4 * t * (1 - t), w = Math.atan2(p1[1] - p0[1] + durch * 4 * (1 - 2 * t), p1[0] - p0[0]), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / n * 0.62, c = Math.cos(w) * l, s = Math.sin(w) * l;
    if (i % 2) b.strich([[x - c, y - s, 0.85], [x + c, y + s, 0.85]], stimme(EISEN, 0.35), { glanz: 0.8, ao: 0.4, aoR: 1 });
    else { const nx = -s / l * 1.7, ny = c / l * 1.7; for (const q of [-1, 1]) b.strich([[x - c, y - s, 0.6], [x + nx * q, y + ny * q, 0.7], [x + c, y + s, 0.6]], stimme(EISEN, q < 0 ? 0.5 : -0.1), { glanz: 0.8, ao: 0.3, aoR: 1 }); }
  }
}
export function eisen(b: Schildblatt, zu: boolean): void {
  const blech = fleck(EISEN, 11, 9, 1.7), rost = (x: number, y: number): RGB => mix3(blech(x, y), hex('#6b4030'), 0.55 * glatt(0.52, 0.72, fbm(x / 9, y / 13, 3, 8)));
  b.form(kurve([[-11, 8, 1], [-9, -2, 1], [9, -2, 1], [11, 8, 1]]), { f: rost, rund: 2, glanz: 0.5, ao: 0.4 });
  b.form([[-4, 2], [-3.6, -57], [3.6, -57], [4, 2]], { f: rost, rund: 2, glanz: 0.55, ao: 0.4, aoR: 3 });
  for (const y of [-51, -25, -15]) niete(b, 0, y, 1.1, stimme(EISEN, 0.8));
  b.form([[-14, -52.4], [14, -52.4], [14, -56], [-14, -56]], { f: blech, rund: 1.4, glanz: 0.7, ao: 0.5, aoR: 2 });
  for (const q of [-1, 1]) b.form([[q * 13 - 1.6, -53], [q * 13 + 1.6, -53], [q * 13 + 1.2, -40], [q * 13 - 1.2, -40]], { f: rost, rund: 1, glanz: 0.6, ao: 0.3, aoR: 1.4 });
  b.form(kurve([[-3.4, -56, 1], [0, -64, 1], [3.4, -56, 1]]), { f: blech, rund: 1.4, glanz: 0.8, ao: 0.3 });
  if (zu) lamellen(b, 0, -40, 14, 6);
  kette(b, [15, -40], [15.6, -12], 0, 9); b.form(kurve([[12.8, -12, 1], [18.4, -12, 1], [17.6, -4, 1], [13.6, -4, 1]]), { f: blech, rund: 1.4, glanz: 0.7, ao: 0.4, aoR: 1.4 });
  // Glut im Fuß
  b.form([[-6.4, 1.4], [-6, -0.6], [6, -0.6], [6.4, 1.4]], { f: hex('#ff8a30'), rund: 0.8, ao: 0 }).leuchte([1, 0.44, 0.1]);
  b.licht(0, -27, 56, 1.7, undefined, GLUT); b.licht(0, 1, 44, 1.4, undefined, GLUT);
}
