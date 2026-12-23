// Alle Klänge, die der Generator für das Spiel baut: Musik und Umgebung, je eine Datei unter public/audio/.
import type { Stueck } from './desk';
import { entwarnung } from './music/allClear';
import { kampf } from './music/battle';
import { tag } from './music/day';
import { abend } from './music/evening';
import { menue } from './music/menu';
import { morgen } from './music/morning';
import { nacht } from './music/night';
import { warnung } from './music/warning';
import { ZIEL } from './nature/recipes';

interface Gemeinsam { /** Datei: selbst-erzeugt-<name>.ogg */ name: string; /** Ziel in LUFS */ lufs: number; schleife: boolean; /** Vorbis-Güte */ guete: number }
export type Klang = Gemeinsam & ({ musik: () => Stueck } | { natur: string });

/** Der leise Kampf braucht mehr Güte, sonst hebt das Kodierrauschen seine Naht hervor. */
const GUETE: Record<string, number> = { 'musik-kampf': 4 }, MUSIK_GUETE = 3, NATUR_GUETE = 2;
const musik = (stueck: () => Stueck): Klang => { const s = stueck(); return { name: `musik-${s.name}`, lufs: s.lufs, schleife: s.schleife, guete: GUETE[`musik-${s.name}`] ?? MUSIK_GUETE, musik: stueck }; };
const natur = (name: string, rezept = name): Klang => ({ name, lufs: ZIEL, schleife: true, guete: NATUR_GUETE, natur: rezept });

export const klaenge = (): Klang[] => [
  ...[morgen, tag, abend, nacht, menue, warnung, kampf, entwarnung].map(musik),
  natur('wind-wald'), natur('voegel-morgen'), natur('voegel-tag'), natur('grillen', 'grillen-nacht'), natur('kauz'), natur('fluss'), natur('feuer'),
  natur('sturm'), natur('flut'), natur('huf-schritt', 'schritt-gras'), natur('huf-trab', 'trab-gras'), natur('huf-galopp', 'galopp-gras'),
];
