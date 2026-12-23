// Instrumente: Harfe (Wellenleiter), Streichergruppen (Einzelstimmen), Glocke und Trommel (Eigenschwingungen).
import { SR, Zufall, biquad, db, falte, hz, klemme, koerper, stereo, type Stereo } from '../dsp/core';

/** Harfenton: Beginn und Dauer (bis zum Abdämpfen) in Sekunden, Stärke 0..1. */
export type HarfenNote = { t: number; midi: number; staerke: number; dauer?: number };
export type StreicherNote = { t: number; dauer: number; midi: number; von: number; bis: number; /** letzter Ton vor einer Pause: klingt länger aus */ ende?: boolean };
export type Schlag = { t: number; art: 'tief' | 'mittel' | 'finger'; staerke: number };
export type GlockenNote = { t: number; midi: number; staerke: number };

const t60Harfe = (f: number) => klemme(5.6 * Math.pow(130 / f, 0.5), 1.1, 7);

/** Eine Saite als Verzögerungsschleife; genaue Stimmung über berechnete Phasenlaufzeit aller Filter. */
function saite(f0: number, t0: number, tHoch: number, start: (n: number) => Float32Array, laenge: number, ein?: Float32Array): Float32Array {
  const w = (2 * Math.PI * f0) / SR, fh = Math.max(2600, 3.2 * f0), wh = (2 * Math.PI * fh) / SR;
  const g0 = Math.pow(10, -3 / (f0 * t0)), gh = Math.pow(10, -3 / (f0 * tHoch));
  const bet = (a: number, x: number) => (1 - a) / Math.sqrt(1 - 2 * a * Math.cos(x) + a * a);
  let lo = 0, hi = 0.9; for (let i = 0; i < 50; i++) { const a = (lo + hi) / 2; if (bet(a, wh) / bet(a, w) > gh / g0) lo = a; else hi = a; }
  const a = lo, g = Math.min(0.99999, g0 / bet(a, w));
  const dTief = Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w;
  const apLauf = (c: number) => { // Phasenlaufzeit (c + z^-1)/(1 + c z^-1)
    const zP = Math.atan2(-Math.sin(w), c + Math.cos(w)), nP = Math.atan2(-c * Math.sin(w), 1 + c * Math.cos(w)); return -(zP - nP) / w; };
  const st = f0 < 200 ? -0.55 : -0.3, dSteif = 2 * apLauf(st);
  const rest = SR / f0 - dTief - dSteif, N = Math.floor(rest - 0.3), frac = rest - N;
  lo = -0.7; hi = 0.7; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (apLauf(c) > frac) lo = c; else hi = c; }
  const c = (lo + hi) / 2, l = start(N), y = new Float32Array(laenge);
  let p = 0, tp = 0, x1 = 0, y1 = 0, u1 = 0, v1 = 0, r1 = 0, s1 = 0;
  // Filter auf die eingefrorene Anfangsform einschwingen, sonst springt der Ton nach der ersten Periode (hörbares Knacken)
  for (let i = -600; i < 0; i++) { const x = l[((i % N) + N) % N], u = st * (x - v1) + u1; u1 = x; v1 = u; const r = st * (u - s1) + r1; r1 = u; s1 = r; const q = c * (r - y1) + x1; x1 = r; y1 = q; tp = (1 - a) * q + a * tp; }
  for (let i = 0; i < laenge; i++) {
    const x = l[p]; y[i] = x;
    const u = st * (x - v1) + u1; u1 = x; v1 = u; // Allpass y = c*(x - y1) + x1: zweimal Steifigkeit, einmal Stimmung
    const r = st * (u - s1) + r1; r1 = u; s1 = r;
    const q = c * (r - y1) + x1; x1 = r; y1 = q;
    tp = (1 - a) * q + a * tp; l[p] = g * tp + (ein ? ein[i] : 0); if (++p === N) p = 0;
  }
  return y;
}

