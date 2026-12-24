// Fels der Mine: zwei Schachtwände mit Öffnungen in die Tiefe (Art „fern“) und die Decke der Spielebene (Art „stamm“).
// Höhenfeld und Pinsel sind die der Höhle, hier aber gebrochen statt gewachsen: große Flächen, harte Kanten.
import { fbm, glatt, klemme, mix, zufall, type Ebenen, type Stueck } from '../../core';
import { abstand, linie, rauschen, type Buckel } from '../cave/common';
import { alsFerne, alsStamm, maleFels, type Stelle } from '../cave/limestone';
import { Relief } from '../cave/relief';
import { BREITE, GEH, HALB, halbiert, ruhend, VIERTEL } from './common';

const OBEN = -60;
/** Felspfeiler: Mitte, halbe Breite oben und in der Taille. */
type Pfeiler = readonly [x: number, oben: number, taille: number];
interface Wand {
  breit?: number; s: number; seed: number; decke: number; boden: number; pfeiler: readonly Pfeiler[]; huegel: readonly Buckel[];
  dunst: (y: number) => number; ruhe: number; strich: number; bruch: number;
}

function wand(q: Wand): Ebenen {
  const { s, seed } = q, w = (q.breit ?? BREITE) * s, Y = (y: number) => (y - OBEN) * s, R = new Relief(w, Y(GEH + 14), 0, true), r = zufall(seed);
  const kuppeln = Array.from({ length: 13 }, (_v, i): Buckel => [((i + r() * 0.7) * w) / 13, (90 + r() * 120) * s, (r() - 0.55) * 90 * s]);
  const decke = linie(w, Y(q.decke), kuppeln, 46 * s, seed, true), boden = linie(w, Y(q.boden), q.huegel.map(([m, b, t]): Buckel => [m * s, b * s, t * s]), 26 * s, seed + 1, true);
  const rand = (x: number, y: number) => (rauschen(x, y, w, 96 * s, 84 * s, 4, seed + 3) - 0.5) * 96 * s + (rauschen(x, y, w, 19 * s, 22 * s, 2, seed + 4) - 0.5) * 11 * s;
  R.masse((x, y) => {
    const t = klemme(y / Y(q.boden)), n = rand(x, y), i = klemme(Math.floor(x), 0, w - 1);
    let d = Math.max(decke[i] + n * 0.45 - y, y - boden[i]);
    for (const [m, oben, taille] of q.pfeiler) d = Math.max(d, mix(oben, taille, glatt(0, 0.55, t)) * s * (1 + 0.28 * glatt(0.75, 1, t)) - Math.abs(abstand(x, m * s, w)) + n);
    return d;
  }, { rund: 30 * s, amp: q.bruch * s, sx: 190 * s, sy: 150 * s, seed: seed + 5, fac: 0.95, gross: 40 * s, k: 6 });
  const b = maleFels(R, { seed: seed + 6, moos: 0, strich: q.strich, form: 0.35, fuge: 0.3, dunkel: (_x, y) => 0.7 + 0.45 * glatt(Y(-60), Y(330), y), werte: alsFerne((_x, y) => q.dunst(y / s + OBEN), q.ruhe) });
  return { farbe: b.ebene(), fx: 0, fy: Y(GEH) };
}

/** Hinterster Grund: geschlossene Felswand ohne Öffnung, fast ganz im Dunst. */
const SCHACHT: Wand = {
  breit: 2560, s: 0.5, seed: 1300, decke: 700, boden: 560, ruhe: 0.5, strich: 0.6, bruch: 60, pfeiler: [], huegel: [],
  dunst: (y) => klemme(0.3 + 0.3 * glatt(0, 200, y) + 0.24 * glatt(300, 600, y)),
};
const FERN: Wand = {
  s: 0.5, seed: 1400, decke: 40, boden: 560, ruhe: 0.55, strich: 0.5, bruch: 44,
  pfeiler: [[60, 210, 120], [820, 190, 96], [1380, 130, 60], [2010, 240, 150], [2790, 170, 90], [3330, 150, 74]],
  huegel: [[430, 210, -26], [1130, 170, 10], [1700, 220, -30], [2420, 240, -18], [3060, 190, -34], [3600, 160, 8]],
  dunst: (y) => klemme(0.48 + 0.4 * glatt(120, 540, y)),
};
const NAH: Wand = {
  s: 1, seed: 1500, decke: 26, boden: 590, ruhe: 0.55, strich: 1.15, bruch: 52,
  pfeiler: [[230, 300, 205], [1500, 260, 140], [2560, 340, 230]],
  huegel: [[760, 240, -34], [1240, 160, 8], [2010, 260, -26], [3180, 300, -40], [3560, 150, 6]],
  dunst: (y) => klemme(0.1 + 0.44 * glatt(180, 600, y)),
};

/** Eisen- und Kupferadern statt Moos: rostige Flecken in den Fugen. */
const mitAdern = (seed: number) => (q: Stelle) => alsStamm({ ...q, moos: glatt(0.62, 0.78, fbm(q.x / 58, q.y / 30, 4, seed)) * 0.7 * klemme(1.2 - q.ao) });

/** Decke der Spielebene: dunkler gebrochener Saum; `fy` = Oberkante der Ansicht. */
function decke(): Ebenen {
  const ueber = 60, R = new Relief(BREITE, 168, -ueber, true), r = zufall(1601);
  const kante = linie(BREITE, 12, Array.from({ length: 26 }, (_v, i): Buckel => [(i + r() * 0.8) * 148, 34 + r() * 80, (r() - 0.35) * 62]), 30, 1602, true);
  R.masse((x, y) => kante[Math.floor(x)] - y + (rauschen(x, y, BREITE, 26, 20, 3, 1603) - 0.5) * 22, { rund: 20, amp: 30, sx: 62, sy: 44, seed: 1604, fac: 0.85, gross: 20, k: 8 });
  return { farbe: maleFels(R, { seed: 1605, moos: 0, strich: 0.8, form: 0.4, fuge: 0.3, dunkel: (_x, y) => 0.45 + 0.4 * glatt(-ueber, 60, y), werte: mitAdern(1606) }).ebene(), fx: 0, fy: ueber };
}

export const waende: Stueck[] = [ruhend('schacht', () => halbiert(wand(SCHACHT)), { masstab: VIERTEL, ring: true }), ruhend('wand-fern', () => wand(FERN), { masstab: HALB, ring: true }), ruhend('wand-nah', () => halbiert(wand(NAH)), { masstab: HALB, ring: true }), ruhend('decke', decke, { ring: true })];
