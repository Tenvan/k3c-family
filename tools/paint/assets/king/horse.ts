// Pferd ohne Beine: Schweif, Rumpf mit Hals, Kopf, Mähne, Zaumzeug.
import { glatt, hex, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Abb, P2 } from './chain';
import { FELL, FELL_DUNKEL, fell, GOLD, LEDER, SCHWARZ, TAU } from './measures';
import type { Haltung } from './pose';
import type { Figurenblatt } from './sheet';

const SCHWEIF: Pt[] = [
  [262, 448], [212, 446], [170, 492], [144, 580], [126, 690], [92, 800], [56, 862], [110, 858], [150, 826], [140, 872], [186, 836], [214, 760], [226, 660], [236, 560], [262, 500],
];
export function schweif(b: Figurenblatt, h: Haltung, r: () => number): void {
  b.teil('schweif').flaeche(SCHWEIF, h.W, { f: SCHWARZ, rund: 26, win: 1.75 });
  for (let i = 0; i < 46; i++) {
    const t = r(), e = r(), unten = 838 - Math.abs(t - 0.5) * 60 + e * 40;
    b.zug([[250 - t * 20, 456 + t * 30, 5], [186 + t * 36, 540 + t * 20, 6 + r() * 5], [148 + t * 70, 690, 5 + r() * 5], [80 + t * 120 - e * 26, unten, 0.8]], h.W, mix3(SCHWARZ, hex('#6a4a3a'), r() * 0.75));
  }
}

const RUMPF: Pt[] = [
  [918, 212], [868, 214], [806, 258], [752, 330], [700, 392], [630, 422], [545, 430], [455, 414], [372, 402], [296, 420], [248, 468], [230, 535], [240, 610], [300, 680], [410, 668],
  [500, 692], [600, 712], [700, 712], [790, 690], [842, 630], [862, 560], [858, 500], [868, 440], [894, 385], [925, 345], [948, 300], [950, 240],
];
export function rumpf(b: Figurenblatt, h: Haltung): void {
  const { N, R } = h, schulter: Abb = (x, y) => {
    const [X, Y] = R(x, y);
    return [X + h.vn.rel * 0.16 * glatt(440, 620, y), Y];
  };
  b.teil('rumpf').flaeche(RUMPF, N, {
    f: (x, y) => fell(...h.rN(x, y)), rund: 78, win: (X, Y) => {
      const [x, y] = h.rN(X, Y);
      return x > 740 && y < 470 ? 2.2 : 0.25 + (y - 550) / 700;
    },
  });
  // Schulter, Halsstränge, Rippen, Flanke, Kruppe, Bauch
  b.falte([[742, 420, 30], [800, 520, 62], [800, 610, 52], [740, 668, 38]], schulter, 0.75, 26, 0.14);
  b.falte([[790, 330, 12], [840, 400, 26], [850, 480, 22]], N, 0.5, 18, 0.1).falte([[880, 300, 10], [862, 380, 18], [832, 450, 14]], N, -0.5, 12, -0.18);
  b.falte([[560, 520, 60], [640, 600, 60], [560, 640, 40]], R, 0.35, 40, 0.05).falte([[430, 480, 14], [452, 600, 16], [430, 660, 12]], R, -0.7, 18, -0.22);
  b.falte([[330, 460, 50], [330, 560, 60]], R, 0.4, 34, 0.08).falte([[500, 690, 14], [640, 706, 16], [760, 692, 12]], R, -0.5, 16, -0.3);
}

const KOPF: Pt[] = [
  [902, 206], [936, 194], [972, 212], [998, 258], [1022, 308], [1050, 350], [1068, 382], [1072, 408], [1060, 428], [1034, 434], [1014, 428], [1006, 414], [974, 392], [944, 372],
  [914, 352], [896, 316], [888, 262],
];
/** Ohr, das sich um seinen Ansatz dreht. */
const ohr = (K: Abb, x0: number, y0: number, w: number): Abb => (x, y) => {
  const c = Math.cos(w), s = Math.sin(w), dx = x - x0, dy = y - y0, t = glatt(8, -20, dy);
  return K(x0 + mix(dx, dx * c - dy * s, t), y0 + mix(dy, dx * s + dy * c, t));
};
export function pferdekopf(b: Figurenblatt, h: Haltung): void {
  const { K } = h, nah = ohr(K, 916, 212, h.ohr[0]);
  b.teil('pferdekopf').glied([[944, 208, 10], [950, 180, 11], [944, 148, 2]], ohr(K, 944, 208, h.ohr[1]), { f: FELL_DUNKEL, rund: 8, lk: 0.5 });
  b.flaeche(KOPF, K, { f: (x, y) => fell(...h.rK(x, y), 0.98), rund: 34, win: 0.95 });
  b.falte([[918, 300, 28], [934, 336, 22]], K, 0.7, 14, 0.12).falte([[968, 262, 10], [1010, 330, 9], [1040, 380, 8]], K, 0.4, 8, 0.1).falte([[960, 330, 10], [1000, 380, 8]], K, -0.5, 10, -0.2);
  // Maul, Nüster, Lippe, Auge
  b.flaeche([[1046, 360], [1066, 380], [1072, 408], [1060, 428], [1034, 434], [1014, 428], [1008, 414], [1030, 390]], K, { f: hex('#3a2826'), rund: 16, ao: 0, a: 0.8, nur: true, win: 0.9 });
  b.zug([[1052, 392, 5], [1060, 398, 4]], K, hex('#120d10')).zug([[1016, 418, 1.8], [1040, 420, 1.6], [1056, 418, 1]], K, hex('#1a1214'));
  b.zug([[962, 262, 7], [976, 268, 6]], K, hex('#140e10')).zug([[966, 259, 2.4], [969, 260, 2]], K, hex('#f4d8a8'), { glanz: 1 }).zug([[952, 250, 3], [968, 248, 4], [984, 262, 2]], K, FELL_DUNKEL);
  b.glied([[916, 212, 12], [918, 178, 13], [908, 142, 2]], nah, { f: FELL, rund: 9, ao: 0.4 }).zug([[918, 204, 4], [919, 178, 5], [911, 154, 1]], nah, hex('#3a2320'));
}

