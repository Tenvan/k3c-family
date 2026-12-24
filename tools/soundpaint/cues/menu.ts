// Klänge der Menüs (Pause, Fertigkeiten und Seekarte eingeschlossen): Holz und Harfe in D-Dur wie das Menüstück, dazu ein kleines
// Glöckchen. Jeder Klang setzt sofort ein, die Kante des Anschlags ist gerundet.
import { biquad } from '../dsp/core';
import { filter, mono, plus, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { hallantwort } from '../dsp/stage';
import { harfe, type HarfenNote } from '../instruments/orchestra';
import { glas, lege, schlage, szene } from '../spells/parts';

/** MIDI */
const D3 = 50, A3 = 57, D4 = 62, FIS4 = 66, A4 = 69, D5 = 74, A5_HZ = 880, D6_HZ = 1174.66;
/** Saiten, die offen mitschwingen */
const OFFEN = [D3, A3, D4, A4];

/** Holzstube: warmer, kurzer Nachhall, die Höhen verschwinden zuerst. */
const stube = (z: Zufall, t60: number): Stereo => hallantwort(z, { t60, einsatz: 0.02, vorlauf: 0.012, hell: 0.42, echos: 4 });

/** Gedämpfter Holzstab: Grundton und zwei Eigentöne, vom Filzschlägel angeschlagen. Der Druck des Schlägels selbst bleibt draußen. */
export function stab(z: Zufall, f: number, t60: number, dumpf: number, ms = 1.1): Mono {
  const y = schlage(z, ms, [{ f, t60, a: 1 }, { f: f * 2.71, t60: t60 * 0.6, a: 0.55 }, { f: f * 5.1, t60: t60 * 0.35, a: 0.2 }]);
  return runde(filter(filter(y, 'hp', f * 0.6), 'tp', dumpf, 0.6));
}

/** Rundet den Anschlag: die ersten `ms` Millisekunden schwellen an statt zu springen. */
export function runde(x: Mono, ms = 3): Mono {
  const n = sek(ms / 1000);
  for (let i = 0; i < n; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / n);
  return x;
}

/** Harfentöne: die Obertöne etwas hervorgeholt, damit der Klang über der Musik lesbar bleibt, über `dumpf` Hz weich genommen. */
function saiten(n: number, start: number, toene: HarfenNote[], dumpf: number): { l: Float32Array; r: Float32Array } {
  const s = harfe(toene, n, start, OFFEN), matt = (x: Float32Array) => Float32Array.from(filter(Float64Array.from(biquad(x, 'regalH', 1000, 0.7, 7)), 'tp', dumpf, 0.6));
  return { l: matt(s.l), r: matt(s.r) };
}

/** Gebrochener Klang: Töne im Abstand `schritt`, jeder folgende etwas leiser oder lauter. */
const brich = (midi: number[], schritt: number, staerke: number, zu = 0): HarfenNote[] => midi.map((m, i) => ({ t: i * schritt, midi: m, staerke: staerke + zu * i }));

/** Zeiger: ein Tupfer auf Holz, darin eine sofort gedämpfte Saite. Jede Fassung hat einen etwas anderen Stab, Anschlag und Ort. */
export const zeiger = (nr: number) => (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 0.4), (b) => {
  const lage = [1, 0.955, 1.035, 0.98, 1.06][nr], ort = [0, -0.1, 0.08, 0.12, -0.06][nr];
  b.setze(stab(z, 554 * lage, 0.09, 2600 - 120 * nr), 0, { g: 0.8, pan: ort, hall: 0.22 });
  lege(b, saiten(b.n, 700 + nr, [{ t: 0, midi: A4, staerke: 0.3 + 0.02 * (nr % 3), dauer: 0.05 }], 2200), 0.22, 0.3);
});

/** Bestätigen: Quarte aufwärts zum Grundton, darüber ein leises Glöckchen. */
export const bestaetigen = (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 1.3), (b) => {
  lege(b, saiten(b.n, 721, [...brich([A4, D5], 0.075, 0.55, 0.04), { t: 0, midi: D4, staerke: 0.3 }], 3600), 0.6, 0.45);
  b.setze(glas(z, D6_HZ, 0.9, 0.014), sek(0.08), { g: 0.2, pan: 0.15, hall: 0.6 });
});

/** Zurück: derselbe Klang fallend, dunkler und kürzer. */
export const zurueck = (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 1), (b) => {
  lege(b, saiten(b.n, 731, [...brich([D5, A4], 0.075, 0.42, -0.02), { t: 0.075, midi: D4, staerke: 0.26 }], 2000), 0.6, 0.4);
  b.setze(glas(z, A5_HZ, 0.6, 0.014), sek(0.08), { g: 0.08, pan: -0.15, hall: 0.6 });
});

/** Abgelehnt: zweimal mit dem Knöchel auf eine Holztruhe, das zweite Mal tiefer und leiser. */
export const abgelehnt = (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 0.35), (b) => {
  for (const [t, f, g] of [[0, 277, 1], [0.13, 233, 0.72]]) {
    const y = mono(sek(0.3)); plus(y, stab(z, f, 0.15, 1700, 2.4)); plus(y, stab(z, f * 1.9, 0.11, 1700, 2.4), 0, 0.7);
    b.setze(y, sek(t), { g, pan: t > 0 ? 0.06 : -0.06, hall: 0.25 });
  }
});

/** Pause: der D-Dur-Dreiklang sinkt zur Ruhe. */
export const pause = (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 1.4), (b) => {
  lege(b, saiten(b.n, 741, brich([A4, FIS4, D4], 0.09, 0.46, -0.02), 2600), 0.6, 0.5);
});

/** Weiter: derselbe Dreiklang steigt wieder auf. */
export const weiter = (z: Zufall, dauer: number): Stereo => szene(dauer, stube(z, 1.1), (b) => {
  lege(b, saiten(b.n, 751, brich([D4, FIS4, A4], 0.075, 0.46, 0.02), 2800), 0.6, 0.45);
});
