// Rinde: runde Äste und Wurzeln aus Borstenstrichen. Welche Kanalwerte ein Strich bekommt, sagt der Aufrufer.
import { klemme, zufall } from '../../core';
import { pm, type Tonbild, type Werte } from './toneImage';

/** Punkt einer Mittellinie mit halber Breite. */
export type Knoten = [number, number, number];
/** Kanalwerte aus Grundton, Wölbung nach rechts (-1..1), Lage oben (0..1) und einer Zufallszahl. */
export type Rindenwert = (ton: number, nx: number, hoch: number, zahl: number) => Werte;

/** Art „stamm“: Grün trägt die Wölbung, Blau das Moos auf der Oberseite. */
export const holz = (moos = 0): Rindenwert => (ton, nx, hoch, zahl) => {
  const gruen = hoch > 0.35 && zahl < moos;
  return [gruen ? ton * 0.8 + 0.05 : ton, pm(nx), gruen ? 0.85 : 0];
};

/** Punkt und Laufrichtung einer Mittellinie an der Stelle t (0..1). */
function stelle(p: Knoten[], t: number): { x: number; y: number; w: number; win: number } {
  const lage = klemme(t, 0, 0.999) * (p.length - 1), i = Math.floor(lage), k = lage - i, [a, b] = [p[i], p[i + 1]];
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, w: a[2] + (b[2] - a[2]) * k, win: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/** Rohr mit Rinde: dunkler Grund, darauf Längsstriche; die Oberseite bekommt etwas Himmelslicht. */
export function rohr(b: Tonbild, p: Knoten[], ton: number, seed: number, f: Rindenwert): void {
  const r = zufall(seed), lang = p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  b.zug(p, () => f(ton * 0.75, 0, 0, 1));
  const dick = p.reduce((s, q) => s + q[2], 0) / p.length, n = Math.round(lang * Math.max(1, dick) * 0.55);
  for (let i = 0; i < n; i++) {
    const s = stelle(p, r()), v = r() * 2 - 1, nx = -Math.sin(s.win), ny = Math.cos(s.win), quer = v * s.w * 0.85;
    const hoch = klemme(-ny * v), c = klemme(ton + (r() - 0.5) * 0.16 + hoch * 0.1 - (1 - Math.abs(v)) * 0.03);
    b.strich(s.x + nx * quer, s.y + ny * quer, s.win + (r() - 0.5) * 0.2, Math.min(4 + s.w * 1.6, 13) * (0.6 + r() * 0.8), klemme(s.w * 0.22, 0.5, 2.2),
      f(c, nx * v * 0.95, hoch, r()), 0.7, seed + i, { sperre: true, var: 0.14 });
  }
}
