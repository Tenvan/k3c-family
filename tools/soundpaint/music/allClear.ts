// Entwarnung: das Leitmotiv D-A-H löst sich nach Dur (G nach D, wie ein Amen). Harfe, Laute, warme Streicher. Rund 7,5 s.
import { Zeit } from '../score/timing';
import type { LautenTon } from '../instruments/lute';
import { glocke, harfe, punkt, streicher } from '../score/phrases'; import type { Stueck } from '../desk';
export function entwarnung(): Stueck {
  const z = new Zeit(4, 60 / 76 / 2, { 4: 0 }, 0), t = (b: number) => z.bei(0, b * 2) + 0.05;
  const L: LautenTon[] = [38, 54, 57, 62].map((midi, i) => ({ t: t(3) + 0.03 + i * 0.045, dauer: 4.2, midi, v: 0.42 - 0.03 * i, stelle: 0.24 }));
  return {
    name: 'entwarnung', laenge: 7.6, schleife: false, nachklang: 2.5, ausblenden: 2.6, lufs: -20.5, hall: { art: 'halle', nachhall: 3.3, vorlauf: 0.03, hoehenHz: 3400, start: 5 }, spuren: {
      harfe: { auftrag: [harfe(z, [punkt(0, 1.06, 'G2', 0.36), punkt(0, 1.06, 'D3', 0.34), punkt(0, 1.06, 'D4', 0.56), punkt(0, 1.75, 'A4', 0.58, 1.4), punkt(0, 2.5, 'B4', 0.64, 1.7), punkt(1, 1, 'D2', 0.4), punkt(1, 1, 'A4', 0.58), punkt(1, 1.75, 'F#4', 0.52), punkt(1, 3, 'D5', 0.42), punkt(2, 1.5, 'A5', 0.26)], 801, 'D2 A2 D3 F#3 A3 D4 F#4 A4')], ziel: -21.5, raum: -3, seite: 0.15 },
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'entwarnung' }], ziel: -27, raum: -5, seite: -0.3 },
      streicher: { auftrag: [
        streicher(z, 'bass', 'G1:3 | D2:4', [[0, 0.3], [2.4, 0.62], [4, 0.5], [7, 0.1]], 811), streicher(z, 'cello', 'D3:3 | A2:4', [[0, 0.3], [2.4, 0.64], [4, 0.5], [7, 0.1]], 812),
        streicher(z, 'bratsche', 'G3:3 | F#3:4', [[0, 0.26], [2.4, 0.62], [4, 0.5], [7, 0.08]], 813), streicher(z, 'geige2', 'B3:3 | A3:1 D4:3', [[0, 0.22], [2.4, 0.6], [4, 0.46], [7, 0.06]], 814),
      ], ziel: -24.5, raum: -4 },
      glocke: { auftrag: [glocke(z, [[3, 'D4', 0.4]], 821)], ziel: -35, raum: 3 },
    },
  };
}
