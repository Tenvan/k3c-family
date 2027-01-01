// Kopf des Keilers in eigenen Einheiten: Ursprung Kopfansatz, x zur Schnauze, y nach unten. Keilform, Rüsselscheibe, gewaltige Hauer.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import { bueschel, type Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { KOPF, type Gerippe } from '../foes/wolfPose';

export const SCHWARTE = hex('#6b4630'), SCHWARTE_D = hex('#21140f'), SCHWARTE_H = hex('#b98a5a'), BORSTE = hex('#e6c894');
const RUESSEL = hex('#b87f70'), RUESSEL_D = hex('#5a3430'), HAUER = hex('#f4e8c6'), HAUER_D = hex('#a48450'), RACHEN = hex('#4a1020');
export const AUGEN = [{ u: 118, v: -42, l: 15 }];
type Zufall = () => number;

function ohr(b: Fellblatt, K: Abb, r: Zufall, [x0, y0]: [number, number], legt: number, fern: boolean): void {
  const w = -legt * 0.9 - 0.25, c = Math.cos(w), s = Math.sin(w), O: Abb = (x, y) => K(x0 + x * c - y * s, y0 + x * s + y * c), lk = fern ? 0.55 : 1;
  b.form(kurve(F([[-34, 16], [-42, -40], [-18, -96], [8, -124, 1], [26, -84], [36, -30], [30, 18]], O)), { f: fern ? SCHWARTE_D : mix3(SCHWARTE, SCHWARTE_D, 0.25), rund: 16, lk, ao: 0.4, aoR: 10 });
  if (fern) return;
  b.form(kurve(F([[-14, 8], [-18, -38], [6, -96, 1], [16, -44], [18, 8]], O)), { f: mix3(RUESSEL_D, SCHWARTE_D, 0.4), rund: 9, lk: 0.7, ao: 0.1, flach: -0.7 });
  for (let i = 0; i < 9; i++) b.haar(G([[-30 + i * 6, 10 - r() * 20, 4], [-26 + i * 5, -30 - r() * 20, 4], [-18 + i * 4, -62 - r() * 40, 0.6]], O), SCHWARTE, SCHWARTE_H, { nk: 0.7, deck: 0.9 });
}

/** Ein Hauer: dick in der Lefze, im Bogen nach vorn oben. */
function hauer(b: Fellblatt, K: Abb, x: number, g: number, lk: number): void {
  const p: Gl[] = [[x - 6, 52, 19 * g], [x + 34 * g, 40, 18 * g], [x + 62 * g, 2, 15 * g], [x + 58 * g, -52 * g, 10 * g], [x + 28 * g, -100 * g, 1.5]];
  b.feinform(glied(G(p, K)), { f: (X, Y) => mix3(HAUER, HAUER_D, klemme(fbm(X / 30, Y / 12, 2, 4) * 1.2 - 0.4)), rund: 14 * g, lk, ao: 0.55, aoR: 9, glanz: 0.6 }, 0.85);
  b.strich(G([[x + 42 * g, 36, 3], [x + 68 * g, 0, 3.4], [x + 63 * g, -50 * g, 2]], K), [1, 0.98, 0.9], { lk, glanz: 0.9, a: 0.8 });
}

/** Unterkiefer, klappt um das Gelenk hinten an der Wange. */
function kiefer(b: Fellblatt, K: Abb, auf: number, f: RGB): Abb {
  const w = auf * 0.5, c = Math.cos(w), s = Math.sin(w), U: Abb = (x, y) => K(40 + (x - 40) * c - (y - 30) * s, 30 + (x - 40) * s + (y - 30) * c);
  if (auf > 0.06) b.form(kurve([...F([[70, 34], [180, 34], [276, 22]], K), ...F([[262, 44], [170, 62], [70, 60]], U)]), { f: RACHEN, rund: 12, ao: 0, lk: 0.5 });
  b.form(kurve(F([[10, 30], [110, 46], [200, 44], [270, 34], [280, 48], [256, 66], [180, 84], [90, 102], [10, 110], [-40, 80]], U)), { f, rund: 28, ao: 0.4, lk: 0.85 });
  return U;
}

