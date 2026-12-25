// Kopf des Moorgeists: ertrunkenes, langes Gesicht unter einer Kapuze aus Torfmoos, darauf Wurzelgeweih und Rohrkolben. K: x zur Nase, y nach unten.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, type Abb } from '../foes/rig';
import type { Pose } from '../foes-mine/ghostPose';

export const HAUT = hex('#a9c4a6');
export const HAUT_D = hex('#41655a');
export const LEER = hex('#06120f');
export const MOOS = hex('#6c9c42');
export const MOOS_H = hex('#b4d062');
export const MOOS_D = hex('#1c3a28');
export const WURZEL = hex('#6e5136');
export const WURZEL_D = hex('#2a2018');
const ROHR = hex('#7a4a28');
export const AUGEN = [{ u: 44, v: -8, l: 13 }, { u: 98, v: -10, l: 8 }];

/** Moos: Polster aus vielen kurzen Tupfern, hell auf der Oberseite. */
export function moos(b: Fellblatt, r: () => number, ort: (u: number, v: number) => [number, number], n: number, l: number, lk = 1): void {
  for (let i = 0; i < n; i++) {
    const u = r(), v = r(), [x, y] = ort(u, v), w = r() * 6.283, k = klemme(1 - v) * 0.7 + r() * 0.3, L = l * (0.5 + r() * 0.7);
    b.haar([[x, y, l * 0.42], [x + Math.cos(w) * L * 0.7, y + Math.sin(w) * L * 0.5 + 4, l * 0.3], [x + Math.cos(w) * L, y + Math.sin(w) * L * 0.7 + 12, 1]], mix3(MOOS_D, MOOS, k), mix3(MOOS, MOOS_H, Math.min(1, k * k * 1.7 * r())), { nk: 0.75, lk: lk * (0.75 + 0.25 * k), deck: 0.95 });
  }
}

/** Verzweigtes Wurzelstück, spitz auslaufend. */
function geweih(b: Fellblatt, K: Abb, p: Gl[], zweige: [number, number, number, number][], lk: number): void {
  const f = (x: number, y: number): RGB => mix3(WURZEL, WURZEL_D, klemme(fbm(x / 16 + 20, y / 30 + 20, 3, 14) * 1.8 - 0.5));
  for (const [i, dx, dy, d] of zweige) {
    const [x, y] = p[i];
    b.haar(G([[x, y, d], [x + dx * 0.55, y + dy * 0.4, d * 0.7], [x + dx, y + dy, 1]], K), WURZEL, hex('#a58a62'), { lk });
  }
  b.form(glied(G(p, K)), { f, rund: 14, lk, ao: 0.4, win: 1.5 });
  b.haar(G(p.map(([x, y, d]) => [x + d * 0.3, y - d * 0.3, d * 0.28]), K), hex('#b79c70'), hex('#d8c494'), { nk: 0.4, lk, deck: 0.6 });
}

function rohrkolben(b: Fellblatt, K: Abb, o: Pose, x: number, w0: number, l: number, n: number): void {
  const w = w0 - o.zug * 0.16 + 0.05 * Math.sin(6.283 * (o.ph + n * 0.31)), q = (t: number, v = 0): [number, number] => [x + Math.sin(w * (0.6 + 0.6 * t)) * l * t + v, -120 - Math.cos(w * (0.6 + 0.6 * t)) * l * t];
  b.haar(G([[...q(0), 5], [...q(0.5), 5], [...q(1.12), 2]], K), hex('#6f8a44'), hex('#b8b36a'), { lk: 0.9 });
  b.form(glied(G([[...q(0.66), 13], [...q(0.95), 13]], K)), { f: ROHR, rund: 13, ao: 0.4, aoR: 7, win: 1.5 });
  b.haar(G([[...q(0.66, 4), 3], [...q(0.95, 4), 3]], K), hex('#b98050'), hex('#c89464'), { nk: 0.5, deck: 0.7 });
}

/** Algensträhne, nass und schwer: hängt stärker als Haar. */
function straehne(b: Fellblatt, K: Abb, o: Pose, [x, y]: [number, number], l: number, n: number, vorn: boolean): void {
  const p: Gl[] = [], k = zufall(n * 13 + 5)();
  for (let i = 0; i <= 4; i++) {
    const t = i / 4, w = o.zug * (vorn ? 0.05 + t * 0.4 : 0.3 + t * 0.7) - 0.05 + 0.3 * o.wind * t * Math.sin(6.283 * (o.ph - t * 0.6 + n * 0.23));
    p.push([x - Math.sin(w) * l * t, y + Math.cos(w) * l * t, (vorn ? 9 : 12) * (1 - t) ** 0.7 + 1.4]);
  }
  const c = mix3(hex('#2f5a3e'), hex('#8fb85c'), k);
  b.bogenhaar(G(p, K), mix3(c, MOOS_D, 0.35), c, { nk: 0.85, lk: vorn ? 1 : 0.8, fein: 0.3 });
}

