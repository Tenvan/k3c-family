// Kristallkörper als konvexe Vielflächner: aus Punkten im Raum entsteht die Hülle mit ebenen Flächen und ihren Kanten.
// Achsen: x längs des Kristalls, y quer (im Bild nach unten), z zum Betrachter. Gerechnet wird je Form nur einmal.
import { hash2, zufall } from '../../core';

export type P3 = [number, number, number];
/** Fläche: Ecken im Umlauf, Achsen der Malerei in der Fläche (u längs der Maserung) und ihr Nullpunkt. */
export interface Facette { ecken: number[]; mitte: P3; u: P3; v: P3; weit: number; ton: number; nr: number }
/** Kante zwischen zwei Ecken mit den beiden Flächen, die sich dort treffen. */
export interface Kante { a: number; b: number; f: number; g: number }
export interface Kristall { ecken: P3[]; flaechen: Facette[]; kanten: Kante[]; seed: number }

export const minus = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const kreuzprodukt = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const punkt3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function einheit(a: P3): P3 {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
const mittel = (p: P3[]): P3 => [0, 1, 2].map((c) => p.reduce((s, q) => s + q[c], 0) / p.length) as P3;

/** Punkte auf der Ebene durch i, j, k, wenn alle übrigen auf einer Seite liegen; sonst null. Die Normale zeigt nach außen. */
function ebene(p: P3[], [i, j, k]: number[], eps: number): { n: P3; auf: number[] } | null {
  let n = kreuzprodukt(minus(p[j], p[i]), minus(p[k], p[i]));
  if (Math.hypot(...n) < 1e-6) return null;
  n = einheit(n);
  let vor = 0, hinter = 0;
  const auf: number[] = [];
  for (let q = 0; q < p.length; q++) {
    const d = punkt3(n, minus(p[q], p[i]));
    if (d > eps) vor++;
    else if (d < -eps) hinter++;
    else auf.push(q);
    if (vor && hinter) return null;
  }
  return { n: vor ? [-n[0], -n[1], -n[2]] : n, auf };
}

/** Bringt die Ecken einer Fläche in Umlauf und wirft weg, was auf einer Seite dazwischen liegt. */
function umlauf(p: P3[], auf: number[], n: P3): number[] {
  const m = mittel(auf.map((q) => p[q])), u = einheit(minus(p[auf[0]], m)), v = kreuzprodukt(n, u), w = (q: number) => Math.atan2(punkt3(minus(p[q], m), v), punkt3(minus(p[q], m), u));
  const r = [...auf].sort((a, b) => w(a) - w(b));
  return r.filter((q, i) => {
    const a = p[r[(i + r.length - 1) % r.length]], b = p[r[(i + 1) % r.length]];
    return Math.hypot(...kreuzprodukt(einheit(minus(p[q], a)), einheit(minus(b, p[q])))) > 1e-3;
  });
}

/** Maserung: längs der Kristallachse, auf quer stehenden Flächen längs ihrer größten Ausdehnung. */
function achsen(p: P3[], ecken: number[], m: P3, n: P3): { u: P3; v: P3; weit: number } {
  let u: P3 = [1 - n[0] * n[0], -n[0] * n[1], -n[0] * n[2]];
  const weit = Math.max(...ecken.map((q) => Math.hypot(...minus(p[q], m))));
  if (Math.hypot(...u) < 0.45) u = minus(p[ecken.reduce((a, b) => (Math.hypot(...minus(p[a], m)) > Math.hypot(...minus(p[b], m)) ? a : b))], m);
  u = einheit(u);
  return { u, v: kreuzprodukt(n, u), weit };
}

function kantenVon(flaechen: Facette[]): Kante[] {
  const alle = new Map<string, Kante>();
  flaechen.forEach((f, nr) => f.ecken.forEach((a, i) => {
    const b = f.ecken[(i + 1) % f.ecken.length], k = a < b ? `${a},${b}` : `${b},${a}`, da = alle.get(k);
    if (da) da.g = nr;
    else alle.set(k, { a, b, f: nr, g: nr });
  }));
  return [...alle.values()];
}

/** Konvexe Hülle; `seed` bestimmt den Grundton der Flächen und ihre Maserung. */
export function huelle(p: P3[], seed: number): Kristall {
  const eps = 0.004 * Math.max(...p.map((q) => Math.hypot(...q))), flaechen: Facette[] = [], bekannt = new Set<string>();
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    const e = ebene(p, [i, j, k], eps);
    if (!e || bekannt.has(e.auf.join())) continue;
    bekannt.add(e.auf.join());
    const ecken = umlauf(p, e.auf, e.n), mitte = mittel(ecken.map((q) => p[q])), nr = flaechen.length;
    if (ecken.length > 2) flaechen.push({ ecken, mitte, ...achsen(p, ecken, mitte, e.n), ton: hash2(nr, seed, 71), nr });
  }
  return { ecken: p, flaechen, kanten: kantenVon(flaechen), seed };
}

/** Ring eines Prismas: Lage auf der Achse, Halbmesser, Versatz quer und in die Tiefe. */
export type Ring = [x: number, r: number, y?: number, z?: number];
/** Gibt allen Flächen einer Seite denselben Ton: Lange Platten sind längs geschliffen, sonst wechseln hell und dunkel wie auf einem Schachbrett. */
function langschliff(k: Kristall, lage: number[], n: number): Kristall {
  for (const f of k.flaechen) {
    const [a, b, ...mehr] = [...new Set(f.ecken.map((e) => lage[e]).filter((e) => e >= 0))].sort((x, y) => x - y);
    if (mehr.length || b === undefined) continue;
    f.ton = hash2(b - a === 1 ? a : n, k.seed, 72);
  }
  return k;
}
/** Prisma mit n Seiten: gleicher Querschnitt in allen Ringen, darum bleiben alle Flächen eben. `tief` = Dicke zum Betrachter hin, `lang` = längs geschliffen. */
export function prisma(ringe: Ring[], n: number, seed: number, tief = 1, lang = false): Kristall {
  const r = zufall(seed * 131 + 7), w0 = r() * 6.283, ecken: P3[] = [], lage: number[] = [], quer = Array.from({ length: n }, (_v, i) => [w0 + ((i + (r() - 0.5) * 0.55) / n) * 6.283, 0.86 + 0.2 * r()]);
  for (const [x, rad, y = 0, z = 0] of ringe) {
    if (rad < 0.5) {
      ecken.push([x, y, z]);
      lage.push(-1);
    } else quer.forEach(([w, k], i) => {
      ecken.push([x, y + Math.cos(w) * rad * k, z + Math.sin(w) * rad * k * tief]);
      lage.push(i);
    });
  }
  return lang ? langschliff(huelle(ecken, seed), lage, n) : huelle(ecken, seed);
}

/** Runder Brocken aus vielen Facetten, z. B. der Hinterleib der Spinne. */
export function knolle(rx: number, ry: number, rz: number, n: number, seed: number): Kristall {
  const r = zufall(seed * 57 + 3), p = Array.from({ length: n }, (_v, i): P3 => {
    const x = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - x * x), w = i * 2.39996 + (r() - 0.5) * 0.5, k = 0.93 + 0.12 * r();
    return [x * rx * k, Math.cos(w) * q * ry * k, Math.sin(w) * q * rz * k];
  });
  return huelle(p, seed);
}
