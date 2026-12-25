// Ziehende Wolken von schräg oben, Strich für Strich aus Ballen gemalt: warm zur Sonne, violett im Schatten. Dazu ihr Schatten auf dem Wasser und der Nebel über gesperrten Inseln.
import { Bild, fbm, glatt, hex, klemme, reihe, strich, weich, zufall, type Ebenen, type RGB } from '../../core';
import { SONNE } from './render';

interface Ballen { x: number; y: number; r: number }

/** Verteilt Ballen in einer flachen Ellipse, außen kleiner; hintere zuerst. */
function haufen(w: number, h: number, n: number, keim: number): Ballen[] {
  const r = zufall(keim), o = Array.from({ length: n }, (_v, i) => {
    const a = r() * 6.283, q = Math.sqrt(r()) * 0.8, k = 1 - q * 0.6, rr = h * (0.08 + r() ** 1.6 * 0.17) * k + 5, fransen = i % 3 === 0;
    return { x: w / 2 + Math.cos(a) * q * (w / 2 - 34) * (fransen ? 1.08 : 0.9), y: h * 0.54 + Math.sin(a) * q * (h / 2 - 34) * (0.75 + 0.25 * Math.cos(a * 2)), r: fransen ? rr * 0.55 : rr };
  });
  return o.sort((a, b) => a.y - b.y);
}

/** Farbreihe von Schatten nach Licht und Deckkraft. */
export interface Wolkenart { f: RGB[]; deck: number; weich: number }
export const ABENDWOLKE: Wolkenart = { f: ['#4f4c78', '#776f9a', '#b08fa2', '#e6b19c', '#ffdcb0', '#fff1d4'].map(hex), deck: 0.5, weich: 1.6 };
export const NEBELART: Wolkenart = { f: ['#33506e', '#4d6985', '#7189a2', '#98a9bb', '#bcc4cd', '#d9d6d4'].map(hex), deck: 0.5, weich: 2.2 };

const [LX, LY] = [SONNE[0] * 0.86, -SONNE[1] * 0.95];

/** Ein Ballen aus Strichen, die seiner Rundung folgen: erst der Körper, dann die lichten Tupfer. */
function ballen(m: Bild, q: Ballen, art: Wolkenart, r: () => number, mitte: number): void {
  const n = Math.round(26 + q.r * 1.5);
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r() * 6.283, d = Math.sqrt(r()) * (1.06 - t * 0.2), ux = Math.cos(w) * d, uy = Math.sin(w) * d, x = q.x + ux * q.r, y = q.y + uy * q.r * 0.76;
    const l = 0.5 + (ux * LX + uy * LY) * 0.5 + (mitte - q.y) / (mitte * 3.2) + (r() - 0.5) * 0.16 - (1 - t) * 0.12;
    const g = q.r * (0.36 - t * 0.18) * (0.7 + r() * 0.6);
    strich(m, x, y, w + 1.57 + (r() - 0.5) * 0.7, g, g * 0.5, reihe(art.f, klemme(l)), art.deck * (0.6 + 0.4 * t), i + Math.round(q.x), { kr: 0.5, var: 0.08, trocken: 0.7 });
  }
}

/** Rand ausdünnen, damit die Ballen nicht ausgeschnitten wirken. */
function franse(m: Bild, keim: number, art: Wolkenart): Bild {
  const s = weich(m, art.weich * 4), o = weich(m, 1);
  for (let y = 0, i = 0; y < m.h; y++) for (let x = 0; x < m.w; x++, i += 4) {
    const k = glatt(0.12, 0.85, s.d[i + 3] + (fbm(x / 17, y / 12, 3, keim) - 0.5) * 0.75) * glatt(0, 20, Math.min(x, y, m.w - x, m.h - y));
    for (let c = 0; c < 4; c++) o.d[i + c] = (o.d[i + c] * 0.55 + m.d[i + c] * 0.45) * k;
  }
  return o;
}

export function maleWolke(w: number, h: number, n: number, keim: number, art: Wolkenart): Ebenen {
  const m = new Bild(w, h), r = zufall(keim + 77);
  for (const q of haufen(w, h, n, keim)) ballen(m, q, art, r, h / 2);
  return { farbe: franse(m, keim, art), fx: w / 2, fy: h / 2 };
}

/** Schatten der gleichen Wolke: weich, dunkelblau. */
export function maleWolkenschatten(w: number, h: number, n: number, keim: number): Ebenen {
  const m = maleWolke(w, h, n, keim, ABENDWOLKE).farbe, q = new Bild(w, h).fuelle((x, y) => { const a = m.d[(y * w + x) * 4 + 3]; return a > 0 ? [0.03, 0.08, 0.15, a * 0.62] : null; });
  return { farbe: weich(q, 9), fx: w / 2, fy: h / 2 };
}
