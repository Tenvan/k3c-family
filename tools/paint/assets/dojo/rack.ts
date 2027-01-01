// Katanas des Ninja-Dojos: ihr Ständer auf der Veranda, jedes Schwert darauf einzeln, und das Katana am Boden.
import { glied, hex, kurve, type Gl } from '../../core';
import { INDIGO, LACK, ton, ZINNOBER } from '../houses-sengoku/stuffs';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { fussgras } from '../shared/build/greenery';
import { GOLD, LEINEN, stimme, type Ton } from '../shared/build/materials';
import { VERANDA } from './roof';

const GRIFF = ton('#26304a', '#121828', '#4c5c84');
const SCHEIDE = ton('#a92c20', '#541410', '#e88468');
/** Mitte des Ständers und halber Abstand seiner Pfosten. */
const MITTE = -42, HALB = 22, BODEN = VERANDA - 3;
/** Plätze von unten nach oben: Griff und Scheide, ohne Scheide blank. */
const PLAETZE: [Ton, Ton?][] = [[ZINNOBER], [GRIFF, SCHEIDE], [INDIGO]];
const hoehe = (i: number) => BODEN - 11 - i * 16.5;

/** Ein Katana, Griff rechts bei (x, y), `l` lang, Schneide nach oben auf der Außenseite der Krümmung; blank oder in der Scheide aus Lack. */
function katana(h: Haus, x: number, y: number, l: number, griff: Ton, scheide?: Ton): void {
  const bogen = (t: number) => y - l * 0.075 * (1 - (2 * t - 1) ** 2) - l * 0.02 * t, d = 2.5;
  if (scheide) {
    h.form(glied(Array.from({ length: 7 }, (_v, i): Gl => [x - (l * i) / 6, bogen(i / 6), d * (1 - i * 0.03)]), 4), { f: (a, c) => stimme(scheide, 0.1 + (bogen((x - a) / l) - c) * 0.35), rund: 2, ao: 0.75, aoR: 4, glanz: 0.7, win: 0 });
    for (const t of [0.03, 0.34, 0.96]) h.strich([[x - l * t, bogen(t) - d, 1.2], [x - l * t, bogen(t) + d, 1.2]], GOLD.g, { glanz: 0.8 });
  } else {
    // Blanke Klinge: dunkler Rücken innen, Stahl, helle Schneide außen; vorn läuft sie spitz zu
    const zug = (v: number, w: number): Gl[] => Array.from({ length: 11 }, (_v, i): Gl => { const t = i / 10; return [x - l * t, bogen(t) + v * (1 - t ** 6), w * (i > 9 ? 0.15 : i > 8 ? 0.75 : 1)]; });
    h.form(glied(zug(0, 2.1), 4), { f: hex('#7f96b4'), rund: 1.4, ao: 0.85, aoR: 5, win: 0, lk: 0.6 });
    h.strich(zug(1.1, 1.1), hex('#3c4d6c'), { lk: 0.4 }).strich(zug(-0.9, 1.2), hex('#e2ecf6'), { glanz: 1, lk: 0.8 });
  }
  const e: [number, number] = [x + 22, y + 3.4];
  h.form(glied([[x + 2, y, 2.3], [x + 12, y + 1.4, 2], [e[0], e[1], 2.3]]), { f: stimme(griff, 0.1), rund: 1.8, ao: 0.6, aoR: 3 });
  for (let k = 0; k < 4; k++) h.strich([[x + 5 + k * 4.2, y - 1.4 + k * 0.6, 0.8], [x + 7 + k * 4.2, y + 2.6 + k * 0.6, 0.8]], stimme(LEINEN, 0.5));
  h.form(glied([[x + 0.6, y - 3.6, 1.5], [x + 0.3, y + 3.6, 1.5]]), { f: GOLD.h, rund: 1.2, glanz: 0.9, ao: 0.6, aoR: 2 });
}

/** Leerer Ständer: Bodenbrett und zwei niedrige Pfosten mit Gabeln, bewusst ohne Querholz oben. */
export function staender(h: Haus): void {
  const x = MITTE, y = BODEN, b = HALB;
  h.form(kurve([[x - b - 13, y, 1], [x - b - 10, y - 5], [x + b + 10, y - 5], [x + b + 13, y, 1]], true, 4), { f: stimme(LACK, 0.35), rund: 2, ao: 0.6, aoR: 4, glanz: 0.4 });
  for (const q of [-1, 1]) balken(h, [x + q * b, y - 4, x + q * b, y - 52], 2.1, 120 + q, LACK, { glanz: 0.3 });
  for (const i of PLAETZE.keys()) for (const q of [-1, 1]) {
    const Y = hoehe(i);
    h.form(kurve([[x + q * b - 2.4, Y + 1.5, 1], [x + q * b + 2.4, Y + 1.5, 1], [x + q * b + 4, Y + 5], [x + q * b, Y + 7], [x + q * b - 4, Y + 5]], true, 4), { f: stimme(LACK, 0.5), rund: 1.6, ao: 0.4, aoR: 2 });
  }
}

/** Die untersten `n` Katanas; das Bild liegt mit demselben Fußpunkt über dem Haus. */
export function katanas(n: number): Haus {
  const h = new Haus(150, 90);
  for (const [i, [griff, scheide]] of PLAETZE.slice(0, n).entries()) katana(h, MITTE + HALB + 2, hoehe(i), 2 * HALB + 12, griff, scheide);
  return h;
}

/** Katana, das ein gefallener Ninja hinterlässt: blank im Gras, der Griff leicht erhöht auf seiner Scheide. */
export function liegend(): Haus {
  const h = new Haus(96, 30);
  katana(h, 14, -3, 46, GRIFF, SCHEIDE);
  katana(h, 16, -9, 52, INDIGO);
  fussgras(h, -42, 44, 44, 7, 6);
  return h;
}
