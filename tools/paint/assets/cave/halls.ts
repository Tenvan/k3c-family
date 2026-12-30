// Die beiden Hallen im Grund, Art „fern“: ganz hinten eine blasse mit dünnen Säulen, davor die mittlere, in deren Decke das Loch sitzt.
// Die hintere ist im halben Maßstab gemalt, der Dunst verzeiht es. Dazu die Decke der Spielebene, Art „stamm“.
import { glatt, klemme, mix, zufall, type Ebenen, type Stueck } from '../../core';
import { halbiert } from '../mine/common';
import { BREITE, GEH, linie, OBEN, ruhend, type Buckel } from './common';
import { haenger, saeule, stehreihe } from './dripstone';
import { alsFerne, alsStamm, maleFels } from './limestone';
import { Relief } from './relief';

/** Eine Halle: `s` = Anteil des vollen Maßstabs, `tiefe` = wie stark sich der Fels wölbt, `ruhe` = Anteil der Kontraste; alle Längen in Punkten des Vorbilds. */
interface Halle {
  s: number; seed: number; decke: number; boden: number; dick: readonly [number, number]; saeulen: readonly number[];
  buckel: readonly Buckel[]; huegel: readonly Buckel[]; haenger: readonly [number, number]; steher: readonly [number, number];
  dunst: (y: number) => number; moos: number; strich: number; tiefe: number; ruhe: number;
}

function male(q: Halle): Ebenen {
  const { s, seed } = q, g = 2 * s, w = BREITE * s, Y = (y: number) => (y - OBEN) * s, R = new Relief(w, Y(GEH + 14), 0, true), r = zufall(seed), kurz = (l: readonly Buckel[]) => l.map(([m, b, t]): Buckel => [m * s, b * s, t * s]);
  // Über jeder Säule senkt sich die Decke zu einem Trichter, dazwischen spannen sich Bögen
  const dicke = q.saeulen.map(() => mix(q.dick[0], q.dick[1], r() ** 1.4) * s);
  const trichter = q.saeulen.flatMap((x, i): Buckel[] => [[x * s, dicke[i] * 2.1 + 18 * s, 34 * s + dicke[i] * 2.2], [x * s, dicke[i] * 5 + 48 * s, 26 * s + dicke[i]]]);
  const decke = linie(w, Y(q.decke), [...kurz(q.buckel), ...trichter], 34 * s, seed, true), boden = linie(w, Y(q.boden), kurz(q.huegel), 16 * s, seed + 1, true);
  R.masse((x, y) => decke[Math.floor(x)] - y, { rund: 24 * q.tiefe * g, amp: 22 * q.tiefe * g, sx: 60 * g, sy: 40 * g, seed: seed + 2, fac: 0.25, gross: 16 * q.tiefe * g, kipp: -0.1, k: 9 * g });
  R.masse((x, y) => y - boden[Math.floor(x)], { rund: 14 * g, amp: 9 * g, sx: 60 * g, sy: 16 * g, seed: seed + 3, fac: 0.4, kipp: 0.8, k: 5 * g });
  haenger(R, decke, q.haenger[0], q.haenger[1] * s, seed + 4);
  q.saeulen.forEach((x, i) => {
    const X = Math.floor(x * s);
    saeule(R, X, { b: dicke[i], oben: Math.max(0, decke[X] - 40 * g), unten: boden[X] + 5 * g, seed: seed + 10 + i, neig: (r() - 0.5) * 6 * g, z: 2, sink: 30 * g });
  });
  stehreihe(R, boden, q.steher[0], q.steher[1] * s, seed + 5);
  const b = maleFels(R, { seed: seed + 6, moos: q.moos, strich: q.strich, form: 0.55, dunkel: (_x, y) => 0.62 + 0.55 * glatt(Y(0), Y(q.decke + 60), y), werte: alsFerne((_x, y) => q.dunst(y / s + OBEN), q.ruhe) });
  return { farbe: b.ebene(), fx: 0, fy: Y(GEH) };
}

const FERN: Halle = {
  s: 0.5, seed: 400, decke: 236, boden: 578, dick: [6, 17], saeulen: [150, 330, 640, 712, 1010, 1090, 1300, 1560, 1650, 1960, 2070, 2390, 2480, 2700, 3010, 3100, 3380, 3600, 3690],
  buckel: [[480, 120, -34], [860, 150, -46], [1430, 110, -30], [1810, 130, -44], [2250, 160, -40], [2860, 130, -42], [3250, 110, -30]],
  huegel: [[300, 220, -10], [1200, 220, -16], [2300, 260, 10], [3300, 200, -14]], haenger: [330, 74], steher: [170, 60],
  dunst: (y) => klemme(0.5 + 0.42 * glatt(180, 520, y)), moos: 0.2, strich: 0.42, tiefe: 0.7, ruhe: 0.62,
};

const NAH: Halle = {
  s: 1, seed: 500, decke: 128, boden: 596, dick: [15, 38], saeulen: [90, 520, 640, 1130, 1590, 1700, 2230, 2690, 2790, 3270, 3400],
  buckel: [[300, 150, -40], [860, 190, -56], [1360, 160, -46], [1960, 200, -58], [2470, 170, -44], [3030, 190, -54], [3620, 160, -44]],
  huegel: [[420, 200, -20], [1360, 230, 12], [2000, 170, -20], [3050, 220, -18]], haenger: [260, 96], steher: [120, 84],
  dunst: (y) => klemme(0.12 + 0.44 * glatt(150, 590, y)), moos: 0.35, strich: 0.85, tiefe: 1, ruhe: 0.6,
};

/** Decke der Spielebene: ein schmaler dunkler Saum am oberen Rand, aus dem Zapfen und Ranken kommen. `fy` = Oberkante der Ansicht. */
function decke(): Ebenen {
  const ueber = 60, R = new Relief(BREITE, 150, -ueber, true), r = zufall(601);
  const kante = linie(BREITE, 4, Array.from({ length: 24 }, (_v, i): Buckel => [(i + r() * 0.8) * 160, 40 + r() * 90, (r() - 0.35) * 46]), 22, 602, true);
  R.masse((x, y) => kante[Math.floor(x)] - y, { rund: 26, amp: 24, sx: 60, sy: 40, seed: 603, fac: 0.3, gross: 14, k: 12 });
  haenger(R, kante, 330, 34, 604);
  const b = maleFels(R, { seed: 605, moos: 0.5, strich: 0.85, blaettchen: 12, form: 0.6, dunkel: (_x, y) => 0.5 + 0.4 * glatt(-ueber, 50, y), werte: alsStamm });
  return { farbe: b.ebene(), fx: 0, fy: ueber };
}

export const hallen: Stueck[] = [ruhend('decke', decke, { ring: true }), ruhend('wand-fern', () => male(FERN), { masstab: 22.65, ring: true }), ruhend('wand-nah', () => halbiert(male(NAH)), { masstab: 22.65, ring: true })];
