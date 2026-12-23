// Grundbausteine: Zufall mit Startwert, Fourier-Faltung, Filter, WAV, Lautheit, Begrenzer.
export const SR = 48000;
export type Stereo = { l: Float32Array; r: Float32Array };
export const stereo = (n: number): Stereo => ({ l: new Float32Array(n), r: new Float32Array(n) });
export const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const db = (x: number) => Math.pow(10, x / 20);
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export class Zufall {
  private s: number;
  constructor(start: number) { this.s = (start * 2654435761) >>> 0 || 1; for (let i = 0; i < 4; i++) this.n(); }
  /** gleichverteilt 0..1 (mulberry32) */
  n(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0; let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  zw(a: number, b: number) { return a + (b - a) * this.n(); }
  gauss() { return Math.sqrt(-2 * Math.log(this.n() + 1e-12)) * Math.cos(2 * Math.PI * this.n()); }
}

const drehtab = new Map<number, [Float64Array, Float64Array]>();
export function fft(re: Float64Array, im: Float64Array, rueck = false) {
  const n = re.length;
  let tab = drehtab.get(n);
  if (!tab) {
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { c[i] = Math.cos((2 * Math.PI * i) / n); s[i] = Math.sin((2 * Math.PI * i) / n); }
    drehtab.set(n, (tab = [c, s]));
  }
  const [C, S] = tab;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  const vz = rueck ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, st = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, t = 0; k < h; k++, t += st) {
      const wr = C[t], wi = vz * S[t], a = i + k, b = a + h;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  if (rueck) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** Faltung zweier Signale (a, b) mit derselben Impulsantwort, blockweise. */
export function falte(a: Float32Array, b: Float32Array | null, ir: Float32Array): [Float32Array, Float32Array] {
  let N = 4096; while (N < ir.length * 2) N <<= 1; N <<= 1;
  const L = N - ir.length;
  const hr = new Float64Array(N), hi = new Float64Array(N); hr.set(ir); fft(hr, hi);
  const oa = new Float32Array(a.length), ob = new Float32Array(b ? a.length : 0);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let p = 0; p < a.length; p += L) {
    re.fill(0); im.fill(0); let leer = true;
    const m = Math.min(L, a.length - p);
    for (let i = 0; i < m; i++) { re[i] = a[p + i]; if (b) im[i] = b[p + i]; if (re[i] !== 0 || im[i] !== 0) leer = false; }
    if (leer) continue;
    fft(re, im);
    for (let i = 0; i < N; i++) { const x = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = x; }
    fft(re, im, true);
    const e = Math.min(N, a.length - p);
    for (let i = 0; i < e; i++) { oa[p + i] += re[i]; if (b) ob[p + i] += im[i]; }
  }
  return [oa, ob];
}

/** Klangkörper als Impulsantwort aus gedämpften Eigenschwingungen: [Frequenz, Güte, Stärke] plus Direktanteil. */
export function koerper(moden: [number, number, number][], direkt: number, dauer: number, z: Zufall): Float32Array {
  const n = Math.round(dauer * SR), ir = new Float32Array(n);
  for (const [f, q, g] of moden) {
    const w = (2 * Math.PI * f) / SR, d = Math.exp((-Math.PI * f) / q / SR), ph = z.zw(-0.5, 0.5);
    const norm = (g * 2 * Math.PI * f) / q / SR; let e = norm;
    for (let i = 0; i < n; i++) { ir[i] += e * Math.sin(w * i + ph); e *= d; }
  }
  for (let i = 0; i < n; i++) ir[i] *= i > n * 0.8 ? 0.5 + 0.5 * Math.cos((Math.PI * (i - n * 0.8)) / (n * 0.2)) : 1;
  ir[0] += direkt;
  return ir;
}

type Art = 'tief' | 'hoch' | 'glocke' | 'regalH' | 'regalT';
export function biquad(x: Float32Array, art: Art, f: number, q = 0.7071, gdb = 0): Float32Array {
  const w = (2 * Math.PI * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, gdb / 40);
  let b0 = 0, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0; const r = 2 * Math.sqrt(A) * al;
  if (art === 'tief') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (art === 'hoch') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (art === 'glocke') { b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  else if (art === 'regalH') { b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; }
  else { b0 = A * (A + 1 - (A - 1) * c + r); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - r); a0 = A + 1 + (A - 1) * c + r; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - r; }
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v) / a0 + z1; z1 = (b1 * v) / a0 - (a1 * y) / a0 + z2; z2 = (b2 * v) / a0 - (a2 * y) / a0; x[i] = y; }
  return x;
}
export const beide = (s: Stereo, f: (x: Float32Array) => unknown) => { f(s.l); f(s.r); return s; };
export const skal = (s: Stereo, g: number) => beide(s, (x) => { for (let i = 0; i < x.length; i++) x[i] *= g; });
export function addiere(ziel: Stereo, q: Stereo, g = 1) { const n = Math.min(ziel.l.length, q.l.length); for (let i = 0; i < n; i++) { ziel.l[i] += q.l[i] * g; ziel.r[i] += q.r[i] * g; } }

