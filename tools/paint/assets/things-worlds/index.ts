// Stücke eigener Welten: Bauten und Lichter für Sengoku, Nil und Britannien, dazu kleine Zeichen, Büsche und Wetter.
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
import { pagodenturm } from './pagoda';
import { pagodenschaden } from './pagodaDamage';
import { rundhausStueck } from './roundhouse';
import { wetter } from './weather';

export const stuecke: Stueck[] = [pagodenturm, ...pagodenschaden, rundhausStueck, steinkreis, steinkreisWirbel, ...obelisken, ...lichter, decktruppen, ...getragenes, ...marken, ...buesche, ...flut, ...wetter];
