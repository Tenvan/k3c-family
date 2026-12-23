// Laub: Ballen aus Blattstrichen, Zweige und aufblitzende Blätter, Art „laub“ (Rot Grundton, Grün und Blau Normale der Blätter).
// Das Licht kommt erst im Spiel dazu.
import { blattstriche, fbm, klemme, zufall } from '../../core';
import type { Knoten } from './bark';
import { pm, type Tonbild } from './toneImage';

/**
 * Hängen der Blätter, Helligkeit und wie viele dunkle Tiefen offen bleiben (0 keine, 1 viele). `licht` neigt alle Blätter des Ballens in
 * eine Richtung (Lage in der ganzen Krone), `bis` ist die tiefste Bildzeile, darunter wächst nichts.
 */
export interface Laubart { hell?: number; haengt?: number; tiefen?: number; deck?: number; licht?: [number, number]; bis?: number }

/** Ein Ballen: Mitte und Halbmesser, Zahl und Größe der Blätter. */
export function ballen(b: Tonbild, lage: [number, number, number, number], n: number, gr: number, seed: number, o: Laubart = {}): void {
  const hell = o.hell ?? 1, grenze = 0.12 + 0.2 * (1 - (o.tiefen ?? 0.5)), [nx, ny] = o.licht ?? [0, 0], bis = o.bis ?? b.h;
  for (const s of blattstriche(lage, n, gr, seed, o.haengt)) {
    if (s.y > bis || (s.t > 0.45 && s.grund < s.t * 0.62 - grenze)) continue;
    const k = (s.kern ? 0.82 : 1) * (0.12 + s.t * 0.88) * hell;
    b.strich(s.x, s.y, s.win, s.l, s.b, [klemme(s.grund * k + s.rest), pm((s.ux + nx) * k), pm((s.uy + ny) * k)], o.deck ?? 0.95, s.seed,
      { form: s.kern ? 0 : 1, var: s.kern ? 0.12 : 0.2, trocken: 0.35 });
  }
}

/** Dünner Zweig mit einzelnen Blättern: franst den Rand einer Krone aus. */
export function zweig(b: Tonbild, x: number, y: number, win: number, l: number, gr: number, seed: number): void {
  const r = zufall(seed), p: Knoten[] = [], n = Math.max(4, Math.round(l / (gr * 1.1)));
  let w = win, px = x, py = y;
  for (let i = 0; i <= n; i++) {
    p.push([px, py, 1.3 * (1 - i / (n + 1)) + 0.4]);
    w += (r() - 0.5) * 0.3 + (Math.PI / 2 - w) * 0.05;
    px += (Math.cos(w) * l) / n;
    py += (Math.sin(w) * l) / n;
  }
  b.zug(p, () => [0.06, 0.5, 0.5]);
  for (let i = 1; i <= n; i++) for (const s of i === n ? [0, -1, 1] : [-1, 1]) {
    const v = w + s * (0.35 + r() * 1.1), lang = gr * (0.6 + r() * 0.8);
    if (s && r() < 0.25) continue;
    b.strich(p[i][0] + Math.cos(v) * lang, p[i][1] + Math.sin(v) * lang, v, lang, lang * (0.3 + r() * 0.14),
      [klemme(0.12 + r() * 0.24), pm(Math.cos(v) * 0.6), pm(Math.sin(v) * 0.4 - 0.25)], 0.95, seed + i, { form: 1, var: 0.2 });
  }
}

/** Kleine Blätter auf den Oberseiten, die sich zum Himmel drehen: Sie blitzen nur auf, wenn Licht darauf fällt. */
export function lichtpunkte(b: Tonbild, n: number, gr: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * b.w, y = r() * b.h, s = gr * (0.24 + r() * 0.5), k = (Math.floor(y) * b.w + Math.floor(x)) * 4, oben = b.rest.d[k + 2] < 0.45;
    if (!oben || b.ton.d[k + 3] < 0.9 || fbm(x / 50, y / 50, 2, seed + 40) < 0.5) continue;
    const nx = r() - 0.5, ton = b.ton.d[k] + 0.12;
    for (let q = 0; q < 3; q++) {
      b.strich(x + (r() - 0.5) * s * 3, y + (r() - 0.5) * s * 3, r() * 3, s * (0.6 + r()), s * 0.55, [klemme(ton), pm(nx * 1.6), pm(-0.85)], 0.6, i, { form: 2, var: 0 });
    }
  }
}
