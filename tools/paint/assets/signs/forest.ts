// Königswald: Pfahl mit Schindeldach, Tuchrolle, Laterne.
import { hex } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { EISEN, GOLD, HOLZ } from '../shared/build/materials';
import { balken } from '../shared/build/timber';
import { rolle, ton, type Schildblatt } from './kit';
import { giebel, laterne } from './lantern';

export const NACHT = ton('#1f3336', '#0e1719', '#3f5f60'), LEIN = ton('#cdb88e', '#8a7350', '#f0e2bf');

export function wald(b: Schildblatt, zu: boolean): void {
  balken(b, [0, 8], [0.6, -59], 3, 12); // Pfahl
  balken(b, [-1, -52], [17, -53.5], 1.5, 4); // Arm der Laterne
  if (zu) rolle(b, { x: -1, y: -40, w: 14, r: 5.6, tuch: LEIN, vorn: NACHT, borte: GOLD.g, band: hex('#33508a'), stab: HOLZ.d, seed: 5, zipfel: 10 });
  giebel(b, 0, -51, 20, 11, 2.1, HOLZ, 7);
  laterne(b, 16.4, -52, 1.1, EISEN, [1, 0.68, 0.28], 84, 1.35);
  b.dunkle([[-6, 0], [6, 0], [6, 8], [-6, 8]], 0.4, 3);
  fussgras(b, -13, 13, 26, 3, 9);
}
