// Rohstoffe und Orte unter Tage, unter den Namen, die das Spiel schon im Papierschnitt benutzt, dazu der brennende Boden und der Flächenschlag der Bosse.
import type { Stueck } from '../../core';
import { kristalladern } from './crystalVeins';
import { flammenspur } from './fireTrail';
import { flaechenschlag } from './groundSlam';
import { hoehlenbusch } from './mushrooms';
import { adern } from './veins';

export const stuecke: Stueck[] = [...adern, ...kristalladern, hoehlenbusch, ...flammenspur, ...flaechenschlag];
