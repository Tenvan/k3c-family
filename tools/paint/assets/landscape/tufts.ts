// Einzelnes Gras, Art „gras“: Büschel auf der Wiese, Gras am Fuß der Stämme und Schilf am Wasser.
import { klemme, zufall, type Ebenen, type Stueck } from '../../core';
import type { Knoten } from './bark';
import { ruhend } from './common';
import { Tonbild } from './toneImage';

/** Büschel: Halme fächern aus einem Punkt, die Spitzen fangen das Licht. */
function bueschel(h: number, zahl: number, seed: number): Ebenen {
  const b = new Tonbild(Math.ceil(h * 3) + 12, Math.ceil(h * 1.3) + 14, false, true), r = zufall(seed), fx = b.w / 2, fy = b.h - 8;
  for (let i = 0; i < zahl; i++) {
    const s = ((i + r()) / zahl) * 2 - 1, dunkel = 0.05 + r() * 0.06, licht = 0.7 + r() * 0.5, lang = h * (0.45 + r() * 0.65) * (1 - 0.3 * s * s);
    b.halm(fx + s * h * 0.32, fy + r() * 4, lang, s * h * 0.6 + (r() - 0.5) * h * 0.3, 0.9 + h / 44, (t) => [dunkel * (0.7 + 0.6 * t), klemme((0.2 + 0.5 * t ** 1.5) * licht), 0]);
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Gras am Fuß eines Stamms der Breite `stamm`: verdeckt den Übergang in den Boden, vorn dichter als an den Seiten. */
function fussgras(stamm: number, seed: number): Ebenen {
  const b = new Tonbild(Math.ceil(stamm * 3.6) + 40, 48, false, true), r = zufall(seed), fx = b.w / 2, fy = 32;
  const halme = Array.from({ length: Math.round(stamm * 3.4) }, () => [(r() + r() + r() - 1.5) * stamm * 1.15, r()]).sort((p, q) => p[1] - q[1]);
  for (const [s, tiefe] of halme) {
    const rand = Math.abs(s) / (stamm * 1.7), h = (7 + r() * 13) * (1 - 0.6 * rand), dunkel = 0.05 + r() * 0.04, licht = 0.1 + 0.36 * r();
    b.halm(fx + s, fy + 4 + tiefe * 8, h, (r() - 0.5) * 10, 1 + r() * 0.8, (t) => [dunkel * (0.6 + 0.8 * t), klemme(licht * (0.6 + 0.8 * t)), 0], 0.95);
  }
  return { farbe: b.ebene(), fx, fy };
}

/** Rohrkolben auf einem dünnen Stängel. */
function kolben(b: Tonbild, x: number, y: number, h: number, neig: number): void {
  const p: Knoten[] = Array.from({ length: 11 }, (_v, i) => [x + neig * (i / 10) ** 2, y - h * (i / 10), 1.2 - 0.05 * i]);
  b.zug(p, (t) => [0.06, 0.12 + 0.2 * t, 0]);
  const [ax, ay] = p[8], [bx, by] = p[9];
  b.zug([[ax, ay, 1.6], [ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3, 2.9], [ax + (bx - ax) * 1.4, ay + (by - ay) * 1.4, 2.8], [ax + (bx - ax) * 1.7, ay + (by - ay) * 1.7, 1]], () => [0.03, 0.09, 0]);
}

/** Schilf am Wasser: schmale Gruppe, außen niedriger. */
function schilf(breit: number, h: number, zahl: number, rohr: number, seed: number): Ebenen {
  const b = new Tonbild(breit * 2 + Math.ceil(h * 1.4) + 20, Math.ceil(h * 1.45) + 16, false, true), r = zufall(seed), fx = b.w / 2, fy = b.h - 10;
  for (let i = 0; i < rohr; i++) kolben(b, fx + (r() * 2 - 1) * breit * 0.6, fy + 3, h * (1.02 + r() * 0.25), (r() - 0.4) * h * 0.25);
  for (let i = 0; i < zahl; i++) {
    const s = r() + r() - 1, hh = h * (0.5 + r() * 0.6) * (1 - s * s * 0.5), licht = 0.1 + 0.42 * r();
    b.halm(fx + s * breit, fy + r() * 4, hh, (r() - 0.38) * hh * 0.55, 0.9 + r() * 1.1, (t) => [0.05 + 0.02 * t, licht * (0.35 + 0.9 * t), 0]);
  }
  return { farbe: b.ebene(), fx, fy };
}

export const graeser: Stueck[] = [
  ...([[14, 13, 716], [17, 15, 1050], [21, 17, 1474], [25, 19, 1632], [32, 23, 1810]] as const).map(([h, n, seed], i) => ruhend(`bueschel-${i + 1}`, () => bueschel(h, n, seed))),
  ...([[52, 77], [82, 78], [122, 79]] as const).map(([b, seed], i) => ruhend(`fussgras-${i + 1}`, () => fussgras(b, seed))),
  ...([[26, 42, 28, 0, 81], [40, 56, 44, 2, 82], [22, 70, 30, 3, 83], [58, 48, 60, 1, 84]] as const).map(([b, h, n, k, seed], i) => ruhend(`schilf-${i + 1}`, () => schilf(b, h, n, k, seed))),
];
