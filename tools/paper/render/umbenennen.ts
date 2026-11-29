// Umbenennen mit Geduld (B-1305): unter Windows hält ein Virenscanner frische Dateien kurz offen, dann scheitert das
// Umbenennen mit EPERM, EBUSY oder EACCES. Nach ein paar Versuchen bleibt der Fehler.
import { renameSync } from 'node:fs';

export type Umbenennen = (alt: string, neu: string) => void;

const VORUEBERGEHEND = new Set(['EPERM', 'EBUSY', 'EACCES']);
/** Zusammen gut zwei Sekunden Wartezeit. */
const VERSUCHE = 10;

const schlafe = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function umbenennenGeduldig(alt: string, neu: string, einmal: Umbenennen = renameSync, warte: (ms: number) => unknown = schlafe) {
  for (let versuch = 1; ; versuch++) {
    try {
      einmal(alt, neu);
      return;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code ?? '';
      if (versuch >= VERSUCHE || !VORUEBERGEHEND.has(code)) throw e;
      warte(versuch * 50);
    }
  }
}
