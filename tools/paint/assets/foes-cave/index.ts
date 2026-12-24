// Die Wesen der Höhle, der ersten Ebene unter dem Wald: Gegner aus foes.ts, Bosse aus bosses.ts.
import type { Stueck } from '../../core';
import { bosse } from './bosses';
import { gegner } from './foes';

export const stuecke: Stueck[] = [...gegner, ...bosse];
