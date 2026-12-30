// Häufige kleine Klänge im Spiel: Bau fertig, Pfeil, Vorbote. Gleiche Farben wie die Menüs: Holz und Harfe. Münzen: `coins.ts`.
import { eins, filter, plus, rosa, sek, type Stereo, type Zufall } from '../dsp/field';
import { nah } from '../dsp/stage';
import { balken } from '../instruments/deep';
import { harfe } from '../instruments/orchestra';
import { bauch, bums, gleite, hauch, lege, szene } from '../spells/parts';
import { stab } from './menu';

/** Bau fertig: zwei Schläge mit dem Holzhammer, das Gebälk sitzt, darüber eine offene Quinte der Harfe. */
export const fertig = (z: Zufall, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  b.setze(plus(balken(z, 175), stab(z, 587, 0.09, 2600), 0, 0.6), 0, { g: 0.7, pan: -0.1, hall: 0.3 });
  b.setze(plus(balken(z, 147), stab(z, 494, 0.09, 2400), 0, 0.55), sek(0.17), { g: 0.9, pan: 0.08, hall: 0.3 });
  lege(b, harfe([{ t: 0.2, midi: 62, staerke: 0.42 }, { t: 0.25, midi: 69, staerke: 0.4 }, { t: 0.31, midi: 74, staerke: 0.34 }], b.n, 771, [50, 57, 62]), 0.42, 0.9);
});

/** Pfeil: Die Sehne schnellt auf Holz, der Pfeil zieht als leiser Hauch davon. */
export const pfeil = (z: Zufall, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  b.setze(stab(z, 294, 0.07, 1800), 0, { g: 0.7, hall: 0.15 });
  lege(b, harfe([{ t: 0, midi: 50, staerke: 0.4, dauer: 0.03 }], b.n, 781, []), 0.35, 0.15);
  b.setze(hauch(z, 0.26, gleite(1500, 650), bauch(0.25), { q: 0.8, flattern: 0.15 }), sek(0.012), { g: 0.6, hall: 0.2 });
});

/** Vorbote eines Flächenschlags: ein dumpfer Trommelschlag, dann schwillt ein tiefes Grollen an, bis der Schlag fällt (0,7 s). */
export const vorbote = (z: Zufall, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  const n = sek(dauer), gipfel = sek(0.7);
  const grollen = eins(filter(filter(rosa(n, z), 'tp', 240, 0.7, false, 2), 'hp', 55));
  const huelle = (i: number) => (i < gipfel ? (i / gipfel) ** 2 : Math.max(0, 1 - (i - gipfel) / (n - gipfel)) ** 2);
  b.setze(bums(z, 66, 0.45, 0.25), 0, { g: 0.55, hall: 0.2 });
  b.setze(grollen.map((v, i) => v * huelle(i)), 0, { g: 0.9, hall: 0.2 });
  const summen = Float64Array.from({ length: n }, (_, i) => huelle(i) * (Math.sin((2 * Math.PI * 98 * i) / 48000) + 0.45 * Math.sin((2 * Math.PI * 147 * i) / 48000)));
  b.setze(summen, 0, { g: 0.35, hall: 0.25 });
});
