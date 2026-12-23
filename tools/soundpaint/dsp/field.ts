// Grundbausteine der Klangberechnung: Zufall, Rauschen, Filter, Resonatoren, Faltung, Raum.
export const SR = 48000;
export type Mono = Float64Array;
export interface Stereo { l: Mono; r: Mono }
export const mono = (n: number): Mono => new Float64Array(n);
export const stereo = (n: number): Stereo => ({ l: mono(n), r: mono(n) });
export const db = (x: number) => 10 ** (x / 20);
export const klemme = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const sek = (s: number) => Math.round(s * SR);

/** Zufallsgenerator mit Startwert (mulberry32): gleicher Startwert, gleiche Datei. */
export class Zufall {
  private s: number;
  private vorrat: number | null = null;
  constructor(start: number | string) {
    let h = 2166136261;
    for (const c of String(start)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    this.s = h >>> 0;
  }
  roh(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  von(a: number, b: number) { return a + (b - a) * this.roh(); }
  ganz(a: number, b: number) { return Math.floor(this.von(a, b + 1)); }
  gauss(): number {
    if (this.vorrat !== null) { const v = this.vorrat; this.vorrat = null; return v; }
    const u = Math.sqrt(-2 * Math.log(1 - this.roh())), w = 2 * Math.PI * this.roh();
    this.vorrat = u * Math.sin(w);
    return u * Math.cos(w);
  }
  /** um den Faktor streuend, z. B. mal(1.1) = etwa +-10 % */
  mal(f: number) { return Math.exp(this.gauss() * Math.log(f)); }
  wahl<T>(a: readonly T[]): T { return a[Math.floor(this.roh() * a.length)]!; }
  /** Wartezeit bis zum nächsten Ereignis eines Poisson-Vorgangs */
  warte(rate: number) { return -Math.log(1 - this.roh()) / rate; }
}

export function weiss(n: number, z: Zufall): Mono {
  const x = mono(n);
  for (let i = 0; i < n; i++) x[i] = z.gauss() * 0.3;
  return x;
}
/** Rosa Rauschen; mit ring=true ohne Naht wiederholbar (Filter läuft vorher einmal ein). */
export function rosa(n: number, z: Zufall, ring = false): Mono {
  const w = weiss(n, z), y = mono(n);
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0;
  for (let i = ring ? -Math.min(n, sek(3)) : 0; i < n; i++) {
    const x = w[(i + n) % n]!;
    a = 0.99886 * a + x * 0.0555179; b = 0.99332 * b + x * 0.0750759; c = 0.969 * c + x * 0.153852;
    d = 0.8665 * d + x * 0.3104856; e = 0.55 * e + x * 0.5329522; f = -0.7616 * f - x * 0.016898;
    if (i >= 0) y[i] = (a + b + c + d + e + f + g + x * 0.5362) * 0.25;
    g = x * 0.115926;
  }
  return y;
}

/** Glatte Zufallskurve (etwa Mittel 0, Streuung 1) aus unregelmäßigen Stützstellen, kubisch verbunden. */
export function kurve(n: number, z: Zufall, proSek: number, ring = false): Mono {
  const k = Math.max(4, Math.round((n / SR) * proSek));
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < k; i++) { xs.push(((i + z.von(-0.35, 0.35)) / k) * n); ys.push(z.gauss()); }
  const X = (i: number) => xs[((i % k) + k) % k]! + Math.floor(i / k) * n;
  const Y = (i: number) => ring ? ys[((i % k) + k) % k]! : ys[klemme(i, 0, k - 1)]!;
  const y = mono(n);
  let s = -1;
  for (let i = 0; i < n; i++) {
    while (X(s + 1) <= i) s++;
    const x0 = X(s), x1 = X(s + 1), h = x1 - x0, t = (i - x0) / h;
    const p0 = Y(s), p1 = Y(s + 1);
    const m0 = ((p1 - Y(s - 1)) / (x1 - X(s - 1))) * h, m1 = ((Y(s + 2) - p0) / (X(s + 2) - x0)) * h;
    const t2 = t * t, t3 = t2 * t;
    y[i] = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * p1 + (t3 - t2) * m1;
  }
  return y;
}

/** Zeitveränderlicher Zustandsfilter (Zavalishin), bleibt auch bei wandernder Frequenz stabil. */
export class Svf {
  private s1 = 0; private s2 = 0; private g = 0; private k = 1; private a = 0;
  tp = 0; bp = 0; hp = 0;
  setze(f: number, q: number) {
    this.g = Math.tan((Math.PI * klemme(f, 5, SR * 0.45)) / SR); this.k = 1 / q;
    this.a = 1 / (1 + this.g * (this.g + this.k));
    return this;
  }
  lauf(x: number) {
    const hp = (x - (this.g + this.k) * this.s1 - this.s2) * this.a;
    const v1 = this.g * hp, bp = v1 + this.s1; this.s1 = bp + v1;
    const v2 = this.g * bp, tp = v2 + this.s2; this.s2 = tp + v2;
    this.hp = hp; this.bp = bp * this.k; this.tp = tp;
  }
}
type Art = 'tp' | 'hp' | 'bp';
export type Wert = number | Mono;
/** Filtert x; f darf eine Kurve sein. ring=true: Filter läuft vorher ein, damit die Schleife nahtlos bleibt. */
export function filter(x: Mono, art: Art, f: Wert, q = 0.707, ring = false, stufen = 1): Mono {
  let y = x;
  const n = x.length;
  for (let st = 0; st < stufen; st++) {
    const ein = y, aus = mono(n), s = new Svf(), fest = typeof f === 'number';
    if (fest) s.setze(f, q);
    for (let i = ring ? -Math.min(n, sek(1.5)) : 0; i < n; i++) {
      const j = i < 0 ? i + n : i;
      if (!fest && (j & 15) === 0) s.setze(f[j]!, q);
      s.lauf(ein[j]!);
      if (i >= 0) aus[i] = s[art];
    }
    y = aus;
  }
  return y;
}
export const band = (x: Mono, u: number, o: number, ring = false, stufen = 1) =>
  filter(filter(x, 'hp', u, 0.707, ring, stufen), 'tp', o, 0.707, ring, stufen);

export interface Mode { f: number; t60: number; a: number }
/** Schwingungsformen eines Körpers: jede ein gedämpfter Resonator, angeregt durch die Kraft x. */
export function moden(x: Mono, ms: readonly Mode[], n = x.length): Mono {
  const y = mono(n);
  for (const m of ms) {
    if (m.f > SR * 0.45) continue;
    const w = (2 * Math.PI * m.f) / SR, r = Math.exp(-6.908 / (m.t60 * SR));
    const a1 = 2 * r * Math.cos(w), a2 = -r * r, g = m.a * Math.sin(w);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) {
      const v = a1 * y1 + a2 * y2 + g * (i < x.length ? x[i]! : 0);
      y2 = y1; y1 = v; y[i]! += v;
    }
  }
  return y;
}
/** Aufschlagkraft: glatter Stoß (Kontaktzeit in ms) mit etwas Rauigkeit, Summe etwa 1. */
export function stoss(ms: number, z: Zufall, rau = 0.15): Mono {
  const n = Math.max(3, Math.round((ms / 1000) * SR)), x = mono(n);
  let su = 0, r = 0; const c = Math.min(0.6, 5 / n); // Rauigkeit geglättet, sonst zischt der Stoß
  for (let i = 0; i < n; i++) { const h = Math.sin((Math.PI * (i + 0.5)) / n) ** 1.6; r += c * (z.gauss() * 1.4 / Math.sqrt(c) - r); x[i] = h * (1 + rau * r); su += h; }
  for (let i = 0; i < n; i++) x[i]! /= su;
  return x;
}