function gesicht(b: Fellblatt, K: Abb, m: number): void {
  const [ox, oy] = K(0, 0), haut = (x: number, y: number): RGB => mix3(HAUT, HAUT_D, klemme(fbm((x - ox) / 34 + 20, (y - oy) / 54 + 20, 3, 6) * 2 - 0.65));
  const fein = (p: Pt[], f: RGB | typeof haut, rund: number, ao: number, lk = 1) => b.feinform(kurve(F(p, K)), { f, rund, ao, lk, win: 1.2 }, 0.75);
  // Das Kinn sinkt beim Schreien tief herab
  fein([[-70, -80], [40, -92], [102, -66], [112, -26], [122, 6], [138, 34, 1], [128, 46], [112, 48], [110, 84 + m * 0.6], [98, 140 + m], [66, 160 + m], [32, 122 + m * 0.8], [2, 70], [-44, 40], [-84, -10]], haut, 40, 0.5);
  b.wulst(glied(G([[-6, 14, 11], [26, 26, 13], [56, 26, 9]], K)), 0.9, 12, 0.16).wulst(glied(G([[10, 52, 13], [36, 92, 12]], K)), -1.1, 13, -0.42).wulst(glied(G([[12, -44, 8], [48, -48, 11], [92, -40, 7]], K)), 1, 9, 0.18);
  fein([[8, -26], [28, -44], [64, -40], [78, -14], [70, 18], [46, 30], [18, 16]], LEER, 9, 0, 0.3);
  fein([[88, -36], [108, -32], [111, -4], [100, 14], [87, 0]], LEER, 7, 0, 0.3);
  fein([[64, 62], [86, 54], [102, 64], [103, 90 + m * 0.5], [92, 118 + m], [74, 122 + m], [60, 98 + m * 0.7], [56, 74]], LEER, 12, 0, 0.25);
  b.strich(G([[104, -30, 2], [114, 4, 4], [126, 28, 2]], K), hex('#f0ffe8'), { a: 0.8 });
  // Fäden aus Schlamm im offenen Mund
  for (const x of [72, 90]) b.haar(G([[x, 60, 3], [x + 2, 92 + m * 0.5, 2], [x, 116 + m, 3]], K), hex('#3c6a4a'), hex('#5a8a5a'), { lk: 0.7 });
}

export function kopf(b: Fellblatt, K: Abb, o: Pose): void {
  const r = zufall(33), m = o.maul * 46;
  geweih(b, K, [[-6, -120, 13], [2, -178, 11], [38, -224, 8], [44, -276, 3]], [[1, -34, -46, 7], [2, 48, -20, 6], [2, -12, -58, 5]], 0.6);
  for (let i = 0; i < 11; i++) straehne(b, K, o, [-116 + i * 10, -44], 210 + ((i * 37) % 80), i, false);
  b.form(glied(G([[-34, 0, 56], [-14, 62, 58], [-26, 140, 62]], K)), { f: mix3(HAUT_D, LEER, 0.55), rund: 40, lk: 0.65, ao: 0.4, win: 1.6 });
  gesicht(b, K, m);
  rohrkolben(b, K, o, -84, -0.34, 128, 1);
  rohrkolben(b, K, o, -58, -0.06, 156, 2);
  rohrkolben(b, K, o, 4, 0.24, 118, 3);
  // Mooskapuze mit tropfendem Rand
  b.form(kurve(F([[104, -58], [78, -112], [18, -150], [-60, -150], [-118, -104], [-138, -30], [-126, 60], [-104, 118, 1], [-72, 70], [-40, 96, 1], [-26, 34], [-14, -14], [18, -54], [62, -60]], K)), { f: (x, y) => mix3(MOOS, MOOS_D, klemme(fbm(x / 24 + 30, y / 24 + 30, 3, 22) * 1.8 - 0.45)), rund: 44, ao: 0.6, win: 1.7 });
  moos(b, r, (u, v) => K(mix(-134, mix(90, -34, glatt(0.2, 0.9, v)), u), mix(-146 + 70 * Math.abs(u - 0.5) ** 1.5, 74, v)), 150, 22);
  geweih(b, K, [[-52, -128, 15], [-74, -186, 12], [-56, -240, 9], [-88, -300, 3]], [[1, -56, -34, 8], [2, 42, -46, 6], [2, -44, -20, 5]], 1);
  for (let i = 0; i < 9; i++) straehne(b, K, o, [-30 + i * 14, i < 3 ? 20 : -50 + i * 3], i < 3 ? 130 + i * 20 : 44 + ((i * 29) % 40), i + 20, true);
}
