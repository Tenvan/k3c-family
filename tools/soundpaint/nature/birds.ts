// Vogelstimmen: jeder Laut ist ein Tonhöhenverlauf mit eigener Lautstärke, dazu Zittern, schwache Obertöne und etwas Atem.
import { SR, Zufall, type Mono, type Stereo, mono, sek, rosa, kurve, band, moden, stoss, plus, eins, auf, klemme, Svf } from '../dsp/field';
import { Buehne, wald } from '../dsp/stage';

/** Stützpunkt: Zeit in s, Tonhöhe in Hz, Lautstärke 0..1 */
export type Punkt = [number, number, number];
export interface Stimme { ober2?: number; ober3?: number; atem?: number; zittern?: number; triller?: [number, number]; rauh?: number }
export function laut(z: Zufall, p: Punkt[], o: Stimme = {}): Mono {
  const T = p[p.length - 1]![0], n = sek(T) + 1, y = mono(n), zit = kurve(n, z, 38), langs = kurve(n, z, 9), laerm = new Svf();
  const o2 = o.ober2 ?? 0.05, o3 = o.ober3 ?? 0.012, at = o.atem ?? 0.05, c = o.zittern ?? 0.0025, phT = z.von(0, 6.28);
  let ph = z.von(0, 6.28), k = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; while (k < p.length - 2 && t > p[k + 1]![0]) k++;
    const [t0, f0, a0] = p[k]!, [t1, f1, a1] = p[k + 1]!, u = klemme((t - t0) / (t1 - t0), 0, 1), w = 0.5 - 0.5 * Math.cos(Math.PI * u);
    let f = f0 * (f1 / f0) ** (0.35 * u + 0.65 * w) * (1 + c * zit[i]! + c * 1.2 * langs[i]!), a = a0 + (a1 - a0) * w;
    if (o.triller) { const s = Math.sin(2 * Math.PI * o.triller[0] * t + phT); f *= 1 + o.triller[1] * s; a *= 1 + 0.35 * s; }
    a *= 1 + 0.06 * zit[i]! + 0.1 * langs[i]!; ph += (2 * Math.PI * f) / SR;
    if ((i & 7) === 0) laerm.setze(f, 5); laerm.lauf(z.gauss());
    const rauh = o.rauh ? 1 + o.rauh * z.gauss() : 1;
    y[i] = a * (Math.sin(ph) * rauh + o2 * a * Math.sin(2 * ph + 0.6) + o3 * a * Math.sin(3 * ph) + at * laerm.bp);
  }
  const r = Math.min(sek(0.004), n >> 1); for (let i = 0; i < r; i++) { y[i]! *= i / r; y[n - 1 - i]! *= i / r; }
  return y;
}
/** Laute hintereinander: [Pause davor, Laut, Pegel] */
export function folge(teile: [number, Mono, number][]): Mono {
  let n = 0; for (const [p, x] of teile) n += Math.max(0, sek(p)) + x.length;
  const y = mono(n + 10); let t = 0; for (const [p, x, g] of teile) { t += sek(p); plus(y, x, t, g); t += x.length; } return y;
}

