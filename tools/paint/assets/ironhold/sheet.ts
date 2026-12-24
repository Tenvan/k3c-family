// Formenblatt des Eisenstollens: wie `core/body.ts`, dazu merkt es sich je Punkt seine Form (Striche halten an ihrer Kante an) und läuft
// als Ring in x ohne Naht um. Koordinaten sind Punkte des Vorbilds, `S` = Bildpunkte je Punkt.
import { klemme, weichmaske, type Form, type Maske, type RGB } from '../../core';

export type P2 = [number, number];
type Zahl = (x: number, y: number) => number;
const UNTER = 4;

/** Schnittpunkte einer Bildzeile mit dem Umriss, von links nach rechts, mit Laufrichtung. */
function schnittstellen(q: P2[], Y: number): P2[] {
  const s: P2[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    if (a[1] <= Y !== b[1] <= Y) s.push([a[0] + ((b[0] - a[0]) * (Y - a[1])) / (b[1] - a[1]), a[1] < b[1] ? 1 : -1]);
  }
  return s.sort((a, b) => a[0] - b[0]);
}

/** Füllt eine Unterzeile der Maske zwischen den Schnittpunkten (Windungsregel). */
function unterzeile(m: Maske, y: number, s: P2[]): void {
  let windung = 0;
  for (let i = 0; i < s.length - 1; i++) {
    windung += s[i][1];
    if (!windung) continue;
    const a = s[i][0] - m.x0, b = s[i + 1][0] - m.x0;
    for (let x = Math.max(0, Math.floor(a)); x < Math.min(m.w, Math.ceil(b)); x++) m.d[y * m.w + x] += Math.max(0, Math.min(b, x + 1) - Math.max(a, x)) / UNTER;
  }
}

/** Neigung der Wölbung am Punkt j in Richtung s (1 = x, Zeilenlänge = y): grobe Rundung plus Kante. */
function steigung(m: Maske, R: number, flach: number): (j: number, s: number) => number {
  const fein = Math.max(1, R * 0.32), B = weichmaske(m, R), C = weichmaske(m, fein), k1 = R * 0.875 * flach, k2 = fein * 0.625 * flach;
  return (j, s) => (B[j - s] - B[j + s]) * k1 + (C[j - s] - C[j + s]) * k2;
}

const farbig = (f: Form['f']) => (typeof f === 'function' ? f : () => f);
const zahl = (v: number | Zahl | undefined, sonst: number): Zahl => (typeof v === 'function' ? v : () => v ?? sonst);

export interface Rahmen { w: number; h: number; x?: number; y?: number; S?: number; ring?: boolean }

export class Blech {
  readonly w: number;
  readonly h: number;
  readonly S: number;
  readonly ox: number;
  readonly oy: number;
  readonly ring: boolean;
  readonly alb: Float32Array;
  readonly a: Float32Array;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
  readonly lk: Float32Array;
  readonly dir: Float32Array;
  readonly gl: Float32Array;
  readonly id: Uint32Array;
  private letzte: Maske | null = null;
  private n = 0;

  /** w × h Punkte ab der linken oberen Ecke (x, y). */
  constructor(o: Rahmen) {
    this.S = o.S ?? 1;
    [this.w, this.h, this.ox, this.oy] = [Math.ceil(o.w * this.S), Math.ceil(o.h * this.S), o.x ?? 0, o.y ?? 0];
    this.ring = o.ring ?? false;
    const n = this.w * this.h, feld = () => new Float32Array(n);
    [this.a, this.nx, this.ny, this.dir, this.gl, this.lk] = [feld(), feld(), feld(), feld(), feld(), feld().fill(1)];
    this.alb = new Float32Array(n * 3);
    this.id = new Uint32Array(n);
  }

  /** Bildpunkt einer Spalte; auf dem Ring läuft sie um, sonst -1 außerhalb. */
  spalte(x: number): number {
    if (this.ring) return ((x % this.w) + this.w) % this.w;
    return x >= 0 && x < this.w ? x : -1;
  }

