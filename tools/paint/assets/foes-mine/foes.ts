// Die Gegner der Mine: Zombie, Ratte und Grubengeist.
import type { Stueck } from '../../core';
import { grubengeist } from './ghost';
import { rattenschwarm } from './rat';
import { zombie } from './zombie';

export const gegner: Stueck[] = [zombie, rattenschwarm, grubengeist];
