// Raum: frühe Reflexionen und Rückkopplungsnetz aus 16 Verzögerungen; Bässe unter 150 Hz bleiben trocken.
import { SR, Zufall, biquad, stereo, type Stereo } from './core';
export type RaumWerte = { nachhall: number; vorlauf: number; hoehenHz: number; start: number };
export const HALLE: RaumWerte = { nachhall: 3.3, vorlauf: 0.03, hoehenHz: 3200, start: 5 };

export function raum(ein: Stereo, w: RaumWerte = HALLE): Stereo {
  const n = ein.l.length, z = new Zufall(w.start), aus = stereo(n);
  const eL = biquad(biquad(Float32Array.from(ein.l), 'hoch', 150), 'tief', 7000), eR = biquad(biquad(Float32Array.from(ein.r), 'hoch', 150), 'tief', 7000);
  // frühe Reflexionen
  for (let k = 0; k < 14; k++) {
    const t = 0.009 + 0.075 * Math.pow((k + z.n()) / 14, 1.2), g = 0.34 * Math.exp(-t / 0.045) * (z.n() < 0.5 ? -1 : 1);
    const dL = Math.round(t * SR), dR = Math.round((t + z.zw(-0.004, 0.004)) * SR), kreuz = z.zw(0.2, 0.8), fc = Math.exp((-2 * Math.PI * z.zw(2200, 4500)) / SR);
    let a = 0, b = 0;
    for (let i = Math.max(dL, dR); i < n; i++) {
      a += (1 - fc) * (eL[i - dL] * (1 - kreuz) + eR[i - dL] * kreuz - a); b += (1 - fc) * (eR[i - dR] * (1 - kreuz) + eL[i - dR] * kreuz - b);
      aus.l[i] += g * a; aus.r[i] += g * b;
    }
  }
  // Vorverzögerung und Zerstreuung durch Allpässe
  const zerstreue = (x: Float32Array, ds: number[]) => {
    const v = Math.round(w.vorlauf * SR), y = new Float32Array(n); y.set(x.subarray(0, n - v), v);
    for (const d of ds) { const p = new Float32Array(d); let j = 0; for (let i = 0; i < n; i++) { const a = p[j], u = y[i] + 0.62 * a; y[i] = a - 0.62 * u; p[j] = u; if (++j === d) j = 0; } }
    return y;
  };
  const iL = zerstreue(eL, [211, 347, 523, 797]), iR = zerstreue(eR, [229, 367, 491, 829]);
  const len = [1433, 1601, 1789, 1951, 2137, 2309, 2503, 2699, 2887, 3089, 3301, 3499, 3697, 3911, 4129, 4357], N = 16, M = 8192;
  const p = len.map(() => new Float32Array(M)), tp = new Float64Array(N), ho = new Float64Array(N), g = len.map((d) => Math.pow(10, (-3 * d) / SR / w.nachhall));
  // Höhendämpfung je Umlauf: bei hoehenHz halbe Nachhallzeit
  const al = len.map((d) => { const ziel = Math.pow(10, (-3 * d) / SR / w.nachhall), c = Math.cos((2 * Math.PI * w.hoehenHz) / SR); let lo = 0, hi = 0.95; for (let k = 0; k < 40; k++) { const a = (lo + hi) / 2, h = (1 - a) / Math.sqrt(1 - 2 * a * c + a * a); if (h > ziel) lo = a; else hi = a; } return lo; });
  const rate = len.map(() => z.zw(0.13, 0.55) * 2 * Math.PI / SR), ph = len.map(() => z.zw(0, 6.28)), y = new Float64Array(N), mod = new Float64Array(N);
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) for (let k = 0; k < N; k++) mod[k] = 5 + 4.5 * Math.sin(ph[k] + rate[k] * i);
    let su = 0;
    for (let k = 0; k < N; k++) {
      const d = len[k] + mod[k], di = d | 0, f = d - di, b = p[k], a0 = b[(i - di) & (M - 1)], a1 = b[(i - di - 1) & (M - 1)];
      const v = a0 + f * (a1 - a0); tp[k] += (1 - al[k]) * (v - tp[k]); ho[k] += 0.004 * (tp[k] - ho[k]); // ho: sehr langsamer Anteil fällt weg
      y[k] = (tp[k] - ho[k]) * g[k]; su += y[k];
    }
    su *= 2 / N; let oL = 0, oR = 0;
    for (let k = 0; k < N; k++) {
      p[k][i & (M - 1)] = y[k] - su + (k & 1 ? iR[i] : iL[i]) * ((k >> 1) & 1 ? -0.25 : 0.25);
      const s = (k >> 2) & 1 ? -1 : 1; if (k & 1) oR += s * y[k]; else oL += s * y[k];
    }
    aus.l[i] += 0.55 * (oL + 0.25 * oR); aus.r[i] += 0.55 * (oR + 0.25 * oL);
  }
  return aus;
}
