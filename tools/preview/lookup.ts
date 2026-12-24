// Löst einen Code von Ralf auf (B-1402/AC-03): was gemeint ist und in welcher Datei es steht.

import { label } from './facts';
import { DEPTH_NAMES, list, name, readData, type Json } from './gamedata';
import { PLACE_CODE, keyOf } from './places';
import { read, type Paths } from './store';

export interface Found {
  code: string;
  title: string;
  file: string;
}

function worldTitle(paths: Paths, id: string): { data: Json; title: string } {
  try {
    const data = readData(paths, `worlds/${id}`);
    return { data, title: name(data.name, id) };
  } catch {
    return { data: {}, title: `${id} (Datei fehlerhaft)` };
  }
}

function worldPlace(paths: Paths, key: string, slot: string | undefined): Omit<Found, 'code'> {
  const [world, second, ...rest] = key.split('/');
  const { data, title } = worldTitle(paths, world);
  const file = `data/worlds/${world}.json`;
  if (!second) return { title, file };
  if (second === 'overrides') return { title: `${title}: ${rest.join('/')}`, file };
  if (second === 'reittier') return { title: `${title}: Reittier`, file: 'data/mounts.json' };
  if (second === 'licht') return { title: `${title}: anderes Licht, ${label(rest[0])}`, file: `public/grafik/gemalt/objekte/licht-${rest[0]}-${world}/` };
  if (second === 'skins') return { title: `${title}: anderes Aussehen für ${rest.join('/')}`, file };
  const islands = list(data.islands);
  const index = islands.findIndex((island) => island.id === second);
  const island = index < 0 ? `${second} (entfallen)` : `Insel ${index + 1}, ${name(islands[index].name, second)}`;
  const depth = rest[0] === undefined ? '' : `, ${DEPTH_NAMES[Number(rest[0])] ?? `Ebene ${rest[0]}`}`;
  return { title: `${title}, ${island}${depth}${slot ? `, Platz ${Number(slot)}` : ''}`, file };
}

/** Eine gerade halb gespeicherte Datei kostet nur den schönen Namen. */
function buildingOf(paths: Paths, id: string): Json | undefined {
  try {
    return readData(paths, 'buildings')[id] as Json | undefined;
  } catch {
    return undefined;
  }
}

function buildingPlace(paths: Paths, key: string): Omit<Found, 'code'> {
  const [kind, id, step] = key.split('/');
  if (kind === 'hubstufe') return { title: `Hub-Stufe ${id}`, file: 'data/hub.json' };
  const own = buildingOf(paths, id);
  const title = name(own?.name, label(id));
  if (kind === 'platz') return { title: `Bauplatz ${title}`, file: 'data/hub.json' };
  return { title: step ? `${title}, Ausbaustufe ${step}` : title, file: 'data/buildings.json' };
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
