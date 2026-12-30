// Alle Stücke der gemalten Landschaft. Farben fehlen mit Absicht: Die Bilder tragen Tonwerte und Normalen, Licht und Tageszeit rechnet das Spiel.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { ufer } from './bank';
import { buesche } from './bushes';
import { burg, burghain } from './castle';
import { wolken } from './clouds';
import { ruhend } from './common';
import { tannen } from './conifers';
import { kronen } from './crowns';
import { waldFern, waldNah } from './farForest';
import { beeren, beerenbusch, blueten, blumengruen } from './flowers';
import { vordergrund } from './foreground';
import { staemme } from './forest';
import { mond, schatten, sterne } from './heaven';
import { laubbaeume } from './leafTrees';
import { wiese } from './meadow';
import { nebel } from './mist';
import { bergeFern, bergeNah } from './mountains';
import { felsen } from './rocks';
import { himmelStriche } from './skyStrokes';
import { stuempfe } from './stumps';
import { grasnarbe } from './sward';
import { graeser } from './tufts';
import { wasserStriche } from './waterStrokes';

export const stuecke: Stueck[] = verkleinere(verkleinere([
  ruhend('himmel-striche', himmelStriche, true),
  { ...ruhend('wasser-striche', wasserStriche, true), roh: true },
  ...wolken,
  ruhend('mond', mond),
  ruhend('sterne', sterne, true),
  ruhend('berge-fern', bergeFern, true),
  ruhend('berge-nah', bergeNah, true),
  ruhend('burg', burg),
  ruhend('burg-hain', burghain),
  ruhend('wald-fern', waldFern, true),
  ruhend('wald-nah', waldNah, true),
  ruhend('nebel', nebel, true),
  ...staemme,
  ...kronen,
  ...buesche,
  ...graeser,
  ...tannen,
  ...laubbaeume,
  ...stuempfe,
  ...felsen,
  ruhend('beerenbusch', beerenbusch),
  ruhend('beerenbusch-beeren', beeren),
  ruhend('blumen', blumengruen),
  ruhend('blumen-blueten', blueten),
  ...vordergrund,
  ruhend('schatten', schatten),
  ruhend('wiese', wiese, true),
  ruhend('ufer', ufer, true),
  ruhend('grasnarbe', grasnarbe, true),
], /\/(berge-fern|berge-nah|wald-fern|wald-nah|burg|himmel-striche|nebel|wolke-.*|vorn-.*|krone-tief-.*)$/), /\/wiese$/, 0.7);
