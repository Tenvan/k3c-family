// Gebäude und Bauplätze für die Seite „Gebäude“ (B-1403), gelesen aus data/buildings.json und data/hub.json. Jedes
// Gebäude, jede Ausbaustufe, jeder Platz und jede Hub-Stufe hat einen festen Code. Welten können ein Gebäude anders malen
// oder ein eigenes haben (B-1414).

import { at, facts, isObject, label, price, text, type Fact } from './facts';
import { BIOMES, DEPTH_NAMES, depthPicture, list, name, readData, record, worldIds, type Json } from './gamedata';
import { picture, type Picture } from './pictures';
import { assign } from './places';
import { slug } from './slots';
import { pieceName } from './specials';
import type { Paths } from './store';
import { layersOf } from './worlds';

export interface Step {
  code: string;
  nr: number;
  picture?: Picture;
  facts: Fact[];
}

/** Gleiches Gebäude, anderes Bild. */
export interface Look {
  world: string;
  title: string;
  picture?: Picture;
}

export interface Building {
  code: string;
  id: string;
  title: string;
  effect: string;
  steps: Step[];
  /** `usual` steht neben einem Wert, der in dieser Welt abweicht */
  facts: (Fact & { usual?: string })[];
  differs: { world: string; label: string; value: string; usual?: string }[];
  /** `same` überall gleich, `look` hier anders gemalt, `only` gibt es nur in einer Welt */
  kind: 'same' | 'look' | 'only';
  /** Kennungen und Namen der Welten, wenn es das Gebäude nur dort gibt */
  homes: string[];
  world?: string;
  /** Welten mit eigenem Bild; mit gewählter Welt nur deren eigenes */
  looks: Look[];
  file: string;
}

export interface Site {
  code: string;
  building: string;
  title: string;
  offset: number;
  /** ab welcher Hub-Stufe, je Ebene von oben nach unten */
  hubLevels: number[];
  /** Ebenen, auf denen der Platz gilt */
  depths: number[];
  file: string;
}

export interface HubLevel {
  code: string;
  nr: number;
  facts: Fact[];
}

/** Legt abweichende Werte über die üblichen, Feld für Feld. */
function merged(usual: Json, own: Json): Json {
  return Object.entries(own).reduce<Json>((sum, [key, value]) =>
    ({ ...sum, [key]: isObject(value) && isObject(sum[key]) ? merged(sum[key], value) : value }), usual);
}

export interface Settlement {
  buildings: Building[];
  sites: Site[];
  levels: HubLevel[];
  depths: { title: string; layers: Picture[] }[];
  width: number;
  rules: Fact[];
}

/** Gemaltes Blatt je Gebäude (wie `rust/crates/k3c-game/src/props/buildings.rs`). */
const PICTURES: Record<string, string> = {
  castle: 'burg', wall: 'mauer', tower: 'turm', workshop: 'werkstatt', bowyer: 'bogner', storage: 'lager', nursery: 'farm', barracks: 'kaserne',
  stairsUp: 'treppe-hoch', stairsDown: 'treppe-runter', tavern: 'taverne', healer: 'heilplatz', smithy: 'schmiede', armory: 'ruestkammer',
};

/** Blattname eines Gebäudes; besondere Bauten der Welten heißen wie im Spiel. */
export function leafOf(paths: Paths, id: string, title: string): string {
  const leaf = PICTURES[id];
  if (leaf) return leaf;
  const plain = slug(title);
  return [plain, plain.replaceAll('-', '')].find((name) => picture(paths, `gebaeude-paper/${name}`)) ?? plain;
}

/** Bauten der Tiefe und die Ebenen, auf denen sie stehen. */
export function deepKinds(paths: Paths): Map<string, number[]> {
  const deep = allSites(readData(paths, 'hub')).map((site): [string, number[]] => [String(site.kind), depthsOf(site).filter((depth) => depth > 0)]);
  return new Map(deep.filter(([, depths]) => depths.length > 0));
}

/** Zweck eines Gebäudes, dieselben Sätze wie auf der Tafel im Spiel (`data/building-texts.json`). */
const purposeOf = (texts: Json, id: string): string => String(record(record(texts[id]).purpose).de ?? '');

const stepState = (nr: number): string => (nr === 1 ? 'stand' : `stand.s${nr}`);

function keysOf(buildings: Json, hub: Json): string[] {
  const own = Object.entries(buildings).flatMap(([id, value]) => [
    `gebaeude/${id}`, ...stepsOf(id, record(value), hub).map((_, i) => `gebaeude/${id}/${i + 1}`),
  ]);
  const sites = allSites(hub).map((site) => `platz/${String(site.kind)}`);
  return [...own, ...sites, ...list(hub.levels).map((_, i) => `hubstufe/${i + 1}`)];
}

