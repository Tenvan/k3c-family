// Schlüssel eines Baus (B-1569): Rezept samt Lauf, Stand und Datenvariante, dazu alles, woraus das Stück entsteht. Gleicher
// Schlüssel heißt gleiches Ergebnis, dann überspringt der Bau das Stück.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { dyeFile } from './dye';
import { needs, SKETCHES, type Book, type Recipe } from './recipes';

/** Hochzählen, wenn der Bau selbst andere Bilder liefert. */
const BUILDER = 1;

const digest = (parts: Array<string | Buffer>): string => {
  const hash = createHash('sha1');
  for (const part of parts) hash.update(part).update('\0');
  return hash.digest('hex');
};

export function filesUnder(dir: string, wanted: RegExp): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && wanted.test(e.name))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

const contents = (files: string[]): string => digest(files.flatMap((file) => [path.basename(file), readFileSync(file)]));

export interface Places { repo: string; game: string; data: string; painted: string }

/** Rechnet die teuren Prüfsummen (Spiel, Daten, Blätter) je Bau höchstens einmal. */
export class Keys {
  private readonly known = new Map<string, string>();
  constructor(private readonly places: Places, private readonly book: Book) {}

  private once(name: string, files: () => string[]): string {
    let found = this.known.get(name);
    if (!found) this.known.set(name, (found = contents(files())));
    return found;
  }

  private fonts(): string {
    return this.once('schrift', () => filesUnder(path.join(this.places.repo, 'public', 'schrift'), /\.ttf$/));
  }

  private world(): string {
    const { game, data, painted } = this.places;
    return [
      this.once('spiel', () => [game]),
      this.once('daten', () => filesUnder(data, /\.json$/)),
      this.once('blätter', () => filesUnder(painted, /^manifest\.json$/)),
      this.fonts(),
    ].join();
  }

  private sources(recipe: Recipe): string {
    if (recipe.art === 'aufnahme' || recipe.art === 'film') {
      const tone = recipe.art === 'film' && recipe.ton ? this.book.recipes.get(recipe.ton) : undefined;
      const sound = tone ? JSON.stringify(tone) + this.sources(tone) : '';
      const runs = needs(recipe).map(({ run }) => {
        const r = this.book.runs.get(run);
        const stand = r?.stand ? this.book.stands.get(r.stand) : undefined;
        const scene = stand?.vorlage ? this.once(stand.vorlage, () => [path.join(this.places.repo, stand.vorlage as string)]) : '';
        return JSON.stringify([r, stand, scene, r?.daten && this.book.data.get(r.daten)]);
      });
      return digest([this.world(), sound, ...runs]);
    }
    if (recipe.art === 'blatt' && recipe.form === 'schrift') return this.fonts();
    if (recipe.art === 'blatt') {
      const colors = recipe.farben ? [this.once(recipe.farben, () => [dyeFile(recipe.farben as string)])] : [];
      return digest([...colors, ...recipe.was.map((w) => w.split(':')[0]).map((id) => this.once(id, () => [path.join(this.places.painted, id, 'manifest.json')]))]);
    }
    if (recipe.art === 'klang') return digest(recipe.spuren.map((t) => this.once(t.datei, () => [path.join(this.places.repo, t.datei)])));
    return this.once(recipe.datei, () => [path.join(SKETCHES, recipe.datei)]);
  }

  of(recipe: Recipe): string {
    return digest([String(BUILDER), JSON.stringify(recipe), this.sources(recipe)]);
  }
}
