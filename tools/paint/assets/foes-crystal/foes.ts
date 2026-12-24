// Die Gegner der Kristallhöhle: Spinne, Splitterwicht und Wächter.
import type { Stueck } from '../../core';
import { kristallwaechter } from './guard';
import { splitterling } from './imp';
import { kristallspinne } from './spider';

export const gegner: Stueck[] = [kristallspinne, splitterling, kristallwaechter];
