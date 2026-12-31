// König und Königin von Britannien auf den Reittieren ihrer Welt (B-1590). Das Spiel zeigt sie dort statt des Königspaars (data/painted-packs.json › dress).
import type { Stueck } from '../../core';
import { artus } from '../monarchs/arthur';
import { boudica } from '../monarchs/boudica';
import { reitet } from '../monarchs/stable';

const TIERE = ['pferd', 'einhorn', 'pegasus', 'wolf', 'hoellenhund', 'albtraum'] as const;
export const stuecke: Stueck[] = [...reitet('figuren/britannien-monarch', 'figuren/britannien-gesten', artus, TIERE), ...reitet('figuren/britannien-monarchin', 'figuren/britannien-gesten-monarchin', boudica, TIERE)];
