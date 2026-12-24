// Kopf des Wolfs in eigenen Einheiten: Ursprung Kopfansatz, x zur Nase, y nach unten. Der Kiefer klappt um (66, 34), die Ohren legen sich um ihren Ansatz.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt, Haar } from './fur';
import type { Abb, P2 } from './rig';
import { bueschelchen, type Wolfsart, type Zufall } from './wolfCoat';
import { KOPF, type Gerippe } from './wolfPose';

const NASE = hex('#101018');
const RACHEN = hex('#5c1a40');
const ZAHN = hex('#f2eee6');
const DUNKEL = hex('#07050b');

/** Malhilfe in Kopfeinheiten; `u` ist der Unterkiefer. */
class Kopf {
  readonly auf: number;
  readonly zahn: number;
  constructor(readonly b: Fellblatt, readonly g: Gerippe, readonly a: Wolfsart, readonly r: Zufall) {
    this.auf = klemme(g.o.kiefer);
    this.zahn = glatt(0.05, 0.3, this.auf) * g.o.zaehne;
  }
  k: Abb = (x, y) => this.g.kopf(x, y);
  u: Abb = (x, y) => {
    const w = this.auf * 0.66, c = Math.cos(w), s = Math.sin(w), dx = x - 66, dy = y - 34;
    return this.k(66 + dx * c - dy * s, 34 + dx * s + dy * c);
  };
  /** Weltpunkt zurück in Kopfeinheiten. */
  innen = (x: number, y: number): P2 => {
    const c = Math.cos(this.g.kopfW), s = Math.sin(this.g.kopfW), dx = (x - this.g.hals[0]) / KOPF, dy = (y - this.g.hals[1]) / KOPF;
    return [dx * c + dy * s, -dx * s + dy * c];
  };
  form(p: Pt[], o: Form, m = this.k): void { this.b.feinform(kurve(p.map(([x, y, e]) => [...m(x, y), e] as Pt)), o, 0.5); }
  glied = (p: Gl[], m = this.k): P2[] => glied(p.map(([x, y, w]) => [...m(x, y), w * KOPF] as Gl));
  haar(p: Gl[], f: RGB, o: Haar = {}, m = this.k): void { this.b.bogenhaar(p.map(([x, y, w]) => [...m(x, y), w * KOPF * 1.25] as Gl), f, f, { nk: 0.5, fein: 0.4, ...o }); }
  /** Lefze: Unterkante des Oberkiefers. */
  lefze = (x: number): number => {
    const t = klemme((x - 104) / 110);
    return 43 - 31 * t ** 0.82 - 5 * klemme(this.auf * 1.6) * mix(0.2, 1, this.g.o.zaehne) * glatt(0, 0.35, t);
  };
}

function ohr(k: Kopf, [x0, y0]: P2, gross: number, fern: boolean): void {
  const { a, r } = k, w = -k.g.o.ohr * 0.95, c = Math.cos(w), s = Math.sin(w), O: Abb = (x, y) => k.k(x0 + (x * c - y * s) * gross, y0 + (x * s + y * c) * gross), win = k.g.kopfW - 1.5 + w;
  const kerbe: Pt[] = a.narben && !fern ? [[23, -66, 1], [8, -52, 1], [30, -44, 1]] : [[23, -66]];
  k.form([[-36, 18], [-33, -30], [-12, -78], [6, -104, 1], ...kerbe, [35, -22], [32, 18]], { f: fern ? mix3(a.tief, a.fell, 0.22) : mix3(a.fell, a.sattel, 0.35), rund: 15, lk: fern ? 0.55 : 1, ao: fern ? 0 : 0.35, aoR: 10, win }, O);
  if (fern) return;
  k.form([[-15, 8], [-12, -32], [5, -80, 1], [16, -40], [22, 6]], { f: mix3(a.tief, hex('#6a3f6c'), 0.5), rund: 9, flach: -0.8, ao: 0.1, aoR: 5, lk: 0.6, win }, O);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    k.haar([[-18 + 38 * t, 12, 3], [-13 + 30 * t, -16 - 12 * r(), 3], [-7 + 20 * t + 4 * r(), -38 - 26 * r(), 0.5]], mix3(a.fell, a.maske, r()), { deck: 0.95 }, O);
  }
}

