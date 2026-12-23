// Setzling der Plantage: Erdhügel mit Stützstab. `idle` wiegt sich im Wind (so spielt ihn das Spiel ab), `wachsen` zeigt acht Stufen vom Keim zum Bäumchen.
import { Blatt, glied, hash2, hex, klemme, kurve, mix, mix3, type Ebenen, type Gl, type Stueck } from '../../core';
import { fertig, holz, SEIL, stein, stueck, type P2 } from './common';
import { brocken } from './rock';

const TAU = Math.PI * 2, LAUB = hex('#5f9a3e'), LAUB_D = hex('#2c5a2c'), LAUB_H = hex('#a9cf5c'), RINDE = hex('#6f7a3a'), ERDE = stein(9, 0.15, hex('#6b4a32'), hex('#38261a'), hex('#94694a'));

/** Aufgeworfene Erde mit Krumen und ein paar Halmen. */
function huegel(b: Blatt): void {
  b.form(kurve([[-19, 4, 1], [-14, -1.4], [-6, -5.4], [2, -6.4], [9, -4.4], [15, -0.6], [19, 4, 1]]), { f: ERDE, rund: 5, win: 0 });
  for (let i = 0; i < 13; i++) { const x = (hash2(i, 1) - 0.5) * 34, s = 2 + 3 * hash2(i, 2); brocken(b, { x, y: 4 - (1 - Math.abs(x / 19)) * 7 * hash2(i, 3), b: s * 1.3, h: s * 0.8, n: 8, seed: i, f: ERDE }); }
  for (let i = 0; i < 9; i++) { const x = (i < 5 ? -1 : 1) * (12 + 7 * hash2(i, 4)); b.strich([[x, 4, 0.8], [x + (hash2(i, 5) - 0.5) * 3, -1 - 3 * hash2(i, 6), 0.6], [x + (hash2(i, 5) - 0.5) * 7, -4 - 5 * hash2(i, 6), 0.2]], mix3(LAUB_D, LAUB, hash2(i, 7)), { ao: 0.2, aoR: 1 }); }
}

/** Blatt mit heller Mittelrippe: Ansatz (x, y), Richtung w, Länge l. */
function blatt(b: Blatt, x: number, y: number, w: number, l: number, hell: number): void {
  const p = (u: number, v: number): P2 => [x + Math.cos(w) * u - Math.sin(w) * v, y + Math.sin(w) * u + Math.cos(w) * v], f = mix3(LAUB, LAUB_H, hell);
  b.form(kurve([[...p(0, 0), 1], p(l * 0.35, -l * 0.27), p(l * 0.72, -l * 0.2), [...p(l, 0), 1], p(l * 0.72, l * 0.2), p(l * 0.35, l * 0.27)], true, 5), { f: (u, v) => mix3(f, LAUB_D, klemme(((v - y) * Math.cos(w) - (u - x) * Math.sin(w)) / (l * 0.5) + 0.15)), rund: 1.5, ao: 0.45, aoR: 1.4, win: w, glanz: 0.35 });
  b.strich([[...p(l * 0.06, 0), 0.45], [...p(l * 0.85, 0), 0.2]], LAUB_H);
}

/** Pflanze: `k` Wachstum 0..1, `wind` Neigung der Spitze. */
function pflanze(b: Blatt, k: number, wind: number): void {
  const h = mix(4, 41, k ** 0.85), n = Math.round(mix(1, 7, k)), am = (u: number): P2 => [Math.sin(u * 2.4) * 1.6 + wind * u * u * 4, -4 - h * u], dick = mix(0.8, 1.9, k);
  b.form(glied([0, 0.33, 0.66, 1].map((u): Gl => [...am(u), dick * (1 - 0.6 * u)])), { f: (_x, y) => mix3(RINDE, hex('#7a5636'), klemme(k * 1.3 - 0.3 + (y + 12) / 60)), rund: dick * 0.8, ao: 0.4, aoR: 1.4, win: 1.57 });
  for (let i = 0; i < n; i++) {
    const u = mix(0.34, 0.94, (i + 0.6) / n), s = i % 2 ? 1 : -1, l = mix(6, 13, k) * (1.15 - 0.5 * u), [x, y] = am(u), w = s > 0 ? -0.35 + wind * 0.3 * u : Math.PI + 0.35 + wind * 0.3 * u;
    blatt(b, x, y, w + (hash2(i, 9) - 0.5) * 0.5, l, 0.2 + 0.6 * hash2(i, 8));
  }
  const [x, y] = am(1);
  for (const [w, l] of [[-2.1, 0.8], [-1, 0.86], [-1.55, 1]]) blatt(b, x, y + 0.6, w + wind * 0.4, mix(4, 9.4, k) * l, 0.75);
}

/** Stützstab mit Bastschlinge. */
function stab(b: Blatt, h: number, wind: number): void {
  b.form(glied([[6.4, 2, 1.2], [6, -h * 0.5, 1.1], [6.6, -h, 1]]), { f: holz(5, 1.57, hex('#94704a'), hex('#553c28'), hex('#c39a68')), rund: 1, ao: 0.4, aoR: 1.4 });
  const y = -h * 0.72;
  b.strich([[6.8, y, 0.7], [3.4, y + 0.6, 0.6], [wind * 1.4, y - 0.4, 0.7]], SEIL, { ao: 0.4, aoR: 1 });
}

function setzling(k: number, wind: number): Ebenen {
  const b = new Blatt(66, 68, 8, -33, -60);
  huegel(b);
  if (k > 0.3) stab(b, 30, wind);
  pflanze(b, k, wind);
  return fertig(b);
}

export const setzlinge: Stueck = stueck('objekte/setzling', {
  idle: { frames: 8, fps: 6, male: (i, n) => setzling(0.62, 0.35 + 0.65 * Math.sin((TAU * i) / n)) },
  wachsen: { frames: 8, fps: 4, male: (i, n) => setzling(i / (n - 1), 0.3) },
});
