// Schlachtenrabe: Gefieder aus einzelnen Federn auf dem Raumgerippe der Fledermaus. Handschwingen fächern sich wie Finger, der Stoß ist keilförmig, der Schnabel schwer.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fluegel, Fluggerippe } from '../foes-cave/batPose';
import { bueschel, type Fellblatt } from '../foes/fur';
import { F, G, strecke, zwischen, type P2 } from '../foes/rig';

const RUSS = hex('#232233'), RUSS_D = hex('#08070e'), BLAU = hex('#5f74b4'), LILA = hex('#8a5cc8'), HORN = hex('#5c5868'), HORN_D = hex('#1a1820'), HORN_H = hex('#c8c8dc'), BLUT = hex('#8e2430');
export const AUGE = { u: 24, v: -20, l: 15 };

/** Eine Feder als gebogener Zug von der Spule zur Spitze. */
export interface Feder { p: P2[]; b: number; k: number; finger: boolean }
function feder(b: Fellblatt, o: Feder, lk: number): void {
  const [a, m, e] = o.p, w = strecke(a, e), dick = (t: number) => o.b * (o.finger ? mix(1, 0.62, glatt(0.35, 0.7, t)) : 1) * (t > 0.8 ? Math.sqrt(klemme(1 - ((t - 0.8) / 0.2) ** 2)) + 0.03 : 0.55 + 0.45 * glatt(0, 0.25, t));
  const ort = (t: number): P2 => zwischen(zwischen(a, m, t), zwischen(m, e, t), t), zug = Array.from({ length: 9 }, (_v, i): Gl => [...ort(i / 8), dick(i / 8)]), f = mix3(RUSS_D, RUSS, 0.35 + 0.65 * o.k);
  b.form(glied(zug, 4), { f, rund: o.b * 0.9, lk, ao: 0.55, aoR: 9, win: w + 1.5, glanz: 0.35 });
  // Schimmer auf der Außenfahne, heller Kiel
  const quer = (t: number, v: number): P2 => {
    const [x, y] = ort(t);
    return [x - Math.sin(w) * v * o.b, y + Math.cos(w) * v * o.b];
  };
  b.haar([[...quer(0.15, -0.4), 2], [...quer(0.5, -0.45), o.b * 0.42], [...quer(0.88, -0.3), 1]], mix3(RUSS, BLAU, 0.35 + 0.3 * o.k), mix3(BLAU, LILA, o.k), { lk, nk: 0.5, deck: 0.75, glanz: 0.6 });
  b.strich([[...ort(0.02), 3], [...ort(0.5), 2.6], [...ort(0.9), 1]], HORN, { lk, a: 0.7 });
}

/** Schwungfedern eines Flügels von der Achsel zur Flügelspitze; zerzaust, zwei Lücken. */
export function federn(f: Fluegel, seed: number): Feder[] {
  const r = zufall(seed), { schulter: S, ellbogen: E, gelenk: W, spitzen: T, fuss } = f, innen = zwischen(S, fuss, 0.72), liste: Feder[] = [];
  const arm = (t: number): P2 => (t < 0.45 ? zwischen(S, E, t / 0.45) : zwischen(E, W, (t - 0.45) / 0.55)), rand = (t: number): P2 => (t < 0.45 ? zwischen(innen, T[3], t / 0.45) : zwischen(T[3], T[2], (t - 0.45) / 0.55));
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.3) / 9, a = arm(t), e = zwischen(a, rand(t), 0.88 + 0.16 * r()), m = zwischen(a, e, 0.5);
    liste.push({ p: [a, [m[0] + (r() - 0.5) * 22, m[1] + 8], e], b: 29 + 5 * r(), k: r(), finger: false });
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8, a = zwischen(W, T[0], 0.03 + 0.12 * t), ziel = t < 0.5 ? zwischen(T[2], T[1], t * 2) : zwischen(T[1], T[0], t * 2 - 1), kurz = i === 3 || i === 6 ? 0.72 : 1, e = zwischen(a, ziel, kurz * (1.02 + 0.13 * r())), m = zwischen(a, e, 0.5), n = strecke(a, e);
    liste.push({ p: [a, [m[0] + Math.sin(n) * 20, m[1] - Math.cos(n) * 20], e], b: 23 + 4 * r(), k: r(), finger: true });
  }
  return liste;
}

