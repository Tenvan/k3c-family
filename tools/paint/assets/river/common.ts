// Gemeinsames der Flüsse in den Tiefen (B-1413): Namen, Maße und die Linien, auf denen Ufer und Wasser liegen.
import type { Ebenen, Stueck } from '../../core';
import { linie, type Buckel } from '../cave/common';

/** Gehlinie im Bild 1920 × 1080, zugleich der Fußpunkt der Uferstreifen. */
export const GEH = 626;
/** Breite der Uferstreifen in Punkten; nach ihr wiederholt sich das Ufer ohne Naht. */
export const BREITE = 3840;

/** Stücke eines Flusses: `fluss-<ort>/<name>`. `ruhend` für ein Bild, `familie` für Spielarten `<name>-1`, `-2` …, `bewegt` für Bildfolgen. */
export function stuecke(ort: string) {
  type Rest = Pick<Stueck, 'masstab' | 'ring'>;
  const bewegt = (name: string, frames: number, fps: number, male: (i: number, frames: number) => Ebenen, rest: Rest = {}): Stueck => ({ id: `fluss-${ort}/${name}`, ...rest, bewegungen: { ruhe: { frames, fps, male } } });
  const ruhend = (name: string, male: () => Ebenen, rest: Rest = {}): Stueck => bewegt(name, 1, 1, male, rest);
  const familie = <T>(name: string, liste: readonly T[], male: (q: T) => Ebenen, rest: Rest = {}): Stueck[] => liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q), rest));
  return { bewegt, ruhend, familie };
}

/** Wasserlinie mit ungleichen Buchten um `grund`, ohne Naht. */
export function buchten(grund: number, tief: number, mitten: readonly number[], amp: number, seed: number): Float32Array {
  const buckel = mitten.map((x, i): Buckel => [x, 70 + ((i * 37) % 80), (i % 2 ? -1 : 1) * tief * (0.45 + 0.28 * ((i * 5) % 3))]);
  return linie(BREITE, grund, buckel, amp, seed, true);
}

/** Spalte auf dem Ring. */
export const spalte = (x: number): number => ((Math.floor(x) % BREITE) + BREITE) % BREITE;
