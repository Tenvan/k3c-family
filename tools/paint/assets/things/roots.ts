// Wurzelstock der Höhle: knorrige Bögen, die aus dem Boden brechen, mit Moos, Fadenwurzeln und blassen Pilzen. Gibt dort das Holz.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix3, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, MOOS, oval, stein, still, stueck, type Farbe } from './common';
import { Glut } from './glow';
import { brocken } from './rock';

const RINDE: [ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>] = [hex('#80604a'), hex('#3f2c24'), hex('#b08a66')];

/** Rinde mit Furchen längs der Wurzel; `w` Richtung am Scheitel. */
function rinde(p: Gl[], seed: number, dunkel = 0): Farbe {
  return (x, y) => {
    let nah = 1e9, lauf = 0, quer = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], L = Math.hypot(dx, dy) || 1, t = klemme(((x - p[i][0]) * dx + (y - p[i][1]) * dy) / (L * L)), qx = x - p[i][0] - dx * t, qy = y - p[i][1] - dy * t, d = Math.hypot(qx, qy);
      if (d < nah) [nah, lauf, quer] = [d, i * 20 + t * L, (qx * dy - qy * dx) / L];
    }
    const n = fbm(quer / 1.7 + seed, lauf / 22, 3, seed) - 0.5, moos = klemme((fbm(x / 8, y / 8, 3, seed + 4) - 0.5 - (y + 40) / 160) * 6) * 0.55;
    return mix3(mix3(RINDE[0], n > 0 ? RINDE[2] : RINDE[1], klemme(Math.abs(n) * 3.4 + (n < 0 ? dunkel : 0))), MOOS, moos);
  };
}

/** Eine Wurzel samt Furchen und hellen Kanten. */
function wurzel(b: Blatt, p: Gl[], seed: number, lk = 1): void {
  const dick = Math.max(...p.map((v) => v[2]));
  b.form(glied(p, 8), { f: rinde(p, seed, 1 - lk), rund: dick * 0.8, ao: 0.6, aoR: dick * 0.9, lk, win: (x) => 1.57 - klemme((x - p[0][0]) / (p[p.length - 1][0] - p[0][0] || 1)) * 3.1 + 1.57 });
  for (let i = 0; i < 4; i++) { const v = (i / 3 - 0.5) * 1.3; b.wulst(glied(p.map(([x, y, d], k): Gl => [x + v * d * 0.7 * (k % 2 ? 1 : 0.8), y + Math.abs(v) * d * 0.4, 0.5 + 0.25 * hash2(i, k, seed)]), 6), i % 2 ? 0.9 : -1, 0.9, i % 2 ? 0.14 : -0.45); }
}

/** Ausläufer, die am Boden davonkriechen. */
const AUSLAEUFER: [Gl[], number][] = [[[[-40, -3, 4.6], [-47, -1.6, 3.2], [-52, 4.4, 1.4]], 21], [[[37, -4, 4.4], [45, -3, 3], [52, 4.4, 1.2]], 23], [[[2, 1, 3.6], [-6, 1.6, 2.6], [-14, 5, 1]], 25]];

/** Abgebrochener Ast: helle, splittrige Bruchstelle am Ende. */
function stummel(b: Blatt, p: Gl[], seed: number): void {
  wurzel(b, p, seed);
  const [[x0, y0], [x, y, d]] = p.slice(-2), w = Math.atan2(y - y0, x - x0), c = Math.cos(w), s = Math.sin(w), q = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c];
  b.form([q(1, -d), q(4, -d * 0.6), q(2.4, -d * 0.2), q(5.4, d * 0.2), q(2.6, d * 0.5), q(3.4, d), q(0.6, d)], { f: mix3(hex('#d7ab74'), RINDE[2], 0.25), rund: 1.2, ao: 0.3, aoR: 1, win: w });
}

/** Fadenwurzeln, die von den Bögen hängen. */
function faeden(b: Blatt): void {
  const r = zufall(8);
  for (let i = 0; i < 26; i++) {
    const x = -34 + r() * 68, y = -26 - r() * 26, l = 6 + r() * 14;
    b.strich([[x, y, 0.6], [x + (r() - 0.5) * 3, y + l * 0.6, 0.45], [x + (r() - 0.5) * 6, y + l, 0.2]], mix3(RINDE[1], RINDE[2], r()), { ao: 0.2, aoR: 1, nur: r() < 0.4 });
  }
}

