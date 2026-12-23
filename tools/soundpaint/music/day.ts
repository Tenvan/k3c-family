// Tag: Laute und Flöte im Gespräch, D-mixolydisch (Fis wie am Morgen, aber C statt Cis wie am Abend). 3/4, Tempo 78, 36 Takte.
import { Zufall } from '../dsp/chamber';
import { Zeit, begleite, floetenmelodie as fl, melodie as mel, ton, zupfmelodie } from '../score/timing';
import type { LautenTon } from '../instruments/lute'; import type { Schlag } from '../instruments/frameDrum'; import type { StrichTon } from '../instruments/fiddle';
import type { Stueck } from '../desk';

export function tag(): Stueck {
  const z = new Zeit(36, 60 / 78 / 2, { 4: 0.09, 8: 0.05, 12: 0.1, 16: 0.09, 20: 0.05, 24: 0.1, 28: 0.05, 32: 0.12, 36: 0.17 }, 0.016), r = new Zufall('tag'), L: LautenTon[] = [];
  // 0 bis 3: Laute allein, offene Griffe
  L.push(...begleite(z, 'D9 vorhalt | Cd halb | GD ruhe | D9 bass', 0, (t) => 0.4 + 0.015 * t, r));
  // 4 bis 11: Flöte singt, Laute lässt Luft
  L.push(...begleite(z, 'D gang | Cadd halb | DF ruhe | GD bass | D gang | G halb | Am7 ruhe | D bass', 4, 0.42, r), ...zupfmelodie(z, mel('r:2 B3:1 C4:1 D4:2', 7), 0.44, r), ...zupfmelodie(z, mel('r:3 A3:1 D4:2', 11), 0.4, r));
  // 12 bis 15: Laute antwortet allein, zweiter Takt ist das Leitmotiv
  L.push(...begleite(z, 'D bass | G bass | Cadd bass | D ruhe', 12, 0.42, r), ...zupfmelodie(z, mel('D4:1 E4:1 F#4:1 G4:1 A4:2 | B4:3 A4:1 G4:2 | E4:3 D4:1 C4:2 | D4:6', 12), 0.54, r));
  // 16 bis 23: Laute ruft mit dem Leitmotiv, Flöte antwortet
  L.push(...begleite(z, 'D halb | GB halb | DF bass | G ruhe | Bm halb | Cadd halb | Am7 bass | D ruhe', 16, 0.4, r), ...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | B4:3 A4:1 G4:2 | A4:6', 16), 0.53, r), ...zupfmelodie(z, mel('D4:3 E4:1 A4:2 | C5:3 B4:1 G4:2 | A4:6', 20), 0.55, r));
  // 24 bis 31: zwei Flöten, wärmste Stelle
  L.push(...begleite(z, 'GB gang | Em7 gang | Am7 halb | G bass | D gang | GB gang | Am7 halb | D ruhe', 24, (t) => 0.44 - 0.012 * Math.abs(t - 27), r), ...zupfmelodie(z, mel('r:2 D4:1 G4:1 A4:2', 27), 0.46, r));
  // 32 bis 35: Erinnerung eine Oktave tiefer, dann Atempause vor dem Anfang
  L.push(...begleite(z, 'D bass | Cadd bass | D9 ruhe | -', 32, 0.36, r), ...zupfmelodie(z, mel('A3:3 B3:1 D4:2 | C4:3 B3:1 G3:2 | A3:6 | r:2 E4:2 A3:2', 32), 0.48, r, 0.3, 1.2));
  const F = [
    ...fl(z, mel('A4:3 ~B4:1 ~D5:2 | ~C5:3 ~B4:1 ~G4:2 | A4:5 r:1', 4), 0.55, r), ...fl(z, mel('A4:3 ~B4:1 ~D5:2 | ~E5:3 ~D5:1 ~B4:2 | C5:3 ~A4:1 ~G4:2 | ~F#4:4 r:2', 8), 0.57, r),
    ...fl(z, mel('r:2 D5:1 ~E5:1 ~D5:2 | ~B4:4 r:2', 18), 0.5, r), ...fl(z, mel('r:2 C5:1 ~B4:1 ~A4:2 | ~F#4:4 r:2', 22), 0.5, r),
    ...fl(z, mel('D5:4 ~C5:2 | ~B4:4 ~G4:2 | A4:3 ~B4:1 ~C5:2 | ~B4:4 r:2', 24), 0.58, r), ...fl(z, mel('D5:4 ~C5:2 | ~B4:3 ~A4:1 ~G4:2 | A4:3 ~G4:1 ~E4:2 | ~D4:5 r:1', 28), 0.56, r),
  ];
  const F2 = fl(z, mel('F#4:6 | ~G4:6 | ~E4:6 | ~F#4:5 r:1', 28), 0.42, new Zufall('tag2'));
  const S: Schlag[] = [];
  for (let t = 16; t < 31; t++) { const d = t < 24 ? 0.32 : 0.42, j = () => r.gauss() * 0.008; S.push({ t: z.bei(t) + j(), v: d * r.bereich(0.9, 1.1), art: 'dum', f: 86 }); if (t % 4 !== 3) S.push({ t: z.bei(t, 3) + j(), v: d * 0.7 * r.bereich(0.85, 1.1), art: 'tak', f: 86 }); if (t % 2) S.push({ t: z.bei(t, 5) + j(), v: d * 0.5, art: 'tak', f: 86 }); }
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 3, ab: 3.5, bogen: 3.4, vibrato: 3, stimmen: 7 });
  return {
    name: 'tag', laenge: z.laenge, schleife: true, nachklang: 8, lufs: -20, hall: { art: 'stube', t60: 3, vor: 0.024, hell: 4000 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'tag' }], ziel: -22.8, raum: -8.5 },
      floete: { auftrag: [{ art: 'floete', toene: F, wie: { name: 'tag' } }], ziel: -22, raum: -4 },
      floete2: { auftrag: [{ art: 'floete', toene: F2, wie: { name: 'tag2', pan: -0.28 } }], ziel: -27, raum: -2 },
      bordun: { auftrag: [{ art: 'fiedel', toene: [zug('D3', 4, 11.5, 0.5), zug('A3', 5, 11, 0.3), zug('D3', 16, 31.5, 0.5), zug('A3', 20, 31, 0.34)], name: 'tag' }], ziel: -34.5, raum: -3.5 },
      trommel: { auftrag: [{ art: 'rahmen', toene: S, name: 'tag' }], ziel: -36, raum: -3.5 },
    },
  };
}
