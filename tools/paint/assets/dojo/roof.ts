// Dach des Ninja-Dojos: dickes, altes Reet mit Moos, First aus Rinde mit gekreuzten Hölzern und Eisenspitzen.
import { fbm, glatt, glied, klemme, kurve, mix3, zufall, type Pt } from '../../core';
import { rohr } from '../houses-sengoku/goods';
import { BAMBUS_ALT, LACK, ton, ZEDER } from '../houses-sengoku/stuffs';
import type { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { STAHL } from '../houses/tones';
import { MOOS, SEIL, stimme } from '../shared/build/materials';

const REET = ton('#7d6f58', '#3a3229', '#c0aa7c');
/** Halle: Mitte x, halbe Breite der Wand, Boden der Veranda, Traufe, First. */
export const X = -56, W = 94, VERANDA = -14, TRAUFE = -90, FIRST = -152;

/** Lage auf dem Dach: u quer -1..1, v vom First (0) zur Traufe (1); oben steil, unten weit ausgestellt. */
const HALB_FIRST = 63, HALB_TRAUFE = 122;
export const ort = (u: number, v: number): [number, number] => [X + u * (HALB_FIRST + (HALB_TRAUFE - HALB_FIRST) * (0.16 * v + 0.84 * v ** 2.1)), TRAUFE + (FIRST - TRAUFE) * (1 - v) ** 0.92 + 5 * v * (1 - u * u) * 0.6 - 3 * Math.abs(u) ** 5 * v];

/** Dickes, altes Reetdach mit Moos; vorn die geschnittene Kante. */
export function reetdach(h: Haus): void {
  const r = zufall(41), N = 14, rand = Array.from({ length: N + 1 }, (_v, i) => ort(-1 + (2 * i) / N, 1)), dick = 11;
  // Schatten und Sparren unter der Traufe
  h.form([...rand, [X + W + 6, TRAUFE + 20], [X - W - 6, TRAUFE + 20]], { f: stimme(ZEDER, -1), rund: 3, lk: 0.45, ao: 0.4, aoR: 5 });
  for (let i = 0; i <= 17; i++) { const u = -0.93 + (1.86 * i) / 17, [x, y] = ort(u, 1); h.strich([[X + klemme(x - X, -W - 8, W + 8), TRAUFE + 19, 1.5], [x * 0.99 + X * 0.01, y + dick, 1.9]], stimme(ZEDER, i % 2 ? -0.1 : -0.4), { ao: 0.5, aoR: 2, lk: 0.7 }); }
  // Schnittkante der Traufe
  h.form(kurve([...rand.map(([x, y], i): Pt => [x, y - 2, i % N ? 0 : 1]), ...rand.slice().reverse().map(([x, y], i): Pt => [X + (x - X) * 0.985, y + dick, i % N ? 0 : 1])], true, 3), { f: (x, y) => stimme(REET, (fbm(x / 1.8, y / 9, 2, 5) - 0.5) * 2.2 - 0.35), rund: 5, ao: 0.7, aoR: 7, win: 1.57 });
  for (let i = 0; i < 165; i++) { const [x, y] = ort(-0.985 + r() * 1.97, 1), a = y + 1 + r() * 4; h.strich([[x, a, 0.7], [x + (r() - 0.5), a + 4 + r() * 5, 0.5]], stimme(REET, (r() - 0.4) * 1.5), { a: 0.8, ao: 0 }); }
  // Fläche
  const flaeche: Pt[] = [];
  for (let i = 0; i <= 8; i++) flaeche.push([...ort(-1, i / 8), i % 8 ? 0 : 1] as Pt);
  for (let i = 1; i < N; i++) flaeche.push([...ort(-1 + (2 * i) / N, 1)] as Pt);
  for (let i = 8; i >= 0; i--) flaeche.push([...ort(1, i / 8), i % 8 ? 0 : 1] as Pt);
  const moos = (x: number, y: number) => glatt(0.46, 0.6, fbm(x / 30 + 4, y / 15, 3, 8) + 0.1 * glatt(FIRST, TRAUFE, y));
  h.form(kurve(flaeche, true, 4), { f: (x, y) => mix3(stimme(REET, (fbm(x / 4, y / 22, 3, 6) - 0.5) * 1.6 - 0.15), MOOS, 0.7 * moos(x, y)), rund: 9, ao: 0.6, aoR: 6, win: 1.57 }).neige(0, -0.32);
  const halme = Array.from({ length: 1150 }, () => [r() * 2 - 1, Math.sqrt(r()) * 0.98]).sort((a, b) => a[1] - b[1]);
  for (const [u, v] of halme) {
    const [x, y] = ort(u * 0.985, v), [x1, y1] = ort(u * 0.985, Math.min(1.02, v + 0.1 + r() * 0.1)), stufe = (v * 4) % 1;
    h.strich([[x, y, 0.8], [(x + x1) / 2, (y + y1) / 2, 1.15], [x1 + (r() - 0.5), y1, 0.4]], mix3(stimme(REET, (r() - 0.5) * 1.7 + (stufe < 0.2 ? -0.5 : 0.12)), mix3(MOOS, [0.58, 0.68, 0.28], 0.2 + r() * 0.7), 0.75 * moos(x, y) * (r() < 0.8 ? 1 : 0)), { rund: 1, ao: 0.16, aoR: 1.4 });
  }
}

/** First: Rindenhaube, Bambusstangen und gekreuzte Reiter; an den Enden hohe Kreuzhölzer mit Eisenspitzen. */
export function first(h: Haus): void {
  const l = X - HALB_FIRST - 5, r = X + HALB_FIRST + 5, y = FIRST;
  h.form(kurve([[l, y + 8, 1], [l + 3, y - 6, 1], [X, y - 5], [r - 3, y - 6, 1], [r, y + 8, 1], [X, y + 9]], true, 6), { f: (a, c) => stimme(ZEDER, (fbm(a / 7, c / 2, 2, 12) - 0.5) * 1.6 - 0.5), rund: 5, ao: 0.7, aoR: 6, win: 0 });
  for (const v of [6, -1]) rohr(h, l - 3, y + v, r + 3, y + v, 1.9, 70 + v, BAMBUS_ALT);
  for (let i = 0; i <= 5; i++) { const x = l + 14 + ((r - l - 28) * i) / 5; for (const q of [-1, 1]) balken(h, [x - q * 6.5, y + 13, x + q * 4, y - 11], 1.8, 80 + i * 3 + q, ZEDER); h.strich([[x - 3, y - 4, 1.1], [x + 3, y - 4, 1.1]], SEIL, { ao: 0.4, aoR: 1.4 }); }
  for (const q of [-1, 1]) {
    const x = q < 0 ? l + 2 : r - 2;
    for (const s of [-1, 1]) { balken(h, [x - s * 11, y + 15, x + s * 11, y - 25], 2.9, 110 + q + s * 2, LACK); h.form(glied([[x + s * 9.4, y - 22, 3], [x + s * 12.4, y - 28, 2]]), { f: stimme(STAHL, 0.2), rund: 2, glanz: 0.7, ao: 0.4, aoR: 2 }); }
    for (const v of [-2, 1, 4]) h.strich([[x - 5, y - 4 + v, 1], [x + 5, y - 5 + v, 1]], SEIL, { ao: 0.5, aoR: 1.4 });
  }
}
