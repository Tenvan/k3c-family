// Aufschlag des Lavaschleims: dicke Tropfen, die nach vorn hochspritzen, dazwischen feine Spritzer.
import { klemme, zufall, type Ebenen } from '../../core';
import type { P2 } from '../foes/rig';
import { tropfen } from './ember';

/** Dicke Tropfen: Weite nach vorn bis zum Scheitel, Scheitelhöhe, Größe in Einheiten, Sekunden bis zum Scheitel. */
const DICKE: [number, number, number, number][] = [[-90, 330, 27, 0.092], [30, 500, 32, 0.115], [110, 400, 42, 0.1], [185, 440, 29, 0.108], [225, 290, 38, 0.09], [265, 205, 28, 0.08], [140, 190, 24, 0.075]];
/** Der Schlag liegt etwas vor dem Bild, damit im Treffer schon alles fliegt. */
const VORLAUF = 0.036;

/** `x0` = vorderer Rand des Leibs beim Aufschlag, `s` Sekunden seit dem Bild des Treffers. */
export function platsch(e: Ebenen, f: number, x0: number, s: number): void {
  if (s < -0.01 || s > 0.3) return;
  const t = s + VORLAUF, r = zufall(77);
  const wurf = ([weit, hoch, gr, gipfel]: (typeof DICKE)[number], von: number, seed: number) => {
    const ort = (q: number): P2 => [x0 + von + (0.85 * weit * q) / gipfel, -20 - hoch * (1 - (1 - q / gipfel) ** 2)], [x, y] = ort(t), heiss = 0.74 - 1.5 * Math.max(0, t - 0.06);
    if (y > -6) return;
    const [ax, ay] = ort(t - 0.02), w = Math.atan2(y - ay, x - ax), schnell = Math.min(110, Math.hypot(x - ax, y - ay)), [px, py] = ort(Math.max(0, t - 0.03));
    // Ein kleiner Tropfen reißt hinten ab
    if (py < -6) tropfen(e, f, [px, py], w, [gr * 0.5, gr * 0.36], heiss - 0.2, 0.9, seed + 1);
    tropfen(e, f, [x, y], w, [gr + schnell * 0.2, gr * 0.84], heiss, klemme((0.32 - t) * 12), seed);
  };
  // Feine Spritzer zuerst, die dicken Tropfen liegen vorn
  for (let i = 0; i < 12; i++) wurf([-120 + 380 * r(), 90 + 330 * r(), 9 + 8 * r(), 0.07 + 0.04 * r()], -120 + 200 * r(), 40 + i);
  DICKE.forEach((d, i) => wurf(d, -60 + 26 * i, i * 7));
}
