// Was mehrere Tiefen teilen, unter den Namen, die das Spiel schon im Papierschnitt benutzt: Erzbrocken, Höhlenbusch, der brennende Boden und der
// Flächenschlag der Bosse. Die großen Abbauorte liegen je Tiefe in `veins-*`.
import type { Stueck } from '../../core';
import { flammenspur } from './fireTrail';
import { flaechenschlag } from './groundSlam';
import { hoehlenbusch } from './mushrooms';
import { erz } from './ore';

export const stuecke: Stueck[] = [erz, hoehlenbusch, ...flammenspur, ...flaechenschlag];
