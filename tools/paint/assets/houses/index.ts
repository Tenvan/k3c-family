// Häuser und Werkstätten der Siedlung (Gruppe gebaeude-paper): je Ausbaustufe ein ruhendes Bild mit Glut und Merkpunkten.
import type { Bewegung, Stueck } from '../../core';
import type { Haus } from './sheet';
import type { Nr } from './tones';
import { ruestkammer } from './armory';
import { kaserne } from './barracks';
import { bogner } from './bowyer';
import { rekrutierungslager } from './camp';
import { hafen } from './harbor';
import { heilplatz } from './healer';
import { farm } from './nursery';
import { geruest4, geruest6, geruestSchiff } from './scaffolds';
import { schmiede } from './smithy';
import { schiff } from './ship';
import { treppeHoch, treppeRunter } from './stairs';
import { lager } from './storage';
import { taverne } from './tavern';
import { werkstatt } from './workshop';

/** Ein Bild; die Merkpunkte (Lichter, Rauch) sammelt der Bau beim Malen. */
function ruhend(male: () => Haus): Bewegung {
  let h: Haus | undefined;
  return {
    frames: 1, fps: 1,
    male: () => (h = male()).fertig(),
    punkte: () => (h ??= male()).punkte,
  };
}

const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'];

/** Bau mit `stufen` Ausbaustufen. */
function bau(id: string, male: (nr: Nr) => Haus, stufen = 5): Stueck {
  return { id: `gebaeude-paper/${id}`, bewegungen: Object.fromEntries(NAMEN.slice(0, stufen).map((name, i) => [name, ruhend(() => male((i + 1) as Nr))])) };
}

export const stuecke: Stueck[] = [
  bau('werkstatt', werkstatt),
  bau('bogner', bogner),
  bau('schmiede', schmiede),
  bau('taverne', taverne),
  bau('lager', lager),
  bau('kaserne', kaserne),
  bau('heilplatz', heilplatz),
  bau('ruestkammer', ruestkammer),
  bau('farm', farm),
  bau('treppe-runter', () => treppeRunter('wald'), 1),
  bau('treppe-runter-cave', () => treppeRunter('cave'), 1),
  bau('treppe-runter-mine', () => treppeRunter('mine'), 1),
  bau('treppe-runter-ironhold', () => treppeRunter('ironhold'), 1),
  bau('treppe-hoch', () => treppeHoch('cave'), 1),
  bau('treppe-hoch-mine', () => treppeHoch('mine'), 1),
  bau('treppe-hoch-ironhold', () => treppeHoch('ironhold'), 1),
  bau('treppe-hoch-crystal', () => treppeHoch('crystal'), 1),
  bau('geruest-4', geruest4, 1),
  bau('geruest-6', geruest6, 1),
  bau('geruest-schiff', geruestSchiff, 1),
  bau('rekrutierungslager', rekrutierungslager, 3),
  bau('hafen', hafen, 1),
  bau('schiff', schiff, 4),
];
