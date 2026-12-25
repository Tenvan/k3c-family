// Platz des Kristallherz-Wächters: Riesendruse mit schwebendem Herzen, schräge Riesenkristalle und Lichtsplitter.
import { hex, type Stueck } from '../../core';
import { schwarmfilm } from '../bossground/motes';
import { still, stueck } from '../things/common';
import { geode, rand, riesen, vorn } from './clusters';
import { kristallherz } from './heart';
import { druse } from './ring';

export const stuecke: Stueck[] = [
  stueck('bossplatz/crystal-druse', { idle: still(druse) }),
  kristallherz,
  stueck('bossplatz/crystal-riesen', { idle: still(riesen) }),
  stueck('bossplatz/crystal-geode', { idle: still(geode) }),
  stueck('bossplatz/crystal-rand', { idle: still(rand) }),
  schwarmfilm('bossplatz/crystal-splitter', { breit: 11, hoch: 8.5, n: 38, seed: 37, kern: hex('#f2fdff'), hof: hex('#58c6f0'), r: 0.05, steigen: 0.8, treiben: 0.4, spitz: true }),
  stueck('bossplatz/crystal-vorn', { idle: still(vorn) }),
];
