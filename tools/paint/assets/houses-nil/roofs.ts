// Dächer am Nil: Palmblatt in Lagen, Leinensegel und flache Terrassen mit Brüstung.
import { fbm, glied, klemme, kurve, zufall, type RGB } from '../../core';
import { LEINEN, SEIL, stimme, type Ton } from '../shared/build/materials';
import type { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { PALMBLATT, PALMHOLZ } from './stuffs';

/** Palmblattdach: Traufe x0 bis x1, First in Höhe `first` mit halber Breite `schmal`; Lagen aus hängenden Fiedern. */
export function palmdach(b: Bau, o: { x0: number; x1: number; first: number; traufe: number; schmal: number; seed: number; ton?: Ton }): void {
  const { x0, x1, first, traufe, schmal, seed } = o, t = o.ton ?? PALMBLATT, m = (x0 + x1) / 2, H = (x1 - x0) / 2, h = traufe - first, r = zufall(seed), halb = (v: number) => schmal + (H - schmal) * v ** 0.85;
  b.form(kurve([[m - H, traufe, 1], [m - halb(0.45), first + h * 0.45], [m - schmal, first, 1], [m + schmal, first, 1], [m + halb(0.45), first + h * 0.45], [m + H, traufe, 1], [m, traufe + 3]], true, 6), { f: stimme(t, -0.7), rund: 5, ao: 0.6, aoR: 7 }).neige(0, -0.25);
  const reihen = Math.max(4, Math.round(h / 9));
  for (let j = reihen; j >= 0; j--) {
    const v = j / reihen, y = first + h * v, n = Math.round(halb(v) / 1.7);
    for (let i = 0; i < n; i++) {
      const u = ((i + r()) / n) * 2 - 1, l = 9 + r() * 9, x = m + u * halb(v), ex = x + u * 5 + (r() - 0.5) * 5, f: RGB = stimme(t, (r() - 0.42) * 1.5 + (1 - v) * 0.12);
      b.strich([[x, y - 5, 1.1], [(x + ex) / 2, y + l * 0.4, 1.3], [ex, y + l * 0.82, 0.3]], f, { win: 1.5 });
    }
  }
  b.form(glied([[m - schmal - 3, first, 3.4], [m + schmal + 3, first, 3.4]]), { f: (X, Y) => stimme(t, Math.sin(X * 1.2) * 0.5 + (fbm(X / 3, Y / 3, 2, seed) - 0.5)), rund: 3, ao: 0.4, aoR: 3, win: 0 });
  for (let x = m - schmal; x <= m + schmal; x += 9) b.strich([[x - 1.6, first - 3.4, 0.8], [x + 1.6, first + 4, 0.8]], SEIL, { ao: 0.4, aoR: 1 });
}

/** Leinensegel vor einer Wand: hinten hoch bei y0, vorn an zwei Stangen tiefer bei y1. */
export function vordach(b: Bau, o: { x0: number; x1: number; y0: number; y1: number; ton?: Ton; streifen?: Ton; seed: number; fuss?: number }): void {
  const { x0, x1, y0, y1, seed } = o, t = o.ton ?? LEINEN, n = Math.max(3, Math.round((x1 - x0) / 11));
  for (const x of [x0 - 3, x1 + 3]) balken(b, [x, o.fuss ?? 3], [x, y1 - 1], 2, seed + x, { ton: PALMHOLZ });
  for (let i = 0; i < n; i++) {
    const a = i / n, e = (i + 1) / n, X = (u: number, v: number) => x0 + (x1 - x0) * u + (u - 0.5) * 8 * v, f = i % 2 && o.streifen ? o.streifen : t;
    b.form(kurve([[X(a, 0), y0, 1], [X(e, 0), y0, 1], [X(e, 1), y1, 1], [(X(a, 1) + X(e, 1)) / 2, y1 + 5.4], [X(a, 1), y1, 1]], true, 4), { f: (x, y) => stimme(f, (fbm(x / 6, y / 12, 2, seed + i) - 0.5) * 0.9 - 0.2 * klemme((y0 + 5 - y) / 5)), rund: 2.6, ao: 0.35, aoR: 3, win: 1.5 }).neige(0, -0.3);
  }
  b.dunkle([[x0, y1 + 5], [x1, y1 + 5], [x1, y1 + 20], [x0, y1 + 20]], 0.4, 6);
}
