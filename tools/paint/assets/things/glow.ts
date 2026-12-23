// Selbstleuchtendes: malt in das Glutbild eines Stücks, in Einheiten ab Fußpunkt. Das Spiel addiert es auf das beleuchtete Bild.
import { glatt, glutbild, hash2, hex, klemme, mix, strich, type Bild, type Ebenen, type RGB, type Strichart } from '../../core';
import type { P2 } from './common';

/** Punkt eines Lichtzugs mit halber Breite. */
export type Zugpunkt = [number, number, number];

export const GLUT_GOLD: RGB = [1, 0.72, 0.28], GLUT_WEISS: RGB = [1, 0.95, 0.8], FEUER = [hex('#e8501c'), hex('#ff8b2a'), hex('#ffc648'), hex('#fff0b4')];

/** Kleinste Entfernung eines Punkts vom Teilstück p–q: Lage 0..1, Abstand und halbe Breite dort. */
function naehe(x: number, y: number, p: Zugpunkt, q: Zugpunkt): [number, number, number] {
  const dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1e-6, t = klemme(((x - p[0]) * dx + (y - p[1]) * dy) / L);
  return [t, Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy), mix(p[2], q[2], t)];
}

export class Glut {
  readonly bild: Bild;

  /** `f` = Bildpunkte je Einheit. */
  constructor(private readonly e: Ebenen, readonly f = 1) {
    this.bild = glutbild(e);
  }

  private px(x: number, y: number): P2 {
    return [this.e.fx + x * this.f, this.e.fy + y * this.f];
  }

  private plus(x: number, y: number, c: RGB, a: number): void {
    const b = this.bild;
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
    const i = (y * b.w + x) * 4;
    for (let k = 0; k < 3; k++) b.d[i + k] += c[k] * a;
  }

  /** Weicher Schein, zum Rand hin auf 0; `platt` staucht ihn senkrecht. */
  schein(x: number, y: number, r: number, c: RGB, k: number, hart = 2.2, platt = 1): this {
    const [cx, cy] = this.px(x, y), q = r * this.f;
    for (let j = Math.floor(cy - q * platt); j <= cy + q * platt; j++) for (let i = Math.floor(cx - q); i <= cx + q; i++) {
      const d = Math.hypot(i + 0.5 - cx, (j + 0.5 - cy) / platt) / q;
      if (d < 1) this.plus(i, j, c, k * (1 - d) ** hart);
    }
    return this;
  }

