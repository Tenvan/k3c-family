// Salzkammern: rechtwinklig aus hellem Salz geschnittene Säle mit glatter Decke, breiten Pfeilern und Treppen. Alles steht im rechten
// Winkel, nichts ist aus Holz; Kronleuchter hängen im Dunst.
import { fbm, glatt, zufall, type Ebenen, type Stueck } from '../../core';
import type { Relief } from '../cave/relief';
import { fertig, form, gegend, GLATT, kante, panorama, Schein, VIERTEL, type Form } from './common';
import { bogen, kasten, ohne, vereint, type Umriss } from '../shared/region/shapes';

const SALZ: Partial<Form> = { rund: 7, amp: 7, sx: 90, sy: 9, fac: 0.3, gross: 5, k: 1 };
/** Waagrechte Lagen im Salz. */
const lagen = (y: number, seed: number) => (fbm(3, y / 13, 2, seed) - 0.5) * 5;

/** Pfeiler aus gestuften Quadern mit Sockel und Kopf. */
function pfeiler(R: Relief, x: number, b: number, oben: number, unten: number, z: number, seed: number): void {
  const h = (unten - oben) / 2;
  form(R, { ...SALZ, seed, x, y: oben + h, b: b * 1.35, h: h + 8, z, d: (u, v) => {
    const kopf = v < -h * 0.72 ? b * 1.28 : v < -h * 0.56 ? b * 1.13 : v > h * 0.86 ? b * 1.22 : b;
    return Math.min(kopf - Math.abs(u) + lagen(v, seed), h + 8 - Math.abs(v));
  } });
}

/** Rückwand eines Saals mit Reihen von Kammern. */
function wand(R: Relief, x: number, b: number, oben: number, unten: number, tore: Umriss, z: number, seed: number): void {
  const h = (unten - oben) / 2;
  form(R, { ...SALZ, seed, x, y: oben + h, b, h, z, d: ohne((u, v) => kasten(b, h)(u, v) + lagen(v, seed), (u, v) => tore(u, v - h)) });
}

/** Treppe an der Wand. */
function treppe(R: Relief, x: number, y: number, seite: number, stufen: number, z: number): void {
  for (let i = 0; i < stufen; i++) form(R, { ...GLATT, x: x + seite * i * 17, y: y - i * 11, b: 17, h: 9 + i * 0.01, z: z + i * 0.2, d: kasten(16, 8) });
}

const tor = (x: number, b: number, h: number, y = 0): Umriss => (u, v) => bogen(b, h)(u - x, v - y);
const kammer = (x: number, b: number, h: number, y = 0): Umriss => (u, v) => kasten(b, h / 2)(u - x, v - y + h / 2);
const LEUCHTER = [[430, 250], [1190, 214], [1960, 262], [2620, 226]] as const;

function fern(): Ebenen {
  const boden = kante(566, [], 5, 2201), decke = kante(74, [], 9, 2202);
  return fertig(panorama({
    seed: 2203, decke, boden, tiefe: 0.35, ruhe: 0.7, strich: 0.4, bruch: 0.1, dunkel: (_x, y) => 0.8 + 0.3 * glatt(60, 420, y),
    dunst: (x, y) => 0.36 + 0.2 * glatt(150, 560, y) + (fbm(x / 160, y / 60, 2, 2204) - 0.5) * 0.12,
    mehr: (R) => {
      wand(R, 430, 330, 150, 572, vereint(tor(0, 92, 250), kammer(-210, 40, 120), kammer(210, 40, 120), kammer(-210, 34, 80, -170), kammer(210, 34, 80, -170)), 4, 2210);
      wand(R, 1190, 300, 118, 572, vereint(kammer(-170, 74, 210), kammer(0, 74, 290), kammer(170, 74, 210)), 6, 2211);
      wand(R, 1960, 350, 160, 572, vereint(tor(-190, 66, 190), tor(0, 66, 190), tor(190, 66, 190), kammer(-95, 24, 50, -250), kammer(95, 24, 50, -250)), 4, 2212);
      wand(R, 2620, 250, 130, 572, vereint(kammer(0, 120, 230), kammer(-60, 22, 46, -290), kammer(60, 22, 46, -290)), 6, 2213);
      for (const [i, x] of [60, 800, 1570, 2350].entries()) pfeiler(R, x, 54, 70, 572, 14, 2220 + i);
    },
  }));
}

function nah(): Ebenen {
  const boden = kante(604, [], 6, 2231), decke = kante(-10, [], 14, 2232);
  return fertig(panorama({
    seed: 2233, decke, boden, tiefe: 0.6, ruhe: 0.75, strich: 0.5, bruch: 0.1, dunkel: (_x, y) => 0.76 + 0.32 * glatt(-40, 300, y),
    dunst: (_x, y) => 0.08 + 0.3 * glatt(60, 600, y),
    mehr: (R) => {
      const r = zufall(2234);
      for (const [i, [x, b]] of ([[250, 84], [1010, 66], [1830, 96], [2470, 62]] as const).entries()) {
        pfeiler(R, x, b, -20, 612, 24, 2240 + i);
        treppe(R, x + (i % 2 ? -1 : 1) * (b + 20), 600, i % 2 ? 1 : -1, 5, 30);
      }
      // Gesims und niedrige Brüstung zwischen zwei Pfeilern
      form(R, { ...SALZ, seed: 2250, x: 630, y: 92, b: 330, h: 30, z: 12, d: kasten(330, 18) });
      form(R, { ...SALZ, seed: 2251, x: 2150, y: 70, b: 300, h: 40, z: 12, d: kasten(290, 22) });
      for (let i = 0; i < 14; i++) form(R, { ...SALZ, seed: 2260 + i, x: r() * 2880, y: 600 - r() * 8, b: 40, h: 26, z: 26, d: kasten(12 + 20 * r(), 9 + 12 * r()) });
    },
  }));
}

/** Kronleuchter: ein Kranz warmer Lichter an langer Schnur, addiert. */
function leuchter(): Ebenen {
  const s = new Schein();
  for (const [x, y] of LEUCHTER) {
    s.fleck(x, y, 300, 230, [1, 0.72, 0.42], 0.3).fleck(x, y, 90, 60, [1, 0.8, 0.5], 0.4);
    for (let i = 0; i < 9; i++) s.fleck(x + Math.cos((i / 8) * Math.PI) * 54, y + Math.sin((i / 8) * Math.PI) * 15, 13, 17, [1, 0.88, 0.62], 1);
    for (let k = 0; k < 9; k++) s.fleck(x + (k - 4) * 9, y - 24 + Math.abs(k - 4) * 2, 8, 12, [1, 0.88, 0.62], 0.8);
  }
  return s.fertig();
}

export const salz: Stueck[] = [gegend('salz-fern', fern), gegend('salz-nah', nah), gegend('salz-leuchter', leuchter, { ...VIERTEL, ring: true })];
