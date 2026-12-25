// Zusammengesetztes für die Häuser von Britannien: Fachwerkhaus auf Steinsockel, offene Halle, Laterne, Zunftschild, Hochkreuz und der Abschluss je Stufe.
import { fbm, glied, kurve, mix3, type Pt, type RGB } from '../../core';
import { banner, wimpel } from '../shared/build/cloth';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { DUNKEL, FENSTERLICHT, stimme, type Ton } from '../shared/build/materials';
import type { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { laterne } from '../houses/openings';
import { kristalle } from '../houses/trims';
import { spirale } from '../things-worlds/carving';
import { fachwerk, giebel, traufdach } from './parts';
import { ART, WAID, type Nr } from './stuffs';

/** Haus: Mitte x, halbe Breite w, Traufe, Dachhöhe h; `giebel` dreht den Giebel zur Straße, `sockel` = Höhe der Mauer unten, `vor` = Überstand des Obergeschosses. */
export interface Hausform { x: number; w: number; traufe: number; h: number; seed: number; n?: number; sockel?: number; muster?: string; giebel?: boolean; fenster?: boolean; ein?: number; ueber?: number; vor?: number }

export function haus(h: Haus, nr: Nr, o: Hausform): void {
  const { x, w, traufe, seed } = o, s = o.sockel ?? 14, vor = o.vor ?? 0, { stoff, holz } = ART[nr];
  if (s) wand(h, { x0: x - w, x1: x + w, oben: -s, unten: 4, stoff, seed, dicht: 0.85, ecken: s > 30 });
  fachwerk(h, nr, { x0: x - w - vor, x1: x + w + vor, oben: traufe, unten: s ? -s + 1 : 2, n: o.n ?? 4, seed: seed + 1, muster: o.muster });
  if (vor) { h.dunkle([[x - w, -s], [x + w, -s], [x + w, -s + 11], [x - w, -s + 11]], 0.5, 5); for (let X = x - w + 3; X <= x + w - 3; X += 9) balken(h, [X, -s + 4, X, -s], 2, seed + X, holz); }
  if (o.giebel) giebel(h, nr, { x, y: traufe + 1, halb: w + vor, hoch: o.h, seed: seed + 2, fenster: o.fenster ?? true, ueber: o.ueber ?? 8 });
  else traufdach(h, nr, { x0: x - w - vor, x1: x + w + vor, traufe, first: traufe - o.h, seed: seed + 2, ein: o.ein ?? 10, ueber: o.ueber ?? 9 });
}

/** Offene Halle: warm erleuchteter Raum hinter Eichenpfosten mit Kopfstreben; das Dach kommt danach. */
export function halle(h: Haus, nr: Nr, o: { x0: number; x1: number; oben: number; pfosten: number[]; licht?: number; seed: number }): void {
  const { x0, x1, oben, seed } = o, k = o.licht ?? 0.6, m = (x0 + x1) / 2, w = (x1 - x0) / 2, { holz, stoff } = ART[nr];
  h.form([[x0, 2], [x0, oben], [x1, oben], [x1, 2]], { f: (x, y): RGB => mix3(stimme(stoff.mauer, -0.8 + (fbm(x / 9, y / 6, 3, seed) - 0.5) * 1.6), DUNKEL, 0.5), rund: 3, lk: 0.55, ao: 0.4, aoR: 6 });
  h.leuchte((x, y) => { const v = Math.max(0, 1 - Math.hypot((x - m) / w, (y - oben * 0.5) / (oben * 0.8))) * k * 0.55; return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v * 0.8, FENSTERLICHT[2] * v * 0.6]; });
  h.dunkle([[x0, oben], [x1, oben], [x1, oben + 16], [x0, oben + 16]], 0.55, 8);
  for (const [i, x] of o.pfosten.entries()) {
    balken(h, [x, 3, x, oben - 2], 3.8, seed + 3 + i, holz);
    for (const q of [-1, 1]) if (x + q * 14 > x0 && x + q * 14 < x1) balken(h, [x + q, oben + 20, x + q * 15, oben + 4], 2, seed + 20 + i * 2 + q, holz);
  }
  balken(h, [x0 - 4, oben + 4, x1 + 4, oben + 4], 3.4, seed + 9, holz);
}

/** Laterne mit Flamme genau bei (x, y), darüber die Aufhängung. */
export const lampe = (h: Haus, nr: Nr, x: number, y: number, name: string, gross = 1, r = 78, k = 0.6): void => laterne(h, x, y - 13 * gross, ART[nr].stoff, name, { gross, r, k });

/** Laternenpfahl mit Arm nach `q`; die Flamme sitzt bei (x, y). */
export function laternenpfahl(h: Haus, nr: Nr, x: number, y: number, name: string, q: number, r = 74): void {
  const { holz } = ART[nr], X = x + q * 14;
  balken(h, [X, 3, X, y - 26], 2.4, 5, holz);
  balken(h, [X + q * 3, y - 21, x - q * 3, y - 21], 1.9, 6, holz);
  balken(h, [X, y - 8, x + q * 4, y - 20], 1.5, 7, holz);
  lampe(h, nr, x, y, name, 0.95, r);
}

