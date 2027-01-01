// Sieg: Das Leitmotiv D – A – H – G kommt nach Hause. Harfe und Streicher in D-Dur, 3/4, Tempo 66, 18 Takte; in der zweiten Hälfte
// antwortet die Flöte. Festlich, aber ruhig: keine Trompeten, kein Schlagzeug.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import { brechung, glocke, harfe, singe, streicher, type HTon } from '../score/phrases';
import { Zeit, floetenmelodie, melodie } from '../score/timing';

/** Harfe je Takt: Brechung über den Akkord, zur Mitte hin voller. */
const HARFE = [
  'D3 A3 D4 F#4 A4 .', 'G2 D3 B3 D4 G4 .', 'D3 A3 D4 F#4 A4 F#4', 'A2 E3 A3 C#4 E4 .',
  'B2 F#3 B3 D4 F#4 D4', 'G2 D3 B3 D4 G4 B4', 'F#2 D3 A3 D4 F#4 A4', 'A2 E3 A3 C#4 E4 A4',
  'D3 A3 D4 F#4 A4 D5', 'G2 D3 B3 D4 G4 B4', 'E2 B2 G3 B3 E4 G4', 'A2 E3 A3 C#4 E4 A4',
  'B2 F#3 B3 D4 F#4 B4', 'G2 D3 G3 B3 D4 G4', 'A2 E3 A3 D4 E4 .', 'D3 A3 D4 F#4 . A4', 'G2 D3 B3 . D4 .', 'D3 A3 D4 . F#4 .',
];

export function sieg(): Stueck {
  const z = new Zeit(18, 60 / 66 / 2, { 4: 0.05, 8: 0.07, 12: 0.05, 18: 0.12 }), r = new Zufall('sieg');
  const griff: HTon[] = HARFE.flatMap((t, i) => brechung(i * 3, t, 0.4 + 0.14 * Math.sin((Math.PI * i) / 17)));
  const oben = [...singe('D5:1 A5:2 | B5:1 G5:2 | F#5:3', 0, 0.42), ...singe('A5:1 F#5:2 | D5:1 B4:2 | A4:3', 45, 0.34)];
  const F = floetenmelodie(z, melodie('D4:2 ~A4:4 | B4:3 ~A4:1 ~G4:2 | G4:3 ~F#4:1 ~E4:2 | E4:2 ~A4:4 | D5:3 ~C#5:1 ~B4:2 | B4:3 ~A4:1 ~G4:2 | A4:3 ~G4:1 ~E4:2 | F#4:5 r:1', 8), 0.56, r);
  const bogen: [number, number][] = [[0, 0.24], [12, 0.44], [24, 0.6], [36, 0.7], [45, 0.46], [54, 0.22]];
  return {
    name: 'sieg', laenge: z.laenge, schleife: true, nachklang: 6.5, lufs: -20, ausgleich: 0.3, hall: { art: 'halle', nachhall: 3.3, vorlauf: 0.03, hoehenHz: 3400, start: 5 }, spuren: {
      harfe: { auftrag: [harfe(z, [...griff, ...oben], 841, 'D2 A2 D3 F#3 A3 D4 F#4 A4 D5')], ziel: -21.5, raum: -4, seite: 0.12 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'sieg', pan: -0.2 } }], ziel: -24.5, raum: -3 },
      melodie: { auftrag: [streicher(z, 'melodie', 'r:3 | r:3 | D4:1 A4:2 | A4:3 | B4:1 A4:2 | G4:2 B4:1 | A4:3 | E4:3 | F#4:3 | G4:3 | E4:3 | C#4:3 | D4:3 | B3:3 | A3:3 | A3:3', bogen, 851)], ziel: -25, raum: -4 },
      streicher: { auftrag: [
        streicher(z, 'bass', 'D2:3 | G1:3 | D2:3 | A1:3 | B1:3 | G1:3 | F#1:3 | A1:3 | D2:3 | G1:3 | E2:3 | A1:3 | B1:3 | G1:3 | A1:3 | D2:3 | G1:3 | D2:3', bogen, 852),
        streicher(z, 'cello', 'A2:3 | B2:3 | A2:3 | C#3:3 | D3:3 | D3:3 | D3:3 | E3:3 | D3:3 | D3:3 | B2:3 | E3:3 | D3:3 | D3:3 | E3:3 | D3:3 | D3:3 | A2:3', bogen, 853),
        streicher(z, 'bratsche', 'F#3:3 | G3:3 | F#3:3 | E3:3 | F#3:3 | G3:3 | F#3:3 | E3:3 | F#3:3 | G3:3 | G3:3 | E3:3 | F#3:3 | G3:3 | E3:3 | F#3:3 | G3:3 | F#3:3', bogen, 854),
        streicher(z, 'geige2', 'A3:3 | B3:3 | A3:3 | A3:3 | B3:3 | B3:3 | A3:3 | A3:3 | A3:3 | B3:3 | B3:3 | A3:3 | B3:3 | B3:3 | A3:3 | A3:3 | B3:3 | A3:3', bogen, 855),
      ], ziel: -25, raum: -4.5 },
      glocke: { auftrag: [glocke(z, [[0, 'D4', 0.4], [24, 'D4', 0.5], [45, 'A3', 0.35]], 861)], ziel: -34, raum: 2 },
    },
  };
}
