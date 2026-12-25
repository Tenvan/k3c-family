// Ferne Bauten der Welt Sengoku, Art „fern“: Burg mit gestaffelten Dächern, Pagode, Torii im Wasser, Segel und Bauernhäuser mit Strohdach.
import { fbm, klemme, type RGB } from '../../core';
import type { Toenung } from '../landscape/farTrees';
import { pm, type Tonbild } from '../landscape/toneImage';

const gerade: Toenung = (ton, licht): RGB => [klemme(ton), pm(licht), 0];

/** Ausgefüllte Form Zeile für Zeile: `halb(t)` gibt die halbe Breite von oben (0) nach unten (1). */
export function form(b: Tonbild, x: number, y: number, h: number, halb: (t: number) => number, ton: (u: number, t: number) => number, f: Toenung): void {
  for (let j = 0; j < h; j++) {
    const t = (j + 0.5) / h, w = halb(t);
    for (let k = -Math.ceil(w); k <= w; k++) {
      const u = k / w, a = klemme(w - Math.abs(k) + 0.6);
      if (a > 0) b.punkt(x + k, y - h + j, f(ton(u, t) + (fbm((x + k) / 3, (y + j) / 3, 2, 5) - 0.5) * 0.1, u * 0.7), a);
    }
  }
}

/** Geschwungenes Dach: oben schmal, unten weit und an den Ecken aufgebogen. */
function dach(b: Tonbild, x: number, y: number, h: number, oben: number, unten: number, ton: number, f: Toenung): void {
  form(b, x, y, h, (t) => oben + (unten - oben) * t ** 1.9, (_u, t) => ton + (t > 0.82 ? 0.1 : 0), f);
  for (const s of [-1, 1]) b.zug([[x + s * unten * 0.8, y - 0.6, 1.1], [x + s * (unten + 1), y - 1.6, 0.9], [x + s * (unten + 2.6), y - 3.6, 0.3]], () => f(ton + 0.06, s * 0.5));
}

/** Burg auf Steinsockel, fünf Geschosse; liefert die Fenster für die Glut. */
export function festung(b: Tonbild, x: number, y: number, s: number, f: Toenung = gerade): [number, number][] {
  const fenster: [number, number][] = [];
  form(b, x, y + 16 * s, 34 * s, (t) => (39 + 13 * t ** 1.5) * s, (u, t) => 0.36 + u * 0.05 + (Math.sin(t * 22) + Math.sin(u * 30 + t * 40)) * 0.03, f);
  for (const q of [-1, 1]) {
    form(b, x + q * 66 * s, y + 14 * s, 22 * s, () => 11 * s, (_u, t) => (t > 0.5 ? 0.34 : 0.62), f);
    dach(b, x + q * 66 * s, y - 7 * s, 8 * s, 4 * s, 16 * s, 0.14, f);
  }
  let unten = y - 17 * s;
  for (const [i, w] of [36, 30, 24, 18, 13].entries()) {
    const h = (14 - i) * s;
    form(b, x, unten, h, () => w * s, (u, t) => (t > 0.7 ? 0.26 : 0.64) + u * 0.08 - (t < 0.26 ? 0.24 : 0) - (Math.abs(((u * w * 0.143 + 9.5) % 1) - 0.5) < 0.16 && t > 0.3 && t < 0.62 ? 0.3 : 0), f);
    for (let k = -2; k <= 2; k++) if (Math.abs(k) * 7 < w - 4) fenster.push([x + k * 7 * s, unten - h * 0.52]);
    dach(b, x, unten - h + 2 * s, (i === 4 ? 13 : 8.5) * s, (i === 4 ? 3 : w * 0.74) * s, (w + 9) * s, 0.13, f);
    if (i % 2 === 0 && i < 4) dach(b, x, unten - h + 1 * s, 8 * s, 0.4, 9 * s, 0.2, f);
    unten -= h + 5.5 * s;
  }
  return fenster;
}

/** Fünfstöckige Pagode mit Spitze. */
export function fernpagode(b: Tonbild, x: number, y: number, h: number, f: Toenung): void {
  const s = h / 100;
  b.zug([[x, y - 78 * s, 1.1 * s + 0.4], [x, y - 100 * s, 0.4]], () => f(0.5, 0));
  for (let i = 0; i < 5; i++) {
    const u = y - i * 15.5 * s, w = (12 - i * 1.4) * s;
    form(b, x, u, 9 * s, () => w, (v) => 0.55 - Math.abs(v) * 0.1, f);
    dach(b, x, u - 8 * s, 8 * s, i === 4 ? 0.5 : w * 0.7, w * 1.9, 0.08, f);
  }
}

/** Torii im seichten Wasser. */
export function ferntorii(b: Tonbild, x: number, y: number, h: number, ton: number, f: Toenung): void {
  for (const s of [-1, 1]) b.zug([[x + s * h * 0.42, y, h * 0.045 + 0.4], [x + s * h * 0.36, y - h * 0.94, h * 0.04 + 0.4]], () => f(ton, s * 0.4));
  b.zug([[x - h * 0.52, y - h * 0.68, h * 0.03 + 0.4], [x + h * 0.52, y - h * 0.68, h * 0.03 + 0.4]], () => f(ton, 0));
  b.zug([[x - h * 0.68, y - h * 1.03, h * 0.03], [x - h * 0.4, y - h * 0.95, h * 0.05 + 0.4], [x + h * 0.4, y - h * 0.95, h * 0.05 + 0.4], [x + h * 0.68, y - h * 1.03, h * 0.03]], () => f(ton * 0.7, 0));
}

/** Kleines Boot mit gerafftem Rechtecksegel. */
export function segelboot(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  b.zug([[x - s, y - s * 0.12, 0.4], [x, y, s * 0.13 + 0.5], [x + s, y - s * 0.16, 0.4]], () => f(0.08, 0));
  form(b, x + s * 0.05, y - s * 0.2, s * 1.35, (t) => s * (0.46 + 0.05 * t), (u, t) => 0.9 - (Math.abs(((t * 5) % 1) - 0.5) < 0.1 ? 0.16 : 0) - u * 0.06, f);
}

/** Bauernhaus mit steilem Strohdach. */
export function bauernhaus(b: Tonbild, x: number, y: number, s: number, f: Toenung): void {
  form(b, x, y, s * 0.42, () => s * 0.72, (u) => (Math.abs(u - 0.25) < 0.16 ? 0.05 : Math.abs(u) > 0.9 ? 0.1 : 0.5), f);
  form(b, x, y - s * 0.36, s * 0.72, (t) => s * (0.3 + 0.78 * t), (u, t) => 0.3 + (1 - t) * 0.08 + u * 0.06 + (Math.sin(u * 40) * 0.03), f);
  b.zug([[x - s * 0.36, y - s * 1.08, s * 0.06 + 0.4], [x + s * 0.36, y - s * 1.08, s * 0.06 + 0.4]], () => f(0.1, 0));
}
