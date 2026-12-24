// Kristallhöhle (Tiefe 4): fast ohne Puls. Das Kristallherz atmet dreimal sehr langsam (Streicher), darüber fällt das Waldmotiv als Glasklänge
// (D – A – H – Gis – E), dazwischen viel Luft und wenige Harfentöne. D-Lydisch, 3/4, Tempo 46, 15 Takte.
import type { Stueck } from '../desk';
import type { WerkTon } from '../instruments/deep';
import { ton } from '../score/notation';
import { glocke, harfe, streicher, uhr } from '../score/phrases';
import { Zeit } from '../score/timing';

/** Glas: Schlag, Ton, Stärke, Seite. */
const GLAS: [number, string, number, number][] = [
  [1, 'D5', 0.62, -0.3], [3.5, 'A5', 0.56, 0.35], [7, 'B5', 0.5, 0.6], [9.5, 'G#5', 0.46, -0.1], [12, 'E5', 0.56, -0.5],
  [17, 'E5', 0.5, 0.2], [19, 'B5', 0.48, -0.6], [22.5, 'G#5', 0.5, 0.45], [27, 'F#5', 0.44, -0.2],
  [31, 'D5', 0.56, -0.4], [33, 'F#5', 0.44, 0.1], [36.5, 'A5', 0.46, 0.6], [40, 'C#5', 0.42, -0.35], [42.5, 'E5', 0.34, 0.3],
];
/** Ein Atemzug des Herzens: 15 Schläge, gut 19 Sekunden. */
const atem = (hoch: number): [number, number][] => [0, 15, 30].flatMap((b): [number, number][] => [[b, 0.07], [b + 6.5, hoch], [b + 9, 0.8 * hoch], [b + 14.5, 0.06]]);

export function kristall(): Stueck {
  const z = new Zeit(15, 60 / 46 / 2, { 5: 0.06, 10: 0.06, 15: 0.08 }, 0.01), t = uhr(z), hz = (s: string) => 440 * 2 ** ((ton(s) - 69) / 12);
  const glas = GLAS.map(([b, s, v, pan]): WerkTon => ({ t: t(b), art: 'glas', v, f: hz(s), pan, fern: 0.3 }));
  const saiten = [[0, 'D3', 0.4], [0.5, 'A3', 0.34], [5, 'F#4', 0.28], [15, 'E3', 0.38], [15.5, 'B3', 0.32], [21, 'E4', 0.26], [30, 'B2', 0.38], [30.5, 'F#3', 0.32], [35, 'D4', 0.26], [39, 'A2', 0.32], [39.5, 'E3', 0.28]] as const;
  return {
    name: 'kristall', laenge: z.laenge, schleife: true, nachklang: 11, lufs: -22, ausgleich: 0.25, hall: { art: 'halle', nachhall: 5.6, vorlauf: 0.035, hoehenHz: 4600, start: 13 }, spuren: {
      glas: { auftrag: [{ art: 'werk', toene: glas, name: 'kristall' }], ziel: -26, raum: 2 },
      harfe: { auftrag: [harfe(z, saiten.map(([b, s, v]) => ({ b, m: ton(s), v })), 1201, 'D2 A2 D3 A3 D4 E4 A4')], ziel: -28, raum: 0 },
      cello: { auftrag: [streicher(z, 'cello', 'D3:15 | E3:15 | B2:9 A2:6', atem(0.5), 1211)], ziel: -29, raum: -2 },
      bratsche: { auftrag: [streicher(z, 'bratsche', 'A3:15 | B3:15 | F#3:9 E3:6', atem(0.5), 1212)], ziel: -30, raum: -1 },
      geige2: { auftrag: [streicher(z, 'geige2', 'F#4:15 | G#4:15 | D4:9 C#4:6', atem(0.46), 1213)], ziel: -31, raum: 1 },
      geige1: { auftrag: [streicher(z, 'geige1', 'r:4 A5:7 | r:8 B5:7 | r:8 F#5:7', [[4, 0.05], [7, 0.32], [11, 0.04], [19, 0.05], [22, 0.34], [26, 0.04], [34, 0.05], [37, 0.3], [41, 0.03]], 1214)], ziel: -37, raum: 3 },
      glocke: { auftrag: [glocke(z, [[6.5, 'D4', 0.34], [21.5, 'E4', 0.32], [36.5, 'D4', 0.32]], 1221)], ziel: -36, raum: 3 },
    },
  };
}
