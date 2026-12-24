// Stücke der Anzeige (HUD): Beutel, Vorrat, Tageszeichen, Medaillons, Balken, Tasten, Kartenzeichen und Siegel. Sie liegen über dem Bild, ihr Licht ist eingemalt.
import type { Stueck } from '../../core';
import { balkenstuecke } from './bar';
import { tageszeichen } from './celestial';
import { vorrat } from './goods';
import { karte } from './map';
import { medaillons } from './medals';
import { beutelstuecke } from './purse';

export const stuecke: Stueck[] = [...beutelstuecke, ...tageszeichen, ...balkenstuecke, ...medaillons, ...vorrat, ...karte];
