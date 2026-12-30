// Räderwerk: das nasse Herz der Mine. Haushohe Wasserräder und Zahnräder stehen im Dunst hintereinander, Holzrinnen führen ihnen
// Wasser zu. Der Umriss besteht aus großen Kreisen.
import { glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { balken, fertig, form, gegend, GLATT, kante, panorama, turm } from './common';
import { zahnrad } from '../shared/region/shapes';

interface Rad { x: number; y: number; r: number; n: number; speichen: number; z: number; schaufeln?: boolean }

/** Zahnrad oder, mit Schaufeln, Wasserrad: doppelter Kranz mit Brettern. */
function rad(R: Relief, q: Rad): void {
  const { r } = q, f = zahnrad(r, q.n, r * 0.1, r * 0.17, q.speichen, q.x * 0.01);
  form(R, { ...GLATT, rund: 5, amp: 4, x: q.x, y: q.y, b: r * 1.1, h: r * 1.1, z: q.z, seed: Math.round(q.x), d: q.schaufeln ? (u, v) => {
    const d = Math.hypot(u, v), w = Math.atan2(v, u), brett = Math.min(3.4 - Math.abs(Math.sin((w * q.n) / 2)) * d * (2 / q.n), r * 1.06 - d, d - r * 0.74);
    return Math.max(4.5 - Math.abs(d - r * 0.97), 5 - Math.abs(d - r * 0.76), brett, Math.min(4 - Math.abs(Math.sin((w * q.speichen) / 2)) * d * (2 / q.speichen), r * 0.76 - d), r * 0.09 - d);
  } : f });
}

const FERN: Rad[] = [
  { x: 330, y: 400, r: 210, n: 30, speichen: 6, z: 8 }, { x: 640, y: 300, r: 118, n: 18, speichen: 5, z: 4 }, { x: 1080, y: 392, r: 178, n: 32, speichen: 12, z: 10, schaufeln: true },
  { x: 1620, y: 300, r: 250, n: 36, speichen: 8, z: 4 }, { x: 1960, y: 470, r: 130, n: 20, speichen: 6, z: 12 }, { x: 2380, y: 380, r: 196, n: 34, speichen: 12, z: 8, schaufeln: true }, { x: 2720, y: 250, r: 100, n: 16, speichen: 5, z: 3 },
];
const NAH: Rad[] = [
  { x: 380, y: 480, r: 176, n: 24, speichen: 6, z: 30 }, { x: 1240, y: 452, r: 214, n: 34, speichen: 12, z: 28, schaufeln: true }, { x: 2050, y: 60, r: 170, n: 22, speichen: 6, z: 26 }, { x: 2350, y: 500, r: 150, n: 20, speichen: 5, z: 32 },
];

/** Wasserrinne auf Stützen. */
function rinne(R: Relief, x0: number, x1: number, y: number, fall: number, fuss: number, dick: number, z: number): void {
  balken(R, x0, y, x1, y + fall, dick * 1.8, z);
  balken(R, x0, y - dick * 1.4, x1, y + fall - dick * 1.4, dick * 0.5, z + 2);
  for (let i = 0, n = Math.round((x1 - x0) / 130); i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    balken(R, x, y + (fall * i) / n, x + (i % 2 ? 9 : -9), fuss, dick * 0.8, z - 3);
    if (i < n) balken(R, x, y + (fall * i) / n + 60, x + (x1 - x0) / n, y + fall * ((i + 1) / n) + 8, dick * 0.45, z - 4);
  }
}

function fern(): Ebenen {
  const boden = kante(570, [[500, 300, -24], [1500, 260, -18], [2400, 300, -30]], 16, 2301), decke = kante(12, [[900, 380, 70], [2060, 300, 54]], 34, 2302);
  return fertig(panorama({
    seed: 2303, decke, boden, tiefe: 0.7, ruhe: 1, strich: 0.42, moos: 0.2, dunst: (_x, y) => 0.2 + 0.36 * glatt(200, 570, y), dunkel: (_x, y) => 0.7 + 0.3 * glatt(0, 280, y),
    mehr: (R) => { FERN.forEach((q) => rad(R, q)); rinne(R, 760, 1090, 190, 14, 576, 9, 12); rinne(R, 2020, 2400, 164, 12, 576, 9, 12); },
  }));
}

function nah(): Ebenen {
  const boden = kante(606, [[380, 220, -38], [1240, 240, -30], [2300, 260, -46]], 18, 2331), decke = kante(-34, [[2050, 330, 60], [760, 200, 40]], 36, 2332), r = zufall(2333);
  return fertig(panorama({
    seed: 2334, decke, boden, tiefe: 1, ruhe: 0.85, strich: 0.5, moos: 0.36, dunst: (_x, y) => 0.1 + 0.34 * glatt(140, 600, y), dunkel: (_x, y) => 0.76 + 0.26 * glatt(-40, 240, y),
    mehr: (R) => {
      NAH.forEach((q) => rad(R, q));
      rinne(R, 700, 1220, 206, 22, 612, 13, 34);
      turm(R, 380, 616, 470, 46, 30, 12, 26);
      turm(R, 2350, 616, 494, 44, 30, 12, 26);
      balken(R, 2050, -30, 2050, 66, 20, 24);
      for (let i = 0; i < 5; i++) balken(R, 1560 + i * 96, 620, 1560 + i * 96 + (r() - 0.5) * 20, 560 - r() * 30, 12, 20);
      balken(R, 1530, 570, 1980, 566, 11, 22);
    },
  }));
}

export const raederwerk: Stueck[] = [gegend('rad-fern', fern), gegend('rad-nah', nah)];
