// Edle Reittiere als Ritt: das Tier und der Raum, den es um den Fußpunkt braucht.
import { ritt } from '../mounts-worlds/mount';
import { schimmel } from './gray';
import { pegasus } from './pegasus';
import { einhorn } from './unicorn';

export const TIERE = { schimmel, einhorn, pegasus };
/** Hoch genug für Horn und Schwingen; was frei bleibt, schneidet der Packer weg. */
const PLATZ = { hinten: 190, vorn: 140, oben: 230 };
export const RITTE = { schimmel: ritt(schimmel, PLATZ), einhorn: ritt(einhorn, PLATZ), pegasus: ritt(pegasus, PLATZ) };
