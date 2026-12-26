// Ablage eines Laufs: Eingabe und Ausgabe liegen in `.work/simrun/<pid>-<zeit>/`, erst der fertige Bericht zieht nach
// `reports/`. Ein abgebrochener Lauf hinterlässt dort nichts.

import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { EXIT, RunFail, timeStamp } from './common';
import type { Spec } from './options';

/** So viele Läufe gleichzeitig je Checkout wie im Studio (`MAX_PER_ROOT`). */
export const MAX_RUNS = 2;

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Räumt Ordner toter Läufe weg und zählt die lebenden. */
function sweep(base: string): number {
  let running = 0;
  for (const name of existsSync(base) ? readdirSync(base) : []) {
    const pid = Number(/^(\d+)-/.exec(name)?.[1]);
    if (pid && alive(pid)) running += 1;
    else rmSync(path.join(base, name), { recursive: true, force: true });
  }
  return running;
}

/** Nächste freie Lauf-ID wie im Studio: Ordner `reports/simtest-run-<n>`; Nummern laufender Läufe sind schon vergeben. */
function nextRun(root: string): number {
  const reports = path.join(root, 'reports');
  const base = path.join(root, '.work', 'simrun');
  const names = [reports, ...(existsSync(base) ? readdirSync(base).map((n) => path.join(base, n)) : [])]
    .flatMap((dir) => (existsSync(dir) ? readdirSync(dir) : []));
  const used = names.map((n) => Number(/^simtest-run-(\d+)$/.exec(n)?.[1] ?? 0));
  return Math.max(0, ...used) + 1;
}

/** Umbenennen mit wenigen Versuchen: Der Virenscanner hält frische Dateien kurz offen. */
async function move(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      renameSync(from, to);
      return;
    } catch (e) {
      if (attempt === 10 || existsSync(to)) throw e;
      await sleep(100 * attempt);
    }
  }
}

export class Stage {
  /** Berichtsordner in Arbeit; er heißt schon wie der Lauf, weil die EXE den Namen in den Bericht schreibt. */
  readonly out: string;
  private constructor(private readonly root: string, private readonly dir: string, private run: number) {
    this.out = path.join(dir, `simtest-run-${run}`);
  }

  static open(root: string): Stage {
    const base = path.join(root, '.work', 'simrun');
    if (sweep(base) >= MAX_RUNS) throw new RunFail(`🚫 es laufen schon ${MAX_RUNS} Läufe in diesem Checkout`, EXIT.failed);
    const stage = new Stage(root, path.join(base, `${process.pid}-${timeStamp()}-${Math.random().toString(36).slice(2, 8)}`), nextRun(root));
    mkdirSync(stage.out, { recursive: true });
    return stage;
  }

  /** Eingabe-JSON der EXE; nie über die Befehlszeile. */
  input(value: unknown): string {
    const file = path.join(this.dir, 'input.json');
    writeFileSync(file, JSON.stringify(value));
    return file;
  }

  /** Trägt Label, Lauf-ID und Auftrag vorn in den Bericht ein wie das Studio (`simrun/stamp.rs`); der Rest bleibt, wie er ist. */
  stamp(spec: Spec): void {
    for (const name of readdirSync(this.out).filter((n) => /^(balance|tuning)-.*\.json$/.test(n))) {
      const file = path.join(this.out, name);
      const stamp = JSON.stringify({ label: 'offline·balance', runId: `run-${this.run}`, spec }, null, 2);
      writeFileSync(file, readFileSync(file, 'utf8').replace(/^\s*\{(?=\s*")/, () => `${stamp.slice(0, -2)},`));
    }
  }

  /** Legt den fertigen Ordner als `reports/simtest-run-<n>` ab; belegt ihn ein anderer Lauf, die nächste freie Nummer. */
  async publish(): Promise<string> {
    if (!readdirSync(this.out).length) throw new RunFail('❌ der Lauf hat keinen Bericht geschrieben', EXIT.failed);
    mkdirSync(path.join(this.root, 'reports'), { recursive: true });
    for (;;) {
      const rel = `reports/simtest-run-${this.run}`;
      try {
        await move(this.out, path.join(this.root, rel));
        return rel;
      } catch (e) {
        if (!existsSync(path.join(this.root, rel))) throw e;
        this.run = nextRun(this.root);
      }
    }
  }

  /** Legt ein einzelnes Ergebnis fertig unter `reports/<name>.json` ab; ist der Name inzwischen belegt, mit `-2`, `-3` … */
  publishFile(name: string, value: unknown): string {
    const file = path.join(this.dir, 'result.json');
    writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
    mkdirSync(path.join(this.root, 'reports'), { recursive: true });
    for (let nr = 1; ; nr += 1) {
      const rel = `reports/${name}${nr === 1 ? '' : `-${nr}`}.json`;
      try {
        // Umbenennen ersetzte unter Windows still einen vorhandenen Bericht; COPYFILE_EXCL lehnt das ab
        copyFileSync(file, path.join(this.root, rel), constants.COPYFILE_EXCL);
        return rel;
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      }
    }
  }

  close(): void {
    rmSync(this.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}
