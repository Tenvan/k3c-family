// Nacht: Harfe tief und verdunkelt über einem Dauerton, viel Leere, ferne Glocke. 3/4, Tempo 58, 18 Takte.
import { harfenstueck } from '../score/harpScore';
import { linie, spiele, takt as T, tupfer as punkt, ton, type Partitur } from '../score/notation';

const NACHT: Partitur = {
  name: 'nacht', tempo: 58, takte: 18, atem: 0.09, phrase: 9, start: 202, lufs: -20.8, ausgleich: 0.35, resonanz: 'D2 A2 D3 F3 A3 Bb3 D4 A4',
  harfe: [
    // Motiv verdunkelt: D – A – B – G – Es
    ...spiele(linie('D3:1 A3:2 | Bb3:1 G3:2 | Eb3:3', T(2)), 0.5), punkt(4, 1, 'G2', 0.36), punkt(6, 3, 'A4', 0.26),
    punkt(8, 2, 'A4', 0.33), punkt(9, 1, 'Bb4', 0.31), punkt(9, 3, 'F4', 0.24),
    ...spiele(linie('D3:1 A3:2 | Bb3:3', T(11)), 0.48), punkt(11, 1, 'D2', 0.4), punkt(14, 2, 'D5', 0.24), punkt(14, 3.5, 'Eb5', 0.2), punkt(16, 1, 'D3', 0.32), punkt(16, 1, 'A3', 0.26), punkt(17, 2.5, 'E4', 0.2),
  ],
  streicher: {
    bass: { toene: linie('D2:18 D2:18 D2:17'), kurve: [[0, 0.2], [9, 0.5], [16, 0.3], [27, 0.6], [36, 0.42], [42, 0.55], [53, 0.16]], pegel: -29.5 },
    cello: { toene: linie('A2:12 | Bb2:6 | A2:9 | G2:3 | A2:6 | Bb2:4 A2:12'), kurve: [[0, 0.12], [9, 0.34], [14, 0.46], [20, 0.28], [31, 0.56], [38, 0.34], [42, 0.4], [52, 0.08]], pegel: -25 },
    bratsche: { toene: linie('r:15 | D3:6 | F3:6 | Eb3:6 | D3:9 | F3:5'), kurve: [[15, 0.14], [27, 0.4], [33, 0.5], [40, 0.26], [47, 0.06]], pegel: -30 },
    geige1: { toene: linie('r:18 | A5:8 | Bb5:4 | A5:9 | r:3 | D5:6'), kurve: [[18, 0.05], [26, 0.24], [30, 0.34], [39, 0.08], [44, 0.16], [48, 0.05]], pegel: -35 },
  },
  glocke: [{ b: T(5, 2), m: ton('D4'), v: 0.5 }, { b: T(10), m: ton('D4'), v: 0.62 }, { b: T(15, 2), m: ton('D4'), v: 0.45 }],
  trommel: [punkt(7, 1, 'D2', 0.42), punkt(7, 1.75, 'D2', 0.26), punkt(13, 1, 'D2', 0.5), punkt(13, 1.75, 'D2', 0.3), punkt(18, 1, 'D2', 0.3)].map((x) => ({ b: x.b, art: 'tief' as const, v: x.v })),
  pegel: { harfe: -26, glocke: -31, trommel: -33 }, hall: { harfe: 0.55, streicher: 0.42, glocke: 1.3, trommel: 0.5 },
};

export const nacht = () => harfenstueck(NACHT);
