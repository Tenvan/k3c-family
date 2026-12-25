// Lager des Wald-Häuptlings (Endboss der Oberwelt): bemaltes Tipi, großes Feuer, Totems, Trophäen, Trommeln und Palisaden.
import type { Stueck } from '../../core';
import { still, stueck } from '../things/common';
import { trommeln } from './drums';
import { feuer, feuerstelle, rauch } from './fire';
import { tipi, zelt } from './tipi';
import { totem } from './totem';
import { palisade, trophaeen } from './trophies';

export const stuecke: Stueck[] = [
  stueck('bossplatz/forest-tipi', { idle: still(tipi) }),
  stueck('bossplatz/forest-zelt', { idle: still(zelt) }),
  stueck('bossplatz/forest-feuerstelle', { idle: still(feuerstelle) }),
  feuer,
  rauch,
  stueck('bossplatz/forest-totem', { idle: still(totem) }),
  stueck('bossplatz/forest-trophaeen', { idle: still(trophaeen) }),
  stueck('bossplatz/forest-trommeln', { idle: still(trommeln) }),
  stueck('bossplatz/forest-palisade', { idle: still(palisade) }),
];
