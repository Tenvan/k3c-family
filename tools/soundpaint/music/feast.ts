// Fest nach dem Sieg über den Endboss: ein langsamer Reigen am Feuer. Laute, Flöte, Harfe und ein leiser Bordun in D-Dur, 3/4, Tempo 92,
// 26 Takte (Vorspiel, A, A mit Harfe, B). Die Trommel tupft nur mit den Fingern.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import type { StrichTon } from '../instruments/fiddle';
import type { Schlag } from '../instruments/frameDrum';
import { harfe, singe } from '../score/phrases';
import { Zeit, begleite, floetenmelodie, melodie, ton, zupfmelodie } from '../score/timing';

const A = 'F#4:2 ~A4:2 D5:2 | B4:3 ~A4:1 ~G4:2 | A4:2 ~F#4:2 D4:2 | E4:4 r:2 | F#4:2 ~A4:2 D5:2 | B4:3 ~C#5:1 ~D5:2 | C#5:2 ~A4:2 ~E4:2 | D4:5 r:1';
const B = 'B4:2 ~D5:2 ~B4:2 | A4:3 ~F#4:3 | G4:2 ~B4:2 ~G4:2 | E4:5 r:1 | B4:2 ~D5:2 ~E5:2 | D5:3 ~A4:3 | G4:2 ~F#4:2 ~E4:2 | D4:5 r:1';

export function fest(): Stueck {
  const z = new Zeit(26, 60 / 92 / 2, { 2: 0, 10: 0.05, 18: 0.05, 26: 0.1 }), r = new Zufall('fest'), S: Schlag[] = [];
  const reigen = 'D wiege | G gang | D wiege | A7s gang | D wiege | G gang | A7 wiege | D gang';
  const L = [
    ...begleite(z, `D wiege | D gang | ${reigen} | ${reigen} | G wiege | D gang | Em7 wiege | A7s gang | G wiege | D gang | A7s wiege | D9 vorhalt`, 0, (t) => 0.42 + 0.06 * Math.sin((Math.PI * t) / 25), r),
    ...zupfmelodie(z, melodie('A4:2 F#4:1 E4:1 D4:2', 1), 0.42, r),
  ];
  const F = [...floetenmelodie(z, melodie(A, 2), 0.6, r), ...floetenmelodie(z, melodie(B, 18), 0.62, r)];
  const F2 = floetenmelodie(z, melodie('D4:2 ~F#4:2 A4:2 | G4:3 ~F#4:1 ~E4:2 | F#4:2 ~D4:2 D4:2 | r:6 | D4:2 ~F#4:2 A4:2 | G4:3 ~A4:1 ~B4:2 | A4:2 ~E4:2 ~E4:2 | D4:5 r:1', 10), 0.42, new Zufall('fest2'));
  for (let t = 2; t < 26; t++) { const j = () => r.gauss() * 0.008, v = 0.4; S.push({ t: z.bei(t) + j(), v, art: 'dum', f: 92 }, { t: z.bei(t, 2) + j(), v: v * 0.6, art: 'tak', f: 92 }, { t: z.bei(t, 4) + j(), v: v * 0.7, art: 'tak', f: 92 }); }
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 2, ab: 2.5, bogen: 2.6, vibrato: 3, stimmen: 7 });
  return {
    name: 'fest', laenge: z.laenge, schleife: true, nachklang: 6, lufs: -20.5, hall: { art: 'stube', t60: 2.4, vor: 0.022, hell: 4200 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'fest' }], ziel: -22, raum: -8 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'fest' } }], ziel: -22.5, raum: -4 },
      floete2: { auftrag: [{ art: 'floete', toene: F2, wie: { name: 'fest2', pan: -0.3 } }], ziel: -27, raum: -2.5 },
      harfe: { auftrag: [harfe(z, [...singe('F#4:1 A4:1 D5:1 | B4:1.5 A4:0.5 G4:1 | A4:1 F#4:1 D4:1 | E4:3 | F#4:1 A4:1 D5:1 | B4:1.5 C#5:0.5 D5:1 | C#5:1 A4:1 E4:1 | D4:3', 30, 0.5), ...singe('D5:3 | F#4:3 | B4:3 | A4:3 | D5:3 | F#4:3 | E4:3 | D4:3', 54, 0.34)], 871, 'D3 A3 D4 F#4 A4 D5')], ziel: -24, raum: -5, seite: 0.25 },
      bordun: { auftrag: [{ art: 'fiedel', toene: [zug('D3', 10, 25.5, 0.46), zug('A3', 10, 25.5, 0.36)], name: 'fest' }], ziel: -34, raum: -4 },
      trommel: { auftrag: [{ art: 'rahmen', toene: S, name: 'fest' }], ziel: -32, raum: -6 },
    },
  };
}