export function zupfe(midi: number, staerke: number, z: Zufall, dauer = 99): Float32Array {
  const f = hz(midi), t0 = t60Harfe(f) * z.zw(0.93, 1.07), len = Math.round(Math.min(dauer + 0.9, t0 * 1.15 + 0.3) * SR);
  const stelle = z.zw(0.36, 0.44), fc = Math.min(8000, 330 + 2.1 * f + 2700 * staerke * staerke);
  const anregung = (gewicht: number, rausch: number) => (N: number) => {
    const x = new Float32Array(N), a = Math.exp((-2 * Math.PI * fc) / SR); const dr = Math.round(N * 0.2);
    for (let i = 0; i < N; i++) { const q = ((i + dr) % N) / N; x[i] = gewicht * ((q < stelle ? 1 - stelle : -stelle) + rausch * z.gauss()); }
    for (let k = 0; k < 2; k++) { let s = 0; for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { s += (1 - a) * (x[i] - s); if (r === 2) x[i] = s; } }
    let m = 0; for (const v of x) m += v / N; for (let i = 0; i < N; i++) x[i] -= m; return x;
  };
  const vers = z.zw(0.5, 1.3), hoch = f < 200 ? 0.75 : 0.6;
  const s1 = saite(f * Math.pow(2, (-vers * 0.35) / 1200), t0 * 0.85, hoch, anregung(0.72, 0.16), len);
  const s2 = saite(f * Math.pow(2, (vers * 0.65) / 1200), t0 * 1.3, hoch * 1.5, anregung(0.3, 0.1), len);
  const g = db(-21 * (1 - staerke)), y = new Float32Array(len), ab = Math.round(dauer * SR), an = klemme(0.34 / f, 0.0012, 0.0035) * SR;
  let d = 1; const dd = Math.exp(-1 / (0.13 * SR));
  for (let i = 0; i < len; i++) { if (i > ab) d *= dd; const e = (i < an ? 0.5 - 0.5 * Math.cos((Math.PI * i) / an) : 1) * Math.min(1, (len - i) / 4000); y[i] = g * d * e * (s1[i] + s2[i]); }
  // Fingerkuppe: kurzes, dumpfes Reiben beim Loslassen
  let a = 0, b = 0; const gn = g * 0.10 * z.zw(0.6, 1.3), n = Math.round(0.035 * SR);
  for (let i = 0; i < n && i < len; i++) { a += 0.22 * (z.gauss() - a); b += 0.05 * (a - b); y[i] += gn * (a - b) * Math.min(1, i / 60) * Math.exp(-i / (0.007 * SR)); }
  return y;
}

function harfenKoerper(z: Zufall): Float32Array {
  const m: [number, number, number][] = [[118, 9, 0.16], [172, 12, 0.3], [226, 14, 0.34], [287, 15, 0.26], [365, 18, 0.3], [440, 18, 0.18]];
  for (let k = 0; k < 24; k++) { const f = 500 * Math.pow(7, k / 24) * z.zw(0.96, 1.04); m.push([f * 1, z.zw(16, 34), 0.17 * z.zw(0.4, 1.4) * Math.pow(500 / f, 0.35) * (z.n() < 0.5 ? -1 : 1)]); }
  return koerper(m.map(([f, q, g]) => [f * z.zw(0.985, 1.015), q, g]), 0.75, 0.22, z);
}

/** Ganze Harfenstimme: Einzeltöne, Korpus, Mitschwingen der übrigen Saiten. resonanz = Töne der offenen Saiten. */
export function harfe(noten: HarfenNote[], n: number, start: number, resonanz: number[]): Stereo {
  const z = new Zufall(start), s = stereo(n);
  for (const q of noten) {
    const y = zupfe(q.midi, q.staerke, z, q.dauer), o = Math.round(q.t * SR), lage = klemme(0.5 + (q.midi - 62) / 70, 0.2, 0.8), v = Math.round(z.zw(3, 11));
    const gl = Math.cos((lage * Math.PI) / 2), gr = Math.sin((lage * Math.PI) / 2), dl = lage > 0.5 ? v : 0, dr = lage > 0.5 ? 0 : v;
    for (let i = 0; i < y.length; i++) { if (o + i + dl < n) s.l[o + i + dl] += gl * y[i]; if (o + i + dr < n) s.r[o + i + dr] += gr * y[i]; }
  }
  const mono = new Float32Array(n); for (let i = 0; i < n; i++) mono[i] = (s.l[i] + s.r[i]) * 0.0016;
  resonanz.forEach((m, k) => {
    const f = hz(m) * Math.pow(2, z.zw(-1.5, 1.5) / 1200), y = saite(f, t60Harfe(f) * 0.8, 0.4, (N) => new Float32Array(N), n, mono), b = (k + 0.5) / resonanz.length;
    for (let i = 0; i < n; i++) { s.l[i] += y[i] * (1 - b); s.r[i] += y[i] * b; }
  });
  const l = falte(s.l, null, harfenKoerper(new Zufall(start + 1)))[0], r = falte(s.r, null, harfenKoerper(new Zufall(start + 2)))[0];
  return { l: biquad(l, 'hoch', 42), r: biquad(r, 'hoch', 42) };
}

