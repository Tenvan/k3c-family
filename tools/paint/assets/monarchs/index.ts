// Königin des Königswalds auf den Reittieren ihrer Welt (B-1589). Die Monarchen der anderen Welten stehen in eigenen Gruppen (monarchs-<welt>).
import type { Stueck } from '../../core';
import { waldkoenigin } from './forestQueen';
import { reitet } from './stable';

export const stuecke: Stueck[] = reitet('figuren/monarchin', 'figuren/gesten-monarchin', waldkoenigin, ['pferd', 'hirsch', 'schimmel', 'wolf', 'hoellenhund', 'albtraum']);
