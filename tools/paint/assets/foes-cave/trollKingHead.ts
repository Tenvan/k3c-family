// Kopf des Troll-Königs: Hakennase, Hauer, geflochtener Bart und die Krone aus Tropfstein und Knochen. K = Kopfkreuz: x zur Nase, y nach unten.
import { glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb } from '../foes/rig';
import { zottel } from '../foes/shag';
import type { Waffenhaltung } from '../foes/skeleton';
import { knochen } from '../foes/tones';
import { zapfen } from './dripstone';
import { falte, haut, HAUT_H, matt, rauh, warzen } from './trollKingSkin';

const HOHL = hex('#120d12');
const HAAR = hex('#a9aea0');
const HAAR_D = hex('#3d4543');

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 74, v: -52, l: 26 }, { u: 152, v: -46, l: 13 }];

/** Kristall in der Kronenmitte. */
export const KRISTALL: [number, number] = [62, -186];

/** Zacken der Krone: Ort am Reif, Neigung, Länge, halbe Breite, Knochen (1) oder Tropfstein (0). */
const ZACKEN: [number, number, number, number, number, number][] = [
  [-132, -128, -24, 150, 30, 0], [132, -166, 22, 126, 24, 0], [-86, -158, -12, 118, 22, 1], [94, -186, 14, 104, 19, 1], [-36, -176, -5, 216, 36, 0], [30, -188, 6, 150, 24, 1],
];
function krone(b: Fellblatt, K: Abb, w: number): void {
  for (const [i, [x, y, n, l, d, kn]] of ZACKEN.entries()) zapfen(b, { fuss: K(x, y + 26), w: w + n, l, b: d, seed: 90 + i, tief: kn ? hex('#7c6a56') : hex('#3f4f50'), hell: kn ? hex('#efe2c2') : hex('#b9c7bb'), krumm: kn ? 0.16 : 0.05, ringe: kn ? 1 : 4 });
  // Reif aus gebundenen Knochen
  const kn = knochen(K(0, -140), 26), reif: Gl[] = [[-158, -84, 25], [-90, -124, 29], [10, -152, 30], [104, -152, 28], [168, -124, 22]];
  b.form(glied(G(reif, K)), { f: kn, rund: 22, ao: 0.7, aoR: 22, win: (w * Math.PI) / 180, glanz: 0.2 });
  b.strich(G(reif.map(([x, y, d]) => [x, y - d * 0.4, d * 0.2]), K), hex('#f6ecd0'));
  for (const [x, y] of [[-124, -106], [-46, -142], [118, -148]]) b.strich(G([[x - 9, y - 28, 6], [x, y, 8], [x + 7, y + 28, 6]], K), hex('#4a3024'), { ao: 0.4, aoR: 7 });
  // Goldene Fassung mit dem Kristall
  b.form(kurve(F([[26, -166], [62, -196], [98, -172], [90, -130], [60, -112], [32, -128]], K)), { f: hex('#b98a3e'), rund: 14, ao: 0.6, aoR: 10, glanz: 1.1 });
  b.feinform(kurve(F([[40, -166, 1], [62, -240, 1], [84, -168, 1], [62, -128, 1]], K)), { f: hex('#8f3a86'), rund: 9, ao: 0.4, aoR: 7, glanz: 1 }, 0.8);
}

function ohr(b: Fellblatt, K: Abb, zuck: number): void {
  const O = kreuz(K(-116, 4), zuck), A: Abb = (x, y) => O(x, y);
  b.form(kurve(F([[20, -40], [-60, -74], [-176, -96, 1], [-120, -20], [-50, 40], [14, 34]], A)), { f: haut(A(0, 0), 0, 21, 0.5), rund: 20, ao: 0.5 });
  b.wulst(glied(G([[-6, -10, 12], [-70, -34, 13], [-130, -70, 5]], A)), -1, 13, -0.36);
  b.strich(G([[-86, -8, 7], [-92, 16, 8], [-82, 30, 6]], A), hex('#d2a24a'), { glanz: 1.2 });
}

