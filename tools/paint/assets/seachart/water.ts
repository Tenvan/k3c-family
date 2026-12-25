// Wasser rund um eine Insel: helle Untiefen, Brandungssäume, Schatten und dunkles Spiegelbild. Liegt halb durchsichtig unter dem Land und passt auf jedes Meer.
import { fbm, glatt, klemme, mix, mix3, type Bild, type RGB } from '../../core';
import { wasserpunkt, type Fenster, type Sichtbild } from './render';
import type { Hoehe } from './terrain';

const MEER: Record<'flach' | 'tief' | 'schaum', RGB> = { flach: [0.44, 0.72, 0.66], tief: [0.1, 0.36, 0.44], schaum: [1, 0.93, 0.82] };

/** Brandung: gebrochene Linien entlang der Tiefenlinien. */
function brandung(d: number, x: number, z: number, keim: number): number {
  const w = fbm(x / 22, z / 22, 3, keim) - 0.5, r = fbm(x / 6, z / 4, 2, keim + 2);
  let a = (1 - glatt(0, 3.4, d + w * 3)) * 0.95;
  for (const [lage, breit, k] of [[7.5, 1.5, 0.8], [15, 1.3, 0.5], [25, 1.2, 0.3]]) a = Math.max(a, k * klemme(1 - Math.abs(d + w * 11 - lage) / breit) * glatt(0.4, 0.62, r));
  return a;
}

/** Malt das Wasser hinter das Landbild `land` (gleiche Größe wie die Sicht). */
export function umspuele(land: Bild, q: Sichtbild, f: Fenster, h: Hoehe, keim: number): void {
  const { w, d } = land;
  for (let y = 0; y < land.h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = d[i + 3];
    if (a >= 0.999) continue;
    const p = wasserpunkt(f, x + 0.5, y + 0.5), tief = -h(p[0], p[2]);
    if (tief > 92) continue;
    const t = Math.max(0, tief), schaum = brandung(t, p[0], p[2], keim) * glatt(80, 40, t), hell = q.licht([p[0], 0.5, p[2]], [0, 1, 0]);
    // Rand läuft unregelmäßig aus, damit nie ein Oval zu sehen ist
    const zipfel = (fbm(p[0] / 40, p[2] / 26, 3, keim + 5) - 0.5) * 46, rand = glatt(84, 18, t + zipfel) * glatt(92, 74, t);
    const flach = glatt(34, 0, t + (fbm(p[0] / 15, p[2] / 15, 2, keim + 8) - 0.5) * 16);
    let c = mix3(MEER.tief, MEER.flach, flach);
    const wisch = Math.round((fbm(p[0] / 3, p[2] / 9, 2, 6) - 0.5) * 16 * f.S), sx = Math.max(0, Math.min(w - 1, x + wisch)), spiegel = q.form[Math.max(0, y - Math.round(5 * f.S + t * 0.7 * f.S)) * w + sx] ? 0.34 * glatt(30, 2, t) : 0;
    c = mix3(c, [0.06, 0.13, 0.17], Math.max(spiegel, (1 - hell) * 0.62));
    c = mix3(c, mix3([0.6, 0.66, 0.72], MEER.schaum, hell), schaum);
    const deck = klemme(Math.max(rand * mix(0.5, 0.85, flach), (1 - hell) * 0.5 * glatt(80, 30, t), schaum)) * glatt(0, 34 * f.S, Math.min(x, y, w - x, land.h - y)), frei = (1 - a) * deck;
    for (let k = 0; k < 3; k++) d[i + k] += c[k] * frei;
    d[i + 3] = a + frei;
  }
}
