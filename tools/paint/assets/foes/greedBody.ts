// Gierling: hagerer Schatten mit Buckel, langen Krallenarmen und geknickten Läufen.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { fell, fetzen, PELZ, PELZ_D, SAAT, straehne } from './greedFur';
import { kopf } from './greedHead';
import { bahn, gelenk, stufen, type Arm, type Bein, type Gerippe } from './greedPose';
import type { P2 } from './rig';

const KRALLE = hex('#8d8292');
const DICK = 0.95;
/** Ab diesem Lichtanteil ist ein Glied das nahe. */
const NAH = 0.8;

const klaue = (b: Fellblatt, p: Gl[], lk: number) => b.haar(p, hex('#3a3040'), KRALLE, { n: [0.1, -0.4], lk, fein: 0.6 });

/** Hand mit vier langen Krallenfingern. */
function hand(b: Fellblatt, a: Arm, lk: number): void {
  const c = Math.cos(a.w), s = Math.sin(a.w), [x, y] = a.hand, an = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  const finger = (v: number, l: number) => {
    const w = (v / 26) * a.spreiz * 0.46, k = a.krumm, weiter = ([u, q]: P2, d: number, r: number): P2 => [u + Math.cos(r) * d, q + Math.sin(r) * d];
    const p0: P2 = [12, v * 0.55], p1 = weiter(p0, l * 0.52, w), p2 = weiter(p1, l * 0.44, w + k * 0.75), p3 = weiter(p2, l * 0.72, w + k * 1.45), m: P2 = [mix(p2[0], p3[0], 0.55) - Math.sin(w + k) * 4, mix(p2[1], p3[1], 0.55) + Math.cos(w + k) * 4];
    b.haar([[...an(...p0), 13], [...an(...p1), 10.5], [...an(...p2), 8.5]], PELZ_D, PELZ, { n: [0.05, -0.25], lk, fein: 0.4 });
    klaue(b, [[...an(...p2), 8.5], [...an(...m), 6.5], [...an(...p3), 0.6]], lk);
  };
  finger(28, 60);
  b.form(kurve([an(-26, -15), an(14, -22), an(28, 0), an(14, 22), an(-26, 15)] as Pt[]), { f: mix3(PELZ_D, PELZ, 0.5), rund: 14, lk, ao: 0.2 });
  finger(-27, 66);
  finger(-9, 80);
  finger(11, 76);
}

function arm(b: Fellblatt, a: Arm, lk: number, seed: number, wehen: P2): void {
  const { schulter: s, ellbogen: e, hand: h } = a, nah = lk > NAH, breit = (u: number): P2 => {
    const w = stufen([56, 47, 33, 35, 19], u) * DICK;
    return [w, w];
  };
  const q = bahn([s, [mix(s[0], e[0], 0.55) - 6, mix(s[1], e[1], 0.55)], e, [mix(e[0], h[0], 0.5), mix(e[1], h[1], 0.5) + 4], h], breit), unten = (u: number) => (q.n(u, 1)[1] >= 0 ? 0.55 : -0.55);
  hand(b, a, lk);
  b.form([...q.kontur(), ...kurve([q.p(0, 1), [s[0] - 8, s[1] - 50 * DICK], q.p(0, -1)] as Pt[], false, 5)], { f: mix3(PELZ_D, PELZ, 0.6), rund: 26, lk, ao: nah ? 0.6 : 0.2 });
  fell(b, q, { n: 60, seed, lang: 40, dick: 8, ab: 0.4, hell: nah ? 0.9 : 0.2, lk, zug: [wehen[0] * 0.5, wehen[1]], richt: 1, bis: 0.92 });
  fetzen(b, { von: q.p(0.56, unten(0.48)), bis: q.p(0.4, unten(0.48)), n: 5, lang: 84, dick: 8, seed: seed + 5, zug: wehen, lk, tief: 6 });
  fetzen(b, { von: q.p(0.82, unten(0.7)), bis: q.p(0.6, unten(0.7)), n: 4, lang: 46, dick: 6, seed: seed + 6, zug: wehen, lk, tief: 4 });
}

