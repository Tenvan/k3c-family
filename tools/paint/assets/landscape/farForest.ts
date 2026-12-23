// Ferne Wälder als Panorama: vier Baumreihen hintereinander auf einer Kammlinie, der Dunst steigt zwischen ihnen auf.
import { fbm, glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, spalte } from './common';
import { fernbaum, ferntanne, ruhig, type Toenung } from './farTrees';
import { FERNE_UNTEN } from './mountains';
import { Tonbild } from './toneImage';

/** Kammlinie, Baumhöhe, Dichte, Dunst (dn am Kamm, voll nach `tiefe`), Ruhe der Töne, oberste Bildzeile. */
interface Wald { punkte: [number, number][]; amp: number; hoehe: number; dicht: number; seed: number; dn: number; tiefe: number; farben: number; ruhe: number; oben: number }

/** Ein Baum: Größe und Art folgen langsamen Wellen, so entstehen Gruppen und Lücken. */
function baum(b: Tonbild, x: number, y: number, w: Wald, f: Toenung, r: () => number): void {
  const art = ringfbm(x, 3, BREITE, 130, 1, 2, w.seed + 7), gruppe = ringfbm(x, y, BREITE, 62, 60, 2, w.seed + 21), streu = r();
  const h = w.hoehe * (0.3 + 1.25 * glatt(0.3, 0.72, gruppe) + streu * 0.35), seed = Math.floor(x * 13 + y * 7);
  if (gruppe < 0.36) return;
  if (art + (r() - 0.5) * 0.3 < 0.53) ferntanne(b, x, y - w.oben, h * (1.05 + 0.4 * r()), h * (0.27 + 0.1 * r()), f, seed);
  else fernbaum(b, x, y - w.oben, h * 0.85, f, seed);
}

function wald(w: Wald): Ebenen {
  const h = ringkamm(w.punkte, w.amp, w.seed), b = new Tonbild(BREITE, FERNE_UNTEN - w.oben, true), r = zufall(w.seed), f = ruhig(w.farben, w.ruhe);
  b.fuelle((x, j) => {
    const tief = j + w.oben - h[x] - 3;
    if (tief < 0) return null;
    const c = f(0.1 + 0.25 * ringfbm(x, j, BREITE, 22, 12, 3, w.seed), 0);
    return [c[0], c[1], 0, klemme(tief)];
  });
  const schritt = (w.hoehe * 0.34) / w.dicht;
  for (let reihe = 0; reihe < 4; reihe++) for (let x = r() * schritt; x < BREITE; x += schritt * (0.5 + r())) {
    baum(b, x, h[spalte(x)] + reihe * w.hoehe * 0.34 + (r() - 0.5) * 5 + 4, w, f, r);
  }
  b.stimme((c, x, j) => {
    const tief = j + w.oben - h[x] + w.hoehe * 0.4, wolkig = (fbm(j / 30, 7, 2, w.seed) - 0.5) * 6;
    return [c[0], c[1], klemme(w.dn + (1 - w.dn) * glatt(w.hoehe * 0.2, w.tiefe, tief + wolkig) * 0.95, 0, 0.97)];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - w.oben };
}

export const waldFern = () => wald({
  punkte: [[0, 488], [260, 502], [520, 494], [740, 516], [960, 526], [1090, 506], [1250, 526], [1450, 512], [1650, 478], [1880, 492], [2100, 516], [2330, 500],
    [2520, 482], [2760, 508], [2980, 524], [3190, 502], [3400, 484], [3620, 510]],
  amp: 14, hoehe: 24, dicht: 0.8, seed: 151, dn: 0.2, tiefe: 95, farben: 4, ruhe: 0.6, oben: 410,
});

export const waldNah = () => wald({
  punkte: [[0, 548], [240, 560], [500, 578], [700, 590], [900, 596], [1100, 594], [1250, 598], [1420, 582], [1560, 552], [1760, 560], [1960, 586], [2180, 596],
    [2380, 574], [2560, 546], [2740, 566], [2940, 592], [3160, 598], [3380, 584], [3560, 556], [3700, 562]],
  amp: 10, hoehe: 50, dicht: 0.62, seed: 171, dn: 0.1, tiefe: 130, farben: 5, ruhe: 0.42, oben: 420,
});
