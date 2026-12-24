// Glühende Risse der Höhlenbosse: dunkle Kerbe im Stein, darin Glut mit wechselnder Breite, und ihr Widerschein auf den Kanten ringsum.
import { fbm, klemme, mix, mix3, zufall, type Bild, type Gl, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';

const KERBE: RGB = [0.05, 0.03, 0.06];

/** Bricht einen groben Zug in Zacken: von haarfein bis klaffend. `w` = größte halbe Breite. */
export function bruch(zug: P2[], w: number, seed: number): Gl[] {
  const r = zufall(seed * 37 + 3);
  let p = zug;
  for (let n = 0; n < 3; n++) {
    const q: P2[] = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], [c, d] = p[i], j = (r() - 0.5) * 0.52;
      q.push([(a + c) / 2 - (d - b) * j, (b + d) / 2 + (c - a) * j], [c, d]);
    }
    p = q;
  }
  return p.map(([x, y], i) => {
    const t = i / (p.length - 1);
    return [x, y, w * (0.1 + Math.sin(Math.PI * klemme(0.05 + 0.93 * t)) ** 0.8 * klemme((fbm(t * 6 + seed, seed, 2, seed) - 0.3) * 2.5) ** 1.5)];
  });
}

/** Kerbe im Stein, gemalt unter der Glut. */
export function kerbe(b: Fellblatt, p: Gl[]): void {
  b.haar(p.map(([x, y, w]) => [x, y, w * 1.6 + 9]), KERBE, KERBE, { deck: 0.6, lk: 0.6, nk: 0.2 });
  b.haar(p.map(([x, y, w]) => [x, y, w * 1.15 + 4]), KERBE, KERBE, { deck: 0.95, lk: 0.5, fein: 0.9 });
}

/** Glut in der Kerbe: außen dunkles Violett, innen Magenta, weiß nur, wo der Spalt klafft. */
export function rissglut(l: Glut, p: Gl[], k: number): void {
  if (k < 0.01) return;
  const breit = Math.max(...p.map((q) => q[2]));
  l.zug(p.map(([x, y, w]) => [x, y, w * 1.25 + 3]), (_t, rand) => [mix3(MAGENTA, VIOLETT, 0.35 + 0.5 * rand), 0.6 * k * (1 - 0.6 * rand)]);
  l.zug(p.map(([x, y, w]) => [x, y, w * 0.62]), (_t, rand) => [mix3(WEISSGLUT, MAGENTA, klemme(0.15 + rand)), 0.62 * k]);
  for (let i = 0; i < p.length; i += 3) l.schein([p[i][0], p[i][1]], breit * 5 + 40, MAGENTA, 0.045 * k * (0.4 + p[i][2] / breit));
}

/** Eine Lichtquelle am Körper: Ort, Reichweite in Einheiten, Stärke. */
export interface Quelle { ort: P2; r: number; k: number; f?: RGB }

/** Widerschein: Flächen, die einer Quelle zugewandt sind, nehmen ihr Licht an; der Stein bleibt dabei Stein. */
export function widerschein(l: Glut, quellen: Quelle[]): void {
  const { farbe, normal, fx, fy } = l.e, glut = l.e.glut as Bild;
  for (const q of quellen) {
    const cx = fx + q.ort[0] * l.f, cy = fy + q.ort[1] * l.f, R = q.r * l.f, f = q.f ?? MAGENTA;
    if (q.k < 0.01) continue;
    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
      const dx = cx - x - 0.5, dy = cy - y - 0.5, d = Math.hypot(dx, dy), i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
      if (d >= R || a < 0.05) continue;
      const nx = normal ? (normal.d[i] / a) * 2 - 1 : 0, ny = normal ? (normal.d[i + 1] / a) * 2 - 1 : 0, zu = klemme(0.3 + (nx * dx + ny * dy) / Math.max(d, 2)), s = q.k * (1 - d / R) ** 1.8 * zu * zu;
      for (let c = 0; c < 3; c++) glut.d[i + c] += s * f[c] * mix(0.12 * a, farbe.d[i + c] * 1.9, 0.8);
    }
  }
}
