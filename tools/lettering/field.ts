// Vereinigung der Federflächen: Abstandsfeld auf einem feinen Raster, leicht geglättet (weiche Tintenkanten), daraus
// geschlossene Linien (Marching Squares). So entstehen immer überlappungsfreie Umrisse, egal wie sich Züge kreuzen.

import { SOFT, type Point } from './nib';

/** Rasterweite in Einheiten. */
export const CELL = 4;
/** Abstände außerhalb dieser Spanne sind für den Umriss ohne Bedeutung. */
const FAR = 24;
/** So weit um eine Fläche wird gerechnet (mehr als die Glättung braucht). */
const NEAR = 14;
/** Glättungen des Feldes (je ein 1-2-1-Durchgang in x und y): rundet Innen- und Außenecken wie Tinte. */
const INK = 2;
/** Kleinste Fläche, die als eigene Linie zählt (Einheiten²); darunter sind es Reste an Kreuzungen. */
const SPECK = 220;

interface Grid {
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** Abstand zur Tinte, negativ innen */
  v: Float64Array;
}

/** Kante eines Vielecks: Anfang, Richtung (Einheitslänge) und Länge. */
interface Edge {
  ax: number;
  ay: number;
  ex: number;
  ey: number;
  len: number;
}

function edgesOf(poly: readonly Point[]): Edge[] {
  return poly.map(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length];
    const len = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2) || 1e-9;
    return { ax, ay, ex: (bx - ax) / len, ey: (by - ay) / len, len };
  });
}

/** Vorzeichenbehafteter Abstand zu einem konvexen Vieleck (Kanten gegen den Uhrzeigersinn). */
function distance(edges: readonly Edge[], x: number, y: number): number {
  let inside = -Infinity;
  let near = Infinity;
  for (let i = 0; i < edges.length; i++) {
    const { ax, ay, ex, ey, len } = edges[i];
    const qx = x - ax;
    const qy = y - ay;
    const side = qx * ey - qy * ex;
    if (side > inside) inside = side;
    const t = Math.min(Math.max(qx * ex + qy * ey, 0), len);
    near = Math.min(near, (qx - t * ex) ** 2 + (qy - t * ey) ** 2);
  }
  return inside <= 0 ? inside : Math.sqrt(near);
}

function emptyGrid(polys: readonly (readonly Point[])[]): Grid {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of polys.flat()) {
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  const pad = FAR + 4 * CELL;
  x0 = Math.floor((x0 - pad) / CELL) * CELL;
  y0 = Math.floor((y0 - pad) / CELL) * CELL;
  const w = Math.ceil((x1 + pad - x0) / CELL) + 1;
  const h = Math.ceil((y1 + pad - y0) / CELL) + 1;
  return { x0, y0, w, h, v: new Float64Array(w * h).fill(FAR) };
}

/** Waagrechte Ausdehnung des Vielecks im Streifen y ± `reach`. */
function spanAt(edges: readonly Edge[], y: number, reach: number): [number, number] {
  let [lo, hi] = [Infinity, -Infinity];
  for (const { ax, ay, ex, ey, len } of edges) {
    let [t0, t1] = [0, len];
    if (Math.abs(ey) > 1e-9) {
      const [u, v] = [(y - reach - ay) / ey, (y + reach - ay) / ey];
      [t0, t1] = [Math.max(t0, Math.min(u, v)), Math.min(t1, Math.max(u, v))];
    } else if (Math.abs(ay - y) > reach) continue;
    if (t0 > t1) continue;
    lo = Math.min(lo, ax + t0 * ex, ax + t1 * ex);
    hi = Math.max(hi, ax + t0 * ex, ax + t1 * ex);
  }
  return [lo, hi];
}

/** Trägt eine Fläche ins Feld ein; gerechnet wird nur bis `NEAR` um sie herum. */
function stamp(g: Grid, poly: readonly Point[]): void {
  const edges = edgesOf(poly);
  const reach = NEAR + SOFT;
  const ys = poly.map((p) => p[1]);
  const j0 = Math.max(Math.floor((Math.min(...ys) - reach - g.y0) / CELL), 0);
  const j1 = Math.min(Math.ceil((Math.max(...ys) + reach - g.y0) / CELL), g.h - 1);
  for (let j = j0; j <= j1; j++) {
    const y = g.y0 + j * CELL;
    const [lo, hi] = spanAt(edges, y, reach);
    const i0 = Math.max(Math.floor((lo - reach - g.x0) / CELL), 0);
    const i1 = Math.min(Math.ceil((hi + reach - g.x0) / CELL), g.w - 1);
    for (let i = i0; i <= i1; i++) {
      const d = distance(edges, g.x0 + i * CELL, y) - SOFT;
      const k = j * g.w + i;
      if (d < g.v[k]) g.v[k] = Math.max(d, -FAR);
    }
  }
}

