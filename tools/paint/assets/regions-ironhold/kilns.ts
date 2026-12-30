// Hochöfen: eine Stadt aus bauchigen Flaschenöfen und hohen Schloten, jeder mit glühendem Maul; Schwefeldunst steht dazwischen.
import { glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { fertig, form, gegend, kante, MAUER, panorama, rohr, Schein, traeger, VIERTEL } from './common';

interface Ofen { x: number; h: number; b: number; schlot?: boolean }
const FUSS = 580;

/** Halbe Breite eines Flaschenofens: bauchig, dann langer Hals mit Kragen. */
const bauch = (q: Ofen, t: number) => (q.schlot ? q.b * (1 - 0.4 * t + (t > 0.94 ? 0.28 : 0) + (t < 0.12 ? 0.35 : 0)) : q.b * (0.34 + 0.66 * glatt(0.78, 0.3, t) + (t > 0.95 ? 0.12 : 0) + (t < 0.06 ? 0.08 : 0)));

function ofen(R: Relief, q: Ofen, fuss: number, z: number): void {
  form(R, { ...MAUER, rund: q.b * 0.26, x: q.x, y: fuss - q.h / 2, b: q.b * 1.5, h: q.h / 2, z, seed: Math.round(q.x), d: (u, v) => {
    const t = 0.5 - v / q.h, w = bauch(q, t), maul = q.schlot ? -9 : Math.min(q.b * 0.3 - Math.abs(u), v - q.h * 0.5 + q.h * 0.17 - (Math.abs(u) / (q.b * 0.3)) ** 2 * q.h * 0.05);
    return Math.min(w - Math.abs(u), q.h / 2 - Math.abs(v), -maul);
  } });
  // Eisenreifen
  for (const t of q.schlot ? [0.3, 0.55, 0.8] : [0.24, 0.44, 0.68]) form(R, { ...MAUER, amp: 1, rund: 4, x: q.x, y: fuss - q.h * t, b: q.b * 1.2, h: 6, z: z + q.b * 0.16, d: (u, v) => Math.min(bauch(q, t) + 3 - Math.abs(u), 5 - Math.abs(v)) });
}

const FERN: Ofen[] = [
  { x: 150, h: 330, b: 88 }, { x: 330, h: 470, b: 34, schlot: true }, { x: 560, h: 400, b: 112 }, { x: 800, h: 250, b: 70 }, { x: 930, h: 520, b: 38, schlot: true }, { x: 1190, h: 360, b: 96 }, { x: 1420, h: 280, b: 76 },
  { x: 1580, h: 490, b: 36, schlot: true }, { x: 1690, h: 430, b: 32, schlot: true }, { x: 1930, h: 410, b: 116 }, { x: 2180, h: 260, b: 74 }, { x: 2400, h: 380, b: 100 }, { x: 2590, h: 510, b: 38, schlot: true }, { x: 2760, h: 230, b: 62 },
];
const NAH: Ofen[] = [{ x: 420, h: 560, b: 172 }, { x: 780, h: 300, b: 96 }, { x: 1560, h: 640, b: 62, schlot: true }, { x: 1820, h: 380, b: 124 }, { x: 2620, h: 600, b: 58, schlot: true }];

function fern(): Ebenen {
  return fertig(panorama({
    seed: 3103, boden: kante(572, [], 8, 3101), tiefe: 0.6, ruhe: 0.95, strich: 0.42, bruch: 0.4, dunst: (_x, y) => 0.24 + 0.44 * glatt(180, 570, y),
    mehr: (R) => {
      FERN.forEach((q, i) => ofen(R, q, FUSS, 6 + (i % 3) * 8));
      rohr(R, 560, 300, 930, 270, 22, 4); rohr(R, 1190, 330, 1580, 250, 20, 4); rohr(R, 1930, 262, 2400, 300, 22, 4);
      const r = zufall(3105);
      for (let i = 0; i < 24; i++) traeger(R, i * 120, 556 - r() * 16, i * 120 + 116, 556 - r() * 16, 5, 30);
    },
  }));
}

function nah(): Ebenen {
  return fertig(panorama({
    seed: 3133, boden: kante(608, [], 10, 3131), tiefe: 0.9, ruhe: 0.9, strich: 0.5, bruch: 0.4, dunst: (_x, y) => 0.08 + 0.34 * glatt(120, 600, y),
    mehr: (R) => {
      NAH.forEach((q) => ofen(R, q, 616, 14));
      rohr(R, 420, 156, 1560, 176, 34, 6); rohr(R, 1820, 330, 2620, 210, 28, 6);
      for (let i = 0; i < 9; i++) traeger(R, 640 + i * 90, 170 + (i % 2) * 2, 640 + i * 90, 100, 7, 4);
      traeger(R, 600, 108, 1400, 108, 12, 5);
    },
  }));
}

/** Glut in den Mäulern, Funken und Schein über den Schloten. */
function glut(liste: Ofen[], fuss: number): Ebenen {
  const s = new Schein(), r = zufall(3150);
  for (const q of liste) {
    const y = fuss - q.h * 0.07;
    if (q.schlot) s.fleck(q.x, fuss - q.h - 14, q.b * 3.4, q.b * 3, [1, 0.42, 0.14], 0.5);
    else {
      s.fleck(q.x, y, q.b * 1.6, q.h * 0.3, [1, 0.4, 0.12], 0.55).fleck(q.x, y, q.b * 0.42, q.h * 0.13, [1, 0.72, 0.32], 1).fleck(q.x, y + 6, q.b * 0.3, q.h * 0.09, [1, 0.9, 0.6], 1);
      s.fleck(q.x, fuss - q.h - 10, q.b * 1.6, q.b * 1.2, [1, 0.5, 0.18], 0.5);
    }
    for (let i = 0; i < 10; i++) s.fleck(q.x + (r() - 0.5) * q.b * 2.4, fuss - q.h - r() * 130, 7, 7, [1, 0.7, 0.3], 0.9);
  }
  return s.fertig();
}

export const hochoefen: Stueck[] = [
  gegend('ofen-fern', fern), gegend('ofen-nah', nah), gegend('ofen-fern-glut', () => glut(FERN, FUSS), { ...VIERTEL, ring: true }), gegend('ofen-nah-glut', () => glut(NAH, 616), { ...VIERTEL, ring: true }),
];
