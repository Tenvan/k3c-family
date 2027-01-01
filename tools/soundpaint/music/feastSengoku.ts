// Fest in Sengoku: Laternen über dem Wasser. Die Harfe zupft wie eine Koto offene Quinten der Reihe D – E – G – A – H, die Flöte singt mit
// Vorschlägen darüber; in der Mitte färben Es und B die Reihe dunkler. 3/4, Tempo 63, 18 Takte.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import { brechung, glocke, harfe, singe, streicher, trommel, type HTon } from '../score/phrases';
import { Zeit, floetenmelodie, melodie } from '../score/timing';
import type { Schlag } from '../instruments/orchestra';

/** Koto-Figuren je Takt: tiefer Griff, dann aufsteigende Tropfen mit Lücken. */
const KOTO = [
  'D3+A3 . D4 E4 A4 .', 'G3 . D4 E4 . B4', 'D3+A3 . D4 E4 A4 .', 'A2+E3 . A3 B3 E4 .',
  'G2+D3 . B3 D4 E4 .', 'A2+E3 . A3 D4 E4 .', 'D3+A3 . E4 . A4 B4', 'G2+D3 . D4 E4 . .',
  'D3+A3 . D4 Eb4 A4 .', 'G2+D3 . G3 Bb3 D4 .', 'D3+A3 . Eb4 D4 . A3', 'A2+D3 . A3 Bb3 D4 .',
  'G2+D3 . B3 D4 E4 .', 'A2+E3 . A3 B3 E4 .', 'D3+A3 . D4 E4 A4 B4', 'G2+D3 . D4 E4 . .', 'D3+A3 . . D4 . E4', 'D3+A3 . A4 . E4 .',
];

export function festSengoku(): Stueck {
  const z = new Zeit(18, 60 / 63 / 2, { 2: 0, 8: 0.07, 12: 0.06, 18: 0.12 }), r = new Zufall('fest-sengoku');
  const koto: HTon[] = [...KOTO.flatMap((t, i) => brechung(i * 3, t, 0.44 + 0.08 * Math.sin((Math.PI * i) / 17))), ...singe('A4:1 Bb4:0.5 A4:0.5 G4:1 | D5:2 Bb4:1 | A4:1 G4:0.5 Eb4:0.5 D4:1 | D4:3', 24, 0.5)];
  const F = [
    ...floetenmelodie(z, melodie('D4:3 ~E4:1 ~G4:2 | A4:5 r:1 | B4/A4:3 ~A4:1 ~G4:2 | A4/G4:2 ~G4:1 ~E4:3 | D5/B4:3 ~B4:1 ~A4:2 | G4:2 ~E4:4', 2), 0.56, r),
    ...floetenmelodie(z, melodie('B4/A4:3 ~D5:3 | E5/D5:3 ~B4:1 ~A4:2 | A4:3 ~G4:1 ~E4:2 | D4:5 r:1', 12), 0.6, r),
  ];
  const s: [number, Schlag['art'], number][] = [0, 6, 12, 18, 24, 30, 36, 42, 48].flatMap((b): [number, Schlag['art'], number][] => [[b, 'tief', 0.46], [b + 4.5, 'mittel', 0.24]]);
  const ruhe: [number, number][] = [[0, 0.24], [24, 0.4], [40, 0.46], [54, 0.22]];
  return {
    name: 'fest-sengoku', laenge: z.laenge, schleife: true, nachklang: 7, lufs: -20.5, hall: { art: 'halle', nachhall: 3.2, vorlauf: 0.03, hoehenHz: 3400, start: 5 }, spuren: {
      koto: { auftrag: [harfe(z, koto, 881, 'D3 A3 D4 E4 G4 A4')], ziel: -21.5, raum: -5, seite: 0.15 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'fest-sengoku', pan: -0.15 } }], ziel: -23, raum: -1.5 },
      streicher: { auftrag: [streicher(z, 'cello', 'D3:12 | G2:3 | A2:3 | D3:3 | G2:3 | D3:3 | G2:3 | D3:6 | G2:3 | A2:3 | D3:3 | G2:3 | D3:6', ruhe, 891), streicher(z, 'bratsche', 'A3:12 | D3:3 | E3:3 | A3:3 | D3:3 | A3:3 | D3:3 | A3:6 | D3:3 | E3:3 | A3:3 | D3:3 | A3:6', ruhe, 892)], ziel: -29.5, raum: -3 },
      trommel: { auftrag: [trommel(z, s, 893)], ziel: -32, raum: -4 },
      glocke: { auftrag: [glocke(z, [[0, 'D4', 0.45], [24, 'A3', 0.4], [36, 'D4', 0.4]], 895)], ziel: -33, raum: 2 },
    },
  };
}