/** Unterkiefer mit Hauern und Bart; J dreht sich ums Kiefergelenk. */
function kiefer(b: Fellblatt, K: Abb, J: Abb, maul: number, weh: number): void {
  const r = zufall(31), o = J(60, 110), w = strecke(J(0, 0), J(100, 0));
  b.form(kurve(F([[-90, 62], [60, 66], [206, 56], [216, 96 + maul * 60], [90, 120 + maul * 70], [-80, 104]], K)), { f: hex('#2a0f1a'), rund: 18, ao: 0, lk: 0.5 });
  const kinn: Pt[] = [[-132, 26], [-116, 118], [-40, 184], [70, 204], [170, 184], [220, 128], [222, 80, 1], [168, 86], [90, 92], [0, 82], [-70, 52]];
  b.form(kurve(F(kinn, J)), { f: haut(o, w, 22, 0.15), rund: 46, ao: 0.55, win: w + 0.2, lk: 0.95 });
  rauh(b, o, w, 23);
  falte(b, G([[-20, 150, 5], [70, 168, 8], [160, 150, 4]], J), 0.8);
  matt(b);
  for (const [x, l, d, n] of [[206, 96, 19, 8], [146, 44, 15, 0], [44, 112, 24, -8], [-14, 40, 14, 0]]) b.form(kurve(F([[x - d, 98, 1], [x - d * 0.8 + n, 98 - l * 0.6], [x + n * 2, 98 - l, 1], [x + d * 0.8 + n, 98 - l * 0.45], [x + d, 100, 1]], J)), { f: knochen(J(x, 60), 24, hex('#efe5c6')), rund: 10, ao: 0.55, aoR: 9, glanz: 0.4 });
  // Bart: lose Strähnen, davor zwei Zöpfe mit Knochenringen
  for (let i = 0; i < 18; i++) {
    const t = (i + r()) / 18;
    zottel(b, { ort: J(mix(-110, 190, t), mix(120, 176, Math.sin(Math.PI * t))), w: mix(-16, 12, t) - weh + (r() - 0.5) * 22, l: 44 + 52 * r() * Math.sin(Math.PI * (0.1 + 0.8 * t)), b: 17, f: mix3(HAAR_D, HAAR, r()), lk: 0.8 + 0.2 * r(), bieg: -weh });
  }
  for (const [x, l, s] of [[96, 142, 32], [172, 116, 33]]) zopf(b, kreuz(J(x, 174), weh * 0.8 + w * 57.3 * 0.2), l, s, weh);
}

function zopf(b: Fellblatt, Z: Abb, l: number, seed: number, weh: number): void {
  const r = zufall(seed), x = (t: number) => Math.sin((weh * Math.PI) / 180) * l * 0.5 * t * t;
  for (let i = 0; i < 6; i++) {
    const t = i / 6, d = 27 * (1 - 0.42 * t), y = l * t;
    for (const s of i % 2 ? [-1, 1] : [1, -1]) b.form(glied(G([[x(t) + s * d * 0.7, y - 8, d * 0.5], [x(t) + s * d * 0.1, y + l * 0.12, d * 0.62], [x(t) - s * d * 0.3, y + l * 0.2, d * 0.36]], Z), 5), { f: mix3(HAAR_D, HAAR, 0.35 + 0.5 * r()), rund: 10, ao: 0.5, aoR: 7, win: 1.5 + s * 0.5 });
  }
  b.form(glied(G([[x(0.86) - 17, l * 0.86, 10], [x(0.86) + 17, l * 0.86, 10]], Z)), { f: hex('#e8dcc0'), rund: 9, ao: 0.6, aoR: 7 });
  for (let i = 0; i < 5; i++) zottel(b, { ort: Z(x(0.95) + (i - 2) * 6, l * 0.95), w: -weh + (i - 2) * 9, l: 48, b: 9, f: mix3(HAAR_D, HAAR, r()) });
}

/** Schädel mit Stirn, Wangen und Hakennase. */
function schaedel(b: Fellblatt, K: Abb, weh: number): void {
  const w = strecke(K(0, 0), K(100, 0)), o = K(0, 0), r = zufall(35);
  for (let i = 0; i < 16; i++) zottel(b, { ort: K(mix(-60, -150, i / 15), mix(-130, 60, i / 15)), w: mix(-100, -30, i / 15) - weh + (r() - 0.5) * 24, l: 90 + 80 * r(), b: 19, f: mix3(HAAR_D, HAAR, r() * 0.9), lk: 0.85, bieg: 30 - weh });
  b.form(kurve(F([[-158, 0], [-140, -104], [-70, -164], [30, -178], [116, -152], [170, -96], [190, -50], [166, -20], [180, 40], [200, 84], [150, 98], [70, 96], [-20, 104], [-100, 90]], K)), { f: haut(o, w, 24, 0.12), rund: 62, ao: 0.6, win: w + 0.7 });
  rauh(b, o, w, 25);
  b.wulst(glied(G([[-30, 36, 34], [40, 44, 34]], K)), 0.8, 26, 0.1);
  falte(b, G([[-10, -6, 4], [50, 6, 7], [110, 50, 4]], K), 0.8);
  falte(b, G([[-84, 20, 4], [-60, 60, 7], [-10, 92, 4]], K), 0.7);
  matt(b, 0.7);
}

