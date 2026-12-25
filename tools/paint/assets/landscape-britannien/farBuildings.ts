// Ferne Bauten der Welt Britannien, Art „fern“: Königsburg mit Spitztürmen, Steinkreis, Dorfkirche, Klosterruine und Leuchtturm.
import { fbm, klemme, type RGB } from '../../core';
import type { Toenung } from '../landscape/farTrees';
import { pm, type Tonbild } from '../landscape/toneImage';
import { form } from '../landscape-sengoku/farBuildings';

export const gerade: Toenung = (ton, licht): RGB => [klemme(ton), pm(licht), 0];

/** Rechteckiger Block mit Fuß bei y: halbe Breite, Höhe, Ton. */
const block = (b: Tonbild, x: number, y: number, w: number, h: number, ton: number, f: Toenung): void => form(b, x, y, h, () => w, (u) => ton + u * 0.08, f);

function zinnen(b: Tonbild, x: number, y: number, w: number, s: number, ton: number, f: Toenung): void {
  const n = Math.max(2, Math.round(w / (2.6 * s)));
  for (let i = 0; i <= n; i++) block(b, x - w + (2 * w * i) / n, y, 0.75 * s, 2.4 * s, ton, f);
}

/** Rundturm: halbe Breite, Höhe, Spitzdach (0 = Zinnen). */
export function rundturm(b: Tonbild, x: number, y: number, w: number, h: number, spitze: number, s: number, f: Toenung): void {
  form(b, x, y, h, (t) => w * (1 + 0.1 * t * t), (u, t) => 0.62 - 0.16 * Math.abs(u) ** 2 + u * 0.1 - (t < 0.06 ? 0.16 : 0), f);
  block(b, x, y - h + 1.6 * s, w * 1.2, 3 * s, 0.7, f);
  if (!spitze) { zinnen(b, x, y - h - 1.4 * s, w * 1.1, s, 0.7, f); return; }
  form(b, x, y - h - 1 * s, spitze, (t) => w * 1.36 * t ** 1.12 + 0.35, (u, t) => 0.14 + u * 0.1 + (Math.sin(t * spitze * 1.1) > 0.7 ? 0.05 : 0), f);
  b.zug([[x, y - h - spitze, 0.6], [x, y - h - spitze - 5 * s, 0.4]], () => f(0.7, 0));
}

function fahne(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  b.zug([[x, y - 2 * s, 1.7 * s], [x + 6 * s, y - 3 * s, 1.4 * s], [x + 13 * s, y - 1 * s, 0.4]], () => f(0.24, 0));
}

/** Türme von hinten nach vorn: [Lage, halbe Breite, Höhe, Spitze]. */
const TUERME: [number, number, number, number][] = [[-20, 5, 104, 34], [30, 5.4, 88, 30], [6, 8, 128, 46], [-46, 6.4, 74, 28], [54, 7, 66, 26], [-78, 8, 44, 24], [82, 8.6, 38, 24], [-108, 6.6, 30, 0], [112, 6.6, 28, 0]];
/** Fenster als [Lage, Höhe]. */
const FENSTER: [number, number][] = [[6, 112], [6, 96], [-20, 92], [30, 78], [-10, 58], [-2, 58], [14, 58], [22, 58], [6, 44], [-46, 62], [54, 54], [-78, 34], [82, 28], [-30, 20], [34, 20]];

