// König zu Pferd als Spielgrafik (Kennung wie im Papierschnitt): Gänge und Gesten im Blau des Königs mit Maske für andere Spielerfarben, die Krone als eigenes Bild darüber.
import type { Stueck } from '../../core';
import { arme } from './arms';
import { beritten, PFERD } from './frames';
import { GESTEN } from './gestures';

export const stuecke: Stueck[] = [{ id: 'figuren/monarch', bewegungen: beritten(PFERD, GESTEN) }, { id: 'figuren/gesten', bewegungen: arme() }];
