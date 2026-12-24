// Gemeinsames der Zauberblätter von Zauberer und Tank: Entwurfsmaß, Verkleinern aufs Spielmaß, weiche Ränder, Bildfolgen auf Vorrat.
// Gemalt wird in Bildpunkten des Entwurfs (45,3 je Unit, Gehlinie y = 0), erst zuletzt auf die Dichte des Blatts verkleinert.
import { Bild, glatt, hash2, MASSSTAB, rausch, skaliere, type Bewegung, type Ebenen, type Stueck } from '../../core';

/** Bildpunkte des Entwurfs je Unit. */
export const UNIT = MASSSTAB;
export const TAU = Math.PI * 2;
/** Zufallswert 0..1 zu Teilchen `i` und Merkmal `k`; unabhängig von Bild und Reihenfolge. */
export const wurf = (i: number, k: number) => hash2(i, k, 23);

/** Lage des Malblatts im Entwurf: links oben bei (x, y), Fußpunkt bei (0, 0). */
export interface Rahmen { x: number; y: number; breit: number; hoch: number }

/** Merkt sich eine teure Rechnung und führt sie erst aus, wenn das erste Bild gebraucht wird. */
export function vorrat<T>(rechne: () => T): () => T {
  let fertig: { wert: T } | undefined;
  return () => (fertig ??= { wert: rechne() }).wert;
}

/** Verkleinert ein Malblatt auf `dichte` (1 = 45,3 Punkte je Unit). */
export const verkleinere = (b: Bild, dichte: number): Bild => (dichte === 1 ? b : skaliere(b, b.w * dichte, b.h * dichte));

/** Multipliziert alle Kanäle mit `k(x, y)`: Ausblenden zu Rand, Boden oder Ende. */
export function daempfe(b: Bild, k: (x: number, y: number) => number): Bild {
  for (let y = 0, i = 0; y < b.h; y++) for (let x = 0; x < b.w; x++, i += 4) {
    if (b.d[i + 3] <= 0 && b.d[i] + b.d[i + 1] + b.d[i + 2] <= 0) continue;
    const m = k(x, y);
    if (m < 1) for (let c = 0; c < 4; c++) b.d[i + c] *= m;
  }
  return b;
}

/** Farbe und Glut eines Bildes auf Spielmaß; was bis an den Blattrand reicht (Splitter, Funken), läuft dort weich aus. */
export function ebenen(farbe: Bild, glut: Bild, r: Rahmen, dichte: number): Ebenen {
  const saum = (x: number, y: number) => glatt(1, 12, Math.min(x, farbe.w - 1 - x, y)) * glatt(1, 7, farbe.h - 1 - y);
  const f = verkleinere(daempfe(farbe, saum), dichte), g = verkleinere(daempfe(glut, saum), dichte);
  return { farbe: f, glut: g, fx: (-r.x * f.w) / r.breit, fy: (-r.y * f.h) / r.hoch };
}

/** Blendet zu den Blatträndern aus (`oben`, `seite` in Punkten) und unten mit gefranster Graskante an der Gehlinie. */
export function randweich(b: Bild, r: Rahmen, o: { seite: number; oben: number; unten?: number }, k = 1): Bild {
  const tief = o.unten ?? 10;
  return daempfe(b, (x, y) => {
    const saum = tief + 6 - 5 * rausch(x / 4.3, 2, 8) - 9 * rausch(x / 15, 4, 8) - 9 * rausch(x / 57, 5, 8);
    return k * glatt(0, o.seite, Math.min(x, b.w - 1 - x)) * glatt(0, o.oben, y) * glatt(0, 13, saum - (y + r.y));
  });
}

/** Ein Zauberblatt; `dichte` 1 = 45,3 Bildpunkte je Unit. */
export const zauber = (id: string, dichte: number, bewegungen: Record<string, Bewegung>): Stueck => ({ id: `zauber/${id}`, masstab: UNIT * dichte, bewegungen });
