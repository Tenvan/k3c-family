// Ganz vorn, unscharf, Art „vorn“: Disteln und Gräser vom unteren Bildrand, Eichenzweige von der Seite.
import { Bild, halm, strich, weich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { BOGEN, bogen } from '../landscape/foreground';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { ast, type Bluete } from '../landscape-sengoku/front';

const grau = (t: number): RGB => [t, t, t];

/** Grasgruppe: halbe Breite, Höhe, Halme, Disteln als [Lage -1..1, Höhe, Neigung]. */
interface Gruppe { breit: number; h: number; zahl: number; disteln: [number, number, number][]; seed: number }

function distel(b: Bild, x: number, y: number, h: number, neig: number, r: () => number): void {
  const P = (t: number): [number, number] => [x + neig * t * t, y - h * t], p: Knoten[] = Array.from({ length: 11 }, (_v, i) => [...P(i / 10), 3 - 0.14 * i]);
  zug(b, p, (t) => grau(t * 0.4));
  for (let k = 0; k < 7; k++) { const [px, py] = P(0.2 + k * 0.1), s = k % 2 ? 1 : -1, l = (46 - k * 4) * (0.8 + r() * 0.4); zug(b, [[px, py, 4.4], [px + s * l * 0.5, py - l * 0.3, 5.4], [px + s * l, py - l * 0.34, 0.6]], (v) => grau(0.1 + 0.3 * v)); for (const u of [0.35, 0.6, 0.8]) strich(b, px + s * l * u, py - l * 0.32 + 4, s * 0.9 + 0.7, 7, 1.6, grau(0.24), 0.9, k, { form: 1 }); }
  const [kx, ky] = P(1);
  strich(b, kx, ky, 0, 13, 12, grau(0.2), 1, 1, { form: 2 });
  for (let k = 0; k < 15; k++) { const w = -1.57 + (k / 7 - 1) * 0.95; strich(b, kx + Math.cos(w) * 17, ky + Math.sin(w) * 17 - 3, w, 11, 2, grau(0.62 + r() * 0.3), 0.95, k, { form: 1 }); }
}

function gras(q: Gruppe): Ebenen {
  const w = q.breit * 2 + Math.ceil(q.h * 1.2) + 80, hoch = Math.max(q.h * 1.12, ...q.disteln.map((k) => k[1] + 40)), b = new Bild(w, Math.ceil(hoch) + 50), r = zufall(q.seed), fx = w / 2, fy = b.h - 24;
  for (let i = 0; i < q.zahl; i++) { const s = r() * 2 - 1, h = q.h * (0.4 + r() * 0.6) * (1 - s * s * 0.4), hell = 0.3 + r() * 0.24; halm(b, fx + s * q.breit, fy + 20, h, (s * 0.3 + (r() - 0.35) * 0.7) * h, 2 + r() * 3, (t) => grau(t * hell)); }
  for (const [s, h, neig] of q.disteln) distel(b, fx + s * q.breit, fy + 14, h, neig, r);
  return { farbe: weich(b, 2), fx, fy };
}

/** Eichenblatt: Rippe mit drei runden Lappenpaaren. */
function eichenblatt(b: Bild, x: number, y: number, g: number, hell: number, r: () => number): void {
  const w = 0.3 + r() * 2.6, c = Math.cos(w), s = Math.sin(w), l = g * 2.7;
  for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.24, q = l * (0.3 - Math.abs(t - 0.6) * 0.24); for (const e of [-1, 1]) strich(b, x + c * l * t - s * e * q * 0.6, y + s * l * t + c * e * q * 0.6, w + e * 0.7, q, q * 0.62, grau(hell + e * 0.07), 1, k, { form: 2, var: 0.06 }); }
  strich(b, x + c * l * 0.55, y + s * l * 0.55, w, l * 0.6, 0.8, grau(hell + 0.2), 0.8, 9, { form: 1 });
}

type Zweig = [number, number, number, number, number];

function randast(zweige: Zweig[]): Ebenen {
  const lang = Math.max(...zweige.map((z) => z[2])), w = Math.ceil(lang * 1.4) + 90, b = new Bild(w + BOGEN, Math.ceil(lang * 1.6) + 80), fy = Math.round(b.h * 0.4), blaetter: Bluete[] = [];
  for (const [y, win, , dick] of zweige) bogen(b, w + 6, fy + y, fy, win, dick + 0.8, 0);
  for (const [y, win, l, dick, seed] of zweige) ast(b, blaetter, w + 6, fy + y, win, l, dick, seed, 2);
  const r = zufall(zweige[0][4]);
  for (const [x, y, g] of blaetter) if (r() < 0.8) eichenblatt(b, x, y, g * 0.95, 0.24 + r() * 0.42, r);
  return { farbe: weich(b, 1.4), fx: w - 40, fy };
}

export const vordergrund = (ruhend: Macher): Stueck[] => [
  ...reihe<Gruppe>(ruhend, 'vorn-schilf', [
    { breit: 200, h: 220, zahl: 95, seed: 1909, disteln: [[0.12, 330, 26], [0.46, 250, 46], [-0.3, 280, -24]] }, { breit: 185, h: 250, zahl: 100, seed: 1910, disteln: [[-0.34, 350, -30], [0.24, 300, 30]] },
    { breit: 200, h: 145, zahl: 64, seed: 1911, disteln: [] }, { breit: 320, h: 66, zahl: 76, seed: 1912, disteln: [] },
  ], gras),
  ...reihe<Zweig[]>(ruhend, 'vorn-ast', [[[0, 2.95, 380, 10, 4], [110, 2.7, 220, 7, 9]], [[0, 2.8, 320, 9, 21], [-30, 3.1, 210, 6, 33]], [[0, 3.02, 270, 8, 12]]], randast),
];