/** Hüllkurve: Anstieg (Kosinus) und exponentielles Ausklingen, Zeiten in s. */
export function huelle(n: number, an: number, t60: number, weg = 0.01): Mono {
  const y = mono(n), a = Math.max(1, sek(an)), w = Math.max(1, sek(weg));
  for (let i = 0; i < n; i++) {
    const u = i < a ? 0.5 - 0.5 * Math.cos((Math.PI * i) / a) : Math.exp((-6.908 * (i - a)) / SR / t60);
    y[i] = u * Math.min(1, (n - 1 - i) / w);
  }
  return y;
}
export const mal = (x: Mono, y: Mono | number): Mono => x.map((v, i) => v * (typeof y === 'number' ? y : y[i]!));
export function plus(z: Mono, x: Mono, ab = 0, g = 1) {
  for (let i = 0; i < x.length && i + ab < z.length; i++) if (i + ab >= 0) z[i + ab]! += x[i]! * g;
  return z;
}
export const spitze = (...xs: Mono[]) => { let m = 0; for (const x of xs) for (const v of x) { const a = Math.abs(v); if (a > m) m = a; } return m; };
export const rms = (x: Mono) => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); };
export const auf = (x: Mono, p = 1): Mono => { const m = spitze(x); return m > 0 ? mal(x, p / m) : x; };
/** auf Effektivwert 1 bringen, damit Mischpegel vergleichbar sind */
export const eins = (x: Mono): Mono => mal(x, 1 / (rms(x) || 1));

