// Glatter dunkler Fels: kantige Blöcke und Brocken aus wenigen Flächen, gemalt auf ein Tonbild.
import { fbm, klemme, mix, zufall } from '../../core';
import type { Tonbild, Werte } from '../landscape/toneImage';
import { pm } from '../landscape/toneImage';
import { flaeche } from './prism';

type P2 = [number, number];

/** Kanalwerte zu Schattenton, Zuwachs bei Bodenlicht und Steinanteil (Art „ufer“) oder zu Ton und Normale (Art „stamm“). */
export type Farbe = (schatten: number, licht: number, nx: number) => Werte;
export const alsUfer: Farbe = (t, g) => [klemme(t, 0.01, 0.9), klemme(g), 0.8];
export const alsStamm: Farbe = (t, g, nx) => [klemme(t + g * 0.45, 0.01, 0.9), pm(nx), 0];

/** Ein Felsblock: helle Oberseite, darunter drei kantige Stirnflächen mit eigenem Ton. (x, y) = Mitte der Oberkante. */
export function block(b: Tonbild, x: number, y: number, w: number, h: number, seed: number, hell = 1): void {
  const r = zufall(seed), dt = 3.5 + w * 0.05 + r() * 4, L = x - w / 2, R = x + w / 2, k1 = L + w * (0.22 + r() * 0.2), k2 = L + w * (0.58 + r() * 0.24), sch = (r() - 0.5) * w * 0.16;
  const S: P2[] = [[L, y + dt * (0.5 + r() * 0.4)], [k1, y + dt * (1 + r() * 0.35)], [k2, y + dt * (0.9 + r() * 0.45)], [R, y + dt * (0.3 + r() * 0.4)]];
  const F: P2[] = [[S[0][0] - 2, S[0][1] + h], [S[1][0] + sch, S[1][1] + h], [S[2][0] + sch * 0.6, S[2][1] + h], [S[3][0] + 2, S[3][1] + h]], u1 = r(), u2 = r(), T = [0.11 + r() * 0.05, 0.19 + r() * 0.07, 0.13 + r() * 0.06];
  for (let i = 0; i < 3; i++) flaeche(b, [S[i], S[i + 1], F[i + 1], F[i]], (X, Y) => {
    const d = klemme((Y - y - dt) / h), wolke = fbm(X / 22 + seed, Y / 9, 3, seed) - 0.5, schicht = fbm(X / 60 + i, (Y + X * 0.12) / 3.4, 2, seed + 2) - 0.5;
    return alsUfer((T[i] * (1.15 - 0.7 * d) + wolke * 0.09 + schicht * 0.06) * hell, 0.17 * (1.1 - 0.8 * d) + wolke * 0.1, 0);
  });
  const oben: P2[] = [S[0], [L + w * (0.05 + 0.12 * u1), y - dt * (0.1 + 0.3 * u2)], [L + w * (0.4 + 0.3 * u2), y - dt * 0.5], [R - w * (0.04 + 0.1 * u2), y - dt * (0.1 + 0.3 * u1)], S[3], S[2], S[1]];
  flaeche(b, oben, (X, Y) => {
    const n = fbm(X / 16 + seed, Y / 4, 3, seed + 5) - 0.5;
    return alsUfer((0.2 + n * 0.12) * hell, (0.42 + n * 0.3 - 0.12 * klemme((Y - y) / dt)) * hell, 0);
  });
  for (let i = 0; i < 3; i++) {
    const u = S[i], v = S[i + 1];
    b.zug([[u[0], u[1], 0.4], [mix(u[0], v[0], 0.5), mix(u[1], v[1], 0.5) + 0.4, 0.5 + 0.6 * r()], [v[0], v[1], 0.3]], () => alsUfer(0.32 * hell, 0.5 * hell, 0), 0.55 + 0.3 * r());
    if (i) b.zug([[u[0], u[1], 0.5], [F[i][0], F[i][1], 0.3]], () => [0, 0, 0.8], 0.45);
  }
}

/** Kantiger Brocken aus Dreiecken um eine verrückte Mitte; `liegt` = mit Schattenstrich darunter. */
export function brocken(b: Tonbild, x: number, y: number, s: number, seed: number, farbe: Farbe = alsUfer, hell = 1, liegt = true): void {
  const r = zufall(seed), n = 7 + Math.floor(r() * 3), A: P2[] = [];
  for (let i = 0; i < n; i++) {
    const w = (i / n) * 6.283 + (r() - 0.5) * 0.5, R = s * (0.78 + r() * 0.44);
    A.push([x + Math.cos(w) * R, y - s * 0.18 + Math.min(s * 0.42, Math.sin(w) * R * 0.72)]);
  }
  const K: P2 = [x + (r() - 0.5) * s * 0.7, y - s * (0.3 + r() * 0.3)];
  if (liegt) b.strich(x + s * 0.2, y + s * 0.36, 0, s * 1.5, Math.max(1, s * 0.3), farbe(0.01, 0, 0), 0.5, seed, { form: 1, var: 0 });
  for (let i = 0; i < n; i++) {
    const a = A[i], c = A[(i + 1) % n], nx = ((a[0] + c[0]) / 2 - x) / s, ny = ((a[1] + c[1]) / 2 - y) / s, li = klemme(0.45 - 0.75 * ny), t = 0.08 + 0.17 * li + (r() - 0.5) * 0.05;
    flaeche(b, [a, c, K], (X, Y) => {
      const k = (fbm(X / 5 + seed, Y / 4, 2, seed) - 0.5) * 0.12;
      return farbe((t + k) * hell, (0.08 + 0.5 * li ** 1.4 + k) * hell, klemme(nx, -0.8, 0.8));
    });
    if (li > 0.7) b.zug([[a[0], a[1], 0.3], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0.75], [c[0], c[1], 0.3]], () => farbe(0.34 * hell, 0.5 * hell, klemme(nx, -1, 1)), li * 0.8, true);
  }
}
