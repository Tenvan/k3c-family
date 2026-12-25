// Werkstoffe der Titanenschmiede auf dem `Bau`: genietetes Eisen, Bronze, Ofenstein, Ketten, Nieten und erstarrende Glut.
import { fbm, glied, hash2, hex, klemme, kurve, mix, mix3, reihe, type Gl, type Pt, type RGB } from '../../core';
import type { Bau, Zug } from '../shared/build/sheet';
import type { Farbe } from '../things/common';

export const EISEN = hex('#5b6570'), EISEN_D = hex('#2b313b'), EISEN_H = hex('#98a3ac'), ROST = hex('#80492f'), BRONZE = hex('#8f6833'), BRONZE_D = hex('#452c16'), STEIN = hex('#6d5f5a'), RUSS = hex('#1d1a1d');
const GLUT = ['#3a0c08', '#8c200e', '#d8490f', '#ff8a22', '#ffc552', '#fff0b8'].map(hex);
export const glut = (t: number): RGB => reihe(GLUT, klemme(t));
export const FEUERLICHT: RGB = [1, 0.5, 0.17];

/** Eisen mit Rostfahnen, die nach unten laufen, und Ruß in Wolken. */
export const eisen = (seed: number, rost = 0.5, grund: RGB = EISEN): Farbe => (x, y) => {
  const n = fbm(x / 9 + seed, y / 12, 3, seed) - 0.5, f = klemme((fbm(x / 12 + seed, y / 60, 3, seed + 2) - 0.52) * 4) * rost, r = klemme((fbm(x / 46, y / 46, 3, seed + 5) - 0.5) * 3) * 0.55;
  return mix3(mix3(mix3(grund, n > 0 ? EISEN_H : EISEN_D, Math.abs(n) * 0.9), ROST, f), RUSS, r);
};
/** Bronze mit blanken Stellen, Grünspan in den Winkeln und Ruß. */
export const bronze = (seed: number): Farbe => (x, y) => {
  const n = fbm(x / 5 + seed, y / 6, 4, seed) - 0.5, c = mix3(BRONZE, n > 0 ? hex('#d8ab5c') : BRONZE_D, klemme(Math.abs(n) * 2.4)), g = klemme((fbm(x / 11 + seed, y / 9, 3, seed + 4) - 0.58) * 5);
  return mix3(mix3(c, hex('#4f7a68'), g * 0.5), RUSS, klemme((fbm(x / 30, y / 30, 3, seed + 8) - 0.46) * 3) * 0.55);
};

export const kasten = (x0: number, y0: number, x1: number, y1: number): Zug => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const rund = (x: number, y: number, r: number, n = 26, platt = 1): Zug => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r * platt]);

export const niete = (b: Bau, x: number, y: number, r: number, f: RGB = EISEN_H): void => {
  b.form(rund(x, y, r, 9), { f, rund: r * 0.9, ao: 0.6, aoR: r, glanz: 1 });
};
/** Nietenreihe von A nach B. */
export function reiheNieten(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], n: number, r: number, f?: RGB): void {
  for (let i = 0; i < n; i++) niete(b, mix(x0, x1, (i + 0.5) / n), mix(y0, y1, (i + 0.5) / n), r, f);
}

/** Strich in fleckigem Metall statt in einer festen Farbe. */
export const stab = (b: Bau, p: Gl[], f: Farbe, o: Parameters<Bau['strich']>[2] = {}): Bau => b.strich(p, EISEN, { ...o, f });

/** Kette entlang eines Linienzugs; `g` = Breite eines Glieds. */
export function kette(b: Bau, p: [number, number][], g: number, seed = 1, lk = 1): void {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const l = s[s.length - 1], n = Math.max(2, Math.round(l / (g * 1.05)));
  for (let i = 0; i < n; i++) {
    const v = ((i + 0.5) / n) * l, k = Math.max(1, s.findIndex((q) => q >= v)), t = (v - s[k - 1]) / (s[k] - s[k - 1] || 1), x = mix(p[k - 1][0], p[k][0], t), y = mix(p[k - 1][1], p[k][1], t);
    const w = Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]), c = Math.cos(w), q = Math.sin(w), f = eisen(seed + (i % 5), 0.6)(i * 17, seed), h = g * 0.72;
    if (i % 2) b.strich([[x - c * h, y - q * h, g * 0.17], [x + c * h, y + q * h, g * 0.17]], f, { ao: 0.5, aoR: 3, glanz: 0.8, lk });
    else b.strich(Array.from({ length: 13 }, (_v, j): Gl => { const a = (j / 12) * 6.2832, U = Math.cos(a) * h, V = Math.sin(a) * g * 0.44; return [x + U * c - V * q, y + U * q + V * c, g * 0.165]; }), f, { ao: 0.45, aoR: 3, glanz: 0.8, lk });
  }
}

