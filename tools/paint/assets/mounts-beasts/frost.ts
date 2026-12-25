// Frost des weißen Wolfs: kalter Atem vor dem Fang und feiner Reif, der von Rute und Krause weht. Alles läuft in einem Umlauf genau um.
import { hex, klemme, mix3, strich, zufall, type RGB } from '../../core';
import { schein } from '../king/cast';
import { TAU } from '../king/measures';
import type { Lampe, Leuchten } from './beast';
import type { Hund } from './caninePose';
import { kopfAbb } from './wolfHead';

const EIS: RGB = [0.62, 0.88, 1];
const REIF: RGB = [0.95, 0.99, 1];

/** Das Schneefell fängt das Mondlicht breit auf: weich von vorn oben und schwach über der Kruppe, sonst wäre der weiße Wolf nachts dunkler als der Himmel. */
export function schneelicht(k: Hund): Lampe[] {
  const [x, y] = k.N(1080, 120), [u, v] = k.R(250, 300), farbe: RGB = [0.7, 0.88, 1];
  return [{ x, y, r: 700, k: 0.85, farbe }, { x: u, y: v, r: 420, k: 0.42, farbe }];
}

export function reif(l: Leuchten, k: Hund): void {
  const { farbe, glut, imBild, mass } = l, p = k.h.phase, H = kopfAbb(k), r = zufall(81), [ax, ay] = imBild(...H(88, -27));
  schein(glut, ax, ay, 40 * mass, EIS, 0.35);
  // Feiner Staub: vom Fell nach hinten weg, die nahen Körner größer
  for (let i = 0; i < 90; i++) {
    const t = (r() + p * (1 + Math.floor(r() * 2))) % 1, ab = r(), an: [number, number] = ab < 0.72 ? k.W(214 - 140 * r(), 480 + 320 * r()) : k.N(780 + 190 * r(), 270 + 380 * r()), w = r() * TAU, nah = r() ** 3;
    const [u, v] = imBild(an[0] - 170 * t - 14 * Math.sin(TAU * t + w), an[1] + 40 * t + 18 * Math.sin(TAU * t + w * 2)), s = (1.8 + 3 * nah) * mass, a = Math.sin(Math.PI * t) ** 1.2 * (0.25 + 0.5 * r());
    strich(farbe, u, v, w, s, s * 0.8, mix3(REIF, EIS, r() * 0.7), klemme(a), i, { form: 1, var: 0 });
    if (nah > 0.35) schein(glut, u, v, 9 * mass, EIS, 0.3 * a);
  }
  atem(l, H, p);
}
/** Atemwolke: löst sich vom Fang, wird breiter und dünner. */
function atem({ farbe, imBild, mass }: Leuchten, H: (x: number, y: number) => [number, number], p: number): void {
  const r = zufall(83);
  for (let i = 0; i < 90; i++) {
    const t = (r() + p) % 1, s = r() - 0.5, [x, y] = H(208, 24), [X, Y] = imBild(x + 10 + 150 * t ** 0.8, y + 6 - 26 * t + s * (14 + 90 * t)), gr = (7 + 26 * t) * mass;
    strich(farbe, X, Y, (r() - 0.5) * 1.2, gr * 1.5, gr, hex('#d3e6f4'), 0.085 * (1 - t) ** 1.1 * klemme(t * 9), i, { form: 2, var: 0 });
  }
}