export type Gruppe = { stimmen: number; koerper: number; hell: number; hauch: number; ansatz: number; ausklang: number; vibHz: number; vibCent: number; links: number; rechts: number };
export const GRUPPEN: Record<string, Gruppe> = {
  bass: { stimmen: 4, koerper: 0.27, hell: 800, hauch: 0.05, ansatz: 0.75, ausklang: 0.8, vibHz: 4.4, vibCent: 5, links: 0.42, rechts: 0.6 },
  cello: { stimmen: 7, koerper: 0.4, hell: 1500, hauch: 0.07, ansatz: 0.6, ausklang: 0.7, vibHz: 4.9, vibCent: 9, links: 0.48, rechts: 0.82 },
  bratsche: { stimmen: 8, koerper: 0.75, hell: 1950, hauch: 0.09, ansatz: 0.55, ausklang: 0.65, vibHz: 5.2, vibCent: 10, links: 0.4, rechts: 0.78 },
  melodie: { stimmen: 5, koerper: 0.58, hell: 1900, hauch: 0.08, ansatz: 0.3, ausklang: 0.45, vibHz: 5.1, vibCent: 13, links: 0.38, rechts: 0.6 },
  geige2: { stimmen: 9, koerper: 1, hell: 2250, hauch: 0.11, ansatz: 0.6, ausklang: 0.7, vibHz: 5.4, vibCent: 10, links: 0.2, rechts: 0.6 },
  geige1: { stimmen: 10, koerper: 1.02, hell: 2400, hauch: 0.16, ansatz: 0.7, ausklang: 0.8, vibHz: 5.5, vibCent: 10, links: 0.05, rechts: 0.45 },
};

function geigenKoerper(mass: number, z: Zufall): Float32Array {
  // Luftmode, Korpusmoden, dichtes Modenfeld, Steghügel um 2,4 kHz; mass verschiebt alles für Bratsche, Cello, Bass
  const m: [number, number, number][] = [[275, 13, 0.42], [405, 16, 0.2], [462, 20, 0.4], [552, 20, 0.42]];
  for (let k = 0; k < 44; k++) { const f = 650 * Math.pow(10, k / 44) * z.zw(0.97, 1.03), h = 0.7 + 0.9 * Math.exp(-Math.pow(Math.log2(f / 2400) / 0.5, 2)); m.push([f, z.zw(18, 40), 0.3 * h * z.zw(0.3, 1.3) * (z.n() < 0.5 ? -1 : 1)]); }
  return koerper(m.map(([f, q, g]) => [f * mass * z.zw(0.98, 1.02), q, g]), 0.5, 0.16 / Math.sqrt(mass), z);
}

/** Halbiert schnelle Pegelschwankungen aus der Schwebung weniger Stimmen (große Gruppen klingen ruhiger als acht Einzelstimmen). */
function beruhige(s: Stereo): Stereo {
  const H = 240, n = s.l.length, Z = Math.ceil(n / H), e = new Float64Array(Z + 1);
  for (let i = 0; i < n; i++) e[(i / H) | 0] += s.l[i] ** 2 + s.r[i] ** 2;
  const mittel = (w: number) => { const o = new Float64Array(Z + 1); let a = 0; for (let i = -w; i <= Z; i++) { if (i + w <= Z) a += e[i + w]; if (i - w - 1 >= 0) a -= e[i - w - 1]; if (i >= 0) o[i] = a / (2 * w + 1); } return o; };
  const k = mittel(9), l = mittel(80), g = k.map((x, i) => klemme(Math.pow((x + 1e-9) / (l[i] + 1e-9), -0.3), 0.6, 1.6));
  for (let i = 0; i < n; i++) { const p = i / H, j = p | 0, v = g[j] + (p - j) * (g[Math.min(Z, j + 1)] - g[j]); s.l[i] *= v; s.r[i] *= v; }
  return s;
}

