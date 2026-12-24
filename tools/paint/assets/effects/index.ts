// Effekte der Welt: Treffer, Staub, Münzglanz, Schwung, Licht. Geschosse und Münzbeutel liegen bei den Dingen (things).
import type { Stueck } from '../../core';
import { balken } from './bars';
import { staubstuecke } from './fall';
import { funkenschlag } from './hit';
import { lichtstuecke } from './shine';
import { zeichen } from './signs';

export const stuecke: Stueck[] = [funkenschlag, ...staubstuecke, ...lichtstuecke, ...zeichen, balken];