/** Zahnrad mit Speichen; `a` = Drehung. */
export function zahnrad(b: Bau, x: number, y: number, r: number, zahn: number, a: number, seed: number, lk = 1): void {
  const p: Zug = [];
  for (let i = 0; i < zahn; i++) for (const [u, k] of [[-0.34, 0.86], [-0.24, 1], [0.24, 1], [0.34, 0.86]]) { const w = a + ((i + u) / zahn) * 6.2832; p.push([x + Math.cos(w) * r * k, y + Math.sin(w) * r * k]); }
  b.form(p, { f: eisen(seed, 0.9), rund: r * 0.05, ao: 0.6, aoR: r * 0.12, glanz: 0.5, lk });
  b.form(rund(x, y, r * 0.66), { f: RUSS, rund: 3, flach: -0.6, ao: 0.5, aoR: r * 0.08, lk: lk * 0.4 });
  for (let i = 0; i < 6; i++) { const w = a + i * 1.0472; stab(b, [[x, y, r * 0.085], [x + Math.cos(w) * r * 0.7, y + Math.sin(w) * r * 0.7, r * 0.065]], eisen(seed + 1, 0.8), { ao: 0.5, aoR: 5, glanz: 0.5, lk }); }
  b.form(rund(x, y, r * 0.2), { f: eisen(seed + 2, 0.6), rund: r * 0.09, ao: 0.6, aoR: 6, glanz: 0.7, lk }).form(rund(x, y, r * 0.08), { f: RUSS, rund: 2, flach: -0.8, ao: 0.4, lk });
}

/** Barren: Trapez mit heller Oberseite; `heiss` lässt ihn glühen. */
export function barren(b: Bau, x: number, y: number, s: number, seed: number, heiss = 0): void {
  const f = heiss ? (X: number, Y: number) => glut(heiss * (0.7 + 0.5 * fbm(X / 8, Y / 5, 2, seed))) : eisen(seed, 0.35);
  b.form([[x - 21 * s, y], [x + 21 * s, y], [x + 17 * s, y - 11 * s], [x - 17 * s, y - 11 * s]], { f, rund: 2.5 * s, ao: 0.6, aoR: 6, glanz: 0.6 });
  if (heiss) b.leuchte((X, Y) => glut(heiss * (0.65 + 0.5 * fbm(X / 8, Y / 5, 2, seed))).map((c) => c * heiss * 0.8) as RGB);
  b.form([[x - 17 * s, y - 11 * s], [x + 17 * s, y - 11 * s], [x + 13 * s, y - 15.5 * s], [x - 13 * s, y - 15.5 * s]], { f, rund: 1.6 * s, ao: 0.2, aoR: 2, glanz: 0.8 }).neige(0, -0.5);
  if (heiss) b.leuchte(glut(heiss * 0.75).map((c) => c * heiss * 0.6) as RGB);
}

/** Kohlen- und Schlackehaufen, in dem es nach innen heißer wird. */
export function schlacke(b: Bau, x: number, y: number, breit: number, hoch: number, n: number, g: number, seed: number, heiss: number): void {
  const L = Array.from({ length: n }, (_v, i) => { const u = hash2(i, seed) + hash2(i, seed + 1) - 1; return { u, y: y - hoch * (1 - Math.abs(u) ** 1.4) * Math.sqrt(hash2(i, seed + 2)), g: g * (0.5 + 0.8 * hash2(i, seed + 3)), i }; }).sort((p, q) => p.y - q.y);
  for (const q of L) {
    const X = x + q.u * breit, k = 6 + (q.i % 3), p: Pt[] = Array.from({ length: k }, (_v, j): Pt => { const a = (j / k) * 6.2832 + q.i, R = q.g * (0.7 + 0.5 * hash2(q.i * 9 + j, seed)); return [X + Math.cos(a) * R * 1.15, q.y + Math.sin(a) * R * 0.85, 1]; });
    const h = heiss * (1 - Math.abs(q.u)) * (0.4 + 0.9 * hash2(q.i, seed + 7));
    b.form(kurve(p), { f: mix3(hex('#2f2a2c'), hex('#5b5050'), hash2(q.i, seed + 4)), rund: q.g * 0.3, ao: 0.6, aoR: q.g * 0.5 }).neige((hash2(q.i, seed + 5) - 0.5) * 0.7, (hash2(q.i, seed + 6) - 0.6) * 0.7);
    if (h > 0.25) b.leuchte((A, B) => { const v = klemme((fbm(A / 5, B / 5, 3, seed + q.i) - 0.42) * 4) * h; return glut(v).map((c) => c * v) as RGB; });
  }
}

/** Rohr mit Muffen: Linienzug mit Halbmessern. */
export function rohr(b: Bau, p: Gl[], seed: number, muffen: number[], lk = 1): void {
  const d = p[0][2];
  b.form(glied(p, 8), { f: eisen(seed, 0.7), rund: d * 0.75, ao: 0.6, aoR: d * 0.6, glanz: 0.5, lk });
  for (const t of muffen) {
    const u = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(u)), v = u - i, [a, c] = [p[i], p[i + 1]], x = mix(a[0], c[0], v), y = mix(a[1], c[1], v), r = mix(a[2], c[2], v) * 1.2, w = Math.atan2(c[1] - a[1], c[0] - a[0]), s = Math.sin(w), k = Math.cos(w);
    b.form([[-0.42, -1], [0.42, -1], [0.42, 1], [-0.42, 1]].map(([A, B]) => [x + A * r * k - B * r * s, y + A * r * s + B * r * k]), { f: bronze(seed + 3), rund: r * 0.3, ao: 0.6, aoR: 6, glanz: 0.8, win: w + 1.57, lk });
  }
}
