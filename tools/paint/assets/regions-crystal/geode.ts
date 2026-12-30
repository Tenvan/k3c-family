// Druse: Die Halle ist das Innere einer riesigen Kristallkugel. Rundum zeigen kurze Spitzen auf die Mitte, der Umriss ist ein Kranz.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { ACHTEL, fertig, gegend, kante, kristall, panorama, S, Schein, WEIT, zeile } from './common';

/** Hohlräume: Mitte, halbe Breite und Höhe. */
type Hohl = readonly [x: number, y: number, b: number, h: number];
const FERN: Hohl[] = [[720, 350, 600, 290], [2130, 330, 640, 310]];
const NAH: Hohl[] = [[1440, 330, 1290, 400]];

/** Spitzen auf dem Rand eines Hohlraums, zur Mitte gerichtet. */
function kranz(R: Relief, [x, y, b, h]: Hohl, n: number, lang: number, dick: number, z: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const w = ((i + r() * 0.8) / n) * Math.PI * 2, t = 1.03 + r() * 0.1, X = x + Math.cos(w) * b * t, Y = y + Math.sin(w) * h * t;
    if (Y > 640 || Y < -110) continue;
    const l = lang * (0.5 + 0.8 * r() ** 1.4), zu = Math.atan2(y - Y + (r() - 0.5) * 120, (x - X) * 0.55 + (r() - 0.5) * 120);
    kristall(R, X, Y, X + Math.cos(zu) * l, Y + Math.sin(zu) * l, dick * (0.5 + 0.7 * r()), z + r() * 14, seed + i * 3, 2.6);
  }
}

const huelle = (hohl: Hohl[], seed: number) => (px: number, py: number) => {
  const x = px / S, y = py / S - 60;
  return hohl.reduce((m, [hx, hy, b, h]) => Math.min(m, (Math.hypot((((x - hx + WEIT * 1.5) % WEIT) - WEIT / 2) / b, (y - hy) / h) - 1) * h), 90) * S + (fbm(px / 40, py / 34, 3, seed) - 0.5) * 16 * glatt(0, 60, px) * glatt(WEIT * S, WEIT * S - 60, px);
};

function malen(hohl: Hohl[], o: { seed: number; n: number; lang: number; dick: number; dunst: [number, number]; ruhe: number; tiefe: number }): Ebenen {
  return fertig(panorama({
    seed: o.seed, boden: kante(604, [], 12, o.seed + 1), tiefe: o.tiefe, ruhe: o.ruhe, strich: 0.42, dunst: (_x, y) => o.dunst[0] + o.dunst[1] * glatt(160, 590, y),
    mehr: (R) => {
      R.masse(huelle(hohl, o.seed + 2), { rund: 30, amp: 10, sx: 60, sy: 50, seed: o.seed + 3, fac: 0.3, gross: 8, k: 8, y1: Math.ceil(zeile(640)) });
      hohl.forEach((h, i) => { kranz(R, h, o.n, o.lang, o.dick, 8, o.seed + 100 + i * 400); kranz(R, h, Math.round(o.n * 0.7), o.lang * 0.6, o.dick * 0.8, 24, o.seed + 900 + i * 400); });
    },
  }));
}

/** Weicher Schein in der Mitte jedes Hohlraums. */
function schein(): Ebenen {
  const s = new Schein(2);
  for (const [x, y, b, h] of FERN) s.fleck(x, y + 40, b * 0.95, h * 0.95, [1, 0.9, 0.72], 0.5);
  return s.fertig();
}

export const druse: Stueck[] = [
  gegend('druse-fern', () => malen(FERN, { seed: 4100, n: 64, lang: 190, dick: 27, dunst: [0.22, 0.34], ruhe: 1, tiefe: 0.7 })),
  gegend('druse-nah', () => malen(NAH, { seed: 4200, n: 74, lang: 270, dick: 42, dunst: [0.06, 0.26], ruhe: 1, tiefe: 1 })),
  gegend('druse-schein', schein, { ...ACHTEL, ring: true }),
];
