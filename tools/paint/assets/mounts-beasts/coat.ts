// Fell der Reitwölfe: Farben je Art an der Ruhelage (Sattel dunkel, Flanke, heller Bauch) und Haarbüschel, die wie Schindeln vom Kopf zur Rute übereinander liegen.
import { fbm, glatt, hex, mix3, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';

export interface Pelz {
  /** Rücken und Nacken, Flanke, Bauch und Fang, Läufe vorn, Schatten im Fell, Haarspitzen im Licht. */
  sattel: RGB; flanke: RGB; bauch: RGB; lauf: RGB; tief: RGB; spitze: RGB;
  /** Rutenspitze, Kühle der abgewandten Seite. */
  quaste: RGB; fern: RGB;
  auge: RGB; augeHell: RGB; nase: RGB; ohr: RGB;
  /** Länge der Haare, 1 = Reitwolf. */
  zottig: number;
}
export const GRAU: Pelz = {
  sattel: hex('#4a443f'), flanke: hex('#8d8072'), bauch: hex('#d9c7a6'), lauf: hex('#857766'), tief: hex('#2c2726'), spitze: hex('#cfc3ad'), quaste: hex('#2a2625'), fern: hex('#2f333c'),
  auge: hex('#e89a2a'), augeHell: hex('#ffd878'), nase: hex('#17130f'), ohr: hex('#6b5046'), zottig: 1,
};
export const WEISS: Pelz = {
  sattel: hex('#d6e1ee'), flanke: hex('#eef4fa'), bauch: hex('#fbfdff'), lauf: hex('#f0f5fa'), tief: hex('#a2b6d0'), spitze: [1, 1, 1], quaste: hex('#f8fbff'), fern: hex('#7d92b0'),
  auge: hex('#6fd3f5'), augeHell: [0.9, 1, 1], nase: hex('#2a3140'), ohr: hex('#b39aa6'), zottig: 1.28,
};

/** Fellton an einer Stelle der Ruhelage; `k` = Helligkeit. */
export function fellton(p: Pelz, x: number, y: number, k = 1): RGB {
  const n = fbm(x / 46 + 9, y / 40 + 9, 3, 21) - 0.5, h = y + n * 90 - 26 * glatt(700, 900, x);
  let c = mix3(p.sattel, p.flanke, glatt(440, 560, h));
  c = mix3(c, p.bauch, glatt(610, 730, h) * glatt(880, 780, y));
  // Läufe: vorn hell, nach unten wieder dunkler getönt
  c = mix3(mix3(c, p.lauf, glatt(700, 820, y)), p.sattel, 0.42 * glatt(0.02, 0.2, n + 0.06) * glatt(700, 780, y));
  c = mix3(c, n > 0 ? p.spitze : p.tief, Math.abs(n) * 0.7);
  return [c[0] * k, c[1] * k, c[2] * k];
}
export const ferneSeite = (p: Pelz) => (x: number, y: number): RGB => mix3(fellton(p, x, y, 0.62), p.fern, 0.4);

/** Ein Büschel in der Ruhelage: Wurzel, Richtung (Bogenmaß, 0 = nach vorn, π = nach hinten), Länge, halbe Breite, Biegung. */
interface Bueschel { x: number; y: number; w: number; l: number; b: number; f: RGB; bg?: number }
export function bueschel(b: Figurenblatt, m: Abb, q: Bueschel): void {
  const v = q.w + (q.bg ?? 0), mx = q.x + Math.cos(q.w) * q.l * 0.5, my = q.y + Math.sin(q.w) * q.l * 0.5;
  b.zug([[q.x, q.y, q.b * 0.8], [mx, my, q.b], [mx + Math.cos(v) * q.l * 0.5, my + Math.sin(v) * q.l * 0.5, 0.7]], m, q.f);
}

/** Wo und wie ein Fellstück wächst: Büschel in Zeilen, der Kopf zuletzt, damit jedes das hintere überdeckt. */
interface Fellstueck {
  n: number;
  /** Lage für zwei Zufallszahlen: u längs (0 hinten), v quer (0 unten). */
  ort: (u: number, v: number) => [number, number];
  w: (x: number, y: number) => number; l: number; b: number;
  /** Anteil heller und dunkler Haare. */
  hell: number; dunkel: number; bg?: number;
}
export function felle(b: Figurenblatt, m: Abb, p: Pelz, r: () => number, s: Fellstueck): void {
  const alle = Array.from({ length: s.n }, () => {
    const [x, y] = s.ort(r(), r());
    return { x, y, z: r(), k: r(), d: r() };
  }).sort((a, c) => a.x - 0.8 * a.y - c.x + 0.8 * c.y);
  for (const { x, y, z, k, d } of alle) {
    const grund = fellton(p, x, y, 0.86 + 0.28 * d), f = k < s.hell ? mix3(grund, p.spitze, 0.35 + 0.5 * z) : k > 1 - s.dunkel ? mix3(grund, p.tief, 0.3 + 0.5 * z) : grund;
    bueschel(b, m, { x, y, w: s.w(x, y) + (z - 0.5) * 0.5, l: s.l * p.zottig * (0.7 + 0.6 * d), b: s.b * (0.8 + 0.4 * k), f, bg: s.bg ?? 0.18 });
  }
}
