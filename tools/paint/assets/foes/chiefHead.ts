// Kopf des Waldhäuptlings: verwitterter Elchschädel mit leeren Höhlen, darunter ein Bart aus Moos. K = Kopfkreuz: x zur Nase, y nach unten.
import { glied, hex, kurve, mix, mix3, zufall, type Pt } from '../../core';
import type { Fellblatt } from './fur';
import { geweih, MOOS_D, moos } from './chiefGear';
import { F, G, kreuz, type Abb } from './rig';
import { reihe, zottel } from './shag';
import { knochen, type Farbe } from './tones';

const HOHL = hex('#0b0709');

/** Unterkiefer mit Zähnen und dem langen Moosbart; J dreht sich um das Kiefergelenk. */
function kiefer(b: Fellblatt, K: Abb, J: Abb, maul: number, weh: number, kn: Farbe): void {
  b.form(kurve(F([[-60, 40], [120, 70], [300, 90], [290, 120 + maul * 90], [140, 150 + maul * 60], [-40, 110]], K)), { f: hex('#1c0a12'), rund: 18, ao: 0, lk: 0.5 });
  b.feinform(kurve(F([[-104, 40], [-96, 104], [-30, 158], [90, 182], [220, 186], [298, 168], [304, 146], [210, 146], [90, 136], [0, 104], [-44, 50]], J)), { f: kn, rund: 26, ao: 0.4, lk: 0.92, win: 0.2 }, 0.75);
  for (let i = 0; i < 6; i++) b.haar(G([[110 + i * 32, 148, 10], [112 + i * 32, 118 - (i === 4 ? 26 : 0), 1.5]], J), hex('#d9c9a6'));
  const lagen: [number, number, number, number][] = [[0.62, 150, 200, 71], [0.85, 110, 170, 72], [1, 80, 130, 73]];
  for (const [lk, l, zu, seed] of lagen) reihe(b, { n: 15, seed, ort: (t) => J(mix(-80, 280, t), mix(124, 176, Math.sin(Math.PI * t))), w: (t) => mix(-12, 8, t) - weh, streu: 20, l: [l * 0.8, zu * 0.8], b: 25, f: (_k, r) => moos(r, 0.45), lk, bieg: -weh });
}

/** Der Schädel selbst: langes Nasenbein, Augenhöhlen, Jochbogen, Risse. */
function schaedel(b: Fellblatt, K: Abb, kn: Farbe): void {
  const fein = (p: Pt[], f: Farbe | typeof HOHL, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, win: 0.35 }, 0.75);
  for (let i = 0; i < 7; i++) b.haar(G([[104 + i * 28, 84 + i * 3, 11], [106 + i * 28, 122 + i * 2 + (i === 5 ? 26 : 0), 2]], K), hex('#d9c9a6'));
  fein([[-150, 6], [-140, -76], [-74, -134], [20, -146], [96, -126], [150, -86], [222, -36], [292, 18], [334, 66], [336, 96, 1], [296, 112], [220, 104], [130, 98], [50, 104], [-30, 92], [-112, 66]], kn, 52, 0.55);
  // Jochbogen, Nasenrücken, Brauenwulst
  b.wulst(glied(G([[-90, 20, 20], [10, 28, 22], [110, 34, 18], [190, 60, 10]], K)), 0.8, 18, 0.14).wulst(glied(G([[130, -78, 14], [220, -16, 14], [306, 52, 10]], K)), 0.7, 14, 0.14).wulst(glied(G([[20, -92, 14], [88, -92, 17], [150, -58, 12]], K)), 0.95, 15, 0.2);
  fein([[34, -62, 1], [84, -78], [138, -58], [146, -26], [108, -6], [58, -14]], HOHL, 10, 0, 0.35);
  fein([[176, -40], [198, -30, 1], [196, -8], [176, -14]], HOHL, 7, 0, 0.35);
  fein([[236, 22], [286, 44], [316, 74, 1], [288, 84], [246, 60]], HOHL, 8, 0, 0.4);
  for (const p of [[[-60, -124, 6], [-40, -84, 5], [-66, -50, 4], [-48, -20, 1]], [[60, -138, 5], [44, -112, 4], [62, -96, 1]], [[196, 40, 4], [180, 66, 4], [196, 92, 1]]]) b.strich(G(p as [number, number, number][], K), hex('#3a2c28'), { lk: 0.7 });
}

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 96, v: -40, l: 24 }, { u: 186, v: -24, l: 12 }];

export function kopf(b: Fellblatt, K: Abb, maul: number, weh: number): void {
  const m = K(0, 0), kn = knochen(m, 34), g = kreuz([-70, 60], maul * 22), J: Abb = (x, y) => K(...g(x + 70, y - 60)), r = zufall(79);
  geweih(b, K, true, weh);
  // Mähne aus Moos hinter dem Schädel
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    zottel(b, { ort: K(mix(-20, -120, t) + r() * 40, mix(-130, 70, t)), w: mix(-120, -20, t) + (r() - 0.5) * 30, l: 130 + r() * 110, b: 27, f: r() < 0.3 ? MOOS_D : moos(r, 0.3), lk: 0.85, bieg: 40 - weh });
  }
  kiefer(b, K, J, maul, weh, kn);
  schaedel(b, K, kn);
  geweih(b, K, false, weh);
  // Moospolster auf der Stirn und am Rosenstock
  for (let i = 0; i < 20; i++) zottel(b, { ort: K(mix(-130, 60, r()), mix(-150, -108, r())), w: mix(-50, 10, r()), l: 40 + r() * 50, b: 17, f: mix3(moos(r, 0.55), kn(m[0], m[1]), 0.1) });
}
