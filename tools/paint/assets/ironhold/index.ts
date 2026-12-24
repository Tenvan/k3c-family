// Alle Stücke des Eisenstollens (Tiefe 3). Die Gruppe heißt im Spiel `eisen/…`; die Wesen der Ebene liegen in assets/foes-ironhold.
import type { Stueck } from '../../core';
import { lager } from './depot';
import { handwerk } from './forge';
import { vorn } from './front';
import { hochofen } from './furnace';
import { luft } from './glow';
import { hallen } from './halls';
import { lava } from './hazard';
import { lavasee } from './lake';
import { saeulen } from './pillars';
import { boden } from './quay';

export const stuecke: Stueck[] = [...hallen, ...hochofen, ...lavasee, ...luft, ...saeulen, ...handwerk, ...lager, ...boden, ...lava, ...vorn];
