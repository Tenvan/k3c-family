// Spiel-EXE finden, starten und abbrechen. Orte und Frische wie im Studio (`gameexe/find.rs`), Abbruch wie `gameexe/run.rs`:
// stdin schließen (die EXE bricht mit `--stop-stdin` selbst ab), nach der Frist nur den eigenen Prozessbaum beenden.

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { EXIT, RunFail } from './common';

export const BUILD_COMMAND = 'task build';

/** Programm mit festen ersten Argumenten (nur Tests brauchen welche) und Arbeitsordner. */
export interface Exe { file: string; pre: string[]; cwd: string }

const CANDIDATES = [
  ['rust/target/release/k3c-game.exe', '.'],
  ['dist/k3c-game/k3c-game.exe', 'dist/k3c-game'],
] as const;

/** Die jüngste Quelle (`*.rs`, `Cargo.toml`, `Cargo.lock`), die jünger als die EXE ist. */
function newerSource(root: string, built: number): string | undefined {
  let latest = built;
  let found: string | undefined;
  const consider = (file: string): void => {
    const time = statSync(file).mtimeMs;
    if (time > latest) [latest, found] = [time, file];
  };
  const walk = (dir: string): void => {
    for (const entry of existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'target') walk(full);
      } else if (entry.name.endsWith('.rs') || entry.name === 'Cargo.toml') consider(full);
    }
  };
  const lock = path.join(root, 'rust', 'Cargo.lock');
  if (existsSync(lock)) consider(lock);
  walk(path.join(root, 'rust', 'crates'));
  return found && path.relative(root, found).replaceAll('\\', '/');
}

/** Die erste frische EXE des Checkouts; fehlt sie oder ist sie veraltet, nennt der Fehler den Bau-Befehl. */
export function findExe(root: string): Exe {
  let stale = '';
  for (const [rel, dir] of CANDIDATES) {
    const file = path.join(root, rel);
    if (!existsSync(file)) continue;
    const source = newerSource(root, statSync(file).mtimeMs);
    if (!source) return { file, pre: [], cwd: path.join(root, dir) };
    stale ||= `❌ natives Spiel ist veraltet (${source} ist jünger als ${rel}) – erst bauen: ${BUILD_COMMAND}`;
  }
  throw new RunFail(stale || `❌ natives Spiel fehlt (${CANDIDATES[0][0]}) – erst bauen: ${BUILD_COMMAND}`, EXIT.failed);
}

/** Eine JSON-Zeile der EXE. */
export interface ExeEvent { event: string; done?: number; total?: number; text?: string; message?: string; report?: unknown }

export interface Start {
  exe: Exe;
  args: string[];
  limitMs: number;
  graceMs: number;
  /** Abbruch von außen (Strg+C). */
  signal: AbortSignal;
  onEvent: (e: ExeEvent) => void;
  onError: (line: string) => void;
}

/** Beendet den Prozessbaum von `child`, solange er läuft; fremde Prozesse erreicht das nicht. */
function killTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform !== 'win32') {
    try {
      process.kill(-child.pid, 'SIGKILL'); // die eigene Prozessgruppe (`detached` in runExe), also samt Kindern
    } catch {
      child.kill('SIGKILL');
    }
    return;
  }
  const taskkill = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe');
  const kill = spawn(taskkill, ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  kill.on('error', () => child.kill());
}

function readEvent(line: string): ExeEvent | undefined {
  try {
    const value = JSON.parse(line) as ExeEvent;
    return typeof value?.event === 'string' ? value : undefined;
  } catch {
    return undefined; // die EXE schreibt nur JSON-Zeilen; anderes zählt nicht
  }
}

/** Startet die EXE ohne Shell und wartet auf ihr Ende. Exit 0 zählt auch, wenn der Abbruch gleichzeitig kam. */
export async function runExe(s: Start): Promise<void> {
  if (s.signal.aborted) throw new RunFail('🛑 abgebrochen', EXIT.aborted);
  // außer unter Windows eine eigene Prozessgruppe, damit killTree auch die Kinder erreicht
  const child = spawn(s.exe.file, [...s.exe.pre, ...s.args], { cwd: s.exe.cwd, stdio: 'pipe', detached: process.platform !== 'win32' });
  let failure = '';
  let stopped = '';
  let force: NodeJS.Timeout | undefined;
  const stop = (why: string): void => {
    if (stopped) return;
    stopped = why;
    child.stdin.end();
    force = setTimeout(() => killTree(child), s.graceMs);
  };
  const onAbort = (): void => stop('🛑 abgebrochen');
  const limit = setTimeout(() => stop('⏳ Zeitgrenze erreicht, Lauf abgebrochen'), s.limitMs);
  s.signal.addEventListener('abort', onAbort);
  child.stdin.on('error', () => undefined); // die EXE darf stdin vor uns schließen
  createInterface({ input: child.stdout }).on('line', (line) => {
    const event = readEvent(line);
    if (!event) return;
    if (event.event === 'error') failure = event.message ?? '';
    s.onEvent(event);
  });
  createInterface({ input: child.stderr }).on('line', s.onError);
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    if (code === 0) return;
    if (stopped || code === EXIT.aborted) throw new RunFail(stopped || '🛑 abgebrochen', EXIT.aborted);
    throw new RunFail(`❌ Lauf gescheitert: ${failure || `Exit ${code}`}`, EXIT.failed);
  } catch (e) {
    if (e instanceof RunFail) throw e;
    throw new RunFail(`❌ Spiel-EXE nicht gestartet: ${(e as Error).message}`, EXIT.failed);
  } finally {
    clearTimeout(limit);
    clearTimeout(force);
    s.signal.removeEventListener('abort', onAbort);
  }
}
