// Stücke der Anzeige (HUD): Beutel, Vorrat, Zeichen der Tageszeiten und Ebenen, Augen, Medaillons, Balken, Tasten, Kartenzeichen und Siegel. Sie liegen über dem Bild, ihr Licht ist eingemalt.
import type { Stueck } from '../../core';
import { balkenstuecke } from './bar';
import { tageszeichen } from './celestial';
import { augenstueck } from './depths';
import { vorrat } from './goods';
import { karte } from './map';
import { medaillons } from './medals';
import { beutelstuecke } from './purse';

export const stuecke: Stueck[] = [...beutelstuecke, ...tageszeichen, augenstueck, ...balkenstuecke, ...medaillons, ...vorrat, ...karte];
