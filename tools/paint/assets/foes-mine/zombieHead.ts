// Kopf des Zombies, halb zum Betrachter gedreht: eingefallenes Gesicht, hängender Kiefer, strähniger Bart, darüber der Grubenhelm. K: x zur Nase, y nach unten.
import { glied, hex, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { ALT, helm } from './miner';
import { DUNKEL, faul } from './zombieLimbs';

const ZAHN = hex('#d8cb9c');
const RACHEN = hex('#34101a');
const HAAR: [RGB, RGB] = [hex('#8b8270'), hex('#ddd3b2')];
/** So weit fällt der Kiefer bei `maul` = 1, in Grad. */
const KLAPP = 26;
const DREHPUNKT: [number, number] = [-30, 34];

/** Augen in den Höhlen: nah und fern. */
export const AUGEN = [{ u: 50, v: -8, l: 14 }, { u: 103, v: -9, l: 7 }];

/** Unterkiefer mit Zähnen und Bart; J dreht sich um das Kiefergelenk. */
function kiefer(b: Fellblatt, J: Abb, f: Farbe): void {
  const r = zufall(83);
  b.feinform(kurve(F([[-52, 20], [-20, 26], [6, 62], [44, 76], [92, 74], [116, 64], [126, 80], [118, 108], [84, 122], [34, 118], [-14, 96], [-44, 62]], J)), { f, rund: 22, ao: 0.5, win: 0.3 }, 0.7);
  for (const [i, x] of [36, 54, 72, 100].entries()) b.haar(G([[x, 78, 7], [x + 2, 54 + (i % 2) * 6, 4]], J), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
  for (let i = 0; i < 17; i++) {
    const x = -34 + i * 9.4, k = r(), l = 20 + r() * 40 - Math.abs(x - 50) * 0.16;
    b.bogenhaar(G([[x, 88 + 12 * Math.sin(i), 8], [x - 5 + k * 8, 100 + l * 0.6, 6], [x - 12 + k * 16, 104 + l, 0.8]], J), mix3(HAAR[0], DUNKEL, 0.35 * r()), mix3(HAAR[0], HAAR[1], k), { nk: 0.8, fein: 0.4 });
  }
}

/** Schädel mit Wange, Braue, Nase und Augenhöhlen. */
function gesicht(b: Fellblatt, K: Abb, f: Farbe): void {
  const fein = (p: Pt[], farbe: Farbe | RGB, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f: farbe, rund, ao, lk, win: 0.6 }, 0.8), W = (p: Gl[]) => glied(G(p, K));
  for (const [i, x] of [40, 58, 76, 92].entries()) if (i !== 1) b.haar(G([[x, 42, 7.5], [x + 1, 66 - (i % 2) * 5, 4.5]], K), ZAHN, ZAHN, { fein: 0.8, nk: 0.8 });
  fein([[-98, -50], [-60, -76], [40, -80], [104, -58], [112, -28], [122, -4], [142, 22, 1], [138, 34], [118, 36], [116, 54], [82, 58], [38, 54], [16, 34], [-16, 40], [-42, 48], [-84, 34], [-104, -8]], f, 44, 0.6);
  // Hohle Wange, Jochbein, Braue
  b.wulst(W([[-6, 32, 14], [26, 44, 11]]), -1, 13, -0.34).wulst(W([[-40, 14, 9], [10, 14, 12], [56, 18, 11], [86, 30, 7]]), 1, 10, 0.2).wulst(W([[8, -34, 9], [48, -42, 12], [84, -32, 9], [114, -34, 6]]), 1, 10, 0.2);
  fein([[14, -20], [30, -32, 1], [62, -30], [78, -16], [72, 6], [50, 14], [24, 8], [12, -4]], DUNKEL, 9, 0, 0.3);
  fein([[92, -28, 1], [110, -26], [113, -10], [108, 6], [96, 4], [90, -10]], DUNKEL, 7, 0, 0.3);
  // Nase: der Flügel ist weggefault
  fein([[98, 14, 1], [114, 10], [126, 26], [112, 33, 1], [100, 28]], RACHEN, 5, 0, 0.5);
  b.strich(G([[104, -30, 2], [114, -6, 4], [134, 18, 2.5]], K), hex('#dfe2bc'), { a: 0.75, glanz: 0.3 });
  b.strich(G([[26, 20, 2], [54, 25, 4], [82, 36, 1.5]], K), hex('#dfe2bc'), { a: 0.6 });
  // Klaffende Wunde an der Schläfe, Adern
  fein([[-64, -34, 1], [-42, -28], [-30, -10, 1], [-46, -2], [-66, -14]], RACHEN, 7, 0, 0.7);
  for (const p of [[[-24, -30, 2.4], [-10, -14, 2.2], [-18, 6, 1.6], [-4, 18, 0.8]], [[-70, 6, 2.2], [-56, 18, 2], [-60, 34, 0.8]]] as Gl[][]) b.strich(G(p, K), hex('#59465a'), { a: 0.7 });
}

export function kopf(b: Fellblatt, K: Abb, maul: number): void {
  const f = faul(K(0, 0), 40), g = kreuz(DREHPUNKT, maul * KLAPP), J: Abb = (x, y) => K(...g(x - DREHPUNKT[0], y - DREHPUNKT[1])), r = zufall(85);
  // Haarsträhnen im Nacken, Rachen zwischen den Kiefern
  for (let i = 0; i < 11; i++) {
    const x = -104 + i * 7, l = 46 + r() * 60, k = r();
    b.bogenhaar(G([[x, -36, 9], [x - 10, -30 + l * 0.6, 7], [x - 16 + k * 20, -26 + l * 1.3, 0.8]], K), mix3(HAAR[0], DUNKEL, 0.5), mix3(HAAR[0], HAAR[1], k * 0.8), { nk: 0.8, lk: 0.85 });
  }
  b.form(kurve([...F([[-20, 28], [40, 44], [112, 44]], K), ...F([[110, 78], [44, 82], [-10, 52]], J)]), { f: RACHEN, rund: 10, ao: 0, lk: 0.45 });
  kiefer(b, J, f);
  gesicht(b, K, f);
  helm(b, K, ALT, hex('#4a3a40'));
}
