// Balkenhalle: Riesenkristalle liegen kreuz und quer wie gestürzte Säulen, vom Boden zur Decke und von Wand zu Wand. Der Umriss
// besteht aus langen Schrägen.
import { glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { fertig, gegend, kante, kristall, panorama } from './common';

/** Balken: Fuß, Spitze, halbe Breite. */
type Balken = readonly [x0: number, y0: number, x1: number, y1: number, b: number];
const FERN: Balken[] = [
  [60, 600, 520, 60, 34], [420, 600, 120, 190, 24], [560, -80, 900, 420, 30], [980, 600, 700, 150, 26], [1010, 600, 1560, 120, 40], [1330, -80, 1120, 330, 24], [1640, 600, 1480, 260, 22],
  [1740, 600, 2240, 20, 36], [2060, -80, 1800, 380, 28], [2290, 600, 2090, 230, 24], [2380, 600, 2850, 110, 34], [2700, -80, 2520, 300, 26], [2790, 600, 2620, 330, 20],
];
const NAH: Balken[] = [[-60, 640, 640, 130, 58], [700, 640, 420, 330, 36], [1300, -100, 960, 430, 50], [1360, 640, 2080, 60, 64], [1900, 640, 1700, 400, 32], [2560, -100, 2240, 380, 48], [2300, 640, 2700, 300, 40]];

function malen(liste: Balken[], o: { seed: number; klein: number; lang: number; dunst: [number, number]; boden: number; tiefe: number }): Ebenen {
  const boden = kante(o.boden, [[500, 260, -20], [1500, 300, -26], [2400, 240, -18]], 14, o.seed + 1), decke = kante(o.tiefe > 0.9 ? -40 : 24, [[700, 300, 50], [1900, 320, 44]], 30, o.seed + 2);
  return fertig(panorama({
    seed: o.seed, decke, boden, tiefe: o.tiefe, ruhe: 1.05, strich: 0.42, dunst: (_x, y) => o.dunst[0] + o.dunst[1] * glatt(140, 590, y),
    mehr: (R: Relief) => {
      const r = zufall(o.seed + 3);
      liste.forEach(([x0, y0, x1, y1, b], i) => kristall(R, x0, y0, x1, y1, b, 6 + ((i * 7) % 5) * 9, o.seed + 10 + i * 2, 2.1));
      for (let i = 0; i < o.klein; i++) {
        const x = r() * 2880, w = (r() - 0.5) * 1.9, l = o.lang * (0.3 + r() ** 2), oben = r() < 0.3;
        kristall(R, x, oben ? 0 : o.boden + 6, x + Math.sin(w) * l, oben ? Math.cos(w) * l : o.boden + 6 - Math.cos(w) * l, 7 + l * 0.09, 40 + r() * 20, o.seed + 100 + i * 2, 2.1);
      }
    },
  }));
}

export const balkenhalle: Stueck[] = [
  gegend('balken-fern', () => malen(FERN, { seed: 4400, klein: 60, lang: 120, dunst: [0.24, 0.4], boden: 572, tiefe: 0.6 })),
  gegend('balken-nah', () => malen(NAH, { seed: 4500, klein: 34, lang: 170, dunst: [0.05, 0.32], boden: 608, tiefe: 1 })),
];
