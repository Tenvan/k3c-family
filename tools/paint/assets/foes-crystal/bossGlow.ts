// Widerschein: Der Kern der Bosse beleuchtet die Schliffflächen, die ihm zugewandt sind; der Kristall behält dabei seine eigene Farbe.
import { klemme, type Ebenen, type RGB } from '../../core';
import type { P2 } from '../foes/rig';
import { MAGENTA } from '../foes/tones';

/** Lichtquelle: Ort, Höhe z über der Bildebene, Reichweite, Stärke. */
export interface Schein { ort: P2; z: number; r: number; k: number; f?: RGB }

export function bescheine(e: Ebenen, faktor: number, quellen: Schein[]): void {
  const { farbe, normal, glut } = e;
  if (!normal || !glut) return;
  for (const q of quellen) {
    const f = q.f ?? MAGENTA, cx = e.fx + q.ort[0] * faktor, cy = e.fy + q.ort[1] * faktor, R = q.r * faktor * 3;
    if (q.k < 0.01) continue;
    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(farbe.h, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(farbe.w, cx + R); x++) {
      const i = (y * farbe.w + x) * 4, a = farbe.d[i + 3], dx = (cx - x - 0.5) / faktor, dy = (cy - y - 0.5) / faktor, d2 = dx * dx + dy * dy;
      if (a < 0.02) continue;
      const nx = (normal.d[i] / a) * 2 - 1, ny = (normal.d[i + 1] / a) * 2 - 1, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), v = klemme((nx * dx + ny * dy + nz * q.z) / Math.sqrt(d2 + q.z * q.z)) ** 1.4;
      const k = (q.k * v * klemme((normal.d[i + 2] / a) * 2)) / (1 + d2 / (q.r * q.r)) ** 2;
      for (let c = 0; c < 3 && k > 0.006; c++) glut.d[i + c] += (farbe.d[i + c] * 1.3 + 0.05 * a) * f[c] * k;
    }
  }
}
