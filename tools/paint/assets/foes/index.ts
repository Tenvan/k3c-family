// Die Gegner der Oberwelt, alle aus derselben Schattenbrut: Gierling, Wölfe, Goblins und ihre beiden Häuptlinge.
import type { Stueck } from '../../core';
import { goblinschuetze } from './archer';
import { haeuptling } from './chief';
import { goblin } from './goblin';
import { gierling } from './greed';
import { anfuehrer } from './leader';
import { alphawolf, wolf } from './wolf';

export const stuecke: Stueck[] = [gierling, goblin, goblinschuetze, wolf, alphawolf, anfuehrer, haeuptling];
