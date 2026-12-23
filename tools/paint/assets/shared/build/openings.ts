// Öffnungen: Fenster mit warmem Licht (Glut und Merkpunkt `fensterN`), Schießscharten und Türen, alle mit Rahmen und Tiefe.
// `x, y` ist die Mitte unten; das Licht steht im Glutbild, im Farbbild bleibt die Scheibe dunkel bernsteinfarben.
import { glied, hash2, kurve, mix3, type Pt, type RGB } from '../../../core';
import { DUNKEL, FENSTERLICHT, HOLZ, maserung, stimme, type Stoff, type Ton } from './materials';
import type { Bau, Zug } from './sheet';

export type Bogen = 'spitz' | 'rund' | 'eckig';

/** Umriss einer Öffnung: unten gerade, oben Spitzbogen, Rundbogen oder Sturz; `w` halbe Breite. */
export function oeffnung(x: number, y: number, w: number, h: number, art: Bogen): Zug {
  if (art === 'eckig') return [[x - w, y], [x - w, y - h], [x + w, y - h], [x + w, y]];
  const k = Math.min(h * 0.55, w * (art === 'spitz' ? 1.35 : 1)), p: Pt[] = [[x - w, y, 1], [x - w, y - h + k, 1], [x - w * 0.72, y - h + k * (art === 'spitz' ? 0.42 : 0.3)], [x, y - h, art === 'spitz' ? 1 : 0], [x + w * 0.72, y - h + k * (art === 'spitz' ? 0.42 : 0.3)], [x + w, y - h + k, 1], [x + w, y, 1]];
  return kurve(p, true, 6);
}

export interface Fenster { x: number; y: number; w: number; h: number; art?: Bogen; stoff: Stoff; rahmen?: Ton; licht?: number; name?: string; kreuz?: boolean; farbe?: RGB; bank?: boolean }

/** Fenster mit Rahmen, Scheibe, Sprossen und Licht dahinter. */
export function fenster(b: Bau, o: Fenster): void {
  const { x, y, w, h } = o, art = o.art ?? 'spitz', t = o.rahmen ?? o.stoff.mauer, k = o.licht ?? 1, f = o.farbe ?? FENSTERLICHT, d = 2.4;
  b.form(oeffnung(x, y + d, w + d, h + d * 2, art), { f: stimme(t, 0.45), rund: 2, ao: 0.55, aoR: 2.5, win: 1.5 });
  b.form(oeffnung(x, y, w, h, art), { f: mix3(DUNKEL, [f[0] * 0.5, f[1] * 0.38, f[2] * 0.3], 0.55 * k), rund: 1.5, ao: 0, lk: 0.7, flach: -0.6 });
  if (k > 0) b.leuchte((X, Y) => { const v = (y - Y) / h, s = k * (0.62 + 0.5 * (1 - Math.abs(v - 0.4) * 1.3)) * (0.85 + 0.3 * hash2(X, Y / 2, 5)); return [f[0] * s, f[1] * s, f[2] * s]; });
  if (o.kreuz !== false && w > 3) {
    const s = stimme(HOLZ, -0.8);
    b.strich([[x, y, 0.75], [x, y - h, 0.75]], s).strich([[x - w, y - h * 0.48, 0.65], [x + w, y - h * 0.48, 0.65]], s);
  }
  if (o.bank !== false) b.form(glied([[x - w - d - 1, y + d + 0.6, 1.6], [x + w + d + 1, y + d + 0.6, 1.6]]), { f: stimme(t, 0.6), rund: 1.4, ao: 0.5, aoR: 2, win: 0 });
  if (o.name) b.licht(x, y - h * 0.5, 16 + h * 1.1, 0.5 * k, o.name, [f[0], f[1] * 0.85, f[2] * 0.9]);
}

/** Schießscharte in dunkler Laibung, mit `licht` wie im Vorbild ein heller Spalt. */
export function scharte(b: Bau, x: number, y: number, h: number, s: Stoff, licht = 0.9, name?: string, farbe: RGB = FENSTERLICHT): void {
  b.form(oeffnung(x, y + 2, 5, h + 4, 'rund'), { f: stimme(s.mauer, -0.85), rund: 2, ao: 0.5, aoR: 2 });
  b.form(glied([[x, y - 0.6, 1.5], [x, y - h * 0.45, 2.3], [x, y - h, 0.7]]), { f: DUNKEL, rund: 1.2, ao: 0 });
  if (licht > 0) b.leuchte((_X, Y) => { const k = licht * (0.72 + 0.42 * Math.sin((Math.PI * (y - Y)) / h)); return [farbe[0] * k, farbe[1] * k, farbe[2] * k]; });
  if (name) b.licht(x, y - h / 2, 26, 0.45 * licht, name, farbe);
}

/** Brettertür mit Bändern und Ring; `w` halbe Breite. */
export function tuer(b: Bau, o: { x: number; y: number; w: number; h: number; art?: Bogen; stoff: Stoff; seed: number; rahmen?: Ton; holz?: Ton }): void {
  const { x, y, w, h, seed } = o, art = o.art ?? 'rund', z = o.stoff.zier, n = Math.max(3, Math.round(w / 3));
  b.form(oeffnung(x, y, w + 4, h + 4, art), { f: stimme(o.rahmen ?? o.stoff.mauer, 0.4), rund: 2.2, ao: 0.5, aoR: 3 });
  b.grund(oeffnung(x, y, w, h, art), { f: stimme(HOLZ, -0.9), rund: 1.4, ao: 0, lk: 0.85 });
  for (let i = 0; i < n; i++) {
    const a = x - w + (2 * w * i) / n;
    b.platte([[a + 0.3, y], [a + 0.3, y - h], [a + (2 * w) / n - 0.3, y - h], [a + (2 * w) / n - 0.3, y]], { f: maserung(seed + i * 3, o.holz), hoch: 0.8, r: 0.9, fuge: 0.6 });
  }
  for (const v of [0.2, 0.68]) b.strich([[x - w + 1, y - h * v, 1.5], [x + w - 2, y - h * v, 1.2]], stimme(z, 0), { glanz: o.stoff.zierGlanz, ao: 0.4, aoR: 1.2 });
  b.strich([[x + w * 0.55, y - h * 0.44, 1.3], [x + w * 0.55 + 0.8, y - h * 0.44 + 0.8, 1.3]], stimme(z, 0.8), { glanz: 0.6 });
}
