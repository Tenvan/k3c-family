// Gemeinsames von tools/simrun: Fehler mit Exit-Code, Sperre, Namen und Pfade.

import { existsSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

/** Exit-Codes wie `k3c-game sim` (docs/standards/k3c-game-laeufe.md). */
export const EXIT = { ok: 0, failed: 1, usage: 2, aborted: 130 } as const;

/** Ein erwarteter Fehler: eine Zeile für Menschen und ein Exit-Code. */
export class RunFail extends Error {
  constructor(message: string, readonly code: number = EXIT.usage) {
    super(message);
  }
}

/** Der Schalter, der die Sperre für genau einen Aufruf aufhebt; keine Umgebungsvariable, nichts merkt ihn sich. */
export const UNLOCK = '--entsperrt';

/** Sim-Sperre wie im Studio (`simtest_lock.rs`, B-788): ohne Schalter startet nichts. */
export function checkLock(unlocked: boolean, task: string): void {
  if (unlocked) return;
  throw new RunFail(
    `🔒 ${task} abgelehnt: Simulationen und Balancing sind bis auf Widerruf gesperrt (Beschluss 🧑 2026-11-11, `
      + `docs/arbeitsweise.md › Sim, Balance und Gen); kein Lauf gestartet. Aufheben nur durch 🧑, dann je Aufruf mit ${UNLOCK}`,
  );
}

const NAME = /^[A-Za-z0-9_-]{1,40}$/;
/** Ein Teil eines Pfads: kein führender Punkt, keine Sonderzeichen; `+` steht in Bot-Mischungen der Replay-Namen. */
const PART = /^[A-Za-z0-9_-][A-Za-z0-9_.+-]*$/;

/** Name eines Berichts oder einer Baseline: Buchstaben, Ziffern, `_` und `-`, höchstens 40 Zeichen. */
export function checkName(what: string, name: string): string {
  if (!NAME.test(name)) {
    throw new RunFail(`🚫 ${what} ${JSON.stringify(name)}: Buchstaben, Ziffern, _ und -, höchstens 40 Zeichen`);
  }
  return name;
}

/** Relativer Pfad aus sauberen Teilen; absolute Pfade, `..` und Sonderzeichen lehnt er ab. */
export function checkRelative(what: string, rel: string): string {
  const parts = rel.replaceAll('\\', '/').split('/');
  if (rel.includes('..') || !parts.every((p) => PART.test(p))) {
    throw new RunFail(`🚫 ${what} ${JSON.stringify(rel)}: nur ein Pfad im Repo ohne „..“, Laufwerk und Sonderzeichen`);
  }
  return parts.join('/');
}

/** Eine vorhandene Datei unter `base`; auch über Links hinweg verlässt sie `base` nicht. */
export function fileInside(base: string, what: string, rel: string): string {
  const full = path.join(base, checkRelative(what, rel));
  if (!existsSync(full) || !statSync(full).isFile()) throw new RunFail(`🚫 ${what} ${rel} gibt es nicht`);
  const real = path.relative(realpathSync(base), realpathSync(full));
  if (real.startsWith('..') || path.isAbsolute(real)) { // absolut: ein Link auf ein anderes Laufwerk
    throw new RunFail(`🚫 ${what} ${rel} liegt außerhalb`);
  }
  return full;
}

/** Zeit für Dateinamen, `JJJJMMTT-hhmmss` in UTC wie bei der Spiel-EXE. */
export function timeStamp(now = new Date()): string {
  return now.toISOString().slice(0, 19).replaceAll(/[-:]/g, '').replace('T', '-');
}
