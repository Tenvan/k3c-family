// Klang je aktiver Fertigkeit (`data/monarch.json`) und große Einzelklänge: Zeiten, Dauer, Lautheit. Ein Zauber beginnt mit dem
// Ereignis `skillCast`.
import { begrenze, type Stereo as Fertig } from '../dsp/core';
import { Zufall, db, type Stereo } from '../dsp/field';
import { momentan } from '../dsp/loudness';
import { decke } from '../nature/recipes';
import { ankunft, type Ankunft } from './arrival';
import { bossfall } from './fall';
import { auferstehung, goettlich, gruppenheilung, heilung } from './healer';
import { eiswall, feuerball, gewitter, meteor } from './mage';
import { eisenwall, gefecht, schildstoss, spott } from './tank';
import { rauch, stich } from './thief';

export interface Zauber {
  /** der Zauber verlässt die Hand, er trifft (Sekunden): wie `rust/crates/k3c-game/src/art/spelltime.rs` */ zeit: [number, number];
  dauer: number;
  /** lautester Moment (400 ms) in LUFS */ laut: number;
  bau: (z: Zufall, loose: number, hit: number, dauer: number) => Stereo;
}

/** Alle gleich laut; Meteor und Gewitter dürfen mehr. */
const LAUT = -18, KRAFT = -15.5;
/** Höchste Spitze in dB vor dem Kodieren. */
const SPITZE = -3;

const zauber = (zeit: [number, number], dauer: number, bau: Zauber['bau'], laut = LAUT): Zauber => ({ zeit, dauer, laut, bau });

export const ZAUBER: Record<string, Zauber> = {
  fireball: zauber([0.3, 0.62], 1.9, feuerball), meteor: zauber([0.35, 1.35], 3, meteor, KRAFT),
  iceWall: zauber([0.3, 0.45], 1.9, eiswall), lightningStorm: zauber([0.3, 0.6], 3, gewitter, KRAFT),
  taunt: zauber([0.3, 0.35], 1.6, spott), shieldBash: zauber([0.18, 0.22], 0.9, schildstoss),
  ironWall: zauber([0.25, 0.25], 1.9, eisenwall), lastStand: zauber([0.25, 0.25], 2.7, gefecht),
  heal: zauber([0.25, 0.25], 2, heilung), groupHeal: zauber([0.3, 0.35], 2.6, gruppenheilung),
  divineShield: zauber([0.25, 0.25], 2.4, goettlich), resurrection: zauber([0.3, 0.35], 3, auferstehung),
  backstab: zauber([0.18, 0.22], 0.6, stich), smokeBomb: zauber([0.25, 0.25], 1.6, rauch),
};

/** Ankunft auf einer Ebene: höchstens 3 dB über deren Klangteppich, so lang wie die Blende. */
const ANKUNFT = -24;
const da = (wohin: Ankunft, slot: string): Ereignis => ({ ...zauber([0, 0.2], 1.4, ankunft(wohin), ANKUNFT), slot });

export interface Ereignis extends Zauber { /** Slot in data/sounds.json */ slot: string }

/** Einzelklänge zu Ereignissen; `zeit[1]` ist der Aufschlag. */
export const EREIGNISSE: Record<string, Ereignis> = {
  'boss-fall': { ...zauber([0, 0.5], 3, bossfall, KRAFT), slot: 'sfx:bossFallen' },
  'ankunft-hoehle': da('hoehle', 'sfx:arrived:cave'), 'ankunft-mine': da('mine', 'sfx:arrived:mine'), 'ankunft-eisen': da('eisen', 'sfx:arrived:ironhold'),
  'ankunft-kristall': da('kristall', 'sfx:arrived:crystal'), 'ankunft-oben': da('oben', 'sfx:arrived'),
};

/** Dateiname einer Fertigkeit: `iceWall` → `zauber-ice-wall`. */
export const zauberDatei = (id: string): string => `zauber-${id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Rechnet den Klang einer Fertigkeit oder eines Ereignisses: auf Lautheit gebracht, Spitzen begrenzt. */
export function baueZauber(id: string): Fertig {
  const q = ZAUBER[id] ?? EREIGNISSE[id];
  if (!q) throw new Error(`unbekannter Klang ${id}`);
  return pegle(q.bau(new Zufall(`zauber-${id}/1`), ...q.zeit, q.dauer), q.laut);
}

/** Bringt den lautesten Moment auf `laut` (LUFS) und begrenzt die Spitzen; auch für die kurzen Signale (`cues/`). */
export function pegle(s: Stereo, laut: number): Fertig {
  for (let k = 0; k < 5; k++) {
    const g = db(laut - momentan(s));
    for (const x of [s.l, s.r]) for (let i = 0; i < x.length; i++) x[i] *= g;
    decke(s, db(SPITZE - 7), db(SPITZE));
  }
  const aus = { l: Float32Array.from(s.l), r: Float32Array.from(s.r) };
  begrenze(aus, db(SPITZE));
  return aus;
}
