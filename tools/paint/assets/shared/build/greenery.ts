// Grün an Bauten: Efeu, der an einer Wand hochrankt, und Grasbüschel, die einen Fuß im Boden verankern.
// Beides ist sparsam zu setzen; ein Nest an einer Seite wirkt gemalt, gleichmäßiger Bewuchs wirkt wie Muster.
import { fbm, hex, mix3, zufall } from '../../../core';
import type { Bau } from './sheet';

const LAUB_D = hex('#324425');
const LAUB_H = hex('#77813a');

/** Efeu vom Fuß (x, y) nach oben: `hoch` Höhe, `breit` Streuung am Fuß, `zug` seitliche Neigung nach oben. */
export function efeu(b: Bau, o: { x: number; y: number; hoch: number; breit: number; zug?: number; n?: number; seed: number }): void {
  const r = zufall(o.seed), n = o.n ?? Math.round(o.hoch * 1.8);
  for (let i = 0; i < n; i++) {
    const t = r(), x = o.x + (o.zug ?? 0) * t + (r() - 0.5) * o.breit * (1.1 - 0.75 * t) + Math.sin(t * 7 + o.seed) * o.breit * 0.2, y = o.y - t * o.hoch + (r() - 0.5) * 10;
    if (fbm(x / 9 + o.seed, y / 11, 2, 6) < 0.42) continue;
    const v = r() * 6.28;
    b.strich([[x, y, 0.8], [x + Math.cos(v) * 2, y + Math.sin(v) * 1.6, 1.9], [x + Math.cos(v) * 4.4, y + Math.sin(v) * 3.4 + 0.6, 0.3]], mix3(LAUB_D, LAUB_H, r()), { rund: 1.4, ao: 0.25, aoR: 1.6 });
  }
}

/** Grasbüschel am Fuß zwischen x0 und x1. */
export function fussgras(b: Bau, x0: number, x1: number, n: number, seed: number, hoch = 9): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const nest = Math.floor(r() * Math.max(2, n / 9)), x = x0 + (((nest + 0.5) / Math.max(2, n / 9)) * 0.96 + (r() - 0.5) * 0.09) * (x1 - x0), h = hoch * (0.5 + r() * 0.8), s = (r() - 0.5) * h;
    b.strich([[x, 5, 1.1], [x + s * 0.35, 4 - h * 0.6, 0.85], [x + s, 3 - h, 0.2]], mix3(hex('#26402a'), hex('#6f7f38'), r()), { rund: 1, ao: 0.2, aoR: 1.4 });
  }
}
