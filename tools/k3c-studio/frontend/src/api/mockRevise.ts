import type { ReviseBackend, ReviseState } from './typesRevise';

// Erfundener Lauf: nach zwei Abfragen ist der Vorschlag da. „Fehler“ im Prompt lehnt ab, „nichts“ ändert nichts.

const LEER: ReviseState = { phase: 'idle', lauf: 0, id: '', seconds: 0, model: '', felder: [], animationen: [], vorbilder: [], fehler: null, antwort: '' };
const BILD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export function mockRevise(): ReviseBackend {
  let stand = LEER;
  let ziel = LEER;
  let abfragen = 0;
  let laeufe = 0;
  return {
    reviseStart: async (id, _teil, text, vorbilder) => {
      if (stand.phase === 'running') throw new Error('Es läuft schon ein Auftrag');
      const basis = { ...LEER, lauf: ++laeufe, id, model: 'Qwen3.5-4B-Q4_K_M.gguf', vorbilder, antwort: '{"material":[],"ton":[]}' };
      if (text.includes('Fehler')) ziel = { ...basis, phase: 'rejected', fehler: { feld: 'teile.kopf', regel: 'ausserhalb-auswahl', text: 'Änderung außerhalb des gewählten Teils' } };
      else if (text.includes('nichts')) ziel = { ...basis, phase: 'unchanged' };
      else ziel = { ...basis, phase: 'proposal', animationen: ['idle'], felder: [{ pfad: 'teile[0].lagen[0].material', alt: 'koenigsrot', neu: 'koenigsblau' }] };
      abfragen = 0;
      stand = { ...basis, phase: 'running' };
    },
    reviseStatus: async () => {
      if (stand.phase === 'running' && ++abfragen >= 2) stand = { ...ziel, seconds: 7.5 };
      return stand;
    },
    reviseCancel: async () => {
      stand = LEER;
    },
    reviseFrame: async () => BILD,
    reviseApply: async (lauf) => {
      if (stand.phase !== 'proposal' || stand.lauf !== lauf) throw new Error('Diesen Vorschlag gibt es nicht mehr');
      stand = LEER;
    },
    reviseDiscard: async () => {
      stand = LEER;
    },
  };
}
