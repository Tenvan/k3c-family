// Fluss der Höhle (L500): dunkles, stilles Wasser. Ufer aus nassem Kalk mit Sinterfahnen und kleinen Tropfsteinen, davor Inseln aus
// Tropfstein. Die Tropfenringe rechnet der Shader (`rings` unter `river` in `data/painted/cave.json`).
import { glatt, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { KANTE } from '../cave/floor';
import { maleFels, type Stelle } from '../cave/limestone';
import { Relief } from '../cave/relief';
import type { Werte } from '../landscape/toneImage';
import { BREITE, buchten, spalte, stuecke as fluss } from '../river/common';
import { maleUfer, ufersteine } from '../river/shore';
import { imWasser } from '../river/wet';

const { ruhend, familie } = fluss('hoehle');
const WASSER = buchten(696, 13, [210, 480, 860, 1130, 1490, 1710, 2150, 2440, 2700, 3120, 3340, 3680], 10, 4747);

/** Nasser Kalk: dunkel in den Fugen, mit einzelnen Glanzstellen, wo das Wasser herabläuft. */
function nass(q: Stelle, tief: number): Werte {
  const hell = klemme(0.4 - 0.75 * q.ny + 0.1 * q.nx), glanz = glatt(0.58, 0.76, ringfbm(q.x, q.y, BREITE, 9, 34, 3, 77)) * (0.25 + 0.75 * glatt(0.15, 0.8, tief)) * klemme(q.ao);
  return [klemme(q.ton * 0.55), klemme((q.ton * 0.75 + hell * 0.42 * klemme(q.ao)) * 1.5 - 0.14) * mix(1.05, 0.6, tief) + glanz * 0.3, klemme(0.95 * (1 - q.moos * 0.4))];
}

/** Sinterfahnen an der Kante, dazu Gruppen kleiner Kegel, die vom Ufer aufragen. */
function sinter(R: Relief, r: () => number): void {
  for (let i = 0; i < 130; i++) {
    const x = r() * BREITE, k = KANTE[spalte(x)], l = (WASSER[spalte(x)] - k) * (0.35 + 0.6 * r()), d = 3 + r() * 6;
    R.zapfen({ x0: x, y0: k + 1, x1: x + (r() - 0.5) * 4, y1: k + 4 + l, seed: 4700 + i, z: 8, k: 5, krumm: 0.3, sink: 6, r: (t) => d * (1 - t) ** 0.6 + 0.8 });
  }
  for (let i = 0; i < 64; i++) {
    const x = r() * BREITE, s = 5 + r() ** 2.4 * 20;
    R.stein(x, mix(KANTE[spalte(x)] + 5, WASSER[spalte(x)] - 12, r()), s * 1.6, s * 0.8, 5700 + i, 50);
  }
  ufersteine(R, WASSER, r, { abstand: 130, gross: 30, seed: 4900 });
  for (let x = 60, n = 0; x < BREITE - 60; x += 150 + r() ** 1.5 * 420, n++) for (let k = 0; k < 1 + r() * 3; k++) {
    const u = x + (r() - 0.5) * 54, h = 16 + r() ** 1.6 * 32, b = 6 + h * 0.11, y = WASSER[spalte(u)] - 6 + r() * 5;
    R.zapfen({ x0: u, y0: y, x1: u + (r() - 0.5) * h * 0.12, y1: y - h, seed: 5100 + n * 4 + k, z: 74, k: 3, krumm: 0.25, stufen: 1.4, r: (t) => b * (0.2 + 0.76 * (1 - t) ** 1.25) });
  }
}

const ufer = (): Ebenen => maleUfer({
  seed: 4796, kante: KANTE, wasser: WASSER, masse: { rund: 14, amp: 46, sx: 104, sy: 26, fac: 0.72, gross: 16 }, malart: { moos: 0.12, strich: 0.45, fuge: 0.4 }, werte: nass, dazu: sinter,
});

/** Insel aus Tropfsteinen: je Kegel Versatz, Höhe und halbe Breite. y = 0 ist die Wasserlinie. */
type Kegel = readonly [number, number, number];
const INSELN: readonly { seed: number; kegel: readonly Kegel[] }[] = [
  { seed: 5400, kegel: [[-29, 17, 9], [0, 42, 14], [24, 24, 10]] }, { seed: 5420, kegel: [[-13, 31, 13], [14, 17, 9]] },
  { seed: 5440, kegel: [[-34, 16, 9], [-8, 50, 15], [20, 30, 12], [42, 13, 8]] }, { seed: 5460, kegel: [[0, 34, 13], [24, 17, 9]] },
  { seed: 5480, kegel: [[-52, 14, 9], [-26, 26, 11], [6, 20, 10], [34, 38, 13], [58, 12, 8]] },
];

function insel(q: (typeof INSELN)[number]): Ebenen {
  const w = 190, mitte = w / 2, fuss = 66, R = new Relief(w, fuss + 6), r = zufall(q.seed);
  for (const [d, h, b] of q.kegel) R.zapfen({ x0: mitte + d, y0: fuss + 3, x1: mitte + d + (r() - 0.5) * 3, y1: fuss - h, seed: q.seed + Math.abs(d), z: 20, k: 8, krumm: 0.3, stufen: 1.2, r: (t) => b * (0.22 + 0.78 * (1 - t) ** 1.2) * Math.min(1, (1 - t) * 7) ** 0.5 });
  const weit = Math.max(...q.kegel.map(([d]) => Math.abs(d))) + 10;
  for (let i = 0; i < weit / 5; i++) R.stein(mitte + (r() * 2 - 1) * weit, fuss + 1 - r() * 2, 6 + r() * 9, 3 + r() * 3, q.seed + 60 + i, 16);
  const farbe = maleFels(R, { seed: q.seed + 90, moos: 0, strich: 0.5, fuge: 0.5, zuwachs: true, dunkel: (_x, y) => mix(1.1, 0.5, y / fuss), werte: (s) => nass(s, 0.5) }).ebene();
  return imWasser({ farbe, fx: mitte, fy: fuss }, { linie: 0, hoch: 58, ton: [0.6, 0.55, 1], k: 0.8, welle: [0.2, 0.6, 1], wellen: 18, seed: q.seed });
}

export const stuecke: Stueck[] = [ruhend('ufer', ufer, { ring: true }), ...familie('insel', INSELN, insel)];
