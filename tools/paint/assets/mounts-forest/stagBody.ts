// Hirsch: schlanker Rumpf mit tiefer Brust und heller Kehrseite, steiler Hals mit zottiger Mähne, trockene Beine mit gespaltenen Schalen. Gelenke und Takt sind die des Standardpferds.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { HUF_H, HUF_V, type Bein } from '../king/legs';
import { TAU } from '../king/measures';
import { standbeinAbb, type Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { auf } from './foliage';

const DECKE = hex('#855230');
const DECKE_H = hex('#c48a52');
const DECKE_D = hex('#4a2d1f');
export const BAUCH = hex('#e2c79c');
const LAUF = hex('#3a271d');
export const MAEHNE_D = hex('#2f2019');
const MAEHNE_H = hex('#94694a');

/** Fell in Ruhelage: Rücken dunkel, Flanke rotbraun, Bauch und Spiegel hell, Läufe dunkelbraun. */
export function fell(x: number, y: number, k = 1): RGB {
  const n = fbm(x / 58 + 3, y / 58 + 3, 3, 24) - 0.5, c = mix3(mix3(DECKE, n > 0 ? DECKE_H : DECKE_D, Math.abs(n) * 1.1), DECKE_D, 0.5 * glatt(470, 400, y) * glatt(860, 760, x));
  const bauch = mix3(c, BAUCH, 0.7 * glatt(626, 690, y) * glatt(280, 360, x) * glatt(800, 700, x) * glatt(760, 716, y)), d = mix3(bauch, LAUF, 0.8 * glatt(740, 880, y));
  return [d[0] * k, d[1] * k, d[2] * k];
}
const fern = (x: number, y: number): RGB => mix3(fell(x, y, 0.62), hex('#2a3038'), 0.35);

const RUMPF: Pt[] = [
  [926, 214], [886, 222], [846, 252], [806, 300], [764, 350], [712, 390], [640, 416], [545, 424], [455, 408], [372, 396], [300, 408], [252, 444], [230, 500], [236, 566], [282, 620],
  [390, 624], [480, 652], [580, 690], [690, 712], [790, 700], [858, 656], [900, 584], [916, 510], [920, 440], [930, 380], [950, 332], [962, 280],
];
export function rumpf(b: Figurenblatt, h: Haltung): void {
  const { N, R } = h, schulter: Abb = (x, y) => {
    const [X, Y] = R(x, y);
    return [X + h.vn.rel * 0.16 * glatt(440, 620, y), Y];
  };
  b.teil('rumpf').flaeche(RUMPF, N, {
    f: (X, Y) => fell(...h.rN(X, Y)), rund: 74, win: (X, Y) => {
      const [x, y] = h.rN(X, Y);
      return x > 760 && y < 480 ? 1.9 : 0.25 + (y - 550) / 700;
    },
  });
  // Schulterblatt, Oberarm, Rippen, Flanke, Kruppe
  b.falte([[760, 420, 26], [812, 520, 56], [806, 610, 46], [744, 660, 32]], schulter, 0.8, 24, 0.14).falte([[716, 450, 10], [734, 560, 14], [720, 650, 12]], schulter, -0.6, 16, -0.2);
  for (let i = 0; i < 4; i++) b.falte([[540 + i * 46, 480, 5], [528 + i * 46, 580, 9], [548 + i * 46, 660, 5]], R, 0.3, 11, 0.05);
  b.falte([[440, 470, 14], [462, 570, 16], [440, 630, 10]], R, -0.75, 18, -0.24).falte([[334, 450, 46], [330, 550, 54]], R, 0.5, 32, 0.1);
  spiegel(b, h);
  tupfen(b, h);
}

/** Heller Spiegel unter dem Wedel. */
function spiegel(b: Figurenblatt, h: Haltung): void {
  const r = zufall(52);
  for (let i = 0; i < 40; i++) {
    const t = r(), x = 236 + 40 * r() * (1 - 0.4 * t), y = mix(462, 606, t);
    b.zug([[x, y, 6], [x + 5, y + 16, 6], [x + 9, y + 32, 1]], h.R, mix3(BAUCH, hex('#fff0d0'), r()), { nur: true });
  }
}
/** Helle Tupfen auf Flanke, Kruppe und Schulter. */
function tupfen(b: Figurenblatt, h: Haltung): void {
  const r = zufall(53);
  for (const [x0, y0, n] of [[300, 446, 11], [296, 490, 11], [318, 536, 9], [350, 580, 7]]) for (let i = 0; i < n; i++) {
    const x = x0 + i * 46 + (r() - 0.5) * 16, y = y0 + (r() - 0.5) * 14 + 6 * Math.sin(i);
    b.zug([[x - 4, y, 5 + 2.5 * r()], [x + 4, y + 2, 5 + 2 * r()]], h.R, mix3(BAUCH, DECKE_H, 0.35 * r()), { nur: true, a: 0.85 });
  }
}

const KEHLE: P2[] = [[952, 314], [946, 364], [934, 416], [924, 466], [914, 512], [896, 552]];
const NACKEN: P2[] = [[900, 218], [860, 244], [822, 288], [790, 330], [764, 366]];
/** Zottige Halsmähne: am längsten an der Kehle, zur Brust und zum Nacken kürzer; darunter bleibt der Brustkern frei, so verjüngt sich der Hals. */
export function maehne(b: Figurenblatt, h: Haltung): void {
  const r = zufall(51), l = h.gang === 'stand' ? 1.5 : 7, weh = (x: number) => l * Math.sin(TAU * ((h.gang === 'stand' ? 1 : 2) * h.phase - 0.2) + x / 60);
  const haar = (x: number, y: number, lang: number, w: number, hell: number) => {
    const c = Math.cos(w) * lang, s = Math.sin(w) * lang, m = (k: number): P2 => {
      const [X, Y] = h.N(x + c * k, y + s * k);
      return [X - weh(x) * k * k, Y];
    };
    b.strich([[...m(0), 4.6], [...m(0.5), 5.2], [...m(1), 0.8]], mix3(MAEHNE_D, MAEHNE_H, hell));
  };
  // Dunkler Grund, damit zwischen den Strähnen kein helles Fell durchscheint
  b.teil('maehne').flaeche([[930, 306], [946, 366], [932, 424], [918, 480], [896, 536], [862, 566], [826, 540], [806, 484], [806, 420], [832, 350], [876, 290]], h.N, { f: MAEHNE_D, rund: 40, ao: 0.25, aoR: 20, win: 1.6, a: 0.92 });
  // Erst die Spitzen am Rand, dann Lage um Lage den Hals hinauf
  const zottel = (t: number) => mix(1, 0.55, glatt(0.35, 1, t)) * mix(0.8, 1, glatt(0, 0.18, t));
  for (let i = 0; i < 66; i++) {
    const t = i / 66, [x, y] = auf(KEHLE, t);
    haar(x - 8, y - 6, (66 + 40 * r()) * zottel(t), 1.32 + 0.5 * t + (r() - 0.5) * 0.36, 0.5 * r());
  }
  for (let lage = 0; lage < 6; lage++) for (let i = 0; i < 40; i++) {
    const t = 1 - (i + r()) / 40, q = 0.1 + lage * 0.155 + 0.1 * r(), [x, y] = auf(KEHLE, t), [u, v] = auf(NACKEN, t);
    haar(mix(x, u, q), mix(y, v, q), (56 + 34 * r()) * zottel(t) * (1 - 0.35 * q), 1.5 + 0.3 * t + (r() - 0.5) * 0.36, klemme((0.1 + 0.85 * r() ** 1.4) * (0.6 + 0.6 * q)));
  }
  for (let i = 0; i < 40; i++) {
    const t = i / 40, [x, y] = auf(NACKEN, t);
    haar(x + 6, y + 2, 26 + 14 * r(), 2.15 + (r() - 0.5) * 0.4, 0.25 * r());
  }
}

/** Kurze Strähnen über der Backenkante, nach dem Kopf gemalt: So wächst die Mähne aus der Kehle, statt am Kopf zu enden. */
export function kehlbart(b: Figurenblatt, h: Haltung): void {
  const r = zufall(56);
  b.teil('maehne');
  for (let i = 0; i < 22; i++) {
    const t = (i + r()) / 22, x = mix(896, 950, t), y = mix(286, 322, t) + 8 * r(), l = 38 + 26 * r();
    b.strich([[...h.N(x, y), 4], [...h.N(x + 2, y + l * 0.5), 4.8], [...h.N(x - 5 + 8 * r(), y + l), 0.8]], mix3(MAEHNE_D, MAEHNE_H, 0.2 + 0.6 * r()));
  }
}

/** Kurzer Wedel, oben dunkel, unten weiß; er zuckt. */
export function wedel(b: Figurenblatt, h: Haltung): void {
  const r = zufall(54), stand = h.gang === 'stand', zuck = (stand ? 0.25 * glatt(0.6, 0.66, h.phase) * (1 - glatt(0.7, 0.8, h.phase)) : 0.3 + 0.18 * Math.sin(TAU * 2 * h.phase)), a = h.R(250, 452), c = Math.cos(zuck), s = Math.sin(zuck);
  const m: Abb = (x, y) => {
    const u = x - 250, v = y - 452;
    return [a[0] + u * c - v * s, a[1] + u * s + v * c];
  };
  b.teil('schweif').glied([[256, 452, 15], [226, 474, 20], [210, 516, 17], [204, 556, 4]], m, { f: BAUCH, rund: 14, win: 1.9 });
  for (let i = 0; i < 22; i++) {
    const t = r();
    b.zug([[252 - 30 * t, 448 + 16 * t, 5], [222 + 10 * t, 484 + 10 * r(), 5], [200 + 18 * t, 536 + 26 * r(), 0.8]], m, i < 13 ? mix3(DECKE_D, DECKE, r()) : mix3(BAUCH, hex('#fff2d6'), r()));
  }
}

type Kettenpunkt = [x: number, y: number, k: number, ecke?: number];
type Kettenglied = [x: number, y: number, breite: number, k: number];
const HORN = hex('#1e1815');
/** Gespaltene Schale: zwei Zehen, dahinter die Afterklauen. */
function schale(b: Figurenblatt, [x, y]: P2, w: number, dreh: number, lk: number): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), an = (p: Pt[]) => kurve(p.map(([a, q, e]): Pt => [x + (a * c - q * s) * w, y + (a * s + q * c) * w, e]));
  b.form(an([[-20, -52], [-10, -50], [-14, -34], [-26, -36]]), { f: HORN, rund: 6, lk, ao: 0.2 });
  b.form(an([[-6, -38], [15, -38], [40, -2, 1], [6, 0, 1]]), { f: mix3(HORN, hex('#4a3a30'), 0.3), rund: 11, lk: lk * 0.8, ao: 0.3, win: 1.2 + dreh });
  b.form(an([[-17, -38], [8, -40], [27, -4], [24, 0, 1], [-20, 0, 1]]), { f: HORN, rund: 12, lk, ao: 0.4, aoR: 6, win: 1.3 + dreh });
}

