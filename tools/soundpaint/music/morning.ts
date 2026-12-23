// Morgen: Laute und Flöte in D-Dur, 3/4, Tempo 76, 19 Takte. Motiv D – E – A | H – A – G | A; zum Schluss eine zweite, leisere Flöte.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import type { StrichTon } from '../instruments/fiddle';
import type { Schlag } from '../instruments/frameDrum';
import type { LautenTon } from '../instruments/lute';
import { Zeit, begleite, floetenmelodie as fl, melodie as mel, ton, zupfmelodie } from '../score/timing';

function lautenstimme(z: Zeit, r: Zufall): LautenTon[] {
  return [
    ...begleite(z, 'D9 vorhalt | G gang | D wiege | G wiege | DF gang | A7s ruhe | D wiege | G wiege | A7s gang | D9 ruhe | Bm wiege | Em7 wiege | G gang | As vorhalt | D wiege | G wiege | A7s gang | D ruhe | D9 roll', 0, (t) => 0.42 + 0.07 * Math.sin((Math.PI * t) / 18), r),
    ...zupfmelodie(z, mel('r:4 F#4:1 E4:1', 1), 0.46, r), ...zupfmelodie(z, mel('r:2 F#4:1 E4:1 D4:2', 5), 0.5, r),
    ...zupfmelodie(z, mel('r:3 C#4:1 B3:1 C#4:1', 13), 0.46, r), ...zupfmelodie(z, mel('r:3 D4:1 E4:1 A4:1 | r:6', 17), 0.42, r),
  ];
}

export function morgen(): Stueck {
  const z = new Zeit(19, 60 / 76 / 2, { 2: 0.05, 6: 0.05, 10: 0.08, 14: 0.08, 19: 0.17 }), r = new Zufall('morgen'), L = lautenstimme(z, r);
  const F = [
    ...fl(z, mel('D4:3 ~E4:1 ~A4:2 | B4:3 ~A4:1 ~G4:2 | A4:6 | ~A4:1 r:5 | D4:3 ~E4:1 ~A4:2 | ~D5:3 ~B4:1 ~A4:2 | G4:3 ~F#4:1 ~E4:2 | E4:2 ~F#4:4', 2), 0.58, r),
    ...fl(z, mel('D5:3 ~C#5:1 ~D5:2 | E5:3 ~D5:1 ~B4:2 | B4:3 ~A4:1 ~F#4:2 | A4:5 r:1', 10), 0.64, r),
    ...fl(z, mel('D4:3 ~E4:1 ~A4:2 | C#5/B4:3 ~A4:1 ~G4:2 | F#4:3 ~G4:1 ~E4:2 | ~D4:5 r:1', 14), 0.6, r),
  ];
  const F2 = fl(z, mel('F#4:3 ~G4:1 ~D5:2 | D5:3 ~C#5:1 ~B4:2 | A4:3 ~B4:1 ~A4:2 | F#4:5 r:1', 14), 0.44, new Zufall('morgen2'));
  const S: Schlag[] = [];
  for (let t = 6; t < 17; t++) { const d = 0.4, j = () => r.gauss() * 0.008; S.push({ t: z.bei(t) + j(), v: d, art: 'dum', f: 86 }, { t: z.bei(t, 3) + j(), v: d * 0.7, art: 'tak', f: 86 }, { t: z.bei(t, 5) + j(), v: d * 0.55, art: 'tak', f: 86 }); }
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 3, ab: 3, bogen: 3.4, vibrato: 3, stimmen: 7 });
  return {
    name: 'morgen', laenge: z.laenge, schleife: true, nachklang: 7, lufs: -20, hall: { art: 'stube', t60: 3, vor: 0.024, hell: 4200 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'morgen' }], ziel: -22, raum: -8.4 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'morgen' } }], ziel: -22, raum: -3.9 },
      floete2: { auftrag: [{ art: 'floete', toene: F2, wie: { name: 'morgen2', pan: -0.25 } }], ziel: -26.5, raum: -1.9 },
      bordun: { auftrag: [{ art: 'fiedel', toene: [zug('D3', 2, 17, 0.5), zug('A3', 6, 17, 0.36)], name: 'morgen' }], ziel: -34, raum: -3.4 },
      trommel: { auftrag: [{ art: 'rahmen', toene: S, name: 'morgen' }], ziel: -35, raum: -3.4 },
    },
  };
}
