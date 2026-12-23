// Fahne am Stab: Tuch mit Schwalbenschwanz, das in Wellen vom Stab läuft. Farbe, Falten und Schwert hängen an der Lage im Tuch.
import { fbm, glatt, hex, klemme, mix3, type Blatt, type Pt, type RGB } from '../../core';
import { bespanne, GOLD, GOLD_D, GOLD_H, holz, SEIL, type P2 } from './common';
import type { Wappen } from './shield';

/** Oberes Eck am Stab (x, y), Länge l, Höhe h, Lage in der Schleife t (0..1). */
export interface Tuch { x: number; y: number; l: number; h: number; t: number; seed?: number }
const TAU = Math.PI * 2;

/** Auslenkung senkrecht und Falte (−1..1) an der Lage u (0 Stab, 1 Ende). */
const welle = (q: Tuch, u: number) => q.h * u * (0.13 * Math.sin(TAU * (u * 0.85 - q.t)) + 0.05 * Math.sin(TAU * (u * 1.9 - q.t * 2 + 0.3)) + 0.1 * u);
const falte = (q: Tuch, u: number) => Math.min(1, 0.35 + u) * (0.72 * Math.cos(TAU * (u * 1.25 - q.t + 0.08)) + 0.3 * Math.cos(TAU * (u * 2.3 - q.t * 2)));
/** Das Tuch zieht sich in den Falten zusammen. */
const weite = (q: Tuch, u: number) => q.l * (u - 0.03 * u * Math.sin(TAU * (u - q.t)));

/** Schwert im Tuch: Lage in Tuchhöhen um die Mitte, Spitze oben. */
function schwert(u: number, v: number): boolean {
  const klinge = Math.abs(u) < 0.075 * Math.min(1, (v + 0.4) / 0.14) && v > -0.4 && v < 0.12, parier = Math.abs(v - 0.14) < 0.045 && Math.abs(u) < 0.22;
  return klinge || parier || (Math.abs(u) < 0.045 && v > 0.12 && v < 0.33) || Math.hypot(u, v - 0.35) < 0.07;
}

/** Farbe an der Lage (u, v) im Tuch, a = Abstand zur Mitte des Zeichens in Tuchhöhen. */
function tuchfarbe(q: Tuch, w: Wappen, u: number, v: number, ende: number): RGB {
  const saum = Math.min(v, 1 - v, (ende - u) * (q.l / q.h)), grund = mix3(w.feld, w.tief, klemme(0.42 - falte(q, u) * 0.55 + (fbm(u * 9, v * 5, 3, 4) - 0.5) * 0.7));
  if (schwert((u - 0.42) * (q.l / q.h), v - 0.5)) return mix3(GOLD, GOLD_H, klemme(0.5 + falte(q, u) * 0.5));
  return mix3(grund, mix3(GOLD, GOLD_D, 0.4), 0.9 * glatt(0.085, 0.06, saum) * glatt(0.012, 0.03, saum));
}

/** Tuch mit Einschnitt am Ende. */
export function fahnentuch(b: Blatt, q: Tuch, w: Wappen): void {
  const n = 22, rand = (v: number): P2[] => Array.from({ length: n + 1 }, (_i, i) => { const u = i / n; return [q.x + weite(q, u), q.y + v * q.h * (1 - 0.05 * u) + welle(q, u)] as P2; });
  const kerbe: P2 = [q.x + weite(q, 0.77), q.y + 0.5 * q.h + welle(q, 0.77)], ende = (v: number) => 1 - 0.23 * (1 - Math.abs(v - 0.5) * 2);
  b.form([...rand(0), kerbe, ...rand(1).reverse()], { f: w.feld, rund: 2.4, ao: 0.4, aoR: 2, win: 0 });
  bespanne(b, (x, y) => {
    const u = klemme((x - q.x) / q.l, 0, 1.1), v = klemme((y - q.y - welle(q, u)) / (q.h * (1 - 0.05 * u))), f = falte(q, u);
    return { f: tuchfarbe(q, w, u, v, ende(v)), n: [klemme(-f * 0.85, -1, 1), klemme(-0.12 - 0.2 * f, -1, 1)], win: 0.25 * Math.cos(TAU * (u - q.t)) + 1.45 };
  });
}

/** Stab mit goldener Spitze und zwei Schnüren am Tuch. */
export function fahnenstab(b: Blatt, x: number, fuss: number, oben: number, dick: number): void {
  b.form([[x - dick, fuss], [x - dick * 0.85, oben], [x + dick * 0.85, oben], [x + dick, fuss]], { f: holz(7, 1.57, hex('#8a6242'), hex('#4c3222'), hex('#b98f60')), rund: dick * 0.9, ao: 0.4, aoR: 1.6, win: 1.57 });
  const s: Pt[] = [[-1.3, 0, 1], [-1.9, -4], [0, -9.4, 1], [1.9, -4], [1.3, 0, 1]], k = dick / 1.3;
  b.form(s.map(([u, v]) => [x + u * k * 1.3, oben + v * k] as P2), { f: (u) => mix3(GOLD, u < x ? GOLD_D : GOLD_H, 0.6), rund: 1.2 * k, ao: 0.4, aoR: 1, glanz: 1 });
  b.strich([[x - dick * 1.5, oben + 0.4, 0.9 * k], [x + dick * 1.5, oben + 0.4, 0.9 * k]], GOLD, { glanz: 1, ao: 0.4, aoR: 1 });
}

/** Schnur, die das Tuch am Stab hält. */
export const schnur = (b: Blatt, x: number, y: number, dick: number) => b.strich([[x - dick * 1.3, y, 0.7], [x + dick * 1.6, y + 0.8, 0.7]], SEIL, { ao: 0.4, aoR: 1 });
