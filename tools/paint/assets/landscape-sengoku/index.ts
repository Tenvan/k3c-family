// Landschaft der Welt Sengoku: Gegenstück zu `landscape/` mit denselben Namen, Maßen und Ebenen unter `landschaft-sengoku/`.
// Schneeberg mit Burg statt Burghügel, das Binnenmeer statt der nahen Berge, Reisterrassen statt der fernen Wälder, Bambus und Kirschen als Waldwand.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { schleier, wolke, type Bank } from '../landscape-nil/kit/clouds';
import { macherFuer, reihe } from '../landscape-nil/kit/world';
import { vordergrund } from './front';
import { grasnarbe, ufer, wiese } from './ground';
import { hain } from './grove';
import { bergeFern, kieferngurt, schneebergMitBurg } from './peaks';
import { pflanzen } from './plants';
import { reste } from './relics';
import { inselmeer } from './sea';
import { landFern, landNah } from './terraces';
import { baeume } from './trees';

const ruhend = macherFuer('sengoku');

/** Wolken wie auf Stellschirmen: flache Unterseite, oben runde Ballen, in Bändern übereinander. */
const WOLKEN: Bank[] = [
  { b: 480, h: 84, ballen: 70, seed: 411, ton: 0, riss: 0.18, zug: 1.5, feder: 26, flach: 5 }, { b: 400, h: 62, ballen: 54, seed: 412, ton: 0.03, riss: 0.24, zug: 1.6, feder: 24, flach: 5 }, { b: 420, h: 40, ballen: 50, seed: 414, ton: 0.05, riss: 0.3, zug: 1.9, feder: 30, flach: 6 },
  { b: 340, h: 46, ballen: 44, seed: 415, ton: 0.02, riss: 0.22, zug: 1.7, feder: 20, flach: 5 }, { b: 280, h: 28, ballen: 36, seed: 426, ton: 0.08, riss: 0.3, zug: 2, feder: 22, flach: 6 }, { b: 250, h: 36, ballen: 34, seed: 417, ton: 0.05, riss: 0.24, zug: 1.7, feder: 16, flach: 5 },
];

export const stuecke: Stueck[] = verkleinere(verkleinere([
  ...reihe(ruhend, 'wolke', WOLKEN, wolke), ruhend('wolke-schleier', () => schleier(8, 17)),
  ruhend('berge-fern', bergeFern, true), ruhend('berge-nah', inselmeer, true), ruhend('burg', schneebergMitBurg), ruhend('burg-hain', kieferngurt), ruhend('wald-fern', landFern, true), ruhend('wald-nah', landNah, true),
  ...hain(ruhend), ...baeume(ruhend), ...pflanzen(ruhend), ...reste(ruhend), ...vordergrund(ruhend),
  ruhend('wiese', wiese, true), ruhend('ufer', ufer, true), ruhend('grasnarbe', grasnarbe, true),
], /\/(berge-fern|berge-nah|wald-fern|wald-nah|burg|himmel-striche|nebel|wolke-.*|vorn-.*|krone-tief-.*)$/), /\/wiese$/, 0.7);
