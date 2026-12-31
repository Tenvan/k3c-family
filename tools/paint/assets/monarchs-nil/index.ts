// Pharao und Königin vom Nil auf den Reittieren ihrer Welt (B-1590). Das Spiel zeigt sie dort statt des Königspaars (data/painted-packs.json › dress).
import type { Stueck } from '../../core';
import { nilkoenigin } from '../monarchs/nileQueen';
import { pharao } from '../monarchs/pharaoh';
import { reitet } from '../monarchs/stable';

const TIERE = ['pferd', 'kamel', 'elefant', 'wolf', 'hoellenhund', 'albtraum'] as const;
export const stuecke: Stueck[] = [...reitet('figuren/nil-monarch', 'figuren/nil-gesten', pharao, TIERE), ...reitet('figuren/nil-monarchin', 'figuren/nil-gesten-monarchin', nilkoenigin, TIERE)];
