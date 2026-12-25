// Inhalt einer Ebene (B-1402): Das Spiel baut sie mit `k3c-game sim world`, die Vorschau ordnet nur an. Zufällige
// Abschnitte hängen am Seed; in der Welt-Datei festgelegte sind gekennzeichnet.

import { execFile } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { label } from './facts';
import { dataDir, list, readData, record, type Json } from './gamedata';
import { picture, type Picture } from './pictures';
import type { Paths } from './store';

export const DEFAULT_SEED = 'k3c';
export const SEED = /^[a-z0-9]{1,16}$/;
const TIMEOUT_MS = 15_000;
const EXES = ['dist/k3c-game/k3c-game.exe', 'rust/target/release/k3c-game.exe', 'rust/target/debug/k3c-game.exe'];

/** Ruft den Generator des Spiels; Tests setzen einen eigenen ein. */
export type Engine = (request: Json) => Promise<Json>;

export interface Section {
  slot: number;
  /** Lage in Units */
  from: number;
  to: number;
  title: string;
  kind: string;
  /** steht in der Welt-Datei fest, statt gewürfelt zu sein */
  fixed: boolean;
  things: { title: string; count: number }[];
}

export interface Level {
  seed: string;
  width: number;
  sections: Section[];
  things: { title: string; kind: string; x: number; picture?: Picture }[];
  warnings: string[];
}

/** Was im Streifen als Bild steht; Bäume und Felsen zählt nur der Abschnitt. */
const PICTURES: Record<string, string> = {
  castle: 'gebaeude-paper/burg', portal: 'objekte/portal', chest: 'objekte/truhe', recruitCamp: 'gebaeude-paper/rekrutierungslager',
  harbor: 'gebaeude-paper/hafen', skillPoint: 'objekte/stern', stoneVein: 'objekte/ader-stein',
  copperVein: 'objekte/ader-kupfer', ironVein: 'objekte/ader-eisen', crystalVein: 'objekte/ader-kristall',
};
/** Bild des Endbosses je Ebene; er steht an seinem Bau (`lair`) am Ende der Ebene (B-1419). */
const END_BOSSES = ['wald-haeuptling', 'hoehlen-koloss', 'gruben-fuerst', 'schmelz-titan', 'kristallherz-waechter'];
const TITLES: Record<string, string> = {
  hub: 'Siedlung', edge: 'Rand der Insel', exit: 'Gebiet des Endbosses', lair: 'Endboss', portal: 'Portal', rock: 'Felsen', tree: 'Bäume', bush: 'Büsche', skillPoint: 'Skill-Punkt', forest: 'Wald',
};
const titleOf = (kind: string): string => TITLES[kind] ?? label(kind);

