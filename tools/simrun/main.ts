// Einstieg der Aufgaben im Namensraum `balance`: `bun tools/simrun/main.ts <aufgabe> [Schalter]` (Logik: app.ts).

import path from 'node:path';
import { main } from './app';

const abort = new AbortController();
// Ein zweites Strg+C ändert nichts: Die Frist beendet die EXE in jedem Fall. Stirbt dieses Programm hart, schließt sich
// stdin der EXE und sie bricht selbst ab.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP'] as const) process.on(signal, () => abort.abort());

const root = path.resolve(import.meta.dirname, '..', '..');
void main(process.argv.slice(2), { root, write: (line) => console.log(line), signal: abort.signal }).then((code) => {
  process.exitCode = code;
});
