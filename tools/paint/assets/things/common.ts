// Gemeinsames der Gegenstände: Lage und Umrisse, Stoffe (Holz, Stein, Metall, Leder, Tuch) und das ruhende Stück. Einheit = ein Bildpunkt des
// Vorbilds (45,3 je Unit), Gehlinie y = 0, nach oben negativ, Mitte des Standes x = 0.
import { backe, fbm, hex, klemme, MASSSTAB, mix3, type Bewegung, type Blatt, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';

export type P2 = [number, number];
export type Farbe = (x: number, y: number) => RGB;

export const GOLD = hex('#e8b44a'), GOLD_D = hex('#a86a22'), GOLD_H = hex('#ffe39a');
export const STAHL = hex('#8d95a0'), STAHL_D = hex('#474d5a'), STAHL_H = hex('#d3dae0');
export const EISEN = hex('#4a4a50'), EISEN_D = hex('#232228');
export const HOLZ = hex('#74533a'), HOLZ_D = hex('#3e2b20'), HOLZ_H = hex('#a47c52');
export const LEDER = hex('#6b4329'), LEDER_D = hex('#36211a');
export const STEIN = hex('#8a8478'), STEIN_D = hex('#57544f'), STEIN_H = hex('#aca28e');
export const SEIL = hex('#b7a07a'), MOOS = hex('#5c6a34'), DUNKEL = hex('#14100f');

/** Doppelte Dichte: Zeichen und Geschosse sind klein, werden gedreht und in Regal und Anzeige größer gezeigt als in der Welt. */
export const FEIN = 2;

/** Lage eines Teils im Blatt: verschoben nach (x, y), um w gedreht, s-fach groß. */
export function lage(x: number, y: number, w = 0, s = 1) {
  const c = Math.cos(w) * s, q = Math.sin(w) * s, p = (u: number, v: number): P2 => [x + u * c - v * q, y + u * q + v * c];
  return {
    p,
    pt: (l: Pt[]): Pt[] => l.map(([u, v, e]) => [...p(u, v), e] as Pt),
    gl: (l: Gl[]): Gl[] => l.map(([u, v, b]) => [...p(u, v), b * s] as Gl),
    li: (l: P2[]): P2[] => l.map(([u, v]) => p(u, v)),
  };
}

/** Ellipse als Umriss, um w gedreht. */
export function oval(x: number, y: number, rx: number, ry: number, w = 0, n = 32): P2[] {
  const l = lage(x, y, w);
  return Array.from({ length: n }, (_v, i) => l.p(Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * ry));
}

/** Neigt die Normalen der letzten Form (Fläche, die sich als Ganzes dreht), gewichtet mit ihrer Deckung. */
export function kippe(b: Blatt, nx: number, ny: number, k = 1): void {
  const m = b.letzte;
  if (!m) return;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x] * k, i = (y + m.y0) * b.w + x + m.x0;
    if (a <= 0) continue;
    b.nx[i] = klemme(b.nx[i] * (1 - a * 0.5) + nx * a, -1, 1);
    b.ny[i] = klemme(b.ny[i] * (1 - a * 0.5) + ny * a, -1, 1);
  }
}

/** Gerechneter Punkt einer Fläche: Farbe, Normale (null = Wölbung der Form behalten), Strichrichtung, Glanz. */
export interface Flaechenpunkt { f: RGB; n?: P2 | null; win?: number; glanz?: number; lk?: number }

/** Bespannt die letzte Form mit einer gerechneten Oberfläche (Tuch, Bruchflächen); null lässt den Punkt, wie er ist. */
export function bespanne(b: Blatt, male: (x: number, y: number) => Flaechenpunkt | null): void {
  const m = b.letzte;
  if (!m) return;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x], i = (y + m.y0) * b.w + x + m.x0, q = a > 0 ? male((x + m.x0) / b.S + b.ox, (y + m.y0) / b.S + b.oy) : null;
    if (!q) continue;
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] = b.alb[i * 3 + c] * (1 - a) + q.f[c] * a;
    if (q.n) [b.nx[i], b.ny[i]] = [b.nx[i] * (1 - a) + q.n[0] * a, b.ny[i] * (1 - a) + q.n[1] * a];
    if (q.win !== undefined) b.dir[i] = q.win;
    if (q.glanz !== undefined) b.gl[i] = q.glanz * a;
    if (q.lk !== undefined) b.lk[i] *= 1 - a + q.lk * a;
  }
}

