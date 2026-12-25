// Aufbau aller Welten für die Seite „Welten“ (B-1402): Inseln, Ebenen, abweichende Werte und getauschte Bilder, jeweils
// mit festem Code und Fundstelle. Den Inhalt einer Ebene liefert erst level.ts.

import { at, facts, text, type Fact } from './facts';
import { BIOMES, DEPTH_NAMES, depthPicture, list, name, readData, record, worldIds, type Json } from './gamedata';
import { picture, type Picture } from './pictures';
import { assign } from './places';
import { specialsOf, type Special } from './specials';
import type { Paths } from './store';

export interface Stage {
  code: string;
  depth: number;
  title: string;
  chunks: number;
  size: string;
  boss?: string;
  endBoss?: string;
  /** tiefste Ebene: nur der Sieg über ihren Endboss zählt für die Insel (B-1419) */
  goal: boolean;
  facts: Fact[];
}

/** Was auf allen Inseln für eine Ebene gilt. */
export interface Depth {
  title: string;
  file: string;
  /** leer im Wald: dort gilt das Bild der Welt */
  layers: Picture[];
  facts: Fact[];
}

export interface Island {
  code: string;
  id: string;
  title: string;
  leg: number;
  picture?: Picture;
  story: Fact[];
  stages: Stage[];
}

export interface World {
  code: string;
  id: string;
  title: string;
  water: string;
  file: string;
  layers: Picture[];
  card?: Picture;
  facts: Fact[];
  story: Fact[];
  specials: (Special & { code: string })[];
  islands: Island[];
  error?: string;
}

const LAYERS = ['hinten', 'mitte', 'vorn'];
export const layersOf = (paths: Paths, piece: string): Picture[] =>
  LAYERS.map((state) => picture(paths, piece, state)).filter((p): p is Picture => p !== undefined);

/** Schlüssel aller Orte einer Welt, Welt vor Insel vor Ebene; danach die Besonderheiten. */
function keysOf(id: string, file: Json, special: string[]): string[] {
  const islands = list(file.islands).flatMap((island) => {
    const key = `${id}/${String(island.id)}`;
    return [key, ...depthsOf(island).map((depth) => `${key}/${depth}`)];
  });
  return [id, ...islands, ...special];
}

const depthsOf = (island: Json): number[] => (Array.isArray(island.depths) ? island.depths.map(Number) : []);

/** Geschichte in lesbaren Zeilen; die Wörterliste und die Flaschenpost gehören nicht dazu. */
function storyOf(value: unknown): Fact[] {
  const names: Record<string, string> = { start: 'Beginn', arrival: 'Ankunft', boss: 'Vor dem Endboss', done: 'Nach dem Sieg', end: 'Ende' };
  return Object.entries(record(value)).filter(([key]) => key in names)
    .map(([key, lines]) => ({ label: names[key], value: Array.isArray(lines) ? lines.join(' ') : String(lines), path: key }));
}

interface Shared {
  paths: Paths;
  codes: Map<string, string>;
  sizes: Json[];
  bosses: Json;
  islandPictures: Json;
}

const bossName = (bosses: unknown, depth: number): string | undefined => {
  const boss = list(bosses).find((b) => b.depth === depth);
  return boss ? name(boss.name, String(boss.id)) : undefined;
};

function stageOf(s: Shared, world: string, island: Json, depth: number): Stage {
  const own = Number(at(island.chunkCounts, String(depth)) ?? 0);
  const scaling = record(island.depthScaling);
  const power = (key: string): string => text('', Math.round(Number(scaling[key] ?? 1) ** depth * 100) / 100) ?? '';
  const strength = { label: 'Stärke der Gegner', value: `Leben × ${power('hp')}, Schaden × ${power('damage')}, Tempo × ${power('speed')}`, path: 'depthScaling' };
  return {
    code: s.codes.get(`${world}/${String(island.id)}/${depth}`) ?? '',
    depth,
    title: DEPTH_NAMES[depth] ?? `Ebene ${depth}`,
    chunks: own,
    size: name(s.sizes.find((size) => size.chunkCount === own)?.name, 'nach Biom'),
    boss: bossName(s.bosses.bosses, depth),
    endBoss: bossName(s.bosses.endBosses, depth),
    goal: depth === Math.max(...depthsOf(island)),
    facts: [strength, ...facts(record(at(island.nature, String(depth))), [], `nature.${depth}`)],
  };
}

function islandOf(s: Shared, world: string, island: Json, index: number): Island {
  const piece = at(s.islandPictures, `${world}.${String(island.id)}`);
  return {
    code: s.codes.get(`${world}/${String(island.id)}`) ?? '',
    id: String(island.id),
    title: name(island.name, String(island.id)),
    leg: Number(island.etappe ?? index + 1),
    picture: typeof piece === 'string' ? picture(s.paths, `seekarte/insel-${piece}`) : undefined,
    story: storyOf(island.story),
    stages: depthsOf(island).map((depth) => stageOf(s, world, island, depth)),
  };
}

function worldOf(paths: Paths, id: string, shared: Omit<Shared, 'codes'>): World {
  const file = `data/worlds/${id}.json`;
  const empty = { id, file, title: id, water: '', layers: [], facts: [], story: [], specials: [], islands: [] };
  try {
    const data = readData(paths, `worlds/${id}`);
    const own = specialsOf(paths, id, data);
    const codes = assign(paths, 'W', keysOf(id, data, own.map((o) => o.key)));
    const s = { ...shared, codes };
    return {
      code: codes.get(id) ?? '',
      id,
      title: name(data.name, id),
      water: name(data.gewaesser, ''),
      file,
      layers: layersOf(paths, `weltbilder/${id}`),
      card: picture(paths, `weltbilder/${id}-karte`),
      facts: facts(data, ['id', 'name', 'gewaesser', 'story', 'skins', 'overrides', 'islands']),
      story: storyOf(data.story),
      specials: own.map(({ key, ...rest }) => ({ ...rest, code: codes.get(key) ?? '' })),
      islands: list(data.islands).map((island, i) => islandOf(s, id, island, i)),
    };
  } catch (e) {
    return { ...empty, code: assign(paths, 'W', [id]).get(id) ?? '', error: e instanceof Error ? e.message : String(e) };
  }
}

/** Alle Welten aus `data/worlds/`; eine fehlerhafte Datei meldet sich an ihrer Stelle, die übrigen erscheinen. */
export function worlds(paths: Paths): { worlds: World[]; depths: Depth[] } {
  const shared = {
    paths,
    sizes: list(readData(paths, 'island-sizes').sizes),
    bosses: readData(paths, 'bosses'),
    islandPictures: record(readData(paths, 'painted-scenes/sea-chart').islands),
  };
  const depths = BIOMES.map((id, depth) => ({
    title: DEPTH_NAMES[depth],
    file: `data/biomes/${id}.json`,
    layers: depth === 0 ? [] : layersOf(paths, depthPicture(depth, '')),
    facts: facts(readData(paths, `biomes/${id}`), ['id', 'name', 'depth', 'palette']),
  }));
  return { worlds: worldIds(paths).map((id) => worldOf(paths, id, shared)), depths };
}
