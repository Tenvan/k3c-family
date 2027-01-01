// Löst einen Code von Ralf auf (B-1402/AC-03): was gemeint ist und in welcher Datei es steht.

import { label } from './facts';
import { DEPTH_NAMES, list, name, readData, record, worldIds, type Json } from './gamedata';
import { PLACE_CODE, keyOf } from './places';
import { allPages } from './pages';
import { read, type Paths } from './store';

export interface Found {
  code: string;
  title: string;
  file: string;
}

export function worldTitle(paths: Paths, id: string): { data: Json; title: string } {
  try {
    const data = readData(paths, `worlds/${id}`);
    return { data, title: name(data.name, id) };
  } catch {
    return { data: {}, title: `${id} (Datei fehlerhaft)` };
  }
}

/** Platz der Vorschau, der kein Stück hat, nur ein gemaltes Bild des Spiels (B-1573). */
function slotPlace(paths: Paths, key: string): Omit<Found, 'code'> {
  const [, pageKey, sectionId, id] = key.split('/');
  const page = allPages(paths).find((own) => own.key === pageKey);
  const section = page?.sections.find((own) => own.id === sectionId);
  const slot = section?.slots.find((own) => own.id === id);
  if (!slot) return { title: `${key.slice('kachel/'.length)} (entfallen)`, file: 'tools/preview/slots.ts' };
  const [folder, leaf] = (slot.art?.[0][0].url ?? '').replace(/^\/bild\//, '').split('/');
  return { title: `${page?.title}, ${section?.title}: ${slot.title}`, file: leaf ? `public/grafik/gemalt/${folder}/${leaf}/` : 'public/grafik/gemalt/' };
}

function worldPlace(paths: Paths, key: string, slot: string | undefined): Omit<Found, 'code'> {
  if (key.startsWith('kachel/')) return slotPlace(paths, key);
  const [world, second, ...rest] = key.split('/');
  const { data, title } = worldTitle(paths, world);
  const file = `data/worlds/${world}.json`;
  if (!second) return { title, file };
  if (second === 'overrides') return { title: `${title}: ${rest.join('/')}`, file };
  if (second === 'reittier') return { title: `${title}: Reittier`, file };
  if (second === 'licht') return { title: `${title}: anderes Licht, ${label(rest[0])}`, file: `public/grafik/gemalt/objekte/licht-${rest[0]}-${world}/` };
  if (second === 'skins') return { title: `${title}: anderes Aussehen für ${rest.join('/')}`, file };
  const islands = list(data.islands);
  const index = islands.findIndex((island) => island.id === second);
  const island = index < 0 ? `${second} (entfallen)` : `Insel ${index + 1}, ${name(islands[index].name, second)}`;
  const depth = rest[0] === undefined ? '' : `, ${DEPTH_NAMES[Number(rest[0])] ?? `Ebene ${rest[0]}`}`;
  return { title: `${title}, ${island}${depth}${slot ? `, Platz ${Number(slot)}` : ''}`, file };
}

/** Gebäude und seine Datei; eines, das es nur in einer Welt gibt, steht dort. Eine halb gespeicherte Datei kostet nur den Namen. */
function buildingOf(paths: Paths, id: string): { data?: Json; file: string } {
  const sources = [{ file: 'buildings', from: (json: Json) => json }, ...worldIds(paths).map((world) => ({
    file: `worlds/${world}`, from: (json: Json) => record(record(json.overrides).buildings),
  }))];
  for (const { file, from } of sources) {
    try {
      const data = from(readData(paths, file))[id];
      if (data) return { data: record(data), file: `data/${file}.json` };
    } catch {
      // nächste Datei
    }
  }
  return { file: 'data/buildings.json' };
}

function buildingPlace(paths: Paths, key: string): Omit<Found, 'code'> {
  const [kind, id, step] = key.split('/');
  if (kind === 'hubstufe') return { title: `Hub-Stufe ${id}`, file: 'data/hub.json' };
  const own = buildingOf(paths, id);
  const title = name(own.data?.name, label(id));
  if (kind === 'platz') return { title: `Bauplatz ${title}`, file: 'data/hub.json' };
  return { title: step ? `${title}, Ausbaustufe ${step}` : title, file: own.file };
}

export function lookup(paths: Paths, code: string): Found | undefined {
  const place = PLACE_CODE.exec(code);
  if (place) {
    const key = keyOf(paths, place[1]);
    if (key === undefined) return undefined;
    return { code, ...(code.startsWith('W') ? worldPlace(paths, key, place[2]) : buildingPlace(paths, key)) };
  }
  const piece = read(paths).codes.pieces.find((p) => p.code === code);
  if (!piece) return undefined;
  return { code, title: piece.group ? `${piece.group}: ${piece.title}` : piece.title, file: `.preview/media/${code}/` };
}