/** Zwischen dunkler und heller Fassung einer Farbe, n um 0 (−0,5 … 0,5). */
const schwanke = (f: RGB, dunkel: RGB, hell: RGB, n: number, k = 1.8): RGB => mix3(f, n > 0 ? hell : dunkel, klemme(Math.abs(n) * k));

/** Holzmaserung längs der Richtung w. */
export function holz(seed: number, w = Math.PI / 2, f = HOLZ, dunkel = HOLZ_D, hell = HOLZ_H): Farbe {
  const c = Math.cos(w), s = Math.sin(w);
  return (x, y) => {
    const a = x * c + y * s, q = y * c - x * s, n = fbm(q / 2.6 + seed * 3.7, a / 34 + seed, 3, seed) - 0.5, g = fbm(q / 14 + seed, a / 40, 2, seed + 4) - 0.5;
    return schwanke(f, dunkel, hell, n + g * 0.6, 2.1);
  };
}

/** Bruchstein, fleckig, mit Moos bei `moos` > 0. */
export function stein(seed: number, moos = 0, f = STEIN, dunkel = STEIN_D, hell = STEIN_H): Farbe {
  return (x, y) => {
    const n = fbm(x / 9 + seed * 5, y / 7, 3, seed) - 0.5, g = fbm(x / 30, y / 26, 2, seed + 3) - 0.5, c = schwanke(f, dunkel, hell, n * 0.8 + g, 1.6);
    return moos ? mix3(c, MOOS, moos * klemme((fbm(x / 11, y / 9, 3, seed + 9) - 0.52) * 7)) : c;
  };
}

/** Stoff oder Leder: ruhige Farbe mit dunkleren Wolken. */
export const stoff = (f: RGB, dunkel: RGB, groesse = 16, seed = 5): Farbe => (x, y) => mix3(f, dunkel, klemme(fbm(x / groesse, y / (groesse * 1.6), 3, seed) * 1.5 - 0.42));

/** Metall spiegelt: Streifen quer zur Richtung w, `b` Einheiten breit, von dunkel über den Grundton nach hell. */
export function metall(f: RGB, dunkel: RGB, hell: RGB, w = 0, b = 12, seed = 1): Farbe {
  const c = Math.cos(w), s = Math.sin(w);
  return (x, y) => {
    const q = (y * c - x * s) / b, n = Math.sin(q * 6.283 + seed) * 0.32 + (fbm(q * 2.6, (x * c + y * s) / (b * 2.5), 3, seed) - 0.5) * 0.7;
    return schwanke(f, dunkel, hell, n, 1.7);
  };
}

/** Backt ein Blatt mit Fußpunkt (0, 0). */
export const fertig = (b: Blatt, dichte = 1, fuss: P2 = [0, 0]): Ebenen => backe(b, dichte, fuss);

/** Stück mit einer oder mehreren Bewegungen; `dichte` 2 = doppelt so fein gemalt. */
export const stueck = (id: string, bewegungen: Record<string, Bewegung>, dichte = 1): Stueck => ({ id, masstab: MASSSTAB * dichte, bewegungen });

/** Bewegung aus einem einzigen Bild. */
export const still = (male: () => Ebenen, punkte?: Record<string, P2>): Bewegung => ({ frames: 1, fps: 1, male, ...(punkte ? { punkte: () => inUnits(punkte) } : {}) });

/** Merkpunkte aus Bildpunkten des Vorbilds in Units. */
export const inUnits = (p: Record<string, P2>): Record<string, P2> => Object.fromEntries(Object.entries(p).map(([n, [x, y]]) => [n, [x / MASSSTAB, y / MASSSTAB] as P2]));
