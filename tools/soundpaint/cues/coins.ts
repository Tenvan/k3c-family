// Münzen aus zwei echten Aufnahmen (Kenney „handleCoins“ und „handleCoins2“, CC0, public/audio/README.md): Der Generator schneidet einzelne
// Griffe heraus, nimmt ihnen die schneidende Höhe und legt Leder, Holz, Hand oder Erde darunter. Selbst berechnete Münzen klangen nach
// Glasscherben (B-1485), darum kommt das Metall hier immer aus der Aufnahme.
import path from 'node:path';
import { SR, eins, filter, klemme, mono, plus, rosa, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { nah, type Buehne } from '../dsp/stage';
import { lies } from '../encode';
import { schlage, szene } from '../spells/parts';
import { stab } from './menu';

type Bau = (z: Zufall, dauer: number) => Stereo;
const ORDNER = path.resolve(import.meta.dirname, '../../../public/audio/kandidaten');

/** Aufnahme in Mono, über 6,5 kHz um zwei Drittel gedämpft, auf Spitze 1. */
function aufnahme(name: string): Mono {
  const s = lies(path.join(ORDNER, name)), x = Float64Array.from(s.l, (v, i) => (v + s.r[i]) / 2), tief = filter(x, 'tp', 6500, 0.6, false, 2);
  const y = x.map((v, i) => tief[i] + 0.33 * (v - tief[i])), m = y.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  return y.map((v) => v / m);
}
let band: { voll: Mono; zart: Mono } | undefined;
const baender = (): { voll: Mono; zart: Mono } => (band ??= { voll: aufnahme('kenney-rpg-audio-handlecoins.ogg'), zart: aufnahme('kenney-rpg-audio-handlecoins2.ogg') });

/** Ein Griff in den Aufnahmen: Band, Anfang und Ende in Sekunden. */
type Griff = ['voll' | 'zart', number, number];
const GRIFF = {
  /** zwei Münzen, sacht aneinander */ paar: ['zart', 0.058, 0.158], /** eine Münze legt sich */ leg: ['zart', 0.105, 0.225], /** Nachklimpern */ nach: ['zart', 0.16, 0.335],
  /** der volle Schlag */ schlag: ['voll', 0.138, 0.235], /** Rutschen danach */ rutsch: ['voll', 0.232, 0.45], /** leises Ende */ rest: ['voll', 0.45, 0.72],
} satisfies Record<string, Griff>;

/** Schneidet einen Griff aus, `tempo` > 1 spielt ihn schneller und höher (kleinere Münze); Ränder weich, Spitze 1. */
export function griff(name: keyof typeof GRIFF, tempo = 1): Mono {
  const [woher, von, bis] = GRIFF[name], q = baender()[woher], n = Math.floor(sek(bis - von) / tempo), y = mono(n);
  for (let i = 0; i < n; i++) {
    const p = von * SR + i * tempo, a = Math.floor(p), f = p - a;
    y[i] = ((q[a] ?? 0) * (1 - f) + (q[a + 1] ?? 0) * f) * klemme(i / 60, 0, 1) * klemme((n - i) / sek(0.03), 0, 1);
  }
  const m = y.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-9);
  return y.map((v) => v / m);
}

/** Setzt nur über den Pegel ins Bild: Laufzeiten löschten in der Monosumme des Fernsehers schmale Bänder heller Klänge. */
function setze(b: Buehne, x: Mono, t: number, g: number, pan = 0, hall = 0.14): void {
  const w = ((pan + 1) * Math.PI) / 4;
  plus(b.trocken.l, x, sek(t), g * Math.cos(w) * Math.SQRT2); plus(b.trocken.r, x, sek(t), g * Math.sin(w) * Math.SQRT2); plus(b.hall, x, sek(t), 0.42 * g * hall);
}

/** Dumpfer Stoß unter der Münze: Erde, Leder oder Hand, je nach Tonlage `hell` und Länge. */
function dumpf(z: Zufall, hell: number, lang: number): Mono {
  const n = sek(lang), x = eins(filter(filter(rosa(n, z), 'tp', hell, 0.7, false, 2), 'hp', 110));
  return x.map((v, i) => 0.3 * v * Math.min(1, i / 60) * Math.exp((-5 * i) / n) * Math.min(1, (n - i) / 300));
}
/** Truhe aus Holz unter der fallenden Münze. */
const truhe = (z: Zufall, f = 185): Mono => filter(schlage(z, 2.2, [{ f, t60: 0.08, a: 1 }, { f: f * 1.7, t60: 0.06, a: 0.7 }, { f: f * 2.9, t60: 0.04, a: 0.4 }]), 'tp', 1200, 0.6);

