// Reittiere der Nacht: Wolf, weißer Wolf, Höllenhund und Albtraum mit allen Bewegungen des Königs, dazu alle vier allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten, reiterlos } from '../mounts-worlds/mount';
import { TIERE } from './all';
import { reittier } from './beast';

/** Raum für Rute, Fang und Feuer; was frei bleibt, schneidet der Packer weg. */
const PLATZ = { hinten: 190, vorn: 160, oben: 230 };

export const stuecke: Stueck[] = Object.entries(TIERE).flatMap(([name, stall]) => [
  { id: `figuren/monarch-${name}`, bewegungen: beritten(reittier(stall), PLATZ) }, { id: `reittiere/${name}`, bewegungen: reiterlos(reittier(stall), 140, 14, [140, 190]) },
]);
