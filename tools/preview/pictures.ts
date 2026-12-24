// Gemalte Bilder des Spiels für Welten und Gebäude (B-1402, B-1403): gelesen aus public/grafik/gemalt, nie verändert.
// Maße stehen im Manifest in Bildpunkten zu 32 je Unit, gerechnet ab dem Fußpunkt.

import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Paths } from './store';

const UNIT_PX = 32;

export interface Picture {
  url: string;
  /** Ausschnitt in Units ab dem Fußpunkt: links, oben, Breite, Höhe */
  box: [number, number, number, number];
  /** Bilder nebeneinander und untereinander auf dem Blatt; gezeigt wird das erste */
  columns: number;
  rows: number;
}

interface Animation {
  datei: string;
  rahmen: [number, number, number, number];
  frames: number;
  spalten: number;
}

export const pictureDir = (paths: Paths): string => path.join(paths.root, 'public', 'grafik', 'gemalt');

/** Bild eines Stücks wie `objekte/portal`; ohne passenden Zustand der erste, undefined ohne gemaltes Blatt. */
export function picture(paths: Paths, piece: string, state?: string): Picture | undefined {
  const dir = path.join(pictureDir(paths), ...piece.split('/'));
  const manifest = path.join(dir, 'manifest.json');
  if (!existsSync(manifest)) return undefined;
  const { animationen } = JSON.parse(readFileSync(manifest, 'utf8')) as { animationen: Record<string, Animation> };
  const chosen = (state ? animationen[state] : undefined) ?? (state ? undefined : Object.values(animationen)[0]);
  if (!chosen) return undefined;
  const sheet = statSync(path.join(dir, chosen.datei), { throwIfNoEntry: false });
  if (!sheet) return undefined;
  const [x, y, w, h] = chosen.rahmen.map((n) => n / UNIT_PX);
  const columns = Math.max(1, chosen.spalten);
  return { url: `/bild/${piece}/${chosen.datei}?z=${Math.round(sheet.mtimeMs)}`, box: [x, y, w, h], columns, rows: Math.ceil(chosen.frames / columns) };
}
