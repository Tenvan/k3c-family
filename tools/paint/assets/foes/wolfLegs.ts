// Läufe des Wolfs: Schenkel, Sprunggelenk, lange flache Pfoten mit Krallen, Haarfahne an der Rückseite.
import { fbm, glatt, glied, hex, klemme, mix, mix3, type Gl, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import type { P2 } from './rig';
import { an, bueschelchen, entlang, kontur, richtungAn, zotten, type Wolfsart, type Zufall } from './wolfCoat';

const KRALLE = hex('#b9bccd');
const mal = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** Ballen hinten, drei Zehen mit Knöchel nebeneinander, helle Krallen. */
function pfote(b: Fellblatt, a: Wolfsart, [x, y0]: P2, w: number, nah: boolean): void {
  const g = nah ? 1.14 : 1.09, y = y0 - 3, lk = nah ? 1 : 0.55, c = Math.cos(w), s = Math.sin(w), Z = (p: Gl[]): Gl[] => p.map(([u, v, r]) => [x + (u * c - v * s) * g, y + (u * s + v * c) * g, r * g]);
  const hell = nah ? mix3(a.fell, a.hell, 0.2) : mix3(a.tief, a.fell, 0.18);
  b.form(glied(Z([[-3, -14, 13.5], [-9, 3, 13], [-9, 13, 9]])), { f: nah ? mix3(a.tief, a.fell, 0.4) : mal(a.tief, 0.8), rund: 10, lk: lk * 0.8, ao: 0.15, aoR: 6, win: 0.2 + w });
  for (const [dx, dy, l, k, dunkel] of [[11, -2, 4, 0.72, 0.4], [4, 0, 6, 0.88, 0.18], [-8, 2, 0, 1, 0]]) {
    b.form(glied(Z([[-13 + dx, -8 + dy, 9], [6 + dx, -5 + dy, 11.5], [24 + dx, 2 + dy, 11], [37 + dx + l, 11 + dy, 8.5], [46 + dx + l, 16 + dy, 5.5]])), { f: mix3(hell, a.tief, dunkel), rund: 8, lk: lk * k, ao: 0.5, aoR: 4, win: 0.35 + w });
    b.haar(Z([[45 + dx + l, 13 + dy, 5.5], [55 + dx + l, 15 + dy, 4.4], [66 + dx + l, 21 + dy, 0.8]]), nah ? KRALLE : mal(KRALLE, 0.35), undefined, { lk: lk * k, glanz: 0.6 });
  }
}

/** Grundton eines Laufs: nach unten heller, abgewandt dunkel. */
function ton(a: Wolfsart, oben: number, unten: number, nah: boolean, seed: number): (x: number, y: number) => RGB {
  return (x, y) => {
    const t = glatt(oben, unten, y), c = mix3(a.fell, a.tief, 0.05);
    return nah ? mix3(c, a.hell, 0.3 * t + 0.26 * glatt(0.45, 0.7, fbm(x / 34, y / 60, 2, seed))) : mix3(mal(c, 0.74), a.tief, 0.34);
  };
}

interface Fahne { n: number; von: number; bis: number; quer: (s: number) => number; dreh: number; l: (s: number) => number; b: number; nah: boolean; bg: number }
/** Haarfahne an der Rückseite. */
function fahne(b: Fellblatt, a: Wolfsart, k: P2[], r: Zufall, o: Fahne): void {
  for (let i = 0; i < o.n; i++) {
    const s = mix(o.von, o.bis, i / o.n);
    bueschelchen(b, r, { ort: an(k, s, o.quer(s)), w: richtungAn(k, s) + o.dreh + 0.32 * r(), l: o.l(s) * (0.8 + 0.5 * r()), b: o.b, grund: o.nah ? mix3(a.tief, a.sattel, r()) : a.tief, licht: o.nah ? a.hell : a.sattel, lk: o.nah ? 1 : 0.55, nk: 0.55, bg: o.bg });
  }
}

/** Kurzhaar am unteren Lauf. */
function kurzhaar(b: Fellblatt, a: Wolfsart, k: P2[], r: Zufall, von: number): void {
  for (let i = 0; i < 26; i++) {
    const s = von + 1.6 * r(), p = an(k, s, (r() - 0.45) * 24), w = richtungAn(k, s) + (r() - 0.5) * 0.24, l = 26 + 16 * r(), f = mix3(a.fell, r() < 0.4 ? a.tief : a.hell, r() * 0.85);
    b.haar([[p[0], p[1], 3], [p[0] + Math.cos(w) * l * 0.5, p[1] + Math.sin(w) * l * 0.5, 3.2], [p[0] + Math.cos(w) * l, p[1] + Math.sin(w) * l, 0.5]], f, f, { deck: 0.85, nk: 0.35 });
  }
}

export function hinterlauf(b: Fellblatt, a: Wolfsart, k: P2[], pw: number, nah: boolean, r: Zufall): void {
  const d = nah ? 1 : 0.6, m = nah ? 1 : 0.76, [ox, oy] = an(k, 0, 0), o = { f: ton(a, k[1][1] - 40, k[3][1], nah, 7), rund: 54, lk: nah ? 1 : 0.55, ao: nah ? 0.3 : 0.2, aoR: 26, win: (_x: number, y: number) => (y > k[2][1] - 20 ? 1.5 : 2.1) };
  const p: Gl[] = [[0, 96 * d, 100 * d], [0.38, 92 * d, 98 * d], [0.76, 68 * d * (nah ? 1 : 0.78), 74 * d], [1, 50 * m * (nah ? 1 : 0.66), 58 * m], [1.25, 39 * m * (nah ? 1 : 0.8), 50 * m], [1.5, 28 * m, 38 * m], [1.72, 17, 22], [1.88, 13, 17], [1.965, 12, 30], [2.03, 12, 31], [2.12, 13, 19], [2.35, 12.5, 13], [2.7, 11.5, 12], [2.94, 14, 13]];
  if (nah) b.einblenden(kontur(k, p), o, (x, y) => glatt(-60, 150, y - oy - (x - ox) * 0.35));
  else b.form(kontur(k, p), o);
  b.wulst(glied(entlang(k, [[0.4, 18, 40], [0.75, 16, 34], [0.98, 10, 18]])), 0.45, 28, 0.08).wulst(glied(entlang(k, [[0.5, -46, 12], [0.85, -30, 12], [1.2, -18, 9]])), -0.45, 13, -0.18);
  b.wulst(glied(entlang(k, [[1.15, 8, 13], [1.6, 5, 7]])), 0.5, 9, 0.1).wulst(glied(entlang(k, [[1.45, -14, 5], [1.9, -5, 4]])), -0.9, 5, -0.26);
  pfote(b, a, k[3], pw, nah);
  fahne(b, a, k, r, { n: 20, von: 1.5, bis: 0.05, quer: (s) => -(94 - 48 * s) * m * (0.7 + 0.3 * r()), dreh: 0.36, l: (s) => 74 - 26 * s, b: 8, nah, bg: 0.28 });
  const unten = richtungAn(k, 1.5), oben = richtungAn(k, 0.5) + 0.52, dreh = Math.atan2(Math.sin(unten - oben), Math.cos(unten - oben));
  const w = (s: number, v: number) => oben + dreh * glatt(0.35, 1.05, s + 0.18 * v) - 0.14 * v, l = (s: number, v: number) => (66 - 30 * s - 14 * klemme(v) * glatt(0.3, 0.8, s)) * (nah ? 1 : 0.86);
  if (nah) kurzhaar(b, a, k, r, 1.35);
  zotten(b, a, k, r, nah ? { n: 112, von: -0.05, bis: 1.62, breit: (s) => 92 - 45 * s, w, l, nah } : { n: 54, von: -0.05, bis: 1.42, breit: (s) => 62 - 28 * s, w, l, nah, deck: 0.95 });
}

export function vorderlauf(b: Fellblatt, a: Wolfsart, k: P2[], pw: number, nah: boolean, r: Zufall): void {
  const o = { f: ton(a, k[2][1] - 30, k[4][1], nah, 9), rund: 38, lk: nah ? 1 : 0.55, ao: nah ? 0.34 : 0.2, aoR: 22, win: 1.45 };
  const p: Gl[] = [[0.35, 54, 54], [0.85, 52, 70], [1.3, 52, 66], [1.7, 42, 50], [1.92, 34, 44], [2.05, 31, 36], [2.35, 26, 24], [2.7, 17, 16], [2.94, 17.5, 17], [3.04, 17, 19], [3.2, 14, 15], [3.55, 12.5, 13], [3.86, 14, 13]];
  if (nah) b.einblenden(kontur(k, p), o, (_x, y) => glatt(40, 210, y - k[0][1]));
  else b.form(kontur(k, p), o);
  b.wulst(glied(entlang(k, [[0.4, 10, 26], [0.95, 10, 30], [1.4, 14, 24]])), 0.5, 20, 0.1).wulst(glied(entlang(k, [[1.05, -44, 10], [1.6, -34, 10], [1.95, -22, 8]])), -0.55, 11, -0.2);
  b.wulst(glied(entlang(k, [[2.05, 11, 12], [2.5, 8, 8]])), 0.55, 8, 0.12).wulst(glied(entlang(k, [[2.1, -12, 5], [2.75, -6, 4]])), -0.6, 5, -0.18);
  pfote(b, a, k[4], pw, nah);
  fahne(b, a, k, r, { n: 11, von: 2.6, bis: 1.65, quer: (s) => -30 + 16 * (s - 1.7), dreh: 0.22, l: (s) => 38 * (1.3 - (s - 1.65) * 0.75), b: 5, nah, bg: 0.15 });
  if (!nah) return;
  kurzhaar(b, a, k, r, 1.95);
  zotten(b, a, k, r, { n: 50, von: 0.27, bis: 2.02, breit: (s) => (s > 1.4 ? 36 : 49), w: (s) => Math.PI / 2 + 0.6 - 0.4 * glatt(1.2, 1.9, s), l: (s) => 60 - 14 * s, nah, deck: 0.86 });
}
