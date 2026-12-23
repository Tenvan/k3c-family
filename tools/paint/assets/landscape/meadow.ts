// Wiese als Panorama, Art „gras“: Rot = Ton im tiefen Schatten, Grün = Zuwachs bei vollem Bodenlicht.
import { klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH } from './common';
import { NARBE, WIESE } from './shoreline';
import { Tonbild } from './toneImage';

const OBEN = 572;
const HOEHE = 100;

/** Ein Halm oder ein liegender Strich der Wiese; t = 0 hinten, 1 vorn an der Uferkante. */
function pflanze(b: Tonbild, x: number, t: number, r: () => number, i: number): void {
  const s = Math.floor(x), y = WIESE[s] + 2 + t * (NARBE[s] + 4 - WIESE[s]), licht = 0.16 + 0.5 * ringfbm(x, y, BREITE, 60, 14, 3, 17), dunkel = 0.08 + r() * 0.12;
  if (r() < 0.55) {
    const h = (5 + 9 * t) * (0.6 + r() * 0.8);
    b.halm(x, y - OBEN, h, (r() - 0.45) * 8, 0.8 + t * 0.7, (u) => [dunkel * (0.45 + 0.75 * u), klemme(licht * (0.45 + 0.75 * u) + u * 0.12), 0], 0.9);
  } else b.strich(x, y - OBEN, (r() - 0.5) * 0.3, 5 + r() * 13, 1.2 + r() * 1.4, [dunkel * 0.9, licht * 0.9, 0], 0.6, i);
}

export function wiese(): Ebenen {
  const b = new Tonbild(BREITE, HOEHE, true, true), r = zufall(91);
  b.fuelle((x, j) => {
    const tief = j + OBEN - WIESE[x];
    if (tief < 0) return null;
    return [klemme(0.14 + (ringfbm(x, j, BREITE, 40, 7, 3, 6) - 0.5) * 0.3, 0.02), klemme(0.36 * (1 - tief / 90)), 0, klemme(tief / 2)];
  });
  const lagen = Array.from({ length: 19000 }, () => [r() * BREITE, r()]).sort((p, q) => p[1] - q[1]);
  lagen.forEach(([x, t], i) => pflanze(b, x, t, r, i));
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}
