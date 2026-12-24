// Leuchtendes auf Schwarz: Farben des Lichts, weicher Schein und Funkeln. Das Spiel addiert diese Blätter.
import { hex, klemme, type Bild, type RGB } from '../../core';

/** Farben des Lichts im Stein: Kern, helles Inneres, gebrochenes Grün und Rosa, Staub. */
export const LICHT = { kern: hex('#1fa6d0'), hell: hex('#9beaf2'), gruen: hex('#6ff0b8'), rosa: hex('#f6b3cf'), staub: hex('#d9fbff') };

/** Weicher Schein ohne Rand, addiert; `hoch` streckt ihn senkrecht. */
export function schein(g: Bild, x: number, y: number, r: number, f: RGB, k: number, hoch = 1): void {
  for (let j = Math.max(0, Math.floor(y - r * hoch)); j < Math.min(g.h, y + r * hoch); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(g.w, x + r); i++) {
    const a = k * (1 - klemme(Math.hypot(i + 0.5 - x, (j + 0.5 - y) / hoch) / r)) ** 2.4, n = (j * g.w + i) * 4;
    for (let c = 0; c < 3; c++) g.d[n + c] = Math.min(1, g.d[n + c] + f[c] * a);
  }
}

/** Funkeln an einer Spitze: vier ungleiche Zacken und ein kleiner Hof, `w` dreht den Stern. */
export function funkeln(g: Bild, x: number, y: number, gr: number, w: number): void {
  schein(g, x, y, gr * 2.4, LICHT.hell, 0.4);
  const zacke = (a: number, b: number, l: number) => klemme(1.1 - Math.abs(b) * 1.1) * klemme(1 - Math.abs(a) / l) ** 1.5;
  for (let j = Math.floor(-gr * 1.6); j <= gr * 1.6; j++) for (let i = Math.floor(-gr * 1.6); i <= gr * 1.6; i++) {
    const X = Math.floor(x) + i, Y = Math.floor(y) + j, u = i * Math.cos(w) + j * Math.sin(w), v = j * Math.cos(w) - i * Math.sin(w);
    if (X < 0 || Y < 0 || X >= g.w || Y >= g.h) continue;
    const k = Math.max(zacke(u, v, gr * 1.5), zacke(v, u, gr), klemme(1.8 - Math.hypot(i, j))), n = (Y * g.w + X) * 4;
    for (let c = 0; c < 3; c++) g.d[n + c] = Math.min(1, g.d[n + c] + LICHT.staub[c] * k);
  }
}