const MITTELFUSS = 122;
function bein(b: Fellblatt, a: Bein, lk: number, seed: number, wehen: P2): void {
  const nah = lk > NAH, bal = a.ballen, ferse: P2 = [bal[0] - Math.cos(a.w) * MITTELFUSS, bal[1] - Math.sin(a.w) * MITTELFUSS], [k, f] = gelenk(a.huefte, ferse, [206, 214], -1), hu = a.huefte;
  const steigt = klemme((-13 - bal[1]) / 50), zw = steigt * klemme((a.w - 0.85) * 1.1, -0.5, 1.25), zc = Math.cos(zw), zs = Math.sin(zw);
  const zehe = (u: number, v: number): P2 => {
    const y = bal[1] + u * zs + v * zc;
    return [bal[0] + u * zc - v * zs, steigt > 0.05 ? y : Math.min(y, -5)];
  };
  for (const [i, v] of [[0, -9], [1, 2], [2, 9]]) {
    const L = 50 + i * 9;
    b.haar([[bal[0] - 6, bal[1] - 2, 15 * DICK], [...zehe(L * 0.55, v - 5), 12 * DICK], [...zehe(L, v + 2), 9]], PELZ_D, PELZ, { n: [0.05, -0.45], lk, fein: 0.3 });
    klaue(b, [[...zehe(L - 4, v + 1), 8.5], [...zehe(L + 17, v), 6.5], [...zehe(L + 36, v + 8), 0.6]], lk);
  }
  b.form(glied([[f[0], f[1], 24 * DICK], [mix(f[0], bal[0], 0.5) - 3, mix(f[1], bal[1], 0.5), 18 * DICK], [bal[0], bal[1], 18 * DICK]]), { f: mix3(PELZ_D, PELZ, 0.45), rund: 14, lk, ao: 0.2 });
  const breit = (u: number): P2 => {
    const w = stufen([80, 66, 41, 33, 20], u) * DICK;
    return [w, w];
  };
  const q = bahn([hu, [mix(hu[0], k[0], 0.5) + 10, mix(hu[1], k[1], 0.5)], k, [mix(k[0], f[0], 0.45) - 14, mix(k[1], f[1], 0.45)], f], breit), unten = q.n(0.76, 1)[1] >= 0 ? 0.6 : -0.6;
  b.form(q.kontur(), { f: mix3(PELZ_D, PELZ, 0.55), rund: 32, lk, ao: nah ? 0.55 : 0.2 });
  fell(b, q, { n: 62, seed, lang: 46, dick: 9, ab: 0.4, hell: nah ? 0.7 : 0.15, lk, zug: [wehen[0] * 0.5, wehen[1]], richt: 1, bis: 0.94 });
  fetzen(b, { von: q.p(0.86, unten), bis: q.p(0.66, unten), n: 4, lang: 52, dick: 7, seed: seed + 9, zug: wehen, lk, tief: 5 });
}

/** Rückendornen: wenige, ungleiche Büschel, die die Silhouette zerreißen. */
function dornen(b: Fellblatt, g: Gerippe, seed: number): void {
  const r = zufall(seed), n = 11, { straeub } = g.h;
  for (let i = 0; i < n; i++) {
    const u = 0.06 + (0.78 * (i + r() * 0.8)) / n, R = g.rumpf.r(u), N = g.rumpf.n(u, -1), auf = 0.3 + 0.75 * straeub + 0.35 * r(), l = (46 + 84 * r() * r() + 34 * (1 - u)) * (1 + 0.55 * straeub);
    straehne(b, r, { wurzel: g.rumpf.p(u, -0.86), w: Math.atan2(-R[1] + N[1] * auf, -R[0] + N[0] * auf), l, b: 14, n: N, zug: [g.wehen[0] * 0.55, g.wehen[1]], lk: 1, hell: 0.9, zuege: 3 });
  }
}

export function male(b: Fellblatt, g: Gerippe): void {
  const W = g.wehen, q = g.rumpf, grund: RGB = mix3(PELZ_D, PELZ, 0.55);
  arm(b, g.armF, 0.5, SAAT + 1, W);
  bein(b, g.beinF, 0.5, SAAT + 2, W);
  fetzen(b, { von: q.p(0.02, 0.4), bis: q.p(0.55, 0.8), n: 13, lang: 150, dick: 13, seed: SAAT + 3, zug: W, lk: 0.55 });
  b.form(q.kontur(), { f: grund, rund: 76, ao: 0.45 });
  fell(b, q, { n: 120, seed: SAAT + 4, lang: 70, dick: 14, ab: 0.5, hell: 0.8, lk: 1, zug: W, richt: -1, von: 0.02, bis: 0.98, zuege: 3 });
  dornen(b, g, SAAT + 6);
  bein(b, g.beinN, 1, SAAT + 5, W);
  fetzen(b, { von: q.p(0.08, 0.35), bis: q.p(0.46, 0.8), n: 9, lang: 120, dick: 12, seed: SAAT + 8, zug: W, lk: 0.9 });
  kopf(b, g);
  arm(b, g.armN, 1, SAAT + 7, W);
}