const SCHENKEL: Kettenpunkt[] = [
  [330, 424, 0], [420, 466, 0.4], [446, 548, 0.9], [420, 630, 1.4], [366, 690, 1.8], [310, 738, 2], [276, 780, 2.1], [268, 814, 2.5], [238, 822, 2.7], [220, 798, 2.6], [210, 764, 2.45, 1],
  [236, 716, 2], [250, 640, 1.5], [232, 556, 0.7], [250, 470, 0.1],
];
const ROEHRE_HINTEN: Kettenglied[] = [[262, 742, 11, 2], [250, 794, 20, 2.4], [244, 830, 17, 2.7], [239, 872, 12.5, 3], [236, 916, 12, 3], [236, 942, 15, 3.5], [248, 964, 12, 4]];
const VORN: Kettenglied[] = [[756, 600, 60, 0], [790, 668, 42, 0], [838, 712, 28, 0], [884, 752, 21, 0.15], [900, 776, 22, 0.5], [892, 806, 15, 0.9], [874, 858, 12, 1], [862, 886, 15.5, 1.5], [840, 906, 12.5, 2]];
const fellAm = (B: Bein, weg: boolean) => (X: number, Y: number): RGB => (weg ? fern : fell)(...B.kette.ruhe(X, Y));

/** Vorderkante der Keule und der Schulter liegen am Rumpf: Fell ohne Streiflicht, sonst blitzen sie beim Schwingen auf. */
function flankenschatten(b: Figurenblatt, { kette }: Bein): void {
  for (let i = 0; i < 72; i++) {
    const t = ((i * 7) % 72) / 71, y = 460 + 210 * t, x = 424 + 28 * Math.sin(t ** 0.8 * Math.PI) - 50 * t ** 4 - ((i * 3) % 5) * 15, k = 0.4 + 1.3 * t;
    b.strich([[...kette.punkt(x + 4, y - 18, k), 11], [...kette.punkt(x, y + 6, k), 13], [...kette.punkt(x - 14, y + 34, k), 3]], mix3(fell(x, y), DECKE_D, 0.12 + 0.08 * (i % 3)), { win: 2, lk: 0.6, nur: true });
  }
}
function schulterschatten(b: Figurenblatt, { kette }: Bein): void {
  for (let i = 0; i < 80; i++) {
    const t = ((i * 13) % 80) / 79, w = -2.9 + 3.4 * t, q = 0.55 + 0.5 * (((i * 5) % 7) / 6), x = 762 + Math.cos(w) * 62 * q, y = 604 + Math.sin(w) * 62 * q;
    b.strich([[...kette.punkt(x + 4, y - 18, 0), 7], [...kette.punkt(x, y + 6, 0), 13], [...kette.punkt(x - 4, y + 34, 0), 2]], mix3(fell(x, y), DECKE_D, 0.1 + 0.08 * (i % 3)), { win: 1.9, lk: 0.6, nur: true });
  }
}

