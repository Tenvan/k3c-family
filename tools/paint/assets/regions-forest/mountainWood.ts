// Bergwald: schroffe Schneegipfel, davor Felsschultern mit Tannen; am Weg gerade, rötliche Stämme mit Aststümpfen und hängende Fichtenzweige.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import { ferntanne } from '../landscape/farTrees';
import { kamm, kette, schnee, type Gipfel } from '../shared/region/mountains';
import { fertig, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { BAUM, fern as dunstig, fichtenkrone, stamm, type Stamm } from '../shared/region/trees';

const gegend = stuecke('gegend-wald');
const HINTEN: Gipfel[] = [[120, 250, 420], [640, 330, 430], [1050, 210, 330], [1530, 400, 520, 1.3], [2050, 280, 400], [2500, 360, 440, 1.25]];
const VORN: Gipfel[] = [[360, 170, 420], [900, 120, 360], [1250, 210, 330], [1900, 150, 460], [2340, 230, 380], [2760, 130, 330]];

/** Tannen auf einer Kante, in Gruppen. */
function tannen(b: Parameters<typeof ferntanne>[0], linie: (x: number) => number, o: { n: number; h: number; dunst: number; seed: number; tief: number }): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.n; i++) {
    const x = ((i + r()) / o.n) * WEIT, u = r() * o.tief, h = o.h * (0.6 + 0.8 * r());
    if (fbm(x / 130, u / 40, 2, o.seed) < 0.44) continue;
    ferntanne(b, x * S, zeile(linie(x) + 6 + u), h, h * 0.24, dunstig(o.dunst, 0.75), o.seed + i);
  }
}

function gipfel(): Ebenen {
  const a = kamm(572, HINTEN, 90, 5401), c = kamm(584, VORN, 60, 5402);
  const b = panorama({
    seed: 5403, tiefe: 1, ruhe: 1, strich: 0.45, dunst: (x, y) => (y > c(x) ? 0.16 : 0.06) + 0.5 * glatt(330, 590, y),
    mehr: (R) => { kette(R, a, { z: 4, seed: 5404 }); kette(R, c, { z: 26, seed: 5405 }); },
  });
  schnee(b, (x) => (c(x) < 400 ? 330 : 400) + 40 * Math.sin(x / 90), 0.62);
  tannen(b, c, { n: 330, h: 15, dunst: 0.4, seed: 5406, tief: 130 });
  return fertig(b);
}

function schulter(): Ebenen {
  const a = kamm(612, [[260, 210, 340, 0.8], [980, 90, 320], [1700, 250, 360, 0.8], [2400, 120, 380]], 50, 5431);
  const b = panorama({ seed: 5433, tiefe: 1, ruhe: 0.85, strich: 0.5, moos: 0.3, dunst: (_x, y) => 0.1 + 0.3 * glatt(380, 620, y), mehr: (R) => kette(R, a, { z: 6, seed: 5434, rund: 20 }) });
  tannen(b, a, { n: 190, h: 58, dunst: 0.16, seed: 5436, tief: 46 });
  tannen(b, () => 606, { n: 90, h: 70, dunst: 0.1, seed: 5438, tief: 12 });
  return fertig(b);
}

const STUEMPFE = (seed: number): Stamm['aeste'] => { const r = zufall(seed); return Array.from({ length: 11 }, (_v, i) => [0.2 + i * 0.062, i % 2 ? 1 : -1, 30 + 70 * r() + i * 7] as const); };
const STAEMME: Stamm[] = [
  { b: 24, neig: 10, seed: 5501, rinde: 'kiefer', krumm: 10, moos: 0.3, aeste: STUEMPFE(1) }, { b: 31, neig: -12, seed: 5512, rinde: 'kiefer', krumm: 12, moos: 0.4, aeste: STUEMPFE(2) },
  { b: 19, neig: 16, seed: 5523, rinde: 'kiefer', krumm: 8, moos: 0.2, aeste: STUEMPFE(3) },
];
const KRONEN = [{ weit: 230, stufen: 9, seed: 5541 }, { weit: 200, stufen: 11, seed: 5552 }, { weit: 260, stufen: 8, seed: 5563 }];

export const bergwald: Stueck[] = [
  gegend('gipfel-fern', gipfel), gegend('gipfel-nah', schulter),
  ...STAEMME.map((q, i) => gegend(`fichte-${i + 1}`, () => stamm(q), BAUM)), ...KRONEN.map((q, i) => gegend(`fichtenkrone-${i + 1}`, () => fichtenkrone(q), BAUM)),
];
