// Haar aus einzelnen Strähnen: Mähne am Kamm, Schopf und Schweif. Der Ansatz sitzt fest, die Spitzen schwingen mit dem Gang.
import { mix, mix3, type Gl, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import { TAU } from '../king/measures';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';

/** Punkt auf einem Linienzug, t = 0..1. */
export const auf = (z: P2[], t: number): P2 => {
  const i = Math.min(z.length - 2, Math.floor(t * (z.length - 1))), f = t * (z.length - 1) - i;
  return [mix(z[i][0], z[i + 1][0], f), mix(z[i][1], z[i + 1][1], f)];
};
/** Haarfarben: Schatten, Mitte, Licht. */
export type Haar = [RGB, RGB, RGB];
/** Farbe einer Strähne, v = 0 dunkel bis 1 hell. */
export const ton = ([a, b, c]: Haar, v: number): RGB => (v < 0.5 ? mix3(a, b, v * 2) : mix3(b, c, v * 2 - 1));

export interface Maehne {
  /** Kammlinie vom Genick zum Widerrist, Zahl der Strähnen, Länge und Breite. */
  kamm: P2[]; zahl: number; lang: (t: number) => number; dick: number;
  /** Fall nach hinten je Länge, Ausschlag der Wellen in der Strähne. */
  fall: (t: number) => number; locke: number;
  haar: Haar;
}
/** Strähnen von hinten nach vorn übereinander; jede hat eine eigene Welle, die beim Gehen durchläuft. */
export function maehne(b: Figurenblatt, h: Haltung, r: () => number, m: Maehne): void {
  b.teil('maehne');
  for (let i = 0; i < m.zahl; i++) {
    const t = (i * 0.618) % 1, lage = i / m.zahl, [x, y] = auf(m.kamm, t), l = m.lang(t) * (0.72 + r() * 0.42), ph = r(), schraeg = m.fall(t) + (r() - 0.5) * 0.28, w = m.dick * (0.7 + r() * 0.6), n = 6;
    const p = Array.from({ length: n }, (_v, j): Gl => {
      const s = j / (n - 1), q = m.locke * s * Math.sin(TAU * (ph + s * 0.72)), bogen = 16 * Math.sin(Math.PI * Math.min(1, s * 1.6));
      return [...h.maehne(x + 7 - schraeg * l * s - bogen + q, y - 5 * Math.sin(Math.PI * Math.min(1, s * 3)) + l * s, s ** 1.4), j === n - 1 ? 0.7 : w * (0.85 + 0.3 * Math.sin(Math.PI * s))];
    });
    b.strich(p, ton(m.haar, Math.min(1, 0.12 + lage * 0.5 + r() * 0.42)), { rund: w * 1.1, ao: 0.16, aoR: 5 });
  }
}

/** Strähnen entlang einer Mittellinie (Schweif, Quaste); `breit` fächert sie zur Mitte hin auf. */
export interface Strang { linie: P2[]; zahl: number; breit: (s: number) => number; dick: number; locke: number; haar: Haar }
export function strang(b: Figurenblatt, m: Abb, r: () => number, o: Strang): void {
  const n = 7;
  for (let i = 0; i < o.zahl; i++) {
    const v = ((i * 0.618) % 1) * 2 - 1, lage = i / o.zahl, ph = r(), ende = 0.78 + r() * 0.26, w = o.dick * (0.7 + r() * 0.6);
    const p = Array.from({ length: n }, (_v, j): Gl => {
      const s = (j / (n - 1)) * ende, [x, y] = auf(o.linie, Math.min(1, s)), [x2, y2] = auf(o.linie, Math.min(1, s + 0.02)), [x1, y1] = auf(o.linie, Math.max(0, s - 0.02)), d = Math.hypot(x2 - x1, y2 - y1) || 1;
      const q = v * o.breit(s) + o.locke * s * Math.sin(TAU * (ph * 0.3 + s * 1.15)), lang = Math.max(0, s - 1) * 300;
      return [...m(x - ((y2 - y1) / d) * q + ((x2 - x1) / d) * lang, y + ((x2 - x1) / d) * q + ((y2 - y1) / d) * lang), j === n - 1 ? 0.7 : w * (0.8 + 0.4 * Math.sin(Math.PI * s))];
    });
    b.strich(p, ton(o.haar, Math.min(1, lage * 0.5 + r() * 0.5)), { rund: w * 1.1, ao: 0.14, aoR: 5 });
  }
}
