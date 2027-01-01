// Ganz vorn, unscharf, Art „vorn“: Silberhaar vom unteren Bildrand, blühende Kirschäste von der Seite. Die hellen Töne der Reihe „front“ gehören den Blüten.
import { Bild, halm, strich, weich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from '../landscape/bark';
import { BOGEN, bogen } from '../landscape/foreground';
import { reihe, type Macher } from '../landscape-nil/kit/world';

const grau = (t: number): RGB => [t, t, t];

/** Grasgruppe: halbe Breite, Höhe, Halme, Wedel als [Lage -1..1, Höhe, Neigung]. */
interface Gruppe { breit: number; h: number; zahl: number; wedel: [number, number, number][]; seed: number }

function wedel(b: Bild, x: number, y: number, h: number, neig: number, r: () => number): void {
  const p: Knoten[] = Array.from({ length: 13 }, (_v, i) => [x + neig * (i / 12) ** 2, y - h * (i / 12), 2.2 - 0.1 * i]);
  zug(b, p, (t) => grau(t * 0.3));
  for (let k = 0; k < 46; k++) {
    const t = k / 45, i = 8 + t * 4, a = p[Math.floor(i)], l = 40 * (1 - 0.55 * t) * (0.7 + r() * 0.5), s = Math.sign(neig) || 1, w = (s > 0 ? -0.75 : -2.4) + s * t * 0.2 + (r() - 0.5) * 0.5;
    zug(b, [[a[0], a[1], 1.3], [a[0] + Math.cos(w) * l * 0.6, a[1] + Math.sin(w) * l * 0.55, 1.7], [a[0] + Math.cos(w) * l, a[1] + Math.sin(w) * l * 0.42, 0.5]], (v) => grau(0.2 + 0.28 * v));
  }
}

function gras(q: Gruppe): Ebenen {
  const w = q.breit * 2 + Math.ceil(q.h * 1.2) + 80, hoch = Math.max(q.h * 1.12, ...q.wedel.map((k) => k[1] + 40)), b = new Bild(w, Math.ceil(hoch) + 50), r = zufall(q.seed), fx = w / 2, fy = b.h - 24;
  for (let i = 0; i < q.zahl; i++) { const s = r() * 2 - 1, h = q.h * (0.4 + r() * 0.6) * (1 - s * s * 0.4), hell = 0.24 + r() * 0.2; halm(b, fx + s * q.breit, fy + 20, h, (s * 0.4 + (r() - 0.4) * 0.7) * h, 2 + r() * 2.8, (t) => grau(t * hell)); }
  for (const [s, h, neig] of q.wedel) wedel(b, fx + s * q.breit, fy + 14, h, neig, r);
  return { farbe: weich(b, 2), fx, fy };
}

/** Offene Blüte mit fünf Blättern und dunkler Mitte. */
function bluete(b: Bild, x: number, y: number, g: number, hell: number, r: () => number): void {
  const w0 = r() * 6.283, flach = 0.55 + r() * 0.45;
  for (let k = 0; k < 5; k++) { const w = w0 + k * 1.257; strich(b, x + Math.cos(w) * g * 0.6, y + Math.sin(w) * g * 0.6 * flach, Math.atan2(Math.sin(w) * flach, Math.cos(w)), g * 0.62, g * 0.44, grau(hell + (r() - 0.5) * 0.12 - Math.sin(w) * 0.06), 1, k, { form: 2, var: 0.05 }); }
  strich(b, x, y, 0, g * 0.24, g * 0.2, grau(0.5), 0.9, 7, { form: 2 });
}

/** Blüte als [x, y, Größe, Helligkeit]; gemalt werden alle nach dem Holz. */
export type Bluete = [number, number, number, number];

export function ast(b: Bild, blueten: Bluete[], x: number, y: number, win: number, l: number, dick: number, seed: number, stufe: number): void {
  const r = zufall(seed), p: Knoten[] = [], n = 14;
  let w = win, X = x, Y = y;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, dick * (1 - i / (n + 1)) ** 0.8 + 0.8]);
    w += (r() - 0.48) * 0.34;
    X += (Math.cos(w) * l) / n;
    Y += (Math.sin(w) * l) / n;
    if (stufe && i > 2 && r() < 0.7) ast(b, blueten, X, Y, w + (i % 2 ? 1 : -1) * (0.5 + r() * 0.6), l * (0.18 + 0.2 * r()), dick * 0.38, seed * 7 + i, stufe - 1);
  }
  zug(b, p, (t) => grau(t * 0.1));
  const von = stufe ? 6 : 2;
  for (let i = von; i <= n; i++) for (let k = 0; k < 4; k++) if (r() < 0.5) blueten.push([p[i][0] + (r() - 0.5) * 24, p[i][1] + (r() - 0.5) * 20, 5 + r() * 5, 0.84 + r() * 0.14]);
}

/** Zweige von oben rechts: [Höhe über dem Ansatz, Winkel, Länge, Dicke, Zufall]. */
type Zweig = [number, number, number, number, number];

function randast(zweige: Zweig[]): Ebenen {
  const lang = Math.max(...zweige.map((z) => z[2])), w = Math.ceil(lang * 1.4) + 90, b = new Bild(w + BOGEN, Math.ceil(lang * 1.6) + 80), fy = Math.round(b.h * 0.4), blueten: Bluete[] = [];
  for (const [y, win, , dick] of zweige) bogen(b, w + 6, fy + y, fy, win, dick + 0.8, 0);
  for (const [y, win, l, dick, seed] of zweige) ast(b, blueten, w + 6, fy + y, win, l, dick, seed, 2);
  const r = zufall(zweige[0][4]);
  for (const [x, y, g, hell] of blueten) bluete(b, x, y, g, hell, r);
  return { farbe: weich(b, 1), fx: w - 40, fy };
}

export const vordergrund = (ruhend: Macher): Stueck[] => [
  ...reihe<Gruppe>(ruhend, 'vorn-schilf', [
    { breit: 210, h: 250, zahl: 90, seed: 909, wedel: [[0.1, 380, 96], [0.42, 320, 120], [-0.2, 330, 60], [-0.5, 270, -50]] }, { breit: 190, h: 280, zahl: 95, seed: 910, wedel: [[-0.3, 400, -90], [0.05, 350, 46], [-0.6, 300, -110], [0.36, 420, 104]] },
    { breit: 200, h: 145, zahl: 60, seed: 911, wedel: [[0.2, 190, 50]] }, { breit: 320, h: 66, zahl: 74, seed: 912, wedel: [] },
  ], gras),
  ...reihe<Zweig[]>(ruhend, 'vorn-ast', [[[0, 2.95, 380, 9, 4], [110, 2.7, 220, 6, 9]], [[0, 2.8, 320, 8, 21], [-30, 3.1, 210, 5, 33]], [[0, 3.02, 270, 7, 12]]], randast),
];
