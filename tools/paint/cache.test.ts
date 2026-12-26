// Schlüssel je Gruppe: nachgestellter Maler-Ordner unter .work/tmp, die echten Quellen bleiben unberührt.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { wegwerf } from './testbox';

const box = wegwerf('cache');
process.env.K3C_PAINT_OUT = path.join(box.wurzel, 'ziel');
let cache: typeof import('./cache');

const lege = (datei: string, text: string) => {
  const ziel = path.join(box.wurzel, datei);
  mkdirSync(path.dirname(ziel), { recursive: true });
  writeFileSync(ziel, text);
};
const alle = () => ['king', 'folk'].map((g) => cache.schluessel(g, box.wurzel));

beforeAll(async () => {
  cache = await import('./cache');
});
beforeEach(() => {
  for (const d of ['core/a.ts', 'make.ts', 'assets/shared/build/s.ts', 'assets/king/index.ts', 'assets/folk/index.ts']) lege(d, 'eins\n');
});
afterAll(() => {
  box.weg();
  delete process.env.K3C_PAINT_OUT;
});

describe('schluessel', () => {
  it('ändert sich bei geänderter Quelle nur für die eigene Gruppe', () => {
    const [king, folk] = alle();
    lege('assets/king/index.ts', 'zwei\n');
    expect(alle()[0]).not.toBe(king);
    expect(alle()[1]).toBe(folk);
  });

  it.each(['core/a.ts', 'make.ts', 'assets/shared/build/s.ts'])('%s gilt für alle Gruppen', (datei) => {
    const vorher = alle();
    lege(datei, 'zwei\n');
    alle().forEach((k, i) => expect(k).not.toBe(vorher[i]));
  });

  it('ändert sich mit importierten Dateien fremder Gruppen, nicht mit anderen (B-1416)', () => {
    lege('assets/mine/floor.ts', "import './edge';\n");
    lege('assets/mine/edge.ts', 'eins\n');
    lege('assets/mine/rest.ts', 'eins\n');
    lege('assets/king/index.ts', "import { x } from '../mine/floor';\n");
    const [king, folk] = alle();
    lege('assets/mine/rest.ts', 'zwei\n');
    expect(alle()).toEqual([king, folk]);
    lege('assets/mine/edge.ts', 'zwei\n');
    expect(alle()[0]).not.toBe(king);
    expect(alle()[1]).toBe(folk);
  });

  it('übersieht Tests, andere Dateien und Zeilenenden', () => {
    const vorher = alle();
    lege('assets/king/x.test.ts', 'zwei\n');
    lege('assets/king/notiz.md', 'zwei\n');
    lege('core/a.ts', 'eins\r\n');
    expect(alle()).toEqual(vorher);
  });
});

describe('lege und gemaltMit', () => {
  it('schreibt ins umgelenkte Ziel und liest den Schlüssel zurück', () => {
    expect(cache.ZIEL).toBe(process.env.K3C_PAINT_OUT);
    expect(cache.gemaltMit('g/x')).toBeUndefined();
    cache.lege('g/x', [['alt.png', 'a'], ['manifest.json', '{"schluessel":"abc"}']]);
    expect(cache.gemaltMit('g/x')).toBe('abc');
  });

  it('räumt nur Stücke weg, die kein Maler mehr kennt', () => {
    for (const id of ['g/bleibt', 'g/weg', 'g/halb.neu-7']) cache.lege(id, [['manifest.json', '{}']]);
    expect(cache.raeume(new Set(['g/bleibt', 'g/x']))).toEqual(['g/weg']);
    expect(cache.gemaltMit('g/bleibt')).toBeUndefined();
    expect(existsSync(path.join(cache.ZIEL, 'g/bleibt/manifest.json'))).toBe(true);
    expect(existsSync(path.join(cache.ZIEL, 'g/halb.neu-7'))).toBe(true);
  });
});
