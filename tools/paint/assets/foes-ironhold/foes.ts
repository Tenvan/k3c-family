// Gegner des Eisenstollens: Lavaschleim, Eisenkäfer und Feuergeist.
import type { Stueck } from '../../core';
import { eisenkaefer } from './beetle';
import { lavaschleim } from './slime';
import { feuergeist } from './spirit';

export const gegner: Stueck[] = [lavaschleim, eisenkaefer, feuergeist];
