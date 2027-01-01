// Krokodilkopf: lange, flache Schnauze voller Zähne, Augenhöcker, Nackenschilde. K = Kopfkreuz: x zur Nase, y nach unten.
import { glied, hex, kurve, mix, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, type Abb } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import { BAUCH, schuppen, zacke } from './crocodileSkin';
import { GOLD, gold, HOHL, LAPIS, ZAHN } from './tones';

/** Augen im Kopfkreuz. */
export const AUGEN = [{ u: 34, v: -66, l: 15 }];
const GELENK: P = [-40, 22];
type P = [number, number];

function zaehne(b: Fellblatt, A: Abb, n: number, y: number, h: number): void {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = mix(34, 252, t), g = 1 + 0.5 * Math.sin(i * 2.4) * (i % 2 ? 1 : 0.4);
    b.haar(G([[x - 1, y - 2 * Math.sign(h), 7.5], [x + 2, y + h * g, 1]], A), ZAHN, ZAHN, { fein: 0.8, nk: 0.7 });
  }
}

export function kopf(b: Fellblatt, K: Abb, maul: number): void {
  const g = kreuz(GELENK, 3 + maul * 24), J: Abb = (x, y) => K(...g(x - GELENK[0], y - GELENK[1])), f = schuppen(K(0, 0), 1), fein = (p: Pt[], A: Abb, o: { f: Farbe | typeof HOHL; rund: number; ao?: number; lk?: number }) => b.feinform(kurve(F(p, A)), { ao: 0.55, lk: 1, win: 0.1, ...o }, 0.75);
  // Unterkiefer, heller Kehlsack
  fein([[-88, 20], [-20, 30], [80, 36], [200, 34], [262, 30], [276, 44], [250, 62], [150, 74], [40, 86], [-50, 96], [-100, 74]], J, { f: BAUCH(K(0, 0)), rund: 20, lk: 0.9 });
  for (let i = 0; i < 5; i++) b.wulst(glied(G([[-60 + i * 44, 84 - i * 5, 4], [-48 + i * 44, 52 - i * 2, 4]], J)), -0.8, 8, -0.2);
  b.form(kurve([...F([[-40, 14], [100, 24], [256, 16]], K), ...F([[262, 38], [100, 44], [-30, 38]], J)]), { f: hex('#7a2630'), rund: 9, ao: 0, lk: 0.5 });
  zaehne(b, J, 9, 36, -20);
  zaehne(b, K, 9, 18, 24);
  // Oberkopf: flache Stirn, Augenhöcker, Schnauze mit Nasenhügel
  fein([[-120, -20], [-96, -62], [-30, -78], [0, -78], [22, -98], [58, -92], [74, -58], [120, -38], [190, -30], [232, -40], [266, -34], [284, -10], [272, 14], [236, 24], [170, 18], [110, 30], [50, 26], [-10, 46], [-90, 50], [-124, 20]], K, { f, rund: 32 });
  b.wulst(glied(G([[86, -42, 8], [150, -22, 11], [226, -22, 9]], K)), 0.8, 11, 0.2).wulst(glied(G([[-20, 12, 12], [50, 8, 10], [140, 4, 9], [240, 2, 7]], K)), 0.6, 11, 0.12).wulst(glied(G([[30, -24, 5], [90, -14, 7], [200, -8, 5]], K)), -0.8, 9, -0.22);
  for (let i = 0; i < 9; i++) b.form(glied(G([[88 + i * 19, -30 + Math.min(i, 5) * 2.2, 6], [93 + i * 19, -30 + Math.min(i, 5) * 2.2, 5]], K)), { f: hex('#8fae5c'), rund: 6, ao: 0.5, aoR: 5 });
  fein([[252, -30, 1], [268, -32], [274, -20], [258, -18]], K, { f: HOHL, rund: 5, lk: 0.5, ao: 0 });
  // Auge unter dem Höcker
  fein([[6, -70, 1], [32, -84], [64, -68, 1], [36, -52]], K, { f: HOHL, rund: 7, ao: 0, lk: 0.3 });
  b.haar(G([[2, -72, 5], [32, -94, 9], [68, -72, 5]] as Gl[], K), hex('#a8c070'), hex('#6e8a44'), { nk: 0.8 });
  // Nackenschilde und goldener Stirnreif
  for (let i = 0; i < 4; i++) zacke(b, K(-8 - i * 32, -76 + i * i * 4), K(-22 - i * 38, -106 + i * i * 5), 17, 1);
  b.form(glied(G([[-62, -84, 11], [-44, -30, 13], [-52, 40, 11], [-70, 84, 9]], K)), { f: gold(33, K(0, 0)), rund: 11, ao: 0.6, aoR: 9, glanz: 0.7, win: 1.6 });
  for (const [x, y] of [[-46, -36], [-46, 14]]) b.form(glied(G([[x, y - 4, 8], [x, y + 4, 8]], K)), { f: LAPIS, rund: 7, ao: 0.4, aoR: 5, glanz: 0.8 });
  b.haar(G([[-64, -80, 3], [-48, -30, 4]], K), hex('#ffe9a8'), GOLD, { nk: 0.5, glanz: 0.7 });
}
