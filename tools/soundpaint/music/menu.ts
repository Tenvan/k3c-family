// Hauptmenü und Titelmelodie: Laute und Harfe zusammen, D-Dur, 3/4, Tempo 62, 28 Takte. Das Leitmotiv D-E-A | H-A-G beginnt wie bei der Laute
// und endet zuerst auf E wie bei der Harfe (Frage), beim letzten Mal auf D (Antwort).
import { Zufall } from '../dsp/chamber';
import { Zeit, begleite, melodie as mel, zupfmelodie } from '../score/timing';
import type { LautenTon } from '../instruments/lute';
import { brechung, glocke, harfe, punkt, singe, streicher, type HTon } from '../score/phrases'; import type { Stueck } from '../desk';
const T = (takt: number, schlag = 1) => takt * 3 + schlag - 1;

export function menue(): Stueck {
  const z = new Zeit(28, 60 / 62 / 2, { 2: 0.07, 6: 0.1, 10: 0.12, 14: 0.08, 18: 0.13, 22: 0.09, 26: 0.15, 28: 0.17 }, 0.02), r = new Zufall('menue'), L: LautenTon[] = [], H: HTon[] = [];
  // 0 und 1: Harfe öffnet
  H.push(...brechung(T(0), 'D2+A2 . E4 F#4 . A4', 0.42), ...brechung(T(1), 'G2+D3 . B3 D4 . E5', 0.38));
  // 2 bis 9: Laute singt das Leitmotiv zweimal, Harfe trägt und antwortet eine Oktave höher
  L.push(...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | B4:3 A4:1 G4:2 | E4:6', 2), 0.64, r, 0.28, 0.6), ...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | D5:3 B4:1 A4:2 | F#4:6', 6), 0.58, r, 0.28, 0.6));
  H.push(...brechung(T(2), 'D2 A2 F#3 A3 . .', 0.4), ...brechung(T(3), 'G2 D3 G3 B3 . .', 0.4), ...brechung(T(4), 'E2 B2 G3 B3 . .', 0.38), ...brechung(T(5), 'A2 E3 A3 . C#4 .', 0.38));
  H.push(...brechung(T(6), 'B2 F#3 A3 . D4 .', 0.42), ...brechung(T(7), 'G2 D3 G3 B3 . .', 0.42), ...brechung(T(8), 'F#2 D3 A3 . . .', 0.4), ...brechung(T(9), 'D3 A3 D4 . A3 .', 0.36));
  H.push(punkt(4, 2, 'B5', 0.4), punkt(4, 3, 'G5', 0.38), punkt(5, 1, 'E5', 0.4), punkt(8, 2, 'A5', 0.4), punkt(8, 3, 'F#5', 0.38), punkt(9, 1, 'D5', 0.4));
  // 10 bis 13: Harfe übernimmt die Weiterführung, Laute begleitet, Streicher kommen dazu
  H.push(...singe('B4:1.5 C#5:0.5 D5:1 | A4:2 F#4:1 | G4:1.5 A4:0.5 B4:1 | A4:3', T(10), 0.73));
  L.push(...begleite(z, 'G halb | DF halb | Em7 halb | A ruhe', 10, 0.42, r));
  // 14 bis 17: Leitmotiv mit Antwort, Laute und Harfe in Oktaven
  L.push(...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | B4:3 A4:1 G4:2 | F#4:3 G4:1 E4:2 | D4:6', 14), 0.72, r, 0.28, 0.6));
  H.push(...singe('D5:2 A5:1 | B5:2 G5:1 | F#5:2 E5:1 | D5:3', T(14), 0.42), ...brechung(T(14), 'D2 A2 F#3 . A3 .', 0.42), ...brechung(T(15), 'G2 D3 G3 . B3 .', 0.42), punkt(16, 1, 'A2', 0.42), punkt(16, 1.5, 'D3', 0.35, 0.9), punkt(16, 2, 'A3', 0.37), ...brechung(T(17), 'D2 A2 F#3 A3 . .', 0.38));
  // 18 bis 21: Höhepunkt, Bass steigt H-Cis-D, Harfe singt bis E
  H.push(...singe('B4:1.5 C#5:0.5 D5:1 | E5:1.5 D5:0.5 A4:1 | B4:1.5 A4:0.5 F#4:1 | E4:3', T(18), 0.75), punkt(18, 1, 'G3', 0.4), punkt(19, 1, 'A3', 0.42), punkt(20, 1, 'D3', 0.42), punkt(21, 1, 'A2', 0.4), punkt(21, 2, 'A4', 0.3), punkt(21, 3, 'B4', 0.3));
  L.push(...begleite(z, 'GB gang | AC gang | D gang | A7s bass', 18, (t) => 0.46 + 0.02 * Math.min(1, t - 18), r));
  // 22 bis 25: Leitmotiv, wieder still
  L.push(...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | B4:3 A4:1 G4:2 | F#4:3 G4:1 E4:2 | D4:6', 22), 0.62, r, 0.28, 0.9));
  H.push(...brechung(T(22), 'B2 F#3 . A3 . .', 0.38), ...brechung(T(23), 'G2 D3 . B3 . .', 0.36), punkt(24, 1, 'A2', 0.36), punkt(24, 1.5, 'D3', 0.3, 0.9), punkt(24, 2.5, 'E3', 0.3), ...brechung(T(25), 'D2 A2 . F#3 A3 .', 0.34));
  // 26 und 27: Lichtpunkte, offen zurück zum Anfang
  H.push(punkt(26, 1, 'G2', 0.3), punkt(26, 1, 'D3', 0.28), punkt(26, 2, 'B4', 0.34), punkt(26, 3, 'E5', 0.3), punkt(27, 1.5, 'D5', 0.28), punkt(27, 1, 'A2', 0.26), punkt(27, 3, 'A4', 0.24));
  const k = (von: number, hoch: number): [number, number][] => [[T(10), von], [T(14), hoch * 0.8], [T(17), hoch * 0.7], [T(20), hoch], [T(22), hoch * 0.6], [T(26), 0.06]];
  return {
    name: 'menue', laenge: z.laenge, schleife: true, nachklang: 9, lufs: -20.5, hall: { art: 'halle', nachhall: 3.2, vorlauf: 0.028, hoehenHz: 3400, start: 5 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'menue' }], ziel: -22, raum: -5, seite: -0.3 },
      harfe: { auftrag: [harfe(z, H, 511, 'D2 A2 D3 F#3 G3 A3 B3 D4 E4 F#4 A4 D5')], ziel: -23, raum: -3.5, seite: 0.3, eq: [['regalH', 4200, 0.7, -3.5]] },
      streicher: { auftrag: [
        streicher(z, 'bass', 'G2:3 | F#2:3 | E2:3 | A1:3 | D2:3 | G1:3 | A1:3 | D2:3 | B1:3 | C#2:3 | D2:3 | A1:3 | B1:3 | G1:3 | A1:3 | D2:3', k(0.12, 0.6), 521, T(10)),
        streicher(z, 'cello', 'D3:3 | D3:3 | B2:3 | E3:3 | D3:3 | D3:3 | D3:1.5 E3:1.5 | A2:3 | D3:3 | E3:3 | F#3:3 | E3:3 | D3:3 | D3:3 | D3:1.5 E3:1.5 | A2:3', k(0.12, 0.62), 522, T(10)),
        streicher(z, 'bratsche', 'B3:3 | A3:3 | G3:3 | A3:3 | F#3:3 | G3:3 | A3:1.5 G3:1.5 | F#3:3 | B3:3 | A3:3 | A3:3 | G3:3 | F#3:3 | G3:3 | A3:1.5 G3:1.5 | F#3:3', k(0.1, 0.6), 523, T(10)),
        streicher(z, 'geige2', 'r:3 | D4:3 | D4:3 | D4:1.5 C#4:1.5 | A3:3 | B3:3 | D4:1.5 C#4:1.5 | D4:3 | D4:3 | E4:3 | D4:3 | D4:3 | D4:3 | B3:3 | D4:1.5 C#4:1.5 | D4:3', k(0.08, 0.56), 524, T(10)),
      ], ziel: -28.5, raum: -3 },
      glocke: { auftrag: [glocke(z, [[T(9, 3), 'D4', 0.4], [T(17, 2), 'D4', 0.45], [T(27), 'D4', 0.35]], 531)], ziel: -38, raum: 4 },
    },
  };
}
