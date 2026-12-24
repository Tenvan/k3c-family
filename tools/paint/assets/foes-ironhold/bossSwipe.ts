// Glühender Wischer der Bosse: Wo Faust oder Hammer durch die Luft fährt, steht für ein, zwei Bilder ein Bogen aus Glut, am Rand schon Rauch.
import { fbm, glatt, hex, klemme, mix, type Ebenen } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { glutfarbe } from './bossSheet';

const RUSS = hex('#2b1c1c');
const N = 560;

/** `bahn(q)` = innerer und äußerer Punkt der Bahn, q = Bilder zurück; der Bogen reicht von `ab` bis `bis` Bilder zurück und wird zum Ende hin schwächer. */
export interface Glutbogen { bahn: (q: number) => [P2, P2]; ab?: number; bis: number; k: number }
interface Stelle { alt: number; t: number; q: number }

/** Jüngste Lage des Bogens über jedem Bildpunkt: Alter 0..1, Lage quer zur Bahn 0..1. */
function decke(e: Ebenen, f: number, o: Glutbogen): Map<number, Stelle> {
  const { w, h } = e.farbe, z = new Map<number, Stelle>(), ab = o.ab ?? 0;
  // Aus fünf Lagen gemittelt: Der Bogen läuft auch dort rund, wo zwei Stützbilder zusammenstoßen
  const glattbahn = (q: number): [P2, P2] => {
    const l = [-0.24, -0.12, 0, 0.12, 0.24].map((d) => o.bahn(Math.max(0, q + d))), m = (n: 0 | 1, c: 0 | 1) => l.reduce((s, p) => s + p[n][c] / l.length, 0);
    return [[m(0, 0), m(0, 1)], [m(1, 0), m(1, 1)]];
  };
  for (let i = 0; i < N; i++) {
    const q = mix(o.bis, ab, i / (N - 1)), [a, b] = glattbahn(q), breit = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * f * 1.6);
    for (let j = 0; j <= breit; j++) {
      const t = j / breit, x = Math.floor(e.fx + mix(a[0], b[0], t) * f), y = Math.floor(e.fy + mix(a[1], b[1], t) * f);
      if (x >= 0 && y >= 0 && x < w && y < h) z.set(y * w + x, { alt: 1 - i / (N - 1), t, q });
    }
  }
  return z;
}

export function glutwischer(l: Glut, o: Glutbogen): void {
  const { e, f } = l, { glut } = e, ab = o.ab ?? 0;
  if (o.k <= 0 || !glut) return;
  for (const [stelle, { alt, t, q }] of decke(e, f, o)) {
    // Borstenspuren längs der Bahn, das Ende franst aus
    const spur = fbm(t * 11 + 5, q * 1.3 + 5, 3, 23), rand = glatt(0, 0.2, t) * glatt(1, 0.86, t), vorn = glatt(0, ab > 0.5 ? 0.4 : 0.13, alt), d = o.k * rand * vorn * klemme(1.25 - alt * 0.95 - (0.62 - spur) * (0.7 + alt * 1.4));
    if (d <= 0.01) continue;
    const heiss = klemme(1 - Math.abs(t - 0.55) * 1.5) * (1 - 0.6 * alt), a = d * 0.62, c = glutfarbe(klemme(0.3 + 0.52 * heiss)), g = d * glatt(0.12, 0.6, heiss), i = stelle * 4;
    for (let n = 0; n < 4; n++) {
      e.farbe.d[i + n] = (n < 3 ? mix(RUSS[n], c[n] * 0.45, g) : 1) * a + e.farbe.d[i + n] * (1 - a);
      if (e.normal) e.normal.d[i + n] = [0.5, 0.36, 0.3, 1][n] * a + e.normal.d[i + n] * (1 - a);
      if (n < 3) glut.d[i + n] = glut.d[i + n] * (1 - a) + c[n] * g * 0.95;
    }
  }
}
