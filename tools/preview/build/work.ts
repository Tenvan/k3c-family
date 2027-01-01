// Arbeitsordner und Kindprozesse eines Baus (B-1569): Beides verschwindet mit ihm, auch bei einem Fehler und bei Strg+C.

import type { ChildProcess } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const PREFIX = 'bau-';
const SIGNALS = { SIGINT: 130, SIGTERM: 143 } as const;
/** Windows gibt Dateien beendeter Prozesse verzögert frei; bun beachtet `maxRetries` nicht, darum eigene Versuche. */
const TRIES = 20;
const PAUSE_MS = 150;

const children = new Set<ChildProcess>();

/** Merkt sich einen Prozess, damit ein Abbruch ihn mitnimmt. */
export function tracked(child: ChildProcess): void {
  children.add(child);
  child.once('close', () => children.delete(child));
  child.once('error', () => children.delete(child));
}

export const workDir = (repo: string, pid = process.pid): string => path.join(repo, '.work', 'vorschau', `${PREFIX}${pid}`);

const pause = (): void => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAUSE_MS);

/** Löscht einen eigenen Ordner; was gesperrt ist, bleibt liegen und bricht nichts ab. */
export function clear(dir: string, say?: (line: string) => void, tries = TRIES): void {
  for (let left = tries; ; left--) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch (e) {
      if (left <= 1) return say?.(`🧹 ${dir} bleibt liegen: ${(e as Error).message}`);
      pause();
    }
  }
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM'; // läuft, gehört aber jemand anderem
  }
}

/** Ordner abgebrochener Baue, deren Prozess nicht mehr läuft. Sie werden nur gemeldet, nie gelöscht. */
export function leftovers(repo: string): string[] {
  const dir = path.dirname(workDir(repo));
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /^bau-\d+$/.test(name) && !alive(Number(name.slice(PREFIX.length))))
    .map((name) => path.join(dir, name));
}

/** Führt `act` aus und räumt `dir` danach in jedem Fall weg. */
export async function within<T>(dir: string, act: () => Promise<T>, say?: (line: string) => void): Promise<T> {
  const stop = (signal: NodeJS.Signals): void => {
    for (const child of children) child.kill();
    clear(dir, say);
    process.exit(SIGNALS[signal as keyof typeof SIGNALS]);
  };
  const names = Object.keys(SIGNALS) as NodeJS.Signals[];
  for (const name of names) process.once(name, stop);
  try {
    return await act();
  } finally {
    for (const name of names) process.off(name, stop);
    clear(dir, say);
  }
}
