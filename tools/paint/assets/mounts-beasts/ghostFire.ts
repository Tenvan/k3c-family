// Geisterfeuer des Albtraums: Mähne, Schopf, Schweif und Hufe brennen türkisweiß und ohne Wärme, dazu glimmende Augen und kalter Rauch aus den Nüstern.
import { klemme, mix, strich, zufall, zug, type Gl, type RGB } from '../../core';
import { schein } from '../king/cast';
import type { P2 } from '../king/chain';
import { TAU } from '../king/measures';
import { standbeinAbb, type Haltung } from '../king/pose';
import type { Leuchten } from '../mounts-worlds/glow';
import type { Lampe } from './beast';
import { feuer, funken, GEISTTON, type Zunge } from './flame';

const LICHT: RGB = [0.55, 0.95, 0.93];
/** Mähnenkamm vom Genick zum Widerrist. */
const kamm = (t: number): P2 => [mix(938, 716, t), mix(200, 372, t ** 0.85) + 6];
/** Schweif: Mittellinie, die zum Ende hin ausweht; außen um den Umhang herum, dazwischen bleibt es dunkel. */
const SCHWEIF: P2[] = [[262, 446], [182, 430], [104, 462], [44, 540], [-14, 622], [-86, 688]];

function maehne(h: Haltung, r: () => number): Zunge[] {
  const lauf = h.gang !== 'stand', z: Zunge[] = [];
  for (let i = 0; i < 64; i++) {
    const t = (i + r()) / 64, u = h.phase * (1 + Math.floor(r() * 2)) + r(), [x, y] = kamm(t), wurf = r();
    z.push({ fuss: h.N(x + 4 - 8 * r(), y + 10 * r()), w: (lauf ? -2.95 : -2.6) + 0.55 * (r() - 0.5), lang: (92 + 88 * wurf) * (1 - 0.25 * t) * (0.85 + 0.15 * Math.sin(TAU * u)), breit: 7 + 6 * r(), u, k: 0.4 + 0.6 * r(), steig: 0.35 });
  }
  // Schopf zwischen den Ohren
  for (let i = 0; i < 9; i++) z.push({ fuss: h.K(934 + 26 * r(), 204 + 12 * r()), w: -2.3 + 0.5 * (r() - 0.5), lang: 54 + 34 * r(), breit: 6 + 3 * r(), u: h.phase * (1 + Math.floor(r() * 2)) + r(), k: 0.7 });
  return z;
}
/** Lange Strähnen, die dem Schweif folgen; die unteren fächern weiter auf. */
function schweif(h: Haltung, r: () => number): Zunge[] {
  const z: Zunge[] = [], lauf = h.gang !== 'stand';
  for (let i = 0; i < 70; i++) {
    const t = ((i + r()) / 70) ** 0.8 * 0.86, f = t * (SCHWEIF.length - 1), j = Math.floor(f), quer = r() - 0.5, u = h.phase * (1 + Math.floor(r() * 2)) + r(), [a, b] = [SCHWEIF[j], SCHWEIF[j + 1]];
    const w = Math.atan2(b[1] - a[1], b[0] - a[0]), x = mix(a[0], b[0], f - j) - Math.sin(w) * quer * 80 * (0.3 + 1.2 * t - 1.35 * t * t), y = mix(a[1], b[1], f - j) + Math.cos(w) * quer * 80 * (0.3 + 1.2 * t - 1.35 * t * t);
    z.push({ fuss: h.W(x, y), w: w + (lauf ? 0.3 : 0) - 0.5 * quer, lang: (90 + 130 * r()) * (1 - 0.3 * t) * (0.88 + 0.12 * Math.sin(TAU * u)), breit: (9 + 7 * r()) * (1 - 0.25 * t), u, k: 0.3 + 0.7 * r(), steig: (lauf ? 0.4 : 0.22) * r() });
  }
  return z;
}
/** Hufe samt Fessel: Bodenpunkt, Neigung, wie nah am Betrachter. */
function hufe(h: Haltung): { p: P2; w: number; nah: number }[] {
  const steht = standbeinAbb(h);
  return [
    h.hf ? { p: h.hf.huf, w: h.hf.hw, nah: 0.7 } : { p: steht(440, 990), w: 0.4, nah: 0.7 }, h.vf ? { p: h.vf.huf, w: h.vf.hw, nah: 0.7 } : { p: steht(788, 1001), w: 0, nah: 0.7 },
    { p: h.hn.huf, w: h.hn.hw, nah: 1 }, { p: h.vn.huf, w: h.vn.hw, nah: 1 },
  ];
}
function hufflammen(l: Leuchten, h: Haltung, r: () => number): void {
  const lauf = h.gang !== 'stand';
  for (const { p: [x, y], w, nah } of hufe(h)) {
    const z: Zunge[] = [], c = Math.cos(w), s = Math.sin(w);
    for (let i = 0; i < 20; i++) {
      const a = mix(-24, 24, r()), b = -4 - 78 * r() ** 1.4, u = h.phase * (1 + Math.floor(r() * 2)) + r();
      z.push({ fuss: [x + a * c - b * s, y + a * s + b * c], w: (lauf ? -2.55 : -1.95) + 0.5 * (r() - 0.5), lang: (34 + 66 * r() ** 2) * (0.8 + 0.2 * Math.sin(TAU * u)), breit: 4 + 3.5 * r(), u, k: (0.4 + 0.5 * r()) * nah, steig: 0.5 });
    }
    feuer(l, z, GEISTTON);
    const [u, v] = l.imBild(x, y - 16);
    schein(l.glut, u, v, 70 * l.mass, LICHT, 0.22 * nah);
  }
}

