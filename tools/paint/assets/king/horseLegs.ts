// Beine und Hufe des Pferds, durch die Gelenkkette geführt. Die Kennzahl k je Punkt ist seine Lage auf der Kette.
import { glied, hex, kurve, type Gl, type Pt, type RGB } from '../../core';
import type { P2 } from './chain';
import { HUF_H, HUF_V, type Bein } from './legs';
import { fell, fellFern } from './measures';
import { standbeinAbb, type Haltung } from './pose';
import type { Figurenblatt } from './sheet';

type Kettenpunkt = [x: number, y: number, k: number, ecke?: number];
type Kettenglied = [x: number, y: number, breite: number, k: number];
const HORN = hex('#2f2623');

function huf(b: Figurenblatt, [x, y]: P2, w: number, dreh: number, lk: number): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), p: Pt[] = [[-19, -40], [13, -42], [33, 0, 1], [-23, 0, 1]];
  b.form(kurve(p.map(([a, q, e]) => [x + (a * c - q * s) * w, y + (a * s + q * c) * w, e])), { f: HORN, rund: 14, lk, ao: 0.3, win: 1.3 + dreh });
}

const SCHENKEL: Kettenpunkt[] = [
  [330, 430, 0], [420, 470, 0.4], [452, 560, 0.9], [432, 650, 1.4], [376, 706, 1.8], [318, 752, 2], [286, 790, 2.1], [278, 826, 2.5], [240, 832, 2.7], [214, 800, 2.6],
  [204, 762, 2.45, 1], [232, 724, 2], [246, 650, 1.5], [226, 560, 0.7], [246, 474, 0.1],
];
const ROEHRE_HINTEN: Kettenglied[] = [[264, 742, 14, 2], [252, 796, 27, 2.4], [246, 832, 24, 2.7], [240, 872, 18, 3], [236, 916, 17, 3], [236, 942, 21, 3.5], [250, 966, 16, 4]];
const VORN: Kettenglied[] = [
  [752, 600, 70, 0], [786, 668, 54, 0], [836, 712, 38, 0], [884, 752, 29, 0.15], [900, 776, 30, 0.5], [892, 806, 20, 0.9], [874, 858, 17, 1], [862, 886, 22, 1.5], [838, 906, 17, 2],
];

/** Fell eines Beins, in der Ruhelage nachgeschlagen; abgewandte Beine kühler und dunkler. */
const fellAm = (B: Bein, fern: boolean) => (X: number, Y: number): RGB => (fern ? fellFern : fell)(...B.kette.ruhe(X, Y));

export function hinterbein(b: Figurenblatt, B: Bein, fern: boolean): void {
  const { kette } = B, f = fellAm(B, fern), lk = fern ? 0.36 : 1, d = kette.d, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), w]));
  b.teil(fern ? 'hinterbeinFern' : 'hinterbein');
  b.form(kurve(SCHENKEL.map(([x, y, k, e]): Pt => [...kette.punkt(x, y, k), e])), { f, rund: fern ? 40 : 58, lk, ao: 0.38, aoR: 24, win: (_x, y) => (fern ? 1.4 : 2 - (y - 600) / 900) + d[2] * 0.6 });
  b.wulst(G([[300, 520, 46, 0.6], [340, 620, 52, 1.2], [380, 680, 26, 1.7]]), 0.65, 28, 0.12).wulst(G([[258, 560, 10, 0.7], [270, 660, 14, 1.6], [262, 740, 9, 2]]), -0.5, 12, -0.18);
  b.wulst(G([[232, 744, 7, 2.2], [214, 772, 7, 2.5], [232, 800, 7, 2.6]]), 0.6, 7, 0.1).wulst(G([[262, 700, 7, 2], [236, 750, 6, 2.2]]), -0.6, 8, -0.2);
  b.form(G(ROEHRE_HINTEN), { f, rund: 18, lk, ao: 0, win: 1.6 + d[3] }).wulst(G([[238, 830, 4, 2.7], [230, 910, 4, 3]]), 0.8, 6);
  huf(b, B.huf, HUF_H, B.hw, lk);
}

export function vorderbein(b: Figurenblatt, B: Bein, fern: boolean): void {
  const { kette } = B, lk = fern ? 0.4 : 1, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), w]));
  b.teil(fern ? 'vorderbeinFern' : 'vorderbein');
  b.form(G(VORN), { f: fellAm(B, fern), rund: 30, lk, ao: fern ? 0.3 : 0.42, aoR: 20, win: (X, Y) => (kette.ruhe(X, Y)[1] < 770 ? 0.75 + kette.d[0] : 1.9 + kette.d[1]) });
  b.wulst(G([[770, 640, 26, 0], [838, 700, 20, 0], [870, 738, 10, 0]]), 0.7, 14, 0.1).wulst(G([[894, 762, 14, 0.4], [896, 782, 12, 0.6]]), 0.6, 8, 0.1);
  huf(b, B.huf, HUF_V, B.hw, lk);
}

/** Abgewandte Beine: im Gang beweglich, im Stand die ruhenden Formen des Vorbilds. */
export function ferneBeine(b: Figurenblatt, h: Haltung): void {
  const steht = standbeinAbb(h);
  if (h.hf) hinterbein(b, h.hf, true);
  else {
    b.teil('hinterbeinFern').glied([[395, 600, 92], [430, 690, 62], [405, 762, 38], [368, 812, 32], [372, 862, 19], [392, 912, 20], [404, 930, 23], [424, 952, 17]], steht, { f: fellFern, rund: 26, lk: 0.35, win: 1.4 });
    huf(b, [440, 990], 0.95, 0.42, 0.35);
  }
  if (h.vf) vorderbein(b, h.vf, true);
  else {
    b.teil('vorderbeinFern').glied([[735, 640, 66], [752, 730, 44], [764, 800, 28], [768, 832, 30], [768, 868, 18], [768, 920, 18], [770, 944, 22], [782, 968, 17]], steht, { f: fellFern, rund: 24, lk: 0.4, win: 1.5 });
    huf(b, [788, 1001], 0.95, 0, 0.4);
  }
}
