import { describe, expect, it } from 'vitest';
import { COST_END, COST_START, costBlock } from './costs';

const rows = (data: unknown) => costBlock(JSON.stringify(data)).split('\n').slice(3, -1);
const hut = { name: 'Hütte', hp: 100, buildSeconds: 8, cost: { wood: 30, gold: 3 } };

describe('costBlock', () => {
  it('nennt Material, Gold, HP und Bauzeit in der Reihenfolge der Datei', () => {
    const castle = { name: 'Burg', hp: 1000, buildSeconds: 0, cost: {} };
    expect(rows({ hut, castle })).toEqual(['| Hütte | – | 30 Holz | 3 | 100 | 8 s |', '| Burg | – | – | – | 1000 | 0 s |']);
    const text = costBlock(JSON.stringify({ hut }));
    expect(text.startsWith(COST_START) && text.endsWith(COST_END)).toBe(true);
  });

  it('zeigt jede Stufe und fasst Gleiches zusammen', () => {
    const levels = [
      { cost: { wood: 20, gold: 2 }, hp: 300, buildSeconds: 6 },
      { cost: { stone: 30, gold: 3 }, hp: 600, buildSeconds: 6 },
    ];
    expect(rows({ wall: { ...hut, name: 'Mauer', levels } })).toEqual([
      '| Mauer | Stufe 1 bis 2 | 20 Holz / 30 Stein | 2 / 3 | 300 / 600 | 6 s |',
    ]);
  });

  it('lässt Tiefen ohne Bau weg', () => {
    const costByDepth = [{}, { wood: 100, gold: 10 }, { stone: 100, gold: 10 }];
    expect(rows({ stairsUp: { ...hut, name: 'Treppe hoch', costByDepth } })).toEqual([
      '| Treppe hoch | Tiefe 1 bis 2 | 100 Holz / 100 Stein | 10 | 100 | 8 s |',
    ]);
  });

  it('lehnt kaputte Daten ab', () => {
    expect(() => costBlock('{')).toThrow('buildings.json');
    expect(() => rows({ hut: { ...hut, cost: { mud: 3 } } })).toThrow('unbekannte Material mud');
    expect(() => rows({ hut: { ...hut, hp: 'viel' } })).toThrow('hut.hp');
    expect(() => rows({ hut: { ...hut, levels: {} } })).toThrow('hut.levels');
    expect(() => rows({ hut: { ...hut, levels: [hut], costByDepth: [{ wood: 1 }] } })).toThrow('levels und costByDepth');
  });

  it('ein besonderer Bau der Welt ohne Preis steht mit Strich da, ein vergessener Preis bleibt ein Fehler', () => {
    const { cost: _, ...free } = hut;
    expect(rows({ sphinx: { ...free, name: 'Sphinx', special: { nearUnits: 4 } } })).toEqual(['| Sphinx | – | – | – | 100 | 8 s |']);
    expect(() => rows({ hut: free })).toThrow('hut.cost ist kein Objekt');
  });
});
