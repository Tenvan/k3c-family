// Raum: Hallantworten für Wald und Tal, Platzierung im Stereobild mit Entfernung.
import { SR, Zufall, type Mono, type Stereo, mono, stereo, weiss, filter, band, sek, falte, plus, mal, fft } from './field';

/** Diffuser Hall aus Rauschbändern: Höhen klingen viel schneller aus als Mitten; Einsatz weich (Freifeld, keine Wände). */
export function hallantwort(z: Zufall, o: { t60: number; einsatz: number; vorlauf: number; hell: number; echos?: number }): Stereo {
  const n = sek(o.t60 * 1.15 + o.vorlauf), ir = stereo(n), v = sek(o.vorlauf);
  const grenzen = [120, 300, 700, 1500, 3000, 6000, 11000], zeit = [0.7, 0.95, 1, 0.8, 0.52, 0.3];
  for (const s of [ir.l, ir.r]) {
    for (let b = 0; b < 6; b++) {
      const r = band(weiss(n, z), grenzen[b]!, grenzen[b + 1]!), t = o.t60 * zeit[b]!, g = b < 3 ? 1 : o.hell ** (b - 2);
      for (let i = v; i < n; i++) {
        const u = (i - v) / SR;
        s[i]! += r[i]! * g * (1 - Math.exp(-u / o.einsatz)) * Math.exp((-6.908 * u) / t) * Math.min(1, (n - i) / 2000);
      }
    }
  }
  // einzelne, verwaschene Rückwürfe (Stämme, Hang)
  for (let e = 0; e < (o.echos ?? 0); e++) {
    const ab = v + sek(z.von(0.02, 0.45) * o.t60 * 0.6), l = sek(z.von(0.012, 0.04)), g = z.von(0.3, 0.9) * Math.exp(-ab / SR / o.t60 * 2.5);
    const p = z.von(0.2, 0.8);
    for (const [s, k] of [[ir.l, 1 - p], [ir.r, p]] as [Mono, number][]) {
      const r = band(weiss(l, z), 250, z.von(1200, 3200));
      for (let i = 0; i < l && ab + i < n; i++) s[ab + i]! += r[i]! * g * k * Math.sin((Math.PI * i) / l) * 1.5;
    }
  }
  // Verstärkung für einen Dauerton zwischen 400 und 3000 Hz auf 1 bringen (die Antwort ist gefärbt, die Gesamtenergie täuscht)
  let g = 1; while (g < n) g <<= 1;
  const re = mono(g), im = mono(g); re.set(ir.l); fft(re, im);
  let e = 0, zahl = 0; for (let i = Math.floor((400 / SR) * g); i < (3000 / SR) * g; i++, zahl++) e += re[i]! ** 2 + im[i]! ** 2;
  e = Math.sqrt(e / zahl);
  return { l: mal(ir.l, 1 / e), r: mal(ir.r, 1 / e) };
}
export const wald = (z: Zufall) => hallantwort(z, { t60: 1.25, einsatz: 0.035, vorlauf: 0.012, hell: 0.6, echos: 14 });
export const tal = (z: Zufall) => hallantwort(z, { t60: 3.6, einsatz: 0.18, vorlauf: 0.06, hell: 0.45, echos: 10 });
export const nah = (z: Zufall) => hallantwort(z, { t60: 0.45, einsatz: 0.008, vorlauf: 0.004, hell: 0.6, echos: 5 });

/** Was beide Ohren hören: das abgewandte etwas dumpfer. */
function ohren(y: Mono, pan: number, kreis: boolean): [Mono, Mono] {
  if (Math.abs(pan) <= 0.05) return [y, y];
  const matt = filter(y, 'tp', 9000 - 6000 * Math.abs(pan), 0.6, kreis);
  return pan > 0 ? [matt, y] : [y, matt];
}

/** Bühne: sammelt trockenen Klang (mit Richtung und Entfernung) und den Hallanteil. */
export class Buehne {
  trocken: Stereo; hall: Mono;
  constructor(public n: number, public ring = false) { this.trocken = stereo(n); this.hall = mono(n); }
  /** pan -1..1, fern 0..1 (dumpfer, leiser, halliger), g Pegel */
  setze(x: Mono, ab: number, o: { pan?: number; fern?: number; g?: number; hall?: number } = {}) {
    const pan = o.pan ?? 0, fern = o.fern ?? 0, g = (o.g ?? 1) * (1 - 0.55 * fern), h = 0.42 * (o.hall ?? 0.16 + 0.75 * fern);
    const kreis = this.ring && x.length === this.n, y = fern > 0.02 ? filter(x, 'tp', 15000 * (1 - fern) ** 1.7 + 1500, 0.6, kreis) : x;
    const w = ((pan + 1) * Math.PI) / 4, gl = Math.cos(w) * Math.SQRT2, gr = Math.sin(w) * Math.SQRT2;
    const dl = Math.max(0, Math.round(pan * 28)), dr = Math.max(0, Math.round(-pan * 28));
    const [L, R] = ohren(y, pan, kreis), direkt = g * (1 - 0.35 * fern), n = this.n;
    for (let i = 0; i < x.length; i++) {
      let a = ab + i + dl, b = ab + i + dr, c = ab + i;
      if (this.ring) { a = ((a % n) + n) % n; b = ((b % n) + n) % n; c = ((c % n) + n) % n; } else if (c >= n) break;
      if (a < n) this.trocken.l[a]! += L[i]! * gl * direkt;
      if (b < n) this.trocken.r[b]! += R[i]! * gr * direkt;
      this.hall[c]! += y[i]! * g * h;
    }
  }
  fertig(ir: Stereo, hallPegel = 1): Stereo {
    const h = falte(this.hall, ir, this.ring), n = h.l.length, aus = stereo(n);
    plus(aus.l, this.trocken.l); plus(aus.r, this.trocken.r); plus(aus.l, h.l, 0, hallPegel); plus(aus.r, h.r, 0, hallPegel);
    return aus;
  }
}