  /** Leuchtender Zug mit wechselnder Breite; Überlappungen zählen nur einmal. `c(t, rand)` = Farbe und Stärke, rand 0 Mitte, 1 Kante. */
  zug(p: Zugpunkt[], c: (t: number, rand: number) => [RGB, number]): this {
    const q = p.map(([x, y, b]): Zugpunkt => [...this.px(x, y), Math.max(0.35, b * this.f)]), m = Math.max(...q.map((v) => v[2])) + 1.5, n = q.length - 1;
    const x0 = Math.floor(Math.min(...q.map((v) => v[0])) - m), x1 = Math.ceil(Math.max(...q.map((v) => v[0])) + m);
    const y0 = Math.floor(Math.min(...q.map((v) => v[1])) - m), y1 = Math.ceil(Math.max(...q.map((v) => v[1])) + m);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      let a = 0, lage = 0, rand = 0;
      for (let i = 0; i < n; i++) {
        const [t, d, b] = naehe(x + 0.5, y + 0.5, q[i], q[i + 1]), v = klemme(b - d + 0.5) * Math.min(1, b * 1.6);
        if (v > a) [a, lage, rand] = [v, (i + t) / n, d / (b + 0.5)];
      }
      if (a <= 0) continue;
      const [f, k] = c(lage, rand);
      this.plus(x, y, f, k * a);
    }
    return this;
  }

  /** Eigenlicht: die Farbe des Bilds leuchtet mit Stärke k in der Tönung c nach, damit Gold auch nachts Gold bleibt. */
  eigen(k: number | ((x: number, y: number) => number), c: RGB = [1, 0.86, 0.6]): this {
    const q = this.e.farbe, b = this.bild, staerke = typeof k === 'function' ? k : () => k;
    for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < q.w; x++, i += 4) {
      if (q.d[i + 3] <= 0) continue;
      const v = staerke((x + 0.5 - this.e.fx) / this.f, (y + 0.5 - this.e.fy) / this.f);
      for (let n = 0; n < 3 && v > 0; n++) b.d[i + n] += q.d[i + n] * c[n] * v;
    }
    return this;
  }

  /** Eigenlicht nur auf Goldfarbenem im Umkreis r um (x, y), damit kein Rand der Fläche zu sehen ist. */
  eigenGold(x: number, y: number, r: number, k: number): this {
    const q = this.e.farbe;
    return this.eigen((u, v) => {
      const i = (Math.floor(this.e.fy + v * this.f) * q.w + Math.floor(this.e.fx + u * this.f)) * 4, a = q.d[i + 3] || 1;
      return k * glatt(0.22, 0.42, (q.d[i] - q.d[i + 2]) / a) * glatt(0.4, 0.6, q.d[i] / a) * glatt(r, r * 0.7, Math.hypot(u - x, v - y));
    }, [1, 0.88, 0.56]);
  }

  /** Glanzstern: zwei lange, zwei kurze Strahlen und ein heller Kern. */
  stern(x: number, y: number, r: number, k: number, c: RGB = GLUT_WEISS, w = 0): this {
    if (k <= 0.01) return this;
    this.schein(x, y, r * 0.9, GLUT_GOLD, 0.4 * k);
    for (const [d, l] of [[0, 1], [Math.PI / 2, 1.25], [Math.PI / 4, 0.42], [-Math.PI / 4, 0.42]]) {
      const u = Math.cos(w + d) * r * l, v = Math.sin(w + d) * r * l;
      this.zug([[x - u, y - v, 0.05], [x, y, r * 0.075], [x + u, y + v, 0.05]], (_t, rand) => [c, k * (1 - 0.6 * rand)]);
    }
    return this;
  }

  /** Ein leuchtender Borstenstrich. */
  strich(x: number, y: number, w: number, l: number, b: number, c: RGB, k: number, seed: number, o: Strichart = {}): this {
    const [cx, cy] = this.px(x, y);
    strich(this.bild, cx, cy, w, l * this.f, b * this.f, c, k, seed, { ...o, plus: true });
    return this;
  }

  /** Gemalte Flamme am Punkt (x, y): h hoch, b halb so breit; t = Lage in der Schleife 0..1, `wind` neigt sie. */
  flamme(x: number, y: number, h: number, b: number, t: number, seed: number, wind = 0, k = 1): this {
    const kreis = (n: number, ph: number) => Math.sin(Math.PI * 2 * (t * n + ph)), wa = h / 21;
    FEUER.forEach((f, lauf) => {
      const hoch = 1 - lauf * 0.2, breit = 1 - lauf * 0.19;
      for (let q = 0; q < 7; q++) {
        const j = seed * 50 + lauf * 9 + q, s = (hash2(j, 1) - 0.5) * 2, ph = hash2(j, 3), n = 1 + Math.floor(hash2(j, 2) * 3);
        const hh = h * hoch * (1 - Math.abs(s) * 0.55) * (0.62 + 0.38 * (0.5 + 0.5 * kreis(n, ph)) + 0.1 * kreis(n + 1, ph * 3)), X = x + s * b * breit;
        const weht = (u: number) => (kreis(1, 0.2 + seed * 0.13 - u * 0.35) * 2 + kreis(2, ph - u * 0.4) * 1.5) * u * wa + wind * hh * u * u;
        this.zug([[X, y, b * 0.3 * breit], [X + weht(0.4), y - hh * 0.4, b * 0.27 * breit], [X + weht(0.75), y - hh * 0.75, b * 0.13 * breit], [X + weht(1.1), y - hh, 0.15]],
          (u, rand) => [f, k * (0.26 + 0.1 * lauf) * (1 - 0.5 * u) * (1 - 0.35 * rand)]);
      }
    });
    return this;
  }
}

/** Glocke um `mitte` mit Breite b, für kurze Glanzlichter in einer Schleife der Länge 1 (läuft um). */
export function puls(t: number, mitte: number, b: number): number {
  const d = Math.abs(((((t - mitte) % 1) + 1.5) % 1) - 0.5);
  return Math.exp(-((d / b) ** 2));
}
