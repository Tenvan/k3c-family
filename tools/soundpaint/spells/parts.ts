// Bausteine der Zauberklänge: Atem und Luftzug, Flammen, dumpfer Aufprall, Knistern, Eis und Glas, Eisen, Donner. Jeder Baustein hat
// eine Spitze um 1, die Lautheit regelt der Zauber; alles bleibt unter etwa 5 kHz weich, nichts zischt.
import { SR, Zufall, auf, eins, filter, klemme, kurve, mono, moden, plus, rosa, sek, stoss, type Mode, type Mono, type Stereo } from '../dsp/field';
import type { Stereo as Fertig } from '../dsp/core';
import { Buehne } from '../dsp/stage';
import { korn } from '../nature/weather';

/** Verlauf über die Dauer des Bausteins, u = 0 bis 1. */
type Verlauf = (u: number) => number;

/** Hüllkurven: schwellend (Ansaugen), Bauch (Vorbeiflug), klingend (nach einem Schlag). */
export const schwelle = (hoch = 2, sockel = 0, weg = 0.12): Verlauf => (u) => (sockel + (1 - sockel) * u ** hoch) * klemme(u / 0.05, 0, 1) * klemme((1 - u) / weg, 0, 1);
export const bauch = (mitte = 0.4): Verlauf => (u) => Math.sin(Math.PI * u ** (Math.log(0.5) / Math.log(mitte))) ** 1.6;
export const klang = (fall = 4, an = 0.012): Verlauf => (u) => klemme(u / an, 0, 1) * Math.exp(-fall * u) * klemme((1 - u) / 0.25, 0, 1);
export const gleite = (von: number, bis: number): Verlauf => (u) => von * (bis / von) ** u;

/** Luftzug: rosa Rauschen in einem breiten, wandernden Band, das unregelmäßig flattert wie echter Wind. */
export function hauch(z: Zufall, dauer: number, f: Verlauf, h: Verlauf, o: { q?: number; flattern?: number; rate?: number } = {}): Mono {
  const n = sek(dauer), w = kurve(n, z, o.rate ?? 13), lage = mono(n);
  for (let i = 0; i < n; i++) lage[i] = f(i / n) * Math.exp(0.1 * w[i]);
  const y = eins(filter(rosa(n, z), 'bp', lage, o.q ?? 0.7, false, 2));
  return y.map((x, i) => 0.28 * x * h(i / n) * Math.exp((o.flattern ?? 0.25) * w[i]));
}

/** Flammen: tiefes Bullern, das 5- bis 14-mal je Sekunde umschlägt, mit etwas Luft darüber. */
export function flamme(z: Zufall, dauer: number, h: Verlauf): Mono {
  const n = sek(dauer), a = kurve(n, z, 6), b = kurve(n, z, 14), lage = mono(n), stark = mono(n);
  for (let i = 0; i < n; i++) { stark[i] = Math.exp(0.45 * a[i] + 0.3 * b[i]); lage[i] = klemme(330 * stark[i] ** 0.7, 120, 1100); }
  const tief = eins(filter(filter(rosa(n, z), 'tp', lage, 0.6, false, 2), 'hp', 75)), luft = eins(filter(rosa(n, z), 'bp', 900, 0.5));
  return tief.map((x, i) => (0.26 * x + 0.06 * luft[i]) * stark[i] * h(i / n));
}

/** Dumpfer Aufprall: Ton mit fallender Höhe, zwei Obertöne und ein kurzer Stoß Erde. */
export function bums(z: Zufall, f: number, t60: number, erde = 0.5): Mono {
  const n = sek(t60 * 1.3 + 0.05), y = mono(n), staub = eins(filter(rosa(n, z), 'tp', 420, 0.6, false, 2));
  for (const [r, a, k] of [[1, 1, 1], [1.62, 0.55, 0.6], [2.3, 0.34, 0.4]]) {
    let ph = z.von(-0.2, 0.2);
    for (let i = 0; i < n; i++) { const t = i / SR; ph += (2 * Math.PI * f * r * (1 + 0.7 * Math.exp(-t / 0.035))) / SR; y[i] += a * Math.sin(ph) * Math.exp((-6.908 * t) / (t60 * k)); }
  }
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (y[i] + erde * staub[i] * Math.exp(-t / (0.12 * t60 + 0.02))) * Math.min(1, t / 0.003) * Math.min(1, (n - i) / 900); }
  return auf(y);
}

