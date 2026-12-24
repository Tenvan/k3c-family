// Die Bosse der Mine: Ratten-Königin (Miniboss) und Gruben-Fürst (Endboss).
import type { Stueck } from '../../core';
import { grubenFuerst } from './pitLord';
import { rattenKoenigin } from './ratQueen';

export const bosse: Stueck[] = [rattenKoenigin, grubenFuerst];
