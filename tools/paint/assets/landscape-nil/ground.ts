// Boden der Welt Nil als Panorama: hinten Sand (Blau = 1, steht in der Reihe „moss“), vorn der grüne Uferstreifen; Lehmufer mit Trockenrissen und Stufen.
import { fbm, glatt, klemme, mix, ringfbm, zufall, type Ebenen } from '../../core';
import type { Knoten } from '../landscape/bark';
import { BREITE, GEH, spalte } from '../landscape/common';
import { bucht, LINIE, NARBE, SCHILF, STEINE, WIESE } from '../landscape/shoreline';
import { Tonbild } from '../landscape/toneImage';
import { stein } from './kit/stones';
import { papyrus } from './plants';

/** Anteil Sand an einer Stelle: t = 0 hinten, 1 an der Uferkante. */
export const sand = (x: number, t: number) => glatt(0.42, 0.58, ringfbm(x, t * 30, BREITE, 150, 16, 3, 23) + 0.34 - t * 0.62);

export function wiese(): Ebenen {
  const oben = 572, b = new Tonbild(BREITE, 100, true, true), r = zufall(91), t = (x: number, y: number) => klemme((y - WIESE[spalte(x)]) / (NARBE[spalte(x)] - WIESE[spalte(x)]));
  b.fuelle((x, j) => {
    const y = j + oben, tief = y - WIESE[x], s = sand(x, t(x, y)), welle = Math.sin(tief * 1.1 + ringfbm(x, y, BREITE, 50, 6, 2, 7) * 14) * 0.03;
    if (tief < 0) return null;
    return [klemme(mix(0.12, 0.24, s) + (ringfbm(x, j, BREITE, 40, 7, 3, 6) - 0.5) * 0.18 + welle * s, 0.02), klemme(mix(0.34, 0.46, s) + (ringfbm(x, j, BREITE, 70, 5, 3, 8) - 0.5) * 0.22 + welle * 2 * s), s, klemme(tief / 2)];
  });
  const lagen = Array.from({ length: 17000 }, () => [r() * BREITE, r()]).sort((p, q) => p[1] - q[1]);
  lagen.forEach(([x, u], i) => {
    const y = WIESE[spalte(x)] + 2 + u * (NARBE[spalte(x)] + 4 - WIESE[spalte(x)]) - oben, s = sand(x, u), licht = 0.18 + 0.5 * ringfbm(x, y, BREITE, 60, 14, 3, 17), dunkel = 0.07 + r() * 0.1;
    if (s > 0.6) { if (r() < 0.3) b.strich(x, y, (r() - 0.5) * 0.16, 6 + r() * 18, 0.7 + r(), [0.2 + r() * 0.1, 0.34 + r() * 0.3, 1], 0.45, i); return; }
    if (r() < s) return;
    b.halm(x, y, (5 + 10 * u) * (0.5 + r() * 0.8), (r() - 0.45) * 8, 0.8 + u * 0.7, (v) => [dunkel * (0.45 + 0.75 * v), klemme(licht * (0.45 + 0.75 * v) + v * 0.14), 0], 0.9);
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Lehmbank: waagerechte Schichten aus Nilschlamm, trocken aufgesprungen; an den Buchten flacher Sand. */
function lehm(b: Tonbild, oben: number): void {
  b.fuelle((x, j) => {
    const y = j + oben, tief = y - NARBE[x], rest = LINIE[x] + 3 - y;
    if (tief < 0 || rest < 0) return null;
    const s = tief / (tief + rest), lage = tief + (ringfbm(x, 1, BREITE, 70, 1, 2, 5) - 0.5) * 16, band = (lage / 9) % 1, schicht = ringfbm(x, Math.floor(lage / 9) * 20, BREITE, 60, 9, 2, 41) - 0.5, w = glatt(0.3, 0.7, bucht(x));
    const riss = glatt(0.045, 0, Math.abs(ringfbm(x, y * 0.7, BREITE, 20, 13, 3, 77) - 0.5)) * (1 - w), nass = glatt(0.72, 1, s);
    const t = klemme(0.46 + schicht * 0.3 + (band < 0.16 ? -0.14 : band < 0.34 ? 0.1 : 0) - riss * 0.24 - nass * 0.22 + (ringfbm(x, y, BREITE, 9, 4, 2, 3) - 0.5) * 0.18, 0.04), kies = 0.4 + (ringfbm(x, y, BREITE, 26, 3, 3, 14) - 0.5) * 0.3 - nass * 0.2;
    return [mix(t * 0.5, kies * 0.5, w), mix(t * 0.7, kies * 0.8, w), 0.5 * w, Math.min(1, tief) * klemme(rest)];
  });
  b.uebermale({ abstand: 5, l: 12, b: 2, winkel: () => 0, dreh: 0.24, seed: 8, deck: 0.55, ton: 0.12, sperre: true });
}

export function ufer(): Ebenen {
  const oben = 622, b = new Tonbild(BREITE, 110, true, true), r = zufall(55);
  lehm(b, oben);
  for (const s of STEINE) if (s.s < 14 || r() < 0.55) stein(b, s, oben, 'platte');
  b.stimme(([ton, licht, art], x, j) => {
    const f = 1 - 0.5 * klemme(1 - (j + oben - NARBE[x] - 3) / 11) * (1 - bucht(x) * 0.6);
    return [ton * f, licht * f, art];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Überhängendes Gras: nur in Büscheln, dazwischen bleibt der Lehm frei. */
function haenger(b: Tonbild, x: number, l: number, neig: number, dunkel: number, licht: number, oben: number): void {
  const p: Knoten[] = [], kante = NARBE[spalte(x)] - oben;
  for (let q = 0; q <= 6; q++) {
    const t = q / 6;
    p.push([x + neig * t, kante + 1 - Math.sin(t * 2.4) * 5 * (1 - t) + l * t * t, 1.15 * (1 - t) ** 0.6 + 0.15]);
  }
  b.zug(p, (t) => [dunkel * (1.05 - 0.6 * t), klemme(licht * (1.05 - 0.6 * t)), 0], 0.95);
}

export function grasnarbe(): Ebenen {
  const oben = 612, b = new Tonbild(BREITE, 120, true, true), r = zufall(71);
  for (let i = 0; i < 15000; i++) {
    const x = r() * BREITE, dicht = ringfbm(x, 2, BREITE, 60, 1, 3, 71), kies = bucht(x), licht = 0.14 + 0.6 * ringfbm(x, i % 7, BREITE, 22, 1, 2, 12), dunkel = 0.06 + r() * 0.1, neig = (r() - 0.5) * 9, trocken = r() < 0.16 ? 0.8 : 0;
    if (r() > (dicht - 0.34) * 3.4 - kies * 0.5) continue;
    if (r() < 0.36) haenger(b, x, (3 + r() ** 2 * 26) * (0.2 + dicht), neig * 2, dunkel, licht, oben);
    else b.halm(x, NARBE[spalte(x)] + 3 + r() * 5 - oben, (6 + r() * 15) * (0.45 + dicht), neig, 1 + r() * 0.5, (t) => [dunkel * (0.5 + 0.8 * t), klemme(licht * (0.5 + 0.8 * t) + 0.14 * t), trocken], 0.95);
  }
  SCHILF.forEach(([x, breit, hoch, n], i) => { if (fbm(i * 1.7, 3, 2, 4) > 0.36) papyrus(b, x, (X) => LINIE[spalte(X)] + 3 - oben, breit * 0.8, hoch * 1.15, Math.round(n * 0.55), 300 + i); });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}
