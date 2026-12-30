// Die großen Schilder vor den Gattern der Reittiere in den Tiefen (B-1433): Höhle, Eisenstollen, Kristallhöhle; wie `gate-surface.ts`.
import { fbm, glatt, glied, hex, klemme, kurve, mix3, zufall, type RGB } from '../../core';
import { kristall } from '../shared/build/crystals';
import { EISEN, SEIL, stimme } from '../shared/build/materials';
import { HOEHLENGRAS, HOEHLENSTEIN, KNOCHEN, pilz, tropf, TUERKIS } from './cave';
import { FELS, fels, SILBER } from './crystal';
import { GLUT, kette, lamellen } from './iron';
import { bodenschatten, fleck, geroell, niete, rolle, ton, type P, type Schildblatt } from './kit';

/** Knochen von `p0` nach `p1` mit zwei Köpfen. */
function knochen(b: Schildblatt, p0: P, p1: P, d: number): void {
  b.form(glied([[...p0, d * 0.9], [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, d * 0.7], [...p1, d * 0.9]]), { f: fleck(KNOCHEN, 6, 5), rund: d * 0.8, ao: 0.5, aoR: 2 });
  for (const [q, s] of [[p0, -1], [p1, 1]] as [P, number][]) { const w = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); for (const e of [-1, 1]) niete(b, q[0] + Math.cos(w) * s * d * 0.5 - Math.sin(w) * e * d, q[1] + Math.sin(w) * s * d * 0.5 + Math.cos(w) * e * d, d * 0.95, stimme(KNOCHEN, 0.2), 0.2); }
}

export function hoehleGatter(b: Schildblatt, zu: boolean): void {
  const FELL = ton('#7d6248', '#3f2e22', '#b0906a'), haare = (x: number, y: number, w: number, r: number, n: number, seed: number) => { const z = zufall(seed); for (let i = 0; i < n; i++) { const X = x + (z() - 0.5) * 2 * w, Y = y + (z() - 0.5) * 1.7 * r; b.strich([[X, Y, 0.5], [X + (z() - 0.5) * 2, Y + 2.6, 0.2]], stimme(FELL, (z() - 0.4) * 2)); } };
  for (const x of [-40, 41]) bodenschatten(b, x, 21, 4.5);
  tropf(b, -39, 12, 104, 4); tropf(b, 40, 11.4, 97, 9); tropf(b, -49, 6.4, 30, 3); tropf(b, 50, 6.4, 38, 6);
  b.grund(kurve([[-35, -18, 1], [-26, -21], [-10, -17.4], [6, -20.4], [22, -17], [36, -19.6, 1], [34.4, -40], [36.6, -72, 1], [14, -69.6], [-8, -72.4], [-36.4, -70, 1], [-34.4, -46]], true, 4), { f: (x, y) => mix3(hex('#6a4c34'), hex('#3a281c'), klemme(fbm(x / 9, y / 9, 3, 5) * 0.9 + 0.3 * Math.hypot(x / 34, (y + 45) / 28))), rund: 3, ao: 0.6, aoR: 4 });
  for (const [x, y, X, Y] of [[-35.2, -69, -39, -73], [35.4, -71, 39, -75], [-33.6, -19.4, -41, -16], [34.8, -20.6, 42, -17]]) b.strich([[x, y, 1], [X, Y, 1.1]], SEIL, { ao: 0.4, aoR: 1.2 });
  if (zu) rolle(b, { x: 0, y: -82, w: 27, r: 7.4, tuch: FELL, band: SEIL, stab: KNOCHEN.d, knauf: stimme(KNOCHEN, 0.3), borte: stimme(FELL, 0.8), seed: 41, zipfel: 3, glanz: 0.2 });
  if (zu) haare(0, -82, 26, 7, 120, 3);
  knochen(b, [-41, -93], [42, -95], 2.4);
  if (zu) for (const s of [-1, 1]) b.strich([[s * 15 - 0.5, -96, 1.1], [s * 15 + 0.8, -84, 1.4], [s * 15 - 0.5, -74.6, 1.1]], SEIL, { ao: 0.5, aoR: 1.4 });
  pilz(b, -45, 4, 23, 9.6, -0.1); pilz(b, 46, 4.4, 16, 7.6, 0.12);
  geroell(b, [[-54, 4.6, 3.6], [-46, 6, 4.6], [-35, 5.4, 5], [-27, 6.2, 3], [28, 5.6, 3.6], [37, 6, 5.2], [47, 5.6, 4.4], [55, 4.6, 3]], HOEHLENSTEIN, 21);
  for (const [v, h, n] of [[-59, -20, 28], [22, 60, 28]]) geroell(b, [], HOEHLENSTEIN, n + h, { von: v, bis: h, n, f: HOEHLENGRAS, h: 11 });
  pilz(b, -31, 5.4, 11.6, 6, 0.12); pilz(b, 34, 5.6, 8.4, 4.8, -0.1);
  b.licht(-44, -20, 120, 1.3, undefined, TUERKIS); b.licht(44, -12, 100, 1.2, undefined, TUERKIS);
}

