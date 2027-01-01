// Plätze des Abschnitts „Gebäude“ (B-1573): alle Bauten aus data/buildings.json in fester Folge, dahinter Schiff, Hafen und
// Haus des Einsiedlers, zuletzt die besonderen Bauten der Welt.

import { deepKinds, leafOf } from './buildings';
import { BIOMES, list, name, readData, record, type Json } from './gamedata';
import { picture, type Picture } from './pictures';
import type { Slot } from './slots';
import type { Ground } from './slotworlds';

const PAPER = 'gebaeude-paper';
/** Namen, unter denen Bilder sonst noch laufen: eigene Türme und Häuser einzelner Welten. */
const ALSO: Record<string, string[]> = { turm: ['pagode'], farm: ['rundhaus'], lager: ['lagerhaus'], hintergrundmauer: ['mauer-hinten'] };
/** Die Gründung zeigt das Bild der Burg. */
const HIDDEN = new Set(['foundation']);

/** Eigenes Bild dieser Welt: ihr Ordner, sonst ein getauschtes Bild. */
function drawn({ paths, world, file, depth }: Ground, leaf: string): Picture | undefined {
  if (world === 'standard') return depth === 0 ? picture(paths, `${PAPER}/${leaf}`) : undefined;
  const skin = record(file.skins)[`${PAPER}/${leaf}`];
  return picture(paths, `gebaeude-${world}/${leaf}`) ?? (typeof skin === 'string' ? picture(paths, skin) : undefined);
}

function slotOf(g: Ground, id: string, title: string, leaf: string, building?: string): Slot {
  const own = drawn(g, leaf);
  return {
    id, title, names: [leaf, ...(ALSO[leaf] ?? [])], ...(own ? { art: [[own]] } : {}),
    ...(g.key === 'standard' ? {} : { from: `standard/gebaeude/${id}` }), ...(building ? { detail: { building } } : {}),
  };
}

/** Bauten mit eigenem Platz in einer Welt, in der Folge, in der sie frei werden. */
function wonders(file: Json): [id: string, own: Json][] {
  const level = (own: Json): number => Number(record(own.hubSite).hubLevel ?? 0);
  return Object.entries(record(record(file.overrides).buildings)).map(([id, own]): [string, Json] => [id, record(own)])
    .filter(([, own]) => 'hubSite' in own).sort(([, a], [, b]) => level(a) - level(b));
}

function wonderSlots(g: Ground, usual: Json): Slot[] {
  const own = wonders(g.file);
  const most = Math.max(0, ...[...g.all.values()].map((file) => wonders(file).length));
  return Array.from({ length: most }, (_, i): Slot => {
    const id = `besonders-${i + 1}`;
    if (!own[i]) return { id, title: 'Besonderer Bau', names: [], absent: true };
    const [building, values] = own[i];
    const title = name(values.name ?? record(usual[building]).name, building);
    const leaf = leafOf(g.paths, building, title);
    const image = picture(g.paths, `${PAPER}/${leaf}`);
    return { id, title, hint: 'besonderer Bau', names: [leaf], ...(image ? { art: [[image]] } : {}), detail: { building } };
  });
}

const HERMITS: Record<string, [title: string, leaf: string]> = { dojo: ['Dojo', 'dojo'], shrine: ['Schrein', 'schrein'] };

/** Das Haus, das der Einsiedler der Welt baut. */
function hermitSlot({ paths, world, file }: Ground): Slot {
  const wanted = record(file.features).hermit;
  const hermit = list(readData(paths, 'hermits').hermits).find((entry) => entry.id === wanted);
  const [title, leaf] = HERMITS[String(hermit?.building)] ?? ['Haus des Einsiedlers', 'einsiedlerhaus'];
  const image = picture(paths, `gebaeude-${world}/${leaf}`) ?? picture(paths, `${PAPER}/${leaf}`);
  return { id: 'einsiedler', title, ...(hermit ? { hint: 'Haus des Einsiedlers' } : {}), names: [leaf], absent: !hermit, ...(hermit && image ? { art: [[image]] } : {}) };
}

/** „Burg/Thron“ heißt hier Burg. */
const titleOf = (usual: Json, id: string): string => name(record(usual[id]).name, id).split('/')[0];

function topSlots(g: Ground, usual: Json, ids: string[]): Slot[] {
  const houses = ids.filter((id) => id !== 'stairsUp').flatMap((id) => {
    const title = titleOf(usual, id);
    const slot = slotOf(g, id, title, leafOf(g.paths, id, title), id);
    return id === 'wall' ? [slot, slotOf(g, 'wallBack', 'Hintergrundmauer', 'hintergrundmauer')] : [slot];
  });
  return [
    ...houses, slotOf(g, 'ship', 'Schiff', 'schiff'), { ...slotOf(g, 'harbor', 'Hafen und Lagerplatz', 'hafen'), names: ['lagerplatz', 'lagerhafen', 'hafen'] },
    hermitSlot(g), ...wonderSlots(g, usual),
  ];
}

/** Bauten der Tiefe sehen aus wie oben; nur die Treppen sind je Ebene eigene. */
function deepSlots(g: Ground, usual: Json, ids: string[]): Slot[] {
  const kinds = deepKinds(g.paths);
  return ids.filter((id) => kinds.has(id)).map((id) => {
    const title = titleOf(usual, id);
    const leaf = leafOf(g.paths, id, title);
    const slot = slotOf(g, id, title, leaf, id);
    if (!id.startsWith('stairs')) return slot;
    const { from: _, ...own } = slot;
    const image = picture(g.paths, `${PAPER}/${leaf}-${BIOMES[g.depth]}`) ?? (g.depth === 1 || id === 'stairsUp' ? picture(g.paths, `${PAPER}/${leaf}`) : undefined);
    return { ...own, absent: !kinds.get(id)?.includes(g.depth), ...(image ? { art: [[image]] } : {}) };
  });
}

export function buildingSlots(g: Ground): Slot[] {
  const usual = readData(g.paths, 'buildings');
  const special = new Set([...g.all.values()].flatMap((file) => wonders(file).map(([id]) => id)));
  const ids = Object.keys(usual).filter((id) => !HIDDEN.has(id) && !special.has(id));
  return g.depth === 0 ? topSlots(g, usual, ids) : deepSlots(g, usual, ids);
}
