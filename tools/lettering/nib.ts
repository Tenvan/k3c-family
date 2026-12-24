// Breitfeder: Ein Federzug ist eine Mittellinie (Pfad aus M, L, Q, C, Einheiten 1000 je Geviert, y nach oben) mit
// Federbreite und Federwinkel. Heraus kommen konvexe Flächen, die zusammen die überstrichene Fläche ergeben.

export type Point = readonly [number, number];

/** Ein Federzug; `w` und `a` dürfen sich über den Zug ändern (Stützstellen, gleichmäßig über die Länge verteilt). */
export interface Stroke {
  /** Mittellinie in SVG-Schreibweise, nur absolute Befehle M, L, Q, C */
  d: string;
  /** Breite als Vielfaches der Federbreite */
  w?: number | readonly number[];
  /** Federwinkel in Grad */
  a?: number | readonly number[];
  /** Dicke der Federkante als Vielfaches */
  t?: number;
}

/** Gefüllte konvexe Fläche (Dreiecke, Kästen); Ecken gegen den Uhrzeigersinn oder beliebig, die Hülle ordnet sie. */
export interface Patch {
  fill: readonly Point[];
}

export type Ink = Stroke | Patch;

/** Die Feder einer Schrift: Breite, Dicke (Haarstrich) und Grundwinkel. */
export interface Nib {
  width: number;
  thick: number;
  angle: number;
}

/** Radius der weichen Federkanten; die Flächen selbst sind um ihn kleiner. */
export const SOFT = 7;
/** Wölbung der langen Federkanten in der Mitte. */
const BELLY = 6;
/** Schrittweite beim Abtasten der Mittellinie. */
const STEP = 12;
/** Schrittweite auf Geraden mit wechselnder Feder. */
const STRAIGHT = 40;

interface Placed {
  x: number;
  y: number;
  /** Strecke seit dem Anfang des Zugs */
  s: number;
}

const ARGS: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6 };

/** Zerlegt eine Pfadangabe in Befehle mit Zahlen. */
export function parsePath(d: string): { cmd: string; v: number[] }[] {
  const out: { cmd: string; v: number[] }[] = [];
  for (const m of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const v = m[2].trim().split(/[\s,]+/).filter(Boolean).map(Number);
    const n = ARGS[m[1]];
    if (!n || v.length === 0 || v.length % n !== 0 || v.some((q) => !Number.isFinite(q))) {
      throw new Error(`Pfad unlesbar: ${m[0]} in ${d}`);
    }
    for (let i = 0; i < v.length; i += n) out.push({ cmd: m[1] === 'M' && i > 0 ? 'L' : m[1], v: v.slice(i, i + n) });
  }
  if (out[0]?.cmd !== 'M') throw new Error(`Pfad beginnt nicht mit M: ${d}`);
  return out;
}

function bezier(p: Point, v: readonly number[], t: number): Point {
  const u = 1 - t;
  if (v.length === 2) return [u * p[0] + t * v[0], u * p[1] + t * v[1]];
  if (v.length === 4) {
    const [a, b, c] = [u * u, 2 * u * t, t * t];
    return [a * p[0] + b * v[0] + c * v[2], a * p[1] + b * v[1] + c * v[3]];
  }
  const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [a * p[0] + b * v[0] + c * v[2] + e * v[4], a * p[1] + b * v[1] + c * v[3] + e * v[5]];
}

function roughLength(at: Point, v: readonly number[]): number {
  let sum = 0;
  let prev = at;
  for (let i = 1; i <= 8; i++) {
    const p = bezier(at, v, i / 8);
    sum += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return sum;
}

/** Tastet die Mittellinie ab; jede Teilliste ist ein zusammenhängender Zug. `steady`: Breite und Winkel bleiben gleich,
 *  dann genügen auf Geraden Anfang und Ende. */
export function flatten(d: string, steady = false): Placed[][] {
  const runs: Placed[][] = [];
  let at: Point = [0, 0];
  for (const { cmd, v } of parsePath(d)) {
    const end: Point = [v[v.length - 2], v[v.length - 1]];
    if (cmd === 'M') {
      runs.push([{ x: end[0], y: end[1], s: 0 }]);
    } else {
      const run = runs[runs.length - 1];
      const step = cmd === 'L' ? STRAIGHT : STEP;
      const n = cmd === 'L' && steady ? 1 : Math.max(1, Math.ceil(roughLength(at, v) / step));
      for (let i = 1; i <= n; i++) {
        const [x, y] = bezier(at, v, i / n);
        const last = run[run.length - 1];
        run.push({ x, y, s: last.s + Math.hypot(x - last.x, y - last.y) });
      }
    }
    at = end;
  }
  return runs;
}

/** Wert zwischen Stützstellen, weich überblendet. */
export function along(v: number | readonly number[] | undefined, t: number, base: number): number {
  if (v === undefined) return base;
  if (typeof v === 'number') return v;
  const x = Math.min(Math.max(t, 0), 1) * (v.length - 1);
  const i = Math.min(Math.floor(x), v.length - 2);
  const f = x - i;
  return v[i] + (v[i + 1] - v[i]) * f * f * (3 - 2 * f);
}

/** Umriss der Feder an einer Stelle, um den Kantenradius eingezogen. */
function corners(x: number, y: number, width: number, thick: number, angle: number): Point[] {
  const r = (angle * Math.PI) / 180;
  const [c, s] = [Math.cos(r), Math.sin(r)];
  const [a, b] = [Math.max(width / 2 - SOFT, 1), Math.max(thick / 2 - SOFT, 1)];
  const at = (u: number, v: number): Point => [x + u * c - v * s, y + u * s + v * c];
  // die langen Kanten sind leicht gewölbt: Rundungen bleiben rund, statt schräge gerade Stücke zu bekommen
  const belly = Math.min(BELLY, width * 0.06);
  const edge = (side: 1 | -1): Point[] => [1, 0.5, 0, -0.5, -1].map((u) => at(u * a, side * (b + belly * (1 - u * u))));
  return [...edge(1), ...edge(-1)];
}

/** Konvexe Hülle gegen den Uhrzeigersinn (Andrew). */
export function hull(points: readonly Point[]): Point[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Point[]): Point[] => {
    const h: Point[] = [];
    for (const q of list) {
      while (h.length >= 2) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}

/** Die überstrichene Fläche eines Zugs als konvexe Stücke (jeweils zwei benachbarte Federlagen). */
export function sweep(stroke: Ink, nib: Nib): Point[][] {
  if ('fill' in stroke) return [hull(stroke.fill)];
  const out: Point[][] = [];
  for (const run of flatten(stroke.d, !Array.isArray(stroke.w) && !Array.isArray(stroke.a))) {
    const total = run[run.length - 1].s || 1;
    const lay = (p: Placed): Point[] => {
      const t = p.s / total;
      const width = nib.width * along(stroke.w, t, 1);
      return corners(p.x, p.y, width, nib.thick * (stroke.t ?? 1), along(stroke.a, t, nib.angle));
    };
    let prev = lay(run[0]);
    if (run.length === 1) out.push(hull(prev));
    for (const p of run.slice(1)) {
      const next = lay(p);
      out.push(hull([...prev, ...next]));
      prev = next;
    }
  }
  return out;
}
