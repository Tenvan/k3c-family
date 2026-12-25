// Zusammengesetztes für die Häuser von Sengoku: Haus unter einem Dach, offene Halle, Vordach, Rautenwand, Papierschirm und Zielscheibe.
import { fbm, glied, kurve, mix3, type RGB } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { DUNKEL, FENSTERLICHT, stimme, type Ton } from '../shared/build/materials';
import { balken } from '../houses/timber';
import type { Haus } from '../houses/sheet';
import { kristalle } from '../houses/trims';
import { firstzier, standarte } from './goods';
import { dach, fachwand, sockel } from './parts';
import { ART, BAMBUS_ALT, PAPIER, ZINNOBER, type Nr } from './stuffs';

/** Haus mit Fachwand und Dach: Mitte x, halbe Breite, Traufe, Dachhöhe; `fuss` = Höhe des Sockels. */
export interface Hausform { x: number; w: number; traufe: number; h: number; seed: number; n?: number; fuss?: number; unten?: number; first?: number; ueber?: number; bretter?: number; dunkel?: number; ecke?: number }

export function haus(h: Haus, nr: Nr, o: Hausform): void {
  const fuss = o.fuss ?? 0, unten = o.unten ?? -fuss, ueber = o.ueber ?? 20;
  if (fuss) sockel(h, nr, o.x - o.w - 5, o.x + o.w + 5, -fuss, o.seed);
  fachwand(h, nr, { x0: o.x - o.w, x1: o.x + o.w, oben: o.traufe, unten, n: o.n ?? 4, seed: o.seed + 1, bretter: o.bretter ?? 16, dunkel: o.dunkel });
  dach(h, nr, { x: o.x, y: o.traufe + 3, h: o.h, first: o.first ?? o.w * 0.62, traufe: o.w + ueber, wand: o.w, seed: o.seed + 2, ecke: o.ecke });
}

/** Offene Halle: dunkler, warm erleuchteter Raum hinter Pfosten; das Dach kommt danach. */
export function halle(h: Haus, nr: Nr, o: { x0: number; x1: number; oben: number; pfosten: number[]; licht?: number; seed: number }): void {
  const { x0, x1, oben, seed } = o, k = o.licht ?? 0.5, m = (x0 + x1) / 2, w = (x1 - x0) / 2, { holz, fach } = ART[nr];
  h.form([[x0, 2], [x0, oben], [x1, oben], [x1, 2]], { f: (x, y): RGB => mix3(stimme(fach, -1), DUNKEL, 0.45 + 0.4 * fbm(x / 26, y / 20, 2, seed) + (Math.abs(((x / 13) % 1) + 0.5) < 0.06 ? 0.2 : 0)), rund: 3, lk: 0.55, ao: 0.4, aoR: 6 });
  h.leuchte((x, y) => { const v = Math.max(0, 1 - Math.hypot((x - m) / w, (y - oben * 0.5) / (oben * 0.8))) * k * 0.55; return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v * 0.8, FENSTERLICHT[2] * v * 0.6]; });
  h.dunkle([[x0, oben], [x1, oben], [x1, oben + 16], [x0, oben + 16]], 0.55, 8);
  for (const [i, x] of o.pfosten.entries()) balken(h, [x, 3, x, oben - 2], 3.6, seed + 3 + i, holz);
  balken(h, [x0 - 4, oben + 4, x1 + 4, oben + 4], 3.2, seed + 9, holz);
}

/** Untere Wand mit weißem Rautenmuster auf dunklen Platten, wie an Speichern. */
export function rautenwand(h: Haus, x0: number, x1: number, oben: number, unten: number, seed: number): void {
  h.form([[x0, unten], [x0, oben], [x1, oben], [x1, unten]], { f: (x, y) => stimme({ g: [0.27, 0.29, 0.33], d: [0.14, 0.15, 0.18], h: [0.42, 0.45, 0.5] }, (fbm(x / 9, y / 7, 2, seed) - 0.5) * 1.6), rund: 2, ao: 0.5, aoR: 4 });
  const n = Math.round((x1 - x0) / 11), s = (x1 - x0) / n, z = Math.max(1, Math.round((unten - oben) / 13)), t = (unten - oben) / z;
  for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) for (const q of [0, 1]) h.strich([[x0 + s * (i + q), oben + t * j, 1.2], [x0 + s * (i + 1 - q), oben + t * (j + 1), 1.2]], stimme(ART[5].fach, -0.15), { rund: 1, ao: 0.3, aoR: 1.4 });
}

