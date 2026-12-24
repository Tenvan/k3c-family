// Höhle (Tiefe 1): Harfentöne fallen wie Tropfen, das Waldmotiv (D – A – H – G – E) kommt langsam und mit Lücken wieder, in der
// Mitte öffnet sich das Licht aus dem Deckenloch: Dur-Klänge und eine ferne Flöte. D-Dorisch, 3/4, Tempo 54, 18 Takte.
import type { Stueck } from '../desk';
import type { FloetenTon } from '../instruments/flute';
import { harfenstueck } from '../score/harpScore';
import { brechung, linie, spiele, takt as T, tupfer as tropfen, ton, zeitkarte, type Partitur } from '../score/notation';

const HOEHLE: Partitur = {
  name: 'hoehle', tempo: 54, takte: 18, atem: 0.09, phrase: 9, start: 611, lufs: -21, ausgleich: 0.35, resonanz: 'D2 A2 D3 G3 A3 B3 D4 E4 A4',
  harfe: [
    ...spiele(linie('D4:1 A4:2 | B4:1 G4:2 | E4:3', T(1)), 0.46), tropfen(1, 1, 'D2', 0.42), tropfen(3, 2.5, 'E5', 0.22), tropfen(3, 3.25, 'D5', 0.18),
    tropfen(4, 1, 'G2', 0.4), ...spiele(linie('D4:1 B4:2 | A4:3', T(4)), 0.42), tropfen(5, 2.75, 'D5', 0.26), tropfen(6, 1.5, 'G4', 0.24), tropfen(6, 3, 'B4', 0.2),
    // Das Licht: gebrochene Klänge mit Lücken, d-Moll, C-Dur, G-Dur
    ...brechung(T(7), 'D3 . A3 . D4 F4 | . A4 . . E4 . | A2 . E3 . A3 C4', 0.38), ...brechung(T(10), 'C3 . G3 . E4 G4 | . D5 . . B4 . | G2 . D3 . B3 D4', 0.42), tropfen(12, 3.5, 'G4', 0.26),
    ...spiele(linie('D3:1 A3:2 | B3:1 G3:2 | E3:3', T(13)), 0.42), tropfen(13, 1, 'D2', 0.26), tropfen(14, 3.5, 'D5', 0.2), tropfen(15, 2, 'B4', 0.26), tropfen(15, 3.25, 'E5', 0.2),
    tropfen(16, 1, 'D2', 0.38), tropfen(16, 1, 'A2', 0.3), tropfen(16, 3, 'A4', 0.27), tropfen(17, 1.5, 'E5', 0.21), tropfen(17, 3, 'D5', 0.18), tropfen(18, 2, 'A4', 0.17),
  ],
  streicher: {
    bass: { toene: linie('D2:9 | G2:9 | D2:6 A2:3 | C3:6 G2:3 | D2:9 | D2:8'), kurve: [[0, 0.2], [9, 0.42], [18, 0.3], [30, 0.58], [36, 0.36], [45, 0.42], [53, 0.14]], pegel: -30 },
    cello: { toene: linie('A2:9 | B2:9 | A2:6 C3:3 | E3:6 D3:3 | A2:9 | A2:8'), kurve: [[0, 0.1], [9, 0.34], [18, 0.26], [30, 0.56], [36, 0.3], [44, 0.38], [53, 0.07]], pegel: -26 },
    bratsche: { toene: linie('r:9 | D3:9 | F3:6 E3:3 | G3:6 B3:3 | A3:9 | E3:7'), kurve: [[9, 0.08], [18, 0.32], [30, 0.54], [36, 0.32], [45, 0.24], [52, 0.05]], pegel: -29 },
    geige1: { toene: linie('r:20 | A5:7 | G5:6 | B5:3 | A5:8'), kurve: [[20, 0.05], [28, 0.26], [34, 0.36], [44, 0.05]], pegel: -34 },
  },
  glocke: [{ b: T(6, 2), m: ton('D4'), v: 0.42 }, { b: T(12), m: ton('G4'), v: 0.4 }, { b: T(17, 2), m: ton('D4'), v: 0.36 }], trommel: [],
  pegel: { harfe: -25.5, glocke: -33, trommel: -40 }, hall: { harfe: 0.85, streicher: 0.55, glocke: 1.5, trommel: 0.5 },
};

/** Flöte im Lichtstrahl, zuletzt ein Echo des Motivs: Töne wie in `linie`, dazu die Stärke. */
const FLOETE: [string, number, number][] = [['A4:4 B4:2 | D5:5', T(8), 0.5], ['B4:1 A4:2 | G4:2 A4:1 | D4:5', T(11), 0.46], ['A4:2 B4:1 | G4:2 E4:4', T(16, 2), 0.32]];

function floete(zeit: (b: number) => number): FloetenTon[] {
  return FLOETE.flatMap(([text, ab, v]) => linie(text, ab).map((x, i) => ({ t: zeit(x.b) + 0.03, dauer: zeit(x.b + x.d) - zeit(x.b) - (x.d >= 4 ? 0.35 : 0.02), midi: x.m, v, gebunden: i > 0 })));
}

export function hoehle(): Stueck {
  const s = harfenstueck(HOEHLE);
  return {
    ...s, nachklang: 8,
    spuren: { ...s.spuren, floete: { auftrag: [{ art: 'floete', toene: floete(zeitkarte(HOEHLE).zeit), wie: { name: 'hoehle', pan: 0.3 } }], ziel: -31, raum: 5, eq: [['tief', 2600, 0.6, 0]] } },
    hall: { art: 'halle', nachhall: 4.4, vorlauf: 0.045, hoehenHz: 2700, start: 9 },
  };
}
