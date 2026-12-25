// Bühne der Weltbilder: Maße, drei Ebenen und die Stimmung (Licht und Farben) einer Szene. Alle Koordinaten sind Punkte des Bildes.
import { Bild, fbm, glatt, klemme, lege, mix3, verlauf, type RGB } from '../../core';

/** Bildgröße: 1920 × 1080 und ringsum Luft (48 und 27 Punkte), damit das Spiel die Ebenen gegeneinander schieben kann. */
export const W = 2016, H = 1134;
/** Mitte des Bildes, zugleich der Fußpunkt aller Ebenen. */
export const MX = W / 2, MY = H / 2;

export type P2 = [number, number];
export type P3 = [number, number, number];
export type Ton = (x: number, y: number) => number;

/** Eine Szene von hinten nach vorn. `hinten` deckt das ganze Bild. */
export interface Szene { hinten: Bild; mitte: Bild; vorn: Bild }
export const szene = (): Szene => ({ hinten: new Bild(W, H), mitte: new Bild(W, H), vorn: new Bild(W, H) });

export interface Quelle { x: number; y: number; r: number; farbe: RGB; hof: RGB; hofR: number; kern: number }

/** Licht und Farben einer Szene. `horizont` = Bildhöhe, an der der Himmelsverlauf endet. */
export interface Stimmung {
  himmel: [number, RGB][]; horizont: number; sonne: Quelle;
  wolke: RGB[]; wolkeDeck: number;
  dunst: RGB; dunstSonne: RGB; dunstR: number;
  strahl: RGB; glanz: RGB; vorn: RGB[];
  /** Abschluss: Überstrahlen, Randabdunkelung, Sättigung, Kontrast, Abdunkeln der Ruhezone unten. */
  bluete: number; vign: number; saett: number; kontrast: number; ruhe: number;
  /** Dämpft Helles hinter Ladebalken, Prozentzahl und Hinweis, je Farbkanal (0 = gar nicht); Dunkles bleibt fast gleich. */
  still: RGB;
}

/** Himmelsfarbe an der Stelle: Verlauf, Hof um die Sonne und ihr Kern. */
export function himmelfarbe(s: Stimmung, x: number, y: number): RGB {
  const q = s.sonne, d = Math.hypot((x - q.x) * 0.6, (y - q.y) * (y < q.y ? 1.4 : 1));
  const c = mix3(verlauf(s.himmel, y / s.horizont), q.hof, Math.exp(-((d / q.hofR) ** 1.25)) * 0.8);
  return mix3(c, q.farbe, Math.exp(-d / (q.r * 1.7)) * 0.75 * q.kern);
}

/** Dunstfarbe: zur Sonne hin heller. */
export const dunstfarbe = (s: Stimmung, x: number, y: number): RGB =>
  mix3(s.dunst, s.dunstSonne, Math.exp(-((Math.hypot(x - s.sonne.x, (y - s.sonne.y) * 0.7) / s.dunstR) ** 1.4)));

/** Richtung zur Sonne, Länge 1. */
export function zurSonne(s: Stimmung, x: number, y: number): P2 {
  const dx = s.sonne.x - x, dy = s.sonne.y - y, l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

/** Lichtseite einer Säule oder eines Baums: -1 links bis 1 rechts, nahe der Sonne weich. */
export const seite = (s: Stimmung, x: number, weich = 160) => klemme((s.sonne.x - x) / weich, -1, 1);

/** Mischt Deckendes zur Farbe `f`, `k` je Punkt (Dunst, Schatten, Widerschein). */
export function toene(b: Bild, f: (x: number, y: number) => RGB, k: Ton, y0 = 0, y1 = b.h): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(b.h, y1); y++) for (let x = 0; x < b.w; x++) {
    const i = (y * b.w + x) * 4, a = b.d[i + 3];
    if (a <= 0) continue;
    const q = klemme(k(x, y));
    if (q <= 0) continue;
    const c = f(x, y);
    for (let e = 0; e < 3; e++) b.d[i + e] = b.d[i + e] * (1 - q) + c[e] * q * a;
  }
}

/** Legt Dunst der Szene über alles Deckende von `b`. */
export const verdunste = (b: Bild, s: Stimmung, k: Ton, y0 = 0, y1 = b.h): void => toene(b, (x, y) => dunstfarbe(s, x, y), k, y0, y1);

/** Hellt auf wie Licht auf Film (Negativ multiplizieren); achtet auf die Deckung. */
export function leuchte(b: Bild, f: (x: number, y: number) => RGB | null, y0 = 0, y1 = b.h): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(b.h, y1); y++) for (let x = 0; x < b.w; x++) {
    const i = (y * b.w + x) * 4, a = b.d[i + 3], c = a > 0 ? f(x, y) : null;
    if (!c) continue;
    for (let e = 0; e < 3; e++) b.d[i + e] += c[e] * Math.max(0, a - b.d[i + e]);
  }
}

/** Lichthof um einen Punkt: hellt Vorhandenes auf und legt etwas Licht dazu. */
export function schein(b: Bild, x: number, y: number, r: number, f: RGB, k: number, plus = 0.35): void {
  for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(b.h, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(b.w, x + r); i++) {
    const d = Math.hypot(i - x, j - y) / r, q = (j * b.w + i) * 4, deck = b.d[q + 3];
    if (d >= 1 || deck <= 0) continue;
    const a = (1 - d) ** 2.4 * k * deck, l = 0.25 + (1.5 * (b.d[q] * 0.3 + b.d[q + 1] * 0.59 + b.d[q + 2] * 0.11)) / deck;
    for (let c = 0; c < 3; c++) b.d[q + c] += f[c] * a * (plus + l * (1 - plus));
  }
}

/** Nebelbank um die Höhe `yc`, waagrecht zerrissen; `stark` je Spalte. */
export function nebel(b: Bild, s: Stimmung, [yc, hoch, deck]: P3, seed: number, stark: (x: number) => number = () => 1, farbe?: (x: number, y: number) => RGB): void {
  for (let y = Math.max(0, Math.floor(yc - hoch * 2.4)); y < Math.min(b.h, yc + hoch * 2.4); y++) {
    const g = Math.exp(-(((y - yc) / hoch) ** 2));
    for (let x = 0; x < b.w; x++) {
      const m = stark(x);
      if (m <= 0) continue;
      const n = fbm(x / 210 + fbm(x / 90, y / 40, 2, seed + 3), y / 34, 4, seed), a = klemme(g * deck * m * glatt(0.15, 0.85, n) * 1.35, 0, 0.96);
      if (a < 0.004) continue;
      const c = farbe ? farbe(x, y) : dunstfarbe(s, x, y), i = (y * b.w + x) * 4;
      for (let e = 0; e < 3; e++) b.d[i + e] = c[e] * a + b.d[i + e] * (1 - a);
      b.d[i + 3] = a + b.d[i + 3] * (1 - a);
    }
  }
}

/** Alle Ebenen übereinander, für Spiegelbilder und Überstrahlen. */
export function zusammen(...ebenen: Bild[]): Bild {
  const z = new Bild(W, H);
  for (const e of ebenen) lege(z, e, 0, 0);
  return z;
}
