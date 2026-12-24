// Leib des Wolfs: Rumpf mit Hals, Fell in Lagen vom Schweif zum Kopf, aufgestellter Nackenkamm, buschige Rute.
import { fbm, glatt, glied, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from './fur';
import type { P2 } from './rig';
import { bueschelchen, type Wolfsart, type Zufall } from './wolfCoat';
import { kopf } from './wolfHead';
import { hinterlauf, vorderlauf } from './wolfLegs';
import type { Gerippe } from './wolfPose';

/** Hülle des Rumpfs: haut(u, v) mit u 0 Kruppe .. 1 Kopfansatz, v -1 Rücken .. 1 Bauch; win = Laufrichtung der Mittellinie. */
export interface Huelle { haut: (u: number, v: number) => P2; win: (u: number) => number; rand: () => P2[] }
export function huelle(rumpf: Gerippe['rumpf']): Huelle {
  const n = 10, m = kurve(rumpf.map((q) => [q[0], q[1]] as Pt), false, n), N = m.length - 1, breit = (i: number, seite: 2 | 3) => {
    const s = Math.min(rumpf.length - 2, Math.floor(i / n)), t = i / n - s;
    return mix(rumpf[s][seite], rumpf[s + 1][seite], t * t * (3 - 2 * t));
  };
  const richt = m.map((_q, i): P2 => {
    const a = m[Math.max(0, i - 3)], b = m[Math.min(N, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const haut = (u: number, v: number): P2 => {
    const k = klemme(u) * N, i = Math.min(N - 1, Math.floor(k)), t = k - i, seite = v < 0 ? 2 : 3, b = -v * mix(breit(i, seite), breit(i + 1, seite), t);
    return [mix(m[i][0], m[i + 1][0], t) + mix(richt[i][1], richt[i + 1][1], t) * b, mix(m[i][1], m[i + 1][1], t) - mix(richt[i][0], richt[i + 1][0], t) * b];
  };
  const kante = (v: number) => Array.from({ length: N + 1 }, (_q, i) => haut(i / N, v));
  return { haut, win: (u) => Math.atan2(...([...richt[klemme(Math.round(u * N), 0, N)]].reverse() as P2)), rand: () => [...kante(-1), ...kante(1).reverse()] };
}

function rute(b: Fellblatt, g: Gerippe, a: Wolfsart, r: Zufall): void {
  const k = g.rute, m = kurve(k.map((q) => [q[0], q[1]] as Pt), false, 6), N = m.length - 1, breit = (t: number) => {
    const q = t * (k.length - 1), i = Math.min(k.length - 2, Math.floor(q));
    return mix(k[i][2], k[i + 1][2], q - i);
  };
  b.form(glied(k.map((q) => [q[0], q[1], q[2] * 0.9] as Gl)), { f: (x, y) => mix3(a.sattel, a.tief, 0.2 + 0.4 * fbm(x / 40, y / 40, 2, 3)), rund: 40, ao: 0.4, lk: 0.95, win: 0.4 });
  const lagen = Array.from({ length: 96 }, (_q, i) => ({ t: (1 - i / 96) ** 0.95 * 0.95, s: r() * 2 - 1, l: r(), k: r() }));
  for (const o of lagen) {
    const q = o.t * N, j = Math.min(N - 1, Math.floor(q)), p = m[j], n = m[j + 1], w = Math.atan2(n[1] - p[1], n[0] - p[0]), v = o.s * breit(o.t) * 0.86, spitze = glatt(0.62, 0.86, o.t);
    bueschelchen(b, r, {
      ort: [mix(p[0], n[0], q - j) - Math.sin(w) * v, mix(p[1], n[1], q - j) + Math.cos(w) * v], w: w + o.s * 0.34 + (r() - 0.5) * 0.2, l: (54 + 46 * o.l) * (0.6 + 0.6 * Math.min(1, o.t * 3)), b: 8,
      grund: mix3(mix3(a.sattel, a.fell, o.k * 0.7), a.tief, spitze * 0.8), licht: r() < a.glanz ? a.silber : mix3(a.hell, a.fell, spitze), nk: 0.5, bg: -o.s * 0.22,
    });
  }
}

interface Lage { u: number; tief: boolean; tun: () => void }
/** Alle Felllagen des Rumpfs; tiefe liegen hinter dem nahen Hinterlauf. */
function fell(b: Fellblatt, g: Gerippe, h: Huelle, a: Wolfsart, r: Zufall): Lage[] {
  const S: Lage[] = [], { kamm } = g.o, lage = (u: number, tief: boolean, tun: (z: Zufall) => void) => {
    const z = zufall(7919 + S.length * 131);
    S.push({ u, tief, tun: () => tun(z) });
  };
  for (let i = 0; i < 220; i++) {
    const u = 0.02 + 0.96 * r(), v = -0.95 + 1.85 * r(), hals = glatt(0.62, 0.86, u);
    lage(u, v > 0.3 - 0.9 * glatt(0.2, 0.4, u) * glatt(0.5, 0.38, u) && u < 0.5, (z) => {
      const w = h.win(u) + Math.PI - (0.16 + 0.5 * z()) * (v > 0 ? 1.3 : 0.7) - 0.25 * hals * klemme(v + 0.4), R = z();
      bueschelchen(b, z, { ort: h.haut(u, v), w, l: (44 + 34 * z() + 42 * hals) * mix(1, a.maehne, hals), b: 5.5 + 2 * hals, grund: v < -0.35 ? mix3(a.sattel, a.tief, z() * 0.8) : mix3(a.sattel, a.fell, z()), licht: R < a.glanz ? a.silber : R < 0.5 ? a.hell : a.fell, nk: 0.34, deck: 0.85, bg: -0.16 });
    });
  }
  // Nackenkamm und Rückenlinie: aufgestellte Büschel
  for (let i = 0; i < 80; i++) {
    const u = (i / 80) * 0.965 + 0.015, k = kamm * a.maehne * glatt(0.4, 0.68, u) * (1 - 0.4 * glatt(0.88, 1, u));
    lage(u + 0.05, false, (z) => bueschelchen(b, z, { ort: h.haut(u, -0.84 + 0.12 * z()), w: h.win(u) + Math.PI + 0.1 + 0.62 * k + (z() - 0.5) * 0.34, l: (32 + 24 * z()) * (1 + 1.75 * k), b: 6.5 + 5 * k, grund: mix3(a.tief, a.kamm, 0.25 + 0.75 * z()), licht: z() < 0.1 + 2 * a.glanz ? a.silber : a.hell, nk: 0.7, bg: -0.3 }));
  }
  // Mondsträhnen: einzelne silberne Haare, wo das Licht aufliegt
  for (let i = 0; i < 46; i++) {
    const u = 0.03 + 0.95 * r(), v = -1.02 + 0.75 * r() ** 1.6, k = kamm * glatt(0.4, 0.68, u);
    lage(u + 0.09, false, (z) => {
      const [x, y] = h.haut(u, v), w = h.win(u) + Math.PI + (v < -0.8 ? 0.55 * k + 0.05 : -0.22) + (z() - 0.5) * 0.25, l = (50 + 44 * z()) * (1 + 0.8 * k);
      b.haar([[x, y, 2.4], [x + Math.cos(w) * l * 0.5, y + Math.sin(w) * l * 0.5, 4.4], [x + Math.cos(w - 0.22) * l, y + Math.sin(w - 0.22) * l, 0.6]], a.silber, a.silber, { deck: 0.62 + 0.38 * z(), nk: 0.5, glanz: 0.9 });
    });
  }
  // Brust, Kehle und Bauch
  for (let i = 0; i < 60; i++) {
    const u = 0.2 + 0.79 * r(), br = glatt(0.62, 0.8, u);
    lage(u - 0.04, true, (z) => bueschelchen(b, z, { ort: h.haut(u, 0.8 + 0.2 * z()), w: h.win(u) + Math.PI - 0.4 - 0.55 * br - 0.3 * z(), l: (22 + 22 * z()) * (1 + 1.25 * br * a.maehne), b: 6 + 2.5 * br, grund: mix3(a.tief, a.sattel, z()), licht: mix3(a.fell, a.hell, z()), nk: 0.55, bg: -0.25 }));
  }
  return S.sort((x, y) => x.u - y.u);
}

/** Rumpf mit Schulterblatt, Rinne dahinter, Rippen, Flanke und Kruppe. */
function rumpf(b: Fellblatt, g: Gerippe, h: Huelle, a: Wolfsart): void {
  const [mx, my] = h.haut(0.45, 0), c = Math.cos(g.o.neig), s = Math.sin(g.o.neig), H = (p: Gl[]): P2[] => glied(p.map(([u, v, r]) => [...h.haut(u, v), r] as Gl));
  b.form(h.rand(), {
    f: (x, y) => {
      const dx = x - mx, dy = y - my, X = dx * c + dy * s, Y = -dx * s + dy * c, n = fbm(X / 70, Y / 40, 3, 4) - 0.5;
      return mix3(mix3(a.fell, a.sattel, klemme(glatt(-10, -95, Y) * 0.9 + n * 0.8)), a.hell, 0.28 * glatt(0.1, 0.35, n) + 0.14 * glatt(40, 160, Y));
    }, rund: 86, win: 2.9 + g.o.neig,
  });
  b.wulst(H([[0.6, -0.7, 24], [0.655, 0, 44], [0.67, 0.6, 34]]), 0.42, 30, 0.1).wulst(H([[0.525, -0.55, 12], [0.545, 0.2, 16], [0.555, 0.75, 14]]), -0.7, 16, -0.26).wulst(H([[0.44, 0, 40], [0.5, 0.5, 44]]), 0.25, 34, 0.05);
  b.wulst(H([[0.27, 0, 16], [0.31, 0.6, 22], [0.34, 0.98, 18]]), -0.85, 18, -0.28).wulst(H([[0.1, -0.35, 34], [0.17, 0, 40]]), 0.5, 26, 0.1);
  for (const u of [0.385, 0.42, 0.455, 0.49, 0.525]) b.wulst(H([[u + 0.02, -0.1, 4], [u, 0.35, 6], [u - 0.03, 0.8, 4]]), -0.45, 7, -0.13);
}

export const maler = (a: Wolfsart) => (b: Fellblatt, g: Gerippe): void => {
  const r = zufall(5), h = huelle(g.rumpf), { o, bein } = g;
  hinterlauf(b, a, bein.hf, o.hfw, false, r);
  vorderlauf(b, a, bein.vf, o.vfw, false, r);
  rute(b, g, a, r);
  rumpf(b, g, h, a);
  const lagen = fell(b, g, h, a, r), lege = (wahl: (l: Lage) => boolean) => lagen.filter(wahl).forEach((l) => l.tun());
  lege((l) => l.tief && l.u <= 0.72);
  hinterlauf(b, a, bein.hn, o.hnw, true, zufall(45));
  lege((l) => !l.tief && l.u <= 0.72);
  vorderlauf(b, a, bein.vn, o.vnw, true, zufall(46));
  lege((l) => l.u > 0.72);
  kopf(b, g, a, zufall(47));
};
