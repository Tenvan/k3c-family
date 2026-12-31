// Tiere der Nacht als Ritt: das Tier und der Raum, den es um den Fußpunkt braucht.
import { ritt } from '../mounts-worlds/mount';
import { TIERE } from './all';
import { reittier } from './beast';

/** Raum für Rute, Fang und Feuer; was frei bleibt, schneidet der Packer weg. */
const PLATZ = { hinten: 190, vorn: 160, oben: 230 };
const auf = (name: keyof typeof TIERE) => ritt(reittier(TIERE[name]), PLATZ);
export const RITTE = { wolf: auf('wolf'), 'weisser-wolf': auf('weisser-wolf'), hoellenhund: auf('hoellenhund'), albtraum: auf('albtraum') };
