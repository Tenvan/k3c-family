// Eiswall (B-1430): Frost wächst knisternd aus dem Boden. Bausteine für brechendes Eis: Haarriss, Rissfolge (nach jedem großen Bruch folgen
// viele kleine, erst dicht, dann immer seltener), Risskette („krrrk“), tiefer Bruch, kalter Hauch, Glasglanz. Kein Baustein hat eine Tonhöhe,
// die man nachsingen könnte.
import { SR, Zufall, auf, eins, filter, klemme, kurve, mono, rosa, sek, weiss, type Mono, type Stereo } from '../dsp/field';
import { nah } from '../dsp/stage';
import { szene } from './parts';

type Zeit = (t: number) => number;

/**
 * Ein Haarriss: ein einziger Druckstoß um `f` Hz (Ricker-Welle, breit wie das ganze Spektrum darum), dahinter ein paar Zehntel
 * Millisekunden Splittern und bei `glanz` > 0 das sofort verschluckte Nachschwingen einer dünnen Eiskante (unter 12 ms).
 */
function haarriss(ziel: Mono, ab: number, z: Zufall, f: number, g: number, glanz = 0): void {
  const vor = Math.ceil((0.9 * SR) / f), n = vor + Math.round(SR * (0.0022 + 3 / f)), v = z.roh() < 0.5 ? -1 : 1, k1 = Math.exp(-f / 1.6 / SR);
  const kante = glanz > 0 ? [f * z.von(1.15, 1.5), f * z.von(1.7, 2.3)].filter((x) => x < 11000).map((x) => ({ w: (2 * Math.PI * x) / SR, ph: z.von(0, 6.28), t: z.von(0.0011, 0.0026), a: glanz * z.von(0.4, 1) })) : [];
  let e = 1, lp = 0; const laenge = kante.length > 0 ? Math.max(n, vor + sek(0.014)) : n;
  for (let i = 0; i < laenge && ab + i < ziel.length; i++) {
    const t = (i - vor) / SR, u = (Math.PI * f * t) ** 2; let y = v * (1 - 2 * u) * Math.exp(-u);
    if (t >= 0) { lp += 0.55 * (z.gauss() - lp); y += 0.55 * lp * e; e *= k1; for (const m of kante) y += m.a * Math.sin(m.w * (i - vor) + m.ph) * Math.exp(-t / m.t) * Math.min(1, t / 0.00012); }
    if (ab + i >= 0) ziel[ab + i] += g * y * Math.min(1, (laenge - i) / 24);
  }
}

/** Stärke eines Risses: Potenzgesetz wie bei echten Brüchen, viele leise und wenige laute; 1 ist der lauteste. */
const staerke = (z: Zufall, b = 0.62, rest = 0.006): number => (rest / (1 - z.roh() * (1 - rest))) ** b;

/** Rissfolge: Haarrisse mit der Dichte `rate(t)` je Sekunde. Große Risse klingen tiefer als kleine; `f` ist die Lage der kleinen. */
function rissfolge(z: Zufall, dauer: number, rate: Zeit, o: { f: Zeit; laut?: Zeit; glanz?: number; b?: number; streu?: number }): Mono {
  const x = mono(sek(dauer) + 900); let t = 0;
  for (;;) {
    t += z.warte(Math.max(2, rate(t))); if (t >= dauer) return x;
    if (rate(t) < 2 && z.roh() > rate(t) / 2) continue;
    const g = staerke(z, o.b), f = klemme(o.f(t) * (0.55 + 0.45 * (1 - g)) * z.mal(o.streu ?? 1.35), 700, 9500);
    haarriss(x, sek(t), z, f, g * (o.laut?.(t) ?? 1), z.roh() < 0.35 ? (o.glanz ?? 0) : 0);
  }
}

/** Dichte nach einem Bruch (Omori): anfangs `k` je Sekunde, nach `c` Sekunden deutlich seltener. */
const nachbeben = (k: number, c: number, p = 1.6) => (t: number): number => (t < 0 ? 0 : k / (1 + t / c) ** p);

