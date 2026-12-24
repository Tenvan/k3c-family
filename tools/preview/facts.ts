// Werte aus den Datendateien in einfachen Zeilen (B-1402, B-1403): Name, Wert mit Einheit und Pfad im Dokument. Ein Feld
// ohne deutschen Namen erscheint mit seinem technischen Namen, damit nie etwas fehlt.

export interface Fact {
  label: string;
  value: string;
  /** Pfad im Dokument, z. B. `levels.2.hp` */
  path: string;
}

const LABELS: Record<string, string> = {
  archer: 'Bogenschütze', archerSlots: 'Plätze für Bogenschützen', armor: 'Rüstung', armorCost: 'Preis der Rüstung', armorRack: 'Rüstungen im Regal',
  armory: 'Rüstkammer', backdropVariants: 'Hintergründe', barracks: 'Kaserne', base: 'Grundwert', birke: 'Birke', blau: 'Blau', bosses: 'Bosse',
  bow: 'Bogen', bowRack: 'Bögen im Regal', bowyer: 'Bogner', builder: 'Bauhammer', buildSeconds: 'Bauzeit', buildings: 'Gebäude', bush: 'Büsche', bushDensity: 'Buschdichte',
  castle: 'Burg', cavern: 'Gewölbe', chasm: 'Schlucht', chasms: 'Schluchten', chest: 'Truhe', chunkWeights: 'Häufigkeit der Abschnitte',
  chunkWidthUnits: 'Breite eines Abschnitts', chunks: 'Abschnitte', clearing: 'Lichtung', clearings: 'Lichtungen', combat: 'Kampf', copper: 'Kupfer',
  copperOre: 'Kupfererz', cost: 'Preis', costByDepth: 'Preis je Ebene', count: 'Anzahl', craftSeconds: 'Herstellung', craftsman: 'Handwerker',
  crystal: 'Kristall', crystals: 'Kristalle', cycle: 'Tagesablauf', damage: 'Schaden', damagePerSecond: 'Schaden je Sekunde', dawnMinutes: 'Morgen',
  dayMinutes: 'Tag', decay: 'Verfall', default: 'üblich', defense: 'Verteidigung', depth: 'Ebene', display: 'Anzeige', dx: 'Abstand zum Gebäude', economy: 'Wirtschaft',
  eliteArcher: 'Elite-Bogenschütze', eliteWarrior: 'Elite-Krieger', enemies: 'Gegner', eventChunks: 'Besondere Abschnitte', events: 'Ereignisse',
  everyNights: 'alle … Nächte', exitSide: 'Seite des Endbosses', fog: 'Nebel', forest: 'Wald', forge: 'Esse', forges: 'Essen', fromDepth: 'ab Ebene',
  fromLevel: 'ab Ausbaustufe', gallery: 'Stollengang', gate: 'Vorrat nötig', geode: 'Geode', geodes: 'Geoden', gold: 'Gold', groupSize: 'Größe der Trupps', groups: 'in Trupps',
  growSeconds: 'Wachstum', grotto: 'Grotte', gruen: 'Grün', hammer: 'Hammer', hammerCost: 'Preis des Hammers', hammerRack: 'Hämmer im Regal', harbor: 'Hafen',
  heal: 'Heilung', healer: 'Heilplatz', hp: 'Lebenspunkte', hpBonus: 'mehr Lebenspunkte', hpPerSecond: 'Heilung je Sekunde', hubLevel: 'ab Hub-Stufe',
  hubWidthUnits: 'Breite der Siedlung', id: 'Kennung', intervalSeconds: 'Abstand', iron: 'Eisen', ironOre: 'Eisenerz', kind: 'Art', lair: 'Bau des Endbosses', lava: 'Lava',
  left: 'links', lengthUnits: 'Länge', levels: 'Ausbau', max: 'höchstens', min: 'mindestens', minChunks: 'Mindestzahl', minDistanceFromHubUnits: 'Abstand zur Siedlung', miner: 'Spitzhacke',
  mode: 'Kampfweise', mushrooms: 'Pilze', name: 'Name', needsDeeper: 'nur mit Ebene darunter', night: 'nachts', nightMinutes: 'Nacht', nursery: 'Baumschule', offers: 'Angebote',
  offsetUnits: 'Abstand zur Burg', oreVein: 'Erzader', pappel: 'Pappel', peasant: 'Bauer', perBuilding: 'je Gebäude', perDawn: 'je Morgen', perDay: 'je Tag',
  percentPerGather: 'je Abbau', percentPerKill: 'je besiegtem Gegner', percentPerMinute: 'je Minute', plantation: 'Pflanzung', portal: 'aus Portalen',
  portals: 'Portale', primaryResource: 'Hauptrohstoff', provisional: 'vorläufiger Wert', radiusUnits: 'Halbmesser', rails: 'Gleise', raid: 'Überfall', rangeBonus: 'mehr Reichweite',
  rangeUnits: 'Reichweite', recruitCamp: 'Lager der Landstreicher', resourcesPerChunk: 'Rohstoffe je Abschnitt', rewardGold: 'Belohnung in Gold', right: 'rechts', rock: 'Felsen',
  rockDensity: 'Steindichte', rocks: 'Felsen', rootsPerNode: 'Wurzeln je Pilz', sandstorm: 'Sandsturm', seconds: 'Dauer', shaft: 'Schacht', shafts: 'Schächte', size: 'Anzahl',
  skillPoints: 'Skill-Punkte', slots: 'Plätze', smithy: 'Schmiede', spell: 'Turmzauber', stairsDown: 'Treppe nach unten', stairsUp: 'Treppe nach oben', steps: 'Bauschritte',
  stone: 'Stein', stoneVein: 'Stein-Ader', copperVein: 'Kupfer-Ader', ironVein: 'Eisen-Ader', crystalVein: 'Kristall-Ader', storage: 'Lager', stream: 'Bach', streams: 'Bäche',
  stripUnits: 'Breite je Pflanze', sword: 'Schwert', swordRack: 'Schwerter im Regal', tanne: 'Tanne', tavern: 'Taverne', topOnly: 'nur ganz oben', tower: 'Turm', traits: 'Eigenschaften',
  tree: 'Bäume', troopLimit: 'Truppengrenze', tunnel: 'Tunnel', twilightMinutes: 'Dämmerung', type: 'Ablauf', unlockDepth: 'ab Ebene (ohne Wirkung)', vagrants: 'Landstreicher',
  veins: 'Adern', violett: 'Violett', wall: 'Mauer', wanderUnits: 'Umkreis', weights: 'Mischung', 'welt-events': 'Ereignisse der Welt', wood: 'Holz', workshop: 'Werkstatt',
  greed: 'Gierling', goblin: 'Goblin', goblinArcher: 'Goblin-Bogenschütze', wolf: 'Wolf', bat: 'Fledermaus', caveTroll: 'Höhlentroll', skeleton: 'Skelett',
  zombie: 'Zombie', ratSwarm: 'Rattenschwarm', mineGhost: 'Minengeist', lavaSlime: 'Lavaschleim', ironBeetle: 'Eisenkäfer', fireSpirit: 'Feuergeist',
  crystalSpider: 'Kristallspinne', shardling: 'Splitterwicht', crystalGuardian: 'Kristallwächter', widthUnits: 'Breite', new: 'neu',
  bottles: 'Flaschenpost', brightness: 'Helligkeit', buyOffsetUnits: 'Stand für Käufe', sellOffsetUnits: 'Stand für Verkäufe', castleRadiusUnits: 'Platz der Burg',
  castleSpareHammer: 'Ersatzhammer an der Burg', ceilingHeight: 'Deckenhöhe', clearRadiusUnits: 'freier Raum um Bauplätze', copperDensity: 'Kupferdichte',
  crystalColors: 'Kristallfarben', crystalDensity: 'Kristalldichte', edgeMarginUnits: 'Abstand zum Rand', galleryWidth: 'Gangbreite', glow: 'Leuchten',
  grottoShare: 'Anteil Grotten', homeRadiusUnits: 'Umkreis der Bürger', ironDensity: 'Eisendichte', islandStartStock: 'Vorrat am Anfang', lavaShare: 'Anteil Lava',
  merchant: 'Händler', nurseryMinUnits: 'Baumschule ab', onlyDepth: 'nur auf Ebene', outsideUnits: 'Bauplätze außerhalb bis', perZoneMax: 'je Zone höchstens',
  perZoneMin: 'je Zone mindestens', railShare: 'Anteil Gleise', rubble: 'Geröll', sitePlacement: 'Bauplätze außerhalb', stalactites: 'Tropfsteine',
  startTroops: 'Leute am Anfang', stoneVeins: 'Stein-Adern', forestDensity: 'Walddichte', towerNearMaxUnits: 'Turm hinter der Mauer höchstens',
  towerNearMinUnits: 'Turm hinter der Mauer mindestens', towerNearShare: 'Türme nah an der Mauer', travel: 'Warten beim Wechsel', treeSpecies: 'Baumarten',
  zone1TowerUnits: 'erster Turm', zone1WallUnits: 'erste Mauer', zones: 'Zonen', zoneStartUnits: 'Zonen ab', scales: 'wirkt auf', options: 'Auswahl',
  dayNight: 'Tag und Nacht', aggressionPool: 'Unruhe steigt', speed: 'Tempo', warrior: 'Krieger',
};