export function geistfeuer(l: Leuchten, h: Haltung): void {
  feuer(l, schweif(h, zufall(61)), GEISTTON);
  feuer(l, maehne(h, zufall(62)), GEISTTON);
  hufflammen(l, h, zufall(63));
  funken(l, zufall(64), h.phase, GEISTTON, { zahl: 40, weht: h.gang === 'stand' ? 60 : 190, steigt: 90, an: (z) => (z() < 0.5 ? h.N(...kamm(z())) : h.W(60 + 160 * z(), 480 + 130 * z())) });
}
/** Augen und Nüstern obenauf. */
export function geistblick(l: Leuchten, h: Haltung): void {
  const { farbe, glut, imBild, mass } = l, z = (q: Gl[], f: RGB) => zug(farbe, q.map(([x, y, w]): Gl => [...imBild(...h.K(x, y)), w * mass]), () => f), [ax, ay] = imBild(...h.K(970, 264)), p = h.phase, r = zufall(65);
  z([[954, 256, 2], [968, 259, 7], [982, 270, 3]], [0.05, 0.34, 0.38]);
  z([[958, 258, 2], [969, 262, 5], [980, 269, 2]], [0.45, 0.92, 0.9]);
  z([[964, 261, 2], [970, 263, 3], [976, 267, 1]], [0.95, 1, 1]);
  schein(glut, ax, ay, 42 * mass, LICHT, 0.6);
  schein(glut, ax, ay, 13 * mass, [0.8, 0.95, 1], 0.6);
  for (let i = 0; i < 60; i++) {
    const t = (r() + p) % 1, s = r() - 0.5, [x, y] = h.K(1064, 396), [X, Y] = imBild(x + 6 + 90 * t ** 0.8, y + 6 + 10 * t - 70 * t * t + s * (8 + 60 * t)), gr = (5 + 19 * t) * mass;
    strich(farbe, X, Y, (r() - 0.5) * 1.2, gr * 1.5, gr, [0.62, 0.88, 0.88], 0.1 * (1 - t) * klemme(t * 9), i, { form: 2, var: 0 });
  }
}
export const geistLampen = (h: Haltung): Lampe[] => {
  const [x, y] = h.N(840, 220), [u, v] = h.W(130, 540);
  return [{ x, y, r: 400, k: 0.34, farbe: LICHT }, { x: u, y: v, r: 380, k: 0.12, farbe: LICHT }, { x: 560, y: 985, r: 420, k: 0.3, farbe: LICHT }];
};
