// Formen als Kurvenzüge: je Form Farbe, Wölbung (Normalen) und Strichrichtung. Licht kommt erst später dazu, im Spiel im Shader.
import { klemme, mix, type RGB } from './color';
import { kasten } from './image';

/** Punkt; dritter Wert 1 = Ecke. */
export type Pt = [number, number, number?];
/** Punkt einer Mittellinie mit halber Breite. */
export type Gl = [number, number, number];
type Linie = [number, number][];

/** Kurve durch Punkte (Catmull-Rom). */
export function kurve(p: Pt[], zu = true, n = 10): Linie {
  const N = p.length, o: Linie = [], hole = (i: number) => (zu ? p[(i + N) % N] : p[klemme(i, 0, N - 1)]);
  for (let i = 0; i < (zu ? N : N - 1); i++) {
    const a = hole(i - 1), b = hole(i), c = hole(i + 1), d = hole(i + 2), l = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const tangente = (q: Pt, r: Pt, ecke?: number): [number, number] => {
      if (ecke) return [0, 0];
      const m = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      return [((r[0] - q[0]) / m) * l, ((r[1] - q[1]) / m) * l];
    };
    const t0 = tangente(a, c, b[2]), t1 = tangente(b, d, c[2]);
    for (let k = 0; k < n; k++) {
      const t = k / n, u = t * t, v = u * t, h0 = 2 * v - 3 * u + 1, h1 = v - 2 * u + t, h2 = 3 * u - 2 * v, h3 = v - u;
      o.push([h0 * b[0] + h1 * t0[0] + h2 * c[0] + h3 * t1[0], h0 * b[1] + h1 * t0[1] + h2 * c[1] + h3 * t1[1]]);
    }
  }
  if (!zu) o.push([p[N - 1][0], p[N - 1][1]]);
  return o;
}

/** Glied: Mittellinie mit halben Breiten, ergibt eine weiche Kontur mit runden Enden. */
export function glied(p: Gl[], n = 8): Linie {
  const m = kurve(p.map(([x, y]) => [x, y] as Pt), false, n), w: number[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n;
    w.push(mix(p[i][2], p[i + 1][2], t * t * (3 - 2 * t)));
  }
  w.push(p[p.length - 1][2]);
  const l: Linie = [], r: Linie = [];
  for (let i = 0; i < m.length; i++) {
    const a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / q, ny = (b[0] - a[0]) / q;
    l.push([m[i][0] + nx * w[i], m[i][1] + ny * w[i]]);
    r.push([m[i][0] - nx * w[i], m[i][1] - ny * w[i]]);
  }
  const kappe = (i: number, j: number, s: number): Linie => {
    const c = m[i], q = m[j], a = Math.atan2(c[1] - q[1], c[0] - q[0]), o: Linie = [];
    for (let k = 1; k < 8; k++) {
      const v = a + s * (Math.PI / 2 - (Math.PI * k) / 8);
      o.push([c[0] + Math.cos(v) * w[i], c[1] + Math.sin(v) * w[i]]);
    }
    return o;
  };
  return [...l, ...kappe(m.length - 1, m.length - 2, 1), ...r.reverse(), ...kappe(0, 1, 1)];
}

export interface Maske { x0: number; y0: number; w: number; h: number; d: Float32Array }

/** Weichzeichner einer Maske, außerhalb leer. */
export function weichmaske(m: Maske, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius)), { w, h } = m;
  let a: Float32Array = m.d.slice(), b: Float32Array = new Float32Array(a.length);
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) kasten(a, b, r, [w, 1], y * w, 'leer');
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) kasten(a, b, r, [h, w], x, 'leer');
    [a, b] = [b, a];
  }
  return a;
}

/** Wert einer Maske an der Blattstelle (X, Y), außerhalb 0. */
const deckung = (m: Maske, X: number, Y: number) => {
  const x = X - m.x0, y = Y - m.y0;
  return x >= 0 && y >= 0 && x < m.w && y < m.h ? m.d[y * m.w + x] : 0;
};

