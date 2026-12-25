// Die Kreideküste, Art „fern“: graues Meer mit weißen Klippen, davor Felsnadeln, ein Felstor, ein alter Leuchtturm und Segel.
import { glatt, klemme, ringfbm, zufall, type Ebenen } from '../../core';
import { BREITE, GEH } from '../landscape/common';
import { FERNE_UNTEN } from '../landscape/mountains';
import { pm, Tonbild } from '../landscape/toneImage';
import { segelboot } from '../landscape-sengoku/farBuildings';
import { wasser } from '../landscape-sengoku/sea';
import { klosterruine, leuchtturm } from './farBuildings';
import type { Toenung } from '../landscape/farTrees';

const OBEN = 370;

/** Klippe: Mitte, halbe Breite, Höhe, Fuß in Bildzeilen, Dunst. */
type Klippe = [number, number, number, number, number];
const KLIPPEN: Klippe[] = [
  [330, 380, 40, 510, 0.5], [1240, 330, 34, 510, 0.54], [2200, 400, 44, 510, 0.5], [3140, 360, 38, 510, 0.52],
  [610, 200, 66, 529, 0.2], [1690, 250, 80, 532, 0.16], [2650, 220, 68, 530, 0.2], [3540, 260, 76, 532, 0.16],
];

/** Oberkante: Kuppen und Senken; eine Seite bricht steil ab, die andere läuft ins Meer aus. */
function kante(x: number, u: number, hoch: number, fuss: number, nr: number): number {
  const v = nr % 2 ? u : -u, flanke = glatt(1, 0.965, v) * glatt(-1.02, -0.1, v) ** 0.7, kuppen = 0.84 + 0.07 * Math.sin(u * 8.5 + nr * 2.3) + (ringfbm(x, nr, BREITE, 60, 1, 3, nr + 60) - 0.5) * 0.2;
  return fuss - hoch * flanke * kuppen;
}

/** Ton der Kreidewand: breite Pfeiler, feine Rinnen, Feuersteinbänder und dunkle Halden am Fuß. */
function kreide(x: number, tief: number, fuss: number, nr: number): [number, number] {
  const X = x + tief * 0.12, pfeiler = (z: number) => ringfbm(z, tief * 0.5, BREITE, 26, 90, 2, nr + 20) * 0.7 + ringfbm(z, tief, BREITE, 7, 26, 3, nr + 21) * 0.5, da = pfeiler(X), seite = klemme((pfeiler(X + 3) - da) * 9, -0.9, 0.9), band = Math.abs(((tief + ringfbm(x, 3, BREITE, 40, 1, 2, 8) * 12) % 11) - 5) < 0.6 ? 0.1 : 0, halde = glatt(0.5, 0.62, ringfbm(x, 5, BREITE, 30, 1, 2, nr + 30)) * glatt(16, 4, fuss);
  return [0.7 + (da - 0.6) * 1.5 + seite * 0.16 - band - halde * 0.34, seite];
}

function klippe(b: Tonbild, [mx, halb, hoch, fuss, dunst]: Klippe, nr: number): void {
  const r = zufall(nr * 17 + 3);
  for (let k = -halb; k <= halb; k++) {
    const u = k / halb, x = mx + k, oben = kante(x, u, hoch, fuss, nr), gruen = hoch * (0.2 + 0.22 * ringfbm(x, 2, BREITE, 38, 1, 3, nr)) * klemme((fuss - oben) / hoch + 0.2);
    for (let y = Math.floor(oben); y <= fuss; y++) {
      const tief = y - oben, trift = glatt(gruen + 1.4, gruen - 1.4, tief + (ringfbm(x, y, BREITE, 5, 3, 2, 9) - 0.5) * 6), [ton, seite] = kreide(x, tief, fuss - y, nr), gras = 0.26 + (ringfbm(x, tief * 2, BREITE, 16, 7, 3, 12) - 0.5) * 0.5 + Math.exp(-tief / 1.6) * 0.2;
      b.punkt(x, y - OBEN, [klemme(gras * trift + (ton - glatt(5, 0, tief - gruen) * 0.24) * (1 - trift)), pm(seite * (1 - trift * 0.7)), klemme(dunst + 0.2 * glatt(10, 0, fuss - y))], klemme(tief + 0.5));
    }
  }
  // Brandung und Spiegelung
  for (let i = 0; i < halb * 0.9; i++) {
    const u = r() * 2 - 1, y = fuss + 1 + r() * hoch * 0.5, weiss = i % 3 === 0;
    b.strich(mx + u * halb, y - OBEN, 0, 5 + r() * 14, 0.7 + r() * 0.6, [weiss ? 0.98 : 0.74, 0.5, dunst + 0.1], weiss ? 0.7 * glatt(5, 1, y - fuss) : 0.4 * (1 - (y - fuss) / (hoch * 0.55)), i, { form: 1 });
  }
}

/** Felsnadeln vor der Küste, eine mit Durchbruch. */
function nadeln(b: Tonbild, x: number, fuss: number, s: number, r: () => number): void {
  for (const [u, w, h] of [[-30, 7, 26], [-12, 5, 34], [6, 4, 20]]) for (let j = 0; j < h * s; j++) {
    const t = j / (h * s), halb = w * s * (0.4 + 0.6 * t) * (0.9 + 0.3 * r());
    for (let k = -halb; k <= halb; k++) b.punkt(x + u * s + k, fuss - h * s + j - OBEN, [klemme(0.84 + (k / halb) * 0.1 - r() * 0.2 - (t < 0.1 ? 0.5 : 0)), pm((k / halb) * 0.7), 0.08]);
  }
  for (let i = 0; i < 30; i++) b.strich(x + (r() - 0.6) * 80 * s, fuss + 1 + r() * 4 - OBEN, 0, 4 + r() * 8, 0.8, [0.97, 0.5, 0.1], 0.6, i, { form: 1 });
}

export function kreidekueste(): Ebenen {
  const b = new Tonbild(BREITE, FERNE_UNTEN - OBEN, true), r = zufall(147), gerade = (d: number): Toenung => (t, l) => [klemme(t), pm(l), d], auf = (nr: number, u: number) => kante(KLIPPEN[nr][0] + u * KLIPPEN[nr][1], u, KLIPPEN[nr][2], KLIPPEN[nr][3], nr) - OBEN + 3;
  wasser(b);
  KLIPPEN.forEach((q, i) => { if (i === 5) leuchtturm(b, 1700 - 0.55 * 240, auf(5, -0.55), 1.25, gerade(0.16)); if (i === 7) klosterruine(b, 3560 + 0.2 * 250, auf(7, 0.2), 0.9, gerade(0.16)); klippe(b, q, i); });
  for (const [x, y, s] of [[960, 540, 1], [2980, 538, 0.9]]) nadeln(b, x, y, s, r);
  for (const [x, y, s] of [[1060, 526, 11], [1320, 548, 17], [1980, 550, 16], [2480, 524, 10], [3180, 534, 13], [3250, 526, 10], [420, 552, 17]]) segelboot(b, x, y - OBEN, s, gerade(0.12));
  return { farbe: b.ebene(), fx: 0, fy: GEH - OBEN };
}
