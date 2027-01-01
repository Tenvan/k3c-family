// Berge in den Panoramen der Oberfläche: Ketten mit Graten im Höhenfeld, Schnee über einer Grenze.
import { fbm, glatt, klemme } from '../../../core';
import { Relief } from '../../cave/relief';
import type { Tonbild } from '../../landscape/toneImage';
import { S, WEIT, zeile } from './panorama';

/** Gipfel: Lage, Höhe über dem Fuß, halbe Breite am Fuß; `spitz` > 1 zieht die Flanken ein. */
export type Gipfel = readonly [x: number, hoch: number, breit: number, spitz?: number];

/** Oberkante einer Kette aus Gipfeln, `fuss` = Höhe des Tals im Vorbild. */
export function kamm(fuss: number, gipfel: readonly Gipfel[], rau: number, seed: number): (x: number) => number {
  return (x) => {
    const h = gipfel.reduce((m, [g, hoch, breit, spitz = 1.15]) => {
      const d = Math.abs(((x - g + WEIT * 1.5) % WEIT) - WEIT / 2) / breit;
      return Math.max(m, d < 1 ? hoch * (1 - d) ** spitz : 0);
    }, 0), saum = glatt(0, 60, x) * glatt(WEIT, WEIT - 60, x);
    return fuss - h - (fbm(x / 46, seed, 4, seed) - 0.5) * rau * saum * Math.min(1, 0.25 + h / 160);
  };
}

/** Setzt eine Kette ins Höhenfeld; `grat` teilt die Flanken in Licht- und Schattenseite. */
export function kette(R: Relief, linie: (x: number) => number, o: { z: number; seed: number; amp?: number; fac?: number; rund?: number }): void {
  R.masse((x, y) => y - zeile(linie(x / S)), { rund: 30, amp: 34, sx: 46, sy: 70, fac: 0.85, gross: 26, kipp: 0.35, k: 1, ...o });
}

/** Schnee: hebt den Ton über der Grenze an, wo die Fläche nicht zu steil im Schatten liegt. */
export function schnee(b: Tonbild, grenze: (x: number) => number, menge = 0.5): void {
  b.stimme((c, x, y) => {
    const d = zeile(grenze(x / S)) - y + (fbm(x / 16, y / 13, 3, 77) - 0.5) * 60;
    return [klemme(c[0] + menge * glatt(-6, 14, d) * (0.45 + c[0])), c[1], c[2]];
  });
}
