// Typen des Welten-Editors (B-879, Go: internal/world). Port aus dem früheren Asset-Studio (api/worldTypes.ts).
import type { ValueMeta } from '@webkit/lib/valueEdit';

/** Eine Welt der Liste (Go: world.Info) */
export interface WorldInfo {
  id: string;
  name: string;
  /** feste Welt ohne Datei: „noch nicht umgesetzt“ (B-1168) */
  missing?: boolean;
  /** Art der Welt (B-1217); fehlt bei fehlender Datei */
  kind?: WorldKind;
  /** Gewässer der Welt: Untertitel in der Liste */
  gewaesser?: string;
}

/** Festes Objekt eines geplanten Chunks; at zählt in Units ab Chunk-Anfang (Go: level.PlannedObject) */
export interface PlannedObject {
  kind: string;
  at: number;
}

/** Geplanter Chunk; slot zählt relativ zu den Hub-Chunks (−n links, +n rechts), Go: level.PlannedChunk */
export interface PlannedChunk {
  slot: number;
  kind: string;
  seed?: string;
  objects?: PlannedObject[];
  buildings?: { kind: string; at?: number }[];
  enemies?: unknown[];
}

/** Insel einer Welt mit dem Biom je Tiefe (gleiche Reihenfolge wie depths), Go: world.Island */
export interface WorldIsland {
  id: string;
  name: string;
  depths: number[];
  biomes: string[];
  plannedChunks: Record<string, PlannedChunk[]>;
  chunkCounts: Record<string, number>;
  /** Etappe der Insel (B-963); fehlt sie, gilt Listenplatz + 1 */
  etappe?: number;
  /** Endboss der Insel (WE6.4, B-981); fehlt er, gilt der Endboss der tiefsten Stufe */
  endBoss?: string;
  /** Geschichte der Insel (B-975); fehlt sie, gibt es keine Zeilen */
  story?: IslandStory;
}

/** Geschichte einer Insel: je Eintrag 1 bis 2 Zeilen (Go: world.IslandStory, docs/rules/welten.md § 2.2) */
export interface IslandStory {
  arrival?: string[];
  boss?: string[];
  done?: string[];
}

/** Geschichte einer Welt: Wortschatz der Kunstsprache und Zeilen je Wendepunkt (Go: world.Story) */
export interface WorldStory {
  lexicon?: string[];
  start?: string[];
  etappen?: Record<string, string[]>;
  end?: string[];
  bottles?: string[][];
}

/** Anzeige-Werte eines Bioms aus data/biomes/<id>.json (Go: world.BiomeInfo): Palette (sky, far, near, ground) und Portal-HP */
export interface BiomeInfo {
  palette: Record<string, string>;
  portalHp: number;
}

/** Welt mit Kopf und Inseln; error nennt, warum sie nicht lesbar ist (Go: world.Detail) */
export type WorldKind = 'spinoff' | 'new';

export interface WorldDetail {
  id: string;
  name: string;
  notes: string;
  extends: string;
  /** Art der Welt (B-1217): Ableger/Episode oder komplett neu; fehlt sie in der Datei, gilt spinoff mit extends, sonst new */
  kind?: WorldKind;
  /** Gewässer, an dem sich die Welt orientiert (Fluss, See, Küste, Meer) */
  gewaesser?: string;
  islands: WorldIsland[];
  /** Skins: Basis-Asset → Ersatz-Asset je <gruppe>/<asset> (WE6.4, B-984) */
  skins?: Record<string, string>;
  /** Wählbare Endbosse aus data/bosses.json (WE6.4) */
  endBosses?: EndBossOption[];
  /** Geschichte der Welt (B-975); fehlt sie, zeigt die Seite „Geschichte fehlt“ */
  story?: WorldStory;
  /** Palette und Portal-HP je Biom-ID der Inseln (aus data/biomes) */
  biomeInfo?: Record<string, BiomeInfo>;
  error: string;
}

/** Level einer Insel-Stufe wie im Spiel plus Warnungen und geplante Chunks (Go: world.LevelView) */
export interface WorldLevel {
  seed: string;
  biomeId: string;
  widthUnits: number;
  chunkWidthUnits: number;
  hubCenterUnits: number;
  chunks: { index: number; kind: string; startUnits: number }[];
  entities: { kind: string; x: number }[];
  planned: PlannedChunk[];
  warnings: string[];
  error: string;
  /** Natur (B-891): geltende Werte der Stufe, fest gesetzte Werte, Eigenschaften und Gewichts-Gruppen des Bioms */
  nature?: NatureValues;
  natureFixed?: NatureValues;
  natureTraits?: NatureTrait[];
  natureWeights?: NatureGroup[];
  /** Grund, warum ein Festsetzen abgelehnt wurde (worldNatureSet); das Level ist dann das alte */
  rejected?: string;
}

/** Natur-Werte: Eigenschaft → Wert, Gruppe → Variante → Gewicht. */
export interface NatureValues {
  traits?: Record<string, number>;
  weights?: Record<string, Record<string, number>>;
}

