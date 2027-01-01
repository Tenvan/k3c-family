// Gegner von Britannien: Räuber, Sachsen und die Wesen aus Moor, Hügelgrab und Grünem Wald. Jeder ersetzt einen gemalten Gegner der Oberwelt oder Höhle.
import type { Stueck } from '../../core';
import { sachsenkrieger } from './saxon';
import { wegelagerer } from './thief';
import { gruenerRitter } from './knight';
import { schlachtenrabe } from './raven';
import { huegelgrabkrieger } from './barrow';
import { schwarzerHund } from './hound';
import { wildeber } from './boar';

export const stuecke: Stueck[] = [wegelagerer, sachsenkrieger, wildeber, schwarzerHund, huegelgrabkrieger, schlachtenrabe, gruenerRitter];
