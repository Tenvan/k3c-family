// Eisenbau der Titanenschmiede: Platten mit Nieten, Pfeiler, Ketten, Zahnräder, Lavafälle, Hochofen.
import { Bild, fbm, glatt, klemme, mix3, reihe, strich, zufall, zug, type RGB } from '../../core';
import { flaeche, verband } from './build';
import { schein, type P2, type P3 } from './stage';
import { helle, kreis, type Lampe } from './timber';

export interface Werk { eisen: RGB[]; stein: RGB[]; glut: RGB[]; lampen: Lampe[] }

/** Lichtton eines Punkts: kühler Grundton, warmes Licht der Lampen. */
const licht = (w: Werk, x: number, y: number) => helle(w.lampen)(x, y);

/** Eisenfläche mit Rost, Kanten und Rauschen; `stand` = Richtung zur Glut. */
export function platte(z: Bild, w: Werk, p: P2[], stand = 1, grund = 0.12): void {
  const x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1]));
  flaeche(z, p, (x, y) => {
    const rand = Math.min(x - x0, x1 - x, y - y0, y1 - y), n = fbm(x / 34, y / 26, 4, 5) - 0.5, kratz = fbm(x / 60, y / 3.4, 2, 9) - 0.5;
    return reihe(w.eisen, grund + licht(w, x, y) * stand + n * 0.26 + kratz * 0.1 + glatt(3, 0.5, y - y0) * 0.12 + glatt(4, 1, rand) * 0.05 - glatt(8, 0, y1 - y) * 0.08);
  });
}

/** Nietenreihe von a nach b. */
export function nieten(z: Bild, w: Werk, a: P2, b: P2, n: number, g: number): void {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, k = licht(w, x, y);
    kreis(z, x + g * 0.2, y + g * 0.35, g * 1.12, reihe(w.eisen, 0));
    kreis(z, x, y, g, reihe(w.eisen, 0.2 + k * 0.8));
    kreis(z, x - g * 0.15, y - g * 0.3, g * 0.45, reihe(w.eisen, 0.4 + k * 1.1));
  }
}

/** Mächtiger Pfeiler: Steinsockel, genietete Platten, Bänder; die Innenseite glüht. `s` = Seite zur Glut. */
export function pfeiler(z: Bild, w: Werk, x: number, b: number, y0: number, y1: number, s: number): void {
  const h = b / 2, feld = (y1 - y0) / Math.max(1, Math.round((y1 - y0) / (b * 1.35)));
  flaeche(z, [[x - h, y0], [x + h, y0], [x + h, y1], [x - h, y1]], (X, Y) => {
    const u = (X - x) / h, kante = glatt(0.72, 0.98, u * s), innen = Math.abs(u) < 0.62 ? -0.07 : 0.04, n = fbm(X / 30, Y / 40, 4, 7) - 0.5, rost = glatt(0.55, 0.75, fbm(X / 50, Y / 22, 3, 12));
    return mix3(reihe(w.eisen, 0.1 + licht(w, X, Y) * (0.5 + 0.7 * klemme(u * s)) + innen + kante * 0.22 + n * 0.24 + (glatt(0.6, 0.64, Math.abs(u)) - glatt(0.64, 0.68, Math.abs(u))) * 0.16), reihe(w.stein, 0.24 + licht(w, X, Y) * 0.8), rost * 0.4);
  });
  for (let y = y0; y < y1 - 4; y += feld) {
    for (const [o, d, br, k] of [[0, b * 0.17, 1.1, 0.2], [b * 0.17, b * 0.05, 1.16, 0.28]]) platte(z, w, [[x - h * br, y + o], [x + h * br, y + o], [x + h * br, y + o + d], [x - h * br, y + o + d]], 0.9, k - 0.08);
    nieten(z, w, [x - h * 0.9, y + b * 0.085], [x + h * 0.9, y + b * 0.085], 6, b * 0.026);
    for (const q of [-0.81, 0.81]) nieten(z, w, [x + q * h, y + b * 0.34], [x + q * h, y + feld - b * 0.12], 7, b * 0.02);
  }
}

