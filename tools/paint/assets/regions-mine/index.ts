// Drei Gegenden der Mine neben den Stollen mit Stützwerk (B-1393): Tagebau, Salzkammern, Räderwerk.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { tagebau } from './quarry';
import { salz } from './salt';
import { minenzeichen } from './landmarks';
import { raederwerk } from './wheels';

export const stuecke: Stueck[] = verkleinere([...tagebau, ...salz, ...raederwerk, ...minenzeichen], /-fern$/, 0.7);
