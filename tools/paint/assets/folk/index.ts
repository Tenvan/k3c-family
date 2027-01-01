// Das Volk: Landstreicher, Arbeiter, Truppen und die beiden Einsiedler. Alle teilen Skelett (pose.ts), Gang (gait.ts) und Glieder (limbs.ts).
import type { Stueck } from '../../core';
import { bogenschuetze } from './archer';
import { handwerker } from './craftsman';
import { eliteKrieger, eliteSchuetze } from './elite';
import { bauer } from './peasant';
import { priesterin } from './priestess';
import { eliteSchildkrieger, schildkrieger } from './shieldbearer';
import { schwertschmied } from './swordsmith';
import { landstreicher } from './vagrant';
import { krieger } from './warrior';

export const stuecke: Stueck[] = [landstreicher, bauer, handwerker, bogenschuetze, krieger, schildkrieger, eliteSchuetze, eliteKrieger, eliteSchildkrieger, priesterin, schwertschmied];
