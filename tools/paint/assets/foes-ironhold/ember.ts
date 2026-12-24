// Glut des Eisenstollens: Was in Glutfarben gemalt ist, leuchtet von selbst. Dazu Hof, Tropfen und Schollenmuster.
import { Bild, glatt, hex, klemme, mix, rausch, reihe, strich, weich, zufall, type Ebenen, type RGB } from '../../core';
import type { P2 } from '../foes/rig';

const GLUT = ['#22090b', '#5e160e', '#b53410', '#f0701b', '#ffb142', '#ffe8a8'].map(hex);
/** Farbe der Glut: 0 verkohlt, 0,5 orange, 1 weißgelb. */
export const glut = (t: number): RGB => reihe(GLUT, klemme(t));

/** Anteil der Glut, der in der Farbebene bleibt: genug, dass die Lava auch bei hellem Licht deckt. */
const GRUND = 0.4;

/** Wie heiß eine gemalte Farbe ist (0..1). Rost und Kruste liegen unter der Schwelle. */
const hitze = (r: number, b: number) => Math.max(glatt(0.3, 0.52, r - b), glatt(0.88, 0.98, r));

/** Hebt alles Glühende aus der Farbe in die Glut; `k` 0 = erloschen, 1 = heiß. `hof` = Halbmesser des Scheins in Punkten. */
export function entfache(e: Ebenen, k: number, hof = 5, hofK = 0.5): void {
  const f = e.farbe, g = (e.glut ??= new Bild(f.w, f.h)), heiss = new Bild(f.w, f.h);
  for (let i = 0; i < f.d.length; i += 4) {
    const a = f.d[i + 3];
    if (a < 0.02) continue;
    const s = hitze(f.d[i] / a, f.d[i + 2] / a);
    if (s <= 0) continue;
    for (let c = 0; c < 3; c++) {
      heiss.d[i + c] = f.d[i + c] * s * k * 0.86;
      f.d[i + c] *= mix(1, GRUND * (0.35 + 0.65 * k), s);
    }
    if (e.normal) e.normal.d[i + 2] *= 1 - 0.55 * s;
  }
  const h = hof > 0 ? weich(heiss, hof / 2) : null;
  for (let i = 0; i < g.d.length; i++) if (i % 4 < 3) g.d[i] += heiss.d[i] + (h ? h.d[i] * hofK : 0);
}

/** Zellmuster: Abstand zur nächsten Schollengrenze, 0 = im Riss, dazu die Nummer der Scholle. */
export function scholle(x: number, y: number, seed: number): { rand: number; nr: number } {
  const X = Math.floor(x), Y = Math.floor(y);
  let a = 9, b = 9, nr = 0;
  for (let j = Y - 1; j <= Y + 1; j++) for (let i = X - 1; i <= X + 1; i++) {
    const u = i + 0.5 + (rausch(i * 5.3 + 0.5, j * 7.1 + 0.5, seed) - 0.5) * 1.2, v = j + 0.5 + (rausch(i * 3.7 + 0.5, j * 9.3 + 0.5, seed + 4) - 0.5) * 1.2, d = Math.hypot(u - x, v - y);
    if (d < a) {
      b = a;
      a = d;
      nr = rausch(i * 2.9 + 0.5, j * 4.1 + 0.5, seed + 8);
    } else if (d < b) b = d;
  }
  return { rand: b - a, nr };
}

/** Ein glühender Tropfen auf Farbe und Glut. Maße in Einheiten ab Fußpunkt, f = Punkte je Einheit, `t` = Hitze. */
export function tropfen(e: Ebenen, f: number, [X, Y]: P2, win: number, [l, b]: P2, t: number, deck: number, seed: number): void {
  const x = e.fx + X * f, y = e.fy + Y * f, L = Math.max(1, l * f), B = Math.max(0.8, b * f), c = glut(t), dunkel: RGB = [c[0] * GRUND, c[1] * GRUND, c[2] * GRUND];
  strich(e.farbe, x, y, win, L, B, dunkel, deck, seed, { form: 2, var: 0 });
  if (e.normal) strich(e.normal, x, y, win, L, B, [0.5, 0.4, 0.3], deck, seed, { form: 2, var: 0 });
  strich((e.glut ??= new Bild(e.farbe.w, e.farbe.h)), x, y, win, L, B, c, deck * glatt(0.12, 0.5, t), seed, { form: 2, var: 0, plus: true });
}

/** Spritzer aus Lava: Wurfbahnen, kühlen im Flug ab. `s` Sekunden seit dem Aufschlag, `weit` Reichweite und `breit` Breite der Aufschlagstelle in Einheiten, `vor` = Vorliebe nach vorn. */
export interface Spritzer { ort: P2; breit?: number; s: number; weit: number; n: number; vor: number; seed: number }
export function spritzer(e: Ebenen, f: number, o: Spritzer): void {
  if (o.s < 0) return;
  const r = zufall(o.seed), g = o.weit * 7;
  for (let i = 0; i < o.n; i++) {
    const q = r() - 0.5, w = (q * 0.75 + (r() - 0.5) * 0.25 + o.vor) * 2.3, v = o.weit * (1.5 + r() * 1.9), gr = o.weit * (0.024 + 0.05 * r() ** 2), lang = r(), ab = r();
    const vx = Math.sin(w) * v, vy = -Math.cos(w) * v, x = o.ort[0] + q * (o.breit ?? 0) + vx * o.s, y = o.ort[1] + vy * o.s + (g * o.s * o.s) / 2, t = o.s / (0.3 + 0.22 * ab);
    if (t >= 1 || y > -3) continue;
    const vyj = vy + g * o.s;
    tropfen(e, f, [x, y], Math.atan2(vyj, vx), [gr * (1.1 + 0.6 * lang), gr], 0.8 - 0.45 * t, klemme((1 - t) * 4), i);
  }
}
