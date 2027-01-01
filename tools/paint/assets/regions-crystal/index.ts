// Drei Gegenden der Kristallhöhle neben der Prismenhalle (B-1393): Druse, Eisgrotte, Balkenhalle.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { balkenhalle } from './beams';
import { druse } from './geode';
import { kristallzeichen } from './landmarks';
import { eisgrotte } from './ice';

export const stuecke: Stueck[] = verkleinere([...druse, ...eisgrotte, ...balkenhalle, ...kristallzeichen], /-fern$/, 0.7);