/** Blasser Pilz mit Hut; Fuß (x, y). */
function pilz(b: Blatt, x: number, y: number, s: number): void {
  b.form(glied([[x, y, 1.1 * s], [x + 0.6 * s, y - 5 * s, 0.9 * s]]), { f: hex('#d9d2bd'), rund: 0.8 * s, ao: 0.5, aoR: s });
  b.form(kurve([[x - 4.2 * s, y - 4.6 * s, 1], [x - 2.6 * s, y - 8 * s], [x + 0.8 * s, y - 9.2 * s], [x + 4 * s, y - 7.4 * s], [x + 5.2 * s, y - 4.4 * s, 1], [x + 0.6 * s, y - 3.8 * s]]), { f: (_u, v) => mix3(hex('#8fd0c4'), hex('#e6f4e6'), klemme((y - 5 * s - v) / (4 * s))), rund: 2 * s, ao: 0.5, aoR: s, glanz: 0.5 });
}

function wurzelstock(): Ebenen {
  const b = new Blatt(124, 92, 5, -62, -82), erde = stein(12, 0.25, hex('#5e4736'), hex('#33261e'), hex('#866852'));
  b.form(kurve([[-47, 4, 1], [-38, -4], [-22, -13], [0, -18], [20, -14], [37, -5], [47, 4, 1]]), { f: (x, y) => mix3(erde(x, y), hex('#1c1512'), klemme(1 - Math.abs(x) / 34) * 0.6), rund: 8, win: 0 });
  wurzel(b, [[-26, -1, 6.4], [-25, -18, 4.8], [-8, -42, 5.6], [10, -34, 4.2], [17, -14, 5], [15, -1, 5.8]], 3, 0.6);
  wurzel(b, [[39, -2, 8], [33, -16, 5.8], [35, -34, 6.6], [22, -56, 7.4], [6, -50, 5.4], [-3, -30, 6], [-7, -1, 5.8]], 5, 0.92);
  stummel(b, [[23, -53, 4.6], [31, -62, 3.6], [35, -65, 3.2]], 9);
  faeden(b);
  wurzel(b, [[-43, -2.6, 8.6], [-37, -14, 6.2], [-39, -30, 7.4], [-23, -47, 7.8], [-8, -38, 5.6], [-3, -18, 6.4], [4, -1, 7]], 7);
  stummel(b, [[-14, -40, 4], [-9, -50, 3.2], [-8, -55, 2.8]], 11);
  wurzel(b, [[6, 0, 4.6], [9, -12, 4.2], [19, -19, 4.8], [29, -10, 3.8], [31, 0, 5]], 13);
  for (const [p, s] of AUSLAEUFER) wurzel(b, p, s);
  for (const [x, y, w, h, s] of [[-44, 5, 11, 7, 1], [45, 5, 12, 8, 2], [-14, 5.4, 9, 6, 3], [18, 5.4, 8, 5, 4]]) brocken(b, { x, y, b: w, h, n: 12, seed: s, f: stein(s, 0.4) });
  for (const [x, y, s] of [[-34, -44, 1], [-29, -49.6, 0.75], [15, -59, 0.9], [44, 3, 1], [38.6, 4, 0.7]]) pilz(b, x, y, s);
  for (const x of [-47, -20, 24, 47]) b.strich([[x, 5, 1], [x + 1, 0, 0.8], [x + 3, -5, 0.2]], MOOS, { ao: 0.2, aoR: 1 });
  b.form(oval(-41, -13, 2.6, 3.8, 0.2, 18), { f: RINDE[1], rund: 1.4, flach: -1, ao: 0.4, aoR: 1 });
  const e = fertig(b), g = new Glut(e);
  for (const [x, y] of [[-33, -51], [16, -66], [44, -4]]) g.eigen((u, v) => 0.4 * klemme(1 - Math.hypot(u - x, v - y) / 8), [0.8, 1.1, 1]).schein(x, y, 10, [0.4, 0.95, 0.85], 0.2, 1.8);
  return e;
}

export const wurzelwerk: Stueck = stueck('objekte/wurzel', { idle: still(wurzelstock) });
