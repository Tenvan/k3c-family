// Spieldaten im Paket (B-1443): `<Paket>/data` enthält nur, was es im Repo unter `data/` gibt. `raeumen` läuft im Bau
// vor dem Kopieren (so trifft auch eine nur in der Schreibweise umbenannte Datei nie die frische Kopie); `pruefen`
// vergleicht mit derselben Liste. Gelöscht wird nur unter `<Paket>/data`, Verknüpfungen werden nie verfolgt.

import { lstatSync, readdirSync, realpathSync, rmdirSync, unlinkSync, type Stats } from 'node:fs';
import path from 'node:path';

export interface Daten {
  /** Pfade relativ zum Paketordner, mit `/` und `data/` vorn. */
  files: Set<string>;
  dirs: Set<string>;
}

function lstat(file: string): Stats | undefined {
  try {
    return lstatSync(file);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw e;
  }
}

/** repoDaten liest `data/` des Repos; ein fehlender oder leerer Ordner bricht ab, sonst gälte alles als fremd. */
export function repoDaten(dir: string): Daten {
  const res: Daten = { files: new Set(), dirs: new Set() };
  const walk = (from: string, rel: string): void => {
    for (const item of readdirSync(from, { withFileTypes: true })) {
      const p = `${rel}/${item.name}`;
      if (item.isDirectory()) {
        res.dirs.add(p);
        walk(path.join(from, item.name), p);
      } else res.files.add(p);
    }
  };
  if (lstat(dir)) walk(dir, 'data');
  if (res.files.size === 0) throw new Error(`repo-Daten ${dir} fehlen oder sind leer`);
  return res;
}

const inside = (outer: string, inner: string): boolean => {
  const rel = path.relative(outer, inner);
  return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

/** paketData prüft den Paketpfad und liefert `<Paket>/data`; undefined, wenn es dort noch keine Daten gibt. */
function paketData(paket: string): string | undefined {
  if (paket.trim() === '') throw new Error('leerer Paketpfad');
  if (paket.split(/[\\/]/).includes('..')) throw new Error(`paketpfad mit „..“ abgelehnt: ${paket}`);
  const root = path.resolve(paket);
  const data = path.join(root, 'data');
  const info = lstat(data);
  if (!info) return undefined;
  if (lstat(root)?.isSymbolicLink() || info.isSymbolicLink()) throw new Error(`Verknüpfung statt Ordner: ${data}`);
  if (!info.isDirectory()) throw new Error(`kein Ordner: ${data}`);
  if (!lstat(path.join(root, 'k3c-game.exe'))?.isFile()) throw new Error(`kein Paketordner (k3c-game.exe fehlt): ${root}`);
  return data;
}

function clean(dir: string, rel: string, repo: Daten, out: (text: string) => void): void {
  for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const file = path.join(dir, item.name);
    const p = `${rel}/${item.name}`;
    if (item.isDirectory()) {
      clean(file, p, repo, out);
      // nicht rekursiv: entfernt nur einen wirklich leeren Ordner
      if (!repo.dirs.has(p) && readdirSync(file).length === 0) rmdirSync(file);
      continue;
    }
    // Eine Verknüpfung geht auch bei bekanntem Namen weg (der Bau schriebe durch sie hindurch); ihr Ziel bleibt.
    const link = item.isSymbolicLink();
    if (!link && repo.files.has(p)) continue;
    unlinkSync(file);
    out(`🧹 ${link ? 'Verknüpfung' : 'nicht im Repo,'} entfernt: ${p}\n`);
  }
}

/** raeumen löscht unter `<paket>/data` jede Datei, die es unter `repoData` nicht gibt, und nennt sie. */
export function raeumen(paket: string, repoData: string, out: (text: string) => void): void {
  const data = paketData(paket);
  if (!data) return;
  const repo = repoDaten(repoData);
  const [real, source] = [data, repoData].map((dir) => realpathSync.native(dir));
  if (inside(real, source) || inside(source, real)) throw new Error(`Paketdaten sind die Repo-Daten: ${data}`);
  clean(data, 'data', repo, out);
}
