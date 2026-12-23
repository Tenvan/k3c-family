// Abbildungen, die Punkte der Ruhelage in die Haltung eines Bildes führen: Drehung, Gelenkkette, Umkehrung.
import { klemme, mix } from '../../core';

export type P2 = [number, number];
/** Führt einen Punkt der Ruhelage in die Haltung (oder zurück). */
export type Abb = (x: number, y: number) => P2;

export const dreh = (x: number, y: number, w: number): P2 => {
  const c = Math.cos(w), s = Math.sin(w);
  return [x * c - y * s, x * s + y * c];
};
/** Dreht um den Ruhepunkt `r` und setzt diesen auf `z`. */
export const um = (x: number, y: number, r: P2, z: P2, w: number): P2 => {
  const d = dreh(x - r[0], y - r[1], w);
  return [z[0] + d[0], z[1] + d[1]];
};
export const zwischen = (a: P2, b: P2, t: number): P2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const winkel = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** Winkel auf -π bis π. */
export const rund = (w: number) => Math.atan2(Math.sin(w), Math.cos(w));
export const frac = (x: number) => x - Math.floor(x);

/** Gelenkkette: Ruhegelenke `r`, gestellte Gelenke `z`. */
export class Kette {
  /** Drehung je Knochen gegen die Ruhelage. */
  readonly d: number[];
  private readonly cs: P2[];
  constructor(readonly r: P2[], readonly z: P2[]) {
    this.d = r.slice(1).map((_q, i) => rund(winkel(z[i], z[i + 1]) - winkel(r[i], r[i + 1])));
    this.cs = this.d.map((w) => [Math.cos(w), Math.sin(w)]);
  }

  /** Punkt mit Lage `k`: ganze Zahl = auf dem Knochen, dazwischen = am Gelenk (halbe Beugung). */
  punkt(x: number, y: number, k: number): P2 {
    const { r, z, d } = this, i = klemme(Math.floor(k), 0, d.length - 1), f = k - i;
    if (f > 0.001 && i < d.length - 1) return um(x, y, r[i + 1], z[i + 1], mix(d[i], d[i + 1], f));
    const ax = r[i + 1][0] - r[i][0], ay = r[i + 1][1] - r[i][1], u = klemme(((x - r[i][0]) * ax + (y - r[i][1]) * ay) / (ax * ax + ay * ay));
    return zwischen(um(x, y, r[i], z[i], d[i]), um(x, y, r[i + 1], z[i + 1], d[i]), u);
  }

  /** Weich über alle Knochen gemischt, der nächste zählt am meisten; `s` = Drehsinn. */
  private gemischt(X: number, Y: number, von: P2[], nach: P2[], s: 1 | -1): P2 {
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < this.cs.length; i++) {
      const ax = von[i + 1][0] - von[i][0], ay = von[i + 1][1] - von[i][1], qx = X - von[i][0], qy = Y - von[i][1];
      const t = klemme((qx * ax + qy * ay) / (ax * ax + ay * ay || 1)), ex = qx - t * ax, ey = qy - t * ay, g = 1 / (ex * ex + ey * ey + 60) ** 2;
      const c = this.cs[i][0], q = this.cs[i][1] * s;
      sx += g * (nach[i][0] + qx * c - qy * q);
      sy += g * (nach[i][1] + qx * q + qy * c);
      n += g;
    }
    return [sx / n, sy / n];
  }

  /** Aus der Haltung zurück in die Ruhelage: dort liegen Fellmuster und Schwarz der Beine. */
  readonly ruhe: Abb = (X, Y) => this.gemischt(X, Y, this.z, this.r, -1);
  /** Aus der Ruhelage in die Haltung, ohne dass die Lage auf der Kette bekannt sein muss. */
  readonly stelle: Abb = (x, y) => this.gemischt(x, y, this.r, this.z, 1);
}

/** Mittelgelenk zweier Knochen zwischen `a` und `b`; reicht die Länge nicht, werden beide gleich gestreckt. */
export function knick(a: P2, b: P2, l1: number, l2: number, seite: number): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, s = Math.max(1, d / ((l1 + l2) * 0.9992)), m1 = l1 * s, m2 = l2 * s;
  const q = klemme((m1 * m1 - m2 * m2 + d * d) / (2 * d), -m1, m1), h = Math.sqrt(Math.max(0, m1 * m1 - q * q)) * seite, ux = dx / d, uy = dy / d;
  return [a[0] + ux * q - uy * h, a[1] + uy * q + ux * h];
}

/** Ein Punkt, den `f` auf (X, Y) legt, ausgehend von einer Schätzung (Newton). */
function suche(f: Abb, X: number, Y: number, start: P2): P2 {
  let [x, y] = start;
  for (let k = 0; k < 9; k++) {
    const [a, b] = f(x, y), [c, d] = f(x + 1, y), [e, h] = f(x, y + 1), A = c - a, B = e - a, C = d - b, D = h - b, det = A * D - B * C || 1, ex = X - a, ey = Y - b;
    if (Math.abs(ex) + Math.abs(ey) < 0.01) break;
    x += klemme((ex * D - ey * B) / det, -90, 90);
    y += klemme((ey * A - ex * C) / det, -90, 90);
  }
  return [x, y];
}

/** Umkehrung einer glatten Abbildung über dem Kasten `[x0, y0, x1, y1]` der Haltung: Gitter mit n × n Feldern, dazwischen bilinear. */
export function umkehr(f: Abb, [x0, y0, x1, y1]: [number, number, number, number], n = 24): Abb {
  const g: P2[] = [], sx = (x1 - x0) / n, sy = (y1 - y0) / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const X = x0 + i * sx, Y = y0 + j * sy;
    g.push(suche(f, X, Y, i ? g[g.length - 1] : [X, Y]));
  }
  return (X, Y) => {
    const u = klemme((X - x0) / sx, 0, n - 0.001), v = klemme((Y - y0) / sy, 0, n - 0.001), i = u | 0, j = v | 0, k = j * (n + 1) + i;
    return zwischen(zwischen(g[k], g[k + 1], u - i), zwischen(g[k + n + 1], g[k + n + 2], u - i), v - j);
  };
}
