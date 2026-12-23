// Malblatt der Häuser: das gemeinsame Blatt der Bauten mit kräftigerem Laternenlicht, damit die Siedlung nachts warm wirkt.
import type { RGB } from '../../core';
import { Bau, type Zug } from '../shared/build/sheet';

export type { Zug };
const WARM: RGB = [1, 0.6, 0.27];

export class Haus extends Bau {
  /** Wählt eine Fläche für neige() oder leuchte(), ohne zu malen. */
  waehle(p: Zug): this {
    this.letzte = this.maske(p, 4);
    return this;
  }

  override licht(x: number, y: number, r: number, k: number, name?: string, f: RGB = WARM): this {
    return super.licht(x, y, r * 1.08, k * 2.5, name, f);
  }
}
