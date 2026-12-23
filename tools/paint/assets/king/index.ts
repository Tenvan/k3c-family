// König zu Pferd als Spielgrafik (Kennung wie im Papierschnitt): Gänge und Gesten in zwei Spielerfarben, die Krone als eigenes Bild darüber.
import type { Stueck } from '../../core';
import { schildheben } from './block';
import { zauber } from './cast';
import { gang, geste } from './frames';
import { hieb } from './swing';

export const stuecke: Stueck[] = [{
  id: 'figuren/monarch',
  bewegungen: {
    ...gang('stand', 24, 3.84), ...gang('schritt', 18, 1.2), ...gang('trab', 16, 0.64), ...gang('galopp', 16, 0.56),
    ...geste('zauber', zauber), ...geste('hieb', hieb), ...geste('schild', schildheben),
  },
}];