/** Integrierte Lautheit nach BS.1770 (mit Schwellen). */
export function lufs(s: Stereo): number {
  const k = (x: Float32Array) => biquad(biquad(Float32Array.from(x), 'regalH', 1681.97, 0.7072, 4), 'hoch', 38.135, 0.5003);
  const L = k(s.l), R = k(s.r), B = SR * 0.4, H = SR * 0.1, e: number[] = [];
  for (let p = 0; p + B <= L.length; p += H) { let q = 0; for (let i = p; i < p + B; i++) q += L[i] * L[i] + R[i] * R[i]; e.push(q / B); }
  const m = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), u = (x: number) => -0.691 + 10 * Math.log10(x + 1e-20);
  const g1 = e.filter((x) => u(x) > -70); if (!g1.length) return -120;
  const sw = u(m(g1)) - 10; return u(m(g1.filter((x) => u(x) > sw)));
}
/** Gleitendes Mittel über ±V Werte; dahinter gilt 1. */
function mittle(g: Float32Array, V: number): void {
  const n = g.length;
  let su = 0; const q = Float32Array.from(g);
  for (let i = -V; i < n; i++) { su += (i + V < n ? q[i + V] : 1); if (i - V - 1 >= -V) su -= i - V - 1 >= 0 ? q[i - V - 1] : 0; if (i >= 0) { const anz = Math.min(i, V) + V + 1; g[i] = Math.min(1, su / anz); } }
}
/** Begrenzer mit Vorausschau, 4fach überabgetastete Spitzenschätzung. */
export function begrenze(s: Stereo, grenze: number) {
  const n = s.l.length, V = 240, soll = new Float32Array(n + V).fill(1);
  const sp = (x: Float32Array, i: number) => {
    let m = Math.abs(x[i]); if (i < 2 || i > n - 3 || m < grenze * 0.6) return m;
    for (const t of [0.25, 0.5, 0.75]) { const a = x[i - 1], b = x[i], c = x[i + 1], d = x[i + 2];
      m = Math.max(m, Math.abs(b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))))); }
    return m * 1.02;
  };
  let min = 1;
  for (let i = 0; i < n; i++) { const p = Math.max(sp(s.l, i), sp(s.r, i)); if (p > grenze) soll[i] = grenze / p; min = Math.min(min, soll[i]); }
  if (min === 1) return 0;
  const g = new Float32Array(n); const rel = Math.exp(-1 / (0.18 * SR)); let akt = 1;
  // gleitendes Minimum über V, dann weiches Lösen, dann Mittelung
  const dq: number[] = []; let kopf = 0;
  for (let i = 0; i < n + V; i++) {
    while (dq.length > kopf && soll[dq[dq.length - 1]] >= soll[i]) dq.pop(); dq.push(i);
    if (dq[kopf] < i - 2 * V) kopf++;
    if (i >= V) { const z = soll[dq[kopf]]; akt = z < akt ? z : 1 - (1 - akt) * rel; akt = Math.min(akt, z); g[i - V] = akt; }
  }
  mittle(g, V);
  for (let i = 0; i < n; i++) { s.l[i] *= g[i]; s.r[i] *= g[i]; }
  return 20 * Math.log10(min);
}