// ---- schnelle Fourier-Transformation und Faltung -------------------------------------------
export function fft(re: Mono, im: Mono, rueck = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { const a = re[i]!; re[i] = re[j]!; re[j] = a; const c = im[i]!; im[i] = im[j]!; im[j] = c; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, w = ((rueck ? 2 : -2) * Math.PI) / len;
    const cs = new Float64Array(h), sn = new Float64Array(h);
    for (let k = 0; k < h; k++) { cs[k] = Math.cos(w * k); sn[k] = Math.sin(w * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
      const p = i + k, q = p + h, xr = re[q]! * cs[k]! - im[q]! * sn[k]!, xi = re[q]! * sn[k]! + im[q]! * cs[k]!;
      re[q] = re[p]! - xr; im[q] = im[p]! - xi; re[p]! += xr; im[p]! += xi;
    }
  }
  if (rueck) for (let i = 0; i < n; i++) { re[i]! /= n; im[i]! /= n; }
}
/** Faltung mit einer Raumantwort; ring=true legt den Ausklang an den Schleifenanfang. */
export function falte(x: Mono, ir: Stereo, ring = false): Stereo {
  const m = ir.l.length, n = x.length;
  let g = 1; while (g < m * 2) g <<= 1;
  const b = g - m, hr = mono(g), hi = mono(g);
  hr.set(ir.l); hi.set(ir.r); // links als Realteil, rechts als Imaginärteil
  fft(hr, hi);
  const laenge = ring ? n : n + m, aus = stereo(laenge);
  for (let s = 0; s < n; s += b) {
    const re = mono(g), im = mono(g);
    let leer = true;
    for (let i = 0; i < b && s + i < n; i++) { const v = x[s + i]!; re[i] = v; if (v !== 0) leer = false; }
    if (leer) continue;
    fft(re, im);
    for (let i = 0; i < g; i++) { const a = re[i]! * hr[i]! - im[i]! * hi[i]!; im[i] = re[i]! * hi[i]! + im[i]! * hr[i]!; re[i] = a; }
    fft(re, im, true);
    for (let i = 0; i < g; i++) {
      let j = s + i;
      if (ring) j %= n; else if (j >= laenge) break;
      aus.l[j]! += re[i]!; aus.r[j]! += im[i]!;
    }
  }
  return aus;
}
