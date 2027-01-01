// Edle Reittiere: Schimmel, Einhorn und Pegasus mit allen Bewegungen des Königs, dazu alle drei allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten, reiterlos } from '../mounts-worlds/mount';
import { RITTE, TIERE } from './rides';

export const stuecke: Stueck[] = (['schimmel', 'einhorn', 'pegasus'] as const).flatMap((name) => [
  { id: `figuren/monarch-${name}`, bewegungen: beritten(RITTE[name]) }, { id: `reittiere/${name}`, bewegungen: reiterlos(TIERE[name], 118, 14, [120, 190]) },
]);
