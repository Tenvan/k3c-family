// Verteilt die Stimmen auf mehrere Rechenfäden. Die Reihenfolge der Antworten ändert das Ergebnis nicht.
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import type { Stereo } from './dsp/core';
import type { Auftrag } from './voices';
import type { Arbeit } from './worker';

/** Fäden für den Klang; der Rest bleibt für die Arbeit am PC. */
const FAEDEN = Number(process.env.K3C_SOUND_JOBS) || Math.max(1, Math.min(8, availableParallelism() - 4));

interface Wartend { arbeit: Arbeit; ja: (s: Stereo) => void; nein: (e: Error) => void }
interface Faden { w: Worker; o?: Wartend }
const schlange: Wartend[] = [], faeden: Faden[] = [];
let zaehler = 0;

function neuerFaden(): Faden {
  const f: Faden = { w: new Worker(new URL('./worker.ts', import.meta.url)) };
  f.w.on('message', (m: Stereo) => { const o = f.o; f.o = undefined; o?.ja({ l: m.l, r: m.r }); verteile(); });
  f.w.on('error', (e: Error) => { const o = f.o; f.o = undefined; faeden.splice(faeden.indexOf(f), 1); o?.nein(e); verteile(); });
  return f;
}

function verteile(): void {
  while (schlange.length > 0) {
    let f = faeden.find((x) => !x.o);
    if (!f) {
      if (faeden.length >= FAEDEN) return;
      faeden.push(f = neuerFaden());
    }
    f.o = schlange.shift();
    f.w.postMessage(f.o?.arbeit);
  }
}

const gib = (arbeit: Arbeit) => new Promise<Stereo>((ja, nein) => { schlange.push({ arbeit, ja, nein }); verteile(); });

/** Rechnet eine Stimme über n Abtastwerte. */
export const stimme = (auftrag: Auftrag, n: number): Promise<Stereo> => gib({ nr: ++zaehler, stimme: auftrag, n });
/** Rechnet einen Naturklang nach seinem Rezept. */
export const natur = (name: string): Promise<Stereo> => gib({ nr: ++zaehler, natur: name });
/** Rechnet den Klang einer Fertigkeit. */
export const zauber = (id: string): Promise<Stereo> => gib({ nr: ++zaehler, zauber: id });
/** Rechnet ein kurzes Signal (Menü, Münze, Bau). */
export const signal = (name: string): Promise<Stereo> => gib({ nr: ++zaehler, signal: name });
/** Beendet alle Fäden, sonst bliebe der Prozess offen. */
export const feierabend = (): void => { for (const f of faeden.splice(0)) void f.w.terminate(); };
