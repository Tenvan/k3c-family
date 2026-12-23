// Abend: Harfe und Streicher, 3/4, Tempo 60, 28 Takte. Motiv D – A – H – G – E (Quinte auf, Ganzton auf, zwei Terzen ab), offen endend.
import { harfenstueck } from '../score/harpScore';
import { brechung, linie, spiele, takt as T, tupfer as punkt, ton, type Partitur } from '../score/notation';

const ABEND: Partitur = {
  name: 'abend', tempo: 60, takte: 28, atem: 0.075, phrase: 12, start: 101, lufs: -20, ausgleich: 0.35, einstieg: 8.2, resonanz: 'D2 A2 D3 E3 G3 A3 C4 D4 E4 G4 A4 D5',
  harfe: [
    // Vorspiel: Lichtpunkte
    punkt(1, 3, 'A5', 0.3), punkt(2, 2, 'E5', 0.34), punkt(2, 3.5, 'D5', 0.26), punkt(3, 2, 'D3', 0.36), punkt(3, 2, 'A3', 0.32), punkt(3, 3, 'G5', 0.3), punkt(4, 1.5, 'E5', 0.3), punkt(4, 3, 'A4', 0.28),
    // A: Motiv allein in der Harfe
    ...spiele(linie('D4:1 A4:2 | B4:1 G4:2 | E4:3', T(5)), 0.62),
    ...brechung(T(5), 'D3+A3 . . . F3 .', 0.36), ...brechung(T(6), 'B2+G3 . . . D3 .', 0.36), ...brechung(T(7), 'A2+F3 . C4 . . .', 0.36), ...brechung(T(8), 'A2 E3 . C5 . E5', 0.32), 
    // A': mit Brechungen, Bratschen gehen mit
    ...spiele(linie('D4:1 A4:2 | C5:1 G4:2 | A4:3', T(9)), 0.66),
    ...brechung(T(9), 'D3 A3 . F3 A3 .', 0.4), ...brechung(T(10), 'E3 G3 . C4 G3 E3', 0.42), ...brechung(T(11), 'F2 C3 G3 C4 . F4', 0.42), ...brechung(T(12), 'G2 D3 G3 . B3 D4', 0.46),
    // B: Streicher singen, Harfe fließt darunter
    ...brechung(T(13), 'A2 E3 A3 C4 G4 E4', 0.52), ...brechung(T(14), 'F2 C3 A3 C4 E4 A4', 0.54), ...brechung(T(15), 'E2 C3 G3 D4 E4 G4', 0.56), ...brechung(T(16), 'G2 D3 G3 D4 B3 G4', 0.54),
    // A'': Höhepunkt mit B-Dur-Farbe
    ...brechung(T(17), 'Bb2 F3 A3 D4 F4 A4', 0.58), ...brechung(T(18), 'B2 G3 B3 D4 G4 B4', 0.55), ...brechung(T(19), 'A2 E3 G3 C4 E4 .', 0.48), ...brechung(T(20), 'D3 A3 F4 . A4 .', 0.42),
    punkt(17, 1, 'D5', 0.6), punkt(17, 2, 'A5', 0.56), punkt(18, 1, 'B5', 0.5), punkt(18, 2, 'G5', 0.52), punkt(19, 1, 'E5', 0.5),
    // Auflösung: Motivreste, Echo eine Oktave höher
    ...spiele(linie('r:3 | B4:1 G4:2 | r:0.5 E4:2.5', T(20)), 0.46), punkt(21, 1, 'D3', 0.34), punkt(23, 1, 'G2', 0.32), punkt(23, 1, 'D3', 0.3),
    ...spiele(linie('B5:1 G5:2 | E5:3', T(23)), 0.33), punkt(24, 1, 'A3', 0.28), punkt(24, 3, 'D4', 0.27),
    punkt(25, 2, 'A4', 0.33), punkt(25, 3, 'E4', 0.28), punkt(26, 2.5, 'D3', 0.27), punkt(27, 1, 'E5', 0.24), punkt(27, 3, 'D5', 0.2),
  ],
  streicher: {
    bass: { toene: linie('D2:12 D2:3 | B1:3 | A1:6 | D2:3 | E2:3 | F2:3 | G2:3 | A1:3 | F2:3 | E2:3 | G1:3 | Bb1:3 | B1:3 | A1:3 | D2:12 D2:11.5'), kurve: [[0, 0.22], [12, 0.38], [30, 0.5], [48, 0.68], [57, 0.55], [66, 0.36], [84, 0.14]], pegel: -29 },
    cello: { toene: linie('A2:12 A2:3 | D3:3 | C3:6 | A2:3 | C3:3 | C3:3 | D3:3 | E3:3 | C3:3 | C3:3 | D3:3 | D3:3 | D3:3 | D3:1 C3:2 | A2:3 | B2:3 | A2:3 | B2:3 | A2:3 A2:10.5'), kurve: [[0, 0.12], [12, 0.36], [30, 0.5], [48, 0.72], [57, 0.56], [66, 0.36], [84, 0.08]], pegel: -26 },
    bratsche: { toene: linie('r:12 | F3:3 | G3:3 | F3:3 | E3:3 | F3:3 | E3:3 | A3:3 | G3:3 | G3:3 | A3:3 | G3:6 | F3:3 | G3:3 | G3:3 | F3:3 | G3:3 | F3:3 | G3:3 | F3:5'), kurve: [[12, 0.2], [30, 0.44], [48, 0.7], [57, 0.52], [70, 0.26], [77, 0.08]], pegel: -27.5 },
    geige2: { toene: linie('r:18 | A3:3 | G3:3 | A3:3 | C4:3 | C4:3 | C4:1.5 B3:1.5 | C4:3 | C4:3 | E4:3 | D4:3 | D4:6 | A3:6'), kurve: [[18, 0.16], [30, 0.42], [48, 0.66], [57, 0.46], [61, 0.16]], pegel: -29 },
    geige1: { toene: linie('r:6 A5:5 r:1 | r:15 | G5:3 | A5:3 | G5:3 | C5:1 E5:2 | D5:1 C5:2 | G4:1 D5:2 | C5:1.5 B4:1.5 | D5:1 A5:2 | B5:1 G5:2 | E5:3 | D5:3 r:5 A5:7'), kurve: [[6, 0.1], [11, 0.06], [26, 0.2], [36, 0.4], [48, 0.64], [54, 0.46], [61, 0.12], [66, 0.12], [73, 0.04]], pegel: -29 },
    melodie: { toene: linie('r:24 | D4:1 A4:2 | C5:1 G4:2 | A4:3 | r:3 | C4:1 E4:2 | D4:1 C4:2 | G3:1 D4:2 | C4:1.5 B3:1.5 | D4:1 A4:2 | B4:1 G4:2 | E4:3 | D4:3.5'), kurve: [[24, 0.28], [33, 0.44], [36, 0.5], [48, 0.76], [54, 0.62], [63, 0.2]], pegel: -23.2 },
  },
  glocke: [{ b: T(4), m: ton('D4'), v: 0.45 }, { b: T(12, 3), m: ton('D4'), v: 0.35 }, { b: T(21), m: ton('D4'), v: 0.55 }, { b: T(25), m: ton('D4'), v: 0.4 }],
  trommel: [], pegel: { harfe: -21.5, glocke: -33, trommel: -99 }, hall: { harfe: 0.42, streicher: 0.4, glocke: 1.3, trommel: 0 },
};

export const abend = () => harfenstueck(ABEND);
