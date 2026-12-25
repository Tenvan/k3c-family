// Grubenholz: Balken, Rahmen, Laternen, Gleis, Lore, Förderrad. Licht kommt von einer Liste Lampen.
import { Bild, fbm, glatt, hash2, klemme, reihe, strich, zufall, zug, type RGB } from '../../core';
import { flaeche } from './build';
import { koerper, punktlicht, type Relief } from './relief';
import { schein, type P2, type P3, type Ton } from './stage';

/** Lampe: Ort, Reichweite, Stärke. */
export type Lampe = [number, number, number, number];
export const helle = (l: Lampe[]): Ton => (x, y) => l.reduce((s, [a, b, w, k]) => s + k * Math.exp(-((Math.hypot(x - a, y - b) / w) ** 1.25)), 0);
/** Für Fels: jede Lampe als Punktlicht. */
export const lampenlicht = (l: Lampe[], hoch = 70): Relief['licht'] => { const alle = l.map(([a, b, w, k]) => punktlicht(a, b, hoch, w, k)); return (x, y) => alle.map((f) => f(x, y)); };

/** Runde Scheibe, etwa Niete oder Rad (`q` staucht waagrecht). */
export const kreis = (z: Bild, x: number, y: number, r: number, f: RGB, q = 1): void => flaeche(z, Array.from({ length: 18 }, (_v, i): P2 => [x + Math.cos(i * 0.349) * r * q, y + Math.sin(i * 0.349) * r]), () => f);

/** Balken von a nach b: Maserung längs, Kante zur stärksten Lampe hell. */
export function balken(z: Bild, a: P2, b: P2, dick: number, f: RGB[], lampen: Lampe[], seed: number, grund = 0.1): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, h = dick / 2, p: P2[] = [], n = Math.max(3, Math.round(l / 46)), hell = helle(lampen);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const t = s < 0 ? i / n : 1 - i / n, w = h * (1 + (hash2(i, s + 3, seed) - 0.5) * 0.13); p.push([a[0] + ux * l * t - uy * w * s, a[1] + uy * l * t + ux * w * s]); }
  const [lx, ly] = [...lampen].sort((q, r) => Math.hypot(q[0] - (a[0] + b[0]) / 2, q[1] - (a[1] + b[1]) / 2) / q[2] - Math.hypot(r[0] - (a[0] + b[0]) / 2, r[1] - (a[1] + b[1]) / 2) / r[2])[0] ?? [0, 0];
  flaeche(z, p, (X, Y) => {
    const t = (X - a[0]) * ux + (Y - a[1]) * uy, v = klemme((-(X - a[0]) * uy + (Y - a[1]) * ux) / h, -1, 1), zu = Math.sign(-(lx - X) * uy + (ly - Y) * ux), q = hell(X, Y);
    const faser = fbm(t / 70 + seed * 7, v * 3.4 + (fbm(t / 50, v, 2, seed) - 0.5) * 2.4, 4, seed) - 0.5, riss = 1 - glatt(0.02, 0.1, Math.abs(fbm(t / 130 + seed, v * 2.1, 3, seed + 5) - 0.5));
    return reihe(f, grund + q * (0.72 + 0.5 * v * zu) + faser * (0.24 + q * 0.5) - riss * 0.16 + glatt(0.7, 0.98, v * zu) * (0.06 + q * 0.4) - glatt(0.6, 1, -v * zu) * 0.1);
  });
}

/** Eisenband quer um einen senkrechten Balken, mit Nieten. */
export function eisenband(z: Bild, x: number, y: number, breit: number, hoch: number, f: RGB[], lampen: Lampe[]): void {
  const hell = helle(lampen);
  flaeche(z, [[x - breit / 2, y], [x + breit / 2, y], [x + breit / 2, y + hoch], [x - breit / 2, y + hoch]], (X, Y) => reihe(f, 0.1 + hell(X, Y) * 0.7 + (Y < y + 2 ? 0.2 : 0) - 0.12 * glatt(hoch * 0.6, hoch, Y - y) + (fbm(X / 9, Y / 7, 2, 4) - 0.5) * 0.2));
  const quer = breit >= hoch, g = Math.min(breit, hoch) * 0.17;
  for (const u of [-0.36, 0, 0.36]) {
    const X = x + (quer ? u * breit : 0), Y = y + hoch / 2 + (quer ? 0 : u * hoch);
    kreis(z, X + 1, Y + 1.4, g * 1.15, reihe(f, 0)); kreis(z, X, Y, g, reihe(f, 0.24 + hell(X, Y) * 0.6)); kreis(z, X - g * 0.2, Y - g * 0.3, g * 0.45, reihe(f, 0.42 + hell(X, Y) * 0.8));
  }
}

