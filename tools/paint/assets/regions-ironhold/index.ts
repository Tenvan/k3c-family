// Drei Gegenden des Eisenstollens neben der Gewölbehalle (B-1393): Hochöfen, kaltes Werk, Glutschlucht.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { kalteswerk } from './coldworks';
import { glutschlucht } from './gorge';
import { eisenzeichen } from './landmarks';
import { hochoefen } from './kilns';

export const stuecke: Stueck[] = verkleinere([...hochoefen, ...kalteswerk, ...glutschlucht, ...eisenzeichen], /-fern$/, 0.7);