/** Kette zwischen zwei Punkten mit Durchhang; Glieder wechseln zwischen Ring und Kante. */
export function kette(z: Bild, w: Werk, a: P2, b: P2, hang: number, g: number): void {
  const bahn = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * hang * t * (1 - t)], n = Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.abs(hang) * 1.4) / (g * 1.55));
  for (let i = 0; i < n; i++) {
    const [x, y] = bahn((i + 0.5) / n), [p, q] = bahn(i / n), [r, s] = bahn((i + 1) / n), win = Math.atan2(s - q, r - p), c = Math.cos(win), d = Math.sin(win), k = licht(w, x, y);
    const o = (u: number, v: number, dick: number): P3 => [x + (u * c - v * d) * g, y + (u * d + v * c) * g, dick * g];
    if (i % 2) for (const [dick, ton] of [[0.26, 0.04], [0.15, 0.3]]) zug(z, [o(-1, 0, dick), o(1, 0, dick)], () => reihe(w.eisen, ton + k * ton * 3));
    else for (const [dick, ton, v] of [[0.26, 0.04, 0], [0.16, 0.24, 0], [0.06, 0.5, -0.1]]) zug(z, Array.from({ length: 17 }, (_v, j) => { const e = (j / 16) * 6.283; return o(Math.cos(e) * 1.05, Math.sin(e) * 0.56 + v, dick); }), () => reihe(w.eisen, ton + k * ton * 2.6));
  }
}

/** Zahnrad mit Speichen. */
export function zahnrad(z: Bild, w: Werk, x: number, y: number, r: number, n: number, dreh = 0): void {
  const k = licht(w, x, y), p: P2[] = [];
  for (let i = 0; i < n; i++) for (const [o, d] of [[-0.32, 0.86], [-0.2, 1.05], [0.2, 1.05], [0.32, 0.86]]) { const a = ((i + o) / n) * 6.283 + dreh; p.push([x + Math.cos(a) * r * d, y + Math.sin(a) * r * d]); }
  const innen: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = -(i / 40) * 6.283 + dreh - (0.32 / n) * 6.283; innen.push([x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64]); }
  const f = (X: number, Y: number) => { const d = Math.hypot(X - x, Y - y) / r; return reihe(w.eisen, 0.12 + k + (fbm(X / 22, Y / 22, 3, 4) - 0.5) * 0.24 - ((Y - y) / r) * 0.12 + (d > 0.66 && d < 0.7 ? 0.16 : 0) + (d > 0.98 ? 0.1 : 0)); };
  flaeche(z, [...p, p[0], ...innen], f);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + dreh; for (const [d, t] of [[0.075, 0.06], [0.05, 0.2]]) zug(z, [[x, y, r * d * 1.3], [x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, r * d]], () => reihe(w.eisen, t + k)); }
  for (const [d, t] of [[0.2, 0.06], [0.16, 0.24], [0.06, 0.02]]) kreis(z, x, y, r * d, reihe(w.eisen, t + k * 0.6));
}

/** Lavafall: glühende Strähnen von (x, y0) nach y1, unten breiter; Lichthof inbegriffen. */
export function lavafall(z: Bild, w: Werk, x: number, y0: number, y1: number, b: number, seed: number): void {
  const r = zufall(seed), hell = w.glut[w.glut.length - 1];
  // Überlauf: Oben liegt die Lava breit und rund auf der Kante, darunter schnürt der Fall ein und wird zum Fuß hin breiter
  const h = y1 - y0, halb = (y: number) => { const v = (y - y0) / b; return b * (v < 0.22 ? 0.44 + 0.16 * Math.sqrt(1 - (1 - Math.max(0, v) / 0.22) ** 2) : 0.5 + 0.1 * glatt(0.75, 0.22, v) + 0.2 * ((y - y0) / h)); };
  const rand = Array.from({ length: 33 }, (_v, i) => y0 + h * (i / 32) ** 2.2);
  flaeche(z, [...rand.map((y): P2 => [x - halb(y), y]), ...rand.reverse().map((y): P2 => [x + halb(y), y])], (X, Y) => {
    const u = Math.abs(X - x) / halb(Y), v = (Y - y0) / b;
    return reihe(w.glut, 0.95 - u * 0.5 + (fbm(X / (b * 0.16), Y / 90, 3, seed) - 0.5) * 0.9 * glatt(0.1, 0.7, v) + 0.12 * glatt(0.3, 0.06, v) - 0.22 * glatt(0.28, 0.5, v) * glatt(0.95, 0.5, v));
  });
  for (let i = 0; i < h * b * 0.03; i++) {
    const l = 9 + r() * 26, y = Math.min(y1 - l * 0.5, y0 + b * 0.3 + l + r() * (h - b * 0.3 - l)), u = (r() * 2 - 1) * halb(y) * 1.04;
    strich(z, x + u, y, 1.57, l, 0.8 + r() * b * 0.05, reihe(w.glut, 0.35 + r() * 0.65), 0.6, i, { form: 1, var: 0.1 });
  }
  for (let i = 0; i < b * 2.4; i++) { const a = -r() * 3.14, d = b * (0.5 + r() * 1.1); strich(z, x + Math.cos(a) * d, y1 + Math.sin(a) * d * 0.6, a, 1.5 + r() * 3, 1 + r(), hell, 0.8, i, { form: 1, var: 0 }); }
  schein(z, x, (y0 + y1) / 2, Math.max(b * 3, (y1 - y0) * 0.62), w.glut[2], 0.5, 0.3);
  schein(z, x, y1, b * 3.4, w.glut[3], 0.8, 0.4);
}

