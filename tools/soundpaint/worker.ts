// Rechenfaden: bekommt Stimmen, Naturklänge, Zauber oder Signale als Auftrag und schickt das fertige Signal zurück.
import { parentPort } from 'node:worker_threads';
import { baue } from './nature/recipes';
import { baueSignal } from './cues/recipes';
import { baueZauber } from './spells/recipes';
import { spiele, type Auftrag } from './voices';

export type Arbeit = { nr: number; stimme: Auftrag; n: number } | { nr: number; natur: string } | { nr: number; zauber: string } | { nr: number; signal: string };

parentPort?.on('message', (a: Arbeit) => {
  const s = 'natur' in a ? baue(a.natur) : 'zauber' in a ? baueZauber(a.zauber) : 'signal' in a ? baueSignal(a.signal) : spiele(a.stimme, a.n);
  parentPort?.postMessage({ nr: a.nr, l: s.l, r: s.r }, [s.l.buffer, s.r.buffer] as ArrayBuffer[]);
});
