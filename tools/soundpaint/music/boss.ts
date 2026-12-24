// Boss: die Kampfmusik mit mehr Gewicht. Derselbe Bordun auf D, langsamere und tiefere Trommel, dazu ein Motiv aus den Seufzern des Kampfes (F–E und Es–D) als chromatischer Abstieg der tiefen Streicher. Kein Horn: Das kündigt im Spiel den Angriff an. Tempo 56, 18 Takte.
import { Zeit, ton } from '../score/timing';
import type { StrichTon } from '../instruments/fiddle'; import type { Schlag } from '../instruments/orchestra';
import { glocke, streicher, trommel } from '../score/phrases'; import type { Stueck } from '../desk';

/** Trommel: schwerer Doppelschlag auf der Eins, im Mittelteil Antworten der mittleren Trommel. */
function schlaege(takte: number): [number, Schlag['art'], number][] {
  const s: [number, Schlag['art'], number][] = [];
  for (let t = 0; t < takte; t++) {
    const b = t * 3, dichte = t < 4 ? 0 : t < 9 ? 1 : t < 13 ? 2 : t < 15 ? 1 : 0;
    s.push([b, 'tief', 0.8 + 0.06 * dichte], [b + 0.36, 'tief', 0.52 + 0.05 * dichte]);
    if (dichte > 0) s.push([b + 2, 'mittel', 0.4 + 0.06 * dichte]);
    if (dichte > 1) s.push([b + 1.5, 'tief', 0.5], [b + 2.5, 'mittel', 0.36]);
  }
  return s;
}

export function boss(): Stueck {
  const N = 18, z = new Zeit(N, 60 / 56 / 2, { [N]: 0 }, 0);
  // Bordun wie im Kampf; der letzte Strich reicht über die Naht in den Anfang
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 2.4, ab: 2.8, bogen: 4.4, vibrato: 1.5, stimmen: 7 });
  const bordun = [0, 6, 12].flatMap((a) => [zug('D2', a, a + 6, 0.55), zug('A2', a + 0.4, a + 6.4, 0.32)]);
  return {
    name: 'boss', laenge: z.laenge, schleife: true, nachklang: 9, lufs: -25.5, spitze: -9, hall: { art: 'halle', nachhall: 3, vorlauf: 0.03, hoehenHz: 2300, start: 5 }, spuren: {
      bordun: { auftrag: [{ art: 'fiedel', toene: bordun, name: 'boss' }], ziel: -31.5, raum: -7, eq: [['tief', 1000, 0.6, 0], ['glocke', 185, 0.8, -4]] },
      trommel: { auftrag: [trommel(z, schlaege(N), 811)], ziel: -26.5, raum: -7, eq: [['tief', 1700, 0.6, 0], ['regalT', 110, 0.7, 2]] },
      tiefe: { auftrag: [
        streicher(z, 'bass', 'D2:12 | A1:6 | D2:6 | Eb2:3 | D2:12 | Bb1:3 | A1:3 | D2:9', [[0, 0.4], [9, 0.52], [15, 0.5], [24, 0.66], [30, 0.74], [38, 0.8], [44, 0.6], [54, 0.4]], 821),
        streicher(z, 'cello', 'r:3 D3:2 F3:1 | E3:2 Eb3:1 | D3:3 | A2:2 Bb2:1 | A2:3 | D3:2 F3:1 | E3:2 Eb3:1 | D3:6 | D3:3 | D3:2 Eb3:1 | D3:3 | F3:2 E3:1 | Eb3:2 D3:1 | A2:2 Bb2:1 | A2:4', [[3, 0.4], [6, 0.62], [11, 0.34], [13, 0.52], [17, 0.3], [19, 0.52], [22, 0.72], [27, 0.42], [33, 0.76], [38, 0.6], [40, 0.78], [44, 0.5], [47, 0.52], [52, 0.14]], 822),
      ], ziel: -26.5, raum: -4 },
      hoehe: { auftrag: [
        streicher(z, 'bratsche', 'r:18 | A3:3 | G3:3 | F3:3 | r:3 | A3:2 C4:1 | B3:2 Bb3:1 | A3:5', [[18, 0.12], [22, 0.44], [26, 0.2], [30, 0.4], [34, 0.76], [38, 0.42], [41, 0.08]], 823),
        streicher(z, 'geige2', 'r:30 | A3:2 C4:1 | B3:2 Bb3:1 | A3:4', [[30, 0.2], [34, 0.62], [37, 0.36], [40, 0.05]], 824),
      ], ziel: -32, raum: -2 },
      glocke: { auftrag: [glocke(z, [[0, 'D3', 0.5], [30, 'D3', 0.62]], 831)], ziel: -39, raum: 1 },
    },
  };
}