/** Knistern von Glut: Risse, deren Dichte (je Sekunde) dem Verlauf folgt; viele leise, wenige laute. */
export function knistern(z: Zufall, dauer: number, dichte: Verlauf): Mono {
  const n = sek(dauer), x = mono(n), ende = n - sek(0.03); let t = 0;
  while (t < ende) {
    t += z.warte(Math.max(1, dichte(t / n))) * SR; if (t >= ende) break;
    const g = 0.1 * (1 - z.roh() * 0.97) ** -0.6, f = z.von(900, 3000);
    korn(x, Math.floor(t), z, f, z.von(0.3, 1.2), g * 2, 1); korn(x, Math.floor(t), z, f * z.von(0.3, 0.5), z.von(1.2, 4), g, 2.2);
  }
  return auf(filter(x, 'tp', 5500, 0.6));
}

/** Schlägt einen Körper an: Eigenschwingungen f, Nachklang t60, Stärke a; jede leicht verstimmt. */
export const schlage = (z: Zufall, ms: number, m: readonly Mode[]): Mono => {
  const t = Math.max(...m.map((x) => x.t60));
  return auf(moden(stoss(ms, z, 0.4), m.map((x) => ({ f: x.f * z.mal(1.012), t60: x.t60 * z.mal(1.08), a: x.a * z.von(0.8, 1.2) })), sek(t * 1.1 + 0.02)));
};

/** Springendes Eis: heller, kurzer Bruch mit etwas Körper. */
export const splitter = (z: Zufall, f: number): Mono => schlage(z, z.von(0.3, 0.8), [{ f: f * 0.42, t60: 0.05, a: 0.7 }, { f, t60: 0.11, a: 1 }, { f: f * 1.63, t60: 0.08, a: 0.6 }, { f: f * 2.41, t60: 0.05, a: 0.35 }]);

/** Klingendes Glas: weicher Ansatz, jeder Teilton ein leicht verstimmtes Paar, das langsam schwebt. */
export function glas(z: Zufall, f: number, t60: number, an = 0.012): Mono {
  const n = sek(t60 * 1.05), y = mono(n);
  for (const [r, a, k] of [[1, 1, 1], [2.32, 0.3, 0.5], [4.25, 0.1, 0.25]]) for (const v of [-1, 1]) {
    const w = (2 * Math.PI * (f * r + v * z.von(0.4, 1.3))) / SR, ph = z.von(0, 6.28);
    for (let i = 0; i < n; i++) { const t = i / SR; y[i] += a * Math.sin(w * i + ph) * Math.exp((-6.908 * t) / (t60 * k)); }
  }
  for (let i = 0; i < n; i++) y[i] *= Math.min(1, i / SR / an) * Math.min(1, (n - i) / 2400);
  return auf(y);
}

/** Eisen auf Eisen: die hellen Schwingungen eines harten, sehr kurzen Stoßes; sie geben dem Schlag seine Kante. */
const klirren = (z: Zufall, t60: number, k = 1): Mono => schlage(z, 0.1, [[2140, 1, 1], [2870, 0.9, 0.95], [3690, 0.7, 0.8], [4720, 0.5, 0.6], [6150, 0.32, 0.35]].map(([f, t, a]) => ({ f: f * k, t60: t60 * t, a })));

