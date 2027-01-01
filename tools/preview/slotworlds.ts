// Plätze der Welten und Tiefen (B-1573), gelesen aus data/: Alle Welten haben dieselben Plätze in derselben Reihenfolge,
// alle Tiefen ebenso. Eine neue Welt, ein neues Gebäude oder ein neuer Gegner erscheint ohne Änderung hier.

import { BIOMES, DEPTH_NAMES, depthPicture, list, name, readData, record, worldIds, type Json } from './gamedata';
import { animalOf, mountName, mountsIn } from './mounts';
import { picture, type Picture } from './pictures';
import { buildingSlots } from './slotbuildings';
import { slug, type Page, type Section, type Slot } from './slots';
import type { Paths } from './store';

/** Die Standard-Welt heißt für Ralf Königswald. */
const WORLD_TITLES: Record<string, string> = { standard: 'Königswald' };
export const worldName = (id: string, file: Json): string => WORLD_TITLES[id] ?? name(file.name, id);
export const depthKey = (depth: number): string => slug(DEPTH_NAMES[depth]);

/** Ein Ort: eine Welt an der Oberfläche oder eine Tiefe, die in jeder Welt gleich aussieht. */
export interface Ground {
  paths: Paths;
  key: string;
  /** Kennung der Welt; in den Tiefen `standard` */
  world: string;
  depth: number;
  file: Json;
  /** Dateien aller Welten */
  all: Map<string, Json>;
}

const usual = (g: Ground): boolean => g.key === 'standard';
/** Leerer Platz, der so lange aussieht wie im Königswald. */
const shared = (g: Ground, section: string, id: string): Pick<Slot, 'from'> => (usual(g) ? {} : { from: `standard/${section}/${id}` });
export const art = (...parts: (Picture | undefined)[][]): Pick<Slot, 'art'> => {
  const painted = parts.map((layers) => layers.filter((p): p is Picture => p !== undefined)).filter((layers) => layers.length > 0);
  return painted.length > 0 ? { art: painted } : {};
};

/** Ab dem Eisenstollen reicht kein Tageslicht hinab: Morgen, Abend und Nacht sehen dort gleich aus. */
const DAYLESS = 3;

function overview(g: Ground): Slot[] {
  const top = g.depth === 0;
  const dark = g.depth >= DAYLESS ? { absent: true } : {};
  return [
    { id: 'zielbild', title: 'Zielbild', names: ['zielbild', 'ebene'] },
    { id: 'morgen', title: 'Am Morgen', names: ['morgen'], ...dark },
    { id: 'tag', title: dark.absent ? 'Burg' : 'Am Tag', names: ['tag'] },
    { id: 'abend', title: 'Am Abend', names: ['abend'], ...dark },
    { id: 'nacht', title: 'In der Nacht', names: ['nacht'], ...dark },
    { id: 'zu-zweit', title: 'Zu zweit', names: ['zu-zweit', 'zwei', 'zwei-spieler', 'zuzweit'] },
    { id: 'ritt', title: 'Ausritt', names: ['ritt'] },
    { id: 'siedlung', title: top ? 'Siedlung' : 'Lager', names: top ? ['siedlung', 'dorf'] : ['lager', 'siedlung'] },
    { id: 'weltbild', title: 'Gemälde', names: ['weltbild'] },
    { id: 'ladebild', title: 'Ladebild', names: ['ladebild'] },
    ...(top ? [] : [{ id: 'kampf', title: 'Kampf', names: ['kampf'] }]),
    ...(top ? [{ id: 'seekarte', title: 'Seekarte', names: ['seekarte'] }, { id: 'intro', title: 'Intro', hint: 'vor einem neuen Spiel', names: ['intro'] }] : []),
  ];
}

const PAINTED = ['forest', 'cave', 'mine', 'ironhold', 'crystal'];
const REGIONS: Record<string, string> = {
  huegelland: 'Hügelland', hochoefen: 'Hochöfen', kalteswerk: 'Kaltes Werk', raederwerk: 'Räderwerk', salz: 'Salzkammer', halle: 'Große Halle', see: 'Unterirdischer See',
};
const capital = (id: string): string => id.charAt(0).toUpperCase() + id.slice(1);

