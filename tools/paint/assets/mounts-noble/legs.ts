// Beine und Hufe der edlen Pferde: Gelenkkette und Hufbahn des Standardpferds, dazu eigenes Fell, eigene Stärke, gespaltene Hufe und Behang.
import { glatt, glied, hex, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { HUF_H, HUF_V, type Bein } from '../king/legs';
import { standbeinAbb, type Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { fern, KUEHL, type Bau } from './build';

type Kettenpunkt = [x: number, y: number, k: number, ecke?: number];
type Kettenglied = [x: number, y: number, breite: number, k: number];
/** Huf auf dem Boden oder in der Luft. */
interface Huf { ort: P2; gr: number; dreh: number; lk: number }

function huf(b: Figurenblatt, B: Bau, { ort: [x, y], gr, dreh, lk }: Huf): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), an = (a: number, q: number): P2 => [x + (a * c - q * s) * gr, y + (a * s + q * c) * gr], p: Pt[] = [[-19, -40], [13, -42], [33, 0, 1], [-23, 0, 1]];
  const dunkel = mix3(B.huf, hex('#14100f'), 0.55);
  b.form(kurve(p.map(([a, q, e]): Pt => [...an(a, q), e])), { f: (_X, Y) => mix3(B.huf, dunkel, glatt(y - 16, y + 2, Y) * 0.8), rund: 14, lk, ao: 0.3, win: 1.3 + dreh, glanz: 0.3 });
  if (B.geteilt) b.strich([[...an(8, -36), 1], [...an(10, -16), 2.4], [...an(8, -4), 2.8]], hex('#1d1512'), { lk });
  b.strich([[...an(-18, -40), 2.4], [...an(12, -42), 2.4]], mix3(B.huf, hex('#fff0d8'), 0.4), { lk });
}

/** Haare hinter der Fessel, sie fallen über den Ballen; vorn liegt das Fell nur ein wenig länger an, sonst stünde dort eine Stufe ins Licht. */
function behang(b: Figurenblatt, B: Bau, { ort: [x, y], gr, dreh, lk }: Huf): void {
  if (B.behang <= 0) return;
  const r = zufall(17), c = Math.cos(dreh), s = Math.sin(dreh), an = (a: number, q: number): P2 => [x + (a * c - q * s) * gr, y + (a * s + q * c) * gr];
  const haar = (p: Gl[], hell: number, licht: number) => b.strich(p, mix3(B.fell(840, 900), mix3(B.haar[0], B.haar[1], hell), 0.75), { lk: lk * licht });
  // Beim geknickten Huf zeigt sein Winkel nicht zur Fessel: Dann beginnt das Haar tiefer, sonst steht es als Bürste ab
  const knick = Math.min(1, Math.abs(dreh) / 0.4), hoch = 1 - 0.75 * knick;
  if (knick < 0.6) for (let i = 0; i < 9; i++) {
    const a = 12 - i * 3;
    haar([[...an(a - 2, -70 + r() * 6), 1], [...an(a, -52), 3.4], [...an(a - 2, -40 + 5 * r()), 0.8]], 0.5 * r(), 0.6);
  }
  for (let i = 0; i < 18; i++) {
    const t = ((i * 7) % 18) / 17, a = -27 + t * 23, l = (30 + r() * 20) * B.behang * (1 - 0.3 * t);
    haar([[...an(a + 7 - 8 * knick, -52 - (28 - r() * 12) * hoch), 1], [...an(a + 1 - 3 * knick, -46 - 8 * hoch), 3.6], [...an(a - 5, -48 + l * 0.5), 3.4], [...an(a - 13 + t * 9, -48 + l), 0.8]], r(), 0.85);
  }
}

const SCHENKEL: Kettenpunkt[] = [
  [330, 430, 0], [420, 470, 0.4], [452, 560, 0.9], [432, 650, 1.4], [376, 706, 1.8], [318, 752, 2], [282, 788, 2.1], [262, 824, 2.5], [240, 832, 2.7], [214, 800, 2.6],
  [204, 762, 2.45, 1], [232, 724, 2], [246, 650, 1.5], [226, 560, 0.7], [246, 474, 0.1],
];
const ROEHRE_HINTEN: Kettenglied[] = [[264, 742, 14, 2], [252, 796, 27, 2.4], [246, 832, 24, 2.7], [240, 872, 18, 3], [236, 916, 17, 3], [236, 942, 21, 3.5], [250, 966, 16, 4]];
const VORN: Kettenglied[] = [
  [752, 600, 70, 0], [786, 668, 54, 0], [836, 712, 38, 0], [884, 752, 29, 0.15], [900, 776, 30, 0.5], [892, 806, 20, 0.9], [874, 858, 17, 1], [862, 886, 22, 1.5], [838, 906, 17, 2],
];
/** Fell eines Beins, in der Ruhelage nachgeschlagen. */
const fellAm = (b: Bein, B: Bau, weg: boolean) => (X: number, Y: number): RGB => (weg ? fern(B.fell) : B.fell)(...b.kette.ruhe(X, Y));
/** Unter dem Knie zählt die Stärke der Beine voll, darüber bleibt der Muskel. */
const breite = (w: number, y: number, B: Bau) => w * (1 + (B.bein - 1) * glatt(640, 760, y));

