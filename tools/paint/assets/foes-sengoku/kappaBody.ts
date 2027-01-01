// Kappa: Rumpf mit gewölbtem Panzer, heller Bauchplatte, langen Armen mit Schwimmhäuten und dem Beutel voll geklautem Gold. Einheiten wie beim Gierling.
import { glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { bahn, gelenk, stufen, type Arm, type Bein, type Gerippe } from '../foes/greedPose';
import { F, G, type Abb, type P2 } from '../foes/rig';
import { BAUCH, BAUCH_D, HAUT, HAUT_D, HAUT_H, haut } from './kappaSkin';
import { kopf } from './kappaHead';
import { GOLD, GOLD_D, GOLD_H, STROH, STROH_D, tuch } from './tones';

const PANZER = hex('#8a6a38');
const PANZER_D = hex('#33251c');
const PANZER_H = hex('#c9a75c');
const HAEUTE = hex('#8cc79a');
const NAH = 0.8;

/** Kreuz des Rumpfs: x zum Kopf, y zum Bauch. */
const leib = (g: Gerippe): Abb => {
  const m = g.rumpf.p(0.46, -0.1), [rx, ry] = g.rumpf.r(0.46);
  return (x, y) => [m[0] + rx * x - ry * y, m[1] + ry * x + rx * y];
};
export const rumpfmitte = (g: Gerippe): P2 => leib(g)(0, -90);

/** Hand: vier lange Finger mit Kugelspitzen, dazwischen Schwimmhaut. Gleiche Rechnung wie die Krallen des Gierlings. */
function hand(b: Fellblatt, a: Arm, lk: number): void {
  const c = Math.cos(a.w), s = Math.sin(a.w), [x, y] = a.hand, an = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c], f = mix3(HAUT_D, HAUT, lk > NAH ? 0.9 : 0.5);
  const weiter = ([u, q]: P2, d: number, r: number): P2 => [u + Math.cos(r) * d, q + Math.sin(r) * d];
  const finger = ([v, l]: P2): P2[] => {
    const w = (v / 26) * a.spreiz * 0.5, k = a.krumm, p0: P2 = [14, v * 0.6], p1 = weiter(p0, l * 0.56, w), p2 = weiter(p1, l * 0.5, w + k * 0.7);
    return [p0, p1, p2, weiter(p2, l * 0.58, w + k * 1.3)];
  }, alle = ([[-27, 70], [-9, 84], [11, 80], [29, 62]] as P2[]).map(finger);
  for (let i = 0; i < 3; i++) b.form(kurve([an(...alle[i][0]), an(...alle[i][2]), [...an(mix(alle[i][2][0], alle[i + 1][2][0], 0.5) - 10, mix(alle[i][2][1], alle[i + 1][2][1], 0.5)), 1], an(...alle[i + 1][2]), an(...alle[i + 1][0])] as Pt[]), { f: mix3(HAUT_D, HAEUTE, lk > NAH ? 0.8 : 0.45), rund: 4, lk: lk * 0.9, ao: 0.2, glanz: 0.6 });
  b.form(kurve([an(-26, -20), an(14, -28), an(30, 0), an(14, 28), an(-26, 20)] as Pt[]), { f, rund: 18, lk, ao: 0.3 });
  for (const q of [alle[3], alle[0], alle[1], alle[2]]) {
    b.haar([[...an(...q[0]), 13], [...an(...q[1]), 11], [...an(...q[2]), 10], [...an(...q[3]), 8]], f, mix3(f, HAUT_H, 0.5), { n: [0.05, -0.3], lk, fein: 0.5, glanz: 0.4 });
    b.haar([[...an(...q[3]), 9.5], [...an(...weiter(q[3], 15, a.krumm * 1.3)), 1]], hex('#3a3320'), hex('#d8cc9a'), { n: [0.1, -0.4], lk, fein: 0.7 });
  }
}

function arm(b: Fellblatt, a: Arm, lk: number, seed: number): void {
  const { schulter: s, ellbogen: e, hand: h } = a, breit = (u: number): P2 => [stufen([52, 42, 32, 37, 24], u), stufen([52, 42, 32, 37, 24], u)];
  const q = bahn([s, [mix(s[0], e[0], 0.55) - 6, mix(s[1], e[1], 0.55)], e, [mix(e[0], h[0], 0.5), mix(e[1], h[1], 0.5) + 4], h], breit);
  hand(b, a, lk);
  b.form([...q.kontur(), ...kurve([q.p(0, 1), [s[0] - 8, s[1] - 46], q.p(0, -1)] as Pt[], false, 5)], { f: haut(e, seed, lk > NAH ? 0 : 0.35), rund: 28, lk, ao: lk > NAH ? 0.6 : 0.3, glanz: 0.35 });
  b.wulst(glied([0.08, 0.25, 0.42].map((u) => [...q.p(u, -0.3), 12] as Gl)), 0.8, 14, 0.14).wulst(glied([0.6, 0.75, 0.9].map((u) => [...q.p(u, 0.4), 7] as Gl)), -0.8, 9, -0.2);
  // Flosse am Ellbogen
  const n = q.n(0.55, 1)[1] > 0 ? 1 : -1;
  b.form(kurve([q.p(0.5, 0.7 * n), [...q.p(0.56, 2.5 * n), 1], q.p(0.64, 1.3 * n), [...q.p(0.7, 2 * n), 1], [...q.p(0.84, 0.8 * n)]] as Pt[]), { f: mix3(HAUT_D, HAEUTE, lk > NAH ? 0.75 : 0.4), rund: 6, lk, ao: 0.35, glanz: 0.5 });
}

