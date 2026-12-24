// Zotteln und kurzes Fell der Goblins als einzelne Pinselzüge. Winkel wie überall in Grad: 0 = hängt nach unten.
import { mix3, zufall, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { plus, richtung, type P2 } from './rig';

export interface Zottel { ort: P2; w: number; l: number; b: number; f: RGB; lk?: number; bieg?: number; deck?: number }
/** Zottel: Strich von der Wurzel zur Spitze, biegt sich um `bieg`; taucht nie in den Boden. */
export function zottel(b: Fellblatt, o: Zottel): void {
  const mitte = plus(o.ort, richtung(o.w, o.l * 0.5)), ende = plus(mitte, richtung(o.w + (o.bieg ?? 0), o.l * 0.5)), flach = ([x, y]: P2): P2 => [x, Math.min(-4, y)];
  b.haar([[...flach(o.ort), o.b], [...flach(mitte), o.b * 0.72], [...flach(ende), 0.8]], o.f, o.f, { lk: o.lk, deck: o.deck, nk: 0.8 });
}

export interface Pelz { n: number; seed: number; ort: (u: number, v: number) => P2; w: number; l: number; b: number; lk: number; dunkel: [RGB, RGB]; hell: [RGB, RGB]; anteil?: number }
/** Kurzes Fell auf einer Fläche; `anteil` = Anteil heller Haare. */
export function pelz(b: Fellblatt, o: Pelz): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const ort = o.ort(r(), r()), w = o.w + (r() - 0.5) * 46, l = o.l * (0.6 + r() * 0.8), bieg = (r() - 0.5) * 40, licht = r() < (o.anteil ?? 0.5), k = r();
    zottel(b, { ort, w, l, b: o.b * (0.6 + r() * 0.7), f: licht ? mix3(o.hell[0], o.hell[1], k * 0.75) : mix3(o.dunkel[0], o.dunkel[1], k), lk: o.lk * (0.8 + r() * 0.2), bieg, deck: 0.75 });
  }
}

export interface Reihe { n: number; seed: number; ort: (t: number, r: () => number) => P2; w: (t: number) => number; streu: number; l: P2; b: number; f: (k: number, r: () => number) => RGB; lk?: number; bieg?: number }
/** Reihe hängender Zotteln entlang einer Linie; `l` = kürzeste Länge und Zugabe. */
export function reihe(b: Fellblatt, o: Reihe): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const t = o.n > 1 ? i / (o.n - 1) : 0.5, ort = o.ort(t, r), w = o.w(t) + (r() - 0.5) * o.streu, l = o.l[0] + r() * o.l[1];
    zottel(b, { ort, w, l, b: o.b, f: o.f(r(), r), lk: o.lk, bieg: o.bieg });
  }
}
