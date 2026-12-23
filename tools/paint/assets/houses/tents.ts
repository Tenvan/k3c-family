// Zelte der Landstreicher: Firstzelt mit durchhängender Bahn wie im Vorbild und Spitzzelt aus Stangen; Leinwand in drei Tönen je Biom.
import { fbm, glatt, glied, kurve, mix3, type Gl, type Pt, type RGB } from '../../core';
import { LEINEN, SEIL, SEIL_D, stimme, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { maser } from './tones';
import { stange } from './timber';

/** Leinwand eines Bioms: Bahn, Innenseite des Eingangs, Flicken. */
export interface Zeltstoff { bahn: Ton; innen: RGB; flicken: RGB[]; nass: RGB }

export const WALDZELT: Zeltstoff = { bahn: LEINEN, innen: [0.5, 0.28, 0.14], flicken: [[0.62, 0.45, 0.32], [0.5, 0.54, 0.42]], nass: [0.36, 0.32, 0.21] };
export const HOEHLENZELT: Zeltstoff = { bahn: { g: [0.5, 0.49, 0.53], d: [0.26, 0.26, 0.32], h: [0.7, 0.69, 0.72] }, innen: [0.52, 0.32, 0.17], flicken: [[0.42, 0.5, 0.62], [0.64, 0.52, 0.4]], nass: [0.24, 0.27, 0.32] };
export const DUNKELZELT: Zeltstoff = { bahn: { g: [0.36, 0.22, 0.19], d: [0.17, 0.1, 0.1], h: [0.54, 0.36, 0.29] }, innen: [0.62, 0.34, 0.14], flicken: [[0.58, 0.44, 0.3], [0.42, 0.36, 0.42]], nass: [0.15, 0.1, 0.1] };

const bahn = (z: Zeltstoff, s: number, hell = 0) => (x: number, y: number): RGB => mix3(stimme(z.bahn, (fbm(x / 30 + s, y / 24, 3, s) - 0.5) * 1.6 + hell), z.nass, 0.5 * glatt(-30, 4, y));

/** Aufgenähter Flicken mit groben Stichen. */
function flicken(h: Haus, x: number, y: number, b: number, f: RGB): void {
  h.form(kurve([[x - b, y - b, 1], [x + b * 0.9, y - b * 0.85, 1], [x + b, y + b, 1], [x - b * 0.8, y + b * 0.9, 1]]), { f, rund: 1, ao: 0.22, aoR: 1.2, win: 0.4 });
  for (let i = 0; i < 4; i++) for (const q of [-0.9, 0.95]) h.strich([[x - b * 0.7 + i * b * 0.46, y + q * b - 1.2, 0.42], [x - b * 0.7 + i * b * 0.46, y + q * b + 1.2, 0.42]], [f[0] * 0.5, f[1] * 0.5, f[2] * 0.5], { ao: 0 });
}

/** Firstzelt: (X, 0) = Mitte, `k` Größe, Eingang nach rechts, mit `seite` = -1 nach links. Innen glimmt warmes Licht. */
export function firstzelt(h: Haus, X: number, k: number, z: Zeltstoff, s: number, seite = 1): void {
  const P = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [X + x * k * seite, y > 0 ? y : y * k * 1.24, e]), G = (p: Gl[]): Gl[] => p.map(([x, y, d]) => [X + x * k * seite, y > 0 ? y : y * k * 1.24, d * Math.max(0.8, k)]);
  for (const [i, p] of ([[[-56, 0, 2.3], [-47, -124, 1.8]], [[26, 0, 2.3], [40, -132, 1.9]], [[66, -2, 2.5], [30, -131, 1.9]], [[-86, 0, 2.1], [-54, -122, 1.7]]] as Gl[][]).entries()) stange(h, G(p), s + i);
  h.strich(G([[34, -118, 0.8], [66, -56, 0.8], [88, 1, 0.8]]), SEIL).strich(G([[-50, -112, 0.8], [-80, -52, 0.8], [-100, 1, 0.8]]), SEIL);
  for (const x of [88, -100]) stange(h, G([[x + 2, 4, 1.6], [x - 1, -7, 1.4]]), s + 9);
  h.form(kurve(P([[33, -114, 1], [4, 2, 1], [66, 2, 1]])), { f: (_x, y) => mix3([0.13, 0.08, 0.07], z.innen, glatt(-100, 0, y) * 0.8), rund: 8, lk: 0.6 });
  h.leuchte((_x, y) => { const v = glatt(-86, -8, y) * 0.34; return [z.innen[0] * v, z.innen[1] * v * 0.8, z.innen[2] * v * 0.6]; });
  h.form(kurve(P([[18, 0], [24, -11], [40, -14], [54, -10], [58, 1]])), { f: stimme({ g: z.flicken[1], d: z.nass, h: z.bahn.h }, 0), rund: 5, lk: 0.7, ao: 0.4, aoR: 3 });
  h.form(kurve(P([[34, -117, 1], [12, -109], [-14, -105], [-36, -107], [-50, -112, 1], [-62, -78], [-76, -38], [-92, 2, 1], [-66, 5], [-40, 1], [-14, 5], [6, 3, 1], [12, -30], [24, -76]])), { f: bahn(z, s), rund: 22 * k, ao: 0.4, aoR: 6, win: (x) => 1.57 + (0.28 - (x - X) / 300) * seite });
  for (const [p, v] of [[[[-34, -104, 1], [-46, -60, 3], [-58, 0, 4]], 1], [[[-20, -102, 1], [-26, -56, 3], [-30, 2, 4]], -1], [[[-6, -104, 1], [-8, -60, 3], [-12, 2, 4]], 1], [[[8, -108, 1], [2, -60, 2.4], [-2, 2, 3]], -1], [[[-44, -108, 1], [-62, -50, 3], [-76, 0, 3]], -1], [[[-40, -98, 2], [-14, -88, 3], [18, -98, 2]], -0.8]] as [Gl[], number][]) h.wulst(glied(G(p)), v * 0.5, 4 * k, v * 0.14);
  h.strich(G([[-8, -100, 0.6], [-16, -50, 0.6], [-22, 0, 0.6]]), stimme(z.bahn, -1));
  for (const [i, [x, y, b]] of [[-50, -34, 8], [2, -62, 6]].entries()) flicken(h, X + x * k * seite, y * k * 1.24, b * k, z.flicken[i]);
  h.form(kurve(P([[34, -118, 1], [26, -70], [14, -30], [4, 3, 1], [20, 3], [28, -22], [33, -56]])), { f: bahn(z, s + 1, -0.1), rund: 5, ao: 0.4, aoR: 3 });
  h.form(kurve(P([[33, -118, 1], [46, -80], [58, -38], [74, 3, 1], [64, 4], [52, -8], [50, -40], [42, -70]])), { f: bahn(z, s + 2, 0.5), rund: 5, ao: 0.4, aoR: 3 });
  h.strich(G([[34, -120, 2.8], [36, -114, 2.8]]), SEIL).strich(G([[-51, -114, 2.4], [-49, -109, 2.4]]), SEIL);
}

