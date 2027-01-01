// Moor: flache Kuppen mit aufgetürmten Granitblöcken, Menhire und Steinkreise im Nebel, am Weg kahle, knorrige Bäume.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import { fernkreis } from '../landscape-britannien/farBuildings';
import { fertig, form, hoeheAuf, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { BAUM, fern as dunstig, fernstamm, kahlkrone, stamm, type Stamm } from '../shared/region/trees';

const gegend = stuecke('gegend-britannien');

/** Kuppen mit Felstürmen aus liegenden Platten. */
function kuppen(): Ebenen {
  const boden = kante(540, [[360, 420, -130], [1130, 340, -70], [1800, 460, -170], [2560, 330, -90]], 14, 8101), r = zufall(8102);
  return fertig(panorama({
    seed: 8103, boden, tiefe: 0.7, ruhe: 0.8, strich: 0.42, moos: 0.4, dunst: (_x, y) => 0.2 + 0.52 * glatt(330, 590, y),
    mehr: (R) => {
      for (const [m, n, g] of [[360, 5, 1], [1090, 3, 0.7], [1760, 7, 1.2], [1900, 4, 0.9], [2560, 4, 0.8]] as const) {
        let y = hoeheAuf(boden, m) + 10;
        for (let i = 0; i < n; i++) { const w = (66 - i * 6) * g * (0.75 + 0.4 * r()), h = 13 * g * (0.8 + 0.5 * r()); y -= h * 1.7; form(R, { x: m + (r() - 0.5) * 26, y, b: w * 1.1, h: h * 1.3, z: 14 + i, rund: 7, amp: 6, sx: 20, sy: 10, fac: 0.5, seed: 8110 + i, k: 2, d: (u, v) => (1 - (Math.abs(u) / w) ** 4 - (Math.abs(v) / h) ** 4) * h }); }
      }
    },
  }));
}

function menhire(): Ebenen {
  const boden = kante(604, [[520, 380, -50], [1500, 300, -22], [2280, 380, -64]], 14, 8131), r = zufall(8132);
  const b = panorama({
    seed: 8133, boden, tiefe: 0.7, ruhe: 0.85, strich: 0.5, moos: 0.6, dunst: (_x, y) => 0.08 + 0.3 * glatt(430, 620, y),
    mehr: (R) => {
      for (const [x, h, w, neig] of [[170, 120, 22, 0.1], [330, 170, 26, -0.06], [460, 200, 30, 0.04], [610, 160, 25, 0.12], [740, 110, 22, -0.14], [1480, 230, 34, 0.09], [2540, 130, 24, -0.1]] as const) form(R, {
        x, y: hoeheAuf(boden, x) - h / 2 + 12, b: w * 1.7 + 24, h: h / 2 + 4, z: 20, rund: 10, amp: 9, sx: 16, sy: 26, fac: 0.6, seed: 8140 + x, k: 2, d: (u, v) => { const t = 0.5 - v / h; return Math.min(w * (1 - 0.28 * t) - Math.abs(u - neig * (h * t)), (h / 2 - Math.abs(v)) + u * 0.3 * (v < 0 ? 1 : 0)) + (fbm(u / 12, v / 16, 2, 8150) - 0.5) * 7; },
      });
    },
  });
  fernkreis(b, 2250 * S, zeile(hoeheAuf(boden, 2250) + 6), 1.9, dunstig(0.06, 1));
  for (let i = 0; i < 24; i++) { const x = r() * WEIT; if (fbm(x / 220, 6, 2, 8134) > 0.42) fernstamm(b, x * S, zeile(hoeheAuf(boden, x)) + 4, 40 + 60 * r(), 1.8 + r() * 1.6, 0.2, dunstig(0.16, 1), 8160 + i, 16); }
  return fertig(b);
}

const STAEMME: Stamm[] = [
  { b: 26, neig: 70, seed: 8201, rinde: 'eiche', krumm: 130, moos: 0.5, aeste: [[0.34, -1, 150], [0.44, 1, 230], [0.52, -1, 280], [0.6, 1, 290], [0.7, -1, 240], [0.76, 1, 220]] },
  { b: 34, neig: -60, seed: 8212, rinde: 'eiche', krumm: 140, moos: 0.6, aeste: [[0.3, 1, 170], [0.42, -1, 260], [0.5, 1, 300], [0.6, -1, 280], [0.68, 1, 260], [0.76, -1, 220]] },
  { b: 20, neig: 90, seed: 8223, rinde: 'eiche', krumm: 120, moos: 0.4, aeste: [[0.4, 1, 180], [0.48, -1, 220], [0.58, 1, 240], [0.66, -1, 250], [0.74, 1, 200]] },
];
const KRONEN = [{ weit: 300, n: 11, dick: 13, seed: 8241, moos: 0.3 }, { weit: 270, n: 9, dick: 14, seed: 8262, moos: 0.4 }];

export const moor: Stueck[] = [
  gegend('moor-fern', kuppen), gegend('moor-nah', menhire),
  ...STAEMME.map((q, i) => gegend(`moorbaum-${i + 1}`, () => stamm(q), BAUM)), ...KRONEN.map((q, i) => gegend(`moorkrone-${i + 1}`, () => kahlkrone(q), BAUM)),
];
