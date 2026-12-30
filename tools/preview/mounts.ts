// Reittiere für die Seite „Reittiere“: jedes Tier aus data/paper.json mit Welt, Preis und Stärke aus data/mounts.json und
// data/monarch.json. Zu sehen ist das gemalte Bild des Spiels oder ein Entwurf, nie das alte Papierbild.

import { text, type Fact } from './facts';
import { list, name, readData, record, worldIds, type Json } from './gamedata';
import { worldTitle } from './lookup';
import { picture, type Picture } from './pictures';
import { read, type Paths } from './store';

/** Deutsche Namen der Tiere, die einzige Stelle; zugleich die Reihenfolge im Stall. */
export const MOUNT_NAMES: Record<string, string> = {
  pferd: 'Pferd', rappe: 'Rappe', schimmel: 'Schimmel', kamel: 'Kamel', hirsch: 'Hirsch', elefant: 'Elefant', wolf: 'Reitwolf', 'weisser-wolf': 'Weißer Wolf',
  einhorn: 'Einhorn', pegasus: 'Pegasus', hoellenhund: 'Höllenhund', albtraum: 'Albtraum',
};
export const mountName = (animal: string): string => MOUNT_NAMES[animal] ?? animal;

export interface Mount {
  /** Kennung des Tiers wie in data/paper.json, z. B. `weisser-wolf` */
  id: string;
  title: string;
  /** `here` gibt es in der gewählten Welt, `away` nur in anderen, `free` steht noch in keiner */
  kind: 'here' | 'away' | 'free';
  state: 'im Spiel' | 'Entwurf' | 'wird noch gemalt';
  /** Kennungen der Welten mit diesem Tier; beim Standard-Pferd leer, es ist überall dabei */
  homes: string[];
  /** Bild des Spiels, Schichten übereinander: König auf dem Tier, darüber die Krone */
  pictures: Picture[];
  /** Codes der Stücke zu diesem Tier: Entwurf, sein Film, Film aus dem Spiel */
  codes: string[];
  facts: Fact[];
}

/** Was ein Eintrag kann; Angaben ohne Wert gelten wie beim Standard-Pferd. */
interface Power {
  speed: number;
  gallop: number;
  stamina: number;
}

/** Tier zu einem Eintrag des Katalogs: `sprite` ist der Schlüssel in data/paper.json. */
export function animalOf(paths: Paths, entry: Json): string {
  const sprite = name(entry.sprite, String(entry.id));
  return name(record(readData(paths, 'paper').reittiere)[sprite], sprite);
}

const powerOf = (entry: Json, usual: Power): Power => ({
  speed: Number(entry.speedFactor ?? usual.speed), gallop: Number(entry.sprintFactor ?? usual.gallop), stamina: Number(entry.staminaMax ?? usual.stamina),
});

const number = (value: number): string => (Math.round(value * 10) / 10).toLocaleString('de-DE');
/** Wie viel mehr als üblich, in ganzen Prozent; 0 heißt gleich. */
const more = (own: number, usual: number): number => (usual > 0 ? Math.round((own / usual - 1) * 100) : 0);
const compared = (percent: number, up: string, down: string): string => `${Math.abs(percent)} % ${percent > 0 ? up : down}`;

/** Stärke im Vergleich zum Standard-Pferd. */
function strength(own: Power, usual: Power, drain: number): Fact[] {
  const speed = more(own.speed, usual.speed);
  // im Galopp wirkt beides: das Tempo des Tiers und sein eigener Zuschlag
  const gallop = more(own.speed * own.gallop, usual.speed * usual.gallop);
  const stamina = more(own.stamina, usual.stamina);
  return [
    ...(speed === 0 ? [] : [{ label: 'Tempo', value: `${compared(speed, 'schneller', 'langsamer')} in jeder Gangart`, path: 'speedFactor' }]),
    { label: 'Galopp', value: gallop === 0 ? 'so schnell wie das Pferd' : `${compared(gallop, 'schneller', 'langsamer')} als das Pferd`, path: 'sprintFactor' },
    ...lasting(own, drain).map((fact) => (stamina === 0 ? fact : { ...fact, value: `${fact.value}, ${compared(stamina, 'mehr', 'weniger')} als beim Pferd` })),
  ];
}

