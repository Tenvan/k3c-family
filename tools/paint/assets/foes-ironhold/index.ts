// Die Wesen des Eisenstollens: Gegner (foes.ts) und Bosse (bosses.ts).
import type { Stueck } from '../../core';
import { bosse } from './bosses';
import { gegner } from './foes';

export const stuecke: Stueck[] = [...gegner, ...bosse];