/** Großer Papierschirm auf einem Stab; spendet Schatten über der Bank. */
export function schirm(h: Haus, x: number, y: number, r: number, hoch: number, f: Ton = ZINNOBER): void {
  balken(h, [x, y, x, y - hoch - 4], 1.7, 7, BAMBUS_ALT);
  h.form(kurve([[x - r, y - hoch + r * 0.34, 1], [x - r * 0.6, y - hoch + r * 0.06], [x, y - hoch - 3, 1], [x + r * 0.6, y - hoch + r * 0.06], [x + r, y - hoch + r * 0.34, 1], [x + r * 0.5, y - hoch + r * 0.27], [x, y - hoch + r * 0.36], [x - r * 0.5, y - hoch + r * 0.27]], true, 6), { f: (X, Y) => { const u = Math.hypot(X - x, (Y - y + hoch) * 1.9) / r; return stimme(u > 0.62 && u < 0.76 ? PAPIER : f, 0.2 - Math.abs(X - x) / r * 0.3); }, rund: 8, ao: 0.6, aoR: 6 }).neige(0, -0.3);
  for (let i = -5; i <= 5; i++) h.strich([[x, y - hoch - 2, 0.7], [x + (i / 5) * r * 0.97, y - hoch + r * (0.36 - 0.06 * (1 - (i / 5) ** 2)), 0.5]], stimme(f, -0.8), { a: 0.8 });
}

/** Bogenziel: Scheibe aus Papier mit schwarzen Ringen auf einem Sandwall. */
export function mato(h: Haus, x: number, y: number, r: number): void {
  for (const [q, f] of [[1, PAPIER.g], [0.84, [0.12, 0.11, 0.12]], [0.62, PAPIER.g], [0.4, [0.12, 0.11, 0.12]], [0.18, PAPIER.h]] as [number, RGB][]) h.form(Array.from({ length: 22 }, (_v, i): [number, number] => [x + Math.cos(i * 0.2856) * r * q * 0.9, y + Math.sin(i * 0.2856) * r * q]), { f, rund: 1.4, ao: q === 1 ? 0.6 : 0, aoR: 4 });
}

/** Schilderbrett am Ausleger, mit gemaltem Zeichen aus Strichen (Punkte -1..1). */
export function schild(h: Haus, nr: Nr, x: number, y: number, w: number, hoch: number, zeichen: [number, number, number, number][]): void {
  const { holz, stoff } = ART[nr];
  for (const q of [-0.6, 0.6]) h.strich([[x + q * w, y - 7, 0.8], [x + q * w, y, 0.8]], [0.5, 0.42, 0.3]);
  h.form([[x - w, y + hoch], [x - w, y], [x + w, y], [x + w, y + hoch]], { f: (X, Y) => stimme(nr > 2 ? holz : ART[2].holz, (fbm(X / 2, Y / 16, 2, 4) - 0.5) * 1.2 + 0.2), rund: 2, ao: 0.6, aoR: 4 });
  for (const [a, c, d, e] of zeichen) h.strich([[x + a * w * 0.7, y + hoch * (0.5 + c * 0.4), 1.5], [x + d * w * 0.7, y + hoch * (0.5 + e * 0.4), 1.2]], stimme(nr > 2 ? stoff.zier : PAPIER, 0.4), { glanz: stoff.zierGlanz });
}

/** Zier der oberen Stufen: Karpfen und Fahne ab Stufe 4, Kristalle am Sockel auf Stufe 5; dazu das Gras am Fuß. */
export function abschluss(h: Haus, nr: Nr, o: { first?: [number, number, number]; fahne?: [number, number]; kristall?: [number, number, number]; gras: [number, number]; seed: number }): void {
  if (o.first) firstzier(h, nr, o.first[0], o.first[1], o.first[2], 0.72);
  if (o.fahne && nr >= 3) standarte(h, o.fahne[0], 3, o.fahne[1], 58, 7, o.seed);
  if (o.kristall && nr === 5) kristalle(h, o.kristall[0], o.kristall[1], o.kristall[2], o.seed, { n: 4 });
  h.form(glied([[o.gras[0], 5, 2], [o.gras[1], 5, 2]]), { f: [0.2, 0.24, 0.12], rund: 1.6, ao: 0.3, aoR: 3 });
  fussgras(h, o.gras[0], o.gras[1], Math.round((o.gras[1] - o.gras[0]) / 3), o.seed);
}
