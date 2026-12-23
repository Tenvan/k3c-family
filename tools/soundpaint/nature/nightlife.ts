// Nacht: Grillen, Waldkauz, ferne Frösche.
import { SR, Zufall, type Mono, type Stereo, mono, sek, rosa, kurve, band, eins, filter, Svf, klemme } from '../dsp/field';
import { Buehne, wald } from '../dsp/stage';
import { laut, type Punkt } from './birds';

/** Eine Silbe: ein Flügelstrich, schnell anschwellend, Ton sinkt minimal ab */
function silbe(ziel: Mono, ab: number, z: Zufall, f: number, ms: number, g: number) {
  const n = Math.round((ms / 1000) * SR), N = ziel.length; let ph = z.von(0, 6.28); const f1 = f * z.mal(1.0025);
  for (let i = 0; i < n; i++) { const u = i / n; ph += (2 * Math.PI * f1 * (1.006 - 0.016 * u)) / SR; ziel[(ab + i) % N]! += g * Math.sin(ph) * Math.sin(Math.PI * u ** 0.8) ** 1.3 * (1 + 0.08 * z.gauss()); }
}
export function grillen(z: Zufall): Stereo {
  const n = sek(47), b = new Buehne(n, true);
  // Weinhähnchen: weiches, tiefes Zirpen um 2,7 kHz in Strophen; Grundstimme der Nacht
  for (const [f, pan, fern, g, rate, ab] of [[2690, -0.55, 0.35, 0.5, 47, 0.7], [2840, 0.6, 0.55, 0.55, 51, 1.4], [2570, 0.1, 0.8, 0.7, 44, 0.2]] as const) {
    const x = mono(n), laune = kurve(n, z, 0.12, true); let t: number = ab;
    while (t < n / SR - 1.2) {
      const d = z.von(0.55, 0.95), k = Math.round(d * rate), st = 0.75 + 0.2 * klemme(laune[sek(t)]!, -1.5, 1.5);
      for (let i = 0, tt = t; i < k; i++) { const u = i / k; silbe(x, sek(tt), z, f * (1 - 0.006 * u), 15.5, st * Math.min(1, 0.25 + u * 3.5, (1 - u) * 5 + 0.15) * z.mal(1.1)); tt += (1 / rate) * z.mal(1.025); }
      t += d + z.von(0.35, 1.3) * (z.roh() < 0.16 ? z.von(2.5, 6) : 1);
    }
    b.setze(filter(x, 'tp', 5000, 0.6, true), 0, { pan, fern, g, hall: 0.25 + 0.6 * fern });
  }
  // Feldgrillen: kurze Rufe aus drei bis vier Silben, jede in eigenem Takt, weiter weg
  for (let k = 0; k < 6; k++) {
    const x = mono(n), f = z.von(3950, 4450), takt = z.von(0.36, 0.62), s0 = z.ganz(3, 4), pan = z.von(-1, 1), fern = z.von(0.55, 0.92), laune = kurve(n, z, 0.1, true); let t = z.von(0, 1);
    while (t < n / SR - 0.4) {
      const g = klemme(0.7 + 0.45 * laune[sek(t)]!, 0, 1.3), si = s0 + (z.roh() < 0.12 ? -1 : 0);
      if (g > 0.12) for (let i = 0; i < si; i++) silbe(x, sek(t + i * 0.034 * z.mal(1.03)), z, f, 17 + 2 * i, g * (0.5 + 0.25 * i) * z.mal(1.1));
      t += takt * z.mal(1.045) + (z.roh() < 0.03 ? z.von(1, 4) : 0);
    }
    b.setze(x, 0, { pan, fern, g: 0.26, hall: 0.8 });
  }
  const s = b.fertig(wald(z), 0.9);
  // sehr ferner, verwaschener Grillenteppich und Nachtluft
  for (const q of [s.l, s.r]) { const w = kurve(n, z, 0.4, true), w2 = kurve(n, z, 9, true), c = eins(filter(rosa(n, z, true), 'bp', 3900, 6, true, 2)), u = eins(band(rosa(n, z, true), 120, 700, true)); for (let i = 0; i < n; i++) q[i]! += 0.006 * c[i]! * Math.exp(0.25 * w[i]! + 0.3 * w2[i]!) + 0.0045 * u[i]! * Math.exp(0.2 * w[i]!); }
  return s;
}
/** Waldkauz: langer Ruf, Pause, kurzer Laut, dann das bebende 'hu-huhuhuhuu' */
export function waldkauz(z: Zufall, v: number): Stereo {
  const f = z.von(760, 860), st = { ober2: 0.13, ober3: 0.05, atem: 0.16, zittern: 0.003 }, b = new Buehne(sek(v === 4 ? 3 : 8.5)), lage = { pan: z.von(-0.6, 0.6), fern: z.von(0.5, 0.68), g: 1, hall: 0.8 };
  const d = z.von(0.75, 1.05); let t = 0.05;
  b.setze(laut(z, [[0, f * 0.86, 0], [0.12, f * 0.97, 0.7], [d * 0.45, f * 1.03, 1], [d * 0.8, f * 0.99, 0.8], [d, f * 0.84, 0]], st), sek(t), lage);
  if (v !== 4) {
    t += d + z.von(1.7, 2.8); b.setze(laut(z, [[0, f * 0.85, 0], [0.05, f * 0.93, 0.5], [0.13, f * 0.86, 0]], st), sek(t), lage);
    t += 0.13 + z.von(0.3, 0.6); const p: Punkt[] = [[0, f * 0.88, 0]], stoesse = z.ganz(7, 10); let u = 0.04;
    for (let k = 0; k < stoesse; k++) { const s = z.von(0.062, 0.076), w = k / stoesse, g = 0.55 + 0.45 * w; p.push([u, f * (0.95 + 0.06 * w), g], [u + s * 0.6, f * (0.9 + 0.08 * w), g * (0.12 + 0.5 * w)]); u += s; }
    p.push([u + 0.12, f * 1.02, 1], [u + 0.55, f * 0.99, 0.75], [u + 0.85, f * 0.82, 0]);
    b.setze(laut(z, p, st), sek(t), lage);
  }
  return b.fertig(wald(z), 1.1);
}
/** Ein Quaken: Pulsfolge durch zwei Schallblasen-Resonanzen, die beim Aufblasen steigen. */
function quaken(z: Zufall, f1: number, f2: number, pulse: number, n: number): Mono {
  const x = mono(n), a = new Svf(), c = new Svf(); let p = 0, e = 0, naechst = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n; if (i >= naechst) { e = z.von(0.75, 1.1); naechst = i + (SR / (pulse * (1 + 0.5 * u))) * z.mal(1.04); p = i; }
    const puls = e * Math.exp(-(i - p) / SR / 0.0065) * Math.min(1, (i - p) / 40), h = Math.sin(Math.PI * u ** 0.7) ** 0.8;
    if ((i & 15) === 0) { a.setze(f1 * (0.92 + 0.14 * u), 7); c.setze(f2 * (0.95 + 0.08 * u), 6); }
    const roh = puls * h * (z.gauss() * 0.7 + Math.sin((2 * Math.PI * f1 * i) / SR)); a.lauf(roh); c.lauf(roh); x[i] = a.bp + 0.4 * c.bp;
  }
  return x;
}
/** Teichfrösche in der Ferne: mehrere Tiere antworten einander */
export function froesche(z: Zufall): Stereo {
  const D = z.von(5.5, 8), b = new Buehne(sek(D));
  for (let q = 0; q < 5; q++) {
    const f1 = z.von(480, 720), f2 = f1 * z.von(2.3, 2.9), pr = z.von(24, 38), pan = z.von(-0.9, 0.9), fern = z.von(0.6, 0.88), g = z.von(0.5, 1); let t = z.von(0, 1.6) + q * 0.35;
    while (t < D - 1) {
      for (let r = z.ganz(1, 4); r > 0 && t < D - 0.7; r--) { const d = z.von(0.22, 0.5); b.setze(quaken(z, f1, f2, pr, sek(d)), sek(t), { pan, fern, g, hall: 0.85 }); t += d + z.von(0.12, 0.3); }
      t += z.von(0.9, 2.6);
    }
  }
  return b.fertig(wald(z), 1.1);
}
/** Waldkauz und ferne Frösche über eine lange Runde verteilt; zwischen den Rufen ist es fast still. */
export function kauz(z: Zufall): Stereo {
  const n = sek(71), aus: Stereo = { l: mono(n), r: mono(n) };
  const lege = (s: Stereo, t: number, g: number) => { for (const k of ['l', 'r'] as const) for (let i = 0; i < s[k].length; i++) aus[k][(sek(t) + i) % n] += s[k][i] * g; };
  for (const [t, v, g] of [[3, 1, 1], [15.5, 4, 0.55], [33, 2, 0.8], [52.5, 4, 0.4], [58, 3, 0.65]] as const) lege(waldkauz(z, v), t, g);
  for (const [t, g] of [[22, 0.32], [44, 0.26]] as const) lege(froesche(z), t, g);
  for (const x of [aus.l, aus.r]) { const w = kurve(n, z, 0.3, true), luft = eins(band(rosa(n, z, true), 140, 800, true)); for (let i = 0; i < n; i++) x[i] += 0.004 * luft[i] * Math.exp(0.25 * w[i]); }
  return aus;
}