/** Strebepfeiler an der Mauer: innen lotrecht und bündig, außen in zwei Absätzen nach unten breiter, jeder Absatz mit schräger Deckplatte. */
function strebe(z: Bild, w: Werk, [x, y]: P2, s: number, b: number, h: number): void {
  const p = (q: P2[]): P2[] => q.map(([u, v]) => [x + s * u * b, y - v * h]), fuge = (X: number, Y: number) => verband(X, Y, 20, 12, 9);
  flaeche(z, p([[0, 0], [0, 0.94], [0.5, 0.9], [0.5, 0.52], [0.76, 0.48], [0.76, 0.1], [1, 0.08], [1, 0]]), (X, Y) => { const u = ((X - x) * s) / b; return reihe(w.stein, 0.08 + licht(w, X, Y) * 0.7 + fuge(X, Y) - 0.1 * u + 0.12 * glatt(0.12, 0.02, u)); });
  for (const [a, c, oben, unten] of [[0, 0.5, 1, 0.86], [0.42, 0.76, 0.56, 0.44], [0.68, 1, 0.15, 0.05]]) {
    const uu = c + 0.09;
    flaeche(z, p([[a, oben], [uu, unten + 0.035], [uu, unten], [a, unten]]), (X, Y) => { const t = (((X - x) * s) / b - a) / (uu - a), kante = (y - Y) / h - (oben + (unten + 0.035 - oben) * t); return reihe(w.stein, 0.2 + licht(w, X, Y) * 0.75 + fuge(X, Y) * 0.4 + 0.2 * glatt(-0.03, -0.005, kante) - 0.14 * glatt(unten + 0.02, unten, (y - Y) / h)); });
  }
}

/** Hochofen als Festung: gestufter Turm mit Strebepfeilern, Schloten und glühendem Rachen. */
export function hochofen(z: Bild, w: Werk, x: number, y: number, k: number): void {
  const p = (q: P2[]): P2[] => q.map(([u, v]) => [x + u * k, y + v * k]), r = zufall(5);
  const mauer = (q: P2[], stand: number, grund = 0.14) => flaeche(z, p(q), (X, Y) => reihe(w.stein, grund + licht(w, X, Y) * stand + verband(X, Y, 26 * k, 14 * k, 6) * 1.15 + (fbm(X / 46, Y / 60, 3, 8) - 0.5) * 0.24 + 0.1 * klemme(1 - Math.abs(X - x) / k / 190)));
  for (const s of [-1, 1]) for (const [u, hoch, b] of [[118, 560, 26], [176, 470, 22]]) {
    mauer([[s * u - b, -60], [s * u - b * 0.76, -hoch], [s * u + b * 0.76, -hoch], [s * u + b, -60]], 0.6, 0.1);
    for (const v of [-hoch + 6, -hoch + 90, -hoch + 176]) platte(z, w, p([[s * u - b * 1.08, v], [s * u + b * 1.08, v], [s * u + b * 1.08, v + 13], [s * u - b * 1.08, v + 13]]), 0.8, 0.22);
  }
  mauer([[-106, -240], [-101, -392], [-78, -436], [-76, -470], [76, -470], [78, -436], [101, -392], [106, -240]], 0.8);
  mauer([[-54, -460], [-46, -556], [46, -556], [54, -460]], 0.7);
  for (const [b, v] of [[62, -474], [108, -334], [54, -566]]) { platte(z, w, p([[-b, v], [b, v], [b, v + 18], [-b, v + 18]]), 0.8, 0.24); nieten(z, w, [x - b * 0.9 * k, y + (v + 9) * k], [x + b * 0.9 * k, y + (v + 9) * k], 9, 3 * k); }
  mauer([[-206, 0], [-200, -262], [200, -262], [206, 0]], 0.9);
  platte(z, w, p([[-208, -276], [208, -276], [208, -252], [-208, -252]]), 0.8, 0.24);
  nieten(z, w, [x - 198 * k, y - 264 * k], [x + 198 * k, y - 264 * k], 19, 3.4 * k);
  for (const s of [-1, 1]) strebe(z, w, [x + s * 188 * k, y], s, 74 * k, 216 * k);
  // Fenster glühen
  for (const [u, v] of [[-24, -510], [24, -510], [-46, -400], [0, -400], [46, -400], [-116, -212], [116, -212]]) { flaeche(z, p([[u - 8, v + 17], [u - 8, v - 8], [u, v - 18], [u + 8, v - 8], [u + 8, v + 17]]), (_X, Y) => reihe(w.glut, 0.35 + 0.5 * klemme((Y - y - v * k) / (17 * k) + 0.4))); schein(z, x + u * k, y + v * k, 40 * k, w.glut[2], 0.5, 0.3); }
  rachen(z, w, x, y, k, r);
}