/**
 * Risskette: Ein Riss läuft durchs Eis („krrrk“) und stockt ein- bis zweimal für 10 bis 20 ms; am Ende der Abriss. Abstände in ms von `von` nach `bis`,
 * so stark gestreut, dass weder Brummton noch Ratsche entsteht. Die Lage um `f` Hz steigt, fällt oder bleibt, je Kette ausgelost und
 * höchstens um den Faktor 1,3: Ein Riss, der immer aufwärts gleitet, klingt wie ein Reißverschluss.
 */
function risskette(z: Zufall, zahl: number, [von, bis]: [number, number], f: number, glanz = 0.3): Mono {
  const x = mono(sek((zahl * Math.max(von, bis) * 5) / 1000 + 0.12)), hub = z.wahl([-1, 0, 1]) * z.von(0.12, 0.26), halt = new Set([z.ganz(2, zahl - 3), ...(zahl > 10 ? [z.ganz(2, zahl - 3)] : [])]); let t = 0.001;
  for (let k = 0; k < zahl; k++) {
    const u = k / (zahl - 1), ende = k === zahl - 1;
    haarriss(x, sek(t), z, f * Math.exp(hub * (u - 0.5)) * z.mal(1.3) * (ende ? 0.7 : 1), ende ? 1 : (0.18 + 0.4 * u) * z.mal(1.7), glanz);
    t += ((von * (bis / von) ** u) / 1000) * klemme(z.mal(2), 0.3, 3.5) + (halt.has(k) ? z.von(0.01, 0.02) : 0);
  }
  return auf(x.slice(0, Math.min(x.length, sek(t + 0.03))));
}

/** Tiefer Bruch: Die Eisdecke reißt. Dunkler Rauschstoß, der sofort zufällt, und ein gutes Dutzend grober Risse, die auseinanderlaufen. Kein Trommelton. */
function bruch(z: Zufall, o: { tief: number; lang: number; zahl: number }): Mono {
  const n = sek(o.lang * 5 + 0.05), y = mono(n), lage = mono(n), w = kurve(n, z, 60);
  for (let i = 0; i < n; i++) lage[i] = o.tief * (1 + 9 * Math.exp(-i / SR / 0.007) + 1.2 * Math.exp(-i / SR / 0.035));
  const stoss = eins(filter(filter(rosa(n, z), 'tp', lage, 0.75, false, 2), 'hp', 48));
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] = 0.4 * stoss[i] * Math.min(1, t / 0.0012) * Math.exp(-t / o.lang + 0.2 * w[i]) * Math.min(1, (n - i) / 900); }
  let t = 0;
  for (let k = 0; k < o.zahl; k++) { const u = k / o.zahl; haarriss(y, sek(t), z, z.von(260, 620) * (1 + 1.6 * z.roh() ** 2), (k === 0 ? 1 : 0.75 * (1 - u) ** 1.2 * z.mal(1.35))); t += (0.0022 + 0.013 * u) * z.mal(1.45); }
  return auf(filter(y, 'tp', 4200, 0.66, false, 2)); // dunkel: die Höhen gehören den feinen Rissen
}

/** Kalter Hauch: Luft in einem hohen, weichen Band, die flattert und nie steht; der Verlauf `h` lässt sie kommen und gehen. */
function kaelte(z: Zufall, dauer: number, f: Zeit, h: Zeit): Mono {
  const n = sek(dauer), lage = mono(n), a = kurve(n, z, 9);
  for (let i = 0; i < n; i++) lage[i] = f(i / SR) * Math.exp(0.12 * a[i]);
  const y = eins(filter(filter(weiss(n, z), 'bp', lage, 0.8), 'tp', 6000, 0.6));
  return y.map((v, i) => 0.25 * v * h(i / SR) * Math.exp(0.35 * a[i]) * Math.min(1, (n - 1 - i) / 480));
}

