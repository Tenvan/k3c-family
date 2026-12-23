// Ganz vorn, unscharf: Schilf vom unteren Bildrand und Äste von der Seite, Art „vorn“ (Rot = Ton, Deckkraft = Form).
import { Bild, halm, strich, weich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';
import type { Knoten } from './bark';
import { ruhend } from './common';

/** Unschärfe wie im Vorbild. */
const UNSCHARF = 2;
const grau = (t: number): RGB => [t, t, t];

/** Schilfgruppe: halbe Breite, Höhe, Halme; Rohrkolben als [Lage -1..1, Höhe, Neigung]. */
interface Gruppe { breit: number; h: number; zahl: number; kolben: [number, number, number][]; seed: number }

function kolben(b: Bild, x: number, y: number, h: number, neig: number): void {
  const p: Knoten[] = Array.from({ length: 11 }, (_v, i) => [x + neig * (i / 10) ** 2, y - h * (i / 10), 2.6 - 0.12 * i]);
  zug(b, p, (t) => grau(t * 0.6));
  const [[ax, ay], [cx, cy]] = [p[8], p[10]], auf = (t: number, w: number): Knoten => [ax + (cx - ax) * t, ay + (cy - ay) * t, w];
  zug(b, [auf(0, 5), auf(0.3, 8), auf(0.8, 7.6), auf(1, 3)], (t) => grau(t * 0.35));
}

function schilf(q: Gruppe): Ebenen {
  const w = q.breit * 2 + Math.ceil(q.h * 1.1) + 40, hoch = Math.max(q.h * 1.12, ...q.kolben.map((k) => k[1])), b = new Bild(w, Math.ceil(hoch) + 40), r = zufall(q.seed), fx = w / 2, fy = b.h - 24;
  for (let i = 0; i < q.zahl; i++) {
    const s = r() * 2 - 1, h = q.h * (0.45 + r() * 0.6) * (1 - s * s * 0.4), hell = 0.6 + r() * 0.5;
    halm(b, fx + s * q.breit, fy + 20, h, (r() - 0.4) * h * 0.7, 2.2 + r() * 3.4, (t) => grau(Math.min(1, t * hell)));
  }
  for (const [s, h, neig] of q.kolben) kolben(b, fx + s * q.breit, fy + 10, h, neig);
  return { farbe: weich(b, UNSCHARF), fx, fy };
}

/** Ein Ast aus Winkel, Länge und Dicke; Nebenäste wachsen aus den Knoten, Blätter an den dünnen Enden. */
function ast(b: Bild, x: number, y: number, win: number, l: number, dick: number, seed: number, tiefe: number): void {
  const r = zufall(seed), p: Knoten[] = [], n = 14;
  let w = win, px = x, py = y;
  for (let i = 0; i <= n; i++) {
    p.push([px, py, dick * (1 - i / (n + 1)) + 0.5]);
    w += (r() - 0.46) * 0.26;
    px += (Math.cos(w) * l) / n;
    py += (Math.sin(w) * l) / n;
    if (tiefe && i > 2 && r() < 0.75) ast(b, px, py, w + (i % 2 ? 1 : -1) * (0.5 + r() * 0.5), l * (0.2 + 0.16 * r()), dick * 0.35, seed * 7 + i, tiefe - 1);
    if (tiefe && i <= 9) continue;
    for (let k = 0; k < 4; k++) {
      const v = w + (k % 2 ? 1 : -1) * (0.5 + r() * 0.7), lang = 5 + r() * 6;
      strich(b, px + Math.cos(v) * lang, py + Math.sin(v) * lang + 2, v, lang, lang * (0.26 + r() * 0.14), grau(r()), 1, i * 9 + k, { form: 1 });
    }
  }
  zug(b, p, (t) => grau(t * 0.4));
}

/** Zweigwerk vom rechten Bildrand nach links: [Höhe über dem Ansatz, Winkel, Länge, Dicke, Zufall, Stufen] je Ast. */
type Zweig = [number, number, number, number, number, number];

function randast(zweige: Zweig[]): Ebenen {
  const lang = Math.max(...zweige.map((z) => z[2])), w = Math.ceil(lang * 1.55) + 90, b = new Bild(w, Math.ceil(lang * 1.6) + 80), fy = Math.round(b.h * 0.4);
  for (const [y, win, l, dick, seed, tiefe] of zweige) ast(b, w - 8, fy + y, win, l, dick, seed, tiefe);
  return { farbe: weich(b, UNSCHARF), fx: w - 40, fy };
}

const GRUPPEN: Gruppe[] = [
  { breit: 210, h: 300, zahl: 110, kolben: [[0.17, 372, 40], [0.48, 300, -18], [-0.14, 330, 22]], seed: 909 },
  { breit: 190, h: 330, zahl: 115, kolben: [[-0.28, 392, -44], [0, 330, -12], [-0.66, 286, -30], [0.2, 410, 10]], seed: 910 },
  { breit: 200, h: 145, zahl: 64, kolben: [], seed: 911 },
  { breit: 320, h: 66, zahl: 70, kolben: [], seed: 912 },
];

const AESTE: Zweig[][] = [
  [[0, 2.9, 360, 8, 4, 2], [120, 2.75, 210, 6, 9, 1]],
  [[0, 2.7, 300, 7, 21, 2], [-40, 3.05, 190, 5, 33, 1]],
  [[0, 3.02, 250, 6, 12, 2]],
];

export const vordergrund: Stueck[] = [
  ...GRUPPEN.map((q, i) => ruhend(`vorn-schilf-${i + 1}`, () => schilf(q))),
  ...AESTE.map((z, i) => ruhend(`vorn-ast-${i + 1}`, () => randast(z))),
];