/** Laterne an einer Kette der Länge `l`; Licht und Hof inbegriffen. */
export function lampe(z: Bild, x: number, y: number, k: number, l: number, eisen: RGB[], glut: RGB, hof = 1): void {
  for (let i = 0; i < l / (7 * k); i++) { const Y = y - 34 * k - i * 7 * k; if (i % 2) zug(z, [[x, Y - 4 * k, 1.2 * k], [x, Y + 4 * k, 1.2 * k]], () => reihe(eisen, 0.3)); else for (const s of [-1, 1]) zug(z, [[x, Y - 4.4 * k, k], [x + s * 2.8 * k, Y - 2 * k, k], [x + s * 2.8 * k, Y + 2 * k, k], [x, Y + 4.4 * k, k]], () => reihe(eisen, 0.36 + 0.06 * s)); }
  const p = (q: P2[]): P2[] => q.map(([u, v]) => [x + u * k, y + v * k]);
  schein(z, x, y, 110 * k * hof, glut, 0.75, 0.45);
  flaeche(z, p([[-10, -14], [10, -14], [12, 14], [-12, 14]]), (_X, Y) => { const v = 1 - Math.abs(Y - y) / (15 * k); return [glut[0] * (0.7 + v * 0.7), glut[1] * (0.6 + v * 0.9), glut[2] * (0.5 + v * 1.4)]; });
  strich(z, x, y + 2 * k, 1.57, 8 * k, 4.6 * k, [1.3, 1.25, 1], 1, 2, { form: 1, var: 0 });
  for (const u of [-11, 0, 11]) zug(z, [[x + u * k * 0.95, y - 15 * k, 1.1 * k], [x + u * k * 1.1, y + 15 * k, 1.1 * k]], () => reihe(eisen, 0.14));
  flaeche(z, p([[-15, -14], [-6, -28], [6, -28], [15, -14]]), (X) => reihe(eisen, 0.3 - (X - x) / k / 60));
  flaeche(z, p([[-15, 14], [15, 14], [13, 20], [-13, 20]]), () => reihe(eisen, 0.22));
  zug(z, [[x - 4 * k, y - 28 * k, k], [x, y - 35 * k, k], [x + 4 * k, y - 28 * k, k]], () => reihe(eisen, 0.4));
}

/** Gleis auf den Betrachter zu: Spurweite wächst von (y0, g0) nach (y1, g1); `x` je Höhe. */
export function gleis(z: Bild, x: (t: number) => number, [y0, g0]: P2, [y1, g1]: P2, holz: RGB[], eisen: RGB[], lampen: Lampe[]): void {
  const hell = helle(lampen), T = (i: number, n: number) => (i / n) ** 1.9, n = 17, g = (t: number) => g0 + (g1 - g0) * t, Y = (t: number) => y0 + (y1 - y0) * t;
  for (let i = 0; i <= n; i++) {
    const t = T(i, n), b = g(t) * 1.55, dick = 2 + 20 * t, schief = (hash2(i, 2, 5) - 0.5) * dick * 0.6;
    balken(z, [x(t) - b, Y(t) + schief], [x(t) + b, Y(t) - schief], dick, holz, lampen, i + 90, 0.08);
  }
  for (const s of [-1, 1]) for (const [dy, dick, ton] of [[2, 1.25, 0], [0, 1, 0.2], [-0.5, 0.4, 0.62]]) zug(z, Array.from({ length: 24 }, (_v, i): P3 => { const t = i / 23; return [x(t) + s * g(t), Y(t) + dy * (1 + t * 2), (0.9 + 6 * t) * dick]; }), (v) => reihe(eisen, ton + hell(x(v) + s * g(v), Y(v)) * 0.7 * (ton > 0 ? 1 : 0.1)));
}