/** Schnittpunkte einer Bildzeile mit dem Umriss, von links nach rechts, mit Laufrichtung. */
function schnitte(q: number[][], Y: number): Linie {
  const s: Linie = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    if (a[1] <= Y === b[1] <= Y) continue;
    s.push([a[0] + ((b[0] - a[0]) * (Y - a[1])) / (b[1] - a[1]), a[1] < b[1] ? 1 : -1]);
  }
  return s.sort((a, b) => a[0] - b[0]);
}

/** Lässt von `m` nur stehen, was auf `l` liegt. */
function beschneide(m: Maske, l: Maske): void {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) m.d[y * m.w + x] *= deckung(l, x + m.x0, y + m.y0);
}

/** Neigung der Wölbung einer Maske am Punkt j in Richtung s (1 = x, Zeilenlänge = y): grobe Rundung plus Kante. */
function steigung(m: Maske, R: number, flach: number): (j: number, s: number) => number {
  const fein = Math.max(1, R * 0.32), B = weichmaske(m, R), C = weichmaske(m, fein), k1 = R * 0.875 * flach, k2 = fein * 0.625 * flach;
  return (j, s) => (B[j - s] - B[j + s]) * k1 + (C[j - s] - C[j + s]) * k2;
}

/** Fester Wert oder Funktion der Lage, einheitlich als Funktion. */
const fest = <T extends RGB | number>(v: T | ((x: number, y: number) => T)) => (typeof v === 'function' ? v : () => v);

const UNTER = 4;

/** Füllt eine Unterzeile der Maske zwischen den Schnittpunkten (Windungsregel). */
function zeile(m: Maske, y: number, s: Linie): void {
  let windung = 0;
  for (let i = 0; i < s.length - 1; i++) {
    windung += s[i][1];
    if (!windung) continue;
    const a = s[i][0] - m.x0, b = s[i + 1][0] - m.x0;
    for (let x = Math.max(0, Math.floor(a)); x < Math.min(m.w, Math.ceil(b)); x++) m.d[y * m.w + x] += Math.max(0, Math.min(b, x + 1) - Math.max(a, x)) / UNTER;
  }
}

/** f Farbe, rund Wölbungsradius, win Strichrichtung, lk Lichtanteil, ao Schatten auf Darunterliegendes, nur = nur auf Vorhandenem, schnitt = nur auf der letzten Form. */
export interface Form {
  f: RGB | ((x: number, y: number) => RGB); rund?: number; win?: number | ((x: number, y: number) => number); lk?: number;
  ao?: number; aoR?: number; a?: number; nur?: boolean; flach?: number; schnitt?: boolean; glanz?: number;
}

/** Blatt mit Farbe, Deckkraft, Normalen, Lichtanteil, Strichrichtung und Glanz je Punkt. */
export class Blatt {
  readonly w: number;
  readonly h: number;
  readonly alb: Float32Array;
  readonly a: Float32Array;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
  readonly lk: Float32Array;
  readonly dir: Float32Array;
  readonly gl: Float32Array;
  letzte: Maske | null = null;

  /** bu × hu Einheiten, S Punkte je Einheit, (ox, oy) linke obere Ecke in Einheiten. */
  constructor(bu: number, hu: number, readonly S: number, readonly ox: number, readonly oy: number) {
    this.w = Math.ceil(bu * S);
    this.h = Math.ceil(hu * S);
    const n = this.w * this.h, feld = () => new Float32Array(n);
    this.alb = new Float32Array(n * 3);
    [this.a, this.nx, this.ny, this.dir, this.gl] = [feld(), feld(), feld(), feld(), feld()];
    this.lk = feld().fill(1);
  }

  maske(p: Linie, rand: number): Maske {
    const q = p.map(([x, y]) => [(x - this.ox) * this.S, (y - this.oy) * this.S]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of q) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    x0 = Math.max(0, Math.floor(x0 - rand));
    y0 = Math.max(0, Math.floor(y0 - rand));
    const w = Math.max(1, Math.min(this.w, Math.ceil(x1 + rand)) - x0), h = Math.max(1, Math.min(this.h, Math.ceil(y1 + rand)) - y0);
    const m: Maske = { x0, y0, w, h, d: new Float32Array(w * h) };
    for (let y = 0; y < h; y++) for (let u = 0; u < UNTER; u++) zeile(m, y, schnitte(q, y + y0 + (u + 0.5) / UNTER));
    for (let i = 0; i < m.d.length; i++) if (m.d[i] > 1) m.d[i] = 1;
    return m;
  }

