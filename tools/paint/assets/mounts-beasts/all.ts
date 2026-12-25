// Die vier Reittiere dieser Mappe mit der Tageszeit, in der ihr Entwurf steht.
import type { Stall } from './beast';
import { hoellenhund } from './hellhound';
import { albtraum } from './nightmare';
import { reitwolf, weisserWolf } from './wolves';

export const TIERE: Record<string, { stall: Stall; zeit: 'abend' | 'nacht' }> = {
  wolf: { stall: reitwolf, zeit: 'abend' },
  'weisser-wolf': { stall: weisserWolf, zeit: 'nacht' },
  albtraum: { stall: albtraum, zeit: 'nacht' },
  hoellenhund: { stall: hoellenhund, zeit: 'nacht' },
};
