// Goblin: dunkle Haut, darüber Stirnplatte und Nase aus Knochen, schwerer Unterkiefer mit zwei Hauern, lange Ohren.
import { glied, hex, kurve, mix, mix3, zufall, type Pt } from '../../core';
import type { Fellblatt } from './fur';
import { F, G, kreuz, strecke, type Abb } from './rig';
import { zottel } from './shag';
import { HAUT, HAUT_D, knochen, stoff, ZOTTEL, ZOTTEL_D, type Farbe } from './tones';

const HOHL = hex('#0c060e');

export function ohr(b: Fellblatt, K: Abb, fern: boolean, w: number, s = 1): void {
  const a = K(fern ? 26 : -58, fern ? -104 : -62), k = (fern ? 0.72 : 1) * s, lage = (strecke(K(0, 0), K(1, 0)) * 180) / Math.PI, C = kreuz(a, lage + w), Q: Abb = (x, y) => C(x * k, y * k);
  b.form(kurve(F([[40, -50], [-34, -122], [-128, -176], [-262, -206, 1], [-214, -128], [-166, -62], [-178, -44, 1], [-96, 12], [-16, 52], [42, 32]], Q)), { f: stoff(HAUT, HAUT_D, 40, 21, a), rund: 20, lk: fern ? 0.55 : 1, ao: 0.4, win: 0.5 });
  if (fern) return;
  b.form(kurve(F([[14, -26], [-52, -92], [-214, -180, 1], [-140, -74], [-56, -2]], Q)), { f: hex('#4a2742'), rund: 14, lk: 0.7, ao: 0, win: 0.5 });
  b.strich(G([[-118, -8, 6], [-112, 14, 7], [-98, 8, 6]], Q), hex('#c7964e'), { glanz: 1.2 });
}

/** Unterkiefer mit Bart; J dreht sich um das Kiefergelenk. */
function kiefer(b: Fellblatt, K: Abb, J: Abb, maul: number, haut: Farbe, kn: Farbe): void {
  const r = zufall(78);
  b.form(kurve(F([[-40, 52], [60, 50], [160, 44], [150, 70 + maul * 60], [60, 84 + maul * 50], [-40, 76]], K)), { f: hex('#1a0714'), rund: 14, ao: 0, lk: 0.5 });
  for (const [x, l] of [[60, 20], [88, 24], [142, 20]]) b.feinform(kurve(F([[x - 11, 50, 1], [x + 11, 50, 1], [x + 1, 50 + l, 1]], K)), { f: kn, rund: 6, ao: 0, lk: 0.8 });
  b.form(kurve(F([[-122, 18], [-126, 84], [-86, 142], [0, 172], [96, 170], [168, 142], [196, 100], [178, 74], [96, 86], [10, 92], [-56, 60], [-84, 20]], J)), { f: haut, rund: 40, ao: 0.4, win: 0.15 });
  b.wulst(glied(G([[-90, 60, 26], [-40, 108, 24], [40, 130, 20]], J)), 0.7, 20, 0.12);
  for (let n = 0; n < 9; n++) {
    const x = mix(-90, 130, n / 8);
    zottel(b, { ort: J(x, 150 + 16 * Math.sin(n) - Math.abs(x - 40) * 0.12), w: -14 + (r() - 0.5) * 34, l: 40 + r() * 46, b: 12, f: mix3(ZOTTEL_D, ZOTTEL, r() * 0.6) });
  }
}

