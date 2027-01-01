// Baustelle des Ninja-Dojos: Bambusgerüst um das Fachwerk der Halle, halb gedecktes Dach, daneben Reetbündel und Rohre.
import { glied, kurve, zufall } from '../../core';
import { rohr } from '../houses-sengoku/goods';
import { BAMBUS, BAMBUS_ALT, FELS, INDIGO, ton, ZEDER } from '../houses-sengoku/stuffs';
import { holzstoss, kiste, seilrolle, streu } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken, leiter, seilbund } from '../houses/timber';
import { fussgras } from '../shared/build/greenery';
import { HOLZ_FRISCH, SEIL, stimme } from '../shared/build/materials';
import { ort, TRAUFE, VERANDA, W, X } from './roof';

const REET = ton('#a08c5c', '#5a4a30', '#dcc68c');

/** Fachwerk der Halle: Steine, Bohlen, Pfosten, Rähm und die Sparren bis zum First. */
function fachwerk(h: Haus): void {
  for (let i = 0; i <= 6; i++) {
    const x = X - W + (i * W) / 3;
    h.form(kurve([[x - 7, 5], [x - 6, -2], [x, -5], [x + 6, -2], [x + 7, 5]], true, 4), { f: stimme(FELS, (i % 3) * 0.3 - 0.3), rund: 3, ao: 0.5, aoR: 3 });
    balken(h, [x, -3, x, VERANDA], 2.6, 50 + i, ZEDER);
  }
  balken(h, [X - W - 7, VERANDA, X + W + 7, VERANDA], 3, 60, HOLZ_FRISCH);
  for (const [i, u] of [-1, -0.42, 0.16, 0.62, 1].entries()) balken(h, [X + u * W, VERANDA, X + u * W, TRAUFE + 6], 3, 70 + i, HOLZ_FRISCH);
  balken(h, [X - W, VERANDA - 2, X - 0.42 * W, TRAUFE + 8], 2, 77, ZEDER);
  balken(h, [X - W - 12, TRAUFE + 6, X + W + 12, TRAUFE + 6], 3.2, 80, HOLZ_FRISCH);
  for (let i = 0; i <= 10; i++) {
    const u = -1 + i / 5, [x0, y0] = ort(u * 0.94, 1), [x1, y1] = ort(u, 0.03);
    balken(h, [x0, y0 + 4, x1, y1], 2.1, 90 + i, i % 3 ? HOLZ_FRISCH : ZEDER);
  }
  for (const v of [0.35, 0.66]) balken(h, [...ort(-0.96, v), ...ort(0.96, v)], 1.5, 110 + v * 10, BAMBUS_ALT);
  balken(h, [...ort(-1.06, 0), ...ort(1.06, 0)], 3, 115, ZEDER);
}

/** Die ersten Lagen Reet auf der linken Dachseite. */
function deckung(h: Haus): void {
  const r = zufall(43), halme: [number, number][] = [];
  for (let i = 0; i < 620; i++) { const v = 0.42 + r() * 0.56; halme.push([-0.98 + r() * (0.62 + v * 0.35), v]); }
  h.form(kurve([[...ort(-1, 0.45), 1], [...ort(-0.42, 0.4), 1], [...ort(-0.2, 0.7), 1], [...ort(-0.02, 1), 1], [...ort(-0.5, 1)], [...ort(-1, 1), 1]], true, 4), { f: stimme(REET, -0.5), rund: 4, ao: 0.6, aoR: 5 }).neige(0, -0.3);
  for (const [u, v] of halme.sort((a, b) => a[1] - b[1])) { const [x, y] = ort(u, v), [x1, y1] = ort(u, Math.min(1.05, v + 0.16 + r() * 0.08)); h.strich([[x, y, 0.8], [x1 + r() - 0.5, y1, 0.5]], stimme(REET, (r() - 0.5) * 1.6), { rund: 1, ao: 0.16, aoR: 1.4 }); }
}

/** Gerüst aus Bambus: Rohre, zwei Lagen Bohlen, mit Seil gebunden. */
function geruest(h: Haus): void {
  const xs = [-172, -112, -50, 12, 72];
  for (const [i, x] of xs.entries()) rohr(h, x, 5, x + (i % 2 ? 2 : -1), i % 2 ? -168 : -158, 2.7, 130 + i, i % 2 ? BAMBUS : BAMBUS_ALT);
  for (const [k, y] of [-48, -106].entries()) {
    rohr(h, -177, y + 3, 78, y + 2, 2, 140 + k, BAMBUS_ALT);
    for (let i = 0; i < 3; i++) balken(h, [-177 + i * 85, y - (i % 2) * 1.6, -89 + i * 84, y - (i % 2) * 1.6], 2.3, 145 + k * 5 + i, HOLZ_FRISCH, { ao: 0.6, aoR: 5 });
    for (const [i, x] of xs.entries()) seilbund(h, x, y + 3, 4.4, 150 + k * 9 + i, 0.5 * (i % 2 ? 1 : -1));
  }
  rohr(h, -112, 3, -50, -46, 1.8, 171, BAMBUS);
  rohr(h, 72, -48, 12, -104, 1.8, 172, BAMBUS);
  leiter(h, [-22, 4, -34, -53], 7.5, 175, HOLZ_FRISCH);
  leiter(h, [44, -48, 32, -112], 7.5, 180, HOLZ_FRISCH);
}

/** Gebundenes Reetbündel, stehend an (x, y). */
function buendel(h: Haus, x: number, y: number, hoch: number, w: number, seed: number): void {
  const r = zufall(seed), P = (v: number, q: number): [number, number] => [x + w * v * hoch + q, y - v * hoch];
  h.form(glied([[...P(0, 0), 10], [...P(0.5, 0), 6.5], [...P(1, 0), 11]], 5), { f: stimme(REET, -0.4), rund: 7, ao: 0.6, aoR: 4, win: 1.57 });
  for (let i = 0; i < 90; i++) { const q = (r() - 0.5) * 2, v = r() * 0.8; h.strich([[...P(v, q * (6 + 9 * (v - 0.5) ** 2 * 4)), 0.7], [...P(v + 0.24, q * (6 + 9 * (v - 0.26) ** 2 * 4)), 0.4]], stimme(REET, (r() - 0.45) * 1.7), { ao: 0.2, aoR: 1 }); }
  for (const d of [-1, 1]) h.strich([[...P(0.5, -7), 1.1], [...P(0.5 + d * 0.02, 7), 1.1]], SEIL, { ao: 0.5, aoR: 1.5 });
}

/** Lagerplatz, wo später die Schmiede steht. */
function lagerplatz(h: Haus): void {
  for (const [i, [x, w]] of [[104, 0.1], [126, -0.04], [147, -0.18]].entries()) buendel(h, x, 4, 54 - i * 4, w, 190 + i);
  holzstoss(h, 116, 5, 4, 2, 6, 200, HOLZ_FRISCH);
  kiste(h, 160, 5, 28, 21, 205);
  h.form(kurve([[147, -16, 1], [173, -16, 1], [176, -4], [168, -7], [160, -3], [152, -6], [146, -2]], true, 4), { f: stimme(INDIGO, 0), rund: 3, ao: 0.5, aoR: 3 });
  seilrolle(h, -174, -30, 9, 210);
}

export function baustelle(): Haus {
  const h = new Haus(356, 184);
  fachwerk(h);
  deckung(h);
  geruest(h);
  lagerplatz(h);
  streu(h, -170, 170, 80, 215, HOLZ_FRISCH);
  fussgras(h, -172, 172, 90, 96, 7);
  return h;
}
