// Licht und Backen der Tafel: Sie hängt in der Anzeige, darum steckt ihr Licht schon im Bild und sie liest bei Tag und Nacht gleich.
import { backe, Bild, type Ebenen, type RGB } from '../../core';
import { Schildblatt } from './kit';

/** Bildpunkte je Punkt bei 1080p: scharf genug für 1440p und 4K. */
export const DICHTE = 1.5;

/** Festes Licht: von links oben warm. */
export function beleuchte(e: Ebenen, amb: RGB = [0.62, 0.63, 0.66], key: RGB = [0.62, 0.55, 0.44]): Bild {
  const o = e.farbe.kopie(), n = e.normal, L = [-0.46, -0.62, 0.64];
  if (!n) return o;
  for (let i = 0; i < o.d.length; i += 4) {
    const a = o.d[i + 3];
    if (a <= 0) continue;
    const nx = (n.d[i] / a - 0.5) * 2, ny = (n.d[i + 1] / a - 0.5) * 2, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lk = (n.d[i + 2] / a) * 2;
    const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * Math.min(1, lk), sp = Math.max(0, lk - 1) * d ** 10;
    for (let c = 0; c < 3; c++) o.d[i + c] = Math.min(a, o.d[i + c] * (amb[c] * (0.5 + 0.5 * Math.min(1, lk)) + key[c] * d) + key[c] * sp * a * 0.9);
  }
  return o;
}

/** Backt ein Blatt der Tafel samt Licht; Ursprung (0, 0) des Blatts ist der Fußpunkt. */
export function backen(b: Schildblatt): Ebenen {
  const e = backe(b, DICHTE, [0, 0]);
  return { farbe: beleuchte(e), fx: e.fx, fy: e.fy };
}

/** Kleines Stück mit eigener Zeichnung; Ursprung wie in `male`. */
export function stueckchen(breit: number, hoch: number, tief: number, male: (b: Schildblatt) => void): Ebenen {
  const b = new Schildblatt(breit, hoch, tief, 2.6 * DICHTE);
  male(b);
  return backen(b);
}

/** Leeres Blatt um ein Tuch der Breite `W` und Höhe `H`, Ursprung = Mitte der Oberkante. */
export const blatt = (W: number, H: number, oben = 40, unten = 40): Schildblatt => new Schildblatt(W + 90, oben, H + unten, 2.4 * DICHTE);
