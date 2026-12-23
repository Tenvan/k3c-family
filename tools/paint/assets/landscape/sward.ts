// Grasnarbe als Panorama, Art „gras“: stehende Halme an der Uferkante, überhängendes Gras, Matten, Schilf am Wasser und Moos auf den Steinen.
import { fbm, glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import type { Knoten } from './bark';
import { BREITE, GEH, spalte } from './common';
import { bucht, LINIE, NARBE, SCHILF, STEINE, type Stein } from './shoreline';
import { Tonbild } from './toneImage';

const OBEN = 612;
const HOEHE = 120;

/** Moos auf der Oberseite eines großen Steins. */
function moos(b: Tonbild, s: Stein, r: () => number): void {
  for (let i = 0; i < s.s * s.s * 0.55; i++) {
    const w = r() * 6.283, q = Math.sqrt(r()), u = Math.cos(w) * q, v = Math.sin(w) * q, x = s.x + u * s.s * 0.9, y = s.y + v * s.s * s.flach * 0.9;
    const dicht = ringfbm(x, y, BREITE, 9, 6, 3, 15) - v * 0.22;
    if (v > 0.25 || dicht < 0.52) continue;
    b.strich(x, y - OBEN, u * 0.7 + (r() - 0.5) * 0.8, 1.2 + r() * 1.6, 0.6 + r() * 0.5, [0.1 + r() * 0.1, klemme(0.2 - v * 0.4 + r() * 0.1), 1], 0.4 + 0.3 * r(), i, { form: 2 });
  }
}

/** Ein überhängender Halm: über die Kante, dann nach unten. */
function haenger(b: Tonbild, x: number, l: number, neig: number, dunkel: number, licht: number): void {
  const p: Knoten[] = [], kante = NARBE[spalte(x)] - OBEN;
  for (let q = 0; q <= 6; q++) {
    const t = q / 6;
    p.push([x + neig * t, kante + 1 - Math.sin(t * 2.4) * 5 * (1 - t) + l * t * t, 1.15 * (1 - t) ** 0.6 + 0.15]);
  }
  b.zug(p, (t) => [dunkel * (1.05 - 0.6 * t), klemme(licht * (1.05 - 0.6 * t)), 0], 0.95);
}

/** Gras an der Kante: Büschel stehen dicht, dazwischen schaut die Erde durch; Matten hängen tief herab. */
function kante(b: Tonbild): void {
  const r = zufall(71);
  for (let i = 0; i < 19600; i++) {
    const x = r() * BREITE, dicht = ringfbm(x, 2, BREITE, 34, 1, 3, 71), kies = bucht(x), matte = glatt(0.52, 0.7, ringfbm(x, 4, BREITE, 58, 1, 2, 72)) * (1 - kies);
    const haengt = r() < 0.5, licht = 0.12 + 0.6 * ringfbm(x, i % 7, BREITE, 22, 1, 2, 12), dunkel = 0.06 + r() * 0.1, neig = (r() - 0.5) * 9;
    if (haengt && r() > (dicht - 0.3) * 2 + matte - kies * 0.6) continue;
    if (haengt) haenger(b, x, (4 + r() ** 2 * 32 + matte * r() ** 1.6 * 36) * (0.25 + dicht), neig * 2.2 + (ringfbm(x, 8, BREITE, 26, 1, 2, 3) - 0.5) * 34, dunkel, licht);
    else {
      const h = (5 + r() * 13) * (0.5 + dicht) * (1 - kies * 0.4);
      b.halm(x, NARBE[spalte(x)] + 3 + r() * 5 - OBEN, h, neig, 1 + r() * 0.5, (t) => [dunkel * (0.5 + 0.8 * t), klemme(licht * (0.5 + 0.8 * t) + 0.14 * t), 0], 0.95);
    }
  }
}

function schilf(b: Tonbild, [x, breit, hoch, n]: [number, number, number, number], seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const s = r() + r() - 1, X = x + s * breit, h = hoch * (0.5 + r() * 0.6) * (1 - s * s * 0.5), licht = 0.1 + 0.42 * r();
    b.halm(X, LINIE[spalte(X)] + 3 + r() * 5 - OBEN, h, (s * 0.3 + (r() - 0.44) * 0.5) * h, 0.75 + r() * 0.9, (t) => [0.05 + 0.02 * t, klemme(licht * (0.35 + 0.9 * t)), 0]);
  }
}

export function grasnarbe(): Ebenen {
  const b = new Tonbild(BREITE, HOEHE, true, true), r = zufall(58);
  for (const s of STEINE) if (s.s > 6 && fbm(s.x / 90, 3, 2, 8) > 0.36) moos(b, s, r);
  kante(b);
  SCHILF.forEach((g, i) => schilf(b, g, 300 + i));
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}
