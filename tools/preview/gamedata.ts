// Datendateien des Spiels lesen (data/*.json); die Vorschau ändert sie nie.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Paths } from './store';

export type Json = Record<string, unknown>;

/** Biom je Ebene, von oben nach unten. */
export const BIOMES = ['forest', 'cave', 'mine', 'ironhold', 'crystal'] as const;
export const DEPTH_NAMES = ['Wald', 'Höhle', 'Mine', 'Eisenstollen', 'Kristallhöhle'];
/** Gemaltes Bild je Biom; der Wald hat keines, dort gilt das Bild der Welt. */
export const depthPicture = (depth: number, world: string): string => `weltbilder/${depth === 0 ? world : BIOMES[depth]}`;

export const dataDir = (paths: Paths): string => path.join(paths.root, 'data');

const parsed = new Map<string, { stamp: string; json: unknown }>();

/** Inhalt einer JSON-Datei, neu gelesen nur nach einer Änderung (die Seite fragt alle drei Sekunden); undefined, wenn sie fehlt. Nie verändern. */
export function readJson(file: string): unknown {
  const info = statSync(file, { throwIfNoEntry: false });
  if (!info?.isFile()) return undefined;
  const stamp = `${info.mtimeMs}/${info.size}`;
  const known = parsed.get(file);
  if (known?.stamp === stamp) return known.json;
  const json: unknown = JSON.parse(readFileSync(file, 'utf8'));
  parsed.set(file, { stamp, json });
  return json;
}

/** Liest `data/<name>.json`; fehlt die Datei, ein leeres Objekt. */
export const readData = (paths: Paths, name: string): Json => (readJson(path.join(dataDir(paths), `${name}.json`)) ?? {}) as Json;

/** Kennungen aller Welten, die Standard-Welt zuerst. */
export function worldIds(paths: Paths): string[] {
  const dir = path.join(dataDir(paths), 'worlds');
  if (!existsSync(dir)) return [];
  const ids = readdirSync(dir).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -'.json'.length)).sort();
  return [...ids.filter((id) => id === 'standard'), ...ids.filter((id) => id !== 'standard')];
}

export const list = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : []);
export const record = (value: unknown): Json => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : {});
export const name = (value: unknown, fallback: string): string => (typeof value === 'string' && value ? value : fallback);
