// Drei Gegenden der Oberfläche in Britannien neben dem Hügelland (B-1393): düsteres Moor mit kahlen Bäumen, Hochland mit See, weiße Klippen am Meer.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { klippen } from './cliffs';
import { hochland } from './highlands';
import { britannienzeichen } from './landmarks';
import { moor } from './moor';

export const stuecke: Stueck[] = verkleinere([...moor, ...hochland, ...klippen, ...britannienzeichen], /-fern$/, 0.7);
