// Alle Stücke der Höhle (Tiefe 1). Wie im Wald tragen die Bilder Tonwerte und Normalen; Farbe, Licht und Tageszeit rechnet das Spiel
// aus `data/painted/cave.json`.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { akzente } from './accents';
import { saeulen } from './columns';
import { ferne } from './distance';
import { findlinge, grund } from './floor';
import { pilze } from './glow';
import { hallen } from './halls';
import { licht, loch } from './opening';
import { orte } from './places';
import { tropfsteine } from './pendants';
import { farne } from './plants';
import { gruen } from './vines';

export const stuecke: Stueck[] = verkleinere([...hallen, ...ferne, ...loch, ...licht, ...akzente, ...saeulen, ...tropfsteine, ...gruen, ...grund, ...findlinge, ...pilze, ...farne, ...orte], /\/(decke|wasserfall|saeule-(tief|mitte)-\d)$/);
