// Nur für Tests: Wegwerf-Ordner unter .work/tmp (Schreiben nur im Repo).
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';

const BASIS = path.resolve(import.meta.dirname, '../../.work/tmp');

export function wegwerf(name: string): { wurzel: string; weg: () => void } {
  mkdirSync(BASIS, { recursive: true });
  const wurzel = mkdtempSync(path.join(BASIS, `paint-${name}-`));
  return { wurzel, weg: () => rmSync(wurzel, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) };
}