const MITTELFUSS = 122;
/** Froschbein mit breitem Schwimmfuß; Gelenke und Sohle wie beim Gierling. */
function bein(b: Fellblatt, a: Bein, lk: number, seed: number): void {
  const bal = a.ballen, ferse: P2 = [bal[0] - Math.cos(a.w) * MITTELFUSS, bal[1] - Math.sin(a.w) * MITTELFUSS], [k, f] = gelenk(a.huefte, ferse, [206, 214], -1), hu = a.huefte, nah = lk > NAH, c = mix3(HAUT_D, HAUT, nah ? 0.85 : 0.45);
  const steigt = klemme((-13 - bal[1]) / 50), zw = steigt * klemme((a.w - 0.85) * 1.1, -0.5, 1.25), zc = Math.cos(zw), zs = Math.sin(zw);
  const zehe = (u: number, v: number): P2 => {
    const y = bal[1] + u * zs + v * zc;
    return [bal[0] + u * zc - v * zs, steigt > 0.05 ? y : Math.min(y, -4)];
  };
  b.form(kurve([zehe(-14, -16), zehe(40, -18), [...zehe(104, 2), 1], zehe(82, 6), [...zehe(92, 9), 1], zehe(-10, 9)] as Pt[]), { f: mix3(HAUT_D, HAEUTE, nah ? 0.8 : 0.4), rund: 8, lk, ao: 0.3, glanz: 0.5 });
  for (const [L, v] of [[92, -4], [84, 4], [66, 8]]) b.haar([[bal[0] - 6, bal[1] - 3, 15], [...zehe(L * 0.55, v - 6), 10], [...zehe(L, v), 7]], c, mix3(c, HAUT_H, 0.5), { n: [0.05, -0.45], lk, fein: 0.3 });
  b.form(glied([[f[0], f[1], 27], [mix(f[0], bal[0], 0.5) - 3, mix(f[1], bal[1], 0.5), 20], [bal[0], bal[1], 19]]), { f: c, rund: 16, lk, ao: 0.3 });
  const breit = (u: number): P2 => [stufen([84, 76, 46, 42, 24], u), stufen([84, 76, 46, 42, 24], u)], q = bahn([hu, [mix(hu[0], k[0], 0.5) + 10, mix(hu[1], k[1], 0.5)], k, [mix(k[0], f[0], 0.45) - 14, mix(k[1], f[1], 0.45)], f], breit);
  b.form(q.kontur(), { f: haut(k, seed, nah ? 0 : 0.35), rund: 40, lk, ao: nah ? 0.6 : 0.3, glanz: 0.35 });
  b.wulst(glied([0.1, 0.25, 0.4].map((u) => [...q.p(u, -0.25), 20] as Gl)), 0.8, 20, 0.14);
}

/** Panzer: hohe Kuppel aus Hornplatten über einem hellen Randwulst. */
function panzer(b: Fellblatt, g: Gerippe): void {
  const L = leib(g), kuppel: Pt[] = [[-214, 30], [-206, -60], [-140, -146], [-20, -192], [96, -170], [172, -96], [184, -10], [150, 30], [0, 44], [-140, 50]];
  b.form(kurve(F(kuppel, L)), { f: mix3(PANZER_D, PANZER, 0.3), rund: 80, ao: 0.6, win: 0.4 });
  // Platten zwischen Rand (t = 0) und First (t = 1)
  const P = (u: number, t: number): P2 => {
    const w = Math.PI * (1 - u), rx = 190, ry = 176, k = 1 - t * 0.5;
    return L(-16 + Math.cos(w) * rx * k * (t > 0.99 ? 0.9 : 1), -8 - Math.sin(w) * ry * mix(0.96, 0.34, t) + 6 * t);
  };
  const horn = (o: P2) => (x: number, y: number) => {
    const d = Math.hypot(x - o[0], y - o[1]);
    return mix3(mix3(PANZER_H, PANZER, klemme(d / 42)), PANZER_D, klemme(0.35 * (0.5 + 0.5 * Math.sin(d * 0.34)) + klemme(d / 90 - 0.35)));
  };
  const felder = [[0.03, 0.2], [0.21, 0.4], [0.41, 0.6], [0.61, 0.79], [0.8, 0.97]];
  for (const [u0, u1] of felder) {
    const m = (u0 + u1) / 2, ecken = [[...P(u0, 0.12), 1], [...P(m, 0.02)], [...P(u1, 0.12), 1], [...P(mix(u1, m, 0.05), 0.72), 1], [...P(mix(u0, m, 0.05), 0.72), 1]] as Pt[];
    b.form(kurve(ecken, true, 5), { f: horn(P(m, 0.36)), rund: 20, ao: 0.6, aoR: 9, win: 0.4, glanz: 0.7 });
  }
  for (const [x0, x1] of [[-112, -44], [-38, 34], [40, 104]]) b.form(kurve(F([[x0, -62, 1], [(x0 + x1) / 2, -74], [x1, -62, 1], [x1 + 8, -12, 1], [x0 - 4, -6, 1]], L), true, 5), { f: horn(L((x0 + x1) / 2, -36)), rund: 20, ao: 0.6, aoR: 9, win: 0.4, glanz: 0.7 });
  b.form(glied(G([[-218, 22, 14], [-120, 22, 24], [0, 16, 25], [110, 6, 23], [186, -16, 14]], L)), { f: (x, y) => mix3(PANZER_H, PANZER_D, 0.3 + 0.3 * Math.sin((x + y * 0.6) * 0.16)), rund: 18, ao: 0.6, aoR: 12 });
  // Algen vom Flussgrund
  for (const [x, y, l] of [[-196, 30, 56], [-170, 34, 38], [-60, 34, 30], [-206, 10, 44]]) {
    const [a, c] = L(x, y);
    b.haar([[a, c, 8], [a - 6 + g.wehen[0] * 0.1, c + l * 0.5, 7], [a - 10 + g.wehen[0] * 0.25, c + l, 1]], hex('#2c6a3a'), hex('#77b04a'), { nk: 0.7 });
  }
}

