// Eisenstollen (Tiefe 3): ein langsamer Amboss schlägt in der verlassenen Schmiede, tiefe Streicher tragen das Waldmotiv in Moll (D – A – B – G – E), in der
// Mitte glüht die Esse auf (F-Dur). Kein Es und kein Horn: Die gehören dem Boss und der Warnung. D-Äolisch, 3/4, Tempo 50, 17 Takte.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import type { WerkTon } from '../instruments/deep';
import type { Schlag } from '../instruments/orchestra';
import { glocke, streicher, trommel } from '../score/phrases';
import { Zeit } from '../score/timing';

const N = 17;

/** Der Amboss: ein Schlag je Takt, jeder zweite federt einmal nach; am Ende jeder Phrase ruht der Hammer. */
function hammer(z: Zeit): WerkTon[] {
  const r = new Zufall('eisen/hammer'), s: WerkTon[] = [];
  for (let t = 0; t < N; t++) {
    if (t === 7 || t === 11 || t === 16) continue;
    const t0 = z.bei(t) + 0.02 + r.gauss() * 0.008;
    s.push({ t: t0, art: 'amboss', v: 0.7 + 0.05 * r.next(), pan: 0.3, fern: 0.45 });
    if (t % 2 === 0) s.push({ t: t0 + 0.42, art: 'amboss', v: 0.3, pan: 0.3, fern: 0.5 });
  }
  return s;
}

export function eisen(): Stueck {
  const z = new Zeit(N, 60 / 50 / 2, { 4: 0.05, 8: 0.09, 12: 0.07, [N]: 0.12 }, 0.012), herz: [number, Schlag['art'], number][] = [];
  for (let t = 0; t < N; t++) herz.push([t * 3, 'tief', 0.5], [t * 3 + 0.4, 'tief', 0.28]);
  return {
    name: 'eisen', laenge: z.laenge, schleife: true, nachklang: 9, lufs: -21, ausgleich: 0.3, hall: { art: 'halle', nachhall: 4.6, vorlauf: 0.06, hoehenHz: 1900, start: 11 }, spuren: {
      amboss: { auftrag: [{ art: 'werk', toene: hammer(z), name: 'eisen' }], ziel: -25.5, raum: 1 },
      herz: { auftrag: [trommel(z, herz, 1101)], ziel: -35, raum: -5, eq: [['tief', 900, 0.6, 0]] },
      bass: { auftrag: [streicher(z, 'bass', 'D2:6 | Bb1:3 F2:3 | G2:3 D2:3 | Bb1:3 C2:3 | F2:3 C2:3 | G2:3 Bb1:3 | D2:3 A1:3 | Bb1:3 C2:3 | D2:4', [[0, 0.34], [12, 0.46], [24, 0.6], [33, 0.6], [42, 0.42], [51, 0.32]], 1111)], ziel: -27, raum: -8 },
      cello: { auftrag: [streicher(z, 'cello', 'r:3 | D3:3 | D3:2 F3:1 | A2:3 | r:1 G2:1 Bb2:1 | D3:1 A3:2 | Bb3:1 G3:2 | E3:3 | F3:3 | G3:3 | Bb3:3 | F3:3 | A3:3 | E3:3 | D3:2 F3:1 | G3:2 E3:1 | D3:4', [[3, 0.2], [9, 0.4], [14, 0.4], [18, 0.64], [22, 0.46], [28, 0.66], [34, 0.62], [40, 0.46], [47, 0.42], [51, 0.1]], 1112)], ziel: -24, raum: -5 },
      bratsche: { auftrag: [streicher(z, 'bratsche', 'r:21 | G3:3 | C4:3 | E4:2 D4:1 | D4:3 | D4:2 F4:1 | D4:3 | C4:3 | Bb3:3 | C4:2 Bb3:1 | A3:3', [[21, 0.08], [27, 0.5], [33, 0.56], [39, 0.34], [46, 0.26], [51, 0.05]], 1113)], ziel: -28, raum: -3 },
      glut: { auftrag: [streicher(z, 'geige2', 'r:24 | A4:3 | G4:3 | G4:3 | F4:4', [[24, 0.05], [29, 0.4], [33, 0.38], [37, 0.03]], 1114)], ziel: -34, raum: 0 },
      glocke: { auftrag: [glocke(z, [[0, 'D3', 0.44], [24, 'F3', 0.42], [36, 'D3', 0.4]], 1121)], ziel: -35, raum: 2 },
    },
  };
}