/** So viele Gegenden hat eine Ebene höchstens; wer weniger hat, lässt den letzten Platz leer. */
const MOST_REGIONS = 4;

/** Gegenden und Wahrzeichen einer Ebene (B-1393, B-1394), gelesen aus ihrer gemalten Tabelle. */
function regions(g: Ground): Slot[] {
  const table = fileIn(g.paths, `painted/${g.depth > 0 || usual(g) ? PAINTED[g.depth] : g.world}`);
  const own = list(table.regions).map((entry) => String(entry.name));
  return [
    ...Array.from({ length: Math.max(MOST_REGIONS, own.length) }, (_, i): Slot => {
      const id = own[i];
      return id ? { id: `gegend-${i + 1}`, title: REGIONS[id] ?? capital(id), hint: 'Gegend', names: [`gegend-${id}`] }
        : { id: `gegend-${i + 1}`, title: `${i + 1}. Gegend`, names: [], absent: true };
    }),
    { id: 'wahrzeichen-alle', title: 'Alle Wahrzeichen', hint: 'stehen am Weg', names: ['wahrzeichen'] },
  ];
}

const WEATHER: Record<string, string> = { taifun: 'Taifun', flut: 'Flut' };
const EVENTS: Record<string, [title: string, stem: string]> = { sandstorm: ['Sandsturm', 'sandsturm'], fog: ['Nebel', 'nebel'], raid: ['Überfall', 'ueberfall'] };

/** Wetter und Ereignis stehen in der Datei der Welt; ohne Eintrag gibt es sie dort nicht. */
function nature({ file }: Ground): Slot[] {
  const weather = name(record(file.features).weather, '');
  const event = Object.entries(record(record(record(file.overrides)['welt-events']).events)).find(([, own]) => Number(record(own).everyNights) > 0)?.[0];
  const [title, stem] = EVENTS[event ?? ''] ?? [event ?? 'Ereignis', event ?? 'ereignis'];
  return [
    { id: 'wetter', title: WEATHER[weather] ?? (weather || 'Wetter'), ...(weather ? { hint: 'Wetter' } : {}), names: weather ? [`bild-${weather}`, weather, `film-${weather}`] : [], absent: !weather },
    { id: 'ereignis', title, ...(event ? { hint: 'Ereignis' } : {}), names: [slug(stem)], absent: !event },
  ];
}

const LIGHTS = ['fackel', 'laterne', 'schale'];

function landscape(g: Ground): Slot[] {
  const { paths, world, file } = g;
  const skin = (piece: string): string | undefined => (usual(g) ? piece : name(record(file.skins)[piece], '') || undefined);
  const drawn = (piece: string | undefined, state?: string): Picture | undefined => (piece ? picture(paths, piece, state) : undefined);
  const [rock, gate] = [skin('objekte/felsen'), skin('objekte/portal')];
  return [
    { id: 'tag', title: 'Landschaft am Tag', names: ['landschaft-tag', 'landschaft-morgen', 'landschaft'] },
    { id: 'nacht', title: 'Landschaft bei Nacht', names: ['landschaft-nacht'] },
    { id: 'lichtung', title: 'Lichtung', names: ['landschaft-lichtung', 'lichtung'] },
    ...regions(g),
    { id: 'busch', title: 'Büsche und Beeren', names: ['busch'], ...shared(g, 'landschaft', 'busch') },
    { id: 'felsen', title: rock?.endsWith('obelisk') ? 'Obelisk' : 'Felsen', names: ['felsen', 'obelisk'], ...art([drawn(rock === 'objekte/felsen' ? 'objekte/felsen-gross' : rock)]), ...shared(g, 'landschaft', 'felsen') },
    { id: 'lichter', title: 'Lichter', names: ['lichter', 'licht'], ...art(...LIGHTS.map((light) => [picture(paths, `objekte/licht-${light}-${world}`)])), ...shared(g, 'landschaft', 'lichter') },
    { id: 'portal', title: gate?.endsWith('steinkreis') ? 'Steinkreis' : 'Portal', hint: 'hier kommen die Gegner', names: ['portal', 'steinkreis'], ...art([drawn(gate && `${gate}-wirbel`), drawn(gate)]), ...shared(g, 'landschaft', 'portal') },
    { id: 'bossplatz', title: 'Gebiet des Endbosses', names: ['bossplatz'], ...shared(g, 'landschaft', 'bossplatz') },
    ...nature(g),
  ];
}