/** Zustand eines Bogens zwischen den Blöcken: Phase der Saite, Rauheit, Filter. */
interface Saitenlauf { ph: number; fein: number; r1: number; r2: number; lp1: number; lp2: number }
/** Sollwerte am Ende eines Blocks: Pegel, Phasenschritt, Filterbeiwert. */
interface Soll { amp: number; inc: number; koef: number }

/** Zwei versetzte Sägezähne (Anstrichstelle des Bogens) mit Bogenrauschen durch zwei Tiefpässe. */
function streiche(ziel: Float32Array, ab: number, m: number, x: Saitenlauf, von: Soll, bis: Soll, rausch: number, beta: number, z: Zufall): void {
  const K = 32, dA = (bis.amp - von.amp) / K, dI = (bis.inc - von.inc) / K, dK = (bis.koef - von.koef) / K;
  let amp = von.amp, ic = von.inc, koef = von.koef;
  for (let j = 0; j < m; j++) {
    amp += dA; ic += dI; koef += dK; x.ph += ic; if (x.ph >= 1) { x.ph -= 1; x.fein = 1 + 0.05 * (z.n() - 0.5); }
    let p2 = x.ph + beta; if (p2 >= 1) p2 -= 1;
    const rau = z.n() - 0.5; x.r1 += 0.32 * (rau - x.r1); x.r2 += 0.045 * (x.r1 - x.r2);
    const roh = (zahn(x.ph, ic) - 0.42 * zahn(p2, ic)) * x.fein + rausch * 9 * (x.r1 - x.r2) * (x.ph < 0.25 ? 1.5 : 0.65);
    x.lp1 += koef * (roh - x.lp1); x.lp2 += koef * (x.lp1 - x.lp2); ziel[ab + j] += amp * x.lp2;
  }
}
/** Sägezahn mit gerundeter Kante, damit keine unechten Höhen entstehen. */
function zahn(ph: number, ic: number): number {
  let s = 2 * ph - 1;
  if (ph < ic) { const u = ph / ic - 1; s += u * u; } else if (ph > 1 - ic) { const u = (ph - 1) / ic + 1; s -= u * u; }
  return s;
}

/** Ein gebundener Ton einer Einzelstimme: eigene Verstimmung, Vibrato, Bogendruck, Bogenwechsel und Einsatz. */
function strich(ziel: Float32Array, q: StreicherNote, G: Gruppe, z: Zufall, ver: number, gewicht: number): void {
  const K = 32, f0 = hz(q.midi), klein = G.stimmen < 6, n = ziel.length;
  const an = Math.min(G.ansatz * z.zw(0.65, 1.4), q.dauer * 0.55), aus = G.ausklang * z.zw(0.7, 1.3) * (q.ende ? 2.6 : 1);
  const t0 = Math.max(0, q.t + z.zw(-0.05, 0.09)), halt = q.dauer * 1 + z.zw(-0.05, 0.1), o = Math.round(t0 * SR), len = Math.min(n - o, Math.round((halt + aus) * SR));
  if (len <= 0) return;
  const vr = G.vibHz * z.zw(0.9, 1.1), vt = G.vibCent * z.zw(0.6, 1.35), vAb = z.zw(0.35, 1.0), rutsch = z.zw(-9, 5), beta = z.zw(0.1, 0.16), laut = db(z.gauss() * 1.3) * gewicht;
  const x: Saitenlauf = { ph: z.n(), fein: 0, r1: 0, r2: 0, lp1: 0, lp2: 0 };
  let vp = z.n() * 6.28, drift = z.gauss() * (klein ? 0.8 : 2), druck = 0, zit = 0, wechsel = z.zw(2.6, 4.4), beginn = 0, alt: Soll = { amp: 0, inc: f0 / SR, koef: 0 };
  for (let i = 0; i < len; i += K) {
    const t = i / SR;
    drift += -drift * 0.0009 + z.gauss() * (klein ? 0.06 : 0.09); druck += -druck * 0.0025 + z.gauss() * 0.0125; zit += -zit * 0.09 + z.gauss() * 0.42;
    const vib = vt * klemme((t - vAb) / 0.9, 0, 1) * (1 + 0.8 * druck); vp += ((vr * (1 + 0.35 * druck)) * 2 * Math.PI * K) / SR;
    const cent = ver + drift + zit + rutsch * Math.exp(-t / 0.07) + vib * Math.sin(vp);
    let e = t < an ? 0.5 - 0.5 * Math.cos((Math.PI * t) / an) : 1;
    if (t > halt) e *= 0.5 + 0.5 * Math.cos(Math.PI * klemme((t - halt) / aus, 0, 1));
    if (t - beginn > wechsel && halt - t > 0.8) { beginn = t; wechsel = z.zw(2.6, 4.4); }
    if (beginn > 0) e *= 1 - 0.42 * Math.exp(-Math.pow((t - beginn - 0.09) / 0.06, 2)); // Bogenwechsel
    const u = klemme(t / q.dauer, 0, 1), dyn = klemme(q.von + (q.bis - q.von) * u + druck * 0.16 + 0.07 * Math.sin(Math.PI * u), 0.02, 1);
    const fc = Math.max(1.6 * f0, G.hell * (0.55 + 1.5 * dyn * dyn) * (0.45 + 0.55 * e));
    const soll = { amp: e * laut * db(-23 * (1 - dyn)) * (1 + 0.55 * druck), inc: (f0 * Math.pow(2, cent / 1200)) / SR, koef: 1 - Math.exp((-2 * Math.PI * fc) / SR) };
    streiche(ziel, o + i, Math.min(K, len - i), x, alt, soll, G.hauch * (1 + 1.6 * Math.exp(-Math.pow((t - beginn - 0.05) / 0.12, 2))), beta, z);
    alt = soll;
  }
}

