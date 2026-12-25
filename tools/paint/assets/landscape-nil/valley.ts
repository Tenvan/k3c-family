// Das Niltal als Panorama, Art „fern“: ein grüner Streifen mit Palmen und Lehmdörfern (fern), Palmengruppen mit Feldern und Schaduf (nah).
import { fbm, glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, ringkamm, spalte } from '../landscape/common';
import { ruhig, type Toenung } from '../landscape/farTrees';
import { FERNE_UNTEN } from '../landscape/mountains';
import { Tonbild } from '../landscape/toneImage';
import { fernpalme } from './palms';

/** Kammlinie, Baumhöhe, Dichte, Dunst am Kamm und Tiefe bis voll, Farben der Reihe, Ruhe, oberste Zeile, Dörfer als x. */
interface Tal { punkte: [number, number][]; amp: number; hoehe: number; dicht: number; seed: number; dn: number; tiefe: number; farben: number; ruhe: number; oben: number; doerfer: number[] }

/** Lehmdorf: versetzte Würfel mit flachem Dach, dunklen Türen und einem Taubenturm. */
function dorf(b: Tonbild, x: number, y: number, s: number, f: Toenung, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < 9; i++) {
    const w = s * (0.5 + r() * 0.5), h = s * (0.36 + r() * 0.44), x0 = x + (r() - 0.5) * s * 5, y0 = y - s * 0.3 * (1 - i / 9) + i * 0.6, turm = i === 4;
    const breit = turm ? w * 0.5 : w, hoch = turm ? h * 2.1 : h;
    for (let j = 0; j < hoch; j++) for (let k = 0; k < breit; k++) {
      const u = k / breit, enger = turm ? (j / hoch) * 0.24 : 0;
      if (u < enger || u > 1 - enger) continue;
      const tuer = !turm && Math.abs(u - 0.4) < 0.1 && j < hoch * 0.5, dach = j > hoch - 1.6;
      b.punkt(x0 + k, y0 - j, f(klemme(tuer ? 0.05 : 0.5 + u * 0.12 + (dach ? 0.12 : 0) + (fbm(k / 3, j / 2, 2, seed + i) - 0.5) * 0.12), u > 0.62 ? 0.6 : -0.3));
    }
  }
}

function tal(q: Tal): Ebenen {
  const h = ringkamm(q.punkte, q.amp, q.seed), b = new Tonbild(BREITE, FERNE_UNTEN - q.oben, true), r = zufall(q.seed), f = ruhig(q.farben, q.ruhe);
  b.fuelle((x, j) => {
    const tief = j + q.oben - h[x] - 3;
    if (tief < 0) return null;
    const feld = ringfbm(x, tief, BREITE, 90, 5, 2, q.seed + 6), c = f(0.12 + 0.3 * ringfbm(x, j, BREITE, 26, 6, 3, q.seed) + (feld > 0.55 ? 0.14 : 0), 0);
    return [c[0], c[1], 0, klemme(tief)];
  });
  const schritt = (q.hoehe * 0.42) / q.dicht;
  for (let zeile = 0; zeile < 4; zeile++) {
    if (zeile === 2) q.doerfer.forEach((x, i) => dorf(b, x, h[spalte(x)] - q.oben + q.hoehe * 0.5, q.hoehe * 0.62, f, q.seed + i));
    for (let x = r() * schritt; x < BREITE; x += schritt * (0.5 + r())) {
      const gruppe = ringfbm(x, zeile * 40, BREITE, 84, 60, 2, q.seed + 21), y = h[spalte(x)] + zeile * q.hoehe * 0.3 + (r() - 0.5) * 5 + 5 - q.oben, dorfnah = q.doerfer.some((d) => Math.abs(d - x) < q.hoehe * 1.5 && zeile > 1);
      if (gruppe < 0.46 || (dorfnah && r() < 0.7)) { if (r() < 0.6) staude(b, x, y, q.hoehe * (0.16 + r() * 0.16), f, r); continue; }
      fernpalme(b, x, y, q.hoehe * (0.6 + 1.6 * glatt(0.46, 0.75, gruppe) * r() + r() * 0.4), f, Math.floor(x * 13 + zeile));
    }
  }
  b.stimme((c, x, j) => {
    const tief = j + q.oben - h[x] + q.hoehe * 0.4, wolkig = (fbm(j / 30, 7, 2, q.seed) - 0.5) * 6;
    return [c[0], c[1], klemme(q.dn + (1 - q.dn) * glatt(q.hoehe * 0.2, q.tiefe, tief + wolkig) * 0.95, 0, 0.97)];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - q.oben };
}

/** Niedriges Gebüsch am Kanal. */
function staude(b: Tonbild, x: number, y: number, s: number, f: Toenung, r: () => number): void {
  for (let i = 0; i < 9; i++) {
    const u = (r() - 0.5) * 2;
    b.strich(x + u * s, y - s * 0.4 * r(), -1.57 + u * 0.7, s * (0.3 + r() * 0.4), Math.max(0.8, s * 0.14), f(klemme(0.06 + r() * 0.24), u * 0.6), 0.95, i, { form: 1 });
  }
}

export const talFern = () => tal({
  punkte: [[0, 512], [260, 520], [520, 510], [740, 524], [960, 532], [1090, 520], [1250, 532], [1450, 518], [1650, 506], [1880, 514], [2100, 526], [2330, 514], [2520, 506], [2760, 520], [2980, 530], [3190, 514], [3400, 504], [3620, 520]],
  amp: 8, hoehe: 24, dicht: 0.9, seed: 151, dn: 0.2, tiefe: 90, farben: 4, ruhe: 0.45, oben: 410, doerfer: [430, 1190, 1900, 2620, 3380],
});

export const talNah = () => tal({
  punkte: [[0, 562], [240, 568], [500, 582], [700, 592], [900, 598], [1100, 594], [1250, 600], [1420, 586], [1560, 566], [1760, 570], [1960, 590], [2180, 598], [2380, 580], [2560, 562], [2740, 574], [2940, 594], [3160, 600], [3380, 588], [3560, 568], [3700, 570]],
  amp: 7, hoehe: 50, dicht: 0.62, seed: 171, dn: 0.08, tiefe: 120, farben: 5, ruhe: 0.3, oben: 420, doerfer: [760, 2100, 3240],
});