/** Was eine Tiefe unverwechselbar macht, je Ebene von oben nach unten. */
const SIGHTS: [landmark: [string, string[]], place: [string, string[]]][] = [
  [['', []], ['', []]],
  [['Loch in der Decke', ['loch']], ['Abgrund', ['abgrund', 'felsbogen']]],
  [['Förderrad', ['foerderrad']], ['Stollen', ['stollen', 'gleise']]],
  [['Schmiede', ['schmiede', 'ofen']], ['Lava auf dem Weg', ['lava']]],
  [['Kristallherz', ['weg', 'herz']], ['Kristalltor', ['tor', 'grotte', 'geode']]],
];
const VEINS = ['', 'stein', 'kupfer', 'eisen', 'kristall'];

function underground(g: Ground): Slot[] {
  const [[landmark, marks], [place, stems]] = SIGHTS[g.depth] ?? SIGHTS[0];
  const vein = VEINS[g.depth];
  return [
    { id: 'wahrzeichen', title: landmark, names: marks },
    { id: 'ort', title: place, names: stems },
    ...regions(g),
    { id: 'fluss', title: 'Fluss', names: ['fluss'] },
    { id: 'rohstoff', title: 'Rohstoff', names: ['rohstoff', `rohstoff-${vein}`], ...art([picture(g.paths, `objekte/ader-${vein}`)]) },
    { id: 'portal', title: 'Portal', hint: 'hier kommen die Gegner', names: ['portal'], ...shared(g, 'landschaft', 'portal') },
    { id: 'bossplatz', title: 'Gebiet des Endbosses', names: ['bossplatz'] },
  ];
}

/** Kürzere Namen, unter denen Bilder der Gegner laufen. */
const ALSO: Record<string, string[]> = {
  gier: ['gierling'], 'goblin-bogenschuetze': ['schuetze', 'goblinschuetze'], 'roemischer-spaeher': ['spaeher'], 'wald-haeuptling': ['waldhaeuptling'], greed: ['gierling'],
};
const TITLES: Record<string, string> = { greed: 'Gierling', goblinArcher: 'Goblin-Bogenschütze' };

function enemySlot(g: Ground, id: string, enemy: Json, slotId = id): Slot {
  const piece = name(record(readData(g.paths, 'paper').gegner)[id], `gegner/${id}`);
  const own = usual(g) || g.depth > 0 ? piece : name(record(g.file.skins)[piece], '');
  const leaf = (own || piece).split('/').at(-1) ?? id;
  const plain = TITLES[id] ?? name(enemy.name, id);
  const title = name(record(record(record(g.file.overrides).enemies)[id]).name, plain);
  return {
    id: slotId, title, ...(title === plain ? {} : { hint: `statt ${plain}` }), names: [slug(title), leaf, ...(ALSO[leaf] ?? [])],
    ...art([own ? picture(g.paths, own) : undefined]), ...(g.depth === 0 && !usual(g) ? { from: `standard/gegner/${id}` } : {}),
  };
}

const ofDepth = (value: unknown, depth: number): Json[] => list(value).filter((entry) => entry.depth === depth);

function bossSlots(g: Ground): Slot[] {
  const bosses = readData(g.paths, 'bosses');
  return ([['bosses', 'miniboss', 'Miniboss'], ['endBosses', 'endboss', 'Endboss']] as const).flatMap(([kind, id, hint]) => ofDepth(bosses[kind], g.depth).slice(0, 1).map((boss) => {
    const leaf = slug(name(boss.name, String(boss.id)));
    return {
      id, title: name(boss.name, String(boss.id)), hint, names: [leaf, ...(ALSO[leaf] ?? [])],
      ...(g.depth > 0 || usual(g) ? art([picture(g.paths, `bosse/${leaf}`)]) : shared(g, 'gegner', id)),
    };
  }));
}