function gesicht(b: Fellblatt, K: Abb): void {
  const w = strecke(K(0, 0), K(100, 0));
  b.feinform(kurve(F([[36, -72], [78, -84], [118, -66], [108, -34], [58, -30]], K)), { f: HOHL, rund: 12, ao: 0.4, lk: 0.4 }, 0.7);
  b.feinform(kurve(F([[136, -70], [168, -64], [172, -40], [142, -36]], K)), { f: HOHL, rund: 8, ao: 0.3, lk: 0.4 }, 0.7);
  // Brauenwulst mit buschigen Brauen
  b.form(kurve(F([[12, -84], [70, -116], [140, -108], [192, -76], [180, -58], [130, -74], [74, -72], [26, -56]], K)), { f: haut(K(80, -90), w, 26), rund: 20, ao: 0.75, aoR: 12, win: w + 0.2 });
  for (let i = 0; i < 12; i++) b.haar(G([[24 + i * 13, -84 - 10 * Math.sin(i * 0.3), 6], [30 + i * 13.5, -68 - 8 * Math.sin(i * 0.3), 5], [40 + i * 14, -54, 1]], K), HAAR_D, HAAR, { nk: 0.8 });
  // Nase: hängt als Haken über die Oberlippe
  b.form(kurve(F([[118, -58], [168, -62], [224, -22], [260, 38], [258, 88], [226, 104], [196, 78], [150, 58], [122, 16]], K)), { f: haut(K(190, 20), w, 27, 0.75), rund: 34, ao: 0.6, aoR: 14, win: w + 0.9 });
  rauh(b, K(190, 20), w, 28, 0.8);
  b.wulst(glied(G([[150, -34, 14], [206, 0, 16], [238, 48, 14]], K)), 0.8, 16, 0.16).wulst(glied(G([[166, 52, 16], [188, 58, 15]], K)), 0.9, 12, 0.08);
  matt(b, 0.66);
  b.feinform(kurve(F([[206, 84], [226, 78], [236, 92], [220, 100]], K)), { f: HOHL, rund: 5, ao: 0 }, 0.7);
  warzen(b, K, [[214, 6, 11], [176, 26, 8], [-70, -60, 10], [8, 62, 9]]);
  b.strich(G([[-34, -96, 4], [2, -62, 6], [10, -24, 3]], K), mix3(HAUT_H, hex('#b98a86'), 0.5));
}

/** Kreuz der Krone: auf dem Kopf, im Tod rollt sie herunter (h.krone 0..1). */
export function kronenkreuz(K: Abb, h: Waffenhaltung): { K: Abb; w: number } {
  const t = h.krone ?? 0;
  if (t <= 0) return { K, w: h.kw };
  const [x, y] = K(0, 0), u = Math.min(1, t * 1.6), w = h.kw + 118 * u + 60 * t, hupf = 90 * Math.abs(Math.sin(Math.PI * klemme((t - 0.62) / 0.38))) * (t > 0.62 ? 1 : 0), A = kreuz([x + 330 * t, Math.min(mix(y, 0, u * u), -250) - hupf], w);
  return { K: (a, c) => A(a * 1.2, c * 1.2), w };
}

export function kopf(b: Fellblatt, K: Abb, h: Waffenhaltung): void {
  const { maul, weh } = h, g = kreuz([-90, 40], maul * 21), J: Abb = (x, y) => K(...g(x + 90, y - 40));
  schaedel(b, K, weh);
  ohr(b, K, h.ohr);
  kiefer(b, K, J, maul, weh);
  gesicht(b, K);
  const reif = kronenkreuz(K, h);
  krone(b, reif.K, reif.w);
}
