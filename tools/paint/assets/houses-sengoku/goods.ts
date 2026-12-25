// Dinge um die Bauten von Sengoku: Laternen, Fahnen, Goldkarpfen, Reisballen, Sakefässer, Bambus, kleine Kiefern und Kirschen.
import { fbm, glied, klemme, kurve, zufall, type Gl, type RGB } from '../../core';
import { krone } from '../shared/build/cloth';
import { kristall } from '../shared/build/crystals';
import { BLAU, GOLD, LEINEN, SEIL, STROH, stimme, type Ton } from '../shared/build/materials';
import type { Bau } from '../shared/build/sheet';
import { papierlaterne } from '../things-worlds/pagoda';
import { ART, BAMBUS, BAMBUS_ALT, BLUETE, FELS, KIEFERNGRUEN, PAPIER, ZEDER, ZINNOBER, type Nr } from './stuffs';

/** Hängende Papierlaterne mit benanntem Licht; (x, y) ist die Mitte des Lichts. */
export function lampion(b: Bau, x: number, y: number, name: string | undefined, s = 1.15, r = 76, k = 0.5, f?: RGB): void {
  papierlaterne(b, x, y - 7 * s, s, f);
  b.licht(x, y, r, k, name);
}

/** Hohe Fahne an Stange und Querholz, seitlich festgebunden; trägt die Krone des Königs. */
export function standarte(b: Bau, x: number, y: number, hoch: number, lang: number, w: number, seed: number, t: Ton = BLAU): void {
  const o = y - hoch, wind = 3 + (seed % 3);
  b.form(glied([[x, y + 2, 1.7], [x, o - 4, 1.2]]), { f: stimme(BAMBUS_ALT, 0), rund: 1.4, ao: 0.4, aoR: 2 });
  b.form(glied([[x - 2, o + 1, 1.1], [x + w * 2 + 3, o - 0.5, 1]]), { f: stimme(BAMBUS_ALT, 0.2), rund: 1 });
  b.form(kurve([[x + 1.4, o + 2, 1], [x + 1 + w * 2, o + 1, 1], [x + w * 2 + wind, o + lang * 0.4], [x + w * 2 - 1, o + lang * 0.75], [x + w * 2 + wind * 0.8, o + lang, 1], [x + 1.4, o + lang - 1, 1]], true, 6), { f: (X, Y) => { const v = (Y - o) / lang; return stimme(v > 0.9 || (v > 0.05 && v < 0.1) ? LEINEN : t, Math.sin(Y * 0.22 + X * 0.3) * 0.35 + (fbm(X / 6, Y / 12, 2, seed) - 0.5)); }, rund: 4, ao: 0.4, aoR: 3 });
  krone(b, x + 1.5 + w, o + lang * 0.36, w * 0.72);
  for (let i = 1; i < 5; i++) b.strich([[x - 1.6, o + (lang * i) / 5, 0.7], [x + 3, o + (lang * i) / 5, 0.7]], SEIL);
}

/** Goldener Karpfen auf dem First, Schwanz nach oben; `q` = Seite, zu der er schaut. */
export function karpfen(b: Bau, x: number, y: number, s: number, q: 1 | -1, mitKristall = false): void {
  const p = (u: number, v: number, d: number): Gl => [x + u * q * s, y + v * s, d * s];
  if (mitKristall) kristall(b, { x: x - q * 1.5 * s, y: y - 7 * s, h: 24 * s, b: 5 * s, seed: 5, k: 1.2 });
  b.form(glied([p(5, 1, 3.4), p(3, -3, 4.4), p(-1, -8, 3.6), p(0.4, -14, 2.2), p(4, -19, 1.2)], 6), { f: (X, Y) => stimme(GOLD, Math.sin(Y * 1.6 / s + X) * 0.35 + 0.15), rund: 3 * s, glanz: 0.8, ao: 0.5, aoR: 3 });
  for (const [u, v] of [[9, -26], [2, -27], [-3, -22]] as const) b.form(glied([p(2.4, -17, 1.6), p((u + 2) / 2, (v - 18) / 2 - 1, 1.8), p(u, v, 0.3)], 4), { f: stimme(GOLD, 0.5), rund: 1.4, glanz: 0.8, ao: 0.3, aoR: 1.4 });
  b.form(glied([p(-2, -9, 1.8), p(-7, -13, 0.4)]), { f: stimme(GOLD, 0.3), rund: 1.2, glanz: 0.7 });
}

