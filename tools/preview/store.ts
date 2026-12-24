// Speicher der Vorschau (B-1331). codes.json ist eingecheckt und hält je Stück Code, Name, Titel, Teil und Gruppe;
// .preview/ ist nicht eingecheckt und hält Fassungen, Medien, Skizzen und Wünsche. Eine Nummer gibt es nur einmal und
// sie ändert sich nie; jede Fassung bleibt als eigene Datei erhalten.

import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Codes, State } from './parts';

/** Skizzen zählen getrennt ab hier, damit E501 nie mit einem Stück verwechselt wird. */
const FIRST_SKETCH = 501;
const LOCK_WAIT_MS = 50;
const LOCK_TRIES = 400;
const RENAME_TRIES = 20;
const BUSY = new Set(['EPERM', 'EBUSY', 'EACCES']);
/** Älter als das ist eine Sperre nur noch der Rest eines abgebrochenen Laufs. */
const LOCK_STALE_MS = 20_000;

export interface Paths {
  root: string;
  codes: string;
  state: string;
  media: string;
  sketches: string;
  lock: string;
}

export interface Data {
  codes: Codes;
  state: State;
}

export function pathsIn(root: string): Paths {
  const data = path.join(root, '.preview');
  return {
    root,
    codes: path.join(root, 'tools', 'preview', 'codes.json'),
    state: path.join(data, 'state.json'),
    media: path.join(data, 'media'),
    sketches: path.join(data, 'sketches'),
    lock: path.join(data, '.lock'),
  };
}

const readJson = <T>(file: string): Partial<T> => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Partial<T>) : {});

/** Führt beide Dateien zusammen: Ein zurückgesetztes codes.json verliert keine Stücke und vergibt keine Nummer doppelt. */
function reunite(codes: Codes, state: State): Data {
  const known = new Set(codes.pieces.map((p) => p.code));
  const pieces = [...codes.pieces, ...state.pieces.filter((p) => !known.has(p.code))];
  const numbers = [...pieces.map((p) => p.code), ...Object.keys(state.versions)].map((code) => Number(code.slice(1)));
  return { codes: { next: Math.max(codes.next, ...numbers.map((n) => n + 1)), pieces }, state };
}

export function read(paths: Paths): Data {
  const codes = { next: 1, pieces: [], ...readJson<Codes>(paths.codes) };
  const empty = { pieces: [], versions: {}, sketches: {}, nextSketch: FIRST_SKETCH, wishes: [], nextWish: 1 };
  return reunite(codes, { ...empty, ...readJson<State>(paths.state) });
}

/** Ein Stück je Zeile: neue Codes ergeben kleine Diffs. */
export function codesJson(codes: Codes): string {
  const lines = codes.pieces.map((p) => `    ${JSON.stringify(p)}`).join(',\n');
  return `{\n  "next": ${codes.next},\n  "pieces": [\n${lines}\n  ]\n}\n`;
}

const sleep = (ms: number): void => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function dropStaleLock(lock: string): void {
  try {
    if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) rmdirSync(lock);
  } catch {
    // inzwischen frei
  }
}

function acquire(lock: string): void {
  mkdirSync(path.dirname(lock), { recursive: true });
  for (let i = 0; i < LOCK_TRIES; i++) {
    try {
      mkdirSync(lock);
      return;
    } catch {
      dropStaleLock(lock);
      sleep(LOCK_WAIT_MS);
    }
  }
  throw new Error('Speicher der Vorschau bleibt gesperrt (.preview/.lock)');
}

/** Tauscht die Datei aus. Windows hält eine eben geschriebene Datei manchmal kurz fest (Virenscanner), dann noch einmal. */
export function replace(from: string, to: string, rename: typeof renameSync = renameSync): void {
  for (let i = 0; ; i++) {
    try {
      return rename(from, to);
    } catch (e) {
      if (i >= RENAME_TRIES || !BUSY.has((e as NodeJS.ErrnoException).code ?? '')) throw e;
      sleep(LOCK_WAIT_MS);
    }
  }
}

/** Schreibt über eine Nachbardatei, damit Leser nie einen halben Stand sehen; Gleiches bleibt unberührt. */
export function writeWhole(file: string, text: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.neu`, text);
  replace(`${file}.neu`, file);
}

/** Führt `act` allein aus: Mehrere Prozesse dürfen gleichzeitig einstellen. */
export function locked<T>(paths: Paths, act: () => T): T {
  acquire(paths.lock);
  try {
    return act();
  } finally {
    rmdirSync(paths.lock);
  }
}

/** Ändert Codes und Zustand unter der Sperre. */
export function change<T>(paths: Paths, act: (data: Data) => T): T {
  return locked(paths, () => {
    const data = read(paths);
    const result = act(data);
    data.state.pieces = data.codes.pieces;
    writeWhole(paths.codes, codesJson(data.codes));
    writeWhole(paths.state, `${JSON.stringify(data.state, null, 1)}\n`);
    return result;
  });
}
