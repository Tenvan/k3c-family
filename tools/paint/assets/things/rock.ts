// Brocken aus ebenen Bruchflächen: Erz, Findling, Schutt. Jede Fläche hat ihre eigene Neigung, Grate sind hell, Kerben dunkel.
import { fbm, glatt, klemme, mix3, zufall, type Blatt, type RGB } from '../../core';
import { bespanne, type Farbe, type P2 } from './common';

/** (x, y) = Mitte unten, b breit, h hoch, n Bruchflächen; `rauh` verzieht die Kanten, `tief` = Mitte über dem Boden als Anteil der Höhe. */
export interface Brocken { x: number; y: number; b: number; h: number; n: number; seed: number; f: Farbe; glanz?: number; rauh?: number; tief?: number; ao?: number; aoR?: number; lk?: number; grat?: number }
/** Ebene: Normale (x rechts, y unten, z zum Betrachter) und Abstand. */
type Ebene = [number, number, number, number];

function ebenen(q: Brocken): Ebene[] {
  const r = zufall(q.seed);
  return Array.from({ length: q.n }, (_v, i) => {
    const neig = Math.acos(1 - ((i + 0.5) / q.n) * 0.98), w = i * 2.4 + (r() - 0.5) * 1.1;
    return [Math.cos(w) * Math.sin(neig), Math.sin(w) * Math.sin(neig), Math.cos(neig), 0.86 + r() * 0.16];
  });
}

interface Treffer { z: number; e: Ebene; zweite: Ebene; kante: number }

/** Vorderste Ebene am Punkt (u, v) und Abstand zur nächsten Kante. */
function treffer(alle: Ebene[], u: number, v: number): Treffer {
  let z = 1e9, z2 = 1e9, e = alle[0], zweite = alle[0];
  for (const q of alle) {
    const t = (q[3] - q[0] * u - q[1] * v) / Math.max(0.05, q[2]);
    if (t < z) [z2, zweite, z, e] = [z, e, t, q];
    else if (t < z2) [z2, zweite] = [t, q];
  }
  return { z, e, zweite, kante: z2 - z };
}

/** Umrechnung in den Einheitskörper, mit verzogenen Kanten. */
function koerper(q: Brocken): (x: number, y: number) => P2 {
  const t = q.tief ?? 0.4, k = q.rauh ?? 1, g = Math.max(4, q.b * 0.17), n = (x: number, y: number, s: number) => (fbm(x / g, y / (g * 0.85), 2, q.seed + s) - 0.5) * 0.2 * k + (fbm(x / (g * 0.3), y / (g * 0.3), 2, q.seed + s + 3) - 0.5) * 0.07 * k;
  return (x, y) => [(x - q.x) / (q.b / 2) + n(x, y, 1), (y - q.y + q.h * t) / (q.h * (1 - t)) + n(x, y, 2)];
}

function umriss(q: Brocken, alle: Ebene[], k: (x: number, y: number) => P2): P2[] {
  const o: P2[] = [], my = q.y - q.h * (q.tief ?? 0.4);
  for (let i = 0; i < 72; i++) {
    const w = (i / 72) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w);
    let von = 0, bis = Math.max(q.b, q.h) * 1.4;
    for (let j = 0; j < 12; j++) {
      const m = (von + bis) / 2, [u, v] = k(q.x + c * m, my + s * m);
      if (treffer(alle, u, v).z > 0) von = m;
      else bis = m;
    }
    o.push([q.x + c * von, Math.min(my + s * von, q.y + Math.sin(i * 1.7 + q.seed) * 0.5)]);
  }
  return o;
}

/** Setzt einen Brocken ins Blatt. */
export function brocken(b: Blatt, q: Brocken): void {
  const alle = ebenen(q), k = koerper(q), hell: RGB = [1, 0.97, 0.9], gr = q.grat ?? 1;
  b.form(umriss(q, alle, k), { f: q.f, rund: Math.min(q.b, q.h) * 0.12, ao: q.ao ?? 0.55, aoR: q.aoR ?? q.b * 0.09, lk: q.lk ?? 1, glanz: q.glanz ?? 0 });
  bespanne(b, (x, y) => {
    const [u, v] = k(x, y), { e, zweite, kante } = treffer(alle, u, v), auf = klemme((zweite[1] - e[1]) * 1.6), ab = klemme((e[1] - zweite[1]) * 1.6);
    const grat = glatt(0.075, 0.01, kante) * auf * gr, kerbe = glatt(0.07, 0, kante) * ab, unten = 1 - 0.35 * glatt(q.y - q.h * 0.28, q.y, y), korn = 1 + (fbm(x / 2.2, y / 1.7, 3, q.seed + 6) - 0.5) * 0.22;
    const ton = (0.9 - e[1] * 0.22 + e[0] * 0.05) * korn * unten * (1 - kerbe * 0.35), f = q.f(x, y);
    return { f: mix3([f[0] * ton, f[1] * ton, f[2] * ton], [hell[0] * f[0] * 1.5 + 0.08, hell[1] * f[1] * 1.5 + 0.08, hell[2] * f[2] * 1.5 + 0.07], grat * 0.5), n: [e[0] * 0.98 - grat * 0.1, e[1] * 0.98 - grat * 0.3], win: Math.atan2(e[1], e[0]) + 1.2, glanz: q.glanz ?? 0 };
  });
}

/** Riss im Stein: dunkle, gezackte Linie mit heller Unterkante; k = Breite. */
export function riss(b: Blatt, p: P2[], breite: number, dunkel: RGB = [0.09, 0.08, 0.08]): void {
  const n = p.length - 1, zug = (dx: number, dy: number, w: number): [number, number, number][] => p.map(([x, y], i) => [x + dx, y + dy, w * (1 - 0.75 * Math.abs(i / n - 0.35))]);
  b.strich(zug(breite * 0.5, breite * 0.55, breite * 0.75), [0.8, 0.77, 0.7], { a: 0.4, nur: true });
  b.strich(zug(0, 0, breite), dunkel, { lk: 0.2, nur: true, rund: breite });
}
