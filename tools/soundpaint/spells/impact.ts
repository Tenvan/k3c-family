// Bausteine für wuchtige Einschläge: Druckschlag, Knall, Risse, Gesteinsbrocken. Wie in `parts.ts` hat jeder eine Spitze um 1.
import { SR, auf, eins, filter, kurve, mono, plus, rosa, sek, weiss, type Mono, type Zufall } from '../dsp/field';
import { schlage } from './parts';

/** Verlauf über die Dauer des Bausteins, u = 0 bis 1. */
type Verlauf = (u: number) => number;

/** Weiches Ende (20 ms), damit nichts knackt. */
const weich = (y: Mono): Mono => { const n = y.length, w = sek(0.02); return y.map((x, i) => x * Math.min(1, (n - 1 - i) / w)); };

export interface Druck { /** Zeit (s), in der die Höhe fällt */ fall: number; /** Sättigung: trägt den Schlag über Obertöne auf kleine Lautsprecher */ satt: number; /** so lange (s) steht er voll, bevor er ausklingt */ halt: number; /** Anstieg (s) */ an?: number; /** Schwanken der Höhe */ wank?: number }

/** Druckschlag: gesättigter Sinus, dessen Höhe von `von` auf `bis` Hz fällt. */
export function druck(z: Zufall, von: number, bis: number, t60: number, o: Druck): Mono {
  const n = sek(o.halt + t60 * 1.15), y = mono(n), wank = kurve(n, z, 7), an = o.an ?? 0.001; let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; ph += (2 * Math.PI * (bis + (von - bis) * Math.exp(-t / o.fall)) * (1 + (o.wank ?? 0.02) * wank[i])) / SR;
    y[i] = Math.tanh(o.satt * Math.sin(ph) * Math.exp((-6.908 * Math.max(0, t - o.halt)) / t60)) * (t < an ? 0.5 - 0.5 * Math.cos((Math.PI * t) / an) : 1);
  }
  return auf(weich(y));
}

/** Knall: breites Rauschen, dessen Höhen zuerst verschwinden; Tiefpass von `von` auf `bis` Hz, tau = Abklingen, an = Anstieg (s). */
export function knall(z: Zufall, von: number, bis: number, tau: number, an = 0.0008): Mono {
  const n = sek(tau * 7), lage = mono(n);
  for (let i = 0; i < n; i++) lage[i] = bis + (von - bis) * Math.exp(-i / SR / (0.6 * tau));
  const r = eins(filter(rosa(n, z), 'tp', lage, 0.6, false, 2));
  return auf(weich(r.map((x, i) => { const t = i / SR; return Math.tanh(0.8 * x) * Math.exp(-t / tau) * Math.min(1, t / an); })));
}

export interface Risse { /** Länge eines Impulses (ms) */ ms: [number, number]; tp: Verlauf; hp: number; /** > 0 hebt die leisen Impulse an die lauten heran */ dicht?: number }

/** Risse: unregelmäßige Rauschimpulse, `dichte` je Sekunde. Dicht genug reißt es, statt zu klopfen. */
export function risse(z: Zufall, dauer: number, dichte: Verlauf, h: Verlauf, o: Risse): Mono {
  const n = sek(dauer), x = mono(n), r = weiss(n, z); let t = 0;
  while (t < n) {
    const u = t / n, l = Math.max(8, Math.round((z.von(...o.ms) / 1000) * SR)), g = z.wahl([-1, 1]) * (1 - 0.985 * z.roh()) ** -0.5 * h(u), ab = Math.floor(t);
    for (let i = 0; i < l && ab + i < n; i++) x[ab + i] += g * (0.5 + 2 * r[ab + i]) * Math.exp((-4 * i) / l) * Math.min(1, i / 4);
    t += z.warte(Math.max(2, dichte(u))) * SR;
  }
  const lage = mono(n); for (let i = 0; i < n; i++) lage[i] = o.tp(i / n);
  const y = eins(filter(filter(x, 'hp', o.hp, 0.6), 'tp', lage, 0.6, false, 2)), k = o.dicht ?? 0;
  return auf(weich(k > 0 ? y.map((v) => Math.tanh(k * v)) : y));
}

/** Brocken aus Stein: dumpf, kurz, geräuschhaft; f = Lage des Körpers. */
export function brocken(z: Zufall, f: number): Mono {
  const k = schlage(z, z.von(1.5, 4), [1, 1.47, 2.09, 2.83, 3.9].map((r, i) => ({ f: f * r * z.mal(1.06), t60: z.von(0.03, 0.07) * (1 - 0.12 * i), a: 1 - 0.15 * i })));
  const s = knall(z, f * 7, f * 2, z.von(0.012, 0.03)), y = mono(Math.max(k.length, s.length));
  return auf(plus(plus(y, k, 0, 0.6), s, 0, 0.8));
}
