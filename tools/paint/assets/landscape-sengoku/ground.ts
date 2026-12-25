// Boden der Welt Sengoku als Panorama: weiche Mooswiese, dunkles Ufer mit runden, bemoosten Steinen und Pfahlreihen, Silberhaar am Wasser.
import { fbm, glatt, klemme, mix, ringfbm, zufall, type Ebenen } from '../../core';
import type { Knoten } from '../landscape/bark';
import { BREITE, GEH, spalte } from '../landscape/common';
import { bucht, inBucht, LINIE, NARBE, SCHILF, STEINE, WIESE } from '../landscape/shoreline';
import { Tonbild } from '../landscape/toneImage';
import { stein } from '../landscape-nil/kit/stones';
import { silberhaar } from './plants';

/** Moospolster in der Wiese: weiche, runde Flecken, vorn weniger. */
const polster = (x: number, t: number) => glatt(0.5, 0.62, ringfbm(x, t * 26, BREITE, 90, 12, 2, 27) + 0.1 - t * 0.22);

export function wiese(): Ebenen {
  const oben = 572, b = new Tonbild(BREITE, 100, true, true), r = zufall(91), t = (x: number, y: number) => klemme((y - WIESE[spalte(x)]) / (NARBE[spalte(x)] - WIESE[spalte(x)]));
  b.fuelle((x, j) => {
    const y = j + oben, tief = y - WIESE[x], m = polster(x, t(x, y));
    if (tief < 0) return null;
    return [klemme(mix(0.12, 0.18, m) + (ringfbm(x, j, BREITE, 34, 7, 3, 6) - 0.5) * 0.24, 0.02), klemme(mix(0.32, 0.38, m) + (ringfbm(x, j, BREITE, 26, 5, 3, 8) - 0.5) * 0.24 - tief / 400), m, klemme(tief / 2)];
  });
  const lagen = Array.from({ length: 16500 }, () => [r() * BREITE, r()]).sort((p, q) => p[1] - q[1]);
  lagen.forEach(([x, u], i) => {
    const y = WIESE[spalte(x)] + 2 + u * (NARBE[spalte(x)] + 4 - WIESE[spalte(x)]) - oben, m = polster(x, u), licht = 0.17 + 0.48 * ringfbm(x, y, BREITE, 60, 14, 3, 17), dunkel = 0.07 + r() * 0.1;
    if (r() < m) { b.strich(x, y, (r() - 0.5) * 0.5, 3 + r() * 7, 1.4 + r() * 1.4, [0.12 + r() * 0.12, licht * (0.7 + r() * 0.5), 1], 0.6, i, { form: 2 }); return; }
    b.halm(x, y, (4 + 9 * u) * (0.5 + r() * 0.8), (r() - 0.42) * 7, 0.8 + u * 0.6, (v) => [dunkel * (0.45 + 0.75 * v), klemme(licht * (0.45 + 0.75 * v) + v * 0.13), 0], 0.9);
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Dunkle Erde mit feinen Wurzeln, an den Buchten grauer Kies. */
export function erde(b: Tonbild, oben: number, r: () => number): void {
  b.fuelle((x, j) => {
    const y = j + oben, tief = y - NARBE[x], rest = LINIE[x] + 3 - y;
    if (tief < 0 || rest < 0) return null;
    const s = tief / (tief + rest), schicht = ringfbm(x + s * 120, y + ringfbm(x, 1, BREITE, 50, 1, 2, 5) * 30, BREITE, 70, 8, 4, 41), w = glatt(0.3, 0.7, bucht(x) + (schicht - 0.5) * 0.5), kies = 0.3 + (ringfbm(x, y, BREITE, 9, 3, 3, 14) - 0.5) * 0.5 - 0.14 * glatt(0.7, 1, s), t = klemme(0.4 - s * 0.26 + (schicht - 0.5) * 0.6, 0.04, 0.9);
    return [mix(t * 0.5, kies * 0.5, w), mix(t * 0.64, kies * 0.7, w), 0.85 * w, Math.min(1, tief) * klemme(rest)];
  });
  b.uebermale({ abstand: 5, l: 11, b: 2.2, winkel: (x, j) => (ringfbm(x, j, BREITE, 60, 20, 2, 9) - 0.5) * 1.4, dreh: 0.4, seed: 8, deck: 0.65, ton: 0.15, sperre: true });
  for (let i = 0; i < 120; i++) {
    const x = r() * BREITE, l = 12 + r() * 30, p: Knoten[] = [];
    if (bucht(x) > 0.4 || ringfbm(x, 5, BREITE, 300, 1, 2, 44) < 0.5) continue;
    for (let k = 0; k <= 7; k++) p.push([x + Math.sin(k * 0.9 + i) * 3 + k * (r() - 0.5) * 3, NARBE[spalte(x)] + 1 - oben + (l * k) / 7, 1.4 * (1 - k / 8) + 0.3]);
    b.zug(p, () => [0.13, 0.2, 0], 0.9);
  }
}

function pfahl(b: Tonbild, x: number, fuss: number, h: number, d: number, seed: number): void {
  for (let j = 0; j < h; j++) for (let k = -4; k <= 4; k++) {
    const v = k / d, a = klemme((1 - Math.abs(v)) * d + 0.5), kopf = j > h - 2.4 ? 1 : 0, korn = fbm((x + k) / 2, (fuss - j) / 14, 2, seed) - 0.5, nass = glatt(7, 2, j);
    if (a > 0) b.punkt(x + k, fuss - j, [klemme(0.17 + korn * 0.2 - Math.abs(v) * 0.09 + kopf * 0.12 - nass * 0.08), klemme(0.24 + korn * 0.24 - Math.abs(v) * 0.14 + kopf * 0.24 - nass * 0.16), 0], a);
  }
}

/** Reihen kurzer Pfähle, die das Ufer halten; Lage [Mitte, Zahl]. */
const PFAEHLE: [number, number][] = [[250, 15], [1010, 19], [1720, 13], [2430, 18], [3130, 16], [3690, 12]];

function pfaehle(b: Tonbild, oben: number, r: () => number): void {
  for (const [mitte, n] of PFAEHLE) for (let i = 0; i < n; i++) {
    const x = mitte + (i - n / 2) * 8.4 + (r() - 0.5) * 2, s = spalte(x), fuss = LINIE[s] + 4 - oben, h = 17 + r() * 8, d = 3.1 + r() * 0.8;
    pfahl(b, x, fuss, h, d, i);
  }
}

export function ufer(): Ebenen {
  const oben = 622, b = new Tonbild(BREITE, 110, true, true), r = zufall(55);
  erde(b, oben, r);
  for (let i = 0; i < 520; i++) { const x = inBucht(r), s = spalte(x); stein(b, { x, y: NARBE[s] + 9 + r() * (LINIE[s] - NARBE[s] - 6), s: 0.9 + r() ** 3 * 3.6, flach: 0.6 + r() * 0.2, seed: r() * 99 }, oben); }
  pfaehle(b, oben, r);
  for (const q of STEINE) if (PFAEHLE.every(([m, n]) => Math.abs(q.x - m) > n * 4.4)) stein(b, { ...q, s: q.s * 1.12, flach: q.flach + 0.1 }, oben);
  b.stimme(([ton, licht, art], x, j) => {
    const f = 1 - 0.5 * klemme(1 - (j + oben - NARBE[x] - 3) / 13) * (1 - bucht(x) * 0.6);
    return [ton * f, licht * f, art];
  });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Moospolster auf den großen Steinen. */
export function steinmoos(b: Tonbild, oben: number, r: () => number, frei = (x: number) => PFAEHLE.every(([m, n]) => Math.abs(x - m) > n * 4.4)): void {
  for (const s of STEINE) if (s.s > 9 && frei(s.x)) for (let i = 0; i < s.s * s.s * 0.6; i++) {
    const w = r() * 6.283, q = Math.sqrt(r()), u = Math.cos(w) * q, v = Math.sin(w) * q, x = s.x + u * s.s, y = s.y + v * s.s * s.flach;
    if (v > -0.02 + (ringfbm(x, y, BREITE, 9, 6, 2, 15) - 0.5) * 1.2) continue;
    b.strich(x, y - oben, u * 0.8, 1.3 + r() * 1.8, 0.7 + r() * 0.6, [0.1 + r() * 0.12, klemme(0.24 - v * 0.34 + r() * 0.12), 1], 0.75, i, { form: 2 });
  }
}

/** Halme an der Narbe: ein Teil steht, ein Teil hängt über die Böschung. */
export function halmsaum(b: Tonbild, oben: number, r: () => number): void {
  for (let i = 0; i < 17500; i++) {
    const x = r() * BREITE, k0 = NARBE[spalte(x)] - oben, dicht = ringfbm(x, 2, BREITE, 40, 1, 3, 71), kies = bucht(x), licht = 0.13 + 0.58 * ringfbm(x, i % 7, BREITE, 22, 1, 2, 12), dunkel = 0.06 + r() * 0.1, neig = (r() - 0.42) * 9;
    if (r() < 0.45) {
      if (r() > (dicht - 0.3) * 2.2 - kies * 0.6) continue;
      const l = (4 + r() ** 2 * 26) * (0.3 + dicht), p: Knoten[] = Array.from({ length: 7 }, (_v, q) => [x + neig * 2 * (q / 6), k0 + 1 - Math.sin((q / 6) * 2.4) * 5 * (1 - q / 6) + l * (q / 6) ** 2, 1.1 * (1 - q / 6) ** 0.6 + 0.15]);
      b.zug(p, (t) => [dunkel * (1.05 - 0.6 * t), klemme(licht * (1.05 - 0.6 * t)), 0], 0.95);
    } else b.halm(x, k0 + 3 + r() * 5, (5 + r() * 12) * (0.5 + dicht) * (1 - kies * 0.4), neig, 1 + r() * 0.5, (t) => [dunkel * (0.5 + 0.8 * t), klemme(licht * (0.5 + 0.8 * t) + 0.13 * t), 0], 0.95);
  }
}

export function grasnarbe(): Ebenen {
  const oben = 612, b = new Tonbild(BREITE, 120, true, true), r = zufall(71);
  steinmoos(b, oben, r);
  halmsaum(b, oben, r);
  SCHILF.forEach(([x, breit, hoch, n], i) => { if (i % 3 !== 1) silberhaar(b, x, (X) => LINIE[spalte(X)] + 3 - oben, breit * 0.9, hoch, Math.round(n * 0.9), 300 + i); });
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}
