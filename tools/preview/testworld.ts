// Nur für Tests: kleine Spieldaten mit zwei Welten, zwei Gebäuden und einem gemalten Bild.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Box } from './testbox';

export function put(b: Box, file: string, value: unknown): void {
  const target = path.join(b.root, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value));
}

export const island = (id: string, depths = [0, 1]) => ({ id, name: `Insel ${id}`, depths, chunkCounts: { 0: 16, 1: 24 }, depthScaling: { hp: 2 }, story: { arrival: ['Land', 'in Sicht'] } });

export function fillData(b: Box): void {
  put(b, 'data/worlds/standard.json', { id: 'standard', name: 'Standard', gewaesser: 'Rhein', islands: [island('a'), island('b')] });
  put(b, 'data/worlds/nil.json', {
    id: 'nil', name: 'Nil', islands: [island('n', [0])], skins: { 'gegner/wolf': 'gegner/skorpion' },
    overrides: { economy: { recruitCamp: { perDay: 2 } }, buildings: { wall: { hp: 400 } } },
  });
  put(b, 'data/economy.json', { recruitCamp: { perDay: 3 } });
  put(b, 'data/bosses.json', { bosses: [{ id: 'x', name: 'Troll', depth: 0 }], endBosses: [{ id: 'z', name: 'Häuptling', depth: 0 }, { id: 'y', name: 'Koloss', depth: 1 }] });
  put(b, 'data/island-sizes.json', { sizes: [{ chunkCount: 16, name: 'klein' }] });
  put(b, 'data/hub.json', {
    levels: [{ steps: [] }, { steps: [{ cost: { wood: 20, gold: 4 }, buildSeconds: 5 }] }],
    sites: [{ kind: 'workshop', offsetUnits: -16, hubLevel: 1, topOnly: true }], sitePlacement: { zone1WallUnits: 44 },
  });
  put(b, 'data/buildings.json', {
    wall: { name: 'Mauer', hp: 300, levels: [{ cost: { wood: 20 }, hp: 300 }, { cost: { stone: 30 }, hp: 600 }] },
    workshop: { name: 'Werkstatt', cost: { wood: 10 }, buildSeconds: 4, tief: { geheim: 7 } },
  });
  put(b, 'public/grafik/gemalt/objekte/portal/manifest.json', { animationen: { stand: { datei: 'stand.png', rahmen: [-32, -64, 64, 64], frames: 3, spalten: 2 } } });
  b.image('public/grafik/gemalt/objekte/portal/stand.png');
}

/** Antwort des Generators mit einer Siedlung aus zwei Abschnitten. */
export const LEVEL = {
  widthUnits: 250,
  chunks: ['portal', 'hub', 'hub', 'forest', 'exit'].map((kind, i) => ({ index: i, kind, startUnits: i * 50 })),
  entities: [{ kind: 'portal', x: 20 }, { kind: 'castle', x: 100 }, { kind: 'tree', x: 160 }, { kind: 'tree', x: 170 }, { kind: 'lair', x: 205 }, { kind: 'exit', x: 230 }],
  planned: [{ slot: 1, kind: 'forest' }],
  warnings: [],
};