/** Streichergruppe an vier Pulten; die Stimmführer treten etwas hervor. */
export function streicher(noten: StreicherNote[], n: number, start: number, G: Gruppe): Stereo {
  const z = new Zufall(start), PULTE = 4, puffer = Array.from({ length: PULTE }, () => new Float32Array(n));
  const gew = (v: number) => (v === 0 ? 1.75 : v === 1 ? 1.25 : 0.78);
  for (const q of noten) {
    const grund: number[] = []; for (let v = 0; v < G.stimmen; v++) grund.push(z.gauss() * (G.stimmen < 6 ? 3 : 4.5));
    const mit = grund.reduce((a, b, v) => a + b * gew(v) ** 2, 0) / grund.reduce((a, _, v) => a + gew(v) ** 2, 0);
    for (let v = 0; v < G.stimmen; v++) strich(puffer[v % PULTE], q, G, z, grund[v] - mit, gew(v));
  }
  const s = stereo(n);
  for (let p = 0; p < PULTE; p++) {
    const y = biquad(falte(puffer[p], null, geigenKoerper(G.koerper, new Zufall(start * 7 + p)))[0], 'hoch', 34), lage = G.links + ((G.rechts - G.links) * p) / (PULTE - 1);
    const gl = Math.cos((lage * Math.PI) / 2), gr = Math.sin((lage * Math.PI) / 2), v = Math.round(Math.abs(lage - 0.5) * 26), dl = lage > 0.5 ? v : 0, dr = lage > 0.5 ? 0 : v;
    for (let i = 0; i < n; i++) { if (i >= dl) s.l[i] += gl * y[i - dl]; if (i >= dr) s.r[i] += gr * y[i - dr]; }
  }
  return beruhige(s);
}

