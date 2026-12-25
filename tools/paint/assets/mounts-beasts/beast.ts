// Entwurf eines Reittiers: Tier und König auf einem Malblatt, dazu die Abbildungen für die haftenden Striche und das Leuchten. Reihenfolge wie in mounts-worlds/mount.ts.
// Noch keine Gruppe des Malwerkzeugs (kein index.ts): Bewegungsblätter kommen erst nach Ralfs Wahl.
import { zufall, type Bild, type RGB } from '../../core';
import type { Gang } from '../king/body';
import type { Abb } from '../king/chain';
import { umhang } from '../king/cloak';
import { kopf, krone } from '../king/head';
import { beinAbb, haarAbb, haltung, type Haltung } from '../king/pose';
import { bein, kragen, rock, zuegel, zuegelarm } from '../king/rider';
import { TEILE, type Ausschnitt, type Teil } from '../king/sheet';
import { Farbblatt } from '../mounts-worlds/tintSheet';

/** Leuchtendes auf dem fertigen Bild; `imBild` rechnet Einheiten in Bildpunkte um, `mass` = Bildpunkte je Einheit. */
export interface Leuchten { farbe: Bild; glut: Bild; imBild: Abb; mass: number; /** Körperteil unter einem Bildpunkt, `null` = frei. */ teil: (u: number, v: number) => Teil | null }
/** Lampe am Tier in Einheiten: beleuchtet Tier, König und Boden. */
export interface Lampe { x: number; y: number; r: number; k: number; farbe: RGB }
export interface Bestie {
  male: (b: Farbblatt) => void;
  abb: Partial<Record<Teil, Abb>>;
  zuegel: Haltung;
  /** Leuchtendes nur auf dem Tier (Risse, Augen), um das Tier herum, aber nicht vor dem König (Feuermähne), und vor allem (Atem, Funken). */
  aufTier?: (l: Leuchten) => void; umTier?: (l: Leuchten) => void; davor?: (l: Leuchten) => void;
  lampen?: Lampe[];
}
export type Stall = (h: Haltung) => Bestie;

export interface Entwurf { blatt: Farbblatt; abb: Partial<Record<Teil, Abb>>; tier: Bestie; h: Haltung }
export function entwurf(stall: Stall, gang: Gang, phase: number, aus: Ausschnitt): Entwurf {
  const h = haltung(gang, phase), t = stall(h), b = new Farbblatt(aus), r = zufall(11);
  t.male(b);
  umhang(b, h);
  bein(b, h);
  rock(b, h);
  zuegel(b, t.zuegel, 0);
  zuegelarm(b, h);
  kragen(b, h, r);
  kopf(b, h, r);
  krone(b, h);
  return { blatt: b, tier: t, h, abb: { ...t.abb, umhang: h.U, bein: beinAbb(h), rock: h.Q, brust: h.T, arm: h.arm.stelle, kopf: haarAbb(h), krone: h.TK } };
}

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
