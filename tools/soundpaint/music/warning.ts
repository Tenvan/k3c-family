// Warnung: Vorahnung, bevor Gegner zu sehen sind. Tempo 66, 6 Takte, danach steht der letzte Akkord offen (A ohne Terz mit B: löst sich erst im Kampf auf D).
import { Zeit } from '../score/timing';
import { glocke, streicher, trommel } from '../score/phrases'; import type { Schlag } from '../instruments/orchestra'; import type { Stueck } from '../desk'; import type { Ruf } from '../voices';
const D3 = 146.832, A3 = 220, Bb3 = 233.082;
export function warnung(): Stueck {
  const z = new Zeit(7, 60 / 66 / 2, { 7: 0 }, 0), s = 60 / 66, T = (t: number, schlag = 1) => t * 3 + schlag - 1;
  // Horn: erster Ruf sofort von links, Antwort von rechts, etwas näher, bleibt einen Halbton zu hoch stehen
  const rufe: Ruf[] = [
    { t: 0.12, toene: [[0, 1.02 * s, D3], [1.02 * s, 3.35 * s, A3]], druck: 0.84, pan: -0.45, fern: 0.42, g: 1.25 },
    { t: T(3) * s - 0.02, toene: [[0, 1.0 * s, D3], [1.0 * s, 2.0 * s, A3], [3.0 * s, 3.1 * s, Bb3]], druck: 0.95, pan: 0.4, fern: 0.38, g: 0.86 },
  ];
  // Herzschlag: erst ein Doppelschlag je Takt, dann zwei, zuletzt auf jedem Schlag
  const schlaege: [number, Schlag['art'], number][] = [], paar = (b: number, v: number) => { schlaege.push([b, 'tief', v], [b + 0.36, 'tief', v * 0.72]); if (v > 0.4) schlaege.push([b, 'mittel', v * 0.55]); };
  paar(T(0, 3), 0.36); paar(T(1, 3), 0.42); paar(T(2), 0.48); paar(T(2, 3), 0.44); paar(T(3), 0.54); paar(T(3, 2.5), 0.5); paar(T(4), 0.6); paar(T(4, 2.5), 0.56); paar(T(5), 0.68); paar(T(5, 2), 0.62); paar(T(5, 3), 0.66); paar(T(6), 0.72);
  return {
    name: 'warnung', laenge: 19.2, schleife: false, nachklang: 3, ausblenden: 3.4, lufs: -20, hall: { art: 'halle', nachhall: 3.8, vorlauf: 0.035, hoehenHz: 2600, start: 5 }, spuren: {
      horn: { auftrag: [{ art: 'horn', toene: rufe, name: 'warnung' }], ziel: -21.3, raum: -14 },
      streicher: { auftrag: [
        streicher(z, 'bass', 'D2:12 | Bb1:3 | A1:6', [[0, 0.3], [9, 0.5], [15, 0.74], [18, 0.78], [21, 0.46]], 601),
        streicher(z, 'cello', 'A2:6 | Bb2:3 | A2:3 | D3:3 | E3:6', [[0, 0.18], [6, 0.4], [12, 0.6], [15, 0.74], [18, 0.78], [21, 0.36]], 602),
        streicher(z, 'bratsche', 'r:3 | D3:3 | F3:3 | Eb3:3 | F3:3 | G3:6', [[3, 0.14], [9, 0.42], [15, 0.7], [18, 0.76], [21, 0.32]], 603),
        streicher(z, 'geige2', 'r:9 | A3:3 | Bb3:9', [[9, 0.16], [15, 0.6], [18, 0.76], [21, 0.3]], 604),
        streicher(z, 'geige1', 'r:14 A4:7', [[14, 0.04], [18, 0.36], [21, 0.12]], 605),
      ], ziel: -23.3, raum: -4.5 },
      trommel: { auftrag: [trommel(z, schlaege, 611)], ziel: -26, raum: -7, eq: [['tief', 3200, 0.6, 0]] },
      glocke: { auftrag: [glocke(z, [[T(6), 'D3', 0.5]], 621)], ziel: -35, raum: 2 },
    },
  };
}
