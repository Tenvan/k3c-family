// Grasen (B-1526): Der Kopf sinkt einmal und bleibt unten; jede Gangart kennt die Hand, in der das Banner steckt (B-1543).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flanke } from '../landscape/foreground';
import { GRASEN, SENKEN, grasen } from './graze';
import { stuecke } from './index';

describe('Grasen', () => {
  const tief = (i: number) => grasen(i / GRASEN.frames).h.tief ?? 0;

  it('senkt den Hals in den ersten Bildern und hebt ihn in der Schleife nicht', () => {
    for (let i = 1; i <= SENKEN; i++) expect(tief(i)).toBeGreaterThan(tief(i - 1));
    for (let i = SENKEN; i < GRASEN.frames; i++) expect(tief(i)).toBe(1);
  });

  it('das Spiel zählt dieselben Bilder als Senken', () => {
    const rust = readFileSync('rust/crates/k3c-game/src/actors/graze.rs', 'utf8');
    expect(Number(/LOWERING: i64 = (\d+)/.exec(rust)?.[1])).toBe(SENKEN);
  });

  it('in Stand, Gangarten und beim Grasen ist die Hand benannt, und sie liegt über dem Sattel', () => {
    const b = stuecke[0].bewegungen;
    for (const n of ['stand', 'schritt', 'trab', 'galopp', 'grasen']) for (let i = 0; i < b[n].frames; i++) {
      const [x, y] = b[n].punkte?.(i, b[n].frames).hand ?? [NaN, NaN];
      expect(Math.abs(x), `${n} ${i}`).toBeLessThan(1.5);
      expect(y, `${n} ${i}`).toBeLessThan(-1.5);
    }
  });
});

it('Schilf ganz vorn läuft zu beiden Seiten flach aus (B-1444)', () => {
  expect(flanke(0)).toBe(1);
  expect(flanke(1)).toBeLessThan(0.3);
  expect(flanke(-1)).toBe(flanke(1));
});
