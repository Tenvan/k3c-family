// Fell des Wolfs: Farben je Art, Büschel in Spielgröße (weniger, dafür kräftiger) und Lagen entlang einer Gelenkkette.
import { glatt, hex, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import { bueschel, type Bueschel, type Fellblatt } from './fur';
import type { P2 } from './rig';

export interface Wolfsart {
  fell: RGB; tief: RGB; sattel: RGB; hell: RGB; silber: RGB; maske: RGB;
  /** Grundton des Nackenkamms. */
  kamm: RGB;
  /** Anteil silberner Strähnen, Länge der Mähne (1 = einfacher Wolf). */
  glanz: number; maehne: number;
  /** Eingerissenes Ohr und glühende Narben des Leittiers. */
  narben: boolean;
}
export const WOLF: Wolfsart = { fell: hex('#5a6890'), tief: hex('#232a44'), sattel: hex('#39436a'), hell: hex('#94a5cc'), silber: hex('#e4eefc'), maske: hex('#a3b0d0'), kamm: hex('#39436a'), glanz: 0.09, maehne: 1, narben: false };
export const ALPHA: Wolfsart = { fell: hex('#4c4f68'), tief: hex('#1b1c2e'), sattel: hex('#2c2d46'), hell: hex('#b4bccf'), silber: hex('#f4f2ee'), maske: hex('#c2c4cc'), kamm: hex('#a4a9bb'), glanz: 0.3, maehne: 1.55, narben: true };

export type Zufall = () => number;
/** Büschel in Spielgröße. */
export const bueschelchen = (b: Fellblatt, r: Zufall, q: Bueschel) => bueschel(b, r, { ...q, l: q.l * 1.22, b: q.b * 1.45, n: Math.min(2, q.n ?? 2) });

/** Punkt an einer Gelenkkette: s = Lage 0..n, q = Abstand quer (+ = Vorderseite). */
export function an(k: P2[], s: number, q: number): P2 {
  const n = k.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(s))), t = s - i, richt = (j: number): P2 => {
    const c = k[j], d = k[j + 1], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1;
    return [(d[0] - c[0]) / l, (d[1] - c[1]) / l];
  };
  let d = richt(i);
  const nachbar = t > 0.7 && i < n - 1 ? { e: richt(i + 1), w: (t - 0.7) / 0.6 } : t < 0.3 && i > 0 ? { e: richt(i - 1), w: (0.3 - t) / 0.6 } : null;
  if (nachbar) d = [mix(d[0], nachbar.e[0], nachbar.w), mix(d[1], nachbar.e[1], nachbar.w)];
  const l = Math.hypot(d[0], d[1]) || 1;
  return [k[i][0] + (k[i + 1][0] - k[i][0]) * t + (d[1] / l) * q, k[i][1] + (k[i + 1][1] - k[i][1]) * t - (d[0] / l) * q];
}
/** Glied entlang der Kette aus [Lage, quer, halbe Breite]. */
export const entlang = (k: P2[], p: Gl[]): Gl[] => p.map(([s, q, w]) => [...an(k, s, q), w]);
export function richtungAn(k: P2[], s: number): number {
  const a = an(k, Math.max(0, s - 0.12), 0), b = an(k, Math.min(k.length - 1, s + 0.12), 0);
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}
/** Kontur aus [Lage, Vorderseite, Rückseite]: Knie, Achillessehne und Fersenhöcker bleiben kantig; die Läufe werden nach unten kräftiger. */
export function kontur(k: P2[], p: Gl[]): P2[] {
  const f = (s: number) => 1 + 0.32 * glatt(k.length - 3.2, k.length - 2.4, s);
  return kurve([...p.map(([s, v]) => an(k, s, v * f(s)) as Pt), ...[...p].reverse().map(([s, , h]) => an(k, s, -h * f(s)) as Pt)], true, 6);
}

/** Zottige Lagen auf einem Laufstück, von unten nach oben gelegt. */
export interface Zotten { n: number; von: number; bis: number; breit: (s: number) => number; w: (s: number, v: number) => number; l: (s: number, v: number) => number; nah: boolean; deck?: number }
export function zotten(b: Fellblatt, a: Wolfsart, k: P2[], r: Zufall, o: Zotten): void {
  for (let i = 0; i < o.n; i++) {
    const s = o.bis + (o.von - o.bis) * (i / o.n), v = 2 * r() - 1, R = r(), licht = R < a.glanz ? a.silber : R < 0.55 ? a.hell : a.fell;
    bueschelchen(b, r, {
      ort: an(k, s, o.breit(s) * v), w: o.w(s, v) + (r() - 0.5) * 0.42, l: o.l(s, v) * (0.75 + 0.5 * r()), b: 5.8,
      grund: o.nah ? mix3(a.sattel, a.fell, r()) : mix3(a.tief, a.sattel, r() * 0.9), licht: o.nah ? licht : mix3(a.sattel, a.fell, 0.8), nk: 0.34, deck: o.deck ?? 0.88, bg: 0.14, lk: o.nah ? 1 : 0.55,
    });
  }
}
