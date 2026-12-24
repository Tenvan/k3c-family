// Heiler: Heilung, Gruppenheilung, göttlicher Schild, Auferstehung. Harfe, Glas, Glocke und Atem in D-Dur.
import { sek, type Stereo, type Zufall } from '../dsp/field';
import type { Buehne } from '../dsp/stage';
import { tal, wald } from '../dsp/stage';
import { GRUPPEN, glocke, harfe, streicher } from '../instruments/orchestra';
import { bauch, glas, gleite, hauch, lege, schwelle, szene } from './parts';

const D3 = 50, A3 = 57, D4 = 62, E4 = 64, FIS4 = 66, A4 = 69, H4 = 71, D5 = 74, FIS5 = 78, A5 = 81;

/** Harfentöne [Sekunde, Ton, Stärke]. */
const zupf = (b: Buehne, toene: [number, number, number][], start: number, g: number): void =>
  lege(b, harfe(toene.map(([t, midi, staerke]) => ({ t, midi, staerke })), b.n, start, [D3, A3, D4, A4]), g, 1);

/** Aufsteigender Harfengriff, darüber ein Hauch Glas. */
export const heilung = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, H + 0.5, gleite(420, 900), bauch(0.5)), 0, { g: 0.14 });
  zupf(b, [[H, D4, 0.85], [H, A3, 0.6], [H + 0.09, FIS4, 0.7], [H + 0.18, A4, 0.75], [H + 0.29, D5, 0.8], [H + 0.45, FIS5, 0.55]], 911, 0.9);
  for (const [t, f, g] of [[0, 587.33, 0.14], [0.29, 1174.66, 0.08]]) b.setze(glas(z, f, 1.5, 0.05), sek(H + t), { g, hall: 0.5 });
});

/** Welle: Die Harfe streicht über zwei Oktaven nach außen, eine Glocke trägt sie. */
export const gruppenheilung = (z: Zufall, L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  const lauf = [A3, D4, E4, FIS4, A4, H4, D5, FIS5, A5];
  b.setze(hauch(z, 1.1, gleite(320, 850), bauch(0.4)), 0, { g: 0.2 });
  zupf(b, [[L, D3, 0.5], [H, D3 + 12, 0.8], ...lauf.map((m, k): [number, number, number] => [H + 0.065 * k, m, 0.82 - 0.03 * k])], 921, 0.9);
  lege(b, glocke([{ t: H, midi: D4, staerke: 0.75 }], b.n, 922), 0.36, 1.2);
  lege(b, streicher([D4, FIS4, A4].map((midi) => ({ t: H, dauer: 1.3, midi, von: 0.25, bis: 0.6, ende: true })), b.n, 923, { ...GRUPPEN.bratsche, ansatz: 0.4 }), 0.16, 1.2);
});

/** Glocke und Glas schließen sich zu einer Kuppel, die langsam schwebt. */
export const goettlich = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, H + 0.35, gleite(350, 1000), bauch(0.62)), 0, { g: 0.26 });
  lege(b, glocke([{ t: H, midi: D4, staerke: 0.95 }, { t: H + 0.01, midi: A4, staerke: 0.8 }], b.n, 931), 0.85, 1);
  for (const [t, f, g, pan] of [[0, 587.33, 0.24, 0], [0.05, 880, 0.17, -0.5], [0.1, 1174.66, 0.1, 0.5]]) b.setze(glas(z, f, 2, 0.02), sek(H + t), { g, pan, hall: 0.5 });
  zupf(b, [[H, D3, 0.7], [H, A3, 0.6]], 932, 0.4);
});

/** Tiefe Glocke, dann steigt die Harfe langsam aus der Tiefe, und die Streicher gehen in D-Dur auf. */
export const auferstehung = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, tal(z), (b) => {
  const ton = (midi: number, t: number) => ({ t: H + t, dauer: dauer - H - t - 0.8, midi, von: 0.3, bis: 0.8, ende: true });
  b.setze(hauch(z, H + 0.02, gleite(220, 600), schwelle(1.7)), 0, { g: 0.24 });
  lege(b, glocke([{ t: H, midi: D3, staerke: 1 }], b.n, 941), 0.85, 1.1);
  zupf(b, [[H, D3, 0.8], [H + 0.28, A3, 0.7], [H + 0.5, D4, 0.72], [H + 0.7, FIS4, 0.74], [H + 0.88, A4, 0.78], [H + 1.05, D5, 0.84], [H + 1.3, FIS5, 0.6]], 942, 0.7);
  lege(b, streicher([ton(D3, 0), ton(A3, 0.1)], b.n, 943, { ...GRUPPEN.cello, ansatz: 0.5 }), 0.24, 1);
  lege(b, streicher([ton(FIS4, 0.4), ton(A4, 0.6)], b.n, 944, GRUPPEN.geige2), 0.17, 1.2);
});