export function hinterbein(b: Figurenblatt, B: Bein, weg: boolean): void {
  const { kette } = B, f = fellAm(B, weg), lk = weg ? 0.38 : 1, d = kette.d, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), w]));
  b.teil(weg ? 'hinterbeinFern' : 'hinterbein');
  b.form(kurve(SCHENKEL.map(([x, y, k, e]): Pt => [...kette.punkt(x, y, k), e])), { f, rund: weg ? 38 : 52, lk, ao: 0.38, aoR: 24, win: (_x, y) => (weg ? 1.4 : 2 - (y - 600) / 900) + d[2] * 0.6 });
  b.wulst(G([[306, 510, 42, 0.6], [340, 606, 46, 1.2], [368, 664, 22, 1.7]]), 0.65, 26, 0.12).wulst(G([[262, 560, 9, 0.7], [274, 660, 12, 1.6], [262, 736, 8, 2]]), -0.5, 12, -0.18);
  if (!weg) flankenschatten(b, B);
  b.form(G(ROEHRE_HINTEN), { f, rund: 14, lk, ao: 0, win: 1.6 + d[3] }).wulst(G([[238, 830, 3, 2.7], [230, 910, 3, 3]]), 0.8, 5);
  schale(b, B.huf, HUF_H, B.hw, lk);
}
export function vorderbein(b: Figurenblatt, B: Bein, weg: boolean): void {
  const { kette } = B, lk = weg ? 0.4 : 1, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), w]));
  b.teil(weg ? 'vorderbeinFern' : 'vorderbein');
  b.form(G(VORN), { f: fellAm(B, weg), rund: 26, lk, ao: weg ? 0.3 : 0.42, aoR: 20, win: (X, Y) => (kette.ruhe(X, Y)[1] < 770 ? 0.75 + kette.d[0] : 1.9 + kette.d[1]) });
  b.wulst(G([[774, 640, 22, 0], [838, 700, 15, 0], [868, 738, 8, 0]]), 0.7, 13, 0.1).wulst(G([[892, 762, 10, 0.4], [894, 782, 9, 0.6]]), 0.6, 7, 0.1);
  if (!weg) schulterschatten(b, B);
  schale(b, B.huf, HUF_V, B.hw, lk);
}
/** Abgewandte Beine: im Gang beweglich, im Stand ruhend. */
export function ferneBeine(b: Figurenblatt, h: Haltung): void {
  const steht = standbeinAbb(h);
  if (h.hf) hinterbein(b, h.hf, true);
  else {
    b.teil('hinterbeinFern').glied([[395, 580, 84], [428, 680, 54], [404, 760, 30], [370, 810, 23], [373, 862, 13], [392, 912, 14], [404, 932, 17], [422, 954, 13]], steht, { f: fern, rund: 24, lk: 0.38, win: 1.4 });
    schale(b, [436, 990], 0.95, 0.3, 0.38);
  }
  if (h.vf) vorderbein(b, h.vf, true);
  else {
    b.teil('vorderbeinFern').glied([[740, 640, 58], [752, 730, 34], [764, 800, 21], [768, 832, 22], [768, 868, 12.5], [768, 920, 12.5], [770, 944, 16], [781, 966, 13]], steht, { f: fern, rund: 22, lk: 0.42, win: 1.5 });
    schale(b, [786, 1001], 0.95, 0, 0.42);
  }
}