/** Strohseil um den Bauch mit Geldbeutel und baumelnden Goldmünzen (Koban). */
function beute(b: Fellblatt, g: Gerippe): void {
  const q = g.rumpf, a = q.p(0.1, 0.1), zug = g.wehen[0] * 0.3, A = (x: number, y: number): P2 => [a[0] + x + (zug * y) / 130, a[1] + y];
  b.form(glied([[...q.p(0.1, -0.7), 11], [...q.p(0.12, 0.2), 13], [...q.p(0.16, 0.96), 11]]), { f: tuch(STROH, STROH_D, 3, a), rund: 9, ao: 0.6, aoR: 8 });
  const muenze = (x: number, y: number, w: number, k: number) => {
    const c = Math.cos(w), s = Math.sin(w), M = (u: number, v: number): P2 => A(x + u * c - v * s, y + u * s + v * c);
    b.feinform(kurve(F([[-17, -24], [0, -33], [17, -24], [19, 10], [0, 30], [-19, 10]], M)), { f: mix3(GOLD, GOLD_H, k), rund: 7, ao: 0.5, aoR: 7, glanz: 1.5 });
    for (const v of [-12, 0, 12]) b.strich(G([[-10, v, 2], [10, v, 2]], M), GOLD_D, { nur: true });
  };
  muenze(-40, 46, 0.3, 0.1);
  b.form(kurve(F([[-22, 14], [16, 12], [26, 30], [56, 66], [50, 116], [6, 134], [-42, 116], [-44, 66], [-20, 32]], A)), { f: tuch(hex('#a2435a'), hex('#461526'), 22, a), rund: 34, ao: 0.6, win: 0.2 });
  b.wulst(glied(G([[-8, 36, 5], [-22, 70, 9], [-18, 106, 6]], A)), -0.9, 9, -0.24).wulst(glied(G([[18, 40, 5], [30, 76, 9]], A)), 0.8, 10, 0.16);
  b.strich(G([[-24, 27, 5], [0, 32, 6], [27, 27, 5]], A), GOLD, { ao: 0.5, aoR: 5, glanz: 0.8 });
  muenze(-14, 2, -0.35, 0.3);
  muenze(18, -2, 0.3, 0.5);
}

export function male(b: Fellblatt, g: Gerippe): void {
  const q = g.rumpf;
  arm(b, g.armF, 0.58, 41);
  bein(b, g.beinF, 0.55, 42);
  b.form(q.kontur(), { f: haut(q.p(0.5, 0), 43), rund: 70, ao: 0.5, glanz: 0.3 });
  // Bauchplatte
  const bauch = kurve([q.p(0.06, 0.35), q.p(0.35, 0.3), q.p(0.7, 0.28), q.p(0.9, 0.4), q.p(0.86, 1), q.p(0.5, 1.06), q.p(0.14, 1)] as Pt[]);
  b.form(bauch, { f: tuch(BAUCH, BAUCH_D, 13, q.p(0.5, 0.5)), rund: 26, ao: 0.45 });
  for (const u of [0.28, 0.46, 0.64, 0.8]) b.strich([[...q.p(u, 0.34), 3], [...q.p(u + 0.02, 0.7), 4], [...q.p(u, 1.02), 3]], BAUCH_D, { nur: true });
  panzer(b, g);
  bein(b, g.beinN, 1, 44);
  beute(b, g);
  kopf(b, g);
  arm(b, g.armN, 1, 45);
}
