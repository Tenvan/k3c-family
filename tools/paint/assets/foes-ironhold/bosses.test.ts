// Bosse des Eisenstollens: Bewegungen beim Namen, Grafikspeicher unter der Grenze, am Blattrand reißt nichts ab.
import { describe, expect, it } from 'vitest';
import type { Bewegung, Bild } from '../../core';
import { packe } from '../../core/pack';
import { bosse } from './bosses';

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}

const namen = (id: string) => Object.entries(bosse.find((b) => b.id === id)?.bewegungen ?? {}).map(([n, b]) => [n, b.frames]);

describe('Bosse des Eisenstollens', () => {
  it('Bewegungen und Bildzahl nach Vertrag; nur der Golem wandert', () => {
    expect(namen('bosse/lava-golem')).toEqual([['idle', 12], ['lauf', 14], ['angriff', 14], ['ruf', 12], ['death', 14]]);
    expect(namen('bosse/schmelz-titan')).toEqual([['idle', 12], ['angriff', 14], ['ruf', 14], ['death', 14]]);
    expect(bosse[0].bewegungen.lauf.weg).toBeGreaterThan(1);
  });

  it('Der Schlag trifft auf Bild 6 weit vor dem Fußpunkt', () => {
    const [golem, titan] = bosse.map((b) => b.bewegungen.angriff.punkte?.(6, 14) ?? {});
    expect(golem.hand[0]).toBeGreaterThan(4.4);
    expect(golem.hand[0]).toBeGreaterThan(golem.maul[0] + 0.5);
    expect(titan.hammer[0]).toBeGreaterThan(5);
  });

  it('Im Lauf bleibt die vordere Faust des Golems über dem Boden', () => {
    const { frames, punkte } = bosse[0].bewegungen.lauf;
    for (let i = 0; i < frames; i++) expect(punkte?.(i, frames).faust[1]).toBeLessThan(-0.85);
  });

  // Der Ausfallschritt des Golems füllt sein Blatt bis an den Rand; mehr als ein Bild zu malen dauert für einen Test zu lange
  it('Faustschlag des Golems: Rand leer, Blatt unter 16 MiB', () => {
    const { bewegungen, masstab } = bosse[0], b: Bewegung = bewegungen.angriff, e = b.male(6, b.frames), { frameW, frameH, bilder } = packe([e], masstab ?? 1), spalten = Math.min(b.frames, Math.floor(4096 / frameW));
    expect(Object.keys(bilder)).toHaveLength(3);
    expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 1)).toBeLessThanOrEqual(0.03);
    expect((frameW * spalten * frameH * Math.ceil(b.frames / spalten) * 4 * 3 * 4) / 3 / 2 ** 20).toBeLessThan(16);
  }, 20_000);
});
