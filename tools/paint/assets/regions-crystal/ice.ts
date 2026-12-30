// Eisgrotte: gefrorene Wasserfälle zwischen glatten, runden Wänden, von der Decke hängen Eiszapfen in dichten Reihen. Weich und hell,
// das Gegenstück zu den harten Prismen.
import { fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { haenger } from '../cave/dripstone';
import type { Relief } from '../cave/relief';
import { fertig, form, gegend, hoeheAuf, kante, panorama, S } from './common';

/** Gefrorener Fall: breiter Vorhang aus Eissträngen, unten ein Wulst. */
function fall(R: Relief, x: number, oben: number, unten: number, b: number, z: number, seed: number): void {
  const r = zufall(seed), n = Math.round(b / 9);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1, X = x + u * b, l = unten - oben - Math.abs(u) ** 2 * 120 * r();
    R.zapfen({ x0: X * S, y0: (oben + 60) * S, x1: (X + u * 26) * S, y1: (oben + 60 + l) * S, seed: seed + i, z: z + r() * 9, k: 4, krumm: 1.4, rillen: 0.8, stufen: 1.1, r: (t) => (6 + 5 * r() * 0.2 + 4 * Math.sin(t * 9 + i)) * (r() * 0.05 + 0.75 + 0.5 * t) * 0.7 });
  }
  for (let i = 0; i < 7; i++) form(R, { x: x + (i - 3) * b * 0.36, y: unten + 6 + r() * 14, b: b * 0.5, h: 46, z: z + 4 + i, rund: 16, amp: 8, sx: 20, sy: 16, fac: 0.1, seed: seed + 50 + i, d: (u, v) => (1 - Math.hypot(u / (b * 0.34), v / 34)) * 30 });
}

function fern(): Ebenen {
  const decke = kante(120, [[380, 330, 90], [1130, 230, -90], [1750, 360, 110], [2500, 250, -70]], 40, 4301), boden = kante(570, [[300, 260, -50], [1500, 300, -30], [2300, 260, -56]], 20, 4302);
  return fertig(panorama({
    seed: 4303, decke, boden, tiefe: 1, ruhe: 0.75, strich: 0.5, bruch: 0.05, dunst: (_x, y) => 0.24 + 0.4 * glatt(140, 560, y), dunkel: (_x, y) => 1.05 + 0.3 * glatt(520, 200, y),
    mehr: (R) => {
      haenger(R, decke, 520, 84, 4304);
      for (const [i, [x, b]] of ([[380, 120], [980, 60], [1720, 150], [2330, 74]] as const).entries()) fall(R, x, hoeheAuf(decke, x) - 30, hoeheAuf(boden, x) - 6, b, 10, 4310 + i * 60);
    },
  }));
}

function nah(): Ebenen {
  const decke = kante(-10, [[260, 260, 130], [900, 200, 20], [1500, 280, 150], [2350, 260, 110]], 40, 4331), boden = kante(606, [[260, 220, -90], [1040, 200, -30], [1500, 200, -80], [2350, 260, -104]], 18, 4332);
  return fertig(panorama({
    seed: 4333, decke, boden, tiefe: 1.3, ruhe: 0.8, strich: 0.6, bruch: 0.05, dunst: (_x, y) => 0.05 + 0.32 * glatt(80, 600, y), dunkel: (x, y) => 1 + 0.25 * klemme(fbm(x / 200, y / 160, 2, 4334)),
    mehr: (R) => {
      haenger(R, decke, 300, 150, 4335);
      // Zwei Bögen aus Schmelzeis
      for (const [i, x] of [260, 2350].entries()) form(R, { x, y: 300, b: 250, h: 330, z: 8, rund: 46, amp: 26, sx: 50, sy: 60, fac: 0.05, gross: 20, k: 12, seed: 4340 + i, d: (u, v) => { const t = klemme((v + 330) / 660); return 78 + 120 * Math.abs(2 * t - 1) ** 2.4 - Math.abs(u + 40 * Math.sin(t * 3 + i * 2)); } });
      fall(R, 1500, 60, 520, 96, 16, 4350);
    },
  }));
}

export const eisgrotte: Stueck[] = [gegend('eis-fern', fern), gegend('eis-nah', nah)];