/** Die Vorderkante der Keule liegt an der Flanke: Fell ohne Streiflicht, sonst blitzt sie beim Schwingen auf. */
function flankenschatten(b: Figurenblatt, { kette }: Bein, B: Bau): void {
  for (let i = 0; i < 72; i++) {
    const t = ((i * 7) % 72) / 71, y = 470 + 226 * t, x = 432 + 30 * Math.sin(t ** 0.8 * Math.PI) - 50 * t ** 4 - ((i * 3) % 5) * 15, k = 0.4 + 1.3 * t;
    b.strich([[...kette.punkt(x + 4, y - 18, k), 12], [...kette.punkt(x, y + 6, k), 14], [...kette.punkt(x - 14, y + 34, k), 3]], mix3(B.fell(x, y), KUEHL, 0.1 + 0.06 * (i % 3)), { win: 2, lk: 0.62, nur: true });
  }
}

export function hinterbein(b: Figurenblatt, bein: Bein, B: Bau, weg: boolean): void {
  const { kette } = bein, f = fellAm(bein, B, weg), lk = weg ? 0.55 : 1, d = kette.d, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), breite(w, y, B)]));
  b.teil(weg ? 'hinterbeinFern' : 'hinterbein');
  b.form(kurve(SCHENKEL.map(([x, y, k, e]): Pt => [...kette.punkt(x, y, k), e])), { f, rund: weg ? 40 : 58, lk, ao: 0.3, aoR: 24, win: (_x, y) => (weg ? 1.4 : 2 - (y - 600) / 900) + d[2] * 0.6 });
  b.wulst(G([[300, 520, 46, 0.6], [340, 620, 52, 1.2], [380, 680, 26, 1.7]]), 0.65, 28, 0.08).wulst(G([[258, 560, 10, 0.7], [270, 660, 14, 1.6], [262, 740, 9, 2]]), -0.5, 12, -0.14);
  b.wulst(G([[232, 744, 7, 2.2], [214, 772, 7, 2.5], [232, 800, 7, 2.6]]), 0.6, 7, 0.08).wulst(G([[262, 700, 7, 2], [236, 750, 6, 2.2]]), -0.6, 8, -0.16);
  if (!weg) flankenschatten(b, bein, B);
  b.form(G(ROEHRE_HINTEN), { f, rund: 18, lk, ao: 0, win: 1.6 + d[3] }).wulst(G([[238, 830, 4, 2.7], [230, 910, 4, 3]]), 0.8, 6);
  const h: Huf = { ort: bein.huf, gr: HUF_H, dreh: bein.hw, lk };
  huf(b, B, h);
  behang(b, B, h);
}

export function vorderbein(b: Figurenblatt, bein: Bein, B: Bau, weg: boolean): void {
  const { kette } = bein, lk = weg ? 0.58 : 1, G = (p: Kettenglied[]) => glied(p.map(([x, y, w, k]): Gl => [...kette.punkt(x, y, k), breite(w, y, B)]));
  b.teil(weg ? 'vorderbeinFern' : 'vorderbein');
  b.form(G(VORN), { f: fellAm(bein, B, weg), rund: 30, lk, ao: weg ? 0.3 : 0.36, aoR: 20, win: (X, Y) => (kette.ruhe(X, Y)[1] < 770 ? 0.75 + kette.d[0] : 1.9 + kette.d[1]) });
  b.wulst(G([[770, 640, 26, 0], [838, 700, 20, 0], [870, 738, 10, 0]]), 0.7, 14, 0.06).wulst(G([[894, 762, 14, 0.4], [896, 782, 12, 0.6]]), 0.6, 8, 0.08);
  const h: Huf = { ort: bein.huf, gr: HUF_V, dreh: bein.hw, lk };
  huf(b, B, h);
  behang(b, B, h);
}

const HINTEN_FERN: Gl[] = [[395, 600, 92], [430, 690, 62], [405, 762, 38], [368, 812, 32], [372, 862, 19], [392, 912, 20], [404, 930, 23], [424, 952, 17]];
const VORN_FERN: Gl[] = [[735, 640, 66], [752, 730, 44], [764, 800, 28], [768, 832, 30], [768, 868, 18], [768, 920, 18], [770, 944, 22], [782, 968, 17]];
/** Abgewandte Beine: im Gang beweglich, im Stand die ruhenden Formen des Vorbilds. */
export function ferneBeine(b: Figurenblatt, h: Haltung, B: Bau): void {
  const steht: Abb = standbeinAbb(h), duenn = (p: Gl[]): Gl[] => p.map(([x, y, w]) => [x, y, breite(w, y, B)]), ruhend = (p: Gl[], ort: P2, dreh: number, lk: number) => {
    b.glied(duenn(p), steht, { f: fern(B.fell), rund: 25, lk, win: 1.45 });
    huf(b, B, { ort, gr: 0.95, dreh, lk });
    behang(b, B, { ort, gr: 0.95, dreh, lk });
  };
  if (h.hf) hinterbein(b, h.hf, B, true);
  else {
    b.teil('hinterbeinFern');
    ruhend(HINTEN_FERN, [440, 990], 0.42, 0.55);
  }
  if (h.vf) vorderbein(b, h.vf, B, true);
  else {
    b.teil('vorderbeinFern');
    ruhend(VORN_FERN, [788, 1001], 0, 0.58);
  }
}