/** Burg des Königs auf dem Hügel; liefert die Fenster für die Glut. */
export function koenigsburg(b: Tonbild, x: number, y: number, s: number, f: Toenung = gerade): [number, number][] {
  for (const [u, w, h, spitze] of TUERME.slice(0, 5)) rundturm(b, x + u * s, y, w * s, h * s, spitze * s, s, f);
  block(b, x + 5 * s, y, 27 * s, 70 * s, 0.58, f);
  zinnen(b, x + 5 * s, y - 70 * s, 27 * s, s, 0.62, f);
  form(b, x + 5 * s, y - 70 * s, 17 * s, (t) => (6 + 17 * t) * s, () => 0.17, f);
  block(b, x, y + 14 * s, 108 * s, 42 * s, 0.5, f);
  zinnen(b, x, y - 28 * s, 108 * s, s, 0.6, f);
  for (const [u, w, h, spitze] of TUERME.slice(5)) rundturm(b, x + u * s, y + 16 * s, w * s, (h + 16) * s, spitze * s, s, f);
  // Torhaus
  for (const u of [-13, 13]) rundturm(b, x + u * s, y + 18 * s, 5.4 * s, 56 * s, 0, s, f);
  form(b, x, y + 18 * s, 24 * s, (t) => 6 * s * Math.min(1, Math.sqrt(t * 2.4)), () => 0.05, f);
  for (const [u, , h, sp] of [TUERME[2], TUERME[3], TUERME[6]]) fahne(b, x + u * s, y - (h + sp + 4) * s, s * 0.8, f);
  return FENSTER.map(([u, h]) => [x + u * s, y - h * s]);
}

/** Steinkreis auf einer Kuppe, hinten kleiner. */
export function fernkreis(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  const st = (u: number, v: number, w: number, h: number, ton: number) => form(b, x + u * s, y + v * s, h * s, () => w * s, (a, t) => ton + a * 0.1 + (t < 0.14 ? 0.16 : 0) + (fbm(a * 3 + u, t * 6, 2, 3) - 0.5) * 0.24, f);
  for (const u of [-26, -14, -2, 10, 22]) st(u, -5, 2.3, 15, 0.42);
  for (const [u, w] of [[-20, 8.4], [16, 8.4]]) st(u, -19, w, 3.4, 0.5);
  for (const [u, h] of [[-37, 17], [-22, 21], [-9, 26], [5, 26], [20, 22], [36, 18]]) st(u, 1, 3.2, h, 0.5);
  st(-2, -24.5, 11, 4.4, 0.62);
}

/** Dorfkirche: niedriges Schiff, breiter Turm mit Zinnen. */
export function dorfkirche(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  block(b, x + 13 * s, y, 13 * s, 9 * s, 0.6, f);
  form(b, x + 13 * s, y - 8 * s, 8 * s, (t) => (11 + 3.4 * t) * s, () => 0.2, f);
  block(b, x - 5 * s, y, 5.4 * s, 25 * s, 0.68, f);
  zinnen(b, x - 5 * s, y - 25 * s, 5.4 * s, s, 0.72, f);
  for (const u of [6, 13, 20]) block(b, x + u * s, y - 2 * s, 0.9 * s, 4.4 * s, 0.1, f);
  block(b, x - 5 * s, y - 15 * s, 1 * s, 5 * s, 0.1, f);
}

/** Klosterruine: drei leere Spitzbögen, einer gebrochen. */
export function klosterruine(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  for (const [i, u] of [-24, -8, 8, 24].entries()) block(b, x + u * s, y, 1.7 * s, (i === 3 ? 15 : 27 - i * 2) * s, 0.6, f);
  for (const u of [-16, 0]) for (const q of [-1, 1]) b.zug([[x + (u + q * 8) * s, y - 24 * s, 1.5 * s], [x + (u + q * 5) * s, y - 31 * s, 1.4 * s], [x + u * s, y - 36 * s, 1.3 * s]], () => f(0.6 + q * 0.06, q * 0.4));
  b.zug([[x + 8 * s, y - 23 * s, 1.5 * s], [x + 11 * s, y - 30 * s, 0.9 * s]], () => f(0.6, 0));
}

/** Runder Leuchtturm aus alter Zeit, oben die Feuerschale. */
export function leuchtturm(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  form(b, x, y, 26 * s, (t) => (3 + 2 * t) * s, (u, t) => (Math.floor(t * 5) % 2 ? 0.5 : 0.8) + u * 0.1, f);
  block(b, x, y - 25 * s, 4.2 * s, 2 * s, 0.3, f);
  form(b, x, y - 27 * s, 5 * s, (t) => (3.4 - 2 * Math.abs(t - 0.5)) * s, () => 0.98, f);
}
