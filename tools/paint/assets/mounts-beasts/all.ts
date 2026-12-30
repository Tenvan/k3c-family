// Die vier Reittiere dieser Mappe.
import type { Stall } from './beast';
import { hoellenhund } from './hellhound';
import { albtraum } from './nightmare';
import { reitwolf, weisserWolf } from './wolves';

export const TIERE: Record<string, Stall> = { wolf: reitwolf, 'weisser-wolf': weisserWolf, albtraum, hoellenhund };
