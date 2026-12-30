// Besondere Bauten der Welten (B-1418) und der Schrein am Nil (B-1574): Bauten mit Baustelle, Schaden und Zuständen; jedes Blatt lädt nur in seiner Welt (`data/painted-packs.json` › worlds).
import type { Stueck } from '../../core';
import { trommelbau } from './drum-tower';
import { helden } from './heroes';
import { pegelbau } from './nile-gauge';
import { schreinbau } from './shrine';
import { tafelbau } from './round-table';
import { sphinxbau } from './sphinx';
import { tempelbau } from './sun-temple';
import { schwertbau } from './sword-stone';
import { teebau } from './tea-house';
import { zauberbau } from './wizard-tower';

export const stuecke: Stueck[] = [...sphinxbau, ...pegelbau, ...tempelbau, ...trommelbau, ...teebau, ...schwertbau, ...tafelbau, ...zauberbau, ...helden, ...schreinbau];
