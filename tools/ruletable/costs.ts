// Block „Kosten der Gebäude“ der Regeln (`docs/rules/materialien-gebaeude.md` § 3) aus `data/buildings.json`: Material,
// Gold, HP und Bauzeit je Gebäude, bei Gebäuden mit Stufen je Stufe. Reine Funktionen ohne Dateizugriff; anders als der
// Block der Hub-Stufen (`table.ts`) hat das Studio hierfür keine eigene Fassung.

/** Marken des erzeugten Blocks im Regeltext; je genau einmal. */
export const COST_START = '<!-- rules:building-costs:start -->';
export const COST_END = '<!-- rules:building-costs:end -->';

type Json = Record<string, unknown>;

const MATERIALS: readonly (readonly [string, string])[] = [
  ['wood', 'Holz'], ['stone', 'Stein'], ['copper', 'Kupfer'], ['iron', 'Eisen'], ['crystal', 'Kristall'],
];

function obj(v: unknown, field: string): Json {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(`buildings.json: ${field} ist kein Objekt`);
  return v as Json;
}

function list(v: unknown, field: string): Json[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new Error(`buildings.json: ${field} ist keine Liste`);
  return v.map((entry, i) => obj(entry, `${field}[${i}]`));
}

function num(v: unknown, field: string): number {
  if (typeof v !== 'number') throw new Error(`buildings.json: ${field} ist keine Zahl`);
  return v;
}

function material(cost: Json, field: string): string {
  for (const key of Object.keys(cost)) {
    if (key !== 'gold' && !MATERIALS.some(([known]) => known === key)) throw new Error(`buildings.json: ${field} hat das unbekannte Material ${key}`);
  }
  const parts = MATERIALS.filter(([key]) => cost[key] !== undefined).map(([key, name]) => `${num(cost[key], field)} ${name}`);
  return parts.length === 0 ? '–' : parts.join(' + ');
}

const gold = (cost: Json, field: string): string => (cost.gold === undefined ? '–' : String(num(cost.gold, field)));

// Gleiche Werte aller Stufen stehen nur einmal da.
const each = (values: string[]): string => (values.every((v) => v === values[0]) ? values[0] : values.join(' / '));

function row(id: string, b: Json): string {
  const name = typeof b.name === 'string' ? b.name : id;
  const levels = list(b.levels, `${id}.levels`);
  const depths = list(b.costByDepth, `${id}.costByDepth`);
  if (levels.length > 0 && depths.length > 0) throw new Error(`buildings.json: ${id} hat levels und costByDepth`);
  const tiers = levels.length > 0 ? levels : [b];
  // Eine Tiefe ohne Eintrag hat diesen Bau nicht (Treppe hoch an der Oberfläche)
  const byDepth = depths.map((cost, depth) => ({ cost, depth })).filter(({ cost }) => Object.keys(cost).length > 0);
  // Besondere Bauten der Welten (`special`) entstehen mit ihrer Hub-Stufe, ohne Preis
  const free = b.special === undefined ? undefined : {};
  const costs = byDepth.length > 0 ? byDepth.map(({ cost }) => cost) : tiers.map((t) => obj(t.cost ?? free, `${id}.cost`));
  let scope = '–';
  if (levels.length > 0) scope = `Stufe 1 bis ${levels.length}`;
  if (byDepth.length > 0) scope = `Tiefe ${byDepth[0].depth} bis ${byDepth[byDepth.length - 1].depth}`;
  const cells = [
    name,
    scope,
    each(costs.map((c) => material(c, `${id}.cost`))),
    each(costs.map((c) => gold(c, `${id}.cost`))),
    each(tiers.map((t) => String(num(t.hp, `${id}.hp`)))),
    each(tiers.map((t) => `${num(t.buildSeconds, `${id}.buildSeconds`)} s`)),
  ];
  return `| ${cells.join(' | ')} |`;
}

/** costBlock liefert den Block samt Marken (LF-Zeilenenden, ohne Schlusszeilenumbruch) in der Reihenfolge der Datei. */
export function costBlock(buildingsJson: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(buildingsJson);
  } catch (e) {
    throw new Error(`buildings.json: ${e instanceof Error ? e.message : String(e)}`);
  }
  const rows = Object.entries(obj(parsed, 'Wurzel')).map(([id, b]) => row(id, obj(b, id)));
  return [
    COST_START,
    '| Gebäude | Werte je | Material | Gold | HP | Bauzeit |',
    '|---|---|---|---|---|---|',
    ...rows,
    COST_END,
  ].join('\n');
}
