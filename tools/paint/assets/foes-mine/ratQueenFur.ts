// Fell und Haut der Ratten-Königin: fettige Strähnen in Lagen, kahle rosige Stellen, geringelte Haut an Schwanz und Pfoten.
import { fbm, hex, klemme, mix3, type RGB } from '../../core';
import { bueschel, type Bueschel, type Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const FELL = hex('#75655c');
export const FELL_D = hex('#2b2426');
export const FELL_H = hex('#b39f8b');
export const FELL_S = hex('#ddd0ba');
export const BAUCH = hex('#a58f78');
export const BAUCH_D = hex('#584840');
export const HAUT = hex('#b98479');
export const HAUT_D = hex('#5b3a3c');
export const HAUT_H = hex('#dcb0a0');
export const HORN = hex('#d9cba6');

/** Nackte Haut mit Flecken, Muster am Punkt o. */
export const haut = ([ox, oy]: P2, seed: number): Farbe => (x, y): RGB => {
  const n = fbm((x - ox) / 46 + 40, (y - oy) / 40 + 40, 3, seed), k = fbm((x - ox) / 15 + 70, (y - oy) / 15 + 70, 2, seed + 3);
  return mix3(mix3(HAUT_D, HAUT, klemme(n * 1.7 - 0.2)), HAUT_H, 0.6 * klemme((k - 0.55) * 4));
};

export interface Straehne { ort: P2; w: number; l: number; b: number; /** 0 dunkel .. 1 hell. */ ton: number; bauch?: number; lk?: number; nk?: number; bg?: number; deck?: number }
/** Fell, das den Boden erreicht, legt sich zur Seite, statt gerade abgeschnitten zu sein: Richtung und Biegung an der Stelle y. */
function gelegt(o: Straehne): { w: number; bg: number } {
  const bg = o.bg ?? -0.2, platz = -5 - o.ort[1], tief = Math.sin(o.w + bg * 0.5) * o.l;
  if (tief <= platz) return { w: o.w, bg };
  const flach = Math.asin(klemme(platz / o.l, -0.15, 1)), rechts = Math.cos(o.w) > 0;
  return { w: rechts ? flach : Math.PI - flach, bg: rechts ? -0.12 : 0.12 };
}
/** Eine Strähne aus dunklem Grund und zwei hellen Haaren; `bauch` mischt das blasse Bauchfell bei. */
export function straehne(b: Fellblatt, r: () => number, o: Straehne): void {
  const k = o.bauch ?? 0, z = r(), grund = mix3(mix3(FELL_D, FELL, o.ton), mix3(BAUCH_D, BAUCH, o.ton), k), licht = mix3(z < 0.12 ? FELL_S : mix3(FELL, FELL_H, 0.3 + 0.7 * o.ton), mix3(BAUCH, FELL_S, 0.5 * r()), k);
  const q: Bueschel = { ort: o.ort, ...gelegt(o), l: o.l, b: o.b, grund, licht, n: 2, nk: o.nk ?? 0.42, lk: o.lk, deck: o.deck ?? 0.92 };
  bueschel(b, r, q);
}
