// Fluss des Eisenstollens (L502): ein gemauerter Kanal, in den die Schmiede ihr Kühlwasser leitet. Kanalmauer als Panorama, Auslässe als
// Bildfolge mit fallendem Wasser; der Dampf darüber ist `eisen/dampf`. Farben des Wassers: `river` in `data/painted/ironhold.json`.
import type { Stueck } from '../../core';
import { stuecke as fluss } from '../river/common';
import { AUSLAESSE, auslass, BILDER } from './outlet';
import { kanal } from './wall';

const { bewegt, ruhend } = fluss('eisen');

export const stuecke: Stueck[] = [ruhend('kanal', kanal, { ring: true }), ...AUSLAESSE.map((q, i) => bewegt(`auslass-${i + 1}`, BILDER, 7, (n, von) => auslass(q, n / von)))];