/** Rachen, Zunge, Unterkiefer und seine Zähne. */
function kiefer(k: Kopf): void {
  const { a, auf, zahn, r, b } = k, w = k.g.kopfW, auf2 = klemme(auf * 1.5);
  if (auf > 0.03) {
    const mitte = (x: number): Pt => {
      const o = k.k(x, k.lefze(x) - 4), u = k.u(x, 34 - 0.155 * (x - 70));
      return [(o[0] + u[0]) / 2, (o[1] + u[1]) / 2];
    };
    const tief = mix(196, 141, auf2), halb = mix(tief, 200, 0.35);
    b.form(kurve([[...k.k(88, 34), 1], k.k(150, 16), [...k.k(203, k.lefze(203) - 5), 1], mitte(halb), mitte(tief), k.u(halb, 24), [...k.u(200, 18), 1], k.u(150, 32)]), { f: (x, y) => mix3(RACHEN, hex('#1a0814'), glatt(150, 108, k.innen(x, y)[0])), rund: 12, lk: 0.5, ao: 0, flach: 0.4 });
    k.haar([[98, 38, 7], [134, 27, 8.5], [166, 19 - 5 * auf, 6.5], [184, 19 - 6 * auf, 3]], hex('#c04c7c'), { nk: 0.9, lk: 0.75 }, k.u);
  }
  k.form([[30, 38], [84, 35], [130, 30], [170, 23], [196, 16], [208, 16], [212, 21], [205, 30], [186, 36], [148, 45], [102, 59], [58, 75], [22, 68]], { f: (x, y) => mix3(mix3(a.fell, a.maske, 0.3), a.tief, 0.3 * fbm(x / 20, y / 20, 2, 3)), rund: 13, ao: 0.28, aoR: 8, lk: 0.82, win: w + auf * 0.66 - 0.15 }, k.u);
  if (zahn > 0) for (const [x, h, br] of [[191, 28, 5.5], [178, 9, 3.4], [163, 10, 3.8], [146, 11, 4]]) {
    const y = 38 - 0.155 * (x - 70);
    k.haar([[x, y, br], [x + 1, y - h * zahn * 0.6, br * 0.72], [x + 3, y - h * zahn, 0.5]], ZAHN, { nk: 1, lk: 0.95, fein: 1 }, k.u);
  }
  for (let i = 0; i < 26; i++) {
    const x = 56 + 146 * r(), t = (x - 56) / 146, y = 70 - 40 * t - 13 * r(), l = 26 - 13 * t;
    k.haar([[x, y, 2.6], [x - l * 0.5, y + 2 + l * 0.1, 2.7], [x - l, y + 4 + l * 0.3 * r(), 0.5]], mix3(a.tief, a.maske, 0.15 + r() * 0.75), { deck: 0.85, lk: 0.9 }, k.u);
  }
}

