// Staub, Erdbrocken und Wischer: gemalt auf Farbe und Normalen zugleich, damit das Licht der Szene sie mitnimmt. Maße in Einheiten ab Fußpunkt.
import { fbm, glatt, hex, klemme, mix, mix3, strich, zufall, type Ebenen, type RGB, type Strichart } from '../../core';
import type { P2 } from './rig';

const ERDE = hex('#2e2723');
const ERDE_H = hex('#a5835f');
const GRAS = hex('#5c7a3c');
const STAUB = hex('#c9b496');

/** Rauch- oder Staubballen: verwirbeltes Rauschen franst den Rand aus. */
export interface Wolke { ort: P2; r: number; tief: RGB; hell: RGB; deck: number; seed: number; dreh?: number }
export function wolke(e: Ebenen, f: number, o: Wolke): void {
  const { farbe, normal } = e, cx = e.fx + o.ort[0] * f, cy = e.fy + o.ort[1] * f, R = Math.max(1.4, o.r * f), { seed } = o;
  if (o.deck < 0.01) return;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, d = Math.hypot(dx, dy);
    if (d >= 1) continue;
    const w = (o.dreh ?? 0) + (1 - d) * 1.15, c = Math.cos(w), s = Math.sin(w), n = fbm((dx * c - dy * s) * 2.3 + seed * 7.1 + 60, (dx * s + dy * c) * 2.3 + seed * 3.7 + 60, 3, 19);
    const a = o.deck * glatt(0, 0.34, (1 - d) * 1.3 - (1 - n) * 0.95 + 0.08), k = (y * farbe.w + x) * 4, ton = mix3(o.tief, o.hell, klemme(0.4 - dy * 0.5 + (n - 0.5) * 1.7));
    if (a <= 0) continue;
    for (let q = 0; q < 4; q++) farbe.d[k + q] = (q < 3 ? ton[q] : 1) * a + farbe.d[k + q] * (1 - a);
    if (normal) for (let q = 0; q < 4; q++) normal.d[k + q] = [0.5, 0.34, 0.5, 1][q] * a + normal.d[k + q] * (1 - a);
  }
}

/** Ein Pinseltupfer auf Farbe und Normalen. */
export function tupfer(e: Ebenen, f: number, [X, Y]: P2, win: number, [l, b]: P2, farbe: RGB, deck: number, seed: number, o: Strichart = { form: 2 }): void {
  const x = e.fx + X * f, y = e.fy + Y * f, L = Math.max(0.8, l * f), B = Math.max(0.6, b * f);
  strich(e.farbe, x, y, win, L, B, farbe, deck, seed, { var: 0.1, ...o });
  if (e.normal) strich(e.normal, x, y, win, L, B, [0.5, 0.36, 0.42], deck, seed, { ...o, var: 0 });
}

/** Aufschlag auf dem Boden: Brocken in Wurfbahnen, Grasfetzen, Staubwalze. `s` Sekunden seit dem Schlag, `gross` Reichweite in Einheiten. */
export function aufschlag(e: Ebenen, f: number, x0: number, s: number, gross: number): void {
  const r = zufall(91), G = gross;
  if (s < 0 || s > 0.62) return;
  // Zufallswerte je Teilchen immer vollständig ziehen, bevor eines ausfällt: Sonst springen die übrigen
  for (let i = 0; i < 16; i++) {
    const w = (i / 15 - 0.5) * 2, t = klemme(s / (0.34 + r() * 0.26)), hoch = 0.45 + r() * 0.9;
    if (t < 1) wolke(e, f, { ort: [x0 + w * G * (0.24 + 0.72 * Math.abs(w)) * t ** 0.42, -G * (0.08 + 0.52 * t ** 0.55 * (1 - Math.abs(w) * 0.65) * hoch)], r: G * (0.2 + 0.34 * t ** 0.65), tief: mix3(ERDE, STAUB, 0.5), hell: STAUB, deck: 0.85 * (1 - t) ** 1.1, seed: i * 3 + 2, dreh: i + t * 1.4 });
  }
  for (let i = 0; i < 30; i++) {
    const w = (r() - 0.46) * 1.7, v = G * (2 + r() * 2.8), gr = G * (0.03 + 0.07 * r() ** 2), dreh = r() * 6 + s * 9, gras = r() < 0.3, k = r(), x = x0 + (r() - 0.5) * G * 0.4 + Math.sin(w) * v * 0.42 * s, y = -Math.cos(w) * v * s + G * 5.4 * s * s;
    if (y > -4) continue;
    if (gras) tupfer(e, f, [x, y], dreh, [gr * 1.4 + G * 0.02, gr * 0.3], mix3(GRAS, ERDE, k * 0.5), klemme(1.3 - s * 1.6), i, { form: 1 });
    else tupfer(e, f, [x, y], dreh, [gr, gr * 0.72], mix3(ERDE, ERDE_H, k), klemme(1.4 - s * 1.6), i);
  }
}

/** Luftwischer einer schnellen Waffe: zusammenhängender, nach hinten auslaufender Bogen mit feinen Borstenspuren. `bahn(q)` = innerer und äußerer Punkt, q = Bilder zurück (0 = jetzt). */
export function wischer(e: Ebenen, f: number, bahn: (q: number) => [P2, P2], lang: number, k: number, farbe: RGB = hex('#e6dcea')): void {
  if (k <= 0) return;
  const { w, h } = e.farbe, deckung = new Map<number, number>(), N = 420, breit = Math.ceil(Math.hypot(bahn(0)[1][0] - bahn(0)[0][0], bahn(0)[1][1] - bahn(0)[0][1]) * f * 1.6);
  for (let i = 0; i < N; i++) {
    const [a, b] = bahn((i / N) * lang), alt = (1 - i / N) ** 1.4;
    for (let j = 0; j <= breit; j++) {
      const t = j / breit, x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f), d = alt * glatt(0, 0.8, t) * glatt(1, 0.94, t) * (0.45 + 0.9 * fbm(t * 13 + 5, i / 260 + 5, 2, 23));
      if (x >= 0 && y >= 0 && x < w && y < h && d > (deckung.get(y * w + x) ?? 0)) deckung.set(y * w + x, d);
    }
  }
  for (const [o, d] of deckung) {
    const a = klemme(d * k);
    for (let q = 0; q < 4; q++) {
      e.farbe.d[o * 4 + q] = (q < 3 ? farbe[q] : 1) * a + e.farbe.d[o * 4 + q] * (1 - a);
      if (e.normal) e.normal.d[o * 4 + q] = [0.5, 0.34, 0.5, 1][q] * a + e.normal.d[o * 4 + q] * (1 - a);
    }
  }
}