// ---- Amsel: ruhige Flötentöne (1,6 bis 2,9 kHz), am Ende leises hohes Zwitschern. Jeder Vogel hat eigene Motive. ----
type Motiv = { f: number; d: number; biegung: number; welle: number; p: number; triller: boolean }[];
export function amselMotive(z: Zufall, zahl = 6): Motiv[] {
  const stufen = [1620, 1790, 1930, 2080, 2260, 2430, 2620, 2840].map((f) => f * z.mal(1.03));
  return Array.from({ length: zahl }, () => {
    let i = z.ganz(1, 6); return Array.from({ length: z.ganz(3, 6) }, () => { i = klemme(i + z.wahl([-3, -2, -1, 1, 2, 3]), 0, 7); return { f: stufen[i]!, d: z.von(0.09, 0.3), biegung: z.roh() < 0.3 ? z.wahl([-1, 1]) * z.von(0.1, 0.2) : z.von(-0.07, 0.08), welle: z.roh() < 0.28 ? z.von(0.05, 0.12) : 0, p: z.von(0.015, 0.09), triller: z.roh() < 0.13 }; });
  });
}
export function amsel(z: Zufall, motive: Motiv[]): Mono {
  const teile: [number, Mono, number][] = [];
  for (const t of z.wahl(motive)) {
    const f = t.f * z.mal(1.006), d = t.d * z.mal(1.06), b = t.biegung, a = z.von(0.75, 1);
    const p: Punkt[] = [[0, f * (1 - b), 0], [d * 0.16, f * (1 - 0.4 * b), a * 0.85], [d * 0.38, f * (1 + 0.1 * b + t.welle), a], [d * 0.62, f * (1 + 0.4 * b - t.welle), a * (t.welle ? 0.7 : 0.97)], [d * 0.86, f * (1 + b), a * 0.6], [d, f * (1 + 1.5 * b), 0]];
    teile.push([t.p * z.mal(1.15), laut(z, p, { ober2: 0.07, ober3: 0.02, atem: 0.05, triller: t.triller ? [z.von(26, 38), 0.045] : undefined }), 1]);
  }
  if (z.roh() < 0.8) for (let k = z.ganz(4, 9), f = z.von(3300, 4600); k > 0; k--) { // Anhängsel
    const d = z.von(0.025, 0.075), g = f * z.mal(1.16); teile.push([z.von(0.008, 0.035), laut(z, [[0, g * z.von(0.85, 1.25), 0], [d * 0.4, g, 1], [d, g * z.von(0.75, 1.2), 0]], { atem: 0.12, zittern: 0.006 }), z.von(0.1, 0.24)]);
  }
  return folge(teile);
}
// ---- Buchfink: abfallender Schlag, wird schneller und lauter, endet mit einem Schnörkel. ----
export function buchfink(z: Zufall, art: number): Mono {
  const teile: [number, Mono, number][] = [], zg = new Zufall(`fink${art}`), h = zg.von(0.94, 1.05);
  const lagen = z.mal(1.025), ganz = z.roh() < 0.8; // manchmal bricht er vor dem Schnörkel ab
  const phasen = [{ zahl: zg.ganz(2, 4) + z.ganz(0, 2), d: 0.075, p: 0.06, o: 4600, u: 3300, g: 0.4 }, { zahl: zg.ganz(3, 5) + z.ganz(0, 3), d: 0.058, p: 0.042, o: 4100, u: 2650, g: 0.65 }, { zahl: zg.ganz(2, 4) + z.ganz(0, 2), d: 0.066, p: 0.036, o: 3350, u: 2150, g: 0.9 }];
  for (const ph of phasen) for (let k = 0; k < ph.zahl; k++) {
    const s = 1 - 0.022 * k, d = ph.d * z.mal(1.05), o = ph.o * lagen * h * s * z.mal(1.008), u = ph.u * h * s * z.mal(1.02) * z.mal(1.008);
    teile.push([ph.p * z.mal(1.08), laut(z, [[0, u * 1.12, 0], [d * 0.18, o, 0.8], [d * 0.45, (o + u) / 2, 1], [d * 0.8, u, 0.7], [d, u * 0.96, 0]], { atem: 0.09, zittern: 0.004 }), ph.g * z.mal(1.08)]);
  }
  if (!ganz) return folge(teile);
  const f = 2300 * h * z.mal(1.01);
  teile.push([0.035, laut(z, [[0, f * 1.3, 0], [0.03, f, 0.9], [0.075, f * 1.75, 1], [0.11, f * 1.55, 0.9], [0.15, f * 0.98, 0.9], [0.2, f * 0.86, 0]], { atem: 0.1, triller: [58, 0.05] }), 1]);
  if (art % 2) teile.push([0.02, laut(z, [[0, f * 1.6, 0], [0.025, f * 1.9, 0.6], [0.07, f * 1.3, 0]], {}), 0.5]);
  return folge(teile);
}
// ---- Rotkehlchen: feine perlende Läufe, Wechsel zwischen sehr hoch und mittel, meist fallend. ----
export function rotkehlchen(z: Zufall): Mono {
  const teile: [number, Mono, number][] = []; let hoch = z.roh() < 0.65;
  for (let s = z.ganz(3, 5); s > 0; s--, hoch = !hoch) {
    const zahl = z.ganz(2, hoch ? 5 : 8); let f = hoch ? z.von(4600, 5900) : z.von(2700, 3900); const fall = z.von(0.9, 1.02), g = hoch ? 0.4 : 0.85, dd = z.von(0.03, 0.11);
    for (let k = 0; k < zahl; k++) {
      const d = dd * z.mal(1.15), a = f * z.von(0.92, 1.14), b = f * z.von(0.86, 1.1);
      teile.push([k ? z.von(0.008, 0.03) : z.von(0.03, 0.12), laut(z, [[0, a, 0], [d * 0.25, f, 0.8], [d * 0.6, f * z.von(0.97, 1.03), 1], [d, b, 0]], { ober2: 0.03, atem: 0.06, triller: z.roh() < 0.2 ? [z.von(35, 60), 0.05] : undefined }), g * z.mal(1.2) * (1 - (0.4 * k) / zahl)]);
      f *= fall * z.mal(1.03);
    }
  }
  return folge(teile);
}
export function kuckuck(z: Zufall, f: number): Mono {
  const r = (g: number, d: number, a: number) => laut(z, [[0, g * 0.93, 0], [0.035, g * 1.01, a], [d * 0.6, g, a * 0.9], [d * 0.85, g * 0.975, a * 0.45], [d, g * 0.93, 0]], { ober2: 0.1, ober3: 0.03, atem: 0.1, zittern: 0.0015 });
  const g = f * z.mal(1.004); return folge([[0, r(g, 0.17 * z.mal(1.04), 0.95), 1], [0.13 * z.mal(1.05), r(g * 0.815 * z.mal(1.004), 0.25 * z.mal(1.04), 1), 1]]);
}
/** Ringeltaube: warmes, hauchiges Gurren in fünf Silben */
export function taube(z: Zufall, f: number): Mono {
  const s = (g: number, d: number, a: number) => laut(z, [[0, g * 0.9, 0], [d * 0.25, g, a], [d * 0.65, g * 1.02, a * 0.9], [d, g * 0.9, 0]], { ober2: 0.16, ober3: 0.05, atem: 0.22, zittern: 0.004, triller: [z.von(21, 25), 0.008] });
  return folge([[0, s(f * 0.94, 0.22, 0.6), 1], [0.09, s(f * 1.07, 0.52, 1), 1], [0.07, s(f, 0.42, 0.85), 1], [0.17, s(f * 1.01, 0.2, 0.7), 1], [0.07, s(f * 0.95, 0.27, 0.6), 1]].map(([p, x, g]) => [(p as number) * z.mal(1.06), x, g]) as [number, Mono, number][]);
}
/** Buntspecht: Trommelwirbel auf hohlem Ast, wird schneller und verklingt */
export function specht(z: Zufall, holz: number): Mono {
  const zahl = z.ganz(11, 16), x = mono(sek(1.1)); let t = 0.005, p = 0.056 * z.mal(1.05);
  for (let k = 0; k < zahl; k++) { const u = k / zahl; plus(x, stoss(z.von(0.5, 0.75), z, 0.4), sek(t), (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.2))) * (1 - 0.55 * u) * z.mal(1.12)); t += p * z.mal(1.03); p *= 0.968; }
  return auf(moden(x, [[1, 0.075, 1], [1.62, 0.05, 0.9], [2.44, 0.035, 0.7], [3.7, 0.02, 0.45], [5.6, 0.012, 0.25]].map(([k, q, a]) => ({ f: holz * k!, t60: q!, a: a! }))));
}

