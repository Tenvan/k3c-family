// Die Wesen der Kristallhöhle: Gegner aus foes.ts, Bosse aus bosses.ts.
import type { Stueck } from '../../core';
import { bosse } from './bosses';
import { gegner } from './foes';

export const stuecke: Stueck[] = [...gegner, ...bosse];