/** Rohstoffe, die zusammen einen Preis ergeben. */
const MATERIALS = new Set(['wood', 'stone', 'copper', 'iron', 'crystal', 'gold']);
const UNITS: [RegExp, string][] = [[/Seconds$|^seconds$/, 's'], [/Minutes$/, 'min'], [/Units$/, 'Units'], [/^percentPer|Percent$/, '%'], [/^hp$/, 'HP']];

/** Anteile stehen als Bruch in den Daten und als Prozent auf der Seite. */
const SHARE = /Bonus$|Share$/;
const DEPTHS = ['Wald', 'Höhle', 'Mine', 'Eisenstollen', 'Kristallhöhle'];

/** Name eines Feldes; Plätze einer Liste heißen nach ihrer Liste (`above`). */
export function label(key: string, above = ''): string {
  if (/^\d+$/.test(key)) return above === 'costByDepth' ? (DEPTHS[Number(key)] ?? key) : `Nr. ${Number(key) + 1}`;
  return Object.hasOwn(LABELS, key) ? LABELS[key] : key;
}

const number = (value: number): string => value.toLocaleString('de-DE');
type Json = Record<string, unknown>;
export const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

const isPrice = (value: Json): boolean => Object.keys(value).length > 0 && Object.keys(value).every((key) => MATERIALS.has(key));
export const price = (value: Json): string => Object.entries(value).map(([key, n]) => `${number(Number(n))} ${label(key)}`).join(', ');