/**
 * Eiskante: ein größerer Riss, dessen dünne Kante 15 bis 30 ms nachschwingt. Fünf Schwingungen zwischen 4 und 8,6 kHz in ungleichen Abständen,
 * jede fällt verschieden schnell: ein kaltes „tk“ statt des trockenen Knackens von Holz, aber kein Ton, den man nachsingen könnte.
 */
function eiskante(z: Zufall, f: number, t60: number): Mono {
  const n = sek(t60 * 1.3 + 0.01), y = mono(n), ab = 60; haarriss(y, ab, z, f * 0.62, 0.7);
  for (const r of [1, z.von(1.08, 1.14), z.von(1.37, 1.46), z.von(1.53, 1.6), z.von(1.84, 1.93)]) {
    const w = (2 * Math.PI * Math.min(f * r, 8600)) / SR, ph = z.von(0, 6.28), a = z.von(0.25, 0.5) / r, k = -6.908 / (t60 * z.von(0.6, 1) * SR);
    for (let i = 0; i + ab < n; i++) y[ab + i] += a * Math.sin(w * i + ph) * Math.exp(k * i) * Math.min(1, i / 8) * Math.min(1, (n - ab - i) / 200);
  }
  return auf(y);
}

/** Glasglanz: drei eng liegende, schiefe Schwingungen über 4,5 kHz. Dort hört man Glanz, aber keinen Melodieton mehr. */
function glanz(z: Zufall, f: number, t60: number): Mono {
  const n = sek(t60 * 1.2), y = mono(n);
  for (const [r, a, k] of [[1, 1, 1], [z.von(1.06, 1.16), 0.8, 0.8], [z.von(1.27, 1.45), 0.5, 0.6]]) { const w = (2 * Math.PI * f * r) / SR, ph = z.von(0, 6.28); for (let i = 0; i < n; i++) y[i] += a * Math.sin(w * i + ph) * Math.exp((-6.908 * i) / SR / (t60 * k)); }
  return auf(y.map((v, i) => v * Math.min(1, i / 14) * Math.min(1, (n - i) / 300)));
}

/** Nimmt den Rissen die schneidende Kante über 9 kHz, die Kälte (3 bis 8 kHz) bleibt. */
const mild = (x: Mono): Mono => filter(filter(x, 'tp', 8500, 0.66, false, 2), 'hp', 350, 0.6);
/** Ein einzelner Knacks um `f` Hz mit etwas Körper darunter. */
const knacks = (z: Zufall, f: number, kante = 0.5): Mono => { const x = mono(sek(0.035)); haarriss(x, 0, z, f, 0.8, kante); haarriss(x, sek(0.0006), z, f * 0.36, 0.55); return filter(x, 'tp', 8500, 0.66, false, 2); };

/** Schübe, in denen die Kristalle hervorbrechen: Zeit nach dem Einschlag, Dichte der Risse je Sekunde. */
const SCHUEBE = [[0, 420], [0.115, 300], [0.205, 330], [0.345, 290], [0.44, 190], [0.64, 90], [0.98, 30]];

/**
 * Ein tiefer Riss, dann Hunderte feiner Risse, die in Schüben über die Breite laufen und immer seltener werden. H = das Eis
 * bricht aus dem Boden; im Bild wachsen die Kristalle bis etwa H + 0,5 s (tools/paint/assets/spells/iceWall.ts).
 */