/** Ausbaustufen: eigene Liste, bei der Burg die Hub-Stufen, sonst eine einzige. */
function stepsOf(id: string, building: Json, hub: Json): Json[] {
  if (id === 'castle') return list(hub.levels);
  const levels = list(building.levels);
  return levels.length > 0 ? levels : [Object.fromEntries(['cost', 'hp', 'buildSeconds'].filter((key) => key in building).map((key) => [key, building[key]]))];
}

/** Felder, die schon bei der ersten Stufe stehen; ein abweichender Grundwert bleibt am Gebäude sichtbar. */
const shownIn = (step: Json, building: Json): string[] => Object.keys(step).filter((key) => JSON.stringify(step[key]) === JSON.stringify(building[key]));

const allSites = (hub: Json): Json[] => {
  const place = record(hub.sitePlacement);
  const fixed: Json[] = [{ kind: 'castle', offsetUnits: 0, hubLevel: 1 }];
  if (place.zone1WallUnits) fixed.push({ kind: 'wall', offsetUnits: place.zone1WallUnits, hubLevel: 1 });
  if (place.zone1TowerUnits) fixed.push({ kind: 'tower', offsetUnits: place.zone1TowerUnits, hubLevel: 1 });
  return [...fixed, ...list(hub.sites), ...list(hub.islandSites)];
};

function depthsOf(site: Json): number[] {
  const all = BIOMES.map((_, depth) => depth);
  if (site.topOnly) return [0];
  return all.filter((depth) => depth >= Number(site.fromDepth ?? 0) && !(site.needsDeeper && depth === all.length - 1));
}

/** An der Oberfläche kann ein Platz früher frei sein (B-1385). */
const hubLevelsOf = (site: Json): number[] => BIOMES.map((_, depth) => Number((depth === 0 && site.topHubLevel) || (site.hubLevel ?? 1)));

/** Schritte einer Hub-Stufe in Worten statt als Tabelle. */
function hubFacts(level: Json): Fact[] {
  const steps = list(level.steps);
  if (steps.length === 0) return [{ label: 'Ausbau', value: 'von Anfang an da', path: 'steps' }];
  return steps.map((step, i) => {
    const gate = isObject(step.gate) ? `, dafür müssen ${price(step.gate)} im Vorrat liegen` : '';
    return { label: `Schritt ${i + 1}`, value: `${price(record(step.cost))}, ${text('buildSeconds', step.buildSeconds)}${gate}`, path: `steps.${i}` };
  });
}

/** Nennt neben einem abweichenden Wert den üblichen. */
function withUsual(usual: Json, own: Fact[]): (Fact & { usual?: string })[] {
  const values = new Map(facts(usual).map((fact) => [fact.path, fact.value]));
  return own.map((fact) => {
    const value = values.get(fact.path);
    return value === undefined || value === fact.value ? fact : { ...fact, usual: value };
  });
}

/** Dateien der Welten nach Kennung, einmal je Anfrage gelesen. */
type Worlds = Map<string, Json>;

function differences(worlds: Worlds, id: string, building: Json): Building['differs'] {
  return [...worlds].flatMap(([world, file]) => {
    const own = record(record(record(file.overrides).buildings)[id]);
    return facts(own).map((fact) => ({
      world: name(file.name, world), label: fact.label, value: fact.value, usual: text(fact.path.split('.').at(-1) ?? '', at(building, fact.path)),
    }));
  });
}

/** Daten einer Welt; eine fehlerhafte Datei meldet die Seite „Welten“, hier gilt dann das Übliche. */
function worldData(paths: Paths, world: string): Json {
  try {
    return readData(paths, `worlds/${world}`);
  } catch {
    return {};
  }
}

const pieceOf = (id: string): string => `gebaeude-paper/${PICTURES[id] ?? id}`;

/** Welten, die dieses Gebäude mit einem eigenen Bild zeigen. */
function looksOf(paths: Paths, id: string, worlds: Worlds): Look[] {
  return [...worlds].flatMap(([world, file]) => {
    const skin = record(file.skins)[pieceOf(id)];
    return typeof skin === 'string' ? [{ world: name(file.name, world), title: pieceName(skin), picture: picture(paths, skin) }] : [];
  });
}

