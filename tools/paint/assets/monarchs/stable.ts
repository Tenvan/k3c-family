// Stall aller Monarchen: jedes Reittier mit dem Raum, den es um den Fußpunkt braucht, und die Stücke eines Monarchen auf den Tieren seiner Welt.
import type { Bewegung, Stueck } from '../../core';
import { arme } from '../king/arms';
import type { Tracht } from '../king/attire';
import { beritten as aufTier, PFERD, type Ritt } from '../king/frames';
import { GESTEN } from '../king/gestures';
import { RITTE as BESTIEN } from '../mounts-beasts/rides';
import { RITTE as WALD } from '../mounts-forest/rides';
import { RITTE as EDEL } from '../mounts-noble/rides';
import { RITTE as WELTEN } from '../mounts-worlds/rides';

const RITTE = { pferd: PFERD, ...WELTEN, ...EDEL, ...WALD, ...BESTIEN };
export type Tier = keyof typeof RITTE;

const bewegungen = (r: Ritt, tracht: Tracht): Record<string, Bewegung> => aufTier({ ...r, tracht }, GESTEN);
/** Blätter eines Monarchen: `<id>` auf dem Pferd, `<id>-<tier>` auf den anderen, dazu `gesten`, sein gehobener Arm im Ritt. */
export const reitet = (id: string, gesten: string, tracht: Tracht, tiere: readonly Tier[]): Stueck[] => [
  ...tiere.map((t) => ({ id: t === 'pferd' ? id : `${id}-${t}`, bewegungen: bewegungen(RITTE[t], tracht) })), { id: gesten, bewegungen: arme(tracht) },
];