/** Eigene Wesen einer Welt, die erst in ihren Tiefen auftreten. */
function deepSlot(g: Ground, enemies: Json): Slot[] {
  if (g.depth > 0) return [];
  const own = Object.keys(record(record(g.file.overrides).enemies)).find((id) => Number(record(enemies[id]).depth) > 0);
  if (!own) return [{ id: 'tiefe', title: 'Eigenes Wesen der Tiefe', names: [], absent: true }];
  const enemy = record(enemies[own]);
  const depth = Number(enemy.depth);
  return [{ ...enemySlot(g, own, enemy, 'tiefe'), hint: `statt ${name(enemy.name, own)}, ${DEPTH_NAMES[depth]}`, from: `${depthKey(depth)}/gegner/${own}` }];
}

function enemySlots(g: Ground): Slot[] {
  const enemies = readData(g.paths, 'enemies');
  const here = Object.entries(enemies).filter(([, enemy]) => record(enemy).depth === g.depth);
  return [...here.map(([id, enemy]) => enemySlot(g, id, record(enemy))), ...bossSlots(g), ...deepSlot(g, enemies)];
}

/** König und Königin der Welt auf dem Tier samt Krone, sonst das Tier allein. */
function rider(g: Ground, animal: string, first: boolean): Pick<Slot, 'art'> {
  const mounted = ['monarch', 'monarchin'].map((who) => {
    const piece = first ? who : `${who}-${animal}`;
    const own = `figuren/${g.world}-${piece}`;
    const shown = picture(g.paths, own, 'stand') ? own : `figuren/${piece}`;
    const body = picture(g.paths, shown, 'stand');
    return body ? [body, picture(g.paths, shown, 'stand+krone')] : [];
  });
  return art(...(mounted.some((layers) => layers.length > 0) ? mounted : [[picture(g.paths, `reittiere/${animal}`)]]));
}

/** Das Pferd, danach die eigenen Tiere; so viele Plätze, wie die reichste Welt hat. */
function mountSlots(g: Ground): Slot[] {
  const data = readData(g.paths, 'mounts');
  const first = animalOf(g.paths, record(readData(g.paths, 'monarch').mount));
  const animals = (ids: string[]): string[] => ids.map((id) => animalOf(g.paths, list(data.mounts).find((entry) => entry.id === id) ?? { id }));
  const deep = record(data.depthMounts)[String(g.depth)];
  const own = g.depth > 0 ? (deep === undefined ? [] : animals([String(deep)])) : animals(mountsIn(g.file));
  const most = g.depth > 0 ? 1 : Math.max(0, ...[...g.all.values()].map((file) => mountsIn(file).length));
  const enemies = new Set(Object.values(record(readData(g.paths, 'paper').gegner)).map((piece) => String(piece).split('/').at(-1)));
  const slot = (id: string, animal: string): Slot => ({
    id, title: mountName(animal), names: [`koenig-${animal}`, `reittier-${animal}`, ...(enemies.has(animal) ? [] : [animal])], detail: { mount: animal },
  });
  return [
    { ...slot('pferd', first), hint: 'von Beginn an dabei', ...rider(g, first, true) },
    ...Array.from({ length: most }, (_, i): Slot => (own[i]
      ? { ...slot(`eigen-${i + 1}`, own[i]), ...rider(g, own[i], false) }
      : { id: `eigen-${i + 1}`, title: 'Eigenes Reittier', names: [], absent: true })),
  ];
}

const MUSIC: Record<string, string> = {
  morgen: 'Morgen', tag: 'Tag', abend: 'Abend', nacht: 'Nacht', warnung: 'Warnung', kampf: 'Kampf', entwarnung: 'Entwarnung', boss: 'Endboss', ende: 'Sieg', fest: 'Fest', niederlage: 'Niederlage',
};
const HINTS: Record<string, string> = { warnung: 'Gegner noch nicht zu sehen', entwarnung: 'der letzte Gegner ist gefallen', fest: 'nach dem Endboss', niederlage: 'die Burg ist gefallen' };