/** Ballen Reis, gestapelt wie Holzscheite; vorn die runden Enden mit Strohkranz. */
export function reisballen(b: Bau, x: number, y: number, n: number, lagen: number, r: number, seed: number): void {
  const z = zufall(seed);
  for (let l = 0; l < lagen; l++) for (let i = 0; i < n - l; i++) {
    const X = x + (i - (n - l - 1) / 2) * r * 2.06, Y = y - r - l * r * 1.76, t = z() * 0.5;
    b.form(Array.from({ length: 18 }, (_v, k): [number, number] => [X + Math.cos(k * 0.349) * r, Y + Math.sin(k * 0.349) * r]), { f: (a, c) => stimme(STROH, Math.sin(Math.hypot(a - X, c - Y) * 1.9) * 0.4 + (fbm(a / 1.6, c / 1.6, 2, seed + i) - 0.5) + t - 0.2), rund: r * 0.7, ao: 0.6, aoR: 4 });
    for (let k = 0; k < 9; k++) { const w = k * 0.7 + t; b.strich([[X + Math.cos(w) * r * 0.3, Y + Math.sin(w) * r * 0.3, 0.8], [X + Math.cos(w) * r * 0.86, Y + Math.sin(w) * r * 0.86, 1]], stimme(STROH, k % 2 ? 0.7 : -0.6)); }
    b.strich([[X - r * 0.2, Y, 1.5], [X + r * 0.2, Y, 1.5]], SEIL);
  }
}

/** Sakefass in Strohmatte mit rotem Zeichen. */
export function sakefass(b: Bau, x: number, y: number, w: number, hoch: number, seed: number): void {
  b.form(kurve([[x - w * 0.86, y, 1], [x - w, y - hoch * 0.5], [x - w * 0.9, y - hoch, 1], [x + w * 0.9, y - hoch, 1], [x + w, y - hoch * 0.5], [x + w * 0.86, y, 1]], true, 5), { f: (X, Y) => stimme(PAPIER, Math.sin(X * 1.7) * 0.18 - 0.2 + (fbm(X / 5, Y / 5, 2, seed) - 0.5) * 0.5), rund: w * 0.75, ao: 0.6, aoR: 4 });
  b.form(kurve([[x - w * 0.42, y - hoch * 0.34], [x, y - hoch * 0.24], [x + w * 0.42, y - hoch * 0.34], [x + w * 0.34, y - hoch * 0.72], [x - w * 0.34, y - hoch * 0.72]], true, 5), { f: stimme(ZINNOBER, 0.1), rund: 3, ao: 0.1, aoR: 1 });
  for (const v of [0.08, 0.92]) b.form(glied([[x - w * 0.9, y - hoch * v, 1.7], [x, y - hoch * v + 1, 1.9], [x + w * 0.9, y - hoch * v, 1.7]]), { f: (X) => stimme(STROH, Math.sin(X * 1.8) * 0.5), rund: 1.4, ao: 0.4, aoR: 2 });
}