/** Der Rachen: eiserner Bogen mit Zähnen, dahinter Weißglut. */
function rachen(z: Bild, w: Werk, x: number, y: number, k: number, r: () => number): void {
  const bogen = (b: number, h: number): P2[] => { const o: P2[] = [[x - b * k, y]]; for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; o.push([x + Math.cos(a) * b * k, y - (h - b) * k + Math.sin(a) * b * k]); } o.push([x + b * k, y]); return o; };
  platte(z, w, bogen(96, 206), 0.8, 0.2);
  for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; const n: P2 = [x + Math.cos(a) * 85 * k, y - 110 * k + Math.sin(a) * 85 * k]; nieten(z, w, n, n, 1, 4 * k); }
  for (const s of [-1, 1]) nieten(z, w, [x + s * 86 * k, y - 96 * k], [x + s * 86 * k, y - 10 * k], 5, 4 * k);
  flaeche(z, bogen(74, 182), (X, Y) => { const d = Math.hypot((X - x) / 72, (Y - y + 46 * k) / 122) / k; return reihe(w.glut, 0.98 - d * 0.62 + (fbm(X / (16 * k), Y / (24 * k), 4, 6) - 0.5) * 0.6); });
  for (let i = 0; i < 260; i++) { const u = (r() * 2 - 1) * 66, h = (1 - (u / 72) ** 2) * 150; strich(z, x + u * k, y - r() * h * k, -1.57 + (r() - 0.5) * 0.5, (8 + r() * 24) * k, (1.5 + r() * 5) * k, reihe(w.glut, 0.3 + r() * 0.62), 0.5, i, { form: 1, kr: (r() - 0.5) * 1.2 }); }
  for (let i = -4; i <= 4; i++) zug(z, [[x + i * 16 * k, y - (178 - Math.abs(i) * 7) * k, 3.4 * k], [x + i * 16 * k, y - (104 - Math.abs(i) * 5) * k, 1.6 * k]], (t) => mix3(reihe(w.eisen, 0.06), reihe(w.glut, 0.25), t * 0.7));
  schein(z, x, y - 70 * k, 330 * k, w.glut[3], 0.5, 0.15);
  schein(z, x, y - 60 * k, 110 * k, w.glut[4], 0.3, 0.3);
}

/** Hohe Rundbogen einer Aquäduktwand, oben eine glühende Rinne. */
export function rinne(z: Bild, w: Werk, x0: number, x1: number, y: number, unten: number, n: number): void {
  const b = (x1 - x0) / n, r = b * 0.34, offen = (X: number, Y: number) => { const m = x0 + (Math.floor((X - x0) / b) + 0.5) * b, dx = X - m, oben = y + 52 + r; return Y > oben ? Math.abs(dx) < r : Math.hypot(dx, Y - oben) < r; };
  flaeche(z, [[x0, y], [x1, y], [x1, unten], [x0, unten]], (X, Y) => offen(X, Y) ? null : reihe(w.stein, 0.13 + licht(w, X, Y) * 0.8 + verband(X, Y, 20, 11, 4) + (offen(X + (X < 1008 ? 5 : -5), Y - 4) ? 0.16 : 0)));
  platte(z, w, [[x0 - 6, y - 10], [x1 + 6, y - 10], [x1 + 6, y + 14], [x0 - 6, y + 14]], 0.8, 0.22);
  nieten(z, w, [x0 + 8, y + 3], [x1 - 8, y + 3], Math.round((x1 - x0) / 24), 2.6);
  flaeche(z, [[x0, y - 17], [x1, y - 17], [x1, y - 9], [x0, y - 9]], (X, Y) => reihe(w.glut, 0.6 + (fbm(X / 24, Y / 4, 3, 5) - 0.5) * 0.8));
  schein(z, (x0 + x1) / 2, y - 12, (x1 - x0) * 0.6, w.glut[2], 0.4, 0.3);
}
