// Zwei Gegenden des Waldes neben dem alten Laubwald (B-1393): Birkenhain am See, Bergwald unter Schneegipfeln. Die Stämme tragen reiches
// Geäst.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { stuecke as gegend } from '../shared/region/panorama';
import { BAUM, geaestbild, type Stamm } from '../shared/region/trees';
import { birken } from './birches';
import { waldzeichen } from './landmarks';
import { bergwald } from './mountainWood';

/** Mehr Äste für die Stämme des alten Waldes. */
const AESTE: Stamm['aeste'][] = [
  [[0.44, 1, 190], [0.52, -1, 230], [0.62, 1, 260], [0.68, -1, 220]], [[0.38, -1, 170], [0.5, 1, 250], [0.6, -1, 260], [0.7, 1, 210]], [[0.46, -1, 240], [0.56, 1, 210], [0.66, -1, 200], [0.72, 1, 240]],
];
const geaest = AESTE.map((q, i) => gegend('gegend-wald')(`geaest-${i + 1}`, () => geaestbild(q, 11, 5601 + i * 11), BAUM));

export const stuecke: Stueck[] = verkleinere([...birken, ...bergwald, ...geaest, ...waldzeichen], /-fern$/, 0.7);
