// Edle Reittiere: Schimmel, Einhorn und Pegasus mit allen Bewegungen des Königs, dazu alle drei allein fürs Gatter. Namen wie in data/paper.json › reittiere.
import type { Stueck } from '../../core';
import { beritten, reiterlos, type Stall } from '../mounts-worlds/mount';
import { schimmel } from './gray';
import { pegasus } from './pegasus';
import { einhorn } from './unicorn';

const TIERE: Record<string, Stall> = { schimmel, einhorn, pegasus };
/** Hoch genug für Horn und Schwingen; was frei bleibt, schneidet der Packer weg. */
const PLATZ = { hinten: 190, vorn: 140, oben: 230 };

export const stuecke: Stueck[] = Object.entries(TIERE).flatMap(([name, stall]) => [
  { id: `figuren/monarch-${name}`, bewegungen: beritten(stall, PLATZ) }, { id: `reittiere/${name}`, bewegungen: reiterlos(stall, 118, 14, [120, 190]) },
]);
