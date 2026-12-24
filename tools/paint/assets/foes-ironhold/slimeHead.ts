// Vorderleib des Lavaschleims: triefendes Glutmaul mit Basaltzähnen, darüber die Augen unter schweren Brauenschollen.
import { fbm, glatt, glied, klemme, kurve, mix, mix3, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import { glut } from './ember';
import type { Leib } from './slimePose';
import { hub, scholle } from './slimeSlabs';

const ZAHN: RGB = [0.24, 0.19, 0.21];
const LIPPE: RGB = [0.27, 0.16, 0.14];

/** Lippen des Mauls: Lage t 0 Mundwinkel .. 1 Vorderkante, oben und unten. */
export const lippen = (g: Leib) => {
  const m = g.o.maul, auf = (t: number) => Math.sin(Math.PI * klemme(t * 0.86 + 0.07)) ** 0.7;
  return { oben: (t: number): P2 => g.haut(mix(0.7, 1.0, t), 0.42 + (0.14 + 0.14 * m) * auf(t)), unten: (t: number): P2 => g.haut(mix(0.7, 1.0, t), 0.42 - (0.12 + 0.14 * m) * auf(t)) };
};

export function maul(b: Fellblatt, g: Leib): void {
  const heiss = (t: number) => glut(g.glimm(0.86, t));
  const { oben, unten } = lippen(g), n = 8, p: Pt[] = [], { ph, maul: auf } = g.o;
  for (let i = 0; i <= n; i++) p.push([...oben(i / n)] as Pt);
  for (let i = n; i >= 0; i--) p.push([...unten(i / n)] as Pt);
  const yo = oben(0.5)[1], yu = unten(0.5)[1], x0 = oben(0)[0];
  // Schlund: oben dunkel, am Grund kocht die Glut
  b.feinform(kurve(p, true, 4) as P2[], { f: (x, y) => heiss(0.02 + 0.56 * glatt(yo, yu, y) ** 1.7 + (fbm((x - x0) / 40 + 5, y / 30 + 5, 2, 8) - 0.5) * 0.3), rund: 12, lk: 0.5, ao: 0.5, aoR: 22 }, 0.5);
  // Unterlippe: ein Wulst aus halb erkalteter Haut
  b.form(glied([0, 0.2, 0.4, 0.6, 0.8, 1].map((t, i) => [unten(t)[0], unten(t)[1] + 16, [14, 26, 30, 29, 25, 15][i]])), { f: (x, y) => { const n = fbm((x - x0) / 30 + 9, y / 22 + 9, 3, 12); return mix3(LIPPE, heiss(0.55 + n * 0.4), glatt(0.5, 0.62, n)); }, rund: 22, ao: 0.6, aoR: 16, win: 0.1 });
  // Zähne unten: gesplitterter Basalt
  for (const [t, l] of [[0.14, 60], [0.36, 88], [0.6, 74], [0.83, 66]]) {
    const [x, y] = unten(t), h = l * (0.6 + 0.6 * auf);
    b.feinform(kurve([[x - 30, y + 18, 1], [x - 6, y - h * 0.5], [x + 5, y - h, 1], [x + 13, y - h * 0.4], [x + 32, y + 16, 1]]) as P2[], { f: ZAHN, rund: 9, ao: 0.3, aoR: 8, glanz: 0.3 });
  }
  // Fäden zäher Glut hängen von der Oberlippe, einer nach dem anderen reißt ab
  for (const [i, [t, l, d]] of [[0.1, 0.6, 15], [0.27, 0.42, 12], [0.45, 0.9, 19], [0.64, 0.55, 13], [0.8, 0.8, 16], [0.95, 0.5, 12]].entries()) {
    const [x, y] = oben(t), q = (ph + i * 0.37) % 1, s = (unten(t)[1] - y) * l * (0.55 + 0.6 * glatt(0, 0.8, q) * (1 - glatt(0.86, 1, q)));
    b.feinform(glied([[x, y - 16, d * 1.25], [x + 1, y + s * 0.45, d * 0.62], [x, y + s, d * 0.86]]) as P2[], { f: (_X, Y) => heiss(0.6 + 0.36 * glatt(y, y + s, Y)), rund: d * 0.6, lk: 0.6, ao: 0.3, aoR: 8 }, 0.5);
  }
}

/** Stirn- und Brauenschollen: sie hängen schwer über Maul und Augen. */
export function brauen(b: Fellblatt, g: Leib): void {
  for (const [u, v, w, l, q, seed] of [[0.7, 0.68, 0.1, 92, 66, 511], [0.985, 1.0, 0.5, 78, 58, 512], [0.885, 1.02, 0.28, 128, 82, 513], [0.775, 0.99, 0.12, 150, 104, 514]]) {
    const [x, y] = g.haut(u, v), h = hub(g, u);
    scholle(b, { ort: [x + 10 * h, y - 26 * h], w: g.win(u) * 0.6 + w, mass: [l, q], seed, k: 1.05, spalt: g.glimm(u, 0.25 + 0.6 * h) });
  }
  // Augenhöhlen: dunkle Mulden unter den Brauen
  for (const a of augen(g)) b.feinform(glied([[a[0] - 34, a[1] - 8, 13], [a[0], a[1] + 4, 22], [a[0] + 34, a[1] - 4, 12]]) as P2[], { f: [0.07, 0.05, 0.07], rund: 8, ao: 0.4, aoR: 14, lk: 0.5 });
}

/** Mitten der Augen, nah und fern. */
export const augen = (g: Leib): P2[] => [g.haut(0.8, 0.79 + 0.03 * g.o.maul), g.haut(0.945, 0.83 + 0.03 * g.o.maul)];
