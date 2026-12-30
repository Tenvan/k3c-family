// Grasen (B-1526): Das stehende Tier streckt den Hals zum Boden, rupft und kaut; der Reiter lässt die Zügel lang. Die ersten Bilder senken den Kopf, der Rest
// läuft in der Schleife (das Spiel kennt die Zahl als `LOWERING`).
import type { Zusatz } from './body';
import { frac } from './chain';
import type { Szene } from './frames';
import { TAU } from './measures';
import { haltung } from './pose';

/** Bilder, in denen der Kopf sinkt, und Bilder der Schleife. */
export const SENKEN = 3;
export const SCHLEIFE = 10;
/** So tief ist der Hals beim Senken; der Schwung liegt in der Mitte. */
const HINAB = [0.22, 0.72, 0.95];
export const GRASEN = { frames: SENKEN + SCHLEIFE, fps: 4.5 };

/** Haltung im Bild `i`: Der Hals reicht hinab, der Rumpf neigt sich mit; beim Rupfen zuckt der Kopf zurück, dazwischen wandert er ein Stück. */
export function grasen(p: number): Szene {
  const i = Math.round(p * GRASEN.frames), q = (i - SENKEN) / SCHLEIFE, tief = HINAB[i] ?? 1, rupf = Math.max(0, Math.sin(TAU * (2 * q + 0.1))) ** 2, weit = Math.sin(TAU * q);
  const z: Zusatz = {
    koerper: () => ({ tief, hals: tief * 1.85 + (i < SENKEN ? 0 : 0.03 * weit - 0.05 * rupf), kopf: -1.2 * tief + (i < SENKEN ? 0 : 0.1 * rupf), neig: 0.045 * tief, dy: 9 * tief, nick: 0.05 * tief }),
    wind: 0, schweif: 0.25 * Math.max(0, weit), maehne: 0, ohr: [0.1 * weit, -0.12 * rupf], hand: (_h, T) => T(728, 338),
  };
  return { h: haltung('stand', frac(q), z) };
}
