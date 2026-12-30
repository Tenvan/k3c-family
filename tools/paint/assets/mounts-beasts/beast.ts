// Tiere der Nacht: das Tier in seinen Lagen, die Abbildungen für die haftenden Striche und was an ihm leuchtet; der Reiter kommt aus mounts-worlds/mount.ts.
import type { RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Haltung } from '../king/pose';
import { TEILE, type Teil } from '../king/sheet';
import { hinterReiter, type Leuchten } from '../mounts-worlds/glow';
import type { Stall as Reitstall } from '../mounts-worlds/mount';
import type { Farbblatt } from '../mounts-worlds/tintSheet';

/** Lampe am Tier in Einheiten: beleuchtet Tier, König und Boden. */
export interface Lampe { x: number; y: number; r: number; k: number; farbe: RGB }
export interface Bestie {
  male: (b: Farbblatt) => void;
  abb: Partial<Record<Teil, Abb>>;
  zuegel: Haltung;
  /** Leuchtendes nur auf dem Tier (Risse, Augen), um das Tier herum, aber nicht vor dem König (Feuermähne), und vor allem (Atem, Funken). */
  aufTier?: (l: Leuchten) => void; umTier?: (l: Leuchten, los: number) => void; davor?: (l: Leuchten) => void;
  lampen?: Lampe[];
}
export type Stall = (h: Haltung) => Bestie;

/** Das Tier als Reittier: Leuchten in fester Reihenfolge, sonst wie jedes andere. */
export const reittier = (stall: Stall): Reitstall => (h) => {
  const { aufTier, umTier, davor, lampen: _lampen, ...t } = stall(h);
  return { ...t, leuchten: (l, los) => {
    aufTier?.(l);
    if (umTier) hinterReiter(l, (q) => umTier(q, los));
    davor?.(l);
  } };
};

const TIERTEILE = new Set<Teil>(['schweif', 'rumpf', 'pferdekopf', 'hinterbeinFern', 'vorderbeinFern', 'hinterbein', 'vorderbein', 'maehne']);
/** Gehört das Teil zum Tier? Sonst ist es der König mit dem Sattelzeug. */
export const amTier = (t: Teil) => TIERTEILE.has(t);
/** Körperteil an der Blattstelle `i`. */
export const teilAuf = (b: Farbblatt, i: number): Teil | null => (b.teile[i] ? TEILE[b.teile[i] - 1] : null);

type Kasten = [x0: number, y0: number, x1: number, y1: number];
/** Legt das Strichfeld eines Pferdeteils (Kasten aus king/strokes) auf den Kasten des Teils dieses Tiers. */
export const feld = (m: Abb, [a, b, c, d]: Kasten, [e, f, g, h]: Kasten): Abb => (x, y) => m(e + ((x - a) / (c - a)) * (g - e), f + ((y - b) / (d - b)) * (h - f));
/** Kästen des Pferds aus king/strokes. */
export const PFERD = { rumpf: [215, 195, 965, 725], kopf: [880, 130, 1085, 445], schweif: [40, 430, 290, 900], decke: [450, 380, 735, 665] } satisfies Record<string, Kasten>;

/** Gebiss des Pferds in Ruhelage: Dort laufen die Zügel hin, hier an den Ring des Halfters. */
const GEBISS = [1006, 408];
/** Haltung für die Zügel: Ziel ist der Ring am Nasenriemen. */
export const zuegelAn = (h: Haltung, ring: [number, number]): Haltung => ({ ...h, K: (x, y) => [ring[0] + x - GEBISS[0], ring[1] + y - GEBISS[1]] });
