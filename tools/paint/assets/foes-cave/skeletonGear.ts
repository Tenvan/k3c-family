// Was dem Skelett geblieben ist: schartiges Schwert, verrostete Schulterplatte, Gurt und Lumpen.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { zottel } from '../foes/shag';
import { stoff, type Farbe } from '../foes/tones';

const EISEN = hex('#949ea6');
const ROST = hex('#b0602f');
const ROST_D = hex('#5a3020');
const LUMPEN = hex('#5c4a44');
const LUMPEN_D = hex('#221c20');
const ROT = hex('#6d3036');
const MOOS: RGB[] = [hex('#33431f'), hex('#6a7f38'), hex('#a3ad58')];
/** Abstand von der Hand bis zur Klingenspitze. */
export const KLINGE = 470;

/** Rostiges Eisen; `alt` = Anteil des Rosts. */
const rostig = ([ox, oy]: P2, s: number, alt: number): Farbe => (x, y) => {
  const n = fbm((x - ox) / s + 40, (y - oy) / s + 40, 3, 15), k = klemme((n - 0.62 + alt * 0.36) * 4.5);
  return mix3(EISEN, mix3(ROST, ROST_D, klemme(fbm((x - ox) / (s * 0.5) + 9, (y - oy) / (s * 0.5) + 9, 2, 16) * 2.2 - 0.6)), k);
};

/** Schwert: Klinge mit Scharten, w = Winkel der Klinge (0 hängt, 90 vorn, 180 hoch). */
export function schwert(b: Fellblatt, hand: P2, w: number, lk = 1): void {
  const K = kreuz(hand, 180 - w), win = ((90 - w) * Math.PI) / 180, fest = rostig([0, 0], 34, 0.4);
  // Das Rostmuster hängt an der Klinge, nicht am Bild
  const c = Math.cos(((180 - w) * Math.PI) / 180), s = Math.sin(((180 - w) * Math.PI) / 180), f: Farbe = (x, y) => fest((x - hand[0]) * c + (y - hand[1]) * s, (-(x - hand[0]) * s + (y - hand[1]) * c) * 0.45);
  b.feinform(kurve(F([[-23, -44, 1], [-27, -150], [-28, -218, 1], [-15, -230, 1], [-28, -248, 1], [-30, -350], [-26, -412], [2, -KLINGE, 1], [27, -404], [30, -310, 1], [18, -298, 1], [29, -282, 1], [26, -130], [23, -44, 1]], K), true, 5), { f, rund: 11, lk, glanz: 1.2, ao: 0.45, aoR: 8, win }, 0.75);
  b.strich(G([[1, -50, 6], [0, -230, 6], [2, -390, 1.5]], K), hex('#2f2523'), { lk, a: 0.7 });
  b.strich(G([[-22, -60, 3.4], [-26, -215, 3.4]], K), hex('#dfe6ea'), { lk, glanz: 1.3, a: 0.85 }).strich(G([[-27, -252, 3.4], [-28, -350, 3.4], [-20, -420, 1.4]], K), hex('#dfe6ea'), { lk, glanz: 1.2, a: 0.8 });
  b.strich(G([[0, -30, 9], [0, 34, 9]], K), hex('#3b2a22'), { lk });
  b.feinform(glied(G([[-52, -50, 9], [-22, -40, 10], [20, -42, 10], [50, -30, 11]], K)), { f, rund: 9, lk, glanz: 0.7, ao: 0.5, aoR: 7, win: win + 1.57 });
  b.feinform(glied(G([[-3, 48, 13], [3, 49, 13]], K)), { f, rund: 10, lk, glanz: 0.7, ao: 0.4, aoR: 6 });
}

/** Schulterplatte aus zwei Lagen, oben bemoost. S = Kreuz der Schulter. */
export function schulterplatte(b: Fellblatt, S: Abb): void {
  const f = rostig(S(0, 0), 32, 0.55), r = zufall(23);
  b.feinform(kurve(F([[-54, -4], [-20, 8], [30, 6], [62, -14], [66, 22], [48, 56], [4, 62], [-38, 50], [-58, 26]], S)), { f, rund: 22, glanz: 0.5, ao: 0.55, aoR: 12, win: 0.2 }, 0.5);
  b.feinform(kurve(F([[-58, 14], [-54, -28], [-22, -56], [22, -56], [56, -30], [66, 6], [28, 22], [-18, 26]], S)), { f, rund: 32, glanz: 0.6, ao: 0.6, aoR: 9, win: 0.2 }, 0.5);
  b.strich(G([[-56, 12, 5], [-18, 23, 6], [28, 19, 6], [64, 4, 5]], S), hex('#a0785a'), { glanz: 0.8 });
  for (const [x, y] of [[-34, 6], [4, 12], [42, 4]]) b.feinform(glied(G([[x, y, 6], [x + 1, y, 6]], S)), { f: EISEN, rund: 5, glanz: 1, ao: 0.4, aoR: 4 });
  for (let i = 0; i < 26; i++) {
    const x = mix(-54, 34, r()), y = -52 + 0.012 * (x + 4) ** 2 + r() * 20, k = r();
    zottel(b, { ort: S(x, y), w: (r() - 0.5) * 60, l: 13 + r() * 20, b: 6, f: mix3(k < 0.5 ? MOOS[0] : MOOS[2], MOOS[1], r()) });
  }
}