  /** Umriss als Maske; auf dem Ring darf sie über die Seiten hinausragen. */
  private maske(p: P2[], rand: number): Maske | null {
    const q = p.map(([x, y]): P2 => [(x - this.ox) * this.S, (y - this.oy) * this.S]), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    let x0 = Math.floor(Math.min(...xs) - rand), x1 = Math.ceil(Math.max(...xs) + rand);
    if (!this.ring) [x0, x1] = [Math.max(-1, x0), Math.min(this.w + 1, x1)];
    const y0 = Math.max(-1, Math.floor(Math.min(...ys) - rand)), y1 = Math.min(this.h + 1, Math.ceil(Math.max(...ys) + rand)), w = x1 - x0, h = y1 - y0;
    if (w < 3 || h < 3) return null;
    const m: Maske = { x0, y0, w, h, d: new Float32Array(w * h) };
    for (let y = 0; y < h; y++) for (let u = 0; u < UNTER; u++) unterzeile(m, y, schnittstellen(q, y + y0 + (u + 0.5) / UNTER));
    for (let i = 0; i < m.d.length; i++) if (m.d[i] > 1) m.d[i] = 1;
    return m;
  }

  /** Ruft `f` je Punkt der Maske, der auf dem Blatt liegt: Stelle der Maske, Stelle des Blatts, Spalte und Zeile der Maske. */
  private jeder(m: Maske, f: (j: number, i: number, x: number, y: number) => void): void {
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const X = this.spalte(x + m.x0);
      if (X >= 0) f(y * m.w + x, (y + m.y0) * this.w + X, x, y);
    }
  }

  /** Schatten der neuen Form auf das, was schon da ist. */
  private umschatte(m: Maske, k: number, r: number): void {
    const b = weichmaske(m, r);
    this.jeder(m, (j, i) => {
      if (b[j] < 0.01 || this.a[i] <= 0) return;
      const f = 1 - k * Math.min(1, b[j] * 1.7) * (1 - m.d[j]);
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] *= f;
      this.lk[i] *= f;
    });
  }

  private lege(i: number, a: number, f: RGB, n: P2, o: Form): void {
    const r = 1 - a;
    for (let c = 0; c < 3; c++) this.alb[i * 3 + c] = f[c] * a + this.alb[i * 3 + c] * r;
    this.nx[i] = n[0] * a + this.nx[i] * r;
    this.ny[i] = n[1] * a + this.ny[i] * r;
    this.lk[i] = (o.lk ?? 1) * a + this.lk[i] * r;
    this.gl[i] = (o.glanz ?? 0) * a + this.gl[i] * r;
    this.a[i] = a + this.a[i] * r;
  }

  form(p: P2[], o: Form): this {
    const S = this.S, R = Math.max(0.6, (o.rund ?? 30) * S), m = this.maske(p, Math.max(R * 1.2, (o.ao === 0 ? 0 : (o.aoR ?? 14)) * S) + 4);
    this.letzte = m;
    if (!m) return this;
    if (o.ao !== 0) this.umschatte(m, o.ao ?? 0.45, (o.aoR ?? 14) * S);
    const steil = steigung(m, R, o.flach ?? 1), farbe = farbig(o.f), win = zahl(o.win, 1.5), deck = o.a ?? 1, nr = ++this.n;
    this.jeder(m, (j, i, x, y) => {
      const a = m.d[j] * deck * (o.nur ? this.a[i] : 1);
      if (a <= 0) return;
      const X = (x + m.x0) / S + this.ox, Y = (y + m.y0) / S + this.oy, nx = steil(j, 1), ny = steil(j, m.w), L = Math.max(1, Math.hypot(nx, ny));
      this.lege(i, a, farbe(X, Y), [nx / L, ny / L], o);
      if (a > 0.5) [this.dir[i], this.id[i]] = [win(X, Y), nr];
    });
    return this;
  }

  /** Setzt auf die letzte Form eine feste Neigung: Facetten von Pfeilern, Steinen und Dächern. */
  neige(nx: number, ny: number, k = 0.5): this {
    const m = this.letzte;
    if (m) this.jeder(m, (j, i) => {
      const a = m.d[j];
      this.nx[i] = klemme(this.nx[i] * (1 - k * a) + nx * a, -1, 1);
      this.ny[i] = klemme(this.ny[i] * (1 - k * a) + ny * a, -1, 1);
    });
    return this;
  }

  /** Vertieftes Feld: Kante nach innen gewölbt, Grund etwas dunkler. */
  mulde(p: P2[], tief: number, r: number, ton: number): this {
    const R = Math.max(1, r * this.S), m = this.maske(p, R * 3 + 3);
    if (!m) return this;
    const B = weichmaske(m, R), q = -R * 2.5 * tief;
    this.jeder(m, (j, i) => {
      if (B[j] < 0.003) return;
      this.nx[i] = klemme(this.nx[i] - ((B[j + 1] - B[j - 1]) / 2) * q, -1, 1);
      this.ny[i] = klemme(this.ny[i] - ((B[j + m.w] - B[j - m.w]) / 2) * q, -1, 1);
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] *= 1 - ton * B[j];
    });
    return this;
  }
}
