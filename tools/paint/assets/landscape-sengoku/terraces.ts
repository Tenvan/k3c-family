// Das Küstenland als Panorama, Art „fern“: Reisterrassen mit stehendem Wasser, Kiefern und Strohdächer (fern), dann nasse Felder mit Bambus und Kirschen (nah).
import { fbm, glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, spalte } from '../landscape/common';
import { fernbaum, ruhig, type Toenung } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { Tonbild } from '../landscape/toneImage';
import { bauernhaus, fernpagode } from './farBuildings';
import { fernkiefer } from './pines';

/** Kammlinie, Höhe der Stufen, Baumhöhe, Dichte, Dunst am Kamm und Tiefe bis voll, Farben, Ruhe; Höfe und Pagoden als x. */
interface Land { punkte: [number, number][]; amp: number; stufe: number; hoehe: number; dicht: number; seed: number; dn: number; tiefe: number; farben: number; ruhe: number; oben: number; hoefe: number[]; pagoden: number[] }

/** Anteil Feld an der Stelle x: Felder und Wald wechseln in langen Zügen. */
const feld = (x: number, seed: number) => glatt(0.44, 0.52, ringfbm(x, 3, BREITE, 230, 1, 2, seed + 31));

/** Terrassen: geschwungene Stufen, jede mit dunkler Böschung und hellem Wasser oder jungem Reis. */
function terrassen(b: Tonbild, q: Land, h: Float32Array, f: Toenung): void {
  b.fuelle((x, j) => {
    const tief = j + q.oben - h[x] - 2;
    if (tief < 0) return null;
    const s = q.stufe * (1 + tief / 70), lage = (tief + (ringfbm(x, 1, BREITE, 90, 1, 2, q.seed + 4) - 0.5) * q.stufe * 6 + (ringfbm(x, tief, BREITE, 34, 14, 2, q.seed + 5) - 0.5) * q.stufe * 1.3) / s, nr = Math.floor(lage), v = lage - nr;
    const nass = ringfbm(x + nr * 90, nr * 9, BREITE, 120, 3, 2, q.seed + 6), quer = Math.abs(ringfbm(x + nr * 57, nr * 5, BREITE, 60, 2, 2, q.seed + 7) - 0.5) < 0.012 * (4 / Math.max(2, s / 4)) ? 1 : 0, korn = ringfbm(x, j, BREITE, 7, 3, 2, q.seed) - 0.5;
    const flur = v < 0.3 ? 0.1 + korn * 0.2 : quer ? 0.14 : nass > 0.5 ? 0.86 - (1 - v) * 0.14 + korn * 0.06 : 0.44 + korn * 0.3 + v * 0.1, a = feld(x, q.seed), c = f(flur * a + (0.13 + 0.25 * ringfbm(x, j, BREITE, 22, 10, 3, q.seed)) * (1 - a), 0);
    return [c[0], c[1], 0, klemme(tief)];
  });
}

function land(q: Land): Ebenen {
  const h = ringkamm(q.punkte, q.amp, q.seed), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), r = zufall(q.seed), f = ruhig(q.farben, q.ruhe), hell: Toenung = (t, l) => f(t + 0.12, l), schritt = (q.hoehe * 0.36) / q.dicht;
  terrassen(b, q, h, f);
  for (let zeile = 0; zeile < 4; zeile++) {
    if (zeile === 1) for (const x of q.pagoden) fernpagode(b, x, h[spalte(x)] - q.oben + q.hoehe * 0.4, q.hoehe * 2.5, f);
    if (zeile === 2) q.hoefe.forEach((x, i) => { for (let k = 0; k < 4; k++) bauernhaus(b, x + (k - 1.4) * q.hoehe * 1.25 + (r() - 0.5) * 8, h[spalte(x)] - q.oben + q.hoehe * (0.62 + 0.14 * (k % 2)) + i % 3, q.hoehe * (0.42 + r() * 0.14), f); });
    for (let x = r() * schritt; x < BREITE; x += schritt * (0.5 + r())) {
      const a = feld(x, q.seed), gruppe = ringfbm(x, zeile * 40, BREITE, 80, 60, 2, q.seed + 21), y = h[spalte(x)] + zeile * q.hoehe * 0.32 + (r() - 0.5) * 5 + 4 - q.oben, hof = q.hoefe.some((d) => Math.abs(d - x) < q.hoehe * 2.6 && zeile > 0);
      if ((a > 0.5 && r() < 0.86) || gruppe < 0.38 || (hof && r() < 0.8)) continue;
      const gross = q.hoehe * (0.55 + 1.1 * glatt(0.38, 0.72, gruppe) + r() * 0.4), art = ringfbm(x, 5, BREITE, 90, 1, 2, q.seed + 8);
      if (art < 0.56) fernkiefer(b, x, y, gross * 1.1, f, Math.floor(x * 13 + zeile));
      else fernbaum(b, x, y, gross * 0.8, art > 0.6 ? hell : f, Math.floor(x * 11 + zeile));
    }
  }
  b.stimme((c, x, j) => {
    const tief = j + q.oben - h[x] + q.hoehe * 0.4, wolkig = (fbm(j / 30, 7, 2, q.seed) - 0.5) * 6;
    return [c[0], c[1], klemme(q.dn + (1 - q.dn) * glatt(q.hoehe * 0.6, q.tiefe, tief + wolkig) * 0.9, 0, 0.95)];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - q.oben };
}

export const landFern = () => land({
  punkte: [[0, 546], [200, 520], [380, 500], [560, 524], [760, 552], [980, 560], [1180, 552], [1380, 520], [1540, 494], [1720, 512], [1900, 548], [2140, 558], [2340, 530], [2520, 498], [2680, 508], [2880, 546], [3120, 560], [3340, 536], [3520, 506], [3680, 520]],
  amp: 9, stufe: 6, hoehe: 24, dicht: 0.8, seed: 351, dn: 0.16, tiefe: 120, farben: 4, ruhe: 0.28, oben: 410, hoefe: [300, 1010, 1640, 2300, 3060, 3600], pagoden: [1500, 2560],
});

export const landNah = () => land({
  punkte: [[0, 572], [240, 584], [500, 596], [700, 602], [900, 604], [1100, 600], [1250, 602], [1420, 590], [1560, 572], [1760, 574], [1960, 594], [2180, 604], [2380, 592], [2560, 570], [2740, 578], [2940, 598], [3160, 604], [3380, 594], [3560, 574], [3700, 574]],
  amp: 7, stufe: 9, hoehe: 48, dicht: 0.55, seed: 379, dn: 0.05, tiefe: 150, farben: 5, ruhe: 0.2, oben: 420, hoefe: [640, 2060, 3320], pagoden: [],
});
