// Täfelchen am Schild des leeren Bauplatzes: Haus für Siedlung, Wappen mit Schwert für Wehr, Stufen für die Treppe; ohne Buchstaben lesbar.
// Der Rahmen folgt der Machart. Hell und leuchtend heißt: Der Platz nimmt Münzen; sonst ist das Zeichen dunkel ins Brett gebrannt.
import { glied, hex, kurve, mix3, type Pt, type RGB } from '../../core';
import { EISEN, HOLZ, stimme, type Ton } from '../shared/build/materials';
import { BRONZE, fleck, LACK, niete, ton, type Schildblatt } from './kit';

/** Grund und Rahmen je Machart. */
const BRETT: Record<string, [RGB, Ton]> = {
  wald: [hex('#4a3826'), HOLZ], nil: [hex('#4a3522'), BRONZE], sengoku: [hex('#1d1817'), LACK], britannien: [hex('#2c3336'), BRONZE],
  hoehle: [hex('#3a281c'), ton('#d8c9a4', '#8d7a56', '#f6ecd0')], mine: [hex('#2c2118'), EISEN], eisen: [hex('#201d20'), EISEN], kristall: [hex('#12305e'), ton('#7f93b8', '#3b4a72', '#cfe0f6')],
};
/** Mitte des Täfelchens und Größe des Zeichens darin. */
const MITTE = -14.5, K = 0.98;
const HELL = hex('#ffe9b8'), DACH = hex('#ff9a4e'), WAPPEN = hex('#7fa8ea'), RAND = hex('#140d09');

type Form = [Pt[], RGB];
const FORMEN: Record<string, Form[]> = {
  siedlung: [[[[-7.6, 8, 1], [7.6, 8, 1], [7.6, 0, 1], [-7.6, 0, 1]], HELL], [[[-11, 0.6, 1], [0, -8.4, 1], [11, 0.6, 1]], DACH], [[[-2.2, 8, 1], [-2.2, 2.6, 1], [2.2, 2.6, 1], [2.2, 8, 1]], RAND]],
  wehr: [[[[-7.6, -8.2, 1], [7.6, -8.2, 1], [7.6, -0.4], [0, 8.6, 1], [-7.6, -0.4]], WAPPEN], [[[-1.3, -6.4, 1], [1.3, -6.4, 1], [1.2, 4.4, 1], [0, 6, 1], [-1.2, 4.4, 1]], HELL], [[[-3.8, -3.4, 1], [3.8, -3.4, 1], [3.8, -1.2, 1], [-3.8, -1.2, 1]], HELL]],
  treppe: [[[[-10, 8, 1], [-10, 4, 1], [-5, 4, 1], [-5, 0, 1], [0, 0, 1], [0, -4, 1], [5, -4, 1], [5, -8, 1], [10, -8, 1], [10, 8, 1]], HELL]],
};
export const ZEICHEN = Object.keys(FORMEN);

export function zeichen(b: Schildblatt, art: string, name: string, hell: boolean): void {
  const [grund, rahmen] = BRETT[art], ort = (x: number, y: number): [number, number] => [x * K, MITTE + y * K];
  b.form(kurve([[-15.4, MITTE - 11.6, 1], [15, MITTE - 12, 1], [15.4, MITTE + 11.8, 1], [-15, MITTE + 11.4, 1]], true, 4), { f: fleck(rahmen, 5, 4), rund: 1.8, ao: 0.6, aoR: 3, glanz: 0.4 });
  b.form(kurve([[-13.2, MITTE - 9.6, 1], [13, MITTE - 9.9, 1], [13.2, MITTE + 9.8, 1], [-13, MITTE + 9.5, 1]], true, 4), { f: grund, rund: 1.2, flach: -0.8, ao: 0 });
  for (const [p, f] of FORMEN[name]) {
    const zug = kurve(p.map(([x, y, e]): Pt => [...ort(x, y), e]), true, 3), farbe = f === RAND || hell ? f : mix3(f, grund, 0.72);
    if (f !== RAND) b.form(glied([...zug, zug[0], zug[1]].map(([x, y]) => [x, y, 1]), 1), { f: RAND, rund: 1, ao: 0 });
    b.form(zug, { f: farbe, rund: 1.2, ao: 0, flach: hell ? 1 : -0.6 });
    if (hell && f !== RAND) b.leuchte([farbe[0] * 0.4, farbe[1] * 0.36, farbe[2] * 0.3]);
  }
  for (const x of [-14, 14]) niete(b, x, MITTE - 10.6, 0.9, stimme(rahmen, 0.8));
  if (hell) b.licht(0, MITTE, 26, 0.5);
}
