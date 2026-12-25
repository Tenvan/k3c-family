// Bauten der Welt Britannien: dieselben Kennungen, Rahmen und Merkpunkte wie `gebaeude-paper/`, nur unter `gebaeude-britannien/`.
import type { Bewegung, Stueck } from '../../core';
import type { Haus } from '../houses/sheet';
import { rundhaus } from '../things-worlds/roundhouse';
import { burgen } from './castle';
import { hafen } from './harbor';
import { schiff } from './ship';
import { schwertimstein, tafelrunde, zauberturm } from './sketches';
import type { Nr } from './stuffs';
import { wehrturm } from './towers';
import { heilplatz, lager, taverne } from './town';
import { bogner, schmiede, werkstatt } from './trade';
import { kaserne, rekrutierungslager, ruestkammer } from './troops';
import { hintergrundmauer, wehrmauer } from './walls';

/** Ein Bild; die Merkpunkte (Lichter, Rauch) sammelt der Bau beim Malen. */
function ruhend(male: () => Haus): Bewegung {
  let h: Haus | undefined;
  return { frames: 1, fps: 1, male: () => (h = male()).fertig(), punkte: () => (h ??= male()).punkte };
}

const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'];
const bau = (id: string, male: (nr: Nr) => Haus, stufen = 5): Stueck => ({ id: `gebaeude-britannien/${id}`, bewegungen: Object.fromEntries(NAMEN.slice(0, stufen).map((name, i) => [name, ruhend(() => male((i + 1) as Nr))])) });

/** Vorschlag für einen Bau, den es nur in dieser Welt gäbe; eigener Ordner, damit der Einbau ihn nicht mitnimmt. */
const skizze = (id: string, male: () => Haus): Stueck => ({ id: `skizzen-britannien/${id}`, bewegungen: { stand: ruhend(male) } });

export const stuecke: Stueck[] = [
  burgen, wehrturm, wehrmauer, hintergrundmauer,
  bau('werkstatt', werkstatt), bau('bogner', bogner), bau('schmiede', schmiede), bau('taverne', taverne), bau('lager', lager),
  bau('heilplatz', heilplatz), bau('farm', rundhaus),
  bau('kaserne', kaserne), bau('ruestkammer', ruestkammer), bau('rekrutierungslager', rekrutierungslager, 3), bau('hafen', hafen, 1), bau('schiff', schiff, 4),
  skizze('schwertimstein', schwertimstein), skizze('tafelrunde', tafelrunde), skizze('zauberturm', zauberturm),
];
