// Säulen, Bildfelder und Tempelschmuck Ägyptens.
import { fbm, glied, hex, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { stimme, type Stoff } from '../shared/build/materials';
import type { Bau } from '../shared/build/sheet';
import { zeichen } from '../things-worlds/carving';
import { LAPIS, NILBLAU, OCKER, OCKERROT, PALMHOLZ, TUERKIS } from './stuffs';

const mal = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Säule: Mitte x, Fuß y0, Oberkante y1, Halbmesser d; Kapitell als offene Papyrusdolde oder geschlossene Knospe. */
export function saeule(b: Bau, o: { x: number; y0: number; y1: number; d: number; stoff: Stoff; seed: number; kopf?: 'dolde' | 'knospe' | 'palme'; dunkel?: number }): void {
  const { x, y0, y1, d, stoff, seed } = o, k = 1 - (o.dunkel ?? 0), h = y0 - y1, kh = d * 2.5, hals = y1 + kh + d * 0.7, holz = stoff.nr === 1, t = holz ? PALMHOLZ : stoff.mauer, bunt = stoff.nr > 2;
  b.form([[x - d * 1.35, y0 + 1], [x - d * 1.25, y0 - d * 0.6], [x + d * 1.25, y0 - d * 0.6], [x + d * 1.35, y0 + 1]], { f: mal(stimme(stoff.mauer, 0.1), k), rund: 2, ao: 0.4, aoR: 3 });
  b.form(glied([[x, y0 - d * 0.5, d * 0.9], [x, y0 - h * 0.25, d], [x, hals, d * 0.8]]), { f: (X, Y) => mal(stimme(t, (fbm(X / 3, Y / 16, 2, seed) - 0.5) * 1.1), k), rund: d * 0.9, ao: 0.6, aoR: 5 });
  for (const u of [-0.5, 0, 0.5]) b.wulst(glied([[x + u * d, y0 - d, d * 0.12], [x + u * d * 0.86, hals + d, d * 0.12]]), -0.5, d * 0.3, -0.12);
  for (let i = 0; i < 4; i++) b.strich([[x - d * 0.86, hals + i * d * 0.34, d * 0.15], [x, hals + i * d * 0.34 + d * 0.12, d * 0.17], [x + d * 0.86, hals + i * d * 0.34, d * 0.15]], mal(bunt ? NILBLAU[i] : stimme(t, i % 2 ? 0.5 : -0.4), k));
  kapitell(b, x, y1, d, kh, o.kopf ?? 'dolde', mal(bunt ? mix3(TUERKIS.g, stoff.mauer.g, 0.25) : stimme(t, 0.2), k), bunt, k);
  b.form([[x - d * 1.1, y1 + d * 0.5], [x - d * 1.1, y1 - d * 0.1], [x + d * 1.1, y1 - d * 0.1], [x + d * 1.1, y1 + d * 0.5]], { f: mal(stimme(stoff.mauer, 0.3), k), rund: 1.4, ao: 0.4, aoR: 2 });
}

function kapitell(b: Bau, x: number, y: number, d: number, h: number, art: 'dolde' | 'knospe' | 'palme', f: RGB, bunt: boolean, k: number): void {
  const u = y + d * 0.5, p: Pt[] = art === 'knospe' ? [[x - d * 0.72, u + h, 1], [x - d * 1.2, u + h * 0.62], [x - d * 0.82, u, 1], [x + d * 0.82, u, 1], [x + d * 1.2, u + h * 0.62], [x + d * 0.72, u + h, 1]] : [[x - d * 0.72, u + h, 1], [x - d * 0.95, u + h * 0.5], [x - d * 1.75, u, 1], [x + d * 1.75, u, 1], [x + d * 0.95, u + h * 0.5], [x + d * 0.72, u + h, 1]];
  b.form(kurve(p, true, 7), { f, rund: d * 0.8, ao: 0.45, aoR: 3 });
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) / 2, oben = art === 'knospe' ? 0.7 : 1.5;
    b.strich([[x + v * d * 0.6, u + h * 0.95, d * 0.13], [x + v * d * 0.78, u + h * 0.5, d * 0.17], [x + v * d * oben, u + d * 0.2, d * 0.1]], mal(bunt ? NILBLAU[(i * 2) % 6] : f, bunt ? k : 0.72));
  }
}

