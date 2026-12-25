// Boden der Welt Britannien als Panorama: satte, vom Wind gekämmte Wiese, dunkles Ufer mit Kalkplatten, Reste einer alten Trockenmauer, Rohrkolben.
import { glatt, hash2, klemme, mix, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH, spalte } from '../landscape/common';
import { bucht, inBucht, LINIE, NARBE, SCHILF, STEINE, WIESE } from '../landscape/shoreline';
import { Tonbild } from '../landscape/toneImage';
import { stein } from '../landscape-nil/kit/stones';
import { erde, halmsaum, steinmoos } from '../landscape-sengoku/ground';
import { rohrkolben } from './plants';

/** Klee in der Wiese: helle, runde Flecken. */
const klee = (x: number, t: number) => glatt(0.56, 0.66, ringfbm(x, t * 30, BREITE, 60, 14, 2, 127) + 0.05 - t * 0.2);

export function wiese(): Ebenen {
  const oben = 572, b = new Tonbild(BREITE, 100, true, true), r = zufall(191), t = (x: number, y: number) => klemme((y - WIESE[spalte(x)]) / (NARBE[spalte(x)] - WIESE[spalte(x)]));
  b.fuelle((x, j) => {
    const y = j + oben, tief = y - WIESE[x], m = klee(x, t(x, y)) * 0.8;
    return tief < 0 ? null : [klemme(0.13 + (ringfbm(x, j, BREITE, 40, 6, 3, 106) - 0.5) * 0.24, 0.02), klemme(mix(0.34, 0.4, m) + (ringfbm(x, j, BREITE, 30, 5, 3, 108) - 0.5) * 0.26 - tief / 400), m, klemme(tief / 2)];
  });
  const lagen = Array.from({ length: 17500 }, () => [r() * BREITE, r()]).sort((p, q) => p[1] - q[1]);
  lagen.forEach(([x, u], i) => {
    const y = WIESE[spalte(x)] + 2 + u * (NARBE[spalte(x)] + 4 - WIESE[spalte(x)]) - oben, m = klee(x, u), boe = ringfbm(x, u * 40, BREITE, 110, 24, 2, 117), licht = 0.15 + 0.52 * boe, dunkel = 0.07 + r() * 0.1;
    if (r() < m * 0.6) { b.strich(x, y, r() * 3, 1 + r() * 1.6, 0.9 + r() * 0.8, [0.13 + r() * 0.12, licht * (0.8 + r() * 0.5), 1], 0.7, i, { form: 2 }); return; }
    // Böen legen die Halme in Bahnen nach rechts
    b.halm(x, y, (5 + 10 * u) * (0.5 + r() * 0.8), (boe - 0.3) * 16 + (r() - 0.5) * 4, 0.8 + u * 0.6, (v) => [dunkel * (0.45 + 0.75 * v), klemme(licht * (0.45 + 0.75 * v) + v * 0.14), 0], 0.9);
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Mauerreste am Ufer: [linke Kante, Länge, Lagen]. */
const MAUERN: [number, number, number][] = [[210, 150, 3], [980, 120, 2], [1690, 170, 3], [2400, 110, 2], [3080, 160, 3]];
const frei = (x: number) => MAUERN.every(([m, l]) => x < m - 16 || x > m + l + 16);

/** Trockenmauer aus flachen Kalkplatten; an den Enden fehlen Steine. */
function trockenmauer(b: Tonbild, oben: number, [x0, lang, lagen]: [number, number, number]): void {
  for (let z = 0; z < lagen; z++) for (let x = x0 + z * 13 + hash2(z, x0, 3) * 10, i = 0; x < x0 + lang - z * 15; i++) {
    const w = 8 + hash2(i, z, x0) * 9, s = spalte(x), fuss = LINIE[s] - 2 - oben;
    if (hash2(i, z, 77) > (z === lagen - 1 ? 0.4 : 0.06)) stein(b, { x: x + w / 2, y: fuss - z * 7.4 - 2 + oben, s: w * 0.62, flach: 0.62, seed: hash2(i, z, 5) * 99 }, oben, 'platte');
    x += w + 0.8;
  }
}

export function ufer(): Ebenen {
  const oben = 622, b = new Tonbild(BREITE, 110, true, true), r = zufall(155);
  erde(b, oben, r);
  for (let i = 0; i < 560; i++) { const x = inBucht(r), s = spalte(x); stein(b, { x, y: NARBE[s] + 9 + r() * (LINIE[s] - NARBE[s] - 6), s: 1 + r() ** 3 * 4.4, flach: 0.5 + r() * 0.2, seed: r() * 99 }, oben, i % 2 ? 'platte' : 'rund'); }
  for (const m of MAUERN) trockenmauer(b, oben, m);
  for (const [i, q] of STEINE.entries()) if (frei(q.x)) stein(b, { ...q, s: q.s * 1.1 }, oben, i % 3 ? 'platte' : 'rund');
  b.stimme(([ton, licht, art], x, j) => {
    const f = 1 - 0.5 * klemme(1 - (j + oben - NARBE[x] - 3) / 13) * (1 - bucht(x) * 0.6);
    return [ton * f, licht * f, art];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

export function grasnarbe(): Ebenen {
  const oben = 612, b = new Tonbild(BREITE, 120, true, true), r = zufall(171);
  steinmoos(b, oben, r, frei);
  halmsaum(b, oben, r);
  SCHILF.forEach(([x, breit, hoch, n], i) => { if (i % 4 !== 2) rohrkolben(b, x, (X) => LINIE[spalte(X)] + 3 - oben, breit * 0.9, hoch * 1.06, n, 400 + i); });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}
