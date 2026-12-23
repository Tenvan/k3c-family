// Himmel als Pinselschrift: eine Kachel voller Striche, die Farbe holt der Shader an der Strichmitte.
import { zufall, type Ebenen } from '../../core';
import { Kachel, kachelfbm, type Kachelstrich } from './tile';

const N = 1024;

/** Strichrichtung: leicht steigende, lange Schwünge. */
const fluss = (x: number, y: number) => -0.3 + (kachelfbm((x / N) * 3, (y / N) * 6, 3, 6, 3, 4) - 0.5) * 1.9;

interface Lage { abstand: number; l: number; b: number; dreh: number; deck: number; ton: number; kr: number; seed: number }

/** Eine Lage Striche in zufälliger Reihenfolge, gleichmäßig verteilt. */
function lage(k: Kachel, o: Lage): void {
  const r = zufall(o.seed), n = Math.round(N / o.abstand), zelle = N / n, striche: [number, Kachelstrich][] = [];
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + r()) * zelle, y = (Math.floor(i / n) + r()) * zelle, stark = r();
    const strich = { x, y, win: fluss(x, y) + (r() - 0.5) * o.dreh, l: o.l * (0.6 + r() * 0.8), b: o.b * (0.65 + stark * 0.7), kr: (r() - 0.5) * o.kr };
    striche.push([r(), { ...strich, ton: (r() - 0.5) * 2 * o.ton, zahl: 1, deck: o.deck, spitz: false, seed: i }]);
  }
  for (const [, s] of striche.sort((a, b) => a[0] - b[0])) k.strich(s);
}

export function himmelStriche(): Ebenen {
  const k = new Kachel(N, N, 0.07);
  lage(k, { abstand: 13, l: 45, b: 9, dreh: 0.3, deck: 0.8, ton: 0.022, kr: 0.5, seed: 3 });
  lage(k, { abstand: 11, l: 34, b: 3.2, dreh: 0.4, deck: 0.6, ton: 0.036, kr: 0.6, seed: 4 });
  return { farbe: k.fertig(), fx: 0, fy: 0 };
}