/** Musik einer Welt: alles, was data/sounds.json für die Oberfläche vorsieht; das Hauptmenü steht beim Klang. */
function music(g: Ground): Slot[] {
  if (g.depth > 0) {
    return [['musik', 'Musik'], ['umgebung', 'Umgebung'], ['zusammen', 'Musik und Umgebung']].map(([id, title]) => ({ id, title, names: [id] }));
  }
  const ids = list(readData(g.paths, 'sounds').slots).map((slot) => String(slot.id));
  const plain = ids.flatMap((id) => /^music:([a-z]+)$/.exec(id)?.[1] ?? []).filter((id) => id !== 'lobby');
  const pieces = plain.map((id): Slot => ({
    id, title: MUSIC[id] ?? id, hint: HINTS[id], names: [`musik-${id}`, ...(id === 'ende' ? ['musik-sieg'] : [])], ...(ids.includes(`music:${id}:${g.world}`) ? {} : shared(g, 'klang', id)),
  }));
  return [...pieces, { id: 'intro', title: 'Tonspur des Intros', hint: 'deutsch und englisch', names: ['intro'] }];
}

/** Die sechs Abschnitte jeder Welt und jeder Tiefe, immer in dieser Folge. */
function sections(g: Ground): Section[] {
  const top = g.depth === 0;
  return [
    { id: 'ueberblick', title: 'Überblick', shape: 'scene', slots: overview(g), ...(top ? { view: { id: 'inseln' as const, title: 'Inseln und Ebenen' } } : {}) },
    { id: 'landschaft', title: 'Landschaft', shape: 'scene', slots: top ? landscape(g) : underground(g) },
    { id: 'gebaeude', title: 'Gebäude', shape: 'thing', slots: buildingSlots(g), view: { id: 'bauplan', title: 'Bauplan' } },
    { id: 'gegner', title: 'Gegner', shape: 'thing', slots: enemySlots(g) },
    { id: 'reittiere', title: 'Reittiere', shape: 'thing', slots: mountSlots(g) },
    { id: 'klang', title: 'Musik und Klang', shape: 'sound', slots: music(g) },
  ];
}

const DEPTH_LEADS = ['', 'Die erste Ebene unter dem Wald.', 'Unter der Höhle: Holz, Gleise und Laternen.', 'Unter der Mine: Hochofen und Lava.', 'Ganz unten: das leuchtende Herz.'];

/** Eine Datei aus data/; fehlt sie oder ist sie fehlerhaft, zählt sie als leer. */
function fileIn(paths: Paths, id: string): Json {
  try {
    return readData(paths, id);
  } catch {
    return {};
  }
}

/** Datei einer Welt; eine fehlerhafte zählt als leer, der Fehler steht in ihrer Ansicht „Inseln und Ebenen“. */
const fileOf = (paths: Paths, id: string): Json => fileIn(paths, `worlds/${id}`);

/** Alle Welten, danach alle Tiefen. */
export function groundPages(paths: Paths): Page[] {
  const all = new Map(worldIds(paths).map((id) => [id, fileOf(paths, id)]));
  const back = (depth: number, world: string): Pick<Page, 'backdrop'> => {
    const backdrop = picture(paths, depthPicture(depth, world), 'hinten') ?? picture(paths, depthPicture(depth, 'standard'), 'hinten');
    return backdrop ? { backdrop } : {};
  };
  const worldPages = [...all].map(([id, file]): Page => {
    const title = worldName(id, file);
    const count = list(file.islands).length;
    const water = name(file.gewaesser, '');
    return {
      id: slug(title), key: id, title, kind: 'world', depth: 0, lead: `${count === 1 ? 'Eine Insel' : `${count} Inseln`}${water ? `, Gewässer: ${water}` : ''}.`,
      sections: sections({ paths, key: id, world: id, depth: 0, file, all }), ...back(0, id),
    };
  });
  const standard = all.get('standard') ?? {};
  const depthPages = BIOMES.slice(1).map((_, i): Page => ({
    id: depthKey(i + 1), key: depthKey(i + 1), title: DEPTH_NAMES[i + 1], kind: 'depth', depth: i + 1, lead: `${DEPTH_LEADS[i + 1]} Sie sieht in jeder Welt gleich aus.`,
    sections: sections({ paths, key: depthKey(i + 1), world: 'standard', depth: i + 1, file: standard, all }), ...back(i + 1, ''),
  }));
  const [home, ...others] = worldPages;
  return [...(home ? [home] : []), ...others.sort((a, b) => a.title.localeCompare(b.title, 'de')), ...depthPages];
}
