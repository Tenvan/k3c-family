// Freistehende Bäume der Welt Sengoku: Kirschen (vier Formen mit eigenem Holzbild), Kiefern an der Stelle der Tannen, junger Bambus.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from '../landscape-nil/kit/world';
import { bambuslaub, halm, halmlage, type Halm } from './bamboo';
import { kirschbaum, kirschholz, type Kirsche } from './cherries';
import { kiefer, type Kiefer } from './pines';

const KIRSCHEN: Kirsche[] = [
  { h: 320, stamm: 25, neig: 16, aeste: 6, weit: 0.52, tupfen: 3.1, seed: 711 }, { h: 390, stamm: 40, neig: -18, aeste: 8, weit: 0.62, tupfen: 3.5, seed: 712 },
  { h: 440, stamm: 34, neig: 12, aeste: 7, weit: 0.42, tupfen: 3.1, seed: 713, haengt: true }, { h: 270, stamm: 21, neig: 40, aeste: 5, weit: 0.5, tupfen: 2.9, seed: 714 },
];
const KIEFERN: Kiefer[] = [
  { h: 180, neig: 26, polster: 6, seed: 901 }, { h: 260, neig: -44, polster: 7, seed: 902 }, { h: 340, neig: 58, polster: 8, seed: 913 }, { h: 440, neig: -70, polster: 10, seed: 904 }, { h: 560, neig: 84, polster: 12, seed: 905 },
];

/** Junger Bambus: wenige dünne Halme mit lockerem Laub, Höhe wie der junge Baum des Waldes. */
interface Stock { h: number; halme: [number, number, number][]; seed: number }
const STOCK: Stock[] = [{ h: 150, seed: 731, halme: [[-9, 0.8, -26], [6, 1, 14], [0, 0.72, 34], [12, 0.6, 40]] }, { h: 112, seed: 732, halme: [[-6, 1, -18], [6, 0.8, 22], [0, 0.6, 4]] }];

function halme(b: Tonbild, q: Stock, fx: number, fy: number, laub: boolean): void {
  q.halme.forEach(([x, k, neig], i) => halm(b, fx + x, fy + 3, { h: q.h * k * 0.92, dick: 1.9 + q.h * 0.006, neig, seed: q.seed + i }, laub));
}

function blattwerk(b: Tonbild, q: Stock, fx: number, fy: number): void {
  const r = zufall(q.seed);
  q.halme.forEach(([x, k, neig], i) => {
    const s: Halm = { h: q.h * k * 0.92, dick: 2, neig, seed: q.seed + i };
    for (let j = 0; j < 9; j++) { const t = 0.36 + 0.64 * (j / 8), [mx, my] = halmlage(s, t), w = j % 2 ? 1 : -1; bambuslaub(b, fx + x + mx, fy + 3 + my, w > 0 ? -0.5 : 3.64, q.h * (0.2 + r() * 0.12), 6, 0.02 + t * 0.05, r); }
  });
}

function jungbambus(q: Stock): Ebenen {
  const b = new Tonbild(q.h * 2, q.h + 50), fx = q.h, fy = b.h - 14;
  halme(b, q, fx, fy, true);
  blattwerk(b, q, fx, fy);
  return { farbe: b.ebene(), fx, fy };
}

function jungholz(q: Stock): Ebenen {
  const b = new Tonbild(q.h * 2, q.h + 50), l = new Tonbild(b.w, b.h), fx = q.h, fy = b.h - 14;
  halme(b, q, fx, fy, false);
  blattwerk(l, q, fx, fy);
  const z = b.ebene(), d = l.ton.d;
  for (let i = 0; i < z.d.length; i++) z.d[i] *= 1 - d[i - (i % 4) + 3];
  return { farbe: z, fx, fy };
}

export const baeume = (ruhend: Macher): Stueck[] => [
  ...KIRSCHEN.flatMap((q, i) => [ruhend(`laubbaum-${i + 1}`, () => kirschbaum(q)), ruhend(`laubbaum-${i + 1}-stamm`, () => kirschholz(q))]),
  ...STOCK.flatMap((q, i) => [ruhend(`jungbaum-${i + 1}`, () => jungbambus(q)), ruhend(`jungbaum-${i + 1}-stamm`, () => jungholz(q))]),
  ...reihe(ruhend, 'tanne', KIEFERN, kiefer),
];
