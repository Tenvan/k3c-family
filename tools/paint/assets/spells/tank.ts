// Zauber der Klasse Tank.
import type { Stueck } from '../../core';
import { eisenwall } from './ironWall';
import { letztesGefecht } from './lastStand';
import { schildstoss } from './shieldBash';
import { spott } from './taunt';

export const stuecke: Stueck[] = [spott, schildstoss, eisenwall, letztesGefecht];