  /** Schatten der neuen Form auf das, was schon da ist. */
  private umschatte(m: Maske, k: number, r: number): void {
    const b = weichmaske(m, r);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const v = b[y * m.w + x], i = (y + m.y0) * this.w + x + m.x0;
      if (v < 0.01 || this.a[i] <= 0) continue;
      const f = 1 - k * Math.min(1, v * 1.7) * (1 - m.d[y * m.w + x]);
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] *= f;
      this.lk[i] *= f;
    }
  }

  private lege(i: number, a: number, f: RGB, [nx, ny]: [number, number], o: Form): void {
    const r = 1 - a;
    for (let c = 0; c < 3; c++) this.alb[i * 3 + c] = f[c] * a + this.alb[i * 3 + c] * r;
    this.nx[i] = nx * a + this.nx[i] * r;
    this.ny[i] = ny * a + this.ny[i] * r;
    this.lk[i] = (o.lk ?? 1) * a + this.lk[i] * r;
    this.gl[i] = (o.glanz ?? 0) * a + this.gl[i] * r;
    this.a[i] = a + this.a[i] * r;
  }

  form(p: Linie, o: Form): this {
    const S = this.S, R = (o.rund ?? 30) * S, m = this.maske(p, R * 1.2 + 4), { w, h, d } = m;
    if (o.schnitt && this.letzte) beschneide(m, this.letzte);
    if (o.ao !== 0) this.umschatte(m, o.ao ?? 0.45, (o.aoR ?? 14) * S);
    const steil = steigung(m, R, o.flach ?? 1), farbe = fest(o.f), win = fest(o.win ?? 1.5), deck = o.a ?? 1;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const j = y * w + x, i = (y + m.y0) * this.w + x + m.x0, a = d[j] * deck * (o.nur ? this.a[i] : 1);
      if (a <= 0) continue;
      const X = (x + m.x0) / S + this.ox, Y = (y + m.y0) / S + this.oy, nx = steil(j, 1), ny = steil(j, w), L = Math.max(1, Math.hypot(nx, ny));
      this.lege(i, a, farbe(X, Y), [nx / L, ny / L], o);
      if (a > 0.5) this.dir[i] = win(X, Y);
    }
    this.letzte = m;
    return this;
  }

  /** Wölbung (k > 0) oder Mulde (k < 0) auf der letzten Form: Muskel, Falte. */
  wulst(p: Linie, k: number, r: number, ton = 0): this {
    const R = Math.max(1, r * this.S), m = this.maske(p, R * 3 + 3), B = weichmaske(m, R), q = R * 2.5 * k, l = this.letzte;
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const j = y * m.w + x, i = (y + m.y0) * this.w + x + m.x0, a = l ? deckung(l, x + m.x0, y + m.y0) : 1;
      if (B[j] < 0.003 || a <= 0) continue;
      this.nx[i] = klemme(this.nx[i] - ((B[j + 1] - B[j - 1]) / 2) * q * a, -1, 1);
      this.ny[i] = klemme(this.ny[i] - ((B[j + m.w] - B[j - m.w]) / 2) * q * a, -1, 1);
      for (let c = 0; c < 3 && ton; c++) this.alb[i * 3 + c] *= 1 + ton * B[j] * a;
    }
    return this;
  }

  /** Feiner Strich (Haar, Riemen, Saum); die letzte Form bleibt die letzte. */
  strich(p: Gl[], f: RGB, o: Partial<Form> = {}): this {
    const l = this.letzte, ende = p[p.length - 1], breit = Math.max(...p.map((q) => q[2]));
    this.form(glied(p, 6), { f, rund: Math.max(2, breit * 0.8), ao: 0, win: Math.atan2(ende[1] - p[0][1], ende[0] - p[0][0]), ...o });
    this.letzte = l;
    return this;
  }
}
