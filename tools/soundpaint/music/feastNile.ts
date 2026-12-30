// Fest am Nil: Fackeln am Ufer. Die Laute spielt wie eine Oud über dem liegenden D, die Flöte singt wie eine Ney in der Reihe
// D – Es – Fis – G – A – B – C, die Rahmentrommel wiegt leise mit. 6/8-Gefühl, Tempo 80, 22 Takte.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import type { StrichTon } from '../instruments/fiddle';
import type { Schlag } from '../instruments/frameDrum';
import type { LautenTon } from '../instruments/lute';
import { harfe, singe } from '../score/phrases';
import { Zeit, floetenmelodie, melodie, ton, zupfmelodie } from '../score/timing';

/** Lautenfigur je Takt: Bass auf der Eins, darüber sechs Achtel mit Lücken. */
const OUD = { D: 'D2:1 A3:1 D4:1 F#4:1 D4:1 A3:1', D2: 'D2:1 A3:1 D4:1 Eb4:1 D4:2', G: 'G2:1 D3:1 Bb3:1 D4:1 Bb3:1 D3:1', C: 'C3:1 G3:1 C4:1 Eb4:1 C4:1 G3:1' } as const;
const PLAN: (keyof typeof OUD)[] = ['D', 'D2', 'D', 'D2', 'G', 'D', 'G', 'C', 'D2', 'D', 'G', 'C', 'G', 'D2', 'D', 'G', 'D', 'D2', 'G', 'C', 'D2', 'D'];

export function festNil(): Stueck {
  const z = new Zeit(22, 60 / 80 / 2, { 2: 0, 10: 0.05, 16: 0.05, 22: 0.1 }), r = new Zufall('fest-nil'), S: Schlag[] = [];
  const L: LautenTon[] = PLAN.flatMap((p, t) => zupfmelodie(z, melodie(OUD[p], t), 0.44, r, 0.22, 0.5));
  const F = [
    ...floetenmelodie(z, melodie('A4:3 ~Bb4:1 ~A4:2 | G4:2 ~F#4:1 ~G4:3 | A4:2 ~G4:1 ~Bb4:3 | A4:5 r:1 | D5:3 ~C5:1 ~Bb4:2 | C5:2 ~Bb4:1 ~G4:3 | A4:2 ~G4:1 ~F#4:1 ~Eb4:2 | D4:5 r:1', 2), 0.58, r),
    ...floetenmelodie(z, melodie('F#4:2 ~G4:1 ~A4:3 | G4:2 ~F#4:1 ~Eb4:3 | G4:3 ~A4:1 ~Bb4:2 | G4:2 ~F#4:1 ~Eb4:1 ~D4:2 | D4:5 r:1', 16), 0.54, r),
  ];
  for (let t = 2; t < 22; t++) { const j = () => r.gauss() * 0.008; for (const [p, art, v] of [[0, 'dum', 0.46], [2, 'tak', 0.26], [3, 'dum', 0.3], [5, 'tak', 0.24]] as const) S.push({ t: z.bei(t, p) + j(), v, art, f: 84 }); }
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 3, ab: 3, bogen: 3.2, vibrato: 3, stimmen: 7 });
  return {
    name: 'fest-nil', laenge: z.laenge, schleife: true, nachklang: 6, lufs: -20.5, hall: { art: 'stube', t60: 2.8, vor: 0.024, hell: 4000 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'fest-nil' }], ziel: -22, raum: -7 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'fest-nil', pan: -0.12 } }], ziel: -22.5, raum: -2.5 },
      harfe: { auftrag: [harfe(z, [...singe('D5:1.5 C5:0.5 Bb4:1 | C5:1 Bb4:0.5 G4:1.5 | Bb4:1 A4:0.5 G4:1.5 | A4:1.5 G4:0.5 Eb4:1 | F#4:3 | G4:1.5 Bb4:1.5', 30, 0.5)], 897, 'D3 A3 D4 F#4 A4 D5')], ziel: -25, raum: -4, seite: 0.28 },
      bordun: { auftrag: [{ art: 'fiedel', toene: [zug('D3', 2, 21.5, 0.5), zug('A3', 10, 21.5, 0.32)], name: 'fest-nil' }], ziel: -33, raum: -3 },
      trommel: { auftrag: [{ art: 'rahmen', toene: S, name: 'fest-nil' }], ziel: -30.5, raum: -5 },
    },
  };
}
