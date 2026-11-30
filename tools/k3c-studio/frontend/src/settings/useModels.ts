import { useCallback, useEffect, useState } from 'react';
import { backend } from '../api';
import type { ModelsStatus, ModelTest } from '../api/typesModels';

const POLL_MS = 800;
const text = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Zustand der Seite: Stand der Modelle (während eines Downloads nachgeladen), letzter Fehler, Testlauf. */
export function useModels() {
  const [status, setStatus] = useState<ModelsStatus | null>(null);
  const [error, setError] = useState('');
  const [test, setTest] = useState<ModelTest | 'running' | null>(null);

  const load = useCallback(() => backend.modelsStatus().then(setStatus, (e) => setError(text(e))), []);

  /** Aktion ausführen, Fehler zeigen, Stand neu laden. */
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
    } catch (e) {
      setError(text(e));
    }
    await load();
  }, [load]);

  const runTest = useCallback(() => {
    setTest('running');
    setError('');
    backend.modelsTest().then(setTest, (e) => {
      setTest(null);
      setError(text(e));
    });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loading = [...(status?.available ?? []), ...(status?.runtimes ?? [])].some((m) => m.state === 'running');
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [loading, load]);

  return { status, error, test, run, runTest };
}

export const mb = (n: number) => `${n.toLocaleString('de-DE')} MB`;