/** Einfache Bildzeichen im Kasten -1 bis 1: Auge, Welle, Vogel, Feder, Sonne, Krug, Schlange, Leiter. */
const BILDER: [number, number][][][] = [
  [[[-0.9, 0], [-0.3, -0.45], [0.3, -0.42], [0.9, 0], [0.2, 0.3], [-0.4, 0.28], [-0.9, 0]], [[-0.05, 0], [0.1, 0]], [[0.1, 0.3], [0.3, 0.85]]],
  [[[-0.9, 0.1], [-0.45, -0.25], [0, 0.1], [0.45, -0.25], [0.9, 0.1]], [[-0.9, 0.6], [-0.45, 0.25], [0, 0.6], [0.45, 0.25], [0.9, 0.6]]],
  [[[-0.7, -0.6], [-0.3, -0.72], [-0.1, -0.2], [0.35, 0.2], [0.9, 0.4]], [[-0.1, -0.2], [-0.3, 0.3], [0.3, 0.4]], [[0, 0.4], [0, 0.9]]],
  [[[-0.1, 0.9], [-0.1, -0.5], [0.2, -0.9], [0.4, -0.5], [0.1, 0]]],
  [[[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]], [[-0.03, 0], [0.03, 0]]],
  [[[-0.3, -0.8], [-0.4, -0.3], [-0.45, 0.4], [0, 0.85], [0.45, 0.4], [0.4, -0.3], [0.3, -0.8], [-0.3, -0.8]]],
  [[[-0.9, 0.5], [-0.5, 0.5], [-0.2, 0], [0.2, 0.5], [0.6, 0.3], [0.7, -0.5], [0.9, -0.7]]],
  [[[-0.4, -0.8], [-0.4, 0.8]], [[0.4, -0.8], [0.4, 0.8]], [[-0.4, -0.3], [0.4, -0.3]], [[-0.4, 0.3], [0.4, 0.3]]],
];

/** Schriftspalte: n Zeichen untereinander ab (x, y), Kasten k. */
export function schrift(b: Bau, x: number, y: number, n: number, k: number, seed: number, f?: RGB): void {
  for (let i = 0; i < n; i++) zeichen(b, BILDER[Math.abs(seed * 3 + i * 5) % BILDER.length].map((z) => z.map(([u, v]): Gl => [x + u * k, y + i * k * 2.5 + v * k, k * 0.13 + 0.12])), f ?? [LAPIS.g, OCKERROT.g, TUERKIS.g][Math.abs(i + seed) % 3]);
}

/** Schreitende Königsfigur im versenkten Relief; `k` = Höhe, `q` Blickrichtung. */
export function koenigsbild(b: Bau, x: number, y: number, k: number, q: 1 | -1, bunt: boolean, wand: RGB): void {
  const g = (p: [number, number, number][]): Gl[] => p.map(([u, v, d]) => [x + q * u * k, y - v * k, d * k]), haut = bunt ? hex('#9c5a3a') : mal(wand, 0.66), tuch = bunt ? hex('#e8dcc0') : mal(wand, 0.8), kopf = bunt ? LAPIS.g : mal(wand, 0.6), form = (p: [number, number, number][], f: RGB) => b.form(glied(g(p)), { f, rund: 1.4, ao: 0.5, aoR: 1.8, flach: -0.4 });
  form([[-0.1, 0.02, 0.035], [-0.09, 0.3, 0.05], [-0.02, 0.46, 0.06]], haut);
  form([[0.2, 0.02, 0.035], [0.13, 0.28, 0.045], [0.02, 0.46, 0.06]], haut);
  b.form([[-0.075, 0.53], [-0.13, 0.3], [0.2, 0.27], [0.075, 0.53]].map(([u, v]): [number, number] => [x + q * u * k, y - v * k]), { f: tuch, rund: 1.6, ao: 0.5, aoR: 2, flach: -0.4 });
  for (const u of [-0.06, 0.02, 0.1]) b.wulst(glied(g([[u * 0.6, 0.51, 0.006], [u * 1.5, 0.3, 0.008]])), -0.6, 1, -0.2);
  form([[0, 0.54, 0.075], [0, 0.72, 0.115], [0, 0.76, 0.08]], haut);
  form([[0.06, 0.73, 0.035], [0.22, 0.64, 0.03], [0.34, 0.74, 0.026]], haut);
  form([[-0.07, 0.73, 0.035], [-0.13, 0.56, 0.03], [-0.08, 0.44, 0.026]], haut);
  form([[0.015, 0.84, 0.05], [0.035, 0.87, 0.045]], haut);
  form([[-0.05, 0.8, 0.045], [-0.03, 0.92, 0.065], [-0.08, 1.03, 0.045]], kopf);
  form([[0.36, 0.02, 0.012], [0.35, 1, 0.012]], bunt ? OCKER.g : mal(wand, 0.6));
}

/** Bunter Streifen aus Kästchen unter einem Gesims. */
export function farbband(b: Bau, x0: number, x1: number, y: number, h: number, s: Stoff, seed: number, dunkel = 0): void {
  const r = zufall(seed), k = 1 - dunkel;
  for (let x = x0, i = 0; x < x1 - 1; i++) {
    const w = Math.min(i % 4 === 3 ? 2.4 : 6.5, x1 - x), f = i % 4 === 3 ? OCKER.h : mix3(NILBLAU[(i * 2) % 6], s.mauer.g, 0.15 + r() * 0.2);
    b.platte([[x + 0.3, y], [x + 0.3, y - h], [x + w - 0.3, y - h], [x + w - 0.3, y]], { f: mal(f, k), deck: 0.9, hoch: 0.4, r: 0.9, fuge: 0.4 });
    x += w;
  }
}
