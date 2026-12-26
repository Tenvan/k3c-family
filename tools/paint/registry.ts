// Alle gemalten Stücke: jede Datei assets/<gruppe>/index.ts liefert ihre Liste. Neue Gruppen kommen von selbst dazu.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Stueck } from './core/asset';

export const ASSETS = path.join(import.meta.dirname, 'assets');

/** Gruppen mit eigener Liste, sortiert. */
export const gruppen = (): string[] => readdirSync(ASSETS).filter((g) => existsSync(path.join(ASSETS, g, 'index.ts'))).sort();

/**
 * Gruppen, die gemalt sind, aber noch in keiner Ebene des Spiels vorkommen: Landschaft, Häuser und Skizzen der eigenen
 * Welten (B-1417). Paket und Pflichtliste des Spiels verlangen sie nicht.
 */
export const UNWIRED = /^(landschaft|gebaeude|skizzen)-(britannien|nil|sengoku)$/;

export async function lade(gruppe: string): Promise<Stueck[]> {
  const m = (await import(pathToFileURL(path.join(ASSETS, gruppe, 'index.ts')).href)) as { stuecke: Stueck[] };
  return m.stuecke;
}
