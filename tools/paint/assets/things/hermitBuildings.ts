// Bauten des Einsiedlers als Stücke: ein ruhendes Bild, Merkpunkte (Fenster, Laternen, Rauch) sammelt der Bau beim Malen.
import type { Bewegung, Stueck } from '../../core';
import type { Bau } from '../shared/build/sheet';
import { stueck } from './common';
import { einsiedlerhuette } from './hermitHut';
import { dojo, schrein } from './temple';

function ruhend(male: () => Bau): Bewegung {
  let b: Bau | undefined;
  return { frames: 1, fps: 1, male: () => (b = male()).fertig(), punkte: () => (b ??= male()).punkte };
}

export const einsiedlerbauten: Stueck[] = [
  stueck('gebaeude-paper/einsiedler-huette', { stand: ruhend(einsiedlerhuette) }),
  stueck('gebaeude-paper/dojo', { stand: ruhend(dojo) }),
  stueck('gebaeude-paper/schrein', { stand: ruhend(schrein) }),
];