export const eiswall = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  // Reif kriecht über das Gras: kalter Atem und erste, leise Risse, die sich häufen
  b.setze(kaelte(z, H + 0.75, (t) => 2400 + 1300 * klemme(t / H, 0, 1), (t) => (t < H ? 0.15 + 0.85 * (t / H) ** 1.4 : Math.exp(-(t - H) / 0.13)) * klemme(t / 0.08, 0, 1)), 0, { g: 0.19, hall: 0.2 });
  for (const pan of [-0.5, 0, 0.5]) b.setze(mild(rissfolge(z, H - 0.09, (t) => 16 + 110 * klemme(t / (H - 0.1), 0, 1) ** 1.6, { f: () => 5000, laut: (t) => 0.3 + 0.7 * (t / H), glanz: 0.35, b: 0.45 })), sek(0.06), { g: 1.7, pan, hall: 0.06 });
  // Der tiefe Riss: Der Boden bricht auf
  b.setze(bruch(z, { tief: 165, lang: 0.042, zahl: 13 }), sek(H), { g: 1.35, hall: 0.15 });
  b.setze(mild(risskette(z, 16, [1.6, 5], 3000)), sek(H + 0.002), { g: 0.9, hall: 0.1 });
  // Kristalle brechen in Schüben hervor; jeder Schub ist ein kleiner Bruch mit eigenem Nachknistern
  const rate = (seite: number) => (t: number): number => SCHUEBE.reduce((s, [ab, dicht], k) => s + (k % 2 === seite || k === 0 ? 1.3 : 0.4) * nachbeben(dicht / 4, 0.12, 2.1)(t - ab), 6 * Math.exp(-t / 0.55) + 1.2);
  for (const [pan, seite] of [[-0.85, 0], [-0.3, 1], [0.25, 0], [0.8, 1]]) b.setze(mild(rissfolge(z, dauer - H - 0.12, rate(seite), { f: (t) => 4200 + 1900 * klemme(t / 0.8, 0, 1), laut: (t) => 0.4 + 0.6 * Math.exp(-t / 0.7), glanz: 0.45, b: 0.55 })), sek(H + 0.012), { g: 2.7, pan, hall: 0.07 });
  for (const [t, pan, g, zahl] of [[0.115, -0.5, 0.95, 13], [0.21, 0.45, 1.05, 18], [0.35, -0.2, 1, 14], [0.44, 0.65, 0.8, 11], [0.64, -0.7, 0.6, 11], [0.98, 0.3, 0.32, 8]]) b.setze(mild(risskette(z, zahl, z.roh() < 0.5 ? [5, 2] : [1.9, 5.5], z.von(2900, 4600), 0.4)), sek(H + t + z.von(-0.015, 0.015)), { g, pan, hall: 0.1 });
  // Größere Kristalle: dunklere Knackse mit Körper dazwischen
  for (const [t, f, g] of [[0.075, 1500, 0.8], [0.16, 2100, 0.7], [0.262, 1250, 0.95], [0.31, 1900, 0.65], [0.415, 1600, 0.8], [0.53, 2400, 0.6], [0.7, 1700, 0.5], [0.86, 2300, 0.35], [1.17, 2000, 0.25]]) b.setze(knacks(z, f * z.mal(1.08)), sek(H + t), { g, pan: z.von(-0.75, 0.75), hall: 0.14 });
  for (const [t, g] of [[0.21, 0.4], [0.44, 0.26]]) b.setze(bruch(z, { tief: 230, lang: 0.02, zahl: 6 }), sek(H + t), { g, pan: z.von(-0.4, 0.4), hall: 0.15 });
  // Größere Risse, deren Kante kurz nachschwingt: daran hört man Eis statt Holz
  for (const [t, f, g] of [[0.29, 4600, 0.4], [0.47, 4100, 0.5], [0.59, 5000, 0.34], [0.7, 4400, 0.34], [0.81, 5200, 0.24], [0.88, 4200, 0.24], [1.04, 4800, 0.18], [1.27, 4500, 0.13]]) b.setze(eiskante(z, f * z.mal(1.04), z.von(0.05, 0.08)), sek(H + t), { g, pan: z.von(-0.75, 0.75), hall: 0.12 });
  // Ein wenig Glanz auf den Spitzen, in den Lücken der Schübe
  for (const [t, g] of [[0.32, 0.3], [0.55, 0.28], [0.75, 0.2], [0.93, 0.12], [1.09, 0.09]]) b.setze(glanz(z, z.von(4800, 7200), z.von(0.04, 0.07)), sek(H + t), { g, pan: z.von(-0.7, 0.7), hall: 0.25 });
});
