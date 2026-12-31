// Tracht: was der Reiter trägt. Haltung, Tier und Gesten sind bei allen Monarchen gleich; jede Welt kleidet König und Königin anders (assets/monarchs/).
// Was eine Tracht nicht nennt, ist wie beim König des Königswalds.
import { hex, type RGB } from '../../core';
import type { Abb, P2 } from './chain';
import { HANDSCHUH, LEDER, STIEFEL, TUCH, type Stoff } from './measures';
import type { Haltung } from './pose';
import type { Figurenblatt } from './sheet';

/** Farbe einer Fläche; mit `stoff` nimmt sie die Farbe des Spielers an (mask.ts). */
export interface Tuch { f: RGB | ((x: number, y: number) => RGB); stoff?: Stoff }
/** Punkt am Arm: Lage in der Ruhehaltung, dazu 0 = Oberarm, 1 = Unterarm. */
export type AmArm = (x: number, y: number, k: number) => P2;

export interface Aermel {
  oben: Tuch; unten: Tuch; stulpe: RGB; glanz: number;
  /** Faktor auf die Dicke des Arms. */
  dick: number;
  /** Vor dem Unterarm gemalt, also hinter ihm: weite Ärmel; `m` hängt am Unterarm. */
  vorArm?: (b: Figurenblatt, m: Abb, a: number) => void;
  /** Über dem fertigen Arm: Reifen, Platten, Bemalung. */
  zier?: (b: Figurenblatt, m: AmArm, a: number) => void;
}
export interface Beinkleid { hose: RGB; schaft: RGB; schuh: RGB; stulpe: RGB }

export interface Tracht {
  kopf?: (b: Figurenblatt, h: Haltung, r: () => number) => void;
  krone?: (b: Figurenblatt, h: Haltung) => void;
  kragen?: (b: Figurenblatt, h: Haltung, r: () => number) => void;
  /** Kragen über der gehobenen Schulter; `heb` 0..1 = wie weit der Arm ihn anhebt. */
  schulter?: (b: Figurenblatt, h: Haltung, a: number, heb: number) => void;
  tuch?: Tuch; beinkleid?: Partial<Beinkleid>; aermel?: Partial<Aermel>; hand?: RGB;
  rock?: (b: Figurenblatt, h: Haltung) => void;
  bein?: (b: Figurenblatt, h: Haltung) => void;
  umhang?: { muster?: (b: Figurenblatt, h: Haltung) => void; saum?: (b: Figurenblatt, h: Haltung) => void };
  /** Schwert in Maßen entlang und quer zur Klinge ab der Hand; `lang` = sichtbare Länge, `frei` 0..1 = Anteil außerhalb der Scheide. */
  klinge?: (b: Figurenblatt, m: Abb, lang: number, frei: number, win: number) => void;
  /** Zeichen auf dem Schild, Mitte bei 0, 0. */
  wappen?: (b: Figurenblatt, m: Abb) => void;
}

export const tuch = (b: Figurenblatt): Tuch => b.tracht.tuch ?? { stoff: 'rock', f: TUCH };
export const beinkleid = (b: Figurenblatt): Beinkleid => ({ hose: hex('#6b5a48'), schaft: STIEFEL, schuh: STIEFEL, stulpe: hex('#7a5136'), ...b.tracht.beinkleid });
export const aermel = (b: Figurenblatt): Aermel => ({ oben: tuch(b), unten: tuch(b), stulpe: LEDER, glanz: 0, dick: 1, ...b.tracht.aermel });
export const hand = (b: Figurenblatt): RGB => b.tracht.hand ?? HANDSCHUH;
