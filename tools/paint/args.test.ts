// Falsche Angaben enden mit einer Meldung, bevor gemalt oder aufgeräumt wird.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { lies } from './args';
import { wegwerf } from './testbox';

const GRUPPEN = ['things', 'foes-cave'], STUECKE = new Set(['objekte/fass', 'gegner/skelett']);
const box = wegwerf('args');
afterAll(() => box.weg());

describe('args', () => {
  it('nimmt Gruppen, Stücke und --alles an', () => {
    expect(lies([], GRUPPEN, STUECKE)).toEqual({ wahl: [], alles: false });
    expect(lies(['things', '--alles', 'gegner/skelett'], GRUPPEN, STUECKE)).toEqual({ wahl: ['things', 'gegner/skelett'], alles: true });
  });

  it('lehnt unbekannte Schalter, Gruppen und Stücke ab', () => {
    expect(() => lies(['--hilfe'], GRUPPEN, STUECKE)).toThrow(/Nichts gemalt: unbekannter Schalter --hilfe/);
    expect(() => lies(['-h', 'things'], GRUPPEN, STUECKE)).toThrow(/Schalter -h/);
    expect(() => lies(['thing'], GRUPPEN, STUECKE)).toThrow(/„thing“.*things, foes-cave/);
    expect(() => lies(['things', 'objekte/fas'], GRUPPEN, STUECKE)).toThrow(/„objekte\/fas“/);
  });

  it('main.ts bricht damit ab, ohne den Zielordner anzufassen', () => {
    const ziel = path.join(box.wurzel, 'ziel');
    const r = spawnSync('bun', [path.join(import.meta.dirname, 'main.ts'), '--gibt-es-nicht'], { encoding: 'utf8', env: { ...process.env, K3C_PAINT_OUT: ziel } });
    expect(r.status, r.stderr).toBe(1);
    expect(r.stderr).toContain('💥 Nichts gemalt: unbekannter Schalter --gibt-es-nicht');
    expect(r.stdout).toBe('');
    expect(existsSync(ziel)).toBe(false);
  }, 60_000);
});
