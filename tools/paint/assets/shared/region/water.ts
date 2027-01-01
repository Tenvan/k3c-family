// Liegendes Wasser in den Panoramen der Gegenden: See, Meer, Bucht.
import { fbm, klemme, mix, rausch, zufall } from '../../../core';
import { pm, type Tonbild } from '../../landscape/toneImage';
import { GEH, S, WEIT, zeile } from './panorama';

/** Liegendes Wasser ab der Bildhöhe `oben`: dunkler Grund mit hellen, nach vorn breiteren Querstrichen. */
export function wasser(b: Tonbild, oben: number, seed: number, hell: number, dunst: (y: number) => number): void {
  const w = WEIT * S, y0 = zeile(oben), y1 = zeile(GEH + 14), r = zufall(seed);
  for (let y = Math.floor(y0); y < y1; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, t = (y - y0) / (y1 - y0);
    if (b.ton.d[i + 3] > 0.6) continue;
    b.punkt(x, y, [0.3 + 0.16 * hell * (1 - t) + (rausch(x / 40, y / 3, seed) - 0.5) * 0.1, 0.5, dunst(y / S - 60)], klemme(y + 1 - y0));
  }
  for (let i = 0; i < 1500; i++) {
    const t = r() ** 1.5, y = mix(y0 + 1, y1, t), x = r() * w, glanz = fbm(x / 130, y / 50, 3, seed + 1), l = (5 + 24 * t) * (0.5 + r()), an = r();
    if (b.ton.d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 0.5 || glanz < 0.36 + 0.12 * an) continue;
    b.strich(x, y, 0, l, 0.5 + 1.1 * t * r(), [klemme(0.4 + hell * (glanz - 0.3) * 1.7), pm(0.25), dunst(y / S - 60) * 0.7], 0.5, i, { form: 1, var: 0.08 });
  }
}
