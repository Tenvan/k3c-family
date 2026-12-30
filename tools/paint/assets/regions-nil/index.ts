// Zwei Gegenden der Oberfläche in Ägypten neben der Oase (B-1393): Pyramidenfeld mit Akazien, rote Felsschlucht mit Königsbildern.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { schlucht } from './canyon';
import { nilzeichen } from './landmarks';
import { pyramidenfeld } from './pyramidField';

export const stuecke: Stueck[] = verkleinere([...pyramidenfeld, ...schlucht, ...nilzeichen], /-fern$/, 0.7);
