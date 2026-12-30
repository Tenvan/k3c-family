// Alle Stücke der Kristallhöhle (Tiefe 4). Wie im Wald tragen die Bilder Tonwerte und Normalen; Farbe und Licht rechnet das Spiel
// aus `data/painted/crystal.json`. Volle Farbe haben nur das Herz, Lichtbahnen, Staub und die Glut in den Prismen.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { haengend, saeulen, splitter } from './clusters';
import { grund } from './floor';
import { vorn } from './front';
import { orte } from './places';
import { halle } from './hall';
import { herzteile } from './heart';

export const stuecke: Stueck[] = verkleinere([...halle, ...herzteile, ...saeulen, ...haengend, ...splitter, ...grund, ...vorn, ...orte], /\/(decke|staub|querkristall-\d)$/);