/** Erster Anschlag (s), gleich hinter dem weichen Ansatz aus `recipes.ts`. */
const AN = 0.006;
type Folge = [keyof typeof GRIFF, number, number, number][];
const spiele = (b: Buehne, folge: Folge, ab = AN, hall = 0.14): void => folge.forEach(([name, t, g, tempo], k) => setze(b, griff(name, tempo), ab + t, g, k % 2 ? 0.12 : -0.1, hall));

/** Aufheben: Die Münze fällt in den Lederbeutel, die anderen klimpern kurz nach. */
const BEUTEL: Folge[] = [
  [['paar', 0, 0.8, 1], ['nach', 0.09, 0.45, 1.04]],
  [['leg', 0, 0.8, 0.95], ['paar', 0.075, 0.4, 1.08]],
  [['schlag', 0, 0.6, 1.05], ['nach', 0.07, 0.5, 0.94]],
];
export const aufheben = (nr: number): Bau => (z, dauer) => szene(dauer, nah(z), (b) => { setze(b, dumpf(z, 900, 0.12), 0, 0.2); spiele(b, BEUTEL[nr]); });

/** Geben: eine Münze auf Holz gelegt. */
export const geben: Bau = (z, dauer) => szene(dauer, nah(z), (b) => { setze(b, stab(z, 392, 0.07, 2000), AN, 0.35); spiele(b, [['leg', 0, 0.8, 1.06], ['paar', 0.1, 0.24, 1.12]]); });

/** Bezahlen: Münze für Münze in die Truhe, je Fassung anders. */
const TRUHE: Folge[] = [[['schlag', 0, 0.75, 0.94], ['leg', 0.08, 0.35, 1.02]], [['paar', 0, 0.85, 0.92], ['leg', 0.06, 0.45, 0.97]], [['leg', 0, 0.85, 0.94], ['paar', 0.09, 0.4, 0.98]]];
export const bezahlen = (nr: number): Bau => (z, dauer) => szene(dauer, nah(z), (b) => { setze(b, truhe(z, 185 + 12 * nr), AN, 0.2); spiele(b, TRUHE[nr]); });

/** So lange fliegt die Münze zum Landstreicher (s). */
const FANG = 0.17;
/** Anwerben: geschnippt, mit der Hand gefangen, in der Faust klimpert es leise. */
export const anwerben: Bau = (z, dauer) => szene(dauer, nah(z), (b) => {
  spiele(b, [['paar', 0, 0.28, 1.12]]); setze(b, dumpf(z, 1500, 0.07), FANG, 0.5, 0.1);
  spiele(b, [['schlag', 0, 0.8, 0.98], ['leg', 0.1, 0.4, 1.02], ['rest', 0.2, 0.2, 1]], FANG);
});

/** So lange fliegt eine geworfene Münze (s): `DROP_SECONDS` in k3c-sim/src/economy/pay.rs. */
export const WURF = 0.32;
/** Fallen lassen: Der Daumen schnippt leise, dann schlägt die Münze auf den Boden, springt einmal und legt sich. */
export const fallen = (nr: number): Bau => (z, dauer) => szene(dauer, nah(z), (b) => {
  const [tempo, sprung] = [[0.96, 0.1], [1.04, 0.085]][nr];
  spiele(b, [['paar', 0, 0.2, 1.15]]); setze(b, dumpf(z, 600, 0.09), WURF, 0.55);
  spiele(b, [['leg', 0, 0.8, tempo], ['paar', sprung, 0.38, tempo * 1.03], ['nach', sprung + 0.07, 0.2, tempo * 1.05]], WURF);
});

/** Beutel auf einmal: Pferd gekauft, Einsiedler bezahlt, Ware verkauft. Der ganze Griff in die Münzen, dazu Holz. */
export const beutel: Bau = (z, dauer) => szene(dauer, nah(z), (b) => {
  setze(b, dumpf(z, 900, 0.2), 0, 0.25); setze(b, truhe(z, 165), AN, 0.4);
  spiele(b, [['schlag', 0, 0.9, 0.95], ['rutsch', 0.09, 0.8, 0.97], ['paar', 0.2, 0.5, 0.94], ['leg', 0.31, 0.6, 1.03], ['rest', 0.36, 0.55, 1], ['nach', 0.5, 0.34, 0.97]], AN, 0.18);
});