/** Ferne Glocke: Teiltöne im Verhältnis einer gestimmten Glocke, jeder als leicht verstimmtes Paar (Schwebung). */
export function glocke(noten: GlockenNote[], n: number, start: number): Stereo {
  const z = new Zufall(start), s = stereo(n);
  const T: [number, number, number][] = [[0.5, 0.5, 11], [1, 0.62, 6.5], [1.2, 0.5, 6], [1.5, 0.16, 3.2], [2, 0.55, 3.6], [2.51, 0.14, 1.8], [2.67, 0.12, 1.6], [3.01, 0.2, 1.5], [4.17, 0.13, 0.9], [5.43, 0.07, 0.5], [6.8, 0.04, 0.3]];
  for (const q of noten) {
    const f = hz(q.midi), o = Math.round(q.t * SR), g = db(-24 * (1 - q.staerke));
    T.forEach(([v, a, t60], k) => { for (let p = 0; p < 2; p++) {
      const fr = f * v * (k > 2 ? z.zw(0.998, 1.002) : 1) + (p ? 1 : -1) * z.zw(0.08, 0.34) * (0.6 + v * 0.4), w = (2 * Math.PI * fr) / SR, d = Math.exp(-6.91 / (t60 * z.zw(0.9, 1.1)) / SR), ph0 = z.zw(0, 6.28);
      const auf = 0.004 + 0.02 / (1 + v), len = Math.min(n - o, Math.round(t60 * 1.2 * SR)), A = g * a * (p ? 0.38 : 0.62) * Math.pow(q.staerke, 0.25 * v), b = 0.35 + 0.3 * z.n(); let e = A;
      for (let i = 0; i < len; i++) { const y = e * Math.sin(w * i + ph0) * (i < auf * SR ? 0.5 - 0.5 * Math.cos((Math.PI * i) / (auf * SR)) : 1) * Math.min(1, (len - i) / 6000); s.l[o + i] += y * (1 - b); s.r[o + i] += y * b; e *= d; }
    } });
  }
  return { l: biquad(s.l, 'tief', 1900), r: biquad(s.r, 'tief', 1900) };
}

/** Rahmentrommeln: Membranmoden mit fallender Tonhöhe, Filzschlag, wechselnder Anschlagsort. */
export function trommel(schlaege: Schlag[], n: number, start: number): Stereo {
  const z = new Zufall(start), s = stereo(n);
  const V = [1, 1.52, 1.97, 2.12, 2.48, 2.74, 2.95, 3.3, 3.5, 3.9, 4.25, 4.8], M = [0, 1, 2, 0, 3, 1, 4, 2, 0, 5, 3, 1];
  const P = { tief: { f: 72, t: 0.95, k: 700, lage: 0.5, r: 0.5 }, mittel: { f: 104, t: 0.55, k: 1300, lage: 0.36, r: 0.8 }, finger: { f: 152, t: 0.2, k: 2300, lage: 0.66, r: 1.5 } };
  for (const q of schlaege) {
    const p = P[q.art], o = Math.max(0, Math.round((q.t) * SR)), g = db(-24 * (1 - q.staerke)), ort = q.art === 'finger' ? z.zw(0.7, 0.9) : z.zw(0.25, 0.5), lage = p.lage + z.zw(-0.04, 0.04), len = Math.min(n - o, Math.round(1.4 * SR)), y = new Float32Array(len), grund = p.f * z.zw(0.988, 1.012);
    V.forEach((v, k) => {
      const m = M[k], a = (k === 0 ? 0.62 : m === 0 ? 1 - ort * 0.9 : Math.pow(ort, m * 0.7) * 0.95) * Math.pow(v, -0.75 - 1.1 * (1 - q.staerke)) * z.zw(0.75, 1.25), t60 = (p.t * z.zw(0.85, 1.15)) / Math.pow(v, 0.85) * (k === 0 ? 0.8 : 1), d = Math.exp(-6.91 / t60 / SR);
      let ph = z.zw(-0.3, 0.3), e = a; const w = (2 * Math.PI * grund * v) / SR, hub = 0.13 * q.staerke, an = 0.0025 * SR;
      for (let i = 0; i < len; i++) { ph += w * (1 + hub * Math.exp(-i / (0.045 * SR))); y[i] += e * Math.sin(ph) * Math.min(1, i / an); e *= d; }
    });
    let a = 0, b = 0; const kf = 1 - Math.exp((-2 * Math.PI * p.k) / SR);
    for (let i = 0; i < Math.min(len, SR * 0.12); i++) { a += kf * (z.gauss() - a); b += kf * (a - b); y[i] += p.r * 1.3 * b * Math.exp(-i / (0.012 * SR)) * Math.min(1, i / 70); }
    const gl = Math.cos((lage * Math.PI) / 2), gr = Math.sin((lage * Math.PI) / 2);
    for (let i = 0; i < len; i++) { const e = g * Math.min(1, (len - i) / 3000); s.l[o + i] += gl * e * y[i]; s.r[o + i] += gr * e * y[i]; }
  }
  return s;
}
