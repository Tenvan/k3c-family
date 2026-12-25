// Bauten der Welt Sengoku unter `gebaeude-sengoku/`: gleiche Kennungen, Rahmen, Fuß- und Merkpunkte wie die Vorlagen in `gebaeude-paper/`.
import type { Bewegung, Stueck } from '../../core';
import type { Haus } from '../houses/sheet';
import { pagodenturm } from '../things-worlds/pagoda';
import { burgen } from './castle';
import { hafen } from './harbor';
import { schiff } from './ship';
import { grosstorii, teehaus, trommelturm } from './sketches';
import type { Nr } from './stuffs';
import { farm, heilplatz, lager, taverne } from './town';
import { bogner, schmiede, werkstatt } from './trade';
import { kaserne, rekrutierungslager, ruestkammer } from './troops';
import { hintergrundmauer, wehrmauer } from './walls';

/** Ein Bild; die Merkpunkte (Lichter, Rauch) sammelt der Bau beim Malen. */
function ruhend(male: () => Haus): Bewegung {
  let h: Haus | undefined;
  return { frames: 1, fps: 1, male: () => (h = male()).fertig(), punkte: () => (h ??= male()).punkte };
}

const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'];
const bau = (id: string, male: (nr: Nr) => Haus, stufen = 5): Stueck => ({ id: `gebaeude-sengoku/${id}`, bewegungen: Object.fromEntries(NAMEN.slice(0, stufen).map((name, i) => [name, ruhend(() => male((i + 1) as Nr))])) });

/** Vorschlag für einen Bau, den es nur in dieser Welt gäbe; eigener Ordner, damit der Einbau ihn nicht mitnimmt. */
const skizze = (id: string, male: () => Haus): Stueck => ({ id: `skizzen-sengoku/${id}`, bewegungen: { stand: ruhend(male) } });

/** Der Turm ist die Pagode aus `things-worlds/`, hier nur unter der Kennung des Turms. */
const wehrturm: Stueck = { ...pagodenturm, id: 'gebaeude-sengoku/turm' };

export const stuecke: Stueck[] = [
  burgen, wehrturm, wehrmauer, hintergrundmauer,
  bau('werkstatt', werkstatt), bau('bogner', bogner), bau('schmiede', schmiede), bau('taverne', taverne), bau('lager', lager), bau('kaserne', kaserne),
  bau('heilplatz', heilplatz), bau('ruestkammer', ruestkammer), bau('farm', farm), bau('rekrutierungslager', rekrutierungslager, 3), bau('hafen', hafen, 1), bau('schiff', schiff, 4),
  skizze('trommelturm', trommelturm), skizze('teehaus', teehaus), skizze('grosstorii', grosstorii),
];
