// Nur für Tests: Wegwerf-Ordner unter .work/tmp mit eigenem Speicher der Vorschau.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathsIn, type Paths } from './store';

const BASE = path.resolve(fileURLToPath(new URL('../../.work/tmp', import.meta.url)));
/** Kleinstes gültiges PNG (1 × 1 Punkt); ein Anhang vor IEND ist nicht nötig, der Test hängt Unterschiede hinten an. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

export interface Box {
  root: string;
  paths: Paths;
  /** legt ein PNG an; anderer `mark` ergibt anderen Inhalt */
  image: (name: string, mark?: string) => string;
  remove: () => void;
}

export function box(): Box {
  mkdirSync(BASE, { recursive: true });
  const root = mkdtempSync(path.join(BASE, 'preview-'));
  const image = (name: string, mark = ''): string => {
    const file = path.join(root, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, Buffer.concat([PNG, Buffer.from(mark)]));
    return file;
  };
  return { root, paths: pathsIn(root), image, remove: () => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) };
}