/** Neueste gebaute EXE des Spiels. */
export function gameExe(paths: Paths): string | undefined {
  const found = EXES.map((file) => path.join(paths.root, file)).filter((file) => existsSync(file));
  return found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

export const gameEngine = (paths: Paths): Engine => (request) => new Promise((done, fail) => {
  const exe = gameExe(paths);
  if (!exe) return fail(new Error('Das Spiel ist noch nicht gebaut (task build), darum fehlt hier der Aufbau.'));
  const child = execFile(exe, ['sim', 'world', '--data', dataDir(paths)], { timeout: TIMEOUT_MS, windowsHide: true, maxBuffer: 20_000_000 }, (error, stdout) => {
    try {
      const last = JSON.parse(stdout.trim().split('\n').at(-1) ?? '') as Json;
      if (error || last.event === 'error') return fail(new Error(String(last.message ?? error?.message)));
      done(record(last.report));
    } catch {
      fail(new Error(error?.message ?? 'Antwort des Spiels ist unlesbar'));
    }
  });
  child.stdin?.end(JSON.stringify(request));
});

/** Gleiche Anfragen teilen sich einen Lauf, und höchstens `limit` laufen zugleich: Eine Insel fragt fünf Ebenen auf einmal an. */
export function shared(engine: Engine, limit = 3): Engine {
  const running = new Map<string, Promise<Json>>();
  const waiting: (() => void)[] = [];
  let busy = 0;
  const run = async (request: Json): Promise<Json> => {
    if (busy >= limit) await new Promise<void>((go) => waiting.push(go));
    else busy++;
    try {
      return await engine(request);
    } finally {
      const next = waiting.shift();
      if (next) next();
      else busy--;
    }
  };
  return (request) => {
    const key = JSON.stringify(request);
    const answer = running.get(key) ?? run(request).finally(() => running.delete(key));
    running.set(key, answer);
    return answer;
  };
}

/** Plätze ab der Siedlung gezählt: −1 links daneben, +1 rechts daneben, 0 die Siedlung selbst. */
export function slotsOf(kinds: string[]): number[] {
  const first = kinds.indexOf('hub');
  const last = kinds.lastIndexOf('hub');
  if (first < 0) return kinds.map((_, i) => i + 1);
  return kinds.map((_, i) => (i < first ? i - first : Math.max(0, i - last)));
}

/** Der Bau des Endbosses liegt auf der inneren Grenze seines Gebiets und zählt immer dazu. */
function thingsIn(entities: Json[], chunk: unknown, from: number, to: number): Section['things'] {
  const count = new Map<string, number>();
  for (const { kind, x } of entities) {
    if (kind === 'lair' ? chunk === 'exit' : Number(x) >= from && Number(x) < to) count.set(String(kind), (count.get(String(kind)) ?? 0) + 1);
  }
  return [...count].map(([kind, n]) => ({ title: titleOf(kind), count: n })).sort((a, b) => b.count - a.count);
}

/** Die Siedlung liegt über mehrere Abschnitte; auf der Seite ist sie ein Ort. */
function joined(sections: Section[]): Section[] {
  const hub = sections.filter((section) => section.slot === 0);
  if (hub.length < 2) return sections;
  const things = new Map<string, number>();
  for (const { title, count } of hub.flatMap((section) => section.things)) things.set(title, (things.get(title) ?? 0) + count);
  const whole = { ...hub[0], to: hub[hub.length - 1].to, things: [...things].map(([title, count]) => ({ title, count })) };
  return sections.flatMap((section) => (section === hub[0] ? [whole] : (section.slot === 0 ? [] : [section])));
}

export interface LevelRequest {
  world: string;
  island: string;
  depth: number;
  seed: string;
}

export async function level(paths: Paths, engine: Engine, request: LevelRequest): Promise<Level> {
  const file = readData(paths, `worlds/${request.world}`);
  const island = list(file.islands).find((i) => i.id === request.island) ?? {};
  const depths = (Array.isArray(island.depths) ? island.depths : []).map(Number);
  const raw = await engine({ op: 'level', world: request.world, island: request.island, stage: depths.indexOf(request.depth), seed: request.seed });
  const chunks = list(raw.chunks);
  // der alte Tiefen-Eingang steht noch in den Daten, führt aber nirgends hin (B-1385)
  const entities = list(raw.entities).filter((e) => e.kind !== 'exit');
  const width = Number(raw.widthUnits);
  const edges = [...chunks.map((c) => Number(c.startUnits)), width];
  const slots = slotsOf(chunks.map((c) => String(c.kind)));
  const fixed = new Set(list(raw.planned).map((p) => Number(p.slot)));
  const skins = record(file.skins);
  const pictureOf = (kind: string): Picture | undefined => {
    if (kind === 'lair') return picture(paths, `bosse/${END_BOSSES[request.depth]}`, 'idle');
    const piece = PICTURES[kind];
    return piece ? picture(paths, String(skins[piece] ?? piece)) : undefined;
  };
  return {
    seed: request.seed,
    width,
    sections: joined(chunks.map((chunk, i) => ({
      slot: slots[i],
      from: edges[i],
      to: edges[i + 1],
      kind: String(chunk.kind),
      title: titleOf(String(chunk.kind)),
      fixed: slots[i] !== 0 && fixed.has(slots[i]),
      things: thingsIn(entities, chunk.kind, edges[i], edges[i + 1]),
    }))),
    things: entities.filter((e) => e.kind === 'lair' || String(e.kind) in PICTURES).map((e) => ({
      title: titleOf(String(e.kind)), kind: String(e.kind), x: Number(e.x), picture: pictureOf(String(e.kind)),
    })),
    warnings: Array.isArray(raw.warnings) ? raw.warnings.map(String) : [],
  };
}
