// Gemeinsames der drei Gesten aus dem Sattel (Zauber, Hieb, Schild): Ablauf über der Haltung `stand`, Höhepunkt bei Phase 0,4.
import { glatt } from '../../core';
import type { Zusatz } from './body';
import { zwischen, type Abb, type P2 } from './chain';
import type { Szene } from './frames';
import { bahn, type Bahn } from './keys';

export interface Geste {
  /** Bildzahl so, dass ein Bild genau auf Phase 0,4 fällt (Vielfaches von 5). */
  frames: number; sekunden: number;
  szene: (p: number) => Szene;
  /** Merkpunkte in Einheiten. */
  punkte: (p: number) => Record<string, P2>;
}

/** Handbahn in Maßen des Oberkörpers; am Anfang und Ende geht sie ohne Sprung in die Zügelhand über. */
export const handbahn = (k: Bahn, p: number): Zusatz['hand'] => (h: P2, T: Abb): P2 => zwischen(h, T(...bahn(k, p)), glatt(0, 0.07, p) * (1 - glatt(0.92, 1, p)));
/** 1, solange die Zügel lose auf dem Hals liegen. */
export const zuegelLos = (p: number) => glatt(0.02, 0.09, p) * (1 - glatt(0.9, 0.98, p));
/** Blende: von `a` nach `b` hinein, von `c` nach `d` hinaus. */
export const blende = (p: number, a: number, b: number, c: number, d: number) => glatt(a, b, p) * (1 - glatt(c, d, p));
