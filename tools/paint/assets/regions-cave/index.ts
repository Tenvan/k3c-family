// Drei Gegenden der Höhle neben der alten Säulenhalle (B-1393): unterirdischer See, eingestürzte Kuppel, Pilzwald.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { kuppel } from './dome';
import { see } from './lake';
import { hoehlenzeichen } from './landmarks';
import { pilzwald } from './mushrooms';

export const stuecke: Stueck[] = verkleinere([...see, ...kuppel, ...pilzwald, ...hoehlenzeichen], /-fern$/, 0.7);
