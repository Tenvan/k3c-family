// Stücke eigener Welten: Lichter, Portal und Schäden für Sengoku, Nil und Britannien (ihre Bauten: houses-<welt>/), dazu kleine Zeichen, Büsche und Wetter.
import type { Stueck } from '../../core';
import { buesche } from './bushes';
import { getragenes } from './carried';
import { decktruppen } from './deckCrew';
import { flut } from './flood';
import { steinkreis } from './henge';
import { steinkreisWirbel } from './hengeWhirl';
import { lichter } from './lamps';
import { marken } from './marks';
import { obelisken } from './obelisk';
import { pagodenschaden } from './pagodaDamage';
import { taifunbank } from './stormBank';
import { wetter } from './weather';

export const stuecke: Stueck[] = [...pagodenschaden, steinkreis, steinkreisWirbel, ...obelisken, ...lichter, decktruppen, ...getragenes, ...marken, ...buesche, ...flut, taifunbank, ...wetter];
