// Hirsch und Elefant als Ritt: das Tier und der Raum, den es um den Fußpunkt braucht.
import { ritt } from '../mounts-worlds/mount';
import { ELEFANTENRITT } from './elephant';
import { hirsch } from './stag';

export const RITTE = { hirsch: ritt(hirsch, { hinten: 180, vorn: 170, oben: 260 }), elefant: ELEFANTENRITT };
