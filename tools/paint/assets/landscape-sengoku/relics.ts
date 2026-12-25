// Dinge am Weg: moosige Steinlaterne statt Baumstumpf (Art „stamm“, Blau = Moos), Felsen aus dem Steingarten (Art „ufer“).
import { fbm, glatt, klemme, rausch, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';

/** Umriss der Laterne: halbe Breite nach Höhe (0 unten, 1 oben), beides als Anteil der Höhe. */
function umriss(t: number): number {
  if (t < 0.1) return 0.27 - t * 0.6;
  if (t < 0.44) return 0.1 + 0.03 * ((t - 0.27) / 0.17) ** 2;
  if (t < 0.52) return 0.13 + (t - 0.44) * 1.3;
  if (t < 0.68) return 0.17;
  if (t < 0.86) return 0.36 * (1 - (t - 0.68) / 0.18) ** 0.75 + 0.05;
  return 0.075 * Math.sqrt(klemme(1 - ((t - 0.92) / 0.08) ** 2));
}

/** Steinlaterne; `bruch` neigt sie, das Moos wächst auf Dach und Fuß. */
function laterne([h, seed, schief]: readonly [number, number, number]): Ebenen {
  const w = Math.ceil(h * 0.95) + 24, b = new Tonbild(w, h + 34), fx = w / 2, fy = h + 22;
  for (let j = 0; j < h + 3; j++) {
    const t = klemme(j / h), halb = umriss(t) * h, m = fx + schief * t;
    for (let x = Math.floor(m - halb - 1); x <= m + halb + 1; x++) {
      const v = (x + 0.5 - m) / Math.max(1, halb), a = klemme((1 - Math.abs(v)) * halb + 0.5), korn = fbm(x / 4, j / 4, 3, seed) - 0.5, oeffnung = t > 0.54 && t < 0.66 && Math.abs(v) < 0.5, kante = [0.1, 0.44, 0.52, 0.68, 0.86].some((q) => Math.abs(t - q) * h < 1.1);
      if (a <= 0) continue;
      const moos = glatt(0.5, 0.62, fbm(x / 9, j / 7, 3, seed + 3) + (t > 0.68 && t < 0.86 ? 0.16 : t < 0.12 ? 0.12 : -0.05) - v * 0.06);
      b.punkt(x, fy + 3 - j, [klemme(oeffnung ? 0.05 : 0.42 + korn * 0.36 - (kante ? 0.2 : 0) - moos * 0.12), pm(klemme(v * 0.9 + korn * 0.4, -1, 1)), oeffnung ? 0 : moos * 0.9], a);
    }
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Stehender Fels des Steingartens: schmaler, hoher Rücken mit senkrechten Falten, am Fuß Moos und Kies. */
export function gartenfels([b0, h, seed]: readonly [number, number, number]): Ebenen {
  const w = b0 + 34, b = new Tonbild(w, h + 36, false, true), fx = w / 2, fy = b.h - 14, rand = (u: number) => h * (0.98 - 0.5 * Math.abs(u + 0.18) ** 1.5 - 0.36 * glatt(0.2, 0.46, u) + (rausch(u * 6 + 3, 1, seed) - 0.5) * 0.16);
  b.fuelle((x, y) => {
    const u = (x + 0.5 - fx) / (b0 / 2) + (fbm(x / 14, y / 18, 2, seed) - 0.5) * 0.16, Y = fy - y, oben = rand(u);
    if (Math.abs(u) > 1 || Y > oben || Y < -2 - rausch(x / 6, 2, seed) * 4) return null;
    const falte = fbm(u * 5 + Y / 90, Y / 60, 3, seed + 2) - 0.5, rechts = fbm(u * 5 + 0.14 + Y / 90, Y / 60, 3, seed + 2) - 0.5, korn = fbm(x / 5, y / 6, 3, seed + 4) - 0.5, kante = glatt(7, 0, oben - Y), ader = glatt(0.025, 0, Math.abs(fbm(x / 22, y / 40, 3, seed + 7) - 0.5));
    const unten = 1 - 0.4 * glatt(h * 0.24, 0, Y), licht = 0.22 + falte * 0.4 + (falte - rechts) * 1.6 + korn * 0.3 + kante * 0.2 - ader * 0.14 - Math.max(0, u) * 0.06;
    return [klemme((0.16 + falte * 0.22 + korn * 0.2 + kante * 0.07 - ader * 0.08) * unten, 0.02), klemme(licht * unten, 0.01), 1, klemme((1 - Math.abs(u)) * b0 * 0.4) * klemme(oben - Y)];
  });
  b.uebermale({ abstand: 4, l: 7, b: 1.6, winkel: () => 1.45, dreh: 0.4, seed, deck: 0.42, ton: 0.14, var: 0.2, sperre: true });
  return { farbe: b.ebene(), fx, fy };
}

export const reste = (ruhend: Macher): Stueck[] => [...reihe(ruhend, 'baumstumpf', [[62, 41, 3], [44, 47, -5]] as const, laterne), ...reihe(ruhend, 'fels', [[64, 58, 703], [136, 98, 709]] as const, gartenfels)];
