// Was eine Welt anders macht als die Standard-Welt (B-1402): getauschte Bilder, Reittier, Lichter und abweichende Werte.
// `page` ist der Menüpunkt, auf dem die Besonderheit beim Umschalten der Welt erscheint.

import { at, facts, isObject, text, type Fact } from './facts';
import { list, readData, record, type Json } from './gamedata';
import { animalOf, mountName, mountsIn } from './mounts';
import { picture, type Picture } from './pictures';
import type { Paths } from './store';

export interface Special {
  title: string;
  value: string;
  usual?: string;
  page: string;
  /** Wesen oder Gebäude, um das es geht; daraus wird ein eigener Reiter */
  subject?: string;
  /** Fundstelle, wenn der Wert nicht in der Datei der Welt steht */
  file?: string;
  /** üblich und hier; ohne Bild undefined */
  pictures?: (Picture | undefined)[];
}

/** Schlüssel des Ortes in places.json, daraus wird der Code. */
type Keyed = Special & { key: string };

/** Abweichende Werte je Datei; `key` ist `economy.recruitCamp.perDay`. */
function overridesOf(file: Json): (Fact & { key: string; base: string })[] {
  return Object.entries(record(file.overrides)).flatMap(([base, value]) =>
    facts(record(value)).map((fact) => ({ ...fact, base, key: `${base}.${fact.path}` })));
}

const PIECE_NAMES: Record<string, string> = {
  wolf: 'Wolf', zombie: 'Zombie', birke: 'Birke', pappel: 'Pappel', tanne: 'Tanne', turm: 'Turm', farm: 'Baumschule', portal: 'Portal', 'felsen': 'Felsen',
  'goblin-bogenschuetze': 'Goblin-Bogenschütze', grubengeist: 'Grubengeist', skorpion: 'Skorpion', mumie: 'Mumie', palme: 'Palme', obelisk: 'Obelisk',
  pagode: 'Pagode', rundhaus: 'Rundhaus', steinkreis: 'Steinkreis', 'roemischer-spaeher': 'Römischer Späher', moorgeist: 'Moorgeist',
  kappa: 'Kappa', ronin: 'Ronin', tengu: 'Tengu', schattenkrieger: 'Schattenkrieger', schattenmeister: 'Schattenmeister', knochensamurai: 'Knochensamurai', laternengeist: 'Laternengeist', oni: 'Oni', yurei: 'Yurei',
  wegelagerer: 'Wegelagerer', sachsenkrieger: 'Sachsenkrieger', wildeber: 'Wildeber',
  'schwarzer-hund': 'Schwarzer Hund', huegelgrabkrieger: 'Hügelgrabkrieger', schlachtenrabe: 'Schlachtenrabe',
  'gruener-ritter': 'Grüner Ritter',
  grabraeuber: 'Grabräuber', schakalkrieger: 'Schakalkrieger', krokodilschuetze: 'Krokodilschütze', koenigsskorpion: 'Königsskorpion', grabwaechter: 'Grabwächter', seelenvogel: 'Seelenvogel', steinwaechter: 'Steinwächter', skarabaeen: 'Skarabäen',
};
export const pieceName = (piece: string): string => {
  const id = piece.split('/').at(-1) ?? piece;
  return PIECE_NAMES[id] ?? id;
};

/** Menüpunkt je Ordner der gemalten Bilder und je Datendatei; alles andere steht nur unter „Welten“. */
const PAGE_OF: Record<string, string> = {
  objekte: 'landschaft', landschaft: 'landschaft', 'gebaeude-paper': 'gebaeude', gegner: 'gegner', bosse: 'gegner', truppen: 'volk', figuren: 'volk',
  'welt-events': 'landschaft', weather: 'landschaft', buildings: 'gebaeude', hub: 'gebaeude', enemies: 'gegner', waves: 'gegner', troops: 'volk', mounts: 'reittiere',
};
const pageOf = (source: string): string => PAGE_OF[source] ?? 'welten';

/** Ein Gegner, der hier nur anders heißt, zeigt sein übliches Bild; mit getauschtem Bild steht es schon beim Tausch. */
function renamed(paths: Paths, file: Json, { base, path, value }: Fact & { base: string }): Partial<Special> {
  const id = /^(\w+)\.name$/.exec(path)?.[1];
  if (base !== 'enemies' || !id) return {};
  const piece = String(record(readData(paths, 'paper').gegner)[id] ?? '');
  const own = piece && !record(file.skins)[piece] ? picture(paths, piece) : undefined;
  return { subject: value, title: 'Anderer Name', ...(own && { pictures: [undefined, own] }) };
}

function values(paths: Paths, id: string, file: Json): Keyed[] {
  return overridesOf(file).map((o) => {
    const usual = at(readData(paths, o.base), o.path);
    return {
      key: `${id}/overrides/${o.key}`,
      title: o.path.startsWith('events.') ? o.label : `${text('', o.base)}: ${o.label}`,
      value: o.value,
      usual: usual === undefined || isObject(usual) ? undefined : text(o.path.split('.').at(-1) ?? '', usual),
      page: pageOf(o.base),
      ...renamed(paths, file, o),
    };
  });
}

function skins(paths: Paths, id: string, file: Json): Keyed[] {
  return Object.entries(record(file.skins)).map(([from, to]) => ({
    key: `${id}/skins/${from}`, title: 'Anderes Aussehen', value: pieceName(String(to)), usual: pieceName(from), page: pageOf(from.split('/')[0]),
    pictures: [picture(paths, from), picture(paths, String(to))], ...(/^(gegner|gebaeude-paper)\//.test(from) && { subject: pieceName(String(to)) }),
  }));
}

const lightFile = (light: string, world: string): string => `public/grafik/gemalt/objekte/licht-${light}-${world}/`;

/** Das erste Tier behält den Schlüssel aus der Zeit, als jede Welt nur eines hatte. */
function mounts(paths: Paths, id: string, file: Json): Keyed[] {
  const catalog = list(readData(paths, 'mounts').mounts);
  return mountsIn(file).flatMap((wanted, i) => {
    const entry = catalog.find((m) => m.id === wanted);
    if (!entry) return [];
    const animal = animalOf(paths, entry);
    const price = entry.price === undefined ? '' : ` für ${text('', entry.price)} Gold`;
    return [{
      key: i === 0 ? `${id}/reittier` : `${id}/reittier/${animal}`, title: 'Reittier', value: `${mountName(animal)}${price}`, usual: mountName('pferd'), page: 'reittiere',
      pictures: [undefined, picture(paths, `reittiere/${animal}`)],
    }];
  });
}

const LIGHTS: Record<string, string> = { fackel: 'Fackel', laterne: 'Laterne', schale: 'Feuerschale' };

/** Lichter malt das Spiel je Welt eigens; die Standard-Welt ist der Vergleich. */
function lights(paths: Paths, id: string): Keyed[] {
  if (id === 'standard') return [];
  return Object.entries(LIGHTS).flatMap(([light, title]) => {
    const own = picture(paths, `objekte/licht-${light}-${id}`);
    return own ? [{ key: `${id}/licht/${light}`, title: 'Anderes Licht', value: title, usual: 'wie links', page: 'landschaft', file: lightFile(light, id), pictures: [picture(paths, `objekte/licht-${light}-standard`), own] }] : [];
  });
}

/** Alle Besonderheiten einer Welt; neue stehen hinten, damit die Codes in lesbarer Folge bleiben. */
export const specialsOf = (paths: Paths, id: string, file: Json): Keyed[] =>
  [...values(paths, id, file), ...skins(paths, id, file), ...mounts(paths, id, file), ...lights(paths, id)];
