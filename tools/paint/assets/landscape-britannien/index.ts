// Landschaft der Welt Britannien: Gegenstück zu `landscape/` mit denselben Namen, Maßen und Ebenen unter `landschaft-britannien/`.
// Königsburg und Steinkreis statt Burghügel, Kreideküste statt der nahen Berge, Felder mit Hecken statt der fernen Wälder, Eichen und Birken als Waldwand.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { schleier, wolke, type Bank } from '../landscape-nil/kit/clouds';
import { macherFuer, reihe } from '../landscape-nil/kit/world';
import { kreidekueste } from './coast';
import { landFern, landNah } from './fields';
import { vordergrund } from './front';
import { grasnarbe, ufer, wiese } from './ground';
import { hain } from './grove';
import { bergeFern, burghuegel, huegelhain } from './hills';
import { pflanzen } from './plants';
import { reste } from './relics';
import { baeume } from './trees';

const ruhend = macherFuer('britannien');

/** Regenwolken: schwer und tief, mit zerrissenem Rand. */
const WOLKEN: Bank[] = [
  { b: 470, h: 118, ballen: 86, seed: 511, ton: -0.05, riss: 0.3, zug: 1.15, feder: 18, flach: 3 }, { b: 390, h: 92, ballen: 66, seed: 512, ton: -0.03, riss: 0.34, zug: 1.2, feder: 16, flach: 3 }, { b: 420, h: 56, ballen: 56, seed: 514, ton: 0, riss: 0.4, zug: 1.5, feder: 24, flach: 4 },
  { b: 330, h: 70, ballen: 52, seed: 515, ton: -0.03, riss: 0.32, zug: 1.2, feder: 14, flach: 3 }, { b: 280, h: 36, ballen: 40, seed: 526, ton: 0.03, riss: 0.4, zug: 1.6, feder: 20, flach: 4 }, { b: 250, h: 52, ballen: 40, seed: 517, ton: 0, riss: 0.34, zug: 1.3, feder: 12, flach: 3 },
];

export const stuecke: Stueck[] = verkleinere(verkleinere([
  ...reihe(ruhend, 'wolke', WOLKEN, wolke), ruhend('wolke-schleier', () => schleier(8, 117)),
  ruhend('berge-fern', bergeFern, true), ruhend('berge-nah', kreidekueste, true), ruhend('burg', burghuegel), ruhend('burg-hain', huegelhain), ruhend('wald-fern', landFern, true), ruhend('wald-nah', landNah, true),
  ...hain(ruhend), ...baeume(ruhend), ...pflanzen(ruhend), ...reste(ruhend), ...vordergrund(ruhend),
  ruhend('wiese', wiese, true), ruhend('ufer', ufer, true), ruhend('grasnarbe', grasnarbe, true),
], /\/(berge-fern|berge-nah|wald-fern|wald-nah|burg|himmel-striche|nebel|wolke-.*|vorn-.*|krone-tief-.*)$/), /\/wiese$/, 0.7);
