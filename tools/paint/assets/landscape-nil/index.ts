// Landschaft der Welt Nil (Ägypten): Gegenstück zu `landscape/` mit denselben Namen, Maßen und Ebenen unter `landschaft-nil/`.
// Farben fehlen mit Absicht: Die Bilder tragen Tonwerte, die Farbreihen dazu schlägt `tones.ts` vor.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { bergeFern, bergeNah } from './desert';
import { vordergrund } from './front';
import { grasnarbe, ufer, wiese } from './ground';
import { hain } from './grove';
import { schleier, wolke, type Bank } from './kit/clouds';
import { macherFuer, reihe } from './kit/world';
import { pflanzen } from './plants';
import { palmenguertel, pyramiden } from './pyramids';
import { reste } from './relics';
import { baeume } from './trees';
import { talFern, talNah } from './valley';

const ruhend = macherFuer('nil');

/** Trockener Himmel: flache, lang gezogene Bänke mit vielen Federn. */
const WOLKEN: Bank[] = [
  { b: 500, h: 70, ballen: 60, seed: 311, ton: 0, riss: 0.35, zug: 2.2, feder: 60 }, { b: 430, h: 52, ballen: 46, seed: 312, ton: 0.03, riss: 0.5, zug: 2.4, feder: 70 }, { b: 430, h: 30, ballen: 44, seed: 314, ton: 0.04, riss: 0.4, zug: 2.6, feder: 50 },
  { b: 380, h: 34, ballen: 40, seed: 315, ton: 0.02, riss: 0.45, zug: 2.4, feder: 50 }, { b: 290, h: 22, ballen: 34, seed: 326, ton: 0.08, riss: 0.6, zug: 2.6, feder: 44 }, { b: 260, h: 26, ballen: 30, seed: 317, ton: 0.06, riss: 0.65, zug: 2.4, feder: 40 },
];

export const stuecke: Stueck[] = verkleinere(verkleinere([
  ...reihe(ruhend, 'wolke', WOLKEN, wolke), ruhend('wolke-schleier', () => schleier(8, 7)),
  ruhend('berge-fern', bergeFern, true), ruhend('berge-nah', bergeNah, true), ruhend('burg', pyramiden), ruhend('burg-hain', palmenguertel), ruhend('wald-fern', talFern, true), ruhend('wald-nah', talNah, true),
  ...hain(ruhend), ...baeume(ruhend), ...pflanzen(ruhend), ...reste(ruhend), ...vordergrund(ruhend),
  ruhend('wiese', wiese, true), ruhend('ufer', ufer, true), ruhend('grasnarbe', grasnarbe, true),
], /\/(berge-fern|berge-nah|wald-fern|wald-nah|burg|himmel-striche|nebel|wolke-.*|vorn-.*|krone-tief-.*)$/), /\/wiese$/, 0.7);
