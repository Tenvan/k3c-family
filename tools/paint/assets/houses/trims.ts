// Zierat, der mit den Stufen dazukommt: Kristallnester mit Lichtschein, Wimpel und Banner des Königshauses.
import { KRISTALLLICHT, type Stoff } from '../shared/build/materials';
import { banner as tuch, wimpel as fahne } from '../shared/build/cloth';
import { druse } from '../shared/build/crystals';
import type { Haus } from './sheet';

/** Nest aus drei bis fünf Kristallen mit kleinem Lichtschein. */
export function kristalle(h: Haus, x: number, y: number, hoch: number, s: number, o: { n?: number; k?: number; r?: number; name?: string } = {}): void {
  const n = o.n ?? 3, k = o.k ?? 1;
  druse(h, x, y, hoch * 0.16 * (n - 1), hoch, n, s, k);
  h.licht(x, y - hoch * 0.6, o.r ?? hoch * 2.4, 0.22 * k, o.name, KRISTALLLICHT);
}

/** Wimpel an einer Stange; weht wie Rauch und Funken nach rechts. */
export function wimpel(h: Haus, x: number, y: number, hoch: number, lang: number, s: number, st: Stoff): void {
  fahne(h, { x, y, h: hoch, l: lang, seed: s, knauf: st.zier.h });
}

/** Hängendes Banner mit Goldsaum und Krone, b breit. */
export function banner(h: Haus, x: number, y: number, b: number, hoch: number, s: number): void {
  tuch(h, { x, y, w: b / 2, h: hoch, seed: s });
}