export function eisenGatter(b: Schildblatt, zu: boolean): void {
  const blech = fleck(EISEN, 11, 9, 1.7), rost = (x: number, y: number): RGB => mix3(blech(x, y), hex('#6b4030'), 0.55 * glatt(0.52, 0.72, fbm(x / 9, y / 13, 3, 8)));
  for (const s of [-1, 1]) { b.form(kurve([[s * 33 - 9, 9, 1], [s * 33 - 7, 0, 1], [s * 33 + 7, 0, 1], [s * 33 + 9, 9, 1]]), { f: rost, rund: 2, glanz: 0.5, ao: 0.4 }); b.form([[s * 33 - 4.6, 3], [s * 33 - 4.2, -98], [s * 33 + 4.2, -98], [s * 33 + 4.6, 3]], { f: rost, rund: 2.2, glanz: 0.55, ao: 0.4, aoR: 3 }); }
  b.grund([[-38, -17], [-39.4, -19], [-39.4, -70], [-38, -72], [38, -72], [39.4, -70], [39.4, -19], [38, -17]], { f: rost, rund: 2.6, glanz: 0.5, ao: 0.6, aoR: 4, win: 0.2 });
  b.form([[-35.2, -23], [-35.2, -66], [35.2, -66], [35.2, -23]], { f: fleck(ton('#2c2a2e', '#141216', '#4c464a'), 6, 7), rund: 1.6, flach: -0.8, ao: 0, glanz: 0.35 });
  for (const s of [-1, 1]) for (const y of [-20, -34, -55, -69]) niete(b, s * 37.3, y, 1.25, stimme(EISEN, 0.8));
  for (const x of [-22, -7.4, 7.4, 22]) for (const y of [-20, -69]) niete(b, x, y, 1.1, stimme(EISEN, 0.7));
  // Zahl aus dem Blech geschnitten, dahinter Glut
  if (zu) lamellen(b, 0, -85, 27, 7.4);
  b.form([[-41, -96.4], [-41, -102], [41, -102], [41, -96.4]], { f: rost, rund: 2, glanz: 0.6, ao: 0.6, aoR: 3 });
  for (const s of [-1, 1]) { niete(b, s * 33, -99.2, 1.7, stimme(EISEN, 0.8)); b.form(kurve([[s * 33 - 5, -102, 1], [s * 33, -110, 1], [s * 33 + 5, -102, 1]]), { f: blech, rund: 2, glanz: 0.8, ao: 0.3 }); }
  kette(b, [-41, -99], [-43, -40], 0, 15); kette(b, [41, -99], [43, -34], 0, 16);
  for (const s of [-1, 1]) b.form(kurve([[s * 43 - 3.4, s < 0 ? -40 : -34, 1], [s * 43 + 3.4, s < 0 ? -40 : -34, 1], [s * 43 + 2.6, s < 0 ? -30 : -24, 1], [s * 43 - 2.6, s < 0 ? -30 : -24, 1]]), { f: blech, rund: 1.6, glanz: 0.7, ao: 0.4, aoR: 1.4 });
  b.licht(8, -46, 66, 1.0, undefined, GLUT); b.licht(-26, -74, 46, 1.1, undefined, GLUT); b.licht(26, -74, 46, 1.1, undefined, GLUT); b.licht(-33, 2, 46, 0.7, undefined, GLUT); b.licht(33, 2, 46, 0.7, undefined, GLUT);
}

export function kristallGatter(b: Schildblatt, zu: boolean): void {
  const TUCH = ton('#4a5c94', '#232c56', '#95acdc'), C: RGB = [0.36, 0.82, 1];
  const platte = (p: P[], hell: number) => {
    b.form(p, { f: (x, y) => mix3(hex('#1d5c92'), hex('#8fe4f6'), klemme(fbm(x / 10 + y / 16, y / 30, 3, 6) * 1.1 - 0.12)), rund: 3, glanz: 0.9, ao: 0.4, aoR: 4, win: 1.2 }).leuchte((x, y) => { const k = hell * (0.4 + 0.9 * fbm(x / 9 + y / 14, y / 22, 3, 6)); return [C[0] * k, C[1] * k, C[2] * k]; });
  };
  kristall(b, { x: -39, y: 5, h: 104, b: 8, seed: 13, neig: -0.06, k: 0.75 }); kristall(b, { x: 40, y: 5, h: 90, b: 7.4, seed: 17, neig: 0.07, k: 0.75 });
  platte([[-36, -12], [-40.4, -26], [-38.6, -66], [-32, -73], [32, -74], [39.4, -65], [40.4, -24], [35, -12]], 0.3);
  b.grund([[-33.6, -20], [-35.6, -28], [-34.6, -62], [-31, -67], [31, -67.6], [35, -61], [35.6, -26], [32.4, -20]], { f: (x, y) => mix3(hex('#0e2450'), hex('#1f4a84'), fbm(x / 9, y / 12, 3, 9)), rund: 2, flach: -0.8, ao: 0, glanz: 0.6 });
  if (zu) rolle(b, { x: 0, y: -86, w: 27, r: 7, tuch: TUCH, borte: stimme(SILBER, 0.9), band: stimme(SILBER, 0.6), stab: SILBER.g, knauf: stimme(SILBER, 0.9), seed: 61, zipfel: 5.4 });
  fels(b, 0, 10, 48, 21, 4);
  kristall(b, { x: 45, y: 7, h: 34, b: 5, seed: 5, neig: 0.3, k: 0.9 }); kristall(b, { x: -46, y: 7, h: 27, b: 4.4, seed: 8, neig: -0.34, k: 0.9 }); kristall(b, { x: -39, y: 8, h: 16, b: 3, seed: 9, neig: -0.2, k: 0.9 });
  geroell(b, [[-47, 8, 4], [-36, 9, 5], [-24, 8.6, 3.6], [-10, 9.4, 5], [4, 8.8, 3.4], [16, 9.4, 4.8], [29, 8.8, 4], [40, 9.2, 5], [50, 8, 3]], FELS, 9);
  b.licht(0, -46, 74, 0.5, undefined, C); b.licht(0, -96, 56, 0.5, undefined, C); b.licht(0, -6, 60, 0.5, undefined, C);
}
