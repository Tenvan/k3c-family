// Licht der Effekte: Schein, Funkenzüge, Glanzsterne. Alles liegt in der Glut-Ebene, das Spiel addiert sie auf die Szene.
import { glatt, glutbild, hex, klemme, mix, mix3, strich, type Bild, type Ebenen, type RGB } from '../../core';
import type { P2 } from './common';

export const WEISS: RGB = [1, 0.96, 0.84], GOLD = hex('#ffc65a'), GLUTROT = hex('#e8501c'), KOHLE = hex('#7a1f0c');

/** Farbe eines verglühenden Funkens: 0 weiß, dann Gold, Orange, 1 fast erloschen. */
export function glutfarbe(t: number): RGB {
  const u = klemme(t) * 3;
  if (u < 1) return mix3(WEISS, GOLD, u);
  return u < 2 ? mix3(GOLD, GLUTROT, u - 1) : mix3(GLUTROT, KOHLE, u - 2);
}

/** Punkt eines Lichtzugs mit halber Breite. */
export type Zugpunkt = [number, number, number];

export class Licht {
  private readonly b: Bild;

  constructor(private readonly e: Ebenen, private readonly f: number) {
    this.b = glutbild(e);
  }

  private plus(x: number, y: number, c: RGB, k: number): void {
    if (x < 0 || y < 0 || x >= this.b.w || y >= this.b.h) return;
    const i = (y * this.b.w + x) * 4;
    for (let q = 0; q < 3; q++) this.b.d[i + q] += c[q] * k;
  }

  /** Weicher Schein, zum Rand auf 0; `platt` staucht ihn in der Höhe, `form` verändert ihn je Richtung und Abstand. */
  schein([X, Y]: P2, r: number, c: RGB, k: number, hart = 2.2, platt = 1, form: (dx: number, dy: number, d: number) => number = () => 1): this {
    const cx = this.e.fx + X * this.f, cy = this.e.fy + Y * this.f, R = r * this.f;
    for (let y = Math.floor(cy - R * platt); y <= cy + R * platt; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / (R * platt), d = Math.hypot(dx, dy);
      if (d < 1) this.plus(x, y, c, k * (1 - d) ** hart * form(dx, dy, d));
    }
    return this;
  }

  /** Lichtzug durch Punkte, jede Stelle zählt nur einmal; `farbe(t, rand)` = Farbe und Stärke, rand 0 Mitte, 1 Kante. */
  zug(p: Zugpunkt[], farbe: (t: number, rand: number) => [RGB, number]): this {
    const q = p.map(([x, y, b]): Zugpunkt => [this.e.fx + x * this.f, this.e.fy + y * this.f, Math.max(0.4, b * this.f)]), n = q.length - 1, m = Math.max(...q.map((v) => v[2])) + 1.5;
    const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    for (let y = Math.floor(Math.min(...ys) - m); y < Math.max(...ys) + m; y++) for (let x = Math.floor(Math.min(...xs) - m); x < Math.max(...xs) + m; x++) {
      const [a, t, rand] = treffer(x + 0.5, y + 0.5, q, n);
      if (a <= 0) continue;
      const [c, k] = farbe(t, rand);
      this.plus(x, y, c, k * a);
    }
    return this;
  }

  /** Glanzstern aus zwei langen und zwei kurzen Strahlen mit weichem Hof. */
  stern([x, y]: P2, r: number, k: number, w = 0, hof: RGB = GOLD): this {
    if (k < 0.01) return this;
    this.schein([x, y], r * 0.9, hof, 0.45 * k);
    for (const [d, l] of [[0, 1], [Math.PI / 2, 1.3], [Math.PI / 4, 0.45], [-Math.PI / 4, 0.45]]) {
      const u = Math.cos(w + d) * r * l, v = Math.sin(w + d) * r * l;
      this.zug([[x - u, y - v, 0.05], [x, y, r * 0.08], [x + u, y + v, 0.05]], (t, rand) => [mix3(WEISS, hof, Math.abs(t - 0.5) * 1.6), k * (1 - 0.6 * rand)]);
    }
    return this;
  }

  /** Leuchtender Borstenstrich. */
  strich([x, y]: P2, w: number, [l, b]: P2, c: RGB, k: number, seed: number): this {
    if (k > 0.01) strich(this.b, this.e.fx + x * this.f, this.e.fy + y * this.f, w, Math.max(0.9, l * this.f), Math.max(0.6, b * this.f), c, k, seed, { form: 0, var: 0.2, trocken: 0.6, plus: true });
    return this;
  }
}

/** Deckung, Lage 0..1 und Randnähe eines Punkts auf dem Zug. */
function treffer(x: number, y: number, q: Zugpunkt[], n: number): [number, number, number] {
  let o: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const [ax, ay, aw] = q[i], [bx, by, bw] = q[i + 1], dx = bx - ax, dy = by - ay, t = klemme(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-6));
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy), b = mix(aw, bw, t), a = klemme(b - d + 0.5) * Math.min(1, b * 1.5);
    if (a > o[0]) o = [a, (i + t) / n, d / (b + 0.5)];
  }
  return o;
}

/** Auf- und Abblenden: 0 → 1 bis `an`, ab `ab` zurück auf 0 bei 1. */
export const huelle = (t: number, an: number, ab: number) => glatt(0, an, t) * (1 - glatt(ab, 1, t));