const lasting = (own: Power, drain: number): Fact[] =>
  (drain > 0 && own.stamina > 0 ? [{ label: 'Ausdauer', value: `reicht für ${number(own.stamina / drain)} Sekunden Galopp`, path: 'staminaMax' }] : []);

const PLACE = 'an einem Gatter im Wald, auf jeder Insel eines, abseits der Siedlung';
const placeOf = (depth?: string): string => (depth === undefined ? PLACE : `an einem Gatter in Tiefe ${depth}, abseits der Siedlung`);

interface Stall {
  paths: Paths;
  /** gewählte Welt */
  world: string;
  /** Tier, das jeder von Beginn an reitet */
  first: string;
  usual: Power;
  sprint: number;
  /** Verbrauch an Ausdauer je Sekunde Galopp */
  drain: number;
  /** Tier auf seine Einträge im Katalog; zwei Welten können dasselbe Tier mit eigenen Werten haben */
  catalog: Map<string, Json[]>;
  /** Welt auf Kennung im Katalog */
  worlds: [world: string, mount: string][];
  /** Kennung im Katalog auf die Tiefe, in der es in jeder Welt steht */
  depths: Map<string, string>;
  /** Name auf Code der sichtbaren Stücke */
  pieces: Map<string, string>;
}

/** Alle Einträge des Katalogs je Tier, in der Reihenfolge der Datei. */
function catalogOf(paths: Paths, entries: Json[]): Map<string, Json[]> {
  const catalog = new Map<string, Json[]>();
  for (const entry of entries) {
    const animal = animalOf(paths, entry);
    catalog.set(animal, [...(catalog.get(animal) ?? []), entry]);
  }
  return catalog;
}

/** Kennungen der Reittiere im Katalog, die eine Welt-Datei nennt (`features.mounts`, je Insel im Wechsel, B-1423). */
export const mountsIn = (world: Json): string[] => {
  const { mounts } = record(world.features);
  return Array.isArray(mounts) ? mounts.map(String) : [];
};

function stallOf(paths: Paths, world: string): Stall {
  const data = readData(paths, 'mounts');
  const monarch = readData(paths, 'monarch');
  const standard = record(monarch.mount);
  const stamina = record(data.stamina);
  const { codes, state } = read(paths);
  const depths = Object.entries(record(data.depthMounts)).map(([depth, id]): [string, string] => [String(id), depth]);
  return {
    paths,
    world,
    first: animalOf(paths, standard),
    usual: powerOf(standard, { speed: 1, gallop: 1, stamina: Number(stamina.max ?? 0) }),
    sprint: Number(monarch.sprintMultiplier ?? 1),
    drain: Number(stamina.drainPerSec ?? 0),
    catalog: catalogOf(paths, list(data.mounts)),
    worlds: worldIds(paths).flatMap((id) => [...mountsIn(worldTitle(paths, id).data), ...depths.map(([mount]) => mount)].map((mount): [string, string] => [id, mount])),
    depths: new Map(depths),
    pieces: new Map(codes.pieces.filter((p) => !p.shelved && state.versions[p.code]?.length).map((p) => [p.name, p.code])),
  };
}

/** Das Standard-Pferd ist der Maßstab für alle anderen. */
const usualFacts = (s: Stall): Fact[] => [
  { label: 'Welt', value: 'in jeder Welt, von Beginn an', path: 'mount' }, { label: 'Preis', value: 'kostet nichts', path: 'mount' },
  { label: 'Galopp', value: `${number(s.sprint * s.usual.gallop)}-mal so schnell wie sonst`, path: 'sprintMultiplier' }, ...lasting(s.usual, s.drain),
];