/** Ein Streifen Stoff, der von a nach b breit angesetzt ist und nach unten ausfranst; `schwung` in Grad, Löcher bleiben als Scharten am Saum. */
export interface Fetzen { a: P2; b: P2; l: number; schwung: number; f: [RGB, RGB]; lk: number; seed: number; zacken: number }
export function fetzen(b: Fellblatt, o: Fetzen): void {
  const r = zufall(o.seed), w = (o.schwung * Math.PI) / 180, H = (u: number, v: number): P2 => {
    const l = o.l * v, bieg = w * (0.45 + 0.75 * v);
    return [mix(o.a[0], o.b[0], u) + Math.sin(bieg) * l, Math.min(-5, mix(o.a[1], o.b[1], u) + Math.cos(bieg) * l)];
  };
  const saum: [number, number, number?][] = [];
  for (let i = 0; i < o.zacken; i++) {
    const u = 1 - (i + 0.5) / o.zacken, tief = 0.74 + r() * 0.26;
    saum.push([...H(klemme(u + 0.3 / o.zacken), tief - 0.12), 1], [...H(u, tief), 1], [...H(klemme(u - 0.42 / o.zacken), 0.58 + r() * 0.14), 1]);
  }
  b.form(kurve([H(0, 0), H(0.5, -0.03), H(1, 0), H(1.02, 0.32), ...saum, H(-0.02, 0.3)], true, 5), { f: stoff(o.f[0], o.f[1], 34, o.seed, o.a), rund: 20, lk: o.lk, ao: 0.5, win: Math.PI / 2 - w });
  for (let i = 0; i < 3; i++) {
    const u = 0.2 + i * 0.3 + r() * 0.08;
    b.wulst(glied([[...H(u, 0.06), 4], [...H(u + 0.03, 0.4), 8], [...H(u, 0.72), 5]]), i % 2 ? 0.8 : -0.9, 9, i % 2 ? 0.14 : -0.24);
  }
}

/** Lumpen am Gurt: hinten eine Bahn, vorn zwei. P = Beckenkreuz. */
export function lumpenHinten(b: Fellblatt, P: Abb, schw: number): void {
  fetzen(b, { a: P(-64, -14), b: P(30, 0), l: 250, schwung: schw - 5, f: [mix3(LUMPEN, LUMPEN_D, 0.45), LUMPEN_D], lk: 0.6, seed: 41, zacken: 4 });
}
export function lumpenVorn(b: Fellblatt, P: Abb, schw: number): void {
  fetzen(b, { a: P(-56, 2), b: P(18, 12), l: 190, schwung: schw - 2, f: [LUMPEN, LUMPEN_D], lk: 0.95, seed: 43, zacken: 4 });
  fetzen(b, { a: P(-4, 6), b: P(64, -6), l: 236, schwung: schw + 3, f: [ROT, mix3(ROT, LUMPEN_D, 0.75)], lk: 1, seed: 47, zacken: 3 });
  b.form(glied(G([[-66, -6, 11], [-6, 10, 12], [70, -12, 11]], P)), { f: stoff(hex('#6a4a34'), hex('#2c1e18'), 24, 49, P(0, 0)), rund: 10, ao: 0.6, aoR: 9, win: 0.1 });
  b.feinform(kurve(F([[-4, -8], [30, -10], [33, 20], [-1, 23]], P)), { f: rostig(P(0, 0), 18, 0.5), rund: 9, glanz: 0.9, ao: 0.5, aoR: 6 });
  b.strich(G([[6, 0, 3], [24, -1, 3], [25, 13, 3]], P), hex('#241a18'));
}

/** Rest eines Umhangs, der am Nacken hängt. B = Brustkreuz. */
export function umhang(b: Fellblatt, B: Abb, schw: number): void {
  fetzen(b, { a: B(-122, -78), b: B(0, -128), l: 350, schwung: schw - 17, f: [mix3(ROT, LUMPEN, 0.3), mix3(ROT, LUMPEN_D, 0.8)], lk: 0.72, seed: 53, zacken: 5 });
}
/** Kragenfetzen über den Schlüsselbeinen. */
export function kragen(b: Fellblatt, B: Abb, schw: number): void {
  b.form(kurve(F([[-108, -96], [-70, -130], [0, -146], [66, -126], [88, -96, 1], [52, -92], [30, -62, 1], [0, -88], [-34, -58, 1], [-58, -84], [-96, -52 + schw * 0.3, 1]], B)), { f: stoff(ROT, mix3(ROT, LUMPEN_D, 0.75), 30, 57, B(0, 0)), rund: 17, ao: 0.55, aoR: 10, win: 0.2 });
  b.wulst(glied(G([[-80, -104, 5], [-10, -122, 7], [60, -108, 5]], B)), 0.8, 8, 0.12).wulst(glied(G([[-84, -84, 4], [-14, -102, 6], [50, -98, 4]], B)), -0.8, 7, -0.24);
}
