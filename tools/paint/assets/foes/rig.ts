// Gelenke und Achsenkreuze aller Gegner. Ursprung = Fußpunkt, y nach unten, Blick nach rechts.
// Winkel in Grad: 0 = hängt nach unten, 90 = nach vorn, 180 = hoch.
import { mix, type Gl, type Pt } from '../../core';

export type P2 = [number, number];
export type Abb = (x: number, y: number) => P2;

const GRAD = Math.PI / 180;
export const TAU = Math.PI * 2;

/** Achsenkreuz: Ursprung und Drehung im Uhrzeigersinn (Grad). */
export function kreuz([ox, oy]: P2, w: number): Abb {
  const c = Math.cos(w * GRAD), s = Math.sin(w * GRAD);
  return (x, y) => [ox + x * c - y * s, oy + x * s + y * c];
}
/** Strecke der Länge l in Richtung w. */
export const richtung = (w: number, l: number): P2 => [Math.sin(w * GRAD) * l, Math.cos(w * GRAD) * l];
export const plus = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
export const zwischen = (a: P2, b: P2, t: number): P2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** Winkel der Strecke a → b im Bogenmaß, für Strichrichtungen. */
export const strecke = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** Dieselbe Richtung in Grad wie bei `richtung`. */
export const lot = (a: P2, b: P2) => 90 - strecke(a, b) / GRAD;
/** Punkte einer Kurve bzw. eines Glieds durch eine Abbildung führen. */
export const F = (p: Pt[], m: Abb): Pt[] => p.map(([x, y, e]) => [...m(x, y), e] as Pt);
export const G = (p: Gl[], m: Abb): Gl[] => p.map(([x, y, w]) => [...m(x, y), w] as Gl);
/** Punkt neben der Strecke a → b: Anteil t entlang, v quer dazu. */
export function neben(a: P2, b: P2, t: number, v: number): P2 {
  const p = zwischen(a, b, t), w = strecke(a, b) + Math.PI / 2;
  return [p[0] + Math.cos(w) * v, p[1] + Math.sin(w) * v];
}

/** Mittelgelenk zwischen a und b; seite +1 knickt nach vorn (Knie), -1 nach hinten (Ellbogen). Zu weit: beide Glieder strecken sich. */
export function knick(a: P2, b: P2, [l1, l2]: P2, seite: number): P2 {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), D = Math.min(d, (l1 + l2) * 0.998);
  const u = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * seite, k = u / D;
  return [a[0] + dx * k + (dy / d) * h, a[1] + dy * k - (dx / d) * h];
}
