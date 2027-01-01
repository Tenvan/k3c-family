// Gegner von Sengoku: Samurai, Schattenkrieger und Yokai. Jeder ersetzt einen gemalten Gegner und übernimmt dessen Bewegungen, Bildzahlen und Takte; die Zuordnung steht im Test.
import type { Stueck } from '../../core';
import { knochensamurai } from './bones';
import { kappa } from './kappa';
import { laternengeist } from './lantern';
import { oni } from './oni';
import { ronin } from './ronin';
import { schattenkrieger, schattenmeister } from './shadow';
import { tengu } from './tengu';
import { yurei } from './yurei';

export const stuecke: Stueck[] = [kappa, ronin, tengu, schattenkrieger, schattenmeister, knochensamurai, laternengeist, oni, yurei];
