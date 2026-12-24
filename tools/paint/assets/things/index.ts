// Gegenstände, Zeichen und Geschosse der Oberwelt.
import type { Stueck } from '../../core';
import { muenzen } from './coins';
import { muenzhaufen } from './coinHeap';
import { kronenzeichen } from './crownIcon';
import { rohstoffe } from './resourceIcons';
import { ausruestung } from './gearIcons';
import { portal } from './portalVortex';
import { truhen } from './chest';
import { lichtstern } from './lightStar';
import { felsen } from './boulders';
import { pfaehle } from './posts';
import { ausgangstor } from './exitGate';
import { staende } from './stalls';
import { haendlerfigur } from './merchant';
import { schaden } from './damage';
import { geschosse } from './projectiles';
import { beutelstuecke } from './purse';
import { feldzeichen } from './standards';
import { doppeltruhen } from './doubleChest';
import { setzlinge } from './seedling';
import { wurzelwerk } from './roots';
import { hafenstuecke } from './harborSigns';
import { feststuecke } from './festival';
import { einsiedlerbauten } from './hermitBuildings';
import { anzeigezeichen } from './hudIcons';
import { holzschaden } from './damageWood';

export const stuecke: Stueck[] = [...muenzen, muenzhaufen, kronenzeichen, ...rohstoffe, ...ausruestung, ...portal, ...truhen, lichtstern, ausgangstor, ...pfaehle, ...felsen, ...staende, haendlerfigur, ...schaden, ...geschosse, ...beutelstuecke, ...feldzeichen, ...doppeltruhen, setzlinge, wurzelwerk, ...hafenstuecke, ...feststuecke, ...einsiedlerbauten, ...anzeigezeichen, ...holzschaden];
