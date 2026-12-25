// Platz des Gruben-Fürsten: Trümmer des Förderturms, Thron aus Abraum und Hacken, gestürzte Loren, Lampen im Staub.
import { hex, type Stueck } from '../../core';
import { schwarmfilm } from '../bossground/motes';
import { still, stueck } from '../things/common';
import { einsturz, galgen, lampe, loren, vorn } from './collapse';
import { foerderturm } from './hoist';
import { thron } from './throne';

export const stuecke: Stueck[] = [
  stueck('bossplatz/mine-foerderturm', { idle: still(foerderturm) }),
  stueck('bossplatz/mine-thron', { idle: still(thron) }),
  stueck('bossplatz/mine-einsturz', { idle: still(einsturz) }),
  stueck('bossplatz/mine-loren', { idle: still(loren) }),
  stueck('bossplatz/mine-galgen', { idle: still(galgen) }),
  stueck('bossplatz/mine-lampe', { idle: { frames: 12, fps: 4, male: lampe } }),
  schwarmfilm('bossplatz/mine-staub', { breit: 11, hoch: 8, n: 40, seed: 17, kern: hex('#fff0c8'), hof: hex('#c98a3c'), r: 0.032, steigen: -1.1, treiben: 0.5 }),
  stueck('bossplatz/mine-vorn', { idle: still(vorn) }),
];
