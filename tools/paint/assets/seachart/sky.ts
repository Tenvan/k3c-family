// Abendhimmel über dem Meer: Farben nach Höhe und Abstand zur Sonne, Wolkenbänke, ferne Inseln im Dunst.
import { Bild, fbm, glatt, hex, klemme, mix, mix3, ringfbm, verlauf, type RGB } from '../../core';

const HOEHE: [number, RGB][] = [[0, hex('#ffd79a')], [0.1, hex('#f7b27a')], [0.24, hex('#d58f86')], [0.45, hex('#8a7aa0')], [0.75, hex('#3f5f8a')], [1, hex('#1f3f66')]];
const KUEHL: [number, RGB][] = [[0, hex('#e3b9a0')], [0.12, hex('#b9949e')], [0.3, hex('#7d7fa6')], [0.6, hex('#41608c')], [1, hex('#1d3c62')]];

/** Himmelsfarbe: `hoch` 0 am Horizont bis 1 im Zenit, `nah` 0..1 Nähe zur Sonne. */
export function himmel(hoch: number, nah: number): RGB {
  const f = mix3(verlauf(KUEHL, hoch), verlauf(HOEHE, hoch), nah), g = nah ** 3 * glatt(0.35, 0, hoch) * 0.35;
  return [f[0] + g, f[1] + g * 0.72, f[2] + g * 0.3];
}

/** Wolkenbänke am Himmel, unten von der Sonne angestrahlt. */
function wolken(f: RGB, x: number, y: number, hh: number, nah: number): RGB {
  const v = y / hh, d = fbm(x / 170, y / 34 + 3, 5, 41) + 0.12 * Math.sin(x / 300 + 1), k = glatt(0.5, 0.66, d + (v - 0.5) * 0.12);
  const unten = fbm(x / 170, (y + 9) / 34 + 3, 5, 41), licht = klemme(0.45 + (d - unten) * 5 + (v - 0.5) * 0.5);
  return mix3(f, mix3(hex('#6d6488'), mix3(hex('#e9a184'), hex('#ffe0a4'), nah), licht), k * 0.8);
}

/** Schattenriss ferner Inseln über dem Horizont in Punkten, nahtlos nach `w`; `lage` = 0 fern, 1 nah. */
function kamm(x: number, w: number, lage: number, seed: number): number {
  const a = ringfbm(x, 1.5, w, 150 + lage * 90, 1, 3, seed), zack = ringfbm(x, 4, w, 26, 1, 3, seed + 3);
  const h = Math.max(0, a - 0.52) * (150 + lage * 70) * (0.6 + zack * 0.9);
  return h / (1 + h / 90);
}

/** Streifen ferner Küsten im Dunst, w × h Punkte, unten der Horizont. Waagerecht nahtlos, zieht langsam mit. */
export function malekueste(w: number, h: number): Bild {
  return new Bild(w, h).fuelle((x, y) => {
    let f: RGB = [0, 0, 0], a = 0;
    for (const [lage, seed] of [[0, 71], [1, 88]]) {
      const hoch = Math.min(h - 6, kamm(x, w, lage, seed)), ab = h - y;
      if (hoch <= 1.5 || ab > hoch) continue;
      const seite = klemme((hoch - kamm(x - 22, w, lage, seed)) * 0.02), berg = mix3(mix3(hex('#6c7597'), hex('#56628a'), lage), hex('#f0b394'), seite * 0.6), d = mix(0.5, 0.72, lage) * glatt(0, 1.6, hoch - ab) * (1 - 0.45 * glatt(hoch * 0.7, 0, ab)) * glatt(0, 12, ab);
      f = mix3(f, berg, d / (a + d - a * d));
      a = a + d - a * d;
    }
    return a > 0.004 ? [...f, a] : null;
  });
}

/** Dunst am Horizont, in dem Meer und Himmel ineinanderlaufen. */
export const horizontdunst = (nah: number): RGB => mix3(hex('#c9a3a0'), hex('#ffcf96'), nah);

/** Farbe des Saums zwischen Himmel und Meer im Abstand `dx` zur Sonne: Himmel, Küstenfuß und Wasser laufen alle in sie hinein. */
export function saumfarbe(dx: number): RGB {
  const f = horizontdunst(klemme(1 - Math.abs(dx) / 900)), g = Math.exp(-((dx / 170) ** 2));
  return [f[0] + 0.1 * g, f[1] + 0.08 * g, f[2] + 0.09 * g];
}

/** Überstrahltes Licht bleibt warm: Was heller als Weiß wäre, geht nach warmem Weiß, ohne vorher ins Grüngelbe zu kippen. */
function strahle(f: RGB): RGB {
  const hell = Math.max(...f);
  return hell > 1 ? mix3([f[0] / hell, f[1] / hell, f[2] / hell], [1, 0.98, 0.88], 1 - hell ** -3.2) : f;
}

/** Himmelsstreifen von 0 bis zum Horizont `hh`; Sonne bei (sx, sy). */
export function himmelsbild(x: number, y: number, hh: number, sx: number, sy: number): RGB {
  const hoch = klemme((hh - y) / hh), weit = Math.hypot((x - sx) / 720, (y - sy) / 420), nah = klemme(1 - weit) ** 1.3;
  let f = wolken(himmel(hoch * 0.62, klemme(nah + 0.2)), x, y, hh, nah);
  const d = Math.hypot(x - sx, y - sy), schein = Math.exp(-d / 95) * 0.75 + Math.exp(-d / 26) * 0.6;
  f = [f[0] + schein, f[1] + schein * 0.78, f[2] + schein * 0.22];
  return mix3(strahle(f), saumfarbe(x - sx), glatt(34, 0, hh - y) * 0.85);
}
