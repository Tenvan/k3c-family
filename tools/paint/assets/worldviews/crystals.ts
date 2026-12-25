// Kristalle: sechsseitige Prismen mit Spitze, Flächen in verschiedenem Licht, Einschlüsse, glühende Kanten.
import { Bild, fbm, glatt, klemme, reihe, strich, zufall, zug, type RGB } from '../../core';
import { flaeche } from './build';
import type { P2 } from './stage';

/** Kristall: Fuß (x, y), Länge, halbe Breite, Neigung aus der Senkrechten; `glut` 0..1 leuchtet von innen, `lx` Lichtseite. */
export interface Kristall { x: number; y: number; l: number; b: number; n: number; glut?: number; lx?: number; seed: number; hell?: number }

export function kristall(z: Bild, q: Kristall, f: RGB[]): void {
  const r = zufall(q.seed), c = Math.cos(q.n), s = Math.sin(q.n), glut = q.glut ?? 0, lx = q.lx ?? 0, hell = q.hell ?? 0;
  // Eigene Achsen: u quer (-1..1 der halben Breite), t längs (0 Fuß bis 1 Spitze)
  const p = (u: number, t: number): P2 => [q.x + u * q.b * c + t * q.l * s, q.y + u * q.b * s - t * q.l * c];
  const lage = (X: number, Y: number): P2 => { const dx = X - q.x, dy = Y - q.y; return [(dx * c + dy * s) / q.b, (dx * s - dy * c) / q.l]; };
  const k1 = -0.42 + r() * 0.24, k2 = 0.3 + r() * 0.26, spitze = 1 - Math.min(0.42, (q.b * (1.5 + r() * 0.7)) / q.l), ecke = (r() - 0.5) * 0.4, v = [spitze - r() * 0.05, spitze - 0.03 - r() * 0.05, spitze - r() * 0.05, spitze - 0.02 - r() * 0.06];
  const male = (e: P2[], grund: number, dreh: number) => flaeche(z, e, (X, Y) => {
    const [u, t] = lage(X, Y), innen = fbm(u * 3.2 + q.seed, t * q.l / 170, 3, q.seed) - 0.5, faser = fbm(u * 13 + q.seed, t * q.l / 240, 2, q.seed + 3) - 0.5, bruch = glatt(0.62, 0.7, fbm(u * 2 + t * 3 * dreh, t * q.l / 90 - u, 2, q.seed + 7)) * 0.14;
    return reihe(f, grund + hell + innen * 0.42 + faser * 0.2 + bruch + glut * (0.55 - 0.3 * Math.abs(u)) * (0.6 + 0.4 * (1 - t)) - 0.16 * glatt(0.22, 0, t) + 0.12 * glatt(0.55, 1, t));
  });
  const seiten = [0.32 - lx * 0.2, 0.42, 0.3 + lx * 0.22];
  male([p(-1, 0), p(-1, v[0]), p(k1, v[1]), p(k1, 0)], seiten[0], 1);
  male([p(k1, 0), p(k1, v[1]), p(k2, v[2]), p(k2, 0)], seiten[1], -1);
  male([p(k2, 0), p(k2, v[2]), p(1, v[3]), p(1, 0)], seiten[2], 1);
  male([p(-1, v[0]), p(ecke, 1), p(k1, v[1])], seiten[0] + 0.2, -1);
  male([p(k1, v[1]), p(ecke, 1), p(k2, v[2])], seiten[1] + 0.24, 1);
  male([p(k2, v[2]), p(ecke, 1), p(1, v[3])], seiten[2] + 0.1, -1);
  // Pinselzüge längs der Flächen
  for (let i = 0; i < Math.min(900, q.l * q.b * 0.035); i++) {
    const u = (r() * 2 - 1) * 0.93, t = 0.02 + r() * (spitze - 0.1), [X, Y] = p(u, t), grund = seiten[u < k1 ? 0 : u < k2 ? 1 : 2] + (fbm(u * 3.2 + q.seed, (t * q.l) / 170, 3, q.seed) - 0.5) * 0.42;
    strich(z, X, Y, q.n - 1.5708, q.l * (0.02 + r() * 0.035), 0.6 + q.b * (0.012 + r() * 0.03), reihe(f, klemme(grund + hell + glut * (0.5 - 0.3 * Math.abs(u)) + (r() - 0.5) * 0.24 - 0.16 * glatt(0.22, 0, t))), 0.42, i, { form: 1, var: 0.1, sperre: true });
  }
  kanten(z, [[p(k1, 0.03), p(k1, v[1])], [p(k2, 0.03), p(k2, v[2])], [p(-1, v[0]), p(k1, v[1])], [p(k1, v[1]), p(k2, v[2])], [p(k2, v[2]), p(1, v[3])], [p(-1, v[0]), p(ecke, 1)], [p(k1, v[1]), p(ecke, 1)], [p(k2, v[2]), p(ecke, 1)], [p(1, v[3]), p(ecke, 1)], [p(1, 0.05), p(1, v[3])], [p(-1, 0.05), p(-1, v[0])]], q, f);
}

/** Kanten fangen Licht, unterschiedlich stark. */
function kanten(z: Bild, k: [P2, P2][], q: Kristall, f: RGB[]): void {
  const r = zufall(q.seed + 50), dick = klemme(q.b / 34, 0.5, 1.7);
  for (const [a, b] of k) {
    const h = klemme(0.62 + (q.hell ?? 0) + (q.glut ?? 0) * 0.4 + r() * 0.3), m = 0.35 + r() * 0.5;
    zug(z, [[a[0], a[1], dick * 0.4], [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, dick], [b[0], b[1], dick * 0.6]], () => reihe(f, h), 0.45 + r() * 0.4);
  }
}

/** Strauß von Kristallen aus einem Fuß; Neigung nach außen, die Mitte am längsten. */
export function strauss(z: Bild, x: number, y: number, l: number, n: number, f: RGB[], o: { glut?: number; lx?: number; hell?: number; weit?: number; seed: number }): void {
  const r = zufall(o.seed), alle = Array.from({ length: n }, (_v, i) => {
    const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, lang = l * (1 - 0.55 * Math.abs(t) ** 1.2) * (0.72 + r() * 0.4);
    return { x: x + t * l * 0.24 * (o.weit ?? 1), y: y + r() * l * 0.03, l: lang, b: lang * (0.09 + r() * 0.05), n: t * 0.75 * (o.weit ?? 1) + (r() - 0.5) * 0.16, glut: o.glut, lx: o.lx, hell: o.hell, seed: o.seed * 7 + i };
  });
  for (const q of alle.sort((a, b) => b.l - a.l)) kristall(z, q, f);
}

/** Sternblitz: vier feine Strahlen. */
export function blitz(z: Bild, x: number, y: number, g: number, f: RGB, a = 0.9): void {
  for (const w of [0, 1.57]) strich(z, x, y, w, g, Math.max(0.6, g * 0.05), f, a, 1, { form: 1, var: 0 });
  strich(z, x, y, 0, g * 0.14, g * 0.14, [1, 1, 1], a, 2, { form: 2, var: 0 });
}
