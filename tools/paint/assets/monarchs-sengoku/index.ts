// Shogun und Fürstin von Sengoku auf den Reittieren ihrer Welt (B-1590). Das Spiel zeigt sie dort statt des Königspaars (data/painted-packs.json › dress).
import type { Stueck } from '../../core';
import { fuerstin } from '../monarchs/empress';
import { shogun } from '../monarchs/shogun';
import { reitet } from '../monarchs/stable';

const TIERE = ['pferd', 'rappe', 'weisser-wolf', 'wolf', 'hoellenhund', 'albtraum'] as const;
export const stuecke: Stueck[] = [...reitet('figuren/sengoku-monarch', 'figuren/sengoku-gesten', shogun, TIERE), ...reitet('figuren/sengoku-monarchin', 'figuren/sengoku-gesten-monarchin', fuerstin, TIERE)];
