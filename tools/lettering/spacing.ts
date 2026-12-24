// Zurichtung: Seitenränder und Unterschneidung aus den Formen selbst. Maß ist der gefühlte Weißraum zwischen zwei
// Zeichen: ein Mittel über die Höhe, in dem enge Stellen viel stärker zählen als weite.

import { HEIGHT } from './kit';
import type { Point } from './nib';

const LOW = -210;
const HIGH = 890;
const ROW = 10;
const ROWS = (HIGH - LOW) / ROW + 1;
/** Tiefe, ab der Weißraum nicht mehr zählt. */
const DEEP = 420;
/** Wirkung der Tinte auf Nachbarzeilen: Abstand je Zeile Höhenunterschied. */
const SLOPE = 0.85;
/** Gewicht enger Stellen. */
const POWER = 2;
/** Kleinster Abstand der Tinte zweier Zeichen. */
const CLEAR = 34;

/** Umriss eines Zeichens von beiden Seiten: Tiefe je Zeile ab der äußersten Tinte. */
export interface Profile {
  x0: number;
  x1: number;
  left: number[];
  right: number[];
  /** Höhe, bis zu der das Zeichen Nachbarn hat (x-Höhe oder Versalhöhe) */
  top: number;
  /** Zielweite links und rechts zusammen */
  target: number;
}

/** Äußerste Tinte je Zeile, von beiden Seiten. */
function reach(loops: readonly (readonly Point[])[]): { lo: number[]; hi: number[] } {
  const lo = Array<number>(ROWS).fill(Infinity);
  const hi = Array<number>(ROWS).fill(-Infinity);
  for (const l of loops) {
    l.forEach((p, i) => {
      const q = l[(i + 1) % l.length];
      const [a, b] = p[1] < q[1] ? [p, q] : [q, p];
      for (let r = Math.max(Math.ceil((a[1] - LOW) / ROW), 0); r < ROWS && LOW + r * ROW <= b[1]; r++) {
        const t = b[1] === a[1] ? 0 : (LOW + r * ROW - a[1]) / (b[1] - a[1]);
        const x = a[0] + (b[0] - a[0]) * t;
        lo[r] = Math.min(lo[r], x);
        hi[r] = Math.max(hi[r], x);
      }
    });
  }
  return { lo, hi };
}

/** Lässt Tinte auf Nachbarzeilen wirken (Kegel mit Steigung `SLOPE`). */
function spread(depth: number[]): number[] {
  const out = depth.map((d) => Math.min(d, DEEP));
  for (let r = 1; r < ROWS; r++) out[r] = Math.min(out[r], out[r - 1] + ROW * SLOPE);
  for (let r = ROWS - 2; r >= 0; r--) out[r] = Math.min(out[r], out[r + 1] + ROW * SLOPE);
  return out;
}

export function profile(loops: readonly (readonly Point[])[], top: number, target: number): Profile {
  const { lo, hi } = reach(loops);
  const [x0, x1] = [Math.min(...lo), Math.max(...hi)];
  return { x0, x1, left: spread(lo.map((x) => x - x0)), right: spread(hi.map((x) => x1 - x)), top, target };
}

const WALL = Array<number>(ROWS).fill(0);

/** Gefühlter Weißraum zwischen zwei Kanten im Abstand `d`. */
function white(right: readonly number[], left: readonly number[], top: number, d: number): number {
  let sum = 0;
  let n = 0;
  for (let y = 0; y <= top; y += ROW) {
    const r = (y - LOW) / ROW;
    sum += Math.max(d + right[r] + left[r], 4) ** -POWER;
    n++;
  }
  return (sum / n) ** (-1 / POWER);
}

/** Abstand, bei dem der gefühlte Weißraum `want` ergibt. */
function solve(right: readonly number[], left: readonly number[], top: number, want: number): number {
  let [lo, hi] = [-DEEP, DEEP];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (white(right, left, top, mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Seitenränder [links, rechts]: wie neben einem senkrechten Stamm. */
export function bearings(p: Profile): [number, number] {
  const one = (side: readonly number[]): number => solve(side, WALL, p.top, p.target) - p.target / 2;
  return [one(p.left), one(p.right)];
}

/** Bester Abstand zweier Zeichen (äußerste Tinte zu äußerster Tinte). */
export function ideal(a: Profile, b: Profile): number {
  const top = Math.min(a.top, b.top);
  const d = solve(a.right, b.left, top, (a.target + b.target) / 2);
  let near = Infinity;
  for (let r = 0; r < ROWS; r++) near = Math.min(near, a.right[r] + b.left[r]);
  return Math.max(d, CLEAR - near);
}

/** Buchstabe mit Rändern, die der Ausgleich noch verschiebt. */
export interface Fitted {
  char: string;
  p: Profile;
  left: number;
  right: number;
}

/** Häufigkeit der Buchstaben in deutschen und englischen Texten (gerundet, in Promille). */
const USE: Record<string, number> = {
  e: 160, n: 95, i: 78, s: 70, r: 70, a: 66, t: 66, d: 46, h: 48, u: 40, l: 36, c: 28, g: 28, m: 25, o: 40, b: 18, w: 18, f: 18, k: 14, z: 10,
  v: 9, p: 14, y: 6, x: 2, j: 3, q: 1, ß: 3,
};

/** Verteilt den Fehler aller Paare auf die Seitenränder, damit nur Ausnahmen eine Unterschneidung brauchen. */
export function balance(letters: readonly Fitted[]): void {
  const small = letters.filter((l) => USE[l.char]);
  const big = letters.filter((l) => l.char >= 'A' && l.char <= 'Z');
  const best = new Map<Fitted, Map<Fitted, number>>();
  for (const a of [...small, ...big]) best.set(a, new Map((USE[a.char] ? small : [...small, ...big]).map((b) => [b, ideal(a.p, b.p)])));
  const miss = (a: Fitted, b: Fitted): number => (best.get(a)?.get(b) ?? 0) - a.right - b.left;
  const mean = (list: readonly Fitted[], f: (o: Fitted) => number): number => {
    const use = (o: Fitted): number => USE[o.char] ?? 14;
    return list.reduce((s, o) => s + f(o) * use(o), 0) / list.reduce((s, o) => s + use(o), 0);
  };
  for (let round = 0; round < 12; round++) {
    for (const l of small) l.right += mean(small, (o) => miss(l, o)) / 2;
    for (const l of small) l.left += mean(small, (o) => miss(o, l)) / 2;
    for (const l of big) l.right += mean([...small, ...big], (o) => miss(l, o)) / 2;
    for (const l of big) l.left += mean(big, (o) => miss(o, l)) / 2;
  }
}

/** Höhe der Nachbarschaft je Art. */
export const TOP = { low: HEIGHT.x, tall: HEIGHT.cap } as const;
