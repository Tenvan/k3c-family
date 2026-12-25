// Entwürfe Schimmel, Einhorn und Pegasus: Die Schwingen sitzen fest hinter dem Bein des Königs und schlagen gemeinsam.
import { describe, expect, it } from 'vitest';
import type { P2 } from '../king/chain';
import { haltung } from '../king/pose';
import { ANSATZ, FERN_SPAETER, sitz } from './pegasus';

const TIEFE = 420;
/** Höhe der Flügelspitze über dem Rücken, je größer, desto weiter oben. */
const spitze = (phase: number, spaeter: number) => {
  const h = haltung('trab', phase), ort: P2 = [ANSATZ[0] - TIEFE, ANSATZ[1]];
  return h.R(...ort)[1] - sitz(h, spaeter)(...ort)[1];
};

describe('Pegasus', () => {
  it('beide Schwingen bleiben am Ansatz am Körper', () => {
    for (const gang of ['stand', 'trab'] as const) for (let i = 0; i < 16; i++) {
      const h = haltung(gang, i / 16), [x, y] = h.R(...ANSATZ);
      for (const spaeter of [0, FERN_SPAETER]) expect(Math.hypot(sitz(h, spaeter)(...ANSATZ)[0] - x, sitz(h, spaeter)(...ANSATZ)[1] - y), `${gang} ${i}`).toBeLessThan(0.01);
    }
  });

  it('nahe und ferne Schwinge schlagen im selben Takt, nie gegeneinander', () => {
    const nah = Array.from({ length: 32 }, (_v, i) => spitze(i / 32, 0)), fern = nah.map((_v, i) => spitze(i / 32, FERN_SPAETER));
    const weite = Math.max(...nah) - Math.min(...nah);
    expect(weite).toBeGreaterThan(30);
    expect(Math.max(...nah.map((a, i) => Math.abs(a - fern[i])))).toBeLessThan(0.25 * weite);
  });
});
