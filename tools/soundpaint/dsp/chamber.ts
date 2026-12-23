// Rechenkern: Zufall, Filter, Puffer, Raum, WAV. 48 kHz, stereo, 32-Bit-Float.
export const SR = 48000;
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const weich = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** Winzige Werte auf null setzen: sehr kleine Zahlen bremsen den Prozessor stark aus. */
export const null_ = (y: number) => (y < 1e-12 && y > -1e-12 ? 0 : y);

/** Zufall mit Startwert (mulberry32); jeder Name ergibt eine eigene, feste Folge. */
export class Zufall {
  private s: number;
  constructor(name: string) {
    let h = 2166136261;
    for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    this.s = h >>> 0;
  }
  /** 0 bis 1 */
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** -1 bis 1 */
  bi() { return this.next() * 2 - 1; }
  /** ungefähr normalverteilt, auf 2,2 Streuungen begrenzt */
  gauss() { return clamp((this.next() + this.next() + this.next() + this.next() - 2) * 1.732, -2.2, 2.2); }
  bereich(a: number, b: number) { return a + (b - a) * this.next(); }
}

export interface Stereo { l: Float32Array; r: Float32Array }
export const stereo = (n: number): Stereo => ({ l: new Float32Array(n), r: new Float32Array(n) });

/** Biquad nach dem RBJ-Kochbuch. */
export class Biquad {
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(private b0: number, private b1: number, private b2: number, private a1: number, private a2: number) {}
  static bau(art: 'tief' | 'hoch' | 'band' | 'glocke' | 'hochregal', f: number, q: number, db = 0) {
    const w = (2 * Math.PI * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (db / 40);
    if (art === 'tief') return Biquad.norm((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al);
    if (art === 'hoch') return Biquad.norm((1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al);
    if (art === 'band') return Biquad.norm(al, 0, -al, 1 + al, -2 * c, 1 - al);
    if (art === 'glocke') return Biquad.norm(1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A);
    const k = 2 * Math.sqrt(A) * al;
    return Biquad.norm(A * (A + 1 + (A - 1) * c + k), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - k),
      A + 1 - (A - 1) * c + k, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - k);
  }
  private static norm(b0: number, b1: number, b2: number, a0: number, a1: number, a2: number) {
    return new Biquad(b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0);
  }
  run(x: number) {
    const y = null_(this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2);
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}
export function filtere(p: Float32Array, ...f: Biquad[]) {
  for (let i = 0; i < p.length; i++) { let x = p[i]; for (const q of f) x = q.run(x); p[i] = x; }
}
/** Einpoliger Tiefpass-Beiwert */
export const pol = (f: number) => 1 - Math.exp((-2 * Math.PI * f) / SR);

/** Langsam wandernder Zufallswert (geglättetes Rauschen, Streuung ungefähr 1). */
export class Wandern {
  private a = 0; private b = 0; private t = 0; private n: number;
  constructor(private z: Zufall, f: number) { this.n = SR / f; this.a = z.gauss(); this.b = z.gauss(); this.t = z.next() * this.n; }
  next() {
    if (++this.t >= this.n) { this.t = 0; this.a = this.b; this.b = this.z.gauss(); }
    const x = this.t / this.n;
    return this.a + (this.b - this.a) * x * x * (3 - 2 * x);
  }
}

export interface Resonanz { f: number; q: number; l: number; r: number }
/** Korpus: Bank paralleler Resonanzen, beide Kanäle hören die Moden verschieden stark. */
export function korpus(ein: Stereo, moden: Resonanz[], direkt: number): Stereo {
  const n = ein.l.length, aus = stereo(n);
  for (let i = 0; i < n; i++) { aus.l[i] = ein.l[i] * direkt; aus.r[i] = ein.r[i] * direkt; }
  for (const m of moden) {
    const b = Biquad.bau('band', m.f, m.q);
    for (let i = 0; i < n; i++) {
      const y = b.run((ein.l[i] + ein.r[i]) * 0.5);
      aus.l[i] += y * m.l; aus.r[i] += y * m.r;
    }
  }
  return aus;
}

/** Raum: frühe Reflexionen plus Rückkopplungsnetz mit 12 Verzögerungen (Householder), Höhen gedämpft, leicht bewegt. */
export function raum(ein: Stereo, o: { t60: number; vor: number; hell: number }): Stereo {
  const n = ein.l.length, aus = stereo(n), z = new Zufall('raum');
  const len = [1423, 1621, 1787, 1999, 2203, 2423, 2689, 2927, 3181, 3467, 3769, 4099];
  const K = len.length, puf = len.map((l) => new Float32Array(l + 64)), pos = new Int32Array(K), lp = new Float64Array(K);
  const g = len.map((l) => 10 ** ((-3 * l) / (SR * o.t60)));
  const dampf = pol(o.hell), wan = len.map((_, k) => ({ f: 0.11 + 0.05 * k, p: z.next() * 6.28 }));
  const hl = Biquad.bau('hoch', 160, 0.7), hr = Biquad.bau('hoch', 160, 0.7);
  const vor = Math.round(o.vor * SR), VL = 16384, vl = new Float32Array(VL), vr = new Float32Array(VL);
  const frueh = [[7.3, .5, .2], [11.9, .2, .45], [17.1, .36, .3], [23.7, .18, .36], [31.3, .3, .14], [41.9, .16, .24], [53.2, .16, .12]]
    .map(([ms, a, b]) => ({ d: Math.round((ms / 1000 + o.vor * 0.4) * SR), a, b }));
  const y = new Float64Array(K), dif = [new Allpass(367, .6), new Allpass(277, .6), new Allpass(421, .6), new Allpass(241, .6)];
  for (let i = 0; i < n; i++) {
    const w = i & (VL - 1);
    vl[w] = hl.run(ein.l[i]); vr[w] = hr.run(ein.r[i]);
    let fl = 0, fr = 0;
    for (const f of frueh) { const q = (i - f.d) & (VL - 1); fl += vl[q] * f.a + vr[q] * f.b * .5; fr += vr[q] * f.a * .7 + vl[q] * f.b; }
    const xl = dif[1].run(dif[0].run(vl[(i - vor) & (VL - 1)])), xr = dif[3].run(dif[2].run(vr[(i - vor) & (VL - 1)]));
    let sum = 0;
    for (let k = 0; k < K; k++) {
      const L = puf[k].length, m = 8 + 6 * Math.sin((6.2832 * wan[k].f * i) / SR + wan[k].p);
      const rp = pos[k] - len[k] + m - 8, fl0 = Math.floor(rp), fr0 = rp - fl0;
      const a = puf[k][(fl0 + 2 * L) % L], b = puf[k][(fl0 + 1 + 2 * L) % L];
      lp[k] = null_(lp[k] + dampf * (a + (b - a) * fr0 - lp[k]));
      y[k] = lp[k] * g[k]; sum += y[k];
    }
    sum *= 2 / K;
    let ol = 0, or = 0;
    for (let k = 0; k < K; k++) {
      puf[k][pos[k]] = y[k] - sum + (k & 1 ? xr : xl) * .5;
      if (++pos[k] >= puf[k].length) pos[k] = 0;
      if (k & 1) or += y[k] * (k & 2 ? -1 : 1); else ol += y[k] * (k & 2 ? -1 : 1);
    }
    aus.l[i] = fl * .36 + ol * .7; aus.r[i] = fr * .36 + or * .7;
  }
  return aus;
}
export class Allpass {
  private b: Float32Array; private i = 0;
  constructor(n: number, private g: number) { this.b = new Float32Array(n); }
  run(x: number) { const d = this.b[this.i], v = null_(x - this.g * d); this.b[this.i] = v; if (++this.i >= this.b.length) this.i = 0; return d + this.g * v; }
}