/** Schädel und Fang: Stirn und Nasenrücken dunkel, Wange und Lefze hell. */
function schaedel(k: Kopf): void {
  const { a, b, zahn, r } = k, w = k.g.kopfW, L = (x: number): Pt => [x, k.lefze(x)];
  k.form([[-50, -34], [-18, -62], [30, -73], [70, -67], [96, -52], [115, -38], [142, -30], [174, -24], [202, -19], [220, -15], [229, -8], [229, 1], [221, 8], L(206), L(186), L(160), L(132), [106, 45], [74, 68], [24, 78], [-32, 66]], {
    f: (x, y) => {
      const [X, Y] = k.innen(x, y), n = fbm(X / 24, Y / 14, 3, 4) - 0.5, oben = glatt(3, -19, Y + n * 22 + 0.1 * (X - 100));
      return mix3(mix3(mix3(a.maske, a.fell, klemme(0.32 + n)), a.sattel, klemme(oben * 0.9)), a.tief, 0.35 * glatt(204, 226, X));
    }, rund: 24, ao: 0.32, aoR: 14, win: w + 0.14,
  });
  b.wulst(k.glied([[62, -52, 8], [92, -41, 8], [116, -29, 5]]), 0.85, 7, 0.1).wulst(k.glied([[118, -30, 5], [168, -19, 4], [214, -10, 4]]), 0.5, 5, 0.08).wulst(k.glied([[86, -18, 8], [112, -10, 6], [150, -4, 4]]), -0.6, 7, -0.24);
  b.wulst(k.glied([[34, 22, 26], [76, 30, 20]]), 0.6, 14, 0.12).wulst(k.glied([[98, 38, 6], [88, 18, 7], [74, 0, 7]]), -0.55, 9, -0.22);
  for (let i = 0; i < 70; i++) {
    const x = -20 + 238 * r(), y0 = x > 112 ? -33 + (x - 112) * 0.17 : -64 + klemme((x - 40) / 72) * 30, y1 = x > 106 ? k.lefze(x) - 2 : 38, y = y0 + 3 + (y1 - y0 - 6) * r(), l = (x < 80 ? 28 : 21 - (x - 80) * 0.07) * (0.7 + 0.6 * r()), v = 0.1 + 0.4 * klemme((y + 10) / 50);
    k.haar([[x, y, 2.2], [x - l * 0.5, y + l * v * 0.4, 2.3], [x - l, y + l * v, 0.5]], mix3(mix3(a.sattel, a.maske, glatt(-20, 5, y + 0.08 * (x - 100))), r() < 0.5 ? a.tief : a.hell, 0.5 * r()), { deck: 0.75, nk: 0.3 });
  }
  k.haar([[100, 46, 2.6], [132, k.lefze(132) + 1, 2.8], [168, k.lefze(168) + 1, 2.4], [212, k.lefze(212) + 1, 1.4]], mix3(a.tief, NASE, 0.5), { deck: 0.55 + 0.25 * zahn, nk: 0.35 });
  if (zahn > 0) for (const [x, h, br] of [[197, 33, 6.2], [183, 9, 3.4], [168, 11, 4], [151, 12, 4.2]]) {
    const y = k.lefze(x) - 1;
    k.haar([[x, y, br], [x, y + h * zahn * 0.55, br * 0.78], [x - (h > 20 ? 5 : 0), y + h * zahn, 0.5]], ZAHN, { nk: 1, fein: 1 });
  }
  k.form([[214, -13], [222, -18], [231, -15], [236, -7], [233, 0], [225, 2], [217, -3]], { f: NASE, rund: 6, ao: 0.2, aoR: 4, glanz: 1, win: w });
}

/** Augenhöhle, Braue, Backenbart und Stirnhaar. */
function gesicht(k: Kopf): void {
  const { a, b, r } = k, w = k.g.kopfW;
  k.form([[66, -36], [84, -43], [108, -31], [120, -17, 1], [98, -14], [76, -20]], { f: DUNKEL, rund: 6, ao: 0.45, aoR: 9, lk: 0.5, flach: 0.4, win: w + 0.4 });
  k.haar([[54, -46, 6], [84, -48, 7.5], [112, -33, 6], [126, -22, 1]], mix3(a.fell, a.sattel, 0.5), { nk: 0.85 });
  k.haar([[60, -50, 2.6], [86, -52, 3], [110, -39, 0.8]], a.hell, { deck: 0.8, nk: 0.7 });
  for (let i = 0; i < 46; i++) {
    const t = 1 - i / 46, x = 84 - 128 * t + (r() - 0.5) * 18, y = -34 + 104 * r() * (0.7 + 0.3 * t), z = r(), v = Math.PI - 0.32 - 0.55 * klemme((y + 20) / 90) - 0.3 * r();
    bueschelchen(b, r, { ort: k.k(x, y), w: v + w, l: (38 + 40 * z + 26 * t) * KOPF * (1 + 0.4 * (a.maehne - 1)), b: 6.5, grund: mix3(a.sattel, a.fell, z), licht: r() < a.glanz * 1.8 ? a.silber : mix3(a.hell, a.maske, z), nk: 0.5, bg: -0.3 });
  }
  for (let i = 0; i < 14; i++) {
    const z = r();
    bueschelchen(b, r, { ort: k.k(60 - (110 * i) / 14, -60 + 6 * r()), w: Math.PI + 0.1 + w + 0.2 * z, l: 26 + 26 * r(), b: 4.5, grund: mix3(a.tief, a.sattel, z), licht: z < 0.3 ? a.silber : a.hell, nk: 0.65, bg: -0.25 });
  }
}

export function kopf(b: Fellblatt, g: Gerippe, a: Wolfsart, r: Zufall): void {
  const k = new Kopf(b, g, a, r);
  ohr(k, [46, -52], 0.9, true);
  kiefer(k);
  schaedel(k);
  gesicht(k);
  ohr(k, [14, -55], 1, false);
}