const MAEHNE: Gl[] = [
  [950, 214, 0], [922, 190, 0], [870, 196, 0], [806, 236, 0], [748, 306, 0], [702, 372, 0.3], [722, 420, 0.9], [752, 400, 0.5], [764, 440, 1], [792, 384, 0.5], [806, 410, 0.9],
  [826, 346, 0.4], [846, 366, 0.8], [862, 304, 0.3], [886, 316, 0.6], [898, 262, 0.2], [926, 244, 0],
];
/** Mähne: Der Kamm sitzt fest, die Strähnenspitzen schwingen. `flug` 0..1 = Strähnen, die sich im Wind lösen, mit `wellen` je Umlauf. */
export function maehne(b: Figurenblatt, h: Haltung, r: () => number, flug: number, wellen: number): void {
  b.teil('maehne').form(kurve(MAEHNE.map(([x, y, k]) => h.maehne(x, y, k))), { f: SCHWARZ, rund: 20, win: 2, ao: 0.4 });
  for (let i = 0; i < 60; i++) {
    const t = r(), x = mix(925, 716, t), y = mix(196, 372, t ** 0.85) - 4, l = 60 + r() * 60, haar: [number, number, number, number][] = [
      [x + 8, y, 4, 0], [x + 6 - r() * 16, y + l * 0.45, 5 + r() * 3, 0.4], [x - 14 - r() * 26 + (1 - t) * 14, y + l, 0.7, 1.1],
    ];
    b.strich(haar.map(([u, v, w, k]): Gl => [...h.maehne(u, v, k), w]), mix3(SCHWARZ, hex('#7a5542'), r() * 0.7));
  }
  if (flug > 0.03) fliegend(b, h, flug, wellen);
}
/** Strähnen, die vom Kamm aufsteigen und nach hinten strömen. */
function fliegend(b: Figurenblatt, h: Haltung, stark: number, n: number): void {
  const r = zufall(23), zahl = 52;
  for (let i = 0; i < zahl; i++) {
    const t = (i + r()) / zahl, e = r(), g = r() - 0.5, [X, Y] = h.N(mix(934, 724, t), mix(202, 364, t ** 0.85) - 1), l = (92 + 84 * e) * stark * (1 - 0.3 * t);
    const welle = (v: number) => Math.sin(TAU * (n * h.phase + t * 1.1 - v + g * 0.18)), q = (u: number, v: number): P2 => [X - u * l, Y - v * l];
    const p: Gl[] = [[X + 5, Y + 6, 5], [...q(0.22, 0.2 + 0.05 * g), 6 + e * 2], [...q(0.58, 0.3 + 0.1 * welle(0) + 0.16 * g), 4.6 + e * 1.6], [...q(1, 0.16 + 0.24 * welle(0.22) + 0.3 * g), 0.6]];
    b.strich(p, mix3(hex('#1f1618'), hex('#6a4a3a'), r() ** 1.6 * 0.7), { win: Math.PI + 0.3 });
  }
}

/** Stirnschopf, Zaum und Brustriemen. */
export function zaumzeug(b: Figurenblatt, h: Haltung): void {
  const { K, N } = h;
  b.teil('pferdekopf').zug([[934, 200, 6], [966, 226, 7], [984, 262, 1]], K, SCHWARZ).zug([[928, 198, 6], [958, 236, 6], [968, 276, 1]], K, hex('#4a342e'));
  b.zug([[934, 206, 4], [944, 268, 4], [1000, 398, 4]], K, LEDER).zug([[976, 352, 4], [1004, 330, 4], [1026, 316, 4]], K, LEDER).zug([[898, 262, 4], [920, 238, 4], [964, 226, 4]], K, LEDER);
  b.zug([[1002, 402, 6], [1008, 408, 6]], K, GOLD, { glanz: 1 });
  b.teil('rumpf').zug([[690, 470, 8], [780, 520, 8], [858, 540, 8]], N, hex('#6d1f24'));
  for (const [x, y] of [[738, 499], [784, 520], [826, 534]]) b.knopf(x, y, 7, N, GOLD);
}