/** Decke aus kurzen Federn über Arm und Handgelenk. */
function decken(b: Fellblatt, f: Fluegel, lk: number, seed: number): void {
  const r = zufall(seed), { schulter: S, ellbogen: E, gelenk: W, spitzen: T } = f, arm = (t: number): P2 => (t < 0.4 ? zwischen(S, E, t / 0.4) : t < 0.85 ? zwischen(E, W, (t - 0.4) / 0.45) : zwischen(W, T[0], (t - 0.85) * 1.6)), rand = (t: number): P2 => (t < 0.4 ? zwischen(S, T[3], 0.6 + t) : t < 0.85 ? zwischen(T[3], T[2], (t - 0.4) / 0.45) : zwischen(T[2], T[1], (t - 0.85) / 0.15));
  for (const [lage, l, n] of [[0.3, 0.3, 15], [0.13, 0.27, 17], [0, 0.22, 19]]) for (let i = 0; i < n; i++) {
    const t = (i + r() * 0.6) / n, a = arm(t), z = rand(t), p = zwischen(a, z, lage), e = zwischen(a, z, lage + l * (0.9 + 0.3 * r())), k = r();
    b.form(glied([[...p, 10], [...zwischen(p, e, 0.55), 17], [...e, 4]]), { f: mix3(RUSS_D, RUSS, 0.3 + 0.7 * k), rund: 13, lk, ao: 0.5, aoR: 7, win: strecke(p, e) + 1.5, glanz: 0.3 });
    b.haar([[...zwischen(p, e, 0.2), 3], [...zwischen(p, e, 0.6), 6], [...e, 1]], mix3(RUSS, BLAU, 0.5 * k + 0.15), mix3(BLAU, LILA, k), { lk, nk: 0.5, deck: 0.7, glanz: 0.5 });
  }
  b.haar([[...S, 20], [...E, 17], [...W, 15], [...zwischen(W, T[0], 0.16), 5]], RUSS, BLAU, { lk, nk: 0.9, glanz: 0.4 });
}
function fluegel(b: Fellblatt, f: Fluegel, seed: number, lk: number): void {
  const alle = federn(f, seed), { schulter: S, ellbogen: E, gelenk: W, spitzen: T, fuss } = f;
  b.form(kurve([S, E, W, zwischen(W, T[1], 0.5), zwischen(E, T[2], 0.66), zwischen(E, T[3], 0.66), zwischen(S, fuss, 0.6)] as Pt[]), { f: RUSS_D, rund: 20, lk, ao: 0.3 });
  for (const q of f.oben ? alle : [...alle].reverse()) feder(b, q, lk * (f.oben ? 1 : 0.86));
  decken(b, f, lk * (f.oben ? 1 : 0.9), seed + 3);
}

/** Keilförmiger Stoß: in der Mitte am längsten. */
function stoss(b: Fellblatt, g: Fluggerippe): void {
  const r = zufall(77), spreiz = 0.6 + 0.5 * g.h.bein;
  for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
    const a = g.ort([-130, 6, i * 9]), e = g.ort([-400 + Math.abs(i) * 46 - 26 * r(), 4 - 6 * Math.abs(i), i * 54 * spreiz]);
    feder(b, { p: [a, zwischen(a, e, 0.5), e], b: 21, k: 0.5 + 0.5 * r(), finger: false }, 1);
  }
}

function fang(b: Fellblatt, g: Fluggerippe, i: number, lk: number): void {
  const z = i ? -1 : 1, a = g.ort([-96, -52, z * 34]), e = g.fuesse[i], m: P2 = [mix(a[0], e[0], 0.5) - 14, mix(a[1], e[1], 0.5)];
  b.form(glied([[...a, 30], [...m, 17], [...e, 9]]), { f: RUSS, rund: 15, lk, ao: 0.4 });
  for (const [dx, dy] of [[38, 8], [30, 24], [12, 34], [-24, 16]]) {
    b.form(glied([[...e, 8], [e[0] + dx * 0.6, e[1] + dy * 0.5, 7], [e[0] + dx, e[1] + dy, 5]]), { f: mix3(HORN_D, HORN, 0.5), rund: 6, lk, ao: 0.3, aoR: 4 });
    b.haar([[e[0] + dx, e[1] + dy, 5], [e[0] + dx * 1.15 + 4, e[1] + dy + 16, 0.8]], HORN, HORN_H, { lk, fein: 0.7 });
  }
}