export function kopf(b: Fellblatt, g: Gerippe, r: Zufall): void {
  const K: Abb = (x, y) => g.kopf(x, y), { o } = g, m = K(0, 0), w = g.kopfW;
  const haut = (x: number, y: number): RGB => mix3(SCHWARTE, SCHWARTE_D, klemme(fbm((x - m[0]) / 40 + 20, (y - m[1]) / 30 + 20, 3, 6) * 1.7 - 0.45));
  ohr(b, K, r, [36, -96], o.ohr, true);
  const U = kiefer(b, K, klemme(o.kiefer), mix3(SCHWARTE, SCHWARTE_D, 0.35));
  hauer(b, K, 214, 0.72, 0.65);
  // Keil vom Nacken bis zur Rüsselscheibe, leicht eingesattelt
  b.form(kurve(F([[-90, -110], [0, -136], [70, -112], [128, -74], [196, -48], [262, -40], [300, -34], [304, 26], [262, 38], [190, 42], [110, 60], [40, 90], [-60, 100], [-110, 0]], K)), { f: haut, rund: 62, ao: 0.5, win: w + 0.2 });
  b.wulst(glied(G([[96, -62, 12], [150, -44, 9]], K)), 0.9, 12, 0.14).wulst(glied(G([[60, 20, 34], [100, 26, 24]], K)), 0.5, 24, 0.1).wulst(glied(G([[140, 8, 9], [210, 4, 8]], K)), -0.6, 11, -0.2);
  for (const x of [196, 216, 236]) b.wulst(glied(G([[x, -44, 5], [x + 8, -20, 6], [x + 4, 4, 4]], K)), -0.7, 7, -0.16);
  // Rüsselscheibe
  b.feinform(kurve(F([[286, -44], [306, -46], [320, -20], [320, 14], [306, 34], [288, 30], [280, -6]], K)), { f: (x, y) => mix3(RUESSEL, RUESSEL_D, klemme(fbm(x / 12, y / 12, 2, 3) * 1.4 - 0.4)), rund: 12, ao: 0.4, aoR: 8, glanz: 0.5 }, 0.7);
  for (const y of [-18, 8]) b.feinform(glied(G([[308, y, 7], [311, y + 5, 6]], K)), { f: hex('#1c0c0e'), rund: 4, ao: 0 }, 0.9);
  // Augenhöhle unter schwerer Braue
  b.feinform(kurve(F([[92, -48], [116, -60], [144, -46], [134, -32], [104, -32]], K)), { f: hex('#0c060a'), rund: 6, ao: 0.3, lk: 0.4 }, 0.8);
  borsten(b, K, r, w, o.kamm);
  hauer(b, U, 168, 1.12, 1);
  b.form(glied(G([[150, 62, 15], [184, 62, 18]], U)), { f: haut, rund: 13, ao: 0.4, aoR: 8 });
  ohr(b, K, r, [-6, -98], o.ohr, false);
}

/** Wangenbart und Stirnborsten. */
function borsten(b: Fellblatt, K: Abb, r: Zufall, w: number, kamm: number): void {
  for (let i = 0; i < 64; i++) {
    const t = 1 - i / 64, x = mix(-90, 128, 1 - t) + (r() - 0.5) * 20, y = mix(-96 + 0.4 * Math.max(0, x), 86 - 0.2 * Math.max(0, x), r()), k = r(), unten = klemme((y + 10) / 90);
    bueschel(b, r, { ort: K(x, y), w: Math.PI + w - 0.25 - 0.9 * unten, l: (38 + 34 * k) * KOPF, b: 8, grund: mix3(SCHWARTE_D, SCHWARTE, k), licht: k > 0.72 ? BORSTE : SCHWARTE_H, n: 2, nk: 0.45, deck: 0.9 });
  }
  const stirn: Pt[] = [[110, -84], [80, -106], [46, -122], [10, -134], [-30, -138], [-70, -132]];
  for (const [x, y] of stirn) for (let j = 0; j < 2; j++) bueschel(b, r, { ort: K(x - j * 14, y + 10), w: Math.PI + w + 0.45 + 0.5 * kamm + (r() - 0.5) * 0.3, l: 54 + 50 * kamm * r(), b: 8, grund: SCHWARTE_D, licht: BORSTE, n: 2, nk: 0.8 });
}