/** Lore von vorn: Kasten mit Bändern, Räder, darauf Erz mit Goldbrocken. */
export function lore(z: Bild, x: number, y: number, k: number, f: { holz: RGB[]; eisen: RGB[]; stein: RGB[]; gold: RGB[] }, lampen: Lampe[], seed: number): void {
  const p = (q: P2[]): P2[] => q.map(([u, v]) => [x + u * k, y + v * k]), licht = lampenlicht(lampen, 90), r = zufall(seed);
  for (const s of [-1, 1]) for (const [g, ton] of [[17, 0.05], [14, 0.24], [6, 0.5]]) kreis(z, x + s * 52 * k, y - 12 * k, g * k, reihe(f.eisen, ton + helle(lampen)(x, y) * 0.3), 0.5);
  balken(z, [x - 62 * k, y - 20 * k], [x + 62 * k, y - 20 * k], 12 * k, f.holz, lampen, seed, 0.05);
  const brocken = Array.from({ length: 34 }, (): [number, number, number, boolean] => { const u = (r() + r() - 1) * 78, hoch = 34 * (1 - (u / 84) ** 2); return [u, -112 - r() * hoch, 9 + r() * 13, r() < 0.42]; }).sort((a, b) => a[1] - b[1]);
  brocken.forEach(([u, v, g, gold], i) => koerper(z, p(Array.from({ length: 7 }, (_w, j): P2 => { const w = (j / 7) * 6.283, d = g * (0.75 + r() * 0.5); return [u + Math.cos(w) * d, v + Math.sin(w) * d * 0.85]; })), gold ? f.gold : f.stein, licht, { rund: g * 0.24 * k, rau: 0.4, seed: seed + i, grund: gold ? 0.3 : 0.08, strich: [5, 1.4] }));
  flaeche(z, p([[-88, -118], [88, -118], [66, -26], [-66, -26]]), (X, Y) => { const v = (Y - y) / k, lage = Math.floor((v + 118) / 23), rest = ((v + 118) / 23) % 1, q = helle(lampen)(X, Y); return reihe(f.holz, 0.1 + q * 0.5 + (hash2(lage, 3, seed) - 0.5) * 0.12 - glatt(0.88, 1, rest) * 0.2 + glatt(0.14, 0, rest) * 0.1 + (fbm(X / 44, Y / 4, 3, seed) - 0.5) * 0.36 - Math.abs(X - x) / k / 900); });
  for (const [a, b, c, d] of [[-90, -120, 90, 9], [-70, -34, 70, 9]]) flaeche(z, p([[a, b], [c, b], [c, b + d], [a, b + d]]), (X, Y) => reihe(f.eisen, 0.2 + helle(lampen)(X, Y) * 0.6 + (Y < y + (b + 2.4) * k ? 0.24 : 0)));
  for (const s of [-1, 0, 1]) {
    flaeche(z, p([[s * 84 - 6, -120], [s * 84 + 6, -120], [s * 64 + 5, -26], [s * 64 - 5, -26]]), (X, Y) => reihe(f.eisen, 0.16 + helle(lampen)(X, Y) * 0.6 - (X - x - s * 74 * k) / k / 60));
    for (const v of [-112, -86, -60, -34]) { const u = s * (84 - ((v + 120) / 94) * 20); kreis(z, x + u * k, y + v * k, 2.6 * k, reihe(f.eisen, 0.7)); }
  }
}

/** Förderrad oder Wasserrad mit Speichen. */
export function rad(z: Bild, x: number, y: number, r: number, n: number, f: RGB[], lampen: Lampe[], schaufeln = false): void {
  for (let i = 0; i < n; i++) { const w = (i / n) * 6.283 + 0.12; balken(z, [x, y], [x + Math.cos(w) * r, y + Math.sin(w) * r], r * 0.055, f, lampen, i + 5); if (schaufeln) balken(z, [x + Math.cos(w) * r * 0.93, y + Math.sin(w) * r * 0.93], [x + Math.cos(w + 0.06) * r * 1.16, y + Math.sin(w + 0.06) * r * 1.16], r * 0.13, f, lampen, i + 40); }
  const hell = helle(lampen), ringe: P2[] = [[1, 0.05], [0.82, 0.028], [0.16, 0.05]];
  for (const [d, b] of ringe) for (const [o, ton] of [[0, 0.05], [-0.25, 0.3]]) { const m = 72; for (let i = 0; i < m; i++) { const w = (i / m) * 6.283, v = ((i + 1.1) / m) * 6.283, X = x + Math.cos(w) * r * d, Y = y + Math.sin(w) * r * d, g = r * b * (1 + o * 1.4); zug(z, [[X, Y + o * g, g], [x + Math.cos(v) * r * d, y + Math.sin(v) * r * d + o * g, g]], () => reihe(f, ton + hell(X, Y) * (ton + 0.35) + (hash2(i, 3, 4) - 0.5) * 0.06)); } }
}
