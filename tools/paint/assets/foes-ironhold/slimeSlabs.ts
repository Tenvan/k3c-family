// Panzer des Lavaschleims: wenige große, kantig gebrochene Basaltplatten auf dem Rücken, kleine Schollen nur an den Rändern.
import { fbm, glatt, heller, klemme, kurve, mix, mix3, zufall, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { TAU, zwischen, type P2 } from '../foes/rig';
import { glut } from './ember';
import { BASALT, BASALT_D, BASALT_H, type Leib } from './slimePose';

/** Fleckiger Basalt; das Muster hängt an der Scholle. */
const basalt = ([ox, oy]: P2, k: number, seed: number) => (x: number, y: number): RGB => {
  const n = fbm((x - ox) / 60 + 20, (y - oy) / 60 + 20, 3, seed), f = mix3(BASALT_D, BASALT, klemme(n * 1.6 - 0.1));
  return heller(mix3(f, BASALT_H, klemme(n * 3 - 1.8)), k);
};

/** Neigt die zuletzt gemalte Fläche als Ganzes: So bekommt eine Bruchkante eine ebene Seite statt einer Rundung. */
function kippe(b: Fellblatt, [nx, ny]: P2, k = 0.85): void {
  const m = b.letzte;
  if (m) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x] * k, i = (y + m.y0) * b.w + x + m.x0;
    b.nx[i] = mix(b.nx[i], nx, a);
    b.ny[i] = mix(b.ny[i], ny, a);
  }
}

const eckig = (p: P2[]) => kurve(p.map(([x, y]) => [x, y, 1] as Pt), true, 2);

/** Eine Scholle: Mitte, Drehung (Bogenmaß), halbe Länge und Höhe; `spalt` 0..1 lässt die Glut in der Fuge zum Leib hin aufscheinen. */
export interface Scholle { ort: P2; w: number; mass: P2; seed: number; k?: number; spalt?: number }
export function scholle(b: Fellblatt, { ort, w, mass: [l, q], seed, k = 1, spalt = 0 }: Scholle): void {
  const r = zufall(seed), n = l > 150 ? 6 : 5, c = Math.cos(w), s = Math.sin(w), dreh = r() * 0.5;
  const an = (x: number, y: number): P2 => [ort[0] + x * l * c - y * q * s, ort[1] + x * l * s + y * q * c];
  // Überhöhte Ecken: Die Platte ist eher ein Quader als ein Kiesel
  const ecke = Array.from({ length: n }, (_v, i): P2 => {
    const a = ((i + 0.5 + (r() - 0.5) * 0.5) / n) * TAU + dreh, h = (0.92 + 0.22 * r()) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.55;
    return [Math.cos(a) * h, Math.sin(a) * h];
  });
  const aussen = ecke.map(([x, y]) => an(x, y)), mitte = an((r() - 0.5) * 0.2, -0.1), innen = aussen.map((p) => zwischen(p, mitte, 0.3 + 0.14 * r())), f = basalt(ort, k, seed);
  if (spalt > 0.02) b.form(eckig(ecke.map(([x, y]) => an(x * 0.98, y * 1.02 + 0.03 + 9 / q + (13 * spalt) / q))), { f: (x, y) => glut((0.36 + 0.4 * spalt) * (0.62 + 0.8 * fbm(x / 50 + 30, y / 50 + 30, 2, seed + 3))), rund: 8, lk: 0.5, ao: 0.4, aoR: 12, nur: true });
  b.form(eckig(aussen), { f: BASALT_D, rund: 10, ao: 0.8, aoR: 22 });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, m = zwischen(aussen[i], aussen[j], 0.5), dx = m[0] - mitte[0], dy = m[1] - mitte[1], d = Math.hypot(dx, dy) || 1, hell = mix(0.42, 1.25, klemme(0.5 - (dy / d) * 0.55));
    b.form(eckig([aussen[i], aussen[j], innen[j], innen[i]]), { f: (x, y) => heller(f(x, y), hell), rund: 5, ao: 0, glanz: 0.35, win: Math.atan2(aussen[j][1] - aussen[i][1], aussen[j][0] - aussen[i][0]) });
    kippe(b, [(dx / d) * 0.72, (dy / d) * 0.72]);
  }
  b.form(eckig(innen), { f, rund: 6, ao: 0, glanz: 0.3, win: w + 0.4 });
  kippe(b, [0.06, -0.3]);
  // Bruchkante im Licht und ein Riss quer durch
  for (let i = 0; i < n; i++) if (innen[i][1] < mitte[1] + q * 0.2) b.haar([[...innen[i], 5], [...innen[(i + 1) % n], 4]], BASALT_H, BASALT_H, { deck: 0.6, nk: 0.2, glanz: 0.5 });
  b.haar([[...innen[1], 2], [...zwischen(innen[1], mitte, 0.7), 6], [...zwischen(mitte, innen[n - 2], 0.5), 3]], BASALT_D, BASALT_D, { deck: 0.8, nk: 0.4 });
}

/** Platten auf dem Leib: Lage u, v, Drehung zur Haut, halbe Maße, Helligkeit; kleine zuerst, damit die großen darüberliegen. */
const PLATTEN: [number, number, number, number, number, number][] = [
  [0.05, 0.5, 0.1, 92, 72, 0.8], [0.15, 0.34, 0.35, 98, 74, 0.72], [0.31, 0.42, -0.2, 118, 78, 0.75], [0.47, 0.47, 0.25, 104, 70, 0.76], [0.6, 0.57, -0.1, 96, 66, 0.8],
  [0.1, 0.84, -0.1, 160, 120, 0.92], [0.255, 0.8, 0.12, 205, 158, 1], [0.625, 0.88, 0.12, 208, 142, 1.02], [0.44, 0.85, -0.04, 218, 150, 1.08],
];
/** Hub der Platten durch die Atemwelle, 0,1 Units; sie läuft von hinten nach vorn. */
const HUB = 44;
export const hub = (g: Leib, u: number) => g.o.atem * (0.5 - 0.5 * Math.cos(TAU * (g.o.ph - u * 0.9)));

export function panzer(b: Fellblatt, g: Leib): void {
  for (const [i, [u, v, w, l, q, k]] of PLATTEN.entries()) {
    const h = hub(g, u), a = g.win(u) - Math.PI / 2, [x, y] = g.haut(u, v), eng = glatt(0.02, 0.2, u) * 0.35 + 0.65, flach = klemme(g.hoehe(u) / (770 * Math.min(1, 0.35 + u * 2)), 0.55, 1.08);
    scholle(b, { ort: [x + Math.cos(a) * HUB * h, y + Math.sin(a) * HUB * h], w: g.win(u) + w, mass: [l * eng, q * eng * flach], seed: 700 + i * 13, k, spalt: g.glimm(u, klemme(0.3 + 0.7 * h)) });
  }
}