/** Werte eines Tiers: die der gewählten Welt, sonst die seiner ersten Welt, sonst der erste Eintrag. */
function entryOf(s: Stall, id: string, homes: string[]): Json | undefined {
  const entries = s.catalog.get(id) ?? [];
  const home = homes.includes(s.world) ? s.world : homes[0];
  const wanted = s.worlds.filter(([world]) => world === home).map(([, mount]) => mount);
  return entries.find((entry) => wanted.includes(String(entry.id))) ?? entries[0];
}

/** Wo ein Tier steht, was es kostet und was es kann; ohne Eintrag im Katalog ist all das noch offen. */
function factsOf(s: Stall, id: string, homes: string[]): Fact[] {
  if (id === s.first) return usualFacts(s);
  const entry = entryOf(s, id, homes);
  if (!entry) return [];
  const where = [{ label: 'Welt', value: s.depths.has(String(entry.id)) ? 'in jeder Welt' : homes.map((home) => worldTitle(s.paths, home).title).join(' und '), path: 'features.mounts' }, { label: 'Steht', value: placeOf(s.depths.get(String(entry.id))), path: 'mountGate' }];
  return [
    ...(homes.length > 0 ? where : []),
    ...(entry.price === undefined ? [] : [{ label: 'Preis', value: `${text('', entry.price)} Gold, jeder Spieler kauft seines`, path: 'price' }]),
    ...strength(powerOf(entry, s.usual), s.usual, s.drain),
  ];
}

/** Der König auf dem Tier, sonst das Tier allein. */
function painted(paths: Paths, id: string, rider: string): Picture[] {
  const body = picture(paths, rider, 'stand');
  return (body ? [body, picture(paths, rider, 'stand+krone')] : [picture(paths, `reittiere/${id}`)]).filter((p) => p !== undefined);
}

function kindOf(s: Stall, id: string, homes: string[]): Mount['kind'] {
  if (id === s.first || homes.includes(s.world)) return 'here';
  return homes.length > 0 ? 'away' : 'free';
}

function mountOf(s: Stall, id: string): Mount {
  const usual = id === s.first;
  const homes = s.worlds.filter(([, mount]) => s.catalog.get(id)?.some((entry) => entry.id === mount)).map(([world]) => world);
  const kind = kindOf(s, id, homes);
  const pictures = painted(s.paths, id, usual ? 'figuren/monarch' : `figuren/monarch-${id}`);
  const draft = s.pieces.get(`entwurf-reittier-${id}`);
  const gait = s.pieces.get(`entwurf-reittier-${id}-gang`);
  const film = s.pieces.get(usual ? 'koenig-galopp' : `film-koenig-${id}`);
  const seen = pictures.length > 0;
  const state = seen && kind !== 'free' ? 'im Spiel' : (draft || gait || seen) ? 'Entwurf' : 'wird noch gemalt';
  return { id, title: mountName(id), kind, state, homes, pictures, codes: [draft, gait, film].filter((code) => code !== undefined), facts: factsOf(s, id, homes) };
}

const KINDS = ['here', 'away', 'free'];

/** Alle Tiere, die der gewählten Welt zuerst; das Pferd, das es überall gibt, steht hinter ihrem eigenen. */
export function stable(paths: Paths, world = 'standard'): { mounts: Mount[] } {
  const s = stallOf(paths, world);
  const drawn = Object.values(record(readData(paths, 'paper').reittiere)).map(String);
  const animals = [...new Set([s.first, ...s.catalog.keys(), ...drawn])];
  const order = Object.keys(MOUNT_NAMES);
  const rank = ({ id, kind }: Mount): number => {
    if (id === s.first) return 99;
    return KINDS.indexOf(kind) * 100 + (order.includes(id) ? order.indexOf(id) : 98);
  };
  return { mounts: animals.map((id) => mountOf(s, id)).sort((a, b) => rank(a) - rank(b)) };
}
