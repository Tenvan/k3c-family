// Rumpf des Schiffs als gewölbte Fläche: Lage (s, u) mit s vom Heck (0) zum Bug (1) und u vom Kiel (0) zur Reling (1).
// Aus ihr entstehen Spanten, Planken, Barghölzer und Farbgänge, damit alle Baustufen denselben Umriss haben.
import { fbm, glied, klemme, kurve, mix, mix3, zufall, type Gl, type Pt } from '../../core';
import { stimme, type Ton } from '../shared/build/materials';
import type { Haus } from './sheet';
import { maser } from './tones';

/** Höhe des Decks über dem Kiel; die Fracht steht im Spiel genau dort (66 Spielpixel = 93 Punkte). */
export const DECK = -94;
export const HECK = -276, BUG = 262;

export class Rumpf {
  /** `hub` hebt den Rumpf auf die Stapelklötze. */
  constructor(readonly h: Haus, readonly hub: number) {}

  /** Punkt der Außenhaut. */
  p(s: number, u: number): [number, number] {
    const l = mix(-236, HECK, u), r = 168 + (BUG - 168) * u ** 0.62, x = mix(l, r, s), a = Math.max(0, (-x - 120) / 156), b = Math.max(0, (x - 118) / 144);
    const oben = DECK - 34 * a ** 1.7 - 44 * b ** 1.8, unten = -3 - 16 * a ** 2.4 - 7 * b ** 2;
    return [x, mix(unten, oben, u) - this.hub];
  }

  /** Linie auf der Außenhaut bei Höhe u, Halbmesser d. */
  linie(u: number, d: number, s0 = 0, s1 = 1, n = 14): Gl[] {
    return Array.from({ length: n + 1 }, (_v, i) => [...this.p(s0 + ((s1 - s0) * i) / n, u), d]);
  }

  /** Fläche zwischen zwei Höhen. */
  gang(u0: number, u1: number, s0 = 0, s1 = 1): Pt[] {
    const n = 14, r: Pt[] = [];
    for (let i = 0; i <= n; i++) r.push([...this.p(s0 + ((s1 - s0) * i) / n, u1), i % n ? 0 : 1]);
    for (let i = n; i >= 0; i--) r.push([...this.p(s0 + ((s1 - s0) * i) / n, u0), i % n ? 0 : 1]);
    return r;
  }

  /** Beplankt den Rumpf von u0 bis u1; gibt der Haut unten Schatten und an Bug und Heck die Wölbung. */
  planken(u0: number, u1: number, n: number, t: Ton, seed: number): void {
    const h = this.h, r = zufall(seed);
    h.form(kurve(this.gang(u0, u1), true, 2), { f: stimme(t, -1), rund: 3, ao: 0.5, aoR: 6, win: 0 });
    for (let i = 0; i < n; i++) {
      const a = mix(u0, u1, i / n), b = mix(u0, u1, (i + 1) / n), hell = (r() - 0.5) * 0.9;
      h.form(kurve(this.gang(a + 0.004, b - 0.004), true, 2), { f: maser(seed + i, t, 0, hell), rund: 2.2, ao: 0.35, aoR: 1.6, win: 0 });
      h.neige(0, 0.2 * (1 - (a + b) / 2) - 0.08);
      for (let s = 0.05 + r() * 0.12; s < 0.98; s += 0.16 + r() * 0.12) {
        const o = this.p(s, b - 0.01), v = this.p(s, a + 0.01);
        h.strich([[o[0], o[1], 0.45], [v[0], v[1], 0.45]], stimme(t, -1), { ao: 0 });
        for (const q of [-3, 3]) for (const w of [0.3, 0.7]) h.strich([[o[0] + q, mix(o[1], v[1], w), 0.55], [o[0] + q + 0.2, mix(o[1], v[1], w), 0.55]], stimme(t, -0.8), { ao: 0 });
      }
    }
    for (const q of [0, 1]) h.waehle(this.gang(u0, u1, q ? 0.76 : 0, q ? 1 : 0.13).map(([x, y]) => [x, y])).neige(q ? 0.42 : -0.4, 0);
  }

  /** Farbiger Gang über den Planken. */
  farbe(u0: number, u1: number, t: Ton, seed: number): void {
    const f = (x: number, y: number) => stimme(t, (fbm(x / 22, y / 4, 3, seed) - 0.5) * 1.6);
    this.h.form(kurve(this.gang(u0, u1), true, 2), { f, rund: 1.6, ao: 0.35, aoR: 1.6, win: 0 }).neige(0, 0.02);
  }

  /** Bargholz: kräftige Leiste entlang der Haut. */
  leiste(u: number, d: number, t: Ton, seed: number, glanz = 0): void {
    this.h.form(glied(this.linie(u, d), 4), { f: maser(seed, t, 0, 0.2), rund: d * 0.8, ao: 0.5, aoR: 3, win: 0, glanz });
  }

  /** Spant: vom Kiel über die Kimm zur Reling; `innen` = die abgewandte Seite. */
  spant(s: number, t: Ton, seed: number, innen = false): void {
    const [x, y] = this.p(s, 0), [X, Y] = this.p(s, 1), v = innen ? 0.34 : -0.34, b = (y - Y) * v * 0.5, ende = Y - 7;
    this.h.form(glied([[mix(x, X, 0.1) , y + 1, 4], [x + (X - x) * 0.2 - b * 0.7, mix(y, ende, 0.2), 3.8], [mix(x, X, 0.55) - b, mix(y, ende, 0.55), 3.4], [X - b * 0.8, ende, 3]]), { f: maser(seed, t, 1.57, innen ? -0.7 : 0.1), rund: 2.8, ao: 0.5, aoR: 3, win: 1.57, lk: innen ? 0.7 : 1 });
  }

  /** Kiel mit Achtersteven und geschwungenem Vorsteven. */
  kiel(t: Ton, seed: number): void {
    const h = this.h, q = -this.hub, steven = (s: number, us: number[]): Gl[] => us.map((u) => { const [x, y] = this.p(s, u); return [x + (s ? 1.5 : -1.5), y, 5.2]; }), f = (i: number, w: number) => ({ f: maser(seed + i, t, w, 0.15), rund: 4, ao: 0.5, aoR: 4, win: w });
    h.form(glied([[-244, -1 + q, 4.6], [-60, -1 + q, 5], [170, -2 + q, 5]]), f(0, 0));
    h.form(glied([[-236, 0 + q, 5], ...steven(0, [0.1, 0.5, 0.95]), [-279, -140 + q, 4.4]]), f(1, 1.8));
    h.form(glied([[160, -1 + q, 5], ...steven(1, [0.04, 0.12, 0.25, 0.42, 0.62, 0.82, 0.98]), [266, -150 + q, 4.4]]), f(2, -1));
  }

  /** Nasser, bemooster Unterwasserteil: dunkelt die Haut bis zur Wasserlinie. */
  nass(): void {
    const g = this.gang(0, 0.34).map(([x, y]) => [x, y] as [number, number]);
    this.h.form(g, { f: (x, y) => mix3([0.13, 0.22, 0.2], [0.27, 0.38, 0.26], klemme(fbm(x / 9, y / 5, 3, 4) * 1.6 - 0.3)), a: 0.45, rund: 0.5, ao: 0 });
    this.h.dunkle(g, 0.1, 7);
  }
}