function blur(g: Grid): void {
  const pass = (step: number): void => {
    const s = g.v;
    const out = new Float64Array(s);
    for (let k = step; k < s.length - step; k++) out[k] = (s[k - step] + 2 * s[k] + s[k + step]) / 4;
    g.v = out;
  };
  for (let n = 0; n < INK; n++) {
    pass(1);
    pass(g.w);
  }
}

/** Randkanten je Zelle nach Lage der Tinte in den Ecken (1 = links unten, 2 = rechts unten, 4 = rechts oben,
 *  8 = links oben). Kanten: 0 unten, 1 rechts, 2 oben, 3 links; die Tinte liegt in Laufrichtung links. */
const CASES: Record<number, [number, number][]> = {
  1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]],
  9: [[0, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]],
};

function cellCase(c: readonly number[]): [number, number][] {
  const m = (c[0] < 0 ? 1 : 0) | (c[1] < 0 ? 2 : 0) | (c[2] < 0 ? 4 : 0) | (c[3] < 0 ? 8 : 0);
  const solid = c[0] + c[1] + c[2] + c[3] < 0;
  if (m === 5) return solid ? [[0, 1], [2, 3]] : [[0, 3], [2, 1]];
  if (m === 10) return solid ? [[3, 0], [1, 2]] : [[1, 0], [3, 2]];
  return CASES[m] ?? [];
}

interface Crossings {
  /** Lage je Rasterkante, in der Reihenfolge der Entdeckung */
  at: Map<number, Point>;
  next: Map<number, number>;
}

function crossings(g: Grid): Crossings {
  const at = new Map<number, Point>();
  const next = new Map<number, number>();
  const edge = (i: number, j: number, e: number, c: readonly number[]): number => {
    const upright = e % 2;
    const [ei, ej] = [i + (e === 1 ? 1 : 0), j + (e === 2 ? 1 : 0)];
    const key = (ej * g.w + ei) * 2 + upright;
    if (!at.has(key)) {
      const [a, b] = [[c[0], c[1]], [c[1], c[2]], [c[3], c[2]], [c[0], c[3]]][e];
      const t = a / (a - b);
      at.set(key, [g.x0 + (ei + (upright ? 0 : t)) * CELL, g.y0 + (ej + (upright ? t : 0)) * CELL]);
    }
    return key;
  };
  for (let j = 0; j < g.h - 1; j++) {
    for (let i = 0; i < g.w - 1; i++) {
      const k = j * g.w + i;
      const ink = g.v[k] < 0;
      if (g.v[k + 1] < 0 === ink && g.v[k + g.w] < 0 === ink && g.v[k + g.w + 1] < 0 === ink) continue;
      const c = [g.v[k], g.v[k + 1], g.v[k + g.w + 1], g.v[k + g.w]];
      for (const [from, to] of cellCase(c)) next.set(edge(i, j, from, c), edge(i, j, to, c));
    }
  }
  return { at, next };
}

/** Schnittlinie Feld = 0 als geschlossene Linien; außen gegen den Uhrzeigersinn, Löcher im Uhrzeigersinn. */
function contours(g: Grid): Point[][] {
  const { at, next } = crossings(g);
  const loops: Point[][] = [];
  for (const start of at.keys()) {
    const loop: Point[] = [];
    let k: number | undefined = start;
    while (k !== undefined && next.has(k)) {
      loop.push(at.get(k) as Point);
      const to = next.get(k);
      next.delete(k);
      k = to;
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

/** Fläche einer geschlossenen Linie; positiv gegen den Uhrzeigersinn. */
export function area(loop: readonly Point[]): number {
  let a = 0;
  for (let i = 0; i < loop.length; i++) {
    const [p, q] = [loop[i], loop[(i + 1) % loop.length]];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/** Vereinigt Flächen zu geschlossenen, überlappungsfreien Linien. */
export function outline(polys: readonly (readonly Point[])[]): Point[][] {
  if (polys.length === 0) return [];
  const g = emptyGrid(polys);
  for (const p of polys) stamp(g, p);
  blur(g);
  return contours(g).filter((l) => Math.abs(area(l)) > SPECK);
}
