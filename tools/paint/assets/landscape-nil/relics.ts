// Reste der alten Reiche: gestürzte Säulentrommeln statt Baumstümpfen (Art „stamm“), Sandsteinblöcke mit Zeichen statt Felsen (Art „ufer“).
import { fbm, glatt, klemme, rausch, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from './kit/world';

/** Stehende, abgebrochene Säule: Breite, Höhe; Rillen wie ein Papyrusbündel, oben die Bruchfläche. */
function saeule([b, h, seed]: readonly [number, number, number]): Ebenen {
  const w = b + 34, z = new Tonbild(w, h + 34), fx = w / 2, fy = h + 22;
  for (let j = 0; j < h + 6; j++) for (let x = 0; x < w; x++) {
    const halb = (b / 2) * (1 - 0.1 * (j / h)) + (j < 7 ? 3 : 0), v = (x + 0.5 - fx) / halb, bruch = h - 5 - rausch(x / 7, 2, seed) * h * 0.24 - (v + 1) * h * 0.07, a = klemme((1 - Math.abs(v)) * halb + 0.5) * klemme(bruch - j);
    if (a <= 0) continue;
    const w2 = Math.asin(klemme(v, -1, 1)), rille = Math.cos(w2 * 9), band = j > h * 0.52 && j < h * 0.7 ? 1 : 0, fuge = glatt(1.4, 0.2, Math.abs((j % 23) - 11)), korn = fbm(x / 5, j / 5, 3, seed) - 0.5, deckel = glatt(4, 0, bruch - j);
    z.punkt(x, fy + 3 - j, [klemme(0.34 + rille * 0.08 * (1 - band) + korn * 0.26 - fuge * 0.16 + band * (Math.abs((x % 6) - 3) < 1.2 ? -0.12 : 0.04) + deckel * 0.2), pm(klemme(v + Math.sin(w2 * 9) * -0.24 * (1 - band), -1, 1)), 0], a);
  }
  return { farbe: z.ebene(), fx, fy };
}

/** Eingeritzte Zeichen in zwei Zeilen; `u` zählt Zeichen, `v` Zeilen. */
function zeichen(u: number, v: number, seed: number): number {
  const zeile = Math.floor(v), innen = u > 0 && v > 0 && zeile < 2 && u % 1 < 0.8 && v % 1 < 0.78;
  return innen && rausch(Math.floor(u * 4) * 1.7, Math.floor(v * 4) * 2.3 + zeile, seed + 9) > 0.62 ? 1 : 0;
}

/** Block: behauener Quader, halb im Sand, mit eingeritzten Zeichen in zwei Zeilen. */
function block([b, h, seed]: readonly [number, number, number]): Ebenen {
  const w = b + 30, hoch = h + 34, z = new Tonbild(w, hoch, false, true), fx = w / 2, fy = hoch - 14;
  z.fuelle((x, y) => {
    const X = x - fx, Y = fy - y, schief = Y + X * 0.12, ecke = (rausch(x / 9, y / 9, seed) - 0.5) * 5, kante = b * 0.24, links = -b / 2 + ecke, rechts = b / 2 + ecke, oben = h * 0.82 + ecke - Math.max(0, X - b * 0.1) * 0.16;
    if (X < links || X > rechts || schief > oben || Y < -2 - rausch(x / 6, 2, seed) * 4) return null;
    const seite = X > kante, deckel = schief > oben - h * 0.16, korn = fbm(x / 6, y / 4, 3, seed) - 0.5, grat = Math.exp(-Math.abs(schief - oben + h * 0.16) / 1.3) * 0.12 + Math.exp(-Math.abs(X - kante) / 1.2) * 0.1, bruch = glatt(0.05, 0, Math.abs(fbm(x / 26, y / 20, 3, seed + 5) - 0.5)) * 0.14;
    const u = (X - links - 7) / 9, v = (schief - h * 0.1) / (h * 0.27), glyph = !seite && !deckel && X < kante - 5 ? zeichen(u, v, seed) : 0;
    const unten = 1 - 0.4 * glatt(h * 0.28, 0, Y), licht = (deckel ? 0.5 : seite ? 0.34 : 0.22) + korn * 0.3 + grat - bruch - glyph * 0.13;
    return [klemme((0.17 + korn * 0.2 + grat * 0.5 - bruch * 0.5 - glyph * 0.08 + (deckel ? 0.08 : 0)) * unten, 0.02), klemme(licht * unten), 1, 1];
  });
  z.uebermale({ abstand: 4, l: 5, b: 1.4, winkel: () => 0.1, dreh: 0.6, seed, deck: 0.3, ton: 0.14, var: 0.2, sperre: true });
  return { farbe: z.ebene(), fx, fy };
}

export const reste = (ruhend: Macher): Stueck[] => [...reihe(ruhend, 'baumstumpf', [[34, 46, 41], [46, 70, 47]] as const, saeule), ...reihe(ruhend, 'fels', [[64, 44, 703], [136, 92, 709]] as const, block)];
