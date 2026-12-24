// Mauerwerk und Oberflächen: fleckige Farben, Quader mit abgeschlagenen Ecken, Risse, Ringe, Gewände.
import { fbm, glatt, glied, mix, mix3, rausch, zufall, type Gl, type RGB } from '../../core';
import { BREITE, getoent, STOFF } from './common';
import type { Blech, P2 } from './sheet';

export type Farbe = (x: number, y: number) => RGB;
export type Wurf = () => number;
const { stein: ST, steinD: SD, rost: RO } = STOFF;

/** Eigenfarbe mit Flecken: Rost läuft in Fahnen, Ruß in Wolken; sx, sy = Größe der Flecken. */
export const fleckig = (a: RGB, c: RGB, k: number, seed: number, sx = 26, sy = 60): Farbe => (x, y) => {
  const n = glatt(0.46, 0.72, fbm(x / sx, y / sy, 3, seed)) * k, h = 0.86 + 0.28 * fbm(x / 9, y / 11, 2, seed + 3);
  return [mix(a[0], c[0], n) * h, mix(a[1], c[1], n) * h, mix(a[2], c[2], n) * h];
};

export const kiste = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Teilt x0 bis x1 in deutlich ungleiche Stücke (0,45- bis 2-faches Mittel). */
export function schnitte(x0: number, x1: number, mittel: number, r: Wurf): number[] {
  const o = [x0];
  for (let x = x0; ;) {
    const q = r();
    x += mittel * (q < 0.3 ? 0.5 + r() * 0.25 : q < 0.8 ? 0.8 + r() * 0.5 : 1.5 + r() * 0.5);
    if (x > x1 - mittel * 0.4) break;
    o.push(x);
  }
  return [...o, x1];
}

/** Quader mit abgeschlagenen Ecken und manchmal einer Kerbe in der Oberkante. */
export function quader(x0: number, y0: number, x1: number, y1: number, seed: number, ecke = 3): P2[] {
  const r = zufall(seed), w = x1 - x0, h = y1 - y0, g = Math.min(w, h) * 0.45, j = () => (r() - 0.5) * ecke * 0.3;
  const E = Array.from({ length: 4 }, () => Math.min(r() < 0.2 ? ecke * (0.6 + r() * 1.3) : ecke * 0.3 * r(), g)), o: P2[] = [[x0 + E[0], y0 + j()]];
  if (r() < 0.3 && w > ecke * 6) {
    const u = x0 + w * (0.3 + r() * 0.4);
    o.push([u - ecke, y0 + j()], [u, y0 + ecke * (0.4 + r() * 0.5)], [u + ecke * 1.2, y0 + j()]);
  }
  o.push([x1 - E[1], y0 + j()], [x1 + j(), y0 + E[1] * (0.6 + r() * 0.6)], [x1 + j(), y0 + h * (0.4 + r() * 0.3)], [x1 + j(), y1 - E[2]], [x1 - E[2] * 0.8, y1 + j()]);
  o.push([x0 + E[3], y1 + j()], [x0 + j(), y1 - E[3] * 0.8], [x0 + j(), y0 + E[0] * (0.6 + r() * 0.5)]);
  return o;
}

/** Grob gebrochener Block für Trümmer im Vordergrund. */
export function block(x0: number, y0: number, x1: number, y1: number, seed: number, j = 2): P2[] {
  const r = zufall(seed), o: P2[] = [], ecken: P2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (let k = 0; k < 4; k++) {
    const [a, b] = [ecken[k], ecken[(k + 1) % 4]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22));
    for (let i = 0; i < m; i++) {
      const t = i / m, e = i ? 0.9 : 2;
      o.push([mix(a[0], b[0], t) + (r() - 0.5) * j * e, mix(a[1], b[1], t) + (r() - 0.5) * j * e]);
    }
  }
  return o;
}

/** Ring als ein Zug mit Loch (Umlauf gegenläufig): halbe Achsen, Drehung, Dicke. */
export function ring(cx: number, cy: number, rx: number, ry: number, w: number, dick: number, n = 28): P2[] {
  const c = Math.cos(w), s = Math.sin(w), o: P2[] = [], p = (a: number, d: number): P2 => {
    const x = Math.cos(a) * (rx - d), y = Math.sin(a) * (ry - d);
    return [cx + x * c - y * s, cy + x * s + y * c];
  };
  for (let i = 0; i <= n; i++) o.push(p((i / n) * Math.PI * 2, 0));
  for (let i = n; i >= 0; i--) o.push(p((i / n) * Math.PI * 2, dick));
  return o;
}

/** Haarriss im Stein. */
export function riss(b: Blech, x: number, y: number, l: number, r: Wurf): void {
  const p: Gl[] = [[x, y, 0.9]];
  for (let i = 1; i < 5; i++) p.push([x + (r() - 0.5) * 5 + i * 0.8, y + (l * i) / 4, 0.9 * (1 - i / 5)]);
  b.form(glied(p, 2), { f: [0.08, 0.08, 0.1], rund: 1, ao: 0, nur: true, a: 0.8, lk: 0.3 });
}

