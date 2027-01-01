// Wahrzeichen der Spielebene (B-1394): große, freie Stücke aus denselben Formen wie die Gegenden, Art „stamm“ (Ton, Normale x, Moos).
// Die Formen zählen in Punkten des Vorbilds ab dem Fuß: x nach rechts ab der Mitte, y nach oben negativ.
import { fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../../core';
import { alsStamm, maleFels } from '../../cave/limestone';
import { Relief, type Masse } from '../../cave/relief';
import type { Umriss } from './shapes';

/** Anteil des vollen Maßstabs; auf Spielhöhe noch scharf, halb so schwer wie voll. */
const K = 0.7;
const GROSS = { masstab: 45.3 * K } as const;

/** Ein Teil: Umriss mit Mitte (x, y) und halber Ausdehnung b × h, davor oder dahinter um `z`. */
export interface Teil extends Partial<Masse> { x: number; y: number; b: number; h: number; d: Umriss }

export interface Wahrzeichen {
  /** Halbe Breite und Höhe des Bildes. */
  weit: number; hoch: number; seed: number; teile: Teil[];
  /** Menge des Mooses, Größe der Striche, eigene Schatten und Muster (Faktor auf den Ton). */
  moos?: number; strich?: number; muster?: (x: number, y: number) => number;
}

/** Wüchsiger Fels: Umriss mit zerklüftetem Rand. */
export const rau = (f: Umriss, seed: number, stark = 14): Umriss => (u, v) => f(u, v) + (fbm(u / 30, v / 34, 3, seed) - 0.5) * stark * 2;

/** Lose Steine am Fuß. */
export function geroell(weit: number, n: number, seed: number, gross = 16): Teil[] {
  const r = zufall(seed);
  return Array.from({ length: n }, (_v, i) => {
    const s = gross * (0.45 + 0.75 * r()), x = (r() * 2 - 1) * weit;
    return { x, y: -s * 0.4, b: s * 1.7, h: s * 1.2, z: 24 + i, rund: s * 0.6, amp: 5, d: (u: number, v: number) => (1 - Math.hypot(u / (s * 1.3), v / (s * 0.85))) * s };
  });
}

/** Fugen eines Mauerwerks als Faktor: Lagen von `hoch` Punkten, Steine von `breit`. */
export function fugen(x: number, y: number, breit: number, hoch: number, seed: number): number {
  const j = Math.floor(y / hoch), v = y / hoch - j, u = x / breit + (j % 2) * 0.5 + (fbm(j * 3.7, 1, 1, seed) - 0.5) * 0.5, i = Math.floor(u), f = u - i;
  const rand = Math.min(Math.min(f, 1 - f) * breit, Math.min(v, 1 - v) * hoch);
  return (0.5 + 0.5 * glatt(0.4, 2.6, rand)) * (0.86 + 0.3 * fbm(i * 5.3, j * 7.1, 1, seed + 1));
}

export function baue(q: Wahrzeichen): Ebenen {
  const w = Math.ceil(q.weit * 2 * K), h = Math.ceil((q.hoch + 10) * K), fuss = Math.ceil(q.hoch * K), R = new Relief(w, h);
  for (const [i, t] of q.teile.entries()) {
    const { x, y, b, h: hoch, d } = t;
    R.masse((px, py) => {
      const u = px / K - q.weit - x, v = (py - fuss) / K - y;
      return Math.abs(u) > b || Math.abs(v) > hoch || (py - fuss) / K > 5 ? -9 : d(u, v) * K;
    }, { rund: 9, amp: 8, sx: 26, sy: 20, fac: 0.45, k: 3, seed: q.seed + i * 7, ...t, y0: Math.floor((y - hoch) * K + fuss), y1: Math.ceil((y + hoch) * K + fuss) });
  }
  const bild = maleFels(R, {
    seed: q.seed + 500, moos: q.moos ?? 0.4, blaettchen: (q.moos ?? 0.4) * 26, strich: q.strich ?? 0.6, form: 0.6, fuge: 0.2, werte: alsStamm,
    dunkel: (x, y) => klemme((q.muster?.(x / K - q.weit, (y - fuss) / K) ?? 1) * (1.12 - 0.3 * glatt(-q.hoch, 0, (y - fuss) / K)), 0, 1.6),
  });
  return { farbe: bild.ebene(), fx: w / 2, fy: fuss };
}

/** Familie von Wahrzeichen `<name>-1`, `<name>-2` …: Das Spiel wählt nach dem Ort. */
export const wahrzeichen = (gruppe: string) => (name: string, liste: readonly Wahrzeichen[]): Stueck[] =>
  liste.map((q, i) => ({ id: `${gruppe}/${name}-${i + 1}`, ...GROSS, bewegungen: { ruhe: { frames: 1, fps: 1, male: () => baue(q) } } }));
