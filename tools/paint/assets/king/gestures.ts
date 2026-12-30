// Die drei Gesten des Königs; Namen wie im Spiel (actors/gestures.rs).
import { schildheben } from './block';
import { zauber } from './cast';
import type { Geste } from './gesture';
import { hieb } from './swing';

export const GESTEN: Record<string, Geste> = { zauber, hieb, schild: schildheben };
