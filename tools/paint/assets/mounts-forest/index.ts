// Reittiere der Wälder: Hirsch und Elefant mit allen Bewegungen des Königs, dazu beide allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten, reiterlos } from '../mounts-worlds/mount';
import { elefantAllein } from './elephant';
import { RITTE } from './rides';
import { hirsch } from './stag';

export const stuecke: Stueck[] = [
  { id: 'figuren/monarch-hirsch', bewegungen: beritten(RITTE.hirsch) },
  { id: 'figuren/monarch-elefant', bewegungen: beritten(RITTE.elefant) },
  { id: 'reittiere/hirsch', bewegungen: reiterlos(hirsch, 120, 14, [110, 230]) },
  { id: 'reittiere/elefant', bewegungen: elefantAllein(14, 3.84) },
];
