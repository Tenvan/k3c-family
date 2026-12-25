// Dinge am Weg: verwittertes Ringkreuz statt Baumstumpf (Art „stamm“, Blau = Moos), Findlinge mit Moos (Art „ufer“).
import { fbm, glatt, klemme, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { gartenfels } from '../landscape-sengoku/relics';

/** Abstand zum Rand des Kreuzes in Anteilen der Höhe (über 0 = innen); u quer, t Höhe von unten. */
function kreuz(u: number, t: number): number {
  const k = t - 0.74, r = Math.hypot(u, k), sockel = t < 0.12 ? 0.2 - t * 0.5 - Math.abs(u) : -1, schaft = t < 1 ? 0.078 - t * 0.014 - Math.abs(u) : -1, arm = Math.min(0.066 + Math.abs(u) * 0.05 - Math.abs(k), 0.27 - Math.abs(u)), ring = 0.028 - Math.abs(r - 0.18);
  return Math.max(sockel, schaft, arm, ring);
}

function ringkreuz([h, seed, schief]: readonly [number, number, number]): Ebenen {
  const w = Math.ceil(h * 0.8) + 24, b = new Tonbild(w, h + 34), fx = w / 2, fy = h + 22;
  for (let j = 0; j < h + 3; j++) for (let x = 0; x < w; x++) {
    const t = j / h, u = (x + 0.5 - fx - schief * t) / h, d = kreuz(u, t), a = klemme(d * h + 0.5);
    if (a <= 0) continue;
    // Flechtband auf dem Schaft, Buckel in der Mitte, Kanten fangen Licht
    const korn = fbm(x / 4, j / 4, 3, seed) - 0.5, band = t < 0.64 && t > 0.14 && Math.min(Math.abs(u - Math.sin(t * 30) * 0.034), Math.abs(u + Math.sin(t * 30) * 0.034)) < 0.011, mitte = Math.abs(Math.hypot(u, t - 0.74) - 0.05) < 0.012;
    const moos = glatt(0.52, 0.64, fbm(x / 8, j / 8, 3, seed + 3) + (t < 0.16 ? 0.14 : 0) - u * 0.4), nx = klemme((kreuz(u - 0.012, t) - kreuz(u + 0.012, t)) * 30, -1, 1) * glatt(0.05, 0, d);
    b.punkt(x, fy + 3 - j, [klemme(0.42 + korn * 0.34 - (band || mitte ? 0.22 : 0) + glatt(0.022, 0.008, d) * 0.14 - moos * 0.14), pm(klemme(nx * 0.8 + u * 2 + korn * 0.3, -1, 1)), moos * 0.9], a);
  }
  return { farbe: b.ebene(), fx, fy };
}

export const reste = (ruhend: Macher): Stueck[] => [...reihe(ruhend, 'baumstumpf', [[74, 141, 3], [54, 147, -5]] as const, ringkreuz), ...reihe(ruhend, 'fels', [[86, 46, 803], [150, 72, 809]] as const, gartenfels)];
