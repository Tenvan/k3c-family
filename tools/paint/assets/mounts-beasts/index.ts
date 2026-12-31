// Reittiere der Nacht: Wolf, weißer Wolf, Höllenhund und Albtraum mit allen Bewegungen des Königs, dazu alle vier allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten, reiterlos } from '../mounts-worlds/mount';
import { TIERE } from './all';
import { reittier } from './beast';
import { RITTE } from './rides';

export const stuecke: Stueck[] = Object.entries(TIERE).flatMap(([name, stall]) => [
  { id: `figuren/monarch-${name}`, bewegungen: beritten(RITTE[name as keyof typeof RITTE]) }, { id: `reittiere/${name}`, bewegungen: reiterlos(reittier(stall), 140, 14, [140, 190]) },
]);
