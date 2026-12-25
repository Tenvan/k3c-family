// Mauer der Welt Sengoku in fünf Stufen und die dunklere, in x kachelnde Hintergrundmauer; Höhen und Bahn wie `stronghold/walls.ts`.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { druse, kristall } from '../shared/build/crystals';
import { fussgras } from '../shared/build/greenery';
import { DUNKEL, stimme } from '../shared/build/materials';
import { ringbild, umlauf } from '../shared/build/ring';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { rohr } from './goods';
import { fachwand, mauerkappe, schildmauer, steinwall } from './parts';
import { ART, BAMBUS, BAMBUS_ALT, ZEDER, type Nr } from './stuffs';

const HOEHE: Record<Nr, [number, number]> = { 1: [78, 66], 2: [97, 82], 3: [116, 100], 4: [136, 118], 5: [155, 134] };
const BAHN = 362;

/** Bambuszaun mit schräg gekappten Spitzen und spanischem Reiter davor. */
function bambuszaun(b: Bau, hoch: number): void {
  const r = zufall(31);
  for (let x = -40; x <= 41; x += 6.7) {
    const h = hoch * (0.86 + r() * 0.13);
    rohr(b, x, 4, x + (r() - 0.5) * 2, -h + 5, 3.3, 30 + x, r() < 0.45 ? BAMBUS : BAMBUS_ALT);
    b.form([[x - 3, -h + 6], [x + 1.6, -h - 2], [x + 3, -h + 6]], { f: stimme(BAMBUS_ALT, 0.5), rund: 1.6, ao: 0.3, aoR: 2 });
  }
  for (const y of [-0.76, -0.4]) { rohr(b, -46, hoch * y, 46, hoch * y + 1, 2.8, 50 + y * 10, BAMBUS_ALT); for (const x of [-33, 0, 33]) seilbund(b, x, hoch * y, 4.6, 60 + x); }
  for (const x of [-26, 14]) { balken(b, [x - 12, 6], [x + 16, -34], 2.6, 65 + x, { ton: ZEDER }); balken(b, [x + 14, 6], [x - 10, -32], 2.4, 66 + x, { ton: ZEDER }); seilbund(b, x + 2, -14, 4, 67 + x); }
}

function mauer(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][0], b = new Bau(104, hoch + 6, 10), { stein, stoff } = ART[nr];
  if (nr === 1) bambuszaun(b, hoch);
  else {
    const fuss = -hoch * (nr === 2 ? 0.42 : 0.48), wand = hoch + fuss - 14 - (nr === 5 ? 2 : 0);
    steinwall(b, { x0: -39, x1: 39, oben: fuss, anlauf: 7, ton: stein, seed: 60 + nr, lage: 13, moos: stoff.moosig });
    schildmauer(b, nr, -40, 40, fuss, wand, 70 + nr);
    if (nr === 5) {
      b.form([[-12, -46], [-12, -92], [12, -92], [12, -46]], { f: stimme(stoff.zier, 0.1), rund: 3, glanz: 0.7, ao: 0.6, aoR: 4 }).form([[-8.6, -49], [-8.6, -89], [8.6, -89], [8.6, -49]], { f: DUNKEL, rund: 2, lk: 0.5 });
      kristall(b, { x: 0, y: -50, h: 36, b: 6.6, seed: 4, k: 1.1 });
      b.licht(0, -66, 60, 0.8, 'kristall', [0.4, 0.85, 1]);
      druse(b, -38, 4, 9, 24, 4, 12, 0.9);
      druse(b, 41, 4, 7, 18, 3, 15, 0.9);
    }
  }
  fussgras(b, -44, 44, 30, 5 + nr);
  return b.fertig();
}

/** Hintergrundmauer: durchlaufender Steinwall mit Schildmauer und Pfeilern, dunkler als die Mauer davor. */
function hintergrund(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][1], b = new Bau(BAHN + 28, hoch + 4, 10), dunkel = 0.38, W = BAHN * 0.75, { stein, stoff } = ART[nr], fuss = -hoch * 0.46;
  b.form([[-W, 4], [-W, -hoch * 0.8], [W, -hoch * 0.8], [W, 4]], { f: stimme(stein, -1), rund: 2, lk: 0.6 });
  for (let i = 0; i < 6; i++) umlauf((i / 6 - 0.5) * BAHN + 6, 46, BAHN, (x) => {
    if (nr > 1) steinwall(b, { x0: x - 31, x1: x + 31, oben: fuss, anlauf: 0, ton: stein, seed: 90 + i, lage: 14, dunkel, moos: stoff.moosig });
    if (nr > 1) schildmauer(b, nr, x - 30.2, x + 30.2, fuss, hoch + fuss - 13, 95 + i, dunkel);
    else {
      fachwand(b, 1, { x0: x - 30.2, x1: x + 30.2, oben: -hoch + 13, unten: 4, n: 2, seed: 95 + i, bretter: 22, dunkel });
      mauerkappe(b, 1, x - 30.2, x + 30.2, -hoch + 13, dunkel);
    }
  });
  b.jeder((k) => { b.lk[k] *= 0.8; }, 1, { x0: 0, y0: 0, w: b.w, h: b.h, d: b.a });
  return ringbild(b, BAHN);
}

const stand = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'] as const;

export const wehrmauer: Stueck = { id: 'gebaeude-sengoku/mauer', bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => mauer((i + 1) as Nr), i === 4 ? { kristall: [0, -1.46] } : undefined)])) };
export const hintergrundmauer: Stueck = { id: 'gebaeude-sengoku/hintergrundmauer', ring: true, bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => hintergrund((i + 1) as Nr))])) };
