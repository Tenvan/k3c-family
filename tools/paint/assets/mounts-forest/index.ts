// Reittiere der Wälder: Hirsch und Elefant mit allen Bewegungen des Königs, dazu beide allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten as aufTier } from '../king/frames';
import { GESTEN } from '../king/gestures';
import { beritten, reiterlos } from '../mounts-worlds/mount';
import { ELEFANTENRITT, elefantAllein } from './elephant';
import { hirsch } from './stag';

export const stuecke: Stueck[] = [
  { id: 'figuren/monarch-hirsch', bewegungen: beritten(hirsch, { hinten: 180, vorn: 170, oben: 260 }) },
  { id: 'figuren/monarch-elefant', bewegungen: aufTier(ELEFANTENRITT, GESTEN) },
  { id: 'reittiere/hirsch', bewegungen: reiterlos(hirsch, 120, 14, [110, 230]) },
  { id: 'reittiere/elefant', bewegungen: elefantAllein(14, 3.84) },
];