/** Knochen des Gesichts: Backen, Nase, Stirnplatte mit Brauenwulst und Zacken, Augenhöhlen. */
function maske(b: Fellblatt, K: Abb, kn: Farbe): void {
  const fein = (p: Pt[], f: Farbe | typeof HOHL, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, win: 0.2 }, 0.75);
  fein([[-10, -6], [36, -14], [92, -8], [120, 16], [96, 42], [40, 48], [-16, 32]], kn, 22, 0.4, 0.95);
  fein([[112, -66], [146, -62], [154, -30], [168, -4], [184, 24, 1], [172, 40], [146, 50], [118, 38], [108, -10]], kn, 22, 0.4);
  fein([[148, 24], [164, 16], [170, 28], [154, 36]], HOHL, 6, 0);
  fein([[22, -56, 1], [70, -62], [108, -46], [112, -16], [84, 0], [44, -8]], HOHL, 10, 0, 0.4);
  fein([[126, -54], [158, -56, 1], [158, -24], [134, -16]], HOHL, 8, 0, 0.4);
  fein([[-120, -84], [-70, -146], [10, -168], [86, -154], [140, -116], [172, -66, 1], [140, -52], [104, -66], [50, -64], [0, -50, 1], [-50, -72]], kn, 34, 0.6);
  b.wulst(glied(G([[0, -66, 12], [60, -80, 15], [120, -78, 14], [160, -68, 8]], K)), 0.95, 13, 0.2).wulst(glied(G([[-60, -120, 8], [10, -124, 10], [80, -116, 8]], K)), -0.6, 11, -0.2);
  b.strich(G([[-30, -160, 5], [-14, -128, 4], [-36, -104, 3], [-26, -84, 1]], K), hex('#2c2026'), { lk: 0.7 }).strich(G([[70, -150, 4], [62, -128, 3], [78, -112, 1]], K), hex('#2c2026'), { lk: 0.7 });
  for (const [x, y, l] of [[-64, -140, 30], [-8, -164, 38], [48, -160, 32]]) fein([[x - 17, y + 8, 1], [x - 10, y - l * 0.5], [x - 12, y - l, 1], [x + 8, y - l * 0.4], [x + 18, y + 6, 1]], kn, 9, 0.3);
}

/** K = Kopfkreuz: x zur Nase, y nach unten, Ursprung hinter den Augen. */
export function kopf(b: Fellblatt, K: Abb, maul: number): void {
  const m = K(0, 0), r = zufall(77), haut = stoff(HAUT, HAUT_D, 56, 14, m), kn = knochen(m), g = kreuz([-78, 34], maul * 26), J: Abb = (x, y) => K(...g(x + 78, y - 34));
  // Nackenzotteln hinter dem Schädel
  for (let n = 0; n < 12; n++) {
    const t = n / 11, p = K(mix(-20, -146, t), mix(-140, 36, t ** 1.3)), z = K(mix(-70, -230, t) - r() * 20, mix(-196, 70, t) + r() * 30);
    b.haar([[...p, 20], [mix(p[0], z[0], 0.55), mix(p[1], z[1], 0.55) - 8, 13], [...z, 0.8]], mix3(ZOTTEL_D, ZOTTEL, r() * 0.6), undefined, { lk: 0.9 });
  }
  b.form(kurve(F([[-138, 24], [-150, -48], [-108, -122], [-24, -148], [66, -140], [126, -104], [150, -62], [138, -20], [150, 34], [120, 74], [40, 84], [-60, 96], [-120, 76]], K)), { f: haut, rund: 60, ao: 0.6, win: 0.3 });
  kiefer(b, K, J, maul, haut, kn);
  maske(b, K, kn);
  // Hauer: fern klein, nah groß
  b.feinform(glied(G([[178, 96, 17], [204, 58, 14], [206, 14, 8], [196, -16, 1.5]], J)), { f: kn, rund: 12, ao: 0.3, lk: 0.85, win: 1.4 });
  b.feinform(glied(G([[80, 114, 26], [112, 80, 23], [124, 32, 14], [106, -10, 1.5]], J)), { f: kn, rund: 17, ao: 0.55, glanz: 0.3, win: 1.4 });
  b.form(glied(G([[62, 120, 23], [96, 118, 21]], J)), { f: haut, rund: 14, ao: 0.3 });
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 80, v: -33, l: 19 }, { u: 144, v: -37, l: 14 }];
