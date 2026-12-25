// Das Hügelland, Art „fern“: Felder zwischen Hecken und Trockenmauern, Dörfer mit Kirche und Strohdächern, runde Eichen.
import { fbm, glatt, hash2, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, spalte } from '../landscape/common';
import { fernbaum, ferntanne, ruhig, type Toenung } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { Tonbild } from '../landscape/toneImage';
import { bauernhaus } from '../landscape-sengoku/farBuildings';
import { dorfkirche, klosterruine } from './farBuildings';

/** Kammlinie, Breite und Höhe eines Feldes, Baumhöhe, Dichte, Dunst, Farben, Ruhe; Dörfer und Ruinen als x. */
interface Land { punkte: [number, number][]; amp: number; breit: number; hoch: number; baum: number; dicht: number; seed: number; dn: number; tiefe: number; farben: number; ruhe: number; oben: number; doerfer: number[]; ruinen: number[]; mauern: number }

/** Feldmuster: `rand` = Abstand zur nächsten Hecke (0..1), `nr` = Zufallszahl des Feldes. */
function flur(q: Land, x: number, tief: number): { rand: number; nr: number; u: number } {
  const zeilen = tief + (ringfbm(x, 1, BREITE, 140, 1, 2, q.seed + 4) - 0.5) * q.hoch * 3.4, v = Math.log1p(Math.max(0, zeilen) / 60) * (60 / q.hoch), z = Math.floor(v), u = x / q.breit + hash2(z, 3, q.seed) + (ringfbm(x, tief, BREITE, 70, 40, 2, q.seed + 5) - 0.5) * 0.7, s = Math.floor(u), n = BREITE / q.breit;
  return { rand: Math.min(Math.min(u - s, 1 - u + s) * (q.breit / q.hoch) * 0.7, v - z, 1 - v + z), nr: hash2(((s % n) + n) % n, z, q.seed + 9), u };
}

function felder(b: Tonbild, q: Land, h: Float32Array, f: Toenung): void {
  b.fuelle((x, j) => {
    const tief = j + q.oben - h[x] - 2;
    if (tief < 0) return null;
    const { rand, nr, u } = flur(q, x, tief), korn = ringfbm(x, j, BREITE, 7, 3, 2, q.seed) - 0.5, furche = nr > 0.62 ? Math.sin((tief * 0.7 + u * 26) * 1.6) * 0.07 : 0, hecke = rand < 0.09, mauer = hecke && nr < q.mauern;
    const c = f(hecke ? (mauer ? 0.86 : 0.05) + korn * 0.2 : 0.26 + nr * 0.5 + korn * 0.24 + furche, 0);
    return [c[0], c[1], 0, klemme(tief)];
  });
}

function dorf(b: Tonbild, x: number, y: number, q: Land, f: Toenung, r: () => number): void {
  for (let k = 0; k < 5; k++) if (k !== 2) bauernhaus(b, x + (k - 2) * q.baum * 1.15 + (r() - 0.5) * 7, y + (k % 2) * q.baum * 0.16, q.baum * (0.38 + r() * 0.12), f);
  dorfkirche(b, x, y - 2, q.baum * 0.046, f);
}

function land(q: Land): Ebenen {
  const h = ringkamm(q.punkte, q.amp, q.seed), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), r = zufall(q.seed), f = ruhig(q.farben, q.ruhe), schritt = (q.baum * 0.3) / q.dicht;
  felder(b, q, h, f);
  for (let zeile = 0; zeile < 4; zeile++) {
    if (zeile === 1) for (const x of q.ruinen) klosterruine(b, x, h[spalte(x)] - q.oben + q.baum * 0.4, q.baum * 0.045, f);
    if (zeile === 2) for (const x of q.doerfer) dorf(b, x, h[spalte(x)] - q.oben + q.baum * 0.66, q, f, r);
    for (let x = r() * schritt; x < BREITE; x += schritt * (0.5 + r())) {
      const tief = zeile * q.baum * 0.34 + (r() - 0.5) * 5 + 4, gruppe = ringfbm(x, zeile * 40, BREITE, 90, 60, 2, q.seed + 21), y = h[spalte(x)] + tief - q.oben, hof = [...q.doerfer, ...q.ruinen].some((d) => Math.abs(d - x) < q.baum * 2.9 && zeile > 0), saum = flur(q, x, tief).rand < 0.13;
      if (hof || (gruppe < 0.53 && !(saum && r() < 0.6))) continue;
      const gross = q.baum * (0.42 + 1.05 * glatt(0.46, 0.72, gruppe) + r() * 0.3);
      if (gruppe > 0.62 && r() < 0.3) ferntanne(b, x, y, gross * 1.05, gross * 0.24, f, Math.floor(x * 13 + zeile));
      else fernbaum(b, x, y, gross * 0.86, f, Math.floor(x * 11 + zeile));
    }
  }
  b.stimme((c, x, j) => {
    const tief = j + q.oben - h[x] + q.baum * 0.4, wolkig = (fbm(j / 30, 7, 2, q.seed) - 0.5) * 6;
    return [c[0], c[1], klemme(q.dn + (1 - q.dn) * glatt(q.baum * 0.6, q.tiefe, tief + wolkig) * 0.86, 0, 0.95)];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - q.oben };
}

export const landFern = () => land({
  punkte: [[0, 528], [200, 512], [400, 530], [620, 556], [860, 560], [1060, 540], [1260, 512], [1460, 506], [1660, 534], [1900, 560], [2120, 554], [2320, 522], [2500, 508], [2720, 530], [2960, 558], [3200, 548], [3400, 520], [3600, 510], [3740, 520]],
  amp: 8, breit: 60, hoch: 13, baum: 23, dicht: 1, seed: 451, dn: 0.16, tiefe: 125, farben: 4, ruhe: 0.3, oben: 410, doerfer: [430, 1390, 2440, 3330], ruinen: [2020], mauern: 0.12,
});

export const landNah = () => land({
  punkte: [[0, 580], [260, 570], [480, 578], [700, 598], [920, 604], [1140, 596], [1360, 578], [1560, 570], [1780, 586], [2020, 602], [2260, 600], [2460, 582], [2660, 570], [2880, 584], [3120, 602], [3340, 596], [3560, 580], [3720, 578]],
  amp: 7, breit: 120, hoch: 22, baum: 46, dicht: 0.62, seed: 479, dn: 0.05, tiefe: 150, farben: 5, ruhe: 0.2, oben: 420, doerfer: [1180, 3060], ruinen: [], mauern: 0.45,
});
