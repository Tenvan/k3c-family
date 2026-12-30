// Wachtürmchen der Schildmauer: der Aufsatz, den der dritte Ausbauschritt der Burg in Sengoku links und rechts setzt.
import type { Bau } from '../shared/build/sheet';
import { AUFSATZ, schattenwurf } from '../stronghold/upgrade';
import { dach, fachwand, papier } from './parts';

/** Fachwerkstube mit Papierfenstern, darunter ein schmales Vordach, oben das geschwungene Dach. */
export function wachturm(b: Bau, q: 1 | -1): void {
  const x = q * AUFSATZ, fuss = -154, oben = -204, halb = 20;
  schattenwurf(b, x - 3, fuss + 14, halb + 14, 34);
  dach(b, 3, { x, y: fuss + 4, h: 13, first: halb + 1, traufe: halb + 15, wand: halb + 2, seed: 330 + q, ecke: 6 });
  fachwand(b, 3, { x0: x - halb, x1: x + halb, oben, unten: fuss - 8, n: 3, seed: 332 + q, bretter: 8, dick: 2 });
  for (const u of [-10, 10]) papier(b, 3, x + u, oben + 24, 6, 17);
  dach(b, 3, { x, y: oben + 2, h: 32, first: 13, traufe: halb + 17, wand: halb, seed: 334 + q, ecke: 9 });
  b.licht(x, oben + 20, 36, 0.4);
}