/** Eigenschaft eines Bioms: Bereich, neutraler Wert, Wirkung (Objekte, Chunk-Arten oder nur Darstellung). */
export interface NatureTrait {
  key: string;
  name: string;
  min: number;
  max: number;
  default: number;
  scales?: string[];
  chunks?: string[];
  display?: boolean;
}

/** Gewichts-Gruppe eines Bioms (Baumarten, Kristallfarben): je Variante der Bereich des Gewichts. */
export interface NatureGroup {
  key: string;
  name: string;
  kind: string;
  options: { key: string; min: number; max: number }[];
}

/** Ein Feld einer Basis-Datei: base ist null, wenn die Basis das Feld nicht nennt; override fehlt, wenn die Welt erbt. */
export interface WorldValueEntry {
  file: string;
  path: string[];
  base: unknown;
  override?: unknown;
  /** Einheit und Bereich (B-1177); fehlt, wenn nichts bekannt ist. */
  meta?: ValueMeta;
}

/** Werte der Welt (Go: world.ValuesView): Eltern-Welt (leer = Basis data/), Nachfolger und Felder. */
export interface WorldValuesView {
  world: string;
  extends: string;
  children: string[];
  entries: WorldValueEntry[];
  warnings?: string[];
  error: string;
}

/** Antwort von „Welt anlegen“ (Go: world.CreateView): error nennt den Grund, warum nichts angelegt wurde. */
export interface WorldCreateView {
  id: string;
  warnings: string[];
  error: string;
}

/** Aufrufe des Welten-Editors (Go: app_world.go) */
export interface WorldBackend {
  worldList(): Promise<WorldInfo[]>;
  worldDetail(id: string): Promise<WorldDetail>;
  /** Level der Insel island in der Stufe stage (Index in ihren Tiefen) zum Seed; rechnet ohne Spielserver und ohne Simulation */
  worldLevel(id: string, island: string, stage: number, seed: string): Promise<WorldLevel>;
  worldValues(id: string): Promise<WorldValuesView>;
  /** Neue Welt anlegen (data/worlds/<id>.json, eine Insel, Tiefen 0–4); extends leer = Basis. Eine vorhandene Welt wird nie überschrieben. */
  worldCreate(id: string, name: string, extendsId: string): Promise<WorldCreateView>;
  /** Welt löschen (B-1172): feste Welten und Welten mit Erben werden abgelehnt (error); Spielstände bleiben, warnings nennt sie. */
  worldDelete(id: string): Promise<WorldCreateView>;
  /** Etappe der Insel setzen (B-963); null entfernt sie. Geschrieben wird nur eine gültige Welt, sonst steht der Grund in error. */
  worldIslandEtappe(id: string, island: string, etappe: number | null): Promise<WorldCreateView>;
  /** Art der Welt setzen (B-1217): leer entfernt das Feld */
  worldSetKind(id: string, kind: WorldKind | ''): Promise<WorldCreateView>;
  /** Eltern-Welt setzen (B-1217): leer entfernt sie */
  worldSetExtends(id: string, parent: string): Promise<WorldCreateView>;
  /** Wetter, Reittier und Einsiedler der Welt mit gültigen IDs (SI7.1) */
  worldPicks(id: string): Promise<PicksView>;
  /** Eine Art der Welt setzen (SI7.1): leer entfernt den Eintrag */
  worldSetPick(id: string, key: PickKey, value: string): Promise<WorldCreateView>;
  /** Endboss der Insel setzen (WE6.4): leer entfernt ihn */
  worldIslandEndBoss(id: string, island: string, boss: string): Promise<WorldCreateView>;
  /** Skins der Welt ersetzen (WE6.4): leerer Satz entfernt sie */
  worldSkins(id: string, skins: Record<string, string>): Promise<WorldCreateView>;
  /** Feld übersteuern; null setzt es zurück. Geschrieben wird nur eine gültige Welt, sonst steht der Grund in error. */
  worldOverrideSet(id: string, file: string, path: string[], value: unknown): Promise<WorldValuesView>;
  /** Natur-Wert der Insel-Stufe festsetzen (key: Eigenschaft oder „gruppe.variante“); null setzt auf „aus Seed“ zurück. */
  worldNatureSet(id: string, island: string, stage: number, key: string, value: number | null, seed: string): Promise<WorldLevel>;
}

/** Arten je Welt (SI7.1): Wetter, Reittier und Einsiedler, gespeichert in den Katalog-Dateien */
export type PickKey = 'weather' | 'mount' | 'hermit';

/** Wählbarer Endboss (WE6.4): ID und Anzeigename aus data/bosses.json */
export interface EndBossOption {
  id: string;
  name: string;
}

export interface PicksView {
  /** Gewählte ID je Art; leer = keins */
  values: Record<PickKey, string>;
  /** Gültige IDs je Art */
  options: Record<PickKey, string[]>;
  error: string;
}