/** Gebäude, die nur in den Dateien der Welten stehen. Haben mehrere Welten dasselbe, gelten die Werte der gewählten, sonst die der ersten. */
function exclusives(usual: Json, all: Worlds, chosen: string): Map<string, { homes: string[]; from: string; value: unknown }> {
  const found = new Map<string, { homes: string[]; from: string; value: unknown }>();
  for (const [world, file] of all) {
    for (const [id, value] of Object.entries(record(record(file.overrides).buildings))) {
      if (id in usual) continue;
      const before = found.get(id);
      found.set(id, { homes: [...(before?.homes ?? []), world], ...(before && world !== chosen ? { from: before.from, value: before.value } : { from: world, value }) });
    }
  }
  return found;
}

/** Die Siedlung mit den Bildern und Werten einer Welt; die Standard-Welt zeigt auch, was es nur in den anderen gibt. */
export function settlement(paths: Paths, world = 'standard'): Settlement {
  const all: Worlds = new Map(worldIds(paths).map((id) => [id, worldData(paths, id)]));
  const own = all.get(world) ?? {};
  const skins = record(own.skins);
  const overrides = record(own.overrides);
  const usual = readData(paths, 'buildings');
  const worlds: Worlds = world === 'standard' ? all : new Map([[world, own]]);
  const only = exclusives(usual, all, world);
  const data = merged(usual, { ...Object.fromEntries([...only].map(([id, entry]) => [id, entry.value])), ...record(overrides.buildings) });
  const hub = merged(readData(paths, 'hub'), record(overrides.hub));
  const codes = assign(paths, 'G', keysOf(data, hub));
  const code = (key: string): string => codes.get(key) ?? '';
  const texts = record(readData(paths, 'building-texts').buildings);
  const buildings = Object.entries(data).map(([id, value]) => {
    const building = record(value);
    const plain = pieceOf(id);
    // besondere Bauten heißen auf der Platte nach ihrem Namen
    const leafed = `gebaeude-paper/${leafOf(paths, id, name(building.name, id))}`;
    const skin = String(skins[plain] ?? plain);
    const steps = stepsOf(id, building, hub);
    // Häuser im Stil der Welt liegen in ihrem Ordner, zum Beispiel `gebaeude-nil/burg`
    const dress = `gebaeude-${world}/${PICTURES[id] ?? id}`;
    const home = only.get(id);
    const looks = looksOf(paths, id, worlds);
    const kind: Building['kind'] = home ? 'only' : world !== 'standard' && looks.length > 0 ? 'look' : 'same';
    return {
      kind,
      looks,
      homes: home?.homes ?? [],
      world: home?.homes.map((id) => name(all.get(id)?.name, id)).join(' und '),
      file: home ? `data/worlds/${home.from}.json` : 'data/buildings.json',
      code: code(`gebaeude/${id}`),
      id,
      title: name(building.name, label(id)),
      effect: purposeOf(texts, id),
      steps: steps.map((step, i) => ({
        code: code(`gebaeude/${id}/${i + 1}`),
        nr: i + 1,
        picture: [dress, skin, leafed].map((piece) => picture(paths, piece, stepState(i + 1))).find(Boolean),
        facts: id === 'castle' ? hubFacts(step) : facts(step),
      })),
      facts: withUsual(record(usual[id]), facts(building, ['name', 'levels', ...(id === 'castle' ? [] : shownIn(steps[0], building))])),
      differs: home ? [] : differences(all, id, building),
    };
  });
  return {
    buildings,
    sites: allSites(hub).flatMap((site) => siteViews(site, code(`platz/${String(site.kind)}`), data)),
    levels: list(hub.levels).map((level, i) => ({ code: code(`hubstufe/${i + 1}`), nr: i + 1, facts: hubFacts(level) })),
    depths: BIOMES.map((_, depth) => ({ title: DEPTH_NAMES[depth], layers: layersOf(paths, depthPicture(depth, all.has(world) ? world : 'standard')) })),
    width: Number(readData(paths, 'biomes/forest').hubWidthUnits ?? 100),
    rules: facts(hub, ['levels', 'sites', 'islandSites']),
  };
}

/** Mauer und Turm stehen auf beiden Seiten der Burg. */
function siteViews(site: Json, code: string, buildings: Json): Site[] {
  const kind = String(site.kind);
  const view = {
    code, building: kind, title: name(record(buildings[kind]).name, label(kind)), hubLevels: hubLevelsOf(site), depths: depthsOf(site), file: 'data/hub.json',
  };
  const offset = Number(site.offsetUnits);
  return kind === 'wall' || kind === 'tower' ? [-offset, offset].map((o) => ({ ...view, offset: o })) : [{ ...view, offset }];
}
