// Alle Stücke der Mine (Tiefe 2). Holz am Weg trägt volle Farbe und Normalen, Fels und Ferne Tonwerte; Licht und Farben der Ebene
// rechnet das Spiel aus `data/painted/mine.json`.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { grund } from './floor';
import { rahmen } from './front';
import { laternen } from './lantern';
import { erzwaende } from './oreWall';
import { orte } from './places';
import { gleise } from './railway';
import { waende } from './rock';
import { halden } from './rubble';
import { tuerme } from './scaffold';
import { stuetzen } from './supports';
import { foerderrad } from './wheel';

export const stuecke: Stueck[] = verkleinere([...waende, ...tuerme, ...foerderrad, ...gleise, ...stuetzen, ...laternen, ...halden, ...grund, ...rahmen, ...orte, ...erzwaende], /\/(decke|foerderrad|gleisbock-\d)$/);