/** Spitzzelt aus gekreuzten Stangen, Eingang vorn in der Mitte; b breit, hoch Punkte. */
export function spitzzelt(h: Haus, X: number, b: number, hoch: number, z: Zeltstoff, s: number): void {
  const w = b / 2, o = -hoch * 0.86;
  for (const [i, q] of [-0.24, 0.12, 0.28, -0.06].entries()) stange(h, [[X - q * w * 0.5, o + 12, 1.9], [X + q * w, -hoch - (i % 2) * 5, 1.4]], s + i);
  h.form(kurve([[X - 5, o, 1], [X + 5, o, 1], [X + w * 0.5, -hoch * 0.42], [X + w, 1, 1], [X + w * 0.4, 5], [X - w * 0.36, 5], [X - w, 1, 1], [X - w * 0.5, -hoch * 0.42]]), { f: bahn(z, s), rund: w * 0.62, ao: 0.4, aoR: 5, win: (x) => 1.57 - ((x - X) / w) * 0.36 });
  for (const [u, v] of [[-0.78, 0.8], [-0.52, -1], [0.5, 0.9], [0.76, -0.9]]) h.wulst(glied([[X + u * 4, o + 4, 0.8], [X + u * w * 0.48, -hoch * 0.44, 2.2], [X + u * w * 0.95, 2, 3]]), v * 0.6, 3, v * 0.15);
  h.form(kurve([[X + 1, o * 0.62, 1], [X + w * 0.3, 3, 1], [X - w * 0.26, 3, 1]], true, 4), { f: (_x, y) => mix3([0.12, 0.08, 0.07], z.innen, glatt(o * 0.6, 0, y) * 0.8), rund: 4, lk: 0.6, ao: 0.4, aoR: 3 });
  h.leuchte((_x, y) => { const v = glatt(o * 0.55, -4, y) * 0.34; return [z.innen[0] * v, z.innen[1] * v * 0.8, z.innen[2] * v * 0.6]; });
  h.form(kurve([[X + 1, o * 0.66, 1], [X + w * 0.36, -hoch * 0.12], [X + w * 0.5, 3, 1], [X + w * 0.28, 4, 1], [X + w * 0.2, -hoch * 0.18]]), { f: bahn(z, s + 2, 0.5), rund: 3, ao: 0.5, aoR: 3 });
  h.strich([[X - 6, o + 1, 2], [X + 6, o + 1, 2]], SEIL_D, { ao: 0.5, aoR: 2 }).strich([[X - 6, o + 5, 1.8], [X + 6.5, o + 5, 1.8]], SEIL);
  flicken(h, X - w * 0.48, -hoch * 0.27, 6, z.flicken[0]);
}

/** Decken und Lumpen auf der Wäscheleine zwischen zwei Punkten. */
export function leine(h: Haus, [x0, y0, x1, y1]: [number, number, number, number], tuch: [number, number, number, Ton][], s: number): void {
  const lage = (u: number) => y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 7;
  h.strich([0, 0.25, 0.5, 0.75, 1].map((u): Gl => [x0 + (x1 - x0) * u, lage(u), 0.7]), SEIL);
  for (const [i, [u, b, l, t]] of tuch.entries()) {
    const x = x0 + (x1 - x0) * u, y = lage(u);
    h.form(kurve([[x - b / 2, y - 1, 1], [x + b / 2, y - 0.5, 1], [x + b * 0.46, y + l * 0.55], [x + b * 0.54, y + l, 1], [x + b * 0.1, y + l * 0.93], [x - b * 0.44, y + l * 1.03, 1], [x - b * 0.48, y + l * 0.5]]), { f: maser(s + i, t, 1.57), rund: 4, ao: 0.4, aoR: 3, win: 1.57 });
    for (const q of [-0.26, 0.2]) h.wulst(glied([[x + q * b, y + 1, 0.8], [x + q * b * 1.1, y + l * 0.9, 1.8]]), q > 0 ? 0.6 : -0.6, 2, q > 0 ? 0.12 : -0.12);
  }
}