/** Ein Stein der Kaimauer oder eines Sockels, leicht verkippt, selten rostig oder gerissen. */
export function mauerstein(b: Blech, [x0, y0, x1, y1]: readonly [number, number, number, number], seed: number, r: Wurf, o: { hell: RGB; dunkel: RGB; ecke?: number }): void {
  const g = 0.62 + r() * 0.62, kalt = r() * 0.14, rost = r() < 0.14 ? 0.3 : 0, f = fleckig(mix3(o.hell, RO, rost), o.dunkel, 0.8, seed, 24, 8);
  b.form(quader(x0, y0, x1, y1, seed, o.ecke ?? 4), {
    f: (X, Y) => {
      const c = f(X, Y);
      return [c[0] * g * (1 - kalt), c[1] * g, c[2] * g * (1 + kalt)];
    }, rund: 2.8, ao: 0.7, aoR: 4, lk: 0.7 + r() * 0.3, win: (X, Y) => (fbm(X / 26, Y / 16, 2, 7) - 0.5) * 0.7,
  }).neige((r() - 0.5) * 0.4, (r() - 0.5) * 0.36, 0.24);
  if (r() < 0.09 && x1 - x0 > 16) riss(b, mix(x0, x1, 0.2 + 0.6 * r()), y0 + 1, (y1 - y0) * (0.5 + 0.4 * r()), r);
}

/** Sockel aus drei Lagen ungleicher Quader, nach unten breiter. s = Breite des Pfeilers / 100. */
export function sockel(b: Blech, x: number, br: number, y0: number, seed: number): void {
  const s = br / 100, h = br / 2, r = zufall(seed * 13 + 5);
  for (const [w, o] of [[1.12, 78], [1.36, 48], [1.6, 20]]) b.form(kiste(x - h * w, y0 - o * s, x + h * w, y0 + 3), { f: [0.1, 0.105, 0.12], rund: 3, ao: 0.5, aoR: 8 * s, lk: 0.3, win: 0 });
  let y = 82 + r() * 6;
  const lagen = [30 + r() * 10, 22 + r() * 5];
  for (const [k, hh] of [...lagen, y + 6 - lagen[0] - lagen[1]].entries()) {
    const w = [1.22, 1.46, 1.7][k], v = (r() - 0.5) * 0.06, xs = schnitte(x - h * (w - v), x + h * (w + v), (26 + 8 * k) * s, r);
    for (let i = 0; i + 1 < xs.length; i++) {
      const X = xs[i], X2 = xs[i + 1], m = ((X + X2) / 2 - x) / (h * w), dv = (r() - 0.5) * 2.4 * s, f = fleckig(mix3(ST, SD, r()), mix3(SD, RO, r() * 0.35), 0.6, seed + i + k * 9, 18, 9);
      b.form(quader(X + 0.7 * s, y0 - y * s + dv, X2 - 0.7 * s, y0 - (y - hh) * s - s, seed * 31 + i + k * 17, 4.5 * s), {
        f: getoent(f, 0.72 + r() * 0.5), rund: 3.4 * s, ao: 0.7, aoR: 5 * s, lk: 0.8 + r() * 0.2, win: (p, q) => (fbm(p / 24, q / 12, 2, seed + i) - 0.5) * 0.9,
      }).neige(m * 0.7 + (r() - 0.5) * 0.2, (r() - 0.5) * 0.24, 0.24);
      if (r() < 0.16 && X2 - X > 26 * s) riss(b, X + (X2 - X) * (0.3 + r() * 0.4), y0 - y * s + 2, hh * s * (0.4 + 0.4 * r()), r);
    }
    y -= hh;
  }
}

/** Bruchstein mit Facetten: Umriss, darauf Flächen vom Scheitel zum Rand. */
export function fels(b: Blech, x: number, y: number, s: number, seed: number): void {
  const r = zufall(seed * 7 + 3), n = 7 + ((r() * 3) | 0), e = 0.62 + r() * 0.2, d = r() * 6.28, f = fleckig([0.4, 0.43, 0.49], [0.3, 0.3, 0.32], 0.8, seed, 9, 8);
  const p = Array.from({ length: n }, (_v, i): P2 => {
    const a = d + ((i + (r() - 0.5) * 0.7) / n) * 6.283, R = s * (0.82 + r() * 0.34);
    return [x + Math.cos(a) * R, y + Math.min(Math.sin(a) * R * e, s * 0.42)];
  });
  b.form(p, { f, rund: Math.max(1.6, s * 0.16), ao: 0.6, aoR: s * 0.3, lk: 0.9, win: d }).neige(0, 0.1, 0.2);
  if (s <= 4) return;
  const m: P2 = [x + (r() - 0.5) * s * 0.5, y - s * e * (0.05 + r() * 0.2)];
  for (let i = 0; i < n; i++) {
    const a = p[i], c = p[(i + 1) % n], mx = (a[0] + c[0]) / 2 - x, my = (a[1] + c[1]) / 2 - y, L = Math.hypot(mx, my) || 1;
    b.form([m, a, c], { f: getoent(f, 0.82 + r() * 0.36), rund: Math.max(1, s * 0.05), ao: 0, nur: true, win: Math.atan2(my, mx) + 1.57 }).neige((mx / L) * 0.62, (my / L) * 0.62 - 0.12, 0.5);
  }
}

/** Rauschen einer Linie, das auf dem Panorama umläuft. */
export const linienrausch = (x: number, zelle: number, seed: number): number => {
  const n = Math.round(BREITE / zelle);
  return rausch((x / BREITE) * n, seed, seed, n);
};
