// Bau des Endbosses: Er liegt in der tiefsten Stufe jeder Insel, also in jeder der fünf Ebenen, und reist darum mit jedem Paket.
import type { Stueck } from '../../core';
import { bossbau } from './lair';

export const stuecke: Stueck[] = bossbau;
