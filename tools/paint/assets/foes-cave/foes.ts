// Die Gegner der Höhle: Skelett, Fledermaus und Höhlentroll.
import type { Stueck } from '../../core';
import { fledermaus } from './bat';
import { skelett } from './skeleton';
import { hoehlentroll } from './troll';

export const gegner: Stueck[] = [skelett, fledermaus, hoehlentroll];
