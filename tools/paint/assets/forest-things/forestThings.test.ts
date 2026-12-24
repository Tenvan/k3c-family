// Wächter der Dinge im Wald: Namen wie im Papierschnitt, nur die Bewegung `idle`, und die Gruppe bleibt winzig.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stuecke } from './index';

const WURZEL = resolve(import.meta.dirname, '../../../..'), manifest = (id: string) => resolve(WURZEL, 'public/grafik/gemalt', id, 'manifest.json');
/** Grenze in MiB: Das Waldpaket ist fast voll. */
const GRENZE = 0.5;

describe('gemalte Dinge im Wald', () => {
  it('malt das Gatter unter dem Namen, den das Spiel sucht', () => {
    expect(stuecke.map((s) => [s.id, Object.keys(s.bewegungen)])).toEqual([['objekte/gatter', ['idle']]]);
  });

  it.skipIf(!stuecke.every((s) => existsSync(manifest(s.id))))(`bleibt unter ${GRENZE} MiB Grafikspeicher`, () => {
    const mib = stuecke.map((s) => {
      const a = (JSON.parse(readFileSync(manifest(s.id), 'utf8')) as { animationen: { idle: { frameW: number; frameH: number; normalen?: string; glut?: string } } }).animationen.idle;
      return (a.frameW * a.frameH * (1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0)) * 4 * 21) / 16 / 2 ** 20;
    });
    expect(mib.reduce((a, b) => a + b, 0)).toBeLessThan(GRENZE);
  });
});
