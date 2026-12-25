// Strichfelder des Königspferds auf Körperteile anderer Tiere legen: Die Pinselstriche haften damit an deren Formen.
import type { Abb } from '../king/chain';

export type Kasten = [x0: number, y0: number, x1: number, y1: number];
/** Kästen der Pferdeteile in der Ruhelage, wie in king/strokes.ts. */
export const PFERD = {
  schweif: [40, 430, 290, 900], rumpf: [215, 195, 965, 725], pferdekopf: [880, 130, 1085, 445], hinterbeinFern: [190, 420, 520, 1012], vorderbeinFern: [650, 520, 940, 1012],
  hinterbein: [190, 420, 465, 1012], vorderbein: [670, 520, 940, 1012], maehne: [600, 110, 985, 500], schabracke: [450, 380, 735, 665], sattel: [450, 340, 725, 460],
} satisfies Record<string, Kasten>;

/** Legt das Strichfeld eines Pferdeteils auf den Kasten `ziel`; `m` führt von dort in die Haltung. */
export const feld = (m: Abb, teil: keyof typeof PFERD, [e, f, g, h]: Kasten): Abb => {
  const [a, b, c, d] = PFERD[teil];
  return (x, y) => m(e + ((x - a) / (c - a)) * (g - e), f + ((y - b) / (d - b)) * (h - f));
};