/** Zeitplan eines Vogels: wiederholt Strophen mit unregelmäßigen Pausen, macht auch längere Pausen */
function plan(z: Zufall, n: number, pause: [number, number], lang: number, f: () => Mono, set: (x: Mono, ab: number) => void, ab = z.von(0, pause[1])) {
  let t = ab; for (; t < n / SR - 1.2; ) { const x = f(); set(x, sek(t)); t += x.length / SR + z.von(...pause) * (z.roh() < lang ? 2.3 : 1); }
}
const waldluft = (n: number, z: Zufall, g: number): Stereo => { // kaum hörbares Atmen des Waldes, damit die Pausen nicht tot klingen
  const e = () => { const w = kurve(n, z, 0.3, true), y = eins(band(rosa(n, z, true), 180, 1300, true)); for (let i = 0; i < n; i++) y[i]! *= g * Math.exp(0.25 * w[i]!); return y; }; return { l: e(), r: e() };
};
/** weit entfernte, nicht einzeln erkennbare Vögel, fast nur Hall */
function fernchor(b: Buehne, z: Zufall, n: number, rate: number, g: number) {
  const m = amselMotive(z, 9); let t = 0;
  while ((t += z.warte(rate)) < n / SR) { const x = z.roh() < 0.6 ? amsel(z, m) : rotkehlchen(z); b.setze(x, sek(t), { pan: z.von(-1, 1), fern: z.von(0.75, 0.95), g: g * z.mal(1.6), hall: 1 }); }
}
export function voegelMorgen(z: Zufall): Stereo {
  const n = sek(60), b = new Buehne(n, true), m1 = amselMotive(z), m2 = amselMotive(z), kk = 655, tb = 492;
  plan(z, n, [2.6, 6], 0.25, () => amsel(z, m1), (x, t) => b.setze(x, t, { pan: -0.35, fern: 0.22, g: 0.8 }), 1.5);
  plan(z, n, [4, 8], 0.3, () => amsel(z, m2), (x, t) => b.setze(x, t, { pan: 0.7, fern: 0.62, g: 0.85 }), 5);
  plan(z, n, [5, 10], 0.3, () => rotkehlchen(z), (x, t) => b.setze(x, t, { pan: 0.3, fern: 0.4, g: 0.42 }), 9);
  for (const [ab, zahl] of [[14, 6], [44, 5]] as const) for (let k = 0, t = ab; k < zahl; k++, t += 1.32 * z.mal(1.03)) b.setze(kuckuck(z, kk), sek(t), { pan: -0.75, fern: 0.8, g: 0.42, hall: 1 });
  for (let k = 0, t = 27; k < 3; k++, t += 2.75 * z.mal(1.03)) b.setze(taube(z, tb), sek(t), { pan: 0.5, fern: 0.55, g: 0.24 });
  fernchor(b, z, n, 0.55, 0.42);
  const s = b.fertig(wald(z)), w = waldluft(n, z, 0.0035); plus(s.l, w.l); plus(s.r, w.r); return s;
}
export function voegelTag(z: Zufall): Stereo {
  const n = sek(58), b = new Buehne(n, true), m = amselMotive(z);
  plan(z, n, [9, 15], 0.35, () => buchfink(z, 1), (x, t) => b.setze(x, t, { pan: 0.4, fern: 0.28, g: 0.62 }), 3);
  plan(z, n, [13, 20], 0.3, () => buchfink(z, 2), (x, t) => b.setze(x, t, { pan: -0.8, fern: 0.66, g: 0.7 }), 9.5);
  plan(z, n, [13, 22], 0.2, () => rotkehlchen(z), (x, t) => b.setze(x, t, { pan: -0.3, fern: 0.45, g: 0.36 }), 13);
  plan(z, n, [15, 25], 0.2, () => amsel(z, m), (x, t) => b.setze(x, t, { pan: 0.1, fern: 0.72, g: 0.75 }), 19);
  for (const t of [7, 24.5, 46]) b.setze(specht(z, 640), sek(t + z.von(-1, 1)), { pan: 0.75, fern: 0.6, g: 0.55, hall: 0.9 });
  for (const [ab, zahl] of [[16, 3], [49, 2]] as const) for (let k = 0, t = ab; k < zahl; k++, t += 2.8 * z.mal(1.03)) b.setze(taube(z, 478), sek(t), { pan: -0.5, fern: 0.45, g: 0.25 });
  for (let k = 0, t = 34; k < 5; k++, t += 1.36 * z.mal(1.03)) b.setze(kuckuck(z, 640), sek(t), { pan: 0.85, fern: 0.82, g: 0.4, hall: 1 });
  fernchor(b, z, n, 0.12, 0.35);
  const s = b.fertig(wald(z)), w = waldluft(n, z, 0.0035); plus(s.l, w.l); plus(s.r, w.r); return s;
}
