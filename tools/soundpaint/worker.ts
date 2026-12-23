// Rechenfaden: bekommt Stimmen oder Naturklänge als Auftrag und schickt das fertige Signal zurück.
import { parentPort } from 'node:worker_threads';
import { baue } from './nature/recipes';
import { spiele, type Auftrag } from './voices';

export type Arbeit = { nr: number; stimme: Auftrag; n: number } | { nr: number; natur: string };

parentPort?.on('message', (a: Arbeit) => {
  const s = 'natur' in a ? baue(a.natur) : spiele(a.stimme, a.n);
  parentPort?.postMessage({ nr: a.nr, l: s.l, r: s.r }, [s.l.buffer, s.r.buffer] as ArrayBuffer[]);
});