/** Bambusrohr mit Knoten von (x0, y0) nach (x1, y1). */
export function rohr(b: Bau, x0: number, y0: number, x1: number, y1: number, d: number, seed: number, t: Ton = BAMBUS): void {
  const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(l / (d * 7))), w = Math.atan2(y1 - y0, x1 - x0), sx = -Math.sin(w) * d, sy = Math.cos(w) * d;
  b.form(glied([[x0, y0, d], [x1, y1, d * 0.86]]), { f: (X, Y) => stimme(t, (fbm(X / 5, Y / 9, 2, seed) - 0.5) * 1.1), rund: d * 0.9, ao: 0.5, aoR: 3, win: w });
  for (let i = 1; i < n; i++) { const X = x0 + ((x1 - x0) * i) / n, Y = y0 + ((y1 - y0) * i) / n; b.strich([[X - sx, Y - sy, 0.8], [X + sx, Y + sy, 0.8]], stimme(t, -0.9)).strich([[X - sx + 1.3 * Math.cos(w), Y - sy + 1.3 * Math.sin(w), 0.6], [X + sx + 1.3 * Math.cos(w), Y + sy + 1.3 * Math.sin(w), 0.6]], stimme(t, 0.8)); }
}

/** Baum mit Wolken aus Nadeln oder Blüten; `krumm` lehnt ihn. */
function bluetenkrone(b: Bau, wolken: [number, number, number, number][], r: () => number): void {
  const tupfer: [number, number, number][] = [];
  for (const [cx, cy, g, flach] of wolken) for (let k = 0; k < 7; k++) { const w = r() * 6.283, q = 0.25 + r() * 0.75; tupfer.push([cx + Math.cos(w) * q * g * 1.05, cy + Math.sin(w) * q * g * flach, g * (0.3 + r() * 0.24)]); }
  tupfer.sort((p, q) => q[1] - p[1]);
  for (const [x, y, g] of tupfer) {
    b.form(kurve(Array.from({ length: 9 }, (_v, k): [number, number] => { const d = g * (0.78 + r() * 0.36); return [x + Math.cos(k * 0.698) * d, y + Math.sin(k * 0.698) * d * 0.8]; }), true, 3), { f: (_X, Y) => stimme(BLUETE, 0.3 - (Y - y) / g * 0.5), rund: g * 0.7, ao: 0.28, aoR: 3 });
    for (let k = 0; k < g * 3.4; k++) { const w = r() * 6.283, q = Math.sqrt(r()) * 1.12, v = Math.sin(w) * q; b.strich([[x + Math.cos(w) * q * g, y + v * g * 0.8, 0.8 + r() * 0.5], [x + Math.cos(w) * q * g + 1, y + v * g * 0.8 + 0.4, 0.7]], stimme(BLUETE, klemme(0.7 - v * 0.6 + (r() - 0.5) * 0.7, -1, 1)), { rund: 0.7 }); }
  }
}

export function baum(b: Bau, x: number, y: number, hoch: number, seed: number, art: 'kiefer' | 'kirsche', krumm = 0.2): void {
  const r = zufall(seed), X = (t: number) => x + krumm * hoch * t ** 1.4 + Math.sin(t * 5 + seed) * hoch * 0.05, blatt = KIEFERNGRUEN, wolken: [number, number, number, number][] = [];
  b.form(glied([0, 0.25, 0.5, 0.75, 1].map((t): Gl => [X(t), y + 2 - hoch * 0.82 * t, hoch * 0.045 * (1 - t * 0.7) + 0.7]), 5), { f: (a, c) => stimme(ZEDER, (fbm(a / 3, c / 7, 2, seed) - 0.5) * 1.6), rund: 2.6, ao: 0.5, aoR: 3, win: 1.5 });
  for (let i = 0; i < 6; i++) {
    const t = 0.42 + (i / 5) * 0.58, s = i === 5 ? 0 : i % 2 ? 1 : -1, l = hoch * (0.32 - 0.18 * t);
    b.form(glied([[X(t), y - hoch * 0.8 * t, 1.6], [X(t) + s * l, y - hoch * (0.82 * t + 0.04), 0.7]]), { f: stimme(ZEDER, -0.2), rund: 1.2 });
    wolken.push([X(t) + s * l, y - hoch * (0.82 * t + 0.07), hoch * (0.25 - 0.1 * t), art === 'kiefer' ? 0.36 : 0.66]);
  }
  if (art === 'kirsche') return bluetenkrone(b, wolken, r);
  for (const [cx, cy, g, flach] of wolken) {
    const n = Math.round(g * 6.5);
    b.form(kurve(Array.from({ length: 9 }, (_v, k): [number, number] => [cx + Math.cos(k * 0.698) * g * (0.86 + r() * 0.2), cy + Math.sin(k * 0.698) * g * flach * (0.86 + r() * 0.2)]), true, 4), { f: stimme(blatt, -0.8), rund: g * 0.5, ao: 0.5, aoR: 4 });
    for (let k = 0; k < n; k++) {
      const w = r() * 6.283, q = Math.sqrt(r()), u = Math.cos(w) * q, v = Math.sin(w) * q, px = cx + u * g * 1.04, py = cy + v * g * flach * 1.06, hell = klemme(0.4 - v * 0.8, -1, 1) + (r() - 0.5) * 0.6;
      for (const e of [-0.5, 0, 0.5]) { const a = -1.57 + e + u * 0.5; b.strich([[px, py, 0.6], [px + Math.cos(a) * 3.6, py + Math.sin(a) * 3.2, 0.25]], stimme(blatt, hell), { ao: 0.2, aoR: 1 }); }
    }
  }
}

