// Aufbauten auf dem Dach: Dachreiter mit Lichtluke, Gaube, Zeltdach mit Spitze.
import { glied, kurve, rausch, type Pt } from '../../core';
import { stimme, type Stoff } from '../shared/build/materials';
import { fenster, licht } from './openings';
import { ortgang } from './roofs';
import type { Haus } from './sheet';
import { balken, bretter } from './timber';
import { DUNKELHOLZ, GEBAELK, patina, type Nr } from './tones';
import { kristalle } from './trims';

/** Zeltdach in Vorderansicht: Spitze (x, y0), Traufe y1, halbe Breite b; leicht geschweift, mit Graten und Knauf. */
export function zeltdach(h: Haus, x: number, y0: number, y1: number, b: number, st: Stoff, s: number): void {
  const hoch = y1 - y0, blechern = st.deckung === 'blech', p: Pt[] = [[x, y0, 1], [x + b * 0.4, y0 + hoch * 0.52], [x + b, y1, 1], [x, y1 + 2.4], [x - b, y1, 1], [x - b * 0.4, y0 + hoch * 0.52]];
  h.dunkle([[x - b * 0.8, y1], [x + b * 0.8, y1], [x + b * 0.8, y1 + 6], [x - b * 0.8, y1 + 6]], 0.5, 3);
  h.form(kurve(p, true, 6), { f: blechern ? patina(s, 0.85) : (a, c) => stimme(st.dach, (rausch(a / 4, c / 3, s) - 0.42) * 1.7), rund: b * 0.5, ao: 0.5, aoR: 4, glanz: blechern ? 0.45 : 0.3, win: (a) => 1.57 - ((a - x) / b) * 0.7 }).neige(0, -0.2);
  for (const q of [-0.42, 0.42]) h.wulst(glied([[x, y0 + 3, 0.4], [x + q * b * 0.42, y0 + hoch * 0.52, 0.6], [x + q * b, y1, 0.8]]), 1, 1, 0.2);
  h.strich([[x, y0 + 3, 1.9], [x, y0 - 8, 0.6]], stimme(st.zier, 0.1), { glanz: st.zierGlanz });
  h.strich([[x, y0 - 1, 2.3], [x, y0 - 1.6, 2.3]], stimme(st.zier, 0.5), { glanz: st.zierGlanz });
}

/** Dachreiter auf dem First bei (x, y): Bretterkasten mit warmer Luke und Zeltdach; auf Stufe 5 mit Kristall. */
export function dachreiter(h: Haus, x: number, y: number, b: number, st: Stoff, s: number, leuchtet = true): void {
  const hoch = b * 1.15, g = GEBAELK[st.nr as Nr], w = b / 2;
  bretter(h, [x - w, x + w], () => y - hoch, () => y + 5, s, DUNKELHOLZ, { breit: 6 });
  if (leuchtet) {
    licht(h, [[x - w * 0.5, y - 2, 1], [x - w * 0.5, y - hoch + 5, 1], [x + w * 0.5, y - hoch + 5, 1], [x + w * 0.5, y - 2, 1]], [x, y - hoch * 0.4, b * 0.7], 0.85);
    for (let i = 0; i < 3; i++) balken(h, [x - w * 0.6, y - 5 - i * 5, x + w * 0.6, y - 5 - i * 5], 1, s + i, g, { ao: 0.3, aoR: 1 });
    h.licht(x, y - hoch * 0.4, b * 1.9, 0.4);
  }
  for (const q of [-1, 1]) balken(h, [x + q * w, y + 5, x + q * w, y - hoch], 2, s + 5 + q, g);
  zeltdach(h, x, y - hoch - b * 0.95, y - hoch + 1, w + 7, st, s + 8);
  if (st.nr === 5) kristalle(h, x, y - hoch - b * 0.9, b * 0.85, s + 9, { n: 3 });
}

/** Gaube: kleiner Giebel mit Fenster in der Dachfläche; (x, y) = Mitte der Fensterbank. */
export function gaube(h: Haus, x: number, y: number, b: number, st: Stoff, s: number): void {
  const w = b / 2, traufe = y - b * 0.72, spitze = traufe - b * 0.52, g = GEBAELK[st.nr as Nr];
  h.dunkle([[x - w - 4, traufe - 4], [x + w + 4, traufe - 4], [x + w + 4, y + 4], [x - w - 4, y + 4]], 0.5, 4);
  bretter(h, [x - w, x + w], (X) => spitze + (Math.abs(X - x) / w) * (traufe - spitze), () => y, s, g, { breit: 6 });
  fenster(h, x, y - b * 0.4, b * 0.56, b * 0.62, st, s + 1);
  ortgang(h, { x, b: w, traufe, spitze, ueber: 5 }, st, s + 2);
}
