// Alle Klänge, die der Generator für das Spiel baut: Musik, Umgebung, Zauber, Einzelklänge und Signale, je eine Datei unter public/audio/.
import { SIGNALE } from './cues/recipes';
import type { Stueck } from './desk';
import { entwarnung } from './music/allClear';
import { boss } from './music/boss';
import { kampf } from './music/battle';
import { hoehle } from './music/cave';
import { kristall } from './music/crystal';
import { tag } from './music/day';
import { abend } from './music/evening';
import { eisen } from './music/iron';
import { fest } from './music/feast';
import { festNil } from './music/feastNile';
import { festSengoku } from './music/feastSengoku';
import { menue } from './music/menu';
import { mine } from './music/mine';
import { morgen } from './music/morning';
import { nacht } from './music/night';
import { sieg } from './music/victory';
import { warnung } from './music/warning';
import { ZIEL } from './nature/recipes';
import { EREIGNISSE, ZAUBER, zauberDatei } from './spells/recipes';

interface Gemeinsam { /** Datei: selbst-erzeugt-<name>.ogg */ name: string; /** Ziel in LUFS (bei Zaubern und Signalen der lauteste Moment, sonst das Mittel) */ lufs: number; schleife: boolean; /** Vorbis-Güte */ guete: number }
export type Klang = Gemeinsam & ({ musik: () => Stueck } | { natur: string } | { /** Fertigkeit aus data/monarch.json oder Ereignis */ zauber: string } | { /** Menü, Münze, Bau (`cues/`) */ signal: string });

/** Leiser Kampf und Boss brauchen mehr Güte, sonst hebt das Kodierrauschen ihre Naht hervor. */
const GUETE: Record<string, number> = { 'musik-kampf': 4, 'musik-boss': 4 }, MUSIK_GUETE = 3, NATUR_GUETE = 2, ZAUBER_GUETE = 4, SIGNAL_GUETE = 5;
const musik = (stueck: () => Stueck): Klang => { const s = stueck(); return { name: `musik-${s.name}`, lufs: s.lufs, schleife: s.schleife, guete: GUETE[`musik-${s.name}`] ?? MUSIK_GUETE, musik: stueck }; };
const natur = (name: string, rezept = name): Klang => ({ name, lufs: ZIEL, schleife: true, guete: NATUR_GUETE, natur: rezept });
const zauber = (id: string): Klang => ({ name: zauberDatei(id), lufs: ZAUBER[id].laut, schleife: false, guete: ZAUBER_GUETE, zauber: id });
const ereignis = (id: string): Klang => ({ name: id, lufs: EREIGNISSE[id].laut, schleife: false, guete: ZAUBER_GUETE, zauber: id });
const signal = (id: string): Klang => ({ name: id, lufs: SIGNALE[id].laut, schleife: false, guete: SIGNAL_GUETE, signal: id });

export const klaenge = (): Klang[] => [
  ...[morgen, tag, abend, nacht, menue, warnung, kampf, boss, entwarnung, hoehle, mine, eisen, kristall, sieg, fest, festSengoku, festNil].map(musik),
  natur('wind-wald'), natur('voegel-morgen'), natur('voegel-tag'), natur('grillen', 'grillen-nacht'), natur('kauz'), natur('fluss'), natur('feuer'),
  natur('sturm'), natur('flut'), natur('huf-schritt', 'schritt-gras'), natur('huf-trab', 'trab-gras'), natur('huf-galopp', 'galopp-gras'),
  natur('tiefe-hoehle', 'hoehle'), natur('tiefe-mine', 'mine'), natur('tiefe-eisen', 'eisenstollen'), natur('tiefe-kristall', 'kristallhoehle'),
  ...['fels', 'bohlen', 'eisen', 'kristall'].flatMap((b) => ['schritt', 'trab', 'galopp'].map((g) => natur(`huf-${g}-${b}`, `${g}-${b}`))),
  ...Object.keys(ZAUBER).map(zauber), ...Object.keys(EREIGNISSE).map(ereignis), ...Object.keys(SIGNALE).map(signal),
];
