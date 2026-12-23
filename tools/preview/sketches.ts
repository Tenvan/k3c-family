// Skizzen (B-1331): Arbeitsbilder der Maler tauchen von selbst in der Vorschau auf. Der Server übernimmt fertige Bilder
// aus den Arbeitsordnern als kleine Kopie nach .preview/sketches/, damit er nur aus .preview/ liest.

import { closeSync, copyFileSync, mkdirSync, openSync, readdirSync, readSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Sketch } from './parts';
import { change, read, type Paths } from './store';
import { sumOf } from './show';
import { shrink } from './thumb';

/** Arbeitsordner der Maler, relativ zur Repo-Wurzel. */
export const SKETCH_DIRS = ['.work/stilproben/gemalt', '.work/skizzen'];
const SKETCH_FILE = /\.(png|gif|mp4)$/i;
const SKETCH_WIDTH = 1920;
const MAX_DEPTH = 3;
/** So lange muss eine Datei ruhen, bevor sie als fertig geschrieben gilt. */
const QUIET_MS = 4000;
const TAIL = 12;

/** Fertig geschrieben: PNG endet mit IEND, GIF mit `;`, alles ruht seit einigen Sekunden. */
function finished(file: string, size: number, time: number, now: number): boolean {
  if (size < TAIL || now - time < QUIET_MS) return false;
  if (!/\.(png|gif)$/i.test(file)) return true;
  const fd = openSync(file, 'r');
  try {
    const tail = Buffer.alloc(TAIL);
    readSync(fd, tail, 0, TAIL, size - TAIL);
    return /\.gif$/i.test(file) ? tail[TAIL - 1] === 0x3b : tail.toString('latin1', 4, 8) === 'IEND';
  } finally {
    closeSync(fd);
  }
}

function filesIn(dir: string, depth: number): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return []; // Arbeitsordner gibt es gerade nicht
  }
  return entries.flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return depth > 0 ? filesIn(file, depth - 1) : [];
    return SKETCH_FILE.test(entry.name) ? [file] : [];
  });
}

const titleOf = (rel: string): string => rel.replace(/\.\w+$/, '').replace(/[-_/]+/g, ' ').trim();

/** Kopiert ein Arbeitsbild klein nach .preview/sketches/; liefert den Dateinamen. */
async function keep(paths: Paths, source: string, nr: number): Promise<string> {
  const incoming = path.join(paths.sketches, `eingang-E${nr}`);
  const small = await shrink(source, incoming, SKETCH_WIDTH);
  const ext = path.extname(small ?? source).toLowerCase();
  if (!small) copyFileSync(source, `${incoming}${ext}`);
  const name = `E${nr}${ext}`;
  renameSync(`${incoming}${ext}`, path.join(paths.sketches, name));
  return name;
}

/** Übernimmt ein Arbeitsbild, wenn es neu oder geändert, fertig geschrieben und nicht schon als Stück gezeigt ist. */
async function adopt(paths: Paths, dir: string, file: string, now: number): Promise<boolean> {
  const rel = path.relative(path.join(paths.root, dir), file).replaceAll('\\', '/');
  const key = `${dir}/${rel}`;
  const { size, mtimeMs } = statSync(file);
  const { state } = read(paths);
  const old = state.sketches[key];
  if (old?.time === mtimeMs || !finished(file, size, mtimeMs, now)) return false;
  const sum = sumOf(file);
  if (Object.values(state.versions).some((list) => list.some((v) => v.sum === sum))) return false;
  mkdirSync(paths.sketches, { recursive: true });
  const nr = old?.nr ?? change(paths, (data) => data.state.nextSketch++);
  const sketch: Sketch = { nr, file: await keep(paths, file, nr), title: titleOf(rel), time: mtimeMs };
  change(paths, (data) => void (data.state.sketches[key] = sketch));
  return true;
}

/** Schon geprüfte Dateien mit ihrer Zeit, damit ein Lauf nur Neues liest. */
export type Seen = Map<string, number>;

/** Geht die Arbeitsordner einmal durch; liefert die Zahl der übernommenen Bilder. */
export async function collect(paths: Paths, seen: Seen, dirs = SKETCH_DIRS, now = Date.now()): Promise<number> {
  let count = 0;
  for (const dir of dirs) {
    for (const file of filesIn(path.join(paths.root, dir), MAX_DEPTH)) {
      try {
        const time = statSync(file).mtimeMs;
        if (seen.get(file) === time || now - time < QUIET_MS) continue;
        if (await adopt(paths, dir, file, now)) count++;
        seen.set(file, time);
      } catch {
        // wird gerade geschrieben oder gelöscht: nächster Lauf
      }
    }
  }
  return count;
}
