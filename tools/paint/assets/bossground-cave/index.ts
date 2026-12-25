// Platz des Höhlen-Kolosses: der Schlund, aus dem er brach, geborstene Säulen, ein Riesengerippe und fahles Pilzlicht.
import { hex, type Stueck } from '../../core';
import { schwarmfilm } from '../bossground/motes';
import { still, stueck } from '../things/common';
import { pilze } from './fungi';
import { schlund } from './maw';
import { gerippe, saeule, tropfsteine, truemmer, vorn } from './ruins';

export const stuecke: Stueck[] = [
  stueck('bossplatz/cave-schlund', { idle: still(schlund) }),
  stueck('bossplatz/cave-saeule', { idle: still(saeule) }),
  stueck('bossplatz/cave-truemmer', { idle: still(truemmer) }),
  stueck('bossplatz/cave-tropfsteine', { idle: still(tropfsteine) }),
  stueck('bossplatz/cave-gerippe', { idle: still(gerippe) }),
  stueck('bossplatz/cave-pilze', { idle: still(pilze) }),
  schwarmfilm('bossplatz/cave-sporen', { breit: 11, hoch: 7, n: 34, seed: 7, kern: hex('#e6fff2'), hof: hex('#5fd8b4'), r: 0.05, steigen: 0.9, treiben: 0.7 }),
  stueck('bossplatz/cave-vorn', { idle: still(vorn) }),
];