/** Herstellungszeiten stehen unter `craftSeconds.hammer`: Die Einheit steckt dann im Feld darüber. */
const hasUnit = (key: string): boolean => SHARE.test(key) || UNITS.some(([pattern]) => pattern.test(key));

function numberText(key: string, value: number): string {
  if (SHARE.test(key) && Math.abs(value) < 1) return `${number(value * 100)} %`;
  const unit = UNITS.find(([pattern]) => pattern.test(key))?.[1];
  return unit ? `${number(value)} ${unit}` : number(value);
}

function listText(key: string, value: unknown[]): string | undefined {
  if (value.length === 0) return 'leer';
  if (value.length === 2 && value.every((n) => typeof n === 'number')) return `${number(value[0] as number)} bis ${number(value[1] as number)}`;
  return value.every((entry) => !isObject(entry) && !Array.isArray(entry)) ? value.map((entry) => text(key, entry)).join(', ') : undefined;
}

function objectText(key: string, value: Json): string | undefined {
  const keys = Object.keys(value);
  if (keys.length === 0) return 'keiner';
  if (isPrice(value)) return price(value);
  return keys.length === 2 && 'min' in value && 'max' in value ? `${text(key, value.min)} bis ${text(key, value.max)}` : undefined;
}

/** Ein Wert als Text; undefined, wenn er in mehrere Zeilen gehört. */
export function text(key: string, value: unknown): string | undefined {
  if (value === null || value === undefined) return 'leer';
  if (typeof value === 'boolean') return value ? 'ja' : 'nein';
  if (typeof value === 'number') return numberText(key, value);
  if (typeof value === 'string') return label(value);
  if (Array.isArray(value)) return listText(key, value);
  return isObject(value) ? objectText(key, value) : String(value);
}

/** Alle Werte unter `value`; `skip` lässt Felder der obersten Ebene weg, die schon anders zu sehen sind. */
export function facts(value: Json, skip: string[] = [], path = '', above = ''): Fact[] {
  return Object.entries(value).filter(([key]) => !skip.includes(key) && key !== 'notes').flatMap(([key, entry]) => {
    const here = path ? `${path}.${key}` : key;
    const parent = path.split('.').at(-1) ?? '';
    const name = above ? `${above}, ${label(key, parent)}` : label(key);
    const line = text(typeof entry === 'number' && !hasUnit(key) ? parent : key, entry);
    return line === undefined ? facts(entry as Json, [], here, name) : [{ label: name, value: line, path: here }];
  });
}

/** Wert an einem Pfad wie `recruitCamp.perDay`. */
export function at(value: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => (isObject(node) || Array.isArray(node) ? (node as Json)[key] : undefined), value);
}
