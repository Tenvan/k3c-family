// Alle Stücke der Burg: Feuer, Lager, Wehr, Burg, Gerüste, Lichter und Bauschilder.
import type { Stueck } from '../../core';
import { lagerfeuer } from './camp';
import { burgen } from './castle';
import { holzhof } from './castleWood';
import { feuer } from './fire';
import { lichter } from './lights';
import { gerueste } from './scaffolds';
import { bauschilder } from './signs';
import { wehrturm } from './towers';
import { burgausbau } from './upgrade';
import { hintergrundmauer, wehrmauer } from './walls';

/** Die Burg mit dem hölzernen Hof als erster Stufe. */
const burg: Stueck = { ...burgen, bewegungen: { stand: { frames: 1, fps: 1, male: holzhof }, ...burgen.bewegungen } };

export const stuecke: Stueck[] = [feuer, lagerfeuer, burg, burgausbau, wehrturm, wehrmauer, hintergrundmauer, ...gerueste, ...lichter, ...bauschilder];
