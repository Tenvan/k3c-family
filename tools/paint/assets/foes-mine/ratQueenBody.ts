// Leib der Ratten-Königin: Rumpf mit Wanst, Fell in Lagen vom Schwanz zum Nacken, Keulen, lange Füße, geringelter Schwanz.
import { fbm, glatt, glied, klemme, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { G, kreuz, zwischen, type P2 } from '../foes/rig';
import type { Bein } from '../foes/skeleton';
import { BAUCH, FELL, FELL_D, haut, HAUT_D, HAUT_H, HORN, straehne } from './ratQueenFur';
import type { Koerper } from './ratQueenPose';

export function schwanz(b: Fellblatt, k: Koerper): void {
  const s = k.schwanz, m = kurve(s.map(([x, y]) => [x, y]), false, 6), breit = (i: number) => {
    const j = Math.min(s.length - 2, Math.floor(i / 6));
    return mix(s[j][2], s[j + 1][2], i / 6 - j);
  };
  b.form(glied(s), { f: haut(s[0].slice(0, 2) as P2, 5), rund: 34, ao: 0.5, aoR: 18, lk: 0.95, glanz: 0.12, win: 1.2 });
  // Ringe: dunkle Kerbe, heller Wulst; zur Spitze enger
  for (let i = 1; i < m.length - 2; i += i < 30 ? 2 : 3) {
    const [x, y] = m[i], w = Math.atan2(m[i + 1][1] - m[i - 1][1], m[i + 1][0] - m[i - 1][0]), c = Math.cos(w), t = Math.sin(w), d = breit(i) * 0.94, bg = d * 0.3;
    b.haar([[x + t * d, y - c * d, 3], [x + c * bg, y + t * bg, 7], [x - t * d, y + c * d, 3]], HAUT_D, HAUT_D, { deck: 0.6, nk: 0.3 });
    b.haar([[x + t * d * 0.8 + c * 12, y - c * d * 0.8 + t * 12, 3], [x + c * (bg + 11), y + t * (bg + 11), 5]], HAUT_H, HAUT_H, { deck: 0.45, nk: 0.5 });
  }
}

/** Langer Rattenfuß: Ferse, Mittelfuß, vier Zehen mit Krallen. */
function fuss(b: Fellblatt, l: Bein, lk: number, seed: number): void {
  const A = kreuz(l.knoechel, l.dreh), Z = kreuz(A(150, 30), l.dreh > 0 ? Math.max(0, l.dreh - 36) : l.dreh), f = haut(l.knoechel, seed);
  b.form(glied(G([[-20, 4, 50], [50, 6, 42], [120, 22, 36], [170, 30, 30]], A)), { f, rund: 26, lk, ao: 0.4, aoR: 14, win: 0.3 });
  for (const [x, y, d, s] of [[14, -14, 20, 0.7], [30, -5, 22, 0.85], [26, 6, 24, 1]]) {
    b.form(glied(G([[-20, y - 6, d], [x + 14, y - 4, d * 1.05], [x + 56, y + 6, d * 0.8]], Z)), { f, rund: 13, lk: lk * (0.75 + 0.25 * s), ao: 0.55, aoR: 8, win: 0.2 });
    b.haar(G([[x + 58, y + 2, 13], [x + 86, y + 6, 10], [x + 118, y + 19, 2]], Z), HORN, mix3(HORN, HAUT_D, 0.3), { lk, glanz: 0.4, nk: 0.9 });
  }
}

/** Keule mit Unterschenkel; am nahen Bein geht das Fell in den Leib über. */
export function bein(b: Fellblatt, l: Bein, nah: boolean): void {
  const { huefte: h, knie: k, knoechel: a } = l, lk = nah ? 1 : 0.55, d = nah ? 1 : 0.86, r = zufall(nah ? 21 : 22), m = zwischen(h, k, 0.4), f = (x: number, y: number) => mix3(FELL_D, FELL, klemme(0.2 + 0.75 * fbm((x - h[0]) / 60 + 30, (y - h[1]) / 60 + 30, 3, 8)));
  fuss(b, l, lk, nah ? 31 : 32);
  b.form(glied([[k[0], k[1], 92 * d], [...zwischen(k, a, 0.5), 58 * d], [a[0], a[1] - 12, 42]]), { f, rund: 40, lk: lk * 0.9, ao: 0.45, aoR: 16, win: 1.9 });
  b.form(glied([[h[0], h[1], 205 * d], [m[0], m[1], 200 * d], [k[0], k[1] - 6, 124 * d]]), { f, rund: 90, lk, ao: nah ? 0.42 : 0.3, aoR: 34, win: 2.2 });
  const lagen = Array.from({ length: nah ? 190 : 70 }, () => ({ t: r(), v: r() * 2 - 1, z: r() })).sort((p, q) => q.t - p.t);
  for (const { t, v, z } of lagen) {
    const s = -1.15 + 2.3 * t, p = zwischen(h, k, klemme(s, -0.95, 1)), R = mix(196, 112, klemme(s)) * d * Math.sqrt(1 - 0.75 * klemme(-s) ** 2), w = Math.atan2(k[1] - h[1], k[0] - h[0]), ort: P2 = [p[0] - Math.sin(w) * R * v * 0.94, p[1] + Math.cos(w) * R * v * 0.94];
    straehne(b, r, { ort, w: mix(1.5, 2.3, t) - 0.35 * v, l: 62 + 44 * z, b: 14, ton: (nah ? 0.3 : 0.1) + 0.5 * z - 0.2 * klemme(v), lk, bg: 0.25 });
  }
  for (let i = 0; i < 22; i++) {
    const t = i / 22, p = zwischen(k, a, t * 0.82), v = r() * 2 - 1;
    straehne(b, r, { ort: [p[0] + v * mix(74, 40, t) * d, p[1]], w: 1.75 + 0.3 * r(), l: 46, b: 10, ton: 0.25 + 0.4 * r(), lk: lk * 0.95 });
  }
}

/** Rumpf mit Fettfalten, danach Fell in Lagen; `u` läuft vom Schwanz zum Nacken. */
export function rumpf(b: Fellblatt, k: Koerper): void {
  const { haut: H } = k, r = zufall(11), o = H(0.4, 0), wulst = (p: Gl[]) => glied(p.map(([u, v, d]): Gl => [...H(u, v), d]));
  b.form(k.rand(), {
    f: (x, y) => {
      const n = fbm((x - o[0]) / 90 + 40, (y - o[1]) / 80 + 40, 3, 4);
      return mix3(mix3(FELL_D, FELL, klemme(n * 1.4)), mix3(HAUT_D, BAUCH, 0.25 + 0.75 * n), glatt(40, 330, (x - o[0]) * 0.72 + (y - o[1]) * 0.7));
    }, rund: 170, ao: 0.4, win: (x, y) => 2.2 + 0.3 * fbm(x / 80, y / 80, 2, 5),
  });
  // Speckrollen: Der Wanst wölbt sich, darunter und darüber liegen Falten
  b.wulst(wulst([[0.3, 0.6, 90], [0.42, 0.62, 120], [0.55, 0.55, 80]]), 0.6, 80, 0.12);
  for (const [u, t] of [[0.6, 1], [0.7, 0.8]]) b.wulst(wulst([[u - 0.02, 0.98, 12], [u + 0.015, 0.6, 18], [u + 0.03, 0.15, 8]]), -0.9 * t, 20, -0.34 * t);
  b.wulst(wulst([[0.12, 0.85, 14], [0.2, 0.55, 20], [0.24, 0.2, 10]]), -0.8, 22, -0.3);
  const lagen = Array.from({ length: 430 }, () => ({ u: 0.01 + 0.97 * r(), v: r() * 2.04 - 1.02, z: r(), z2: r() })).sort((p, q) => p.u + 0.05 * p.z2 - q.u - 0.05 * q.z2);
  for (const { u, v, z, z2 } of lagen) {
    const bauch = glatt(0.2, 0.62, v + (z2 - 0.5) * 0.3), w = k.win(u) + Math.PI, falte = Math.min(Math.abs(u - 0.615 - 0.02 * v), Math.abs(u - 0.715 - 0.02 * v)), kahl = v > 0.25 && falte < 0.018;
    if (kahl || (u < 0.12 && v > 0.8)) continue;
    // Auf dem Rücken steht es struppig ab, am Bauch hängt es
    const hin = mix(w + 0.22 * (z - 0.3) + (v < -0.8 ? 0.42 : 0), 1.75 + 0.5 * (0.5 - v), bauch * 0.75);
    straehne(b, r, { ort: H(u, v), w: hin + (k.h.bebt * 0.24 * klemme(v) * (z2 > 0.5 ? 1 : -1)), l: ((v < -0.8 ? 92 : 70) + 46 * z) * mix(1, k.h.zottig, bauch), b: 15, ton: klemme(0.12 + 0.62 * z2 + 0.25 * klemme(-v)), bauch, bg: mix(-0.25, 0.1, bauch), nk: v < -0.85 ? 0.7 : 0.36, deck: mix(0.92, 0.62, bauch) });
  }
}