/** Kopf: flache Stirn, Kehlbart, schwerer gebogener Schnabel; `maul` öffnet ihn. */
function kopf(b: Fellblatt, g: Fluggerippe): void {
  const K = g.kopf, r = zufall(78), auf = klemme(g.h.maul - 0.12, 0, 1.6) * 0.34, c = Math.cos(auf), s = Math.sin(auf), U = (x: number, y: number): P2 => K(28 + (x - 28) * c - (y - 8) * s, 8 + (x - 28) * s + (y - 8) * c);
  b.form(kurve(F([[-70, -34], [-20, -62], [34, -56], [66, -26], [64, 12], [34, 40], [-16, 52], [-76, 46]], K)), { f: RUSS, rund: 44, ao: 0.5, win: g.kopfW });
  if (auf > 0.05) b.form(kurve([...F([[40, 0], [90, 4], [120, 6]], K), ...F([[112, 20], [44, 24]], U)] as Pt[]), { f: BLUT, rund: 8, ao: 0, lk: 0.6 });
  b.feinform(kurve(F([[38, 8], [90, 12], [134, 20, 1], [104, 32], [60, 38], [34, 34]], U)), { f: mix3(HORN_D, HORN, 0.35), rund: 12, ao: 0.4, lk: 0.9, glanz: 0.6 }, 0.7);
  b.feinform(kurve(F([[44, -36], [88, -34], [126, -20], [150, 4], [154, 32, 1], [136, 18], [100, 12], [42, 12]], K)), { f: mix3(HORN_D, HORN, 0.6), rund: 20, ao: 0.5, win: 0.3, glanz: 1 }, 0.7);
  b.haar(G([[52, -30, 4], [96, -26, 6], [140, -2, 2]], K), HORN_H, HORN_H, { nk: 0.6, glanz: 1.2, deck: 0.8 });
  b.haar(G([[46, 10, 2.5], [100, 10, 3], [138, 16, 1]], K), HORN_D, HORN_D, {});
  for (let i = 0; i < 7; i++) b.haar(G([[40 + r() * 8, -30 + i * 6, 4], [76 + r() * 12, -22 + i * 5, 0.8]], K), RUSS_D, BLAU, { nk: 0.6 });
  b.feinform(kurve(F([[2, -24], [20, -36], [46, -26], [40, -10], [14, -8]], K)), { f: RUSS_D, rund: 6, ao: 0, lk: 0.3 }, 0.7);
  for (let i = 0; i < 52; i++) {
    const t = i / 52, x = mix(34, -84, t) + (r() - 0.5) * 20, v = r(), y = mix(-52, 46, v), q = r();
    bueschel(b, r, { ort: K(x, y), w: g.kopfW + Math.PI - 0.1 - 0.9 * v, l: 30 + 30 * q + 24 * t * v, b: 8, grund: mix3(RUSS_D, RUSS, q), licht: q > 0.5 ? BLAU : LILA, n: 2, nk: 0.5, deck: 0.9 });
  }
}

/** Rumpf und Hals mit lanzettförmigen Kehlfedern. */
function leib(b: Fellblatt, g: Fluggerippe): void {
  const r = zufall(79), O = g.ort, p: Gl[] = [[...O([-170, 6, 0]), 26], [...O([-110, -6, 0]), 60], [...O([-20, -14, 0]), 82], [...O([70, 4, 0]), 76], [...g.kopf(-56, 8), 54]];
  b.form(glied(p), { f: RUSS, rund: 62, ao: 0.5, win: 1.2 });
  for (let i = 0; i < 90; i++) {
    const t = 1 - i / 90, s = t * (p.length - 1.001), j = Math.floor(s), [x, y, d] = [0, 1, 2].map((c) => mix(p[j][c], p[j + 1][c], s - j)), w = strecke([p[j][0], p[j][1]], [p[j + 1][0], p[j + 1][1]]), v = r() * 1.9 - 0.95, k = r();
    bueschel(b, r, { ort: [x - Math.sin(w) * v * d, y + Math.cos(w) * v * d], w: w + Math.PI - 0.45 * klemme(v, -0.3, 1), l: 40 + 34 * k + 26 * glatt(0.6, 1, t) * klemme(v), b: 9, grund: mix3(RUSS_D, RUSS, k), licht: k > 0.6 ? BLAU : mix3(RUSS, LILA, 0.6), n: 2, nk: 0.45, deck: 0.9 });
  }
}

export function male(b: Fellblatt, g: Fluggerippe): void {
  fluegel(b, g.fern, 71, 0.62);
  fang(b, g, 1, 0.6);
  stoss(b, g);
  leib(b, g);
  fang(b, g, 0, 1);
  kopf(b, g);
  fluegel(b, g.nah, 72, 1);
}
