// Kampf: dünne Schicht unter den Spielgeräuschen. Bordun auf D, spärliche Trommel im selben Puls wie die Warnung, vereinzelte Seufzer der Streicher, keine Melodie. Tempo 66, 20 Takte.
import { Zeit, ton } from '../score/timing';
import type { StrichTon } from '../instruments/fiddle'; import type { Schlag } from '../instruments/orchestra';
import { streicher, trommel } from '../score/phrases'; import type { Stueck } from '../desk';
export function kampf(): Stueck {
  const N = 20, z = new Zeit(N, 60 / 66 / 2, { [N]: 0 }, 0), T = (t: number, schlag = 1) => t * 3 + schlag - 1;
  // Bordun: lange, überlappende Striche; der letzte reicht über die Naht in den Anfang
  const zug = (m: string, a: number, b: number, v: number): StrichTon => ({ t: z.bei(a), dauer: z.bei(b) - z.bei(a), midi: ton(m), v, an: 2.6, ab: 2.8, bogen: 4.4, vibrato: 1.5, stimmen: 7 });
  const B = [0, 5, 10, 15].flatMap((a, i) => [zug('D2', a, a + 5, 0.5), zug('A2', a + 0.4, a + 5.4, 0.34), zug('D3', a + 1.5, a + (i % 2 ? 4.5 : 3.5), 0.16)]);
  const S: [number, Schlag['art'], number][] = [], paar = (b: number, v: number) => S.push([b, 'tief', v], [b + 0.36, 'tief', v * 0.7]);
  for (let t = 0; t < N; t++) { const dichte = t < 4 ? 0 : t < 8 ? 1 : t < 14 ? 2 : t < 17 ? 1 : 0; if (t % 2 === 0) paar(T(t), 0.52 + 0.05 * dichte); if (dichte && t % 2) S.push([T(t), 'tief', 0.44], [T(t, 3), 'mittel', 0.36]); if (dichte === 2 && t % 2 === 0) S.push([T(t, 2.5), 'mittel', 0.34], [T(t, 3.5), 'mittel', 0.24]); }
  return {
    name: 'kampf', laenge: z.laenge, schleife: true, nachklang: 9, lufs: -28, spitze: -12, hall: { art: 'halle', nachhall: 2.6, vorlauf: 0.03, hoehenHz: 2400, start: 5 }, spuren: {
      bordun: { auftrag: [{ art: 'fiedel', toene: B, name: 'kampf' }], ziel: -31, raum: -7, eq: [['tief', 1000, 0.6, 0], ['glocke', 185, 0.8, -4]] },
      trommel: { auftrag: [trommel(z, S, 711)], ziel: -31, raum: -6, eq: [['tief', 1900, 0.6, 0]] },
      seufzer: { auftrag: [
        streicher(z, 'cello', 'r:7 Bb2:2 A2:4 | r:11 F3:2 E3:4 | r:12 Eb3:2 D3:5', [[7, 0.2], [9, 0.42], [13, 0.08], [24, 0.2], [26, 0.46], [30, 0.08], [42, 0.2], [44, 0.44], [49, 0.06]], 721),
        streicher(z, 'bratsche', 'r:16 D3:2 F3:4 | r:14 A3:2 G3:4 | r:12 F3:2 E3:3', [[16, 0.16], [18, 0.4], [22, 0.06], [36, 0.16], [38, 0.42], [42, 0.06], [54, 0.14], [56, 0.34], [59, 0.05]], 722),
      ], ziel: -34, raum: -1.5 },
    },
  };
}