/** Schlag auf einen Schild: Brett aus Holz mit eisernem Buckel; tief < 1 macht ihn größer. */
export function schild(z: Zufall, tief = 1, eisen = 0.5): Mono {
  const holz = schlage(z, 2, [{ f: 122, t60: 0.2, a: 0.8 }, { f: 208, t60: 0.17, a: 1 }, { f: 335, t60: 0.13, a: 0.9 }, { f: 540, t60: 0.09, a: 0.7 }].map((m) => ({ ...m, f: m.f * tief })));
  const buckel = schlage(z, 0.35, [{ f: 710, t60: 0.45, a: 1 }, { f: 1190, t60: 0.42, a: 0.8 }, { f: 1930, t60: 0.28, a: 0.5 }, { f: 2890, t60: 0.17, a: 0.28 }].map((m) => ({ ...m, f: m.f * tief })));
  const hell = klirren(z, 0.4, tief), y = mono(Math.max(holz.length, buckel.length, hell.length));
  return auf(plus(plus(plus(y, holz), buckel, 0, eisen), hell, 0, 1.15 * eisen));
}

/** Schwere Eisenplatte: dunkel und lang, die hohen Schwingungen verklingen zuerst; hell = Anteil der Kante beim Schlag. */
export function platte(z: Zufall, f: number, t60: number, hell = 0.6): Mono {
  const y = schlage(z, 0.45, [[1, 0.8, 1], [1.48, 0.85, 0.9], [2.14, 1, 0.85], [2.93, 1, 0.8], [4.1, 0.95, 0.7], [5.6, 0.85, 0.58], [7.7, 0.65, 0.44], [10.4, 0.45, 0.3]].map(([r, a, k]) => ({ f: f * r, t60: t60 * k, a })));
  return auf(plus(y, klirren(z, 0.42 * t60, (f / 165) ** 0.25), 0, hell));
}

/** Donner: Krachen aus vielen dicht folgenden Schlägen (nah = 1), danach rollendes Grollen, das dunkler wird. */
export function donner(z: Zufall, dauer: number, nah: number): Mono {
  const n = sek(dauer), wog = kurve(n, z, 5), lage = mono(n), y = mono(n), krach = eins(filter(filter(rosa(n, z), 'tp', 1900, 0.6), 'hp', 160));
  for (let i = 0; i < n; i++) lage[i] = 110 + 700 * nah * Math.exp(-i / SR / 0.22);
  const roll = eins(filter(filter(rosa(n, z), 'tp', lage, 0.7, false, 2), 'hp', 45));
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] = 0.32 * roll[i] * Math.exp((-5 * t) / dauer + 0.3 * wog[i] * Math.min(1, t / 0.6)) * Math.min(1, t / (0.004 + 0.12 * (1 - nah))) + 0.5 * nah * krach[i] * Math.exp(-t / 0.055) * Math.min(1, t / 0.002); }
  for (let k = 0; k < 26 * nah; k++) korn(y, sek(z.roh() ** 2 * 0.16), z, z.von(400, 2400), z.von(1, 4), 0.9 * nah * z.von(0.4, 1), 1);
  return y.map((x, i) => x * Math.min(1, (n - i) / sek(dauer * 0.25)));
}

/** Legt einen fertigen Stereoklang (Harfe, Glocke, Streicher, Trommel) auf die Bühne, auf Spitze g gebracht. */
export function lege(b: Buehne, s: Fertig, g: number, hall = 0.2): void {
  let m = 0; for (const x of [s.l, s.r]) for (const v of x) m = Math.max(m, Math.abs(v));
  const k = g / (m || 1), wie = (x: Float32Array) => Float64Array.from(x, (v) => v * k);
  const l = wie(s.l), r = wie(s.r);
  plus(b.trocken.l, l); plus(b.trocken.r, r); plus(b.hall, l, 0, 0.21 * hall); plus(b.hall, r, 0, 0.21 * hall);
}

/** Baut einen Zauber auf einer Bühne und schneidet ihn mit weichem Ende auf seine Dauer. */
export function szene(dauer: number, raum: Stereo, bau: (b: Buehne) => void): Stereo {
  const n = sek(dauer), b = new Buehne(n), weg = sek(Math.min(0.5, dauer * 0.22)); bau(b);
  const s = b.fertig(raum), ende = (x: Mono) => x.slice(0, n).map((v, i) => v * (i > n - weg ? 0.5 + 0.5 * Math.cos((Math.PI * (i - n + weg)) / weg) : 1));
  return { l: ende(s.l), r: ende(s.r) };
}
