// Kopf des Grubengeists: blasses, hohles Gesicht im Schrei, wehendes Haar, darüber der alte Grubenhelm. K: x zur Nase, y nach unten.
import { fbm, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import { helm, type Metall } from './miner';
import type { Pose } from './ghostPose';

export const BLASS = hex('#b4d2c8');
export const BLASS_D = hex('#4c7478');
export const LEER = hex('#071318');
const HAAR: [RGB, RGB] = [hex('#4f7a80'), hex('#dcf2e8')];
/** Derselbe Grubenhelm, aber als Erinnerung: kühl, kaum Rost. */
const HELM: Metall = { eisen: hex('#82b0b8'), rost: hex('#8a7674'), rostD: hex('#37505a'), blank: hex('#cff2f0'), holz: [hex('#8a7a66'), hex('#3a3a40')], helmrost: 0.2 };
export const AUGEN = [{ u: 46, v: -6, l: 13 }, { u: 100, v: -8, l: 7 }];

/** Strähne, die mit dem Zug nach hinten weht. */
function straehne(b: Fellblatt, K: Abb, o: Pose, [x, y]: [number, number], l: number, n: number, bart: boolean): void {
  const p: Gl[] = [], r = zufall(n * 13 + 5), k = r();
  for (let i = 0; i <= 4; i++) {
    const t = i / 4, w = o.zug * (bart ? 0.1 + t * 0.5 : 0.4 + t * 0.9) + 0.4 * o.wind * t * Math.sin(6.283 * (o.ph - t * 0.6 + n * 0.23));
    p.push([x - Math.sin(w) * l * t, y + Math.cos(w) * l * t, 11 * (1 - t) ** 0.8 + 1.2]);
  }
  const hell = mix3(HAAR[0], HAAR[1], bart ? 0.45 + 0.55 * k : 0.7 * k);
  b.bogenhaar(G(p, K), hell, mix3(hell, HAAR[0], 0.6), { nk: 0.85, lk: bart ? 1 : 0.8, fein: 0.35 });
}

export function kopf(b: Fellblatt, K: Abb, o: Pose): void {
  const m = o.maul * 46, haut = (x: number, y: number): RGB => {
    const [ox, oy] = K(0, 0);
    return mix3(BLASS, BLASS_D, klemme(fbm((x - ox) / 40 + 20, (y - oy) / 60 + 20, 3, 6) * 2 - 0.65));
  };
  for (let i = 0; i < 12; i++) straehne(b, K, o, [-104 + i * 9, -34], 190 + ((i * 37) % 70), i, false);
  // Hals im Schatten: ohne ihn schaute zwischen Bart und Kragen der Hintergrund durch
  b.form(glied(G([[-34, 0, 56], [-10, 62, 60], [-24, 136, 62]], K)), { f: mix3(BLASS_D, LEER, 0.5), rund: 40, lk: 0.7, ao: 0.4, win: 1.6 });
  const fein = (p: Pt[], f: RGB | typeof haut, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, win: 1.2 }, 0.75);
  // Das Gesicht zieht sich beim Schreien in die Länge
  fein([[-92, -52], [-40, -74], [50, -76], [106, -54], [112, -24], [124, 0], [146, 24, 1], [140, 36], [118, 40], [114, 78 + m * 0.6], [98, 126 + m], [66, 138 + m], [32, 108 + m * 0.8], [6, 62], [-40, 44], [-84, 30], [-98, 0]], haut, 42, 0.5);
  b.wulst(glied(G([[-30, 16, 12], [16, 20, 14], [50, 24, 10]], K)), 0.9, 12, 0.16).wulst(glied(G([[4, 40, 14], [34, 70, 12]], K)), -1, 13, -0.42).wulst(glied(G([[10, -36, 8], [48, -42, 11], [84, -32, 8]], K)), 1, 9, 0.18);
  fein([[10, -24], [30, -40], [66, -36], [80, -12], [72, 16], [48, 27], [20, 14]], LEER, 9, 0, 0.3);
  fein([[92, -32], [110, -28], [113, -2], [102, 15], [90, 0]], LEER, 7, 0, 0.3);
  // Aufgerissener Mund, oben schmal, unten breit
  fein([[66, 52], [88, 46], [106, 54], [108, 76 + m * 0.5], [98, 100 + m], [78, 104 + m], [62, 86 + m * 0.7], [58, 62]], LEER, 12, 0, 0.25);
  b.strich(G([[106, -30, 2], [116, 0, 4], [130, 22, 2]], K), hex('#f4fff6'), { a: 0.8 });
  b.strich(G([[58, 46, 2], [86, 39, 4], [106, 46, 2]], K), hex('#f4fff6'), { a: 0.6 });
  for (let i = 0; i < 9; i++) straehne(b, K, o, [-30 + i * 14, mix(44, 120, klemme(i / 5)) + m * klemme(i / 5)], 84 + ((i * 29) % 50), i + 20, true);
  helm(b, K, HELM, hex('#7d5a80'));
}
