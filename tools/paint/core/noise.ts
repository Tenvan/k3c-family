// Zufall und Rauschen aus Seeds: gleiche Eingabe, gleiches Bild. Keine andere Zufallsquelle in tools/paint.
import { mix } from './color';

/** Zufallsfolge (mulberry32). */
export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const weg = (f: number) => f * f * (3 - 2 * f);

/** Wertrauschen 0..1; mit `periode` (ganze Zellen) wiederholt es sich in x ohne Naht. */
export function rausch(x: number, y: number, seed = 0, periode = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = weg(x - xi), v = weg(y - yi);
  const a = periode ? ((xi % periode) + periode) % periode : xi;
  const b = periode ? (a + 1) % periode : xi + 1;
  const oben = mix(hash2(a, yi, seed), hash2(b, yi, seed), u);
  return mix(oben, mix(hash2(a, yi + 1, seed), hash2(b, yi + 1, seed), u), v);
}

/** Fraktales Rauschen 0..1. */
export function fbm(x: number, y: number, oktaven = 4, seed = 0): number {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oktaven; i++) {
    s += a * rausch(x, y, seed + i * 17);
    n += a;
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return s / n;
}

/** Fraktales Rauschen, das sich in x nach `breite` Punkten ohne Naht wiederholt; `sx`, `sy` sind die Zellgrößen in Punkten. */
export function ringfbm(x: number, y: number, breite: number, sx: number, sy: number, oktaven = 4, seed = 0): number {
  const zellen = Math.max(1, Math.round(breite / sx));
  let s = 0, a = 0.5, n = 0, k = 1;
  for (let i = 0; i < oktaven; i++) {
    s += a * rausch(((x / breite) * zellen + i * 5) * k, (y / sy) * k + i * 7.3, seed + i * 17, zellen * k);
    n += a;
    a *= 0.5;
    k *= 2;
  }
  return s / n;
}
