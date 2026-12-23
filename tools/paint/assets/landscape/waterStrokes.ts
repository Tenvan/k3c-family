// Wasser als Pinselschrift: waagerechte Striche, die den Bildpunkt an ihrer Mitte spiegeln. Jeder Strich trägt eine Zufallszahl für seinen Takt.
import { zufall, type Ebenen } from '../../core';
import { Kachel, kachelfbm } from './tile';

const W = 1024;
const H = 512;

/** Eine Lage Striche: halbe Länge und Höhe von/bis, Anteil spitzer Striche. */
interface Lage { zahl: number; l: [number, number]; b: [number, number]; spitz: number; seed: number }

function lage(k: Kachel, o: Lage): void {
  const r = zufall(o.seed);
  for (let i = 0; i < o.zahl; i++) {
    const x = r() * W, y = r() * H, gross = r() ** 1.3, ruhig = kachelfbm((x / W) * 5, (y / H) * 9, 5, 9, 2, 12);
    const l = o.l[0] + (o.l[1] - o.l[0]) * gross, b = o.b[0] + (o.b[1] - o.b[0]) * (gross * 0.6 + r() * 0.4);
    const ton = (r() - 0.5) * 0.1 + (ruhig - 0.5) * 0.12;
    k.strich({ x, y, win: (r() - 0.5) * 0.05, l, b, kr: (r() - 0.5) * 0.35, ton, zahl: 0.2 + 0.8 * r(), deck: 1, spitz: r() < o.spitz, seed: i });
  }
}

export function wasserStriche(): Ebenen {
  const k = new Kachel(W, H, 0.03);
  lage(k, { zahl: 9000, l: [22, 46], b: [2.4, 3.6], spitz: 0, seed: 31 });
  lage(k, { zahl: 9000, l: [18, 46], b: [1.8, 3.5], spitz: 0.75, seed: 32 });
  lage(k, { zahl: 7000, l: [12, 26], b: [1, 2], spitz: 0.85, seed: 33 });
  return { farbe: k.fertig(), fx: 0, fy: 0 };
}
