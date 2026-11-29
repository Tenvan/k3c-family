import { useCallback, useEffect, useState } from 'react';
import { backend } from '../../api';
import type { ReviseState } from '../../api/typesRevise';

const POLL_MS = 700;
export const fehlerText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Stand des Laufs, solange er läuft nachgeladen; `tun` führt eine Aktion aus und lädt neu. */
export function useRevise() {
  const [stand, setStand] = useState<ReviseState | null>(null);
  const [fehler, setFehler] = useState('');
  const lade = useCallback(() => backend.reviseStatus().then(setStand, (e) => setFehler(fehlerText(e))), []);
  const tun = useCallback(async (aktion: () => Promise<unknown>) => {
    setFehler('');
    let geklappt = true;
    try {
      await aktion();
    } catch (e) {
      setFehler(fehlerText(e));
      geklappt = false;
    }
    await lade();
    return geklappt;
  }, [lade]);
  useEffect(() => {
    void lade();
  }, [lade]);
  const laeuft = stand?.phase === 'running' || stand?.phase === 'applying';
  useEffect(() => {
    if (!laeuft) return undefined;
    const timer = setInterval(() => void lade(), POLL_MS);
    return () => clearInterval(timer);
  }, [laeuft, lade]);
  return { stand, fehler, tun };
}

/** `@id`-Verweise im Prompt, jeder einmal (wie das Backend). */
export const verweise = (text: string) => [...new Set([...text.matchAll(/@([a-z0-9-]+)/g)].map((m) => m[1]))];