/** Zunftschild an Ketten: Holztafel mit Metallrand, das Zeichen malt `male` (Mitte x, y). */
export function zunftschild(h: Haus, nr: Nr, x: number, y: number, r: number, von: number, male: () => void): void {
  const { holz, stoff } = ART[nr];
  balken(h, [von, y - r - 8, x + Math.sign(x - von) * r, y - r - 8], 2, 3, holz);
  for (const q of [-0.6, 0.6]) h.strich([[x + q * r, y - r - 7, 0.8], [x + q * r, y - r * 0.8, 0.8]], stimme(stoff.zier, -0.4));
  const p: Pt[] = [[x - r, y - r * 0.8, 1], [x, y - r], [x + r, y - r * 0.8, 1], [x + r * 0.9, y + r * 0.5], [x, y + r], [x - r * 0.9, y + r * 0.5]];
  h.form(kurve(p, true, 5), { f: stimme(stoff.zier, 0.1), rund: 2, glanz: stoff.zierGlanz, ao: 0.6, aoR: 4 });
  h.form(kurve(p.map(([a, c, e]): Pt => [x + (a - x) * 0.84, y + (c - y) * 0.84, e ?? 0]), true, 5), { f: (X, Y) => stimme(ART[2].holz, (fbm(X / 2, Y / 14, 2, 4) - 0.5) * 1.2 + 0.3), rund: 2 });
  male();
}

/** Hochkreuz mit Ring und Flechtband; `h0` = Höhe. */
export function hochkreuz(h: Haus, nr: Nr, x: number, y: number, h0: number): void {
  const k = h0 / 80, t = ART[nr].stoff.mauer, f = (s: number) => (X: number, Y: number) => stimme(t, s + (fbm(X / 5, Y / 5, 3, 7) - 0.5) * 1.5), c = y - 60 * k;
  h.form([[x - 14 * k, y], [x - 11 * k, y - 9 * k], [x + 11 * k, y - 9 * k], [x + 14 * k, y]], { f: f(-0.1), rund: 3, ao: 0.6, aoR: 4 });
  h.form(glied(Array.from({ length: 21 }, (_v, i) => [x + Math.cos(i * 0.3142) * 13.5 * k, c + Math.sin(i * 0.3142) * 13.5 * k, 2.6 * k])), { f: f(-0.3), rund: 2, ao: 0.6, aoR: 3 });
  h.form(kurve([[x - 7 * k, y - 8 * k, 1], [x - 4.6 * k, c + 6 * k], [x - 5.6 * k, c - 19 * k, 1], [x + 5.6 * k, c - 19 * k, 1], [x + 4.6 * k, c + 6 * k], [x + 7 * k, y - 8 * k, 1]], true, 3), { f: f(0.3), rund: 3.4, ao: 0.6, aoR: 4 });
  h.form(kurve([[x - 20 * k, c - 5.4 * k, 1], [x, c - 4 * k], [x + 20 * k, c - 5.4 * k, 1], [x + 20 * k, c + 5.4 * k, 1], [x, c + 4 * k], [x - 20 * k, c + 5.4 * k, 1]], true, 3), { f: f(0.35), rund: 3, ao: 0.4, aoR: 3 });
  spirale(h, { x, y: c, r: 5.4 * k, f: nr > 3 ? stimme(ART[nr].stoff.zier, 0.2) : WAID, d: 0.9 * k });
  for (let i = 0; i < 7; i++) { const Y = c + (12 + i * 5.6) * k; for (const q of [-1, 1]) h.strich([[x - q * 3 * k, Y, 0.7 * k], [x + q * 3 * k, Y + 5.6 * k, 0.7 * k]], stimme(t, q > 0 ? -1 : 0.8)); }
}

/** Banner des Königs, je Stufe etwas größer. */
export const fahne = (h: Haus, x: number, y: number, w: number, hoch: number, seed: number, t?: Ton): void => banner(h, { x, y, w, h: hoch, seed, ton: t, zipfel: 'schwalbe' });

/** Zier der oberen Stufen: Wimpel am First ab Stufe 4, Kristalle auf Stufe 5; dazu das Gras am Fuß. */
export function abschluss(h: Haus, nr: Nr, o: { first?: [number, number]; kristall?: [number, number, number]; gras: [number, number]; seed: number }): void {
  if (o.first && nr >= 4) wimpel(h, { x: o.first[0], y: o.first[1], h: 17, l: 20, seed: o.seed });
  if (o.kristall && nr === 5) kristalle(h, o.kristall[0], o.kristall[1], o.kristall[2], o.seed, { n: 4 });
  h.form(glied([[o.gras[0], 5, 2], [o.gras[1], 5, 2]]), { f: [0.2, 0.25, 0.12], rund: 1.6, ao: 0.3, aoR: 3 });
  fussgras(h, o.gras[0], o.gras[1], Math.round((o.gras[1] - o.gras[0]) / 2.6), o.seed);
}