/** Kleine Steinlaterne neben dem Weg; ihr Licht brennt warm. */
export function steinlampe(b: Bau, x: number, y: number, h: number, seed: number): void {
  const f = (k: number) => (X: number, Y: number) => stimme(FELS, k + (fbm(X / 3, Y / 3, 2, seed) - 0.5) * 1.3), o = { rund: 2.4, ao: 0.5, aoR: 3 };
  b.form([[x - h * 0.2, y + 1], [x - h * 0.15, y - h * 0.1], [x + h * 0.15, y - h * 0.1], [x + h * 0.2, y + 1]], { f: f(-0.2), ...o });
  b.form(glied([[x, y - h * 0.08, h * 0.08], [x, y - h * 0.5, h * 0.07]]), { f: f(0), ...o });
  b.form([[x - h * 0.17, y - h * 0.48], [x - h * 0.14, y - h * 0.7], [x + h * 0.14, y - h * 0.7], [x + h * 0.17, y - h * 0.48]], { f: f(-0.1), ...o });
  b.form([[x - h * 0.08, y - h * 0.52], [x - h * 0.08, y - h * 0.67], [x + h * 0.08, y - h * 0.67], [x + h * 0.08, y - h * 0.52]], { f: [0.4, 0.22, 0.1], rund: 1, ao: 0.2, aoR: 1 }).leuchte([0.95, 0.6, 0.24]);
  b.form(kurve([[x - h * 0.33, y - h * 0.69, 1], [x - h * 0.16, y - h * 0.82], [x, y - h * 0.9], [x + h * 0.16, y - h * 0.82], [x + h * 0.33, y - h * 0.69, 1]], true, 5), { f: f(0.3), ...o });
  b.form(glied([[x, y - h * 0.9, h * 0.06], [x, y - h, h * 0.02]]), { f: f(0.4), ...o });
  b.licht(x, y - h * 0.6, h * 0.9, 0.3);
}

/** Zier auf dem First: ab Stufe 4 Karpfen, auf Stufe 5 mit Kristallen. */
export function firstzier(b: Bau, nr: Nr, x: number, y: number, halb: number, s = 0.8): void {
  if (nr < 4) return;
  for (const q of [-1, 1] as const) karpfen(b, x + q * halb, y, s, q, nr === 5);
}

/** Metallband der Stufe, für Beschläge und Schilder. */
export const beschlag = (nr: Nr): Ton => (nr > 2 ? ART[nr].stoff.zier : { g: [0.44, 0.45, 0.48], d: [0.22, 0.23, 0.26], h: [0.7, 0.72, 0.76] });
