// Aufgaben des Namensraums `balance`: prüfen, Spiel-EXE starten, fertigen Bericht ablegen. Gerechnet wird nur in
// `k3c-game sim …` (docs/standards/k3c-game-laeufe.md); hier steht keine Regel und kein Spielwert.

import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { checkLock, checkName, EXIT, fileInside, RunFail, timeStamp, UNLOCK } from './common';
import { findExe, runExe, type Exe, type ExeEvent } from './exe';
import {
  int, levelInput, matrixArgs, parse, sensitivityArgs, str, targetArgs, targetSpec, viewOf, type Spec, type Values,
} from './options';
import { baselineFile, listBaselines, listReports, listSaves, readReport, reportFile, saveBaseline } from './reports';
import { Stage } from './stage';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
/** Zeitgrenzen wie im Studio: Balancing und Fenster 60 min, Wiedergabe 10 min, einzelner Lauf und Level 2 min. */
export const LIMITS = { balance: 60 * MINUTE, head: 60 * MINUTE, replay: 10 * MINUTE, engine: 120 * SECOND } as const;
const GRACE = 5 * SECOND;
const MAX_REPLAY_BYTES = 64 * 1024 * 1024;

export interface Env {
  root: string;
  write: (line: string) => void;
  signal: AbortSignal;
  /** Tests: Attrappe statt Spiel-EXE und kurze Fristen. */
  exe?: () => Exe;
  limitMs?: number;
  graceMs?: number;
}

/** Ein geprüfter Aufruf von `k3c-game sim <sub>`. */
interface Call { sub: string; input: unknown; args: string[]; head?: boolean; speed?: number; limitMs: number }

/** Die Argumente der EXE; `--data` ist immer der Daten-Ordner des Checkouts. */
export function exeArgs(root: string, input: string, c: Call): string[] {
  const view = c.head ? ['--window', ...(c.speed ? [`--speed=${c.speed}`] : [])] : [];
  return ['sim', c.sub, '--input', input, '--data', path.join(root, 'data'), '--stop-stdin', ...view, ...c.args];
}

/** Meldet Fortschritt höchstens alle zehn Sekunden und am Ende. */
function progress(env: Env): (e: ExeEvent) => void {
  let last = 0;
  return (e) => {
    if (e.event !== 'progress' || (e.done !== e.total && Date.now() - last < 10 * SECOND)) return;
    last = Date.now();
    env.write(`⏳ ${e.done} von ${e.total} Läufen`);
  };
}

/** Öffnet die Ablage, startet die EXE und räumt in jedem Fall auf; `finish` legt den fertigen Bericht ab. */
async function start<T>(env: Env, build: (stage: Stage) => Call, finish: (stage: Stage, result?: ExeEvent) => Promise<T>): Promise<T> {
  const exe = (env.exe ?? (() => findExe(env.root)))();
  const stage = Stage.open(env.root);
  try {
    const call = build(stage);
    const report = progress(env);
    let result: ExeEvent | undefined;
    env.write(`🚀 k3c-game sim ${call.sub} gestartet, Zeitgrenze ${Math.round(call.limitMs / SECOND)} s`);
    await runExe({
      exe,
      args: exeArgs(env.root, stage.input(call.input), call),
      limitMs: env.limitMs ?? call.limitMs,
      graceMs: env.graceMs ?? GRACE,
      signal: env.signal,
      onEvent: (e) => {
        if (e.event === 'result') result = e;
        report(e);
      },
      onError: env.write,
    });
    return await finish(stage, result);
  } finally {
    stage.close();
  }
}

const limitOf = (v: Values): number => (int(v, 'minuten', 1, 600) ?? LIMITS.balance / MINUTE) * MINUTE;

/** Ein Balancing-Lauf mit eigenem Berichtsordner `reports/simtest-run-<n>/`. */
async function balance(env: Env, v: Values, args: (stage: Stage) => string[], spec?: Spec): Promise<void> {
  const limitMs = limitOf(v);
  const view = viewOf(v);
  const rel = await start(env, (stage) => ({ sub: 'balance', input: {}, args: args(stage), ...view, limitMs }), async (stage) => {
    if (spec) stage.stamp(spec);
    return stage.publish();
  });
  env.write(`💾 ${rel}`);
  for (const line of readReport(env.root, rel, false)) env.write(line);
}

async function targets(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('targets', argv);
  const spec = targetSpec(env.root, values);
  const base = path.join(env.root, spec.baseline ? baselineFile(spec.baseline) : 'testdata/balance/baseline.json');
  if (spec.baseline && !existsSync(base)) throw new RunFail(`🚫 Baseline ${spec.baseline} gibt es nicht; balance:baselines listet sie`);
  await balance(env, values, (stage) => [
    '--targets', '--progress', '--report-dir', stage.out, '--baseline', base, '--replay-dir', path.join(stage.out, 'replays'), ...targetArgs(spec),
  ], spec);
}

/** Wie `targets`, schreibt aber eine neue Baseline als Entwurf nach `reports/`, nie nach `testdata/`. */
async function baseline(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('targets', argv);
  const spec = targetSpec(env.root, values);
  if (spec.baseline || spec.tune) throw new RunFail('🚫 balance:baseline kennt weder --baseline noch --tune');
  await balance(env, values, (stage) => [
    '--targets', '--progress', '--write-baseline', '--baseline', path.join(stage.out, `balance-baseline-${timeStamp()}.json`), ...targetArgs(spec),
  ]);
  env.write('🔒 nach testdata/balance/baseline.json übernehmen nur mit Freigabe von 🧑 und Begründung im Commit');
}

async function matrix(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('run', argv);
  const args = matrixArgs(values);
  await balance(env, values, (stage) => [
    '--out', path.join(stage.out, `matrix-${timeStamp()}.json`), '--replay-dir', path.join(stage.out, 'replays'), ...args,
  ]);
}

async function sensitivity(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('sensitivity', argv);
  const args = sensitivityArgs(values);
  await balance(env, values, (stage) => ['--report-dir', stage.out, ...args]);
}

/** Name des Einzelberichts, geprüft bevor etwas startet: `--name` oder Art und Zeit; Vorhandenes bleibt. */
function resultName(env: Env, kind: string, v: Values): string {
  const name = v.name === undefined ? `${kind}-${timeStamp()}` : checkName('Name', str(v, 'name'));
  if (existsSync(path.join(env.root, 'reports', `${name}.json`))) throw new RunFail(`🚫 reports/${name}.json gibt es schon`);
  return name;
}

/** Ein einzelner Lauf: Text ausgeben und mit seiner Eingabe als `reports/<name>.json` ablegen. */
async function single(env: Env, kind: string, name: string, call: Call, source: Record<string, unknown>, textOf: (e: ExeEvent) => string): Promise<void> {
  const done = await start(env, () => call, async (stage, result) => {
    if (!result) throw new RunFail(`❌ k3c-game sim ${call.sub}: ohne Ergebnis beendet`, EXIT.failed);
    const text = textOf(result);
    const rel = stage.publishFile(name, { kind, createdAt: new Date().toISOString(), ...source, text });
    return { rel, text };
  });
  env.write(done.text);
  env.write(`💾 ${done.rel}`);
}

/** Tasten je Monarch und Tick-Bereich als JSON-Liste; die Felder prüft die EXE. */
function segments(env: Env, v: Values): unknown[] | undefined {
  if (v.inputs === undefined) return undefined;
  const rel = str(v, 'inputs');
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(fileInside(env.root, 'inputs', rel), 'utf8'));
  } catch (e) {
    throw e instanceof RunFail ? e : new RunFail(`🚫 inputs ${rel}: ${(e as Error).message}`);
  }
  if (!Array.isArray(value) || value.length > 100) throw new RunFail(`🚫 inputs ${rel}: eine JSON-Liste mit höchstens 100 Segmenten`);
  return value;
}

async function sim(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('sim', argv);
  const ticks = int(values, 'ticks', 1, 100_000);
  if (!ticks) throw new RunFail('🚫 ticks 1 bis 100000 fehlt (30 je Sekunde)');
  const inputs = segments(env, values);
  const input = { ...levelInput(values), ticks, ...(inputs ? { inputs } : {}) };
  const view = viewOf(values);
  const limitMs = view.head ? LIMITS.head : LIMITS.engine;
  await single(env, 'sim', resultName(env, 'sim', values), { sub: 'run', input, args: [], ...view, limitMs }, input, (e) => e.text ?? '');
}

/** Das Studio sperrt `level_generate` nicht: Es entsteht nur ein Level, kein Takt läuft. */
async function level(env: Env, argv: string[]): Promise<void> {
  const { values } = parse('level', argv);
  const input = levelInput(values);
  await single(env, 'level', resultName(env, 'level', values), { sub: 'level', input, args: [], limitMs: LIMITS.engine }, input, (e) => e.text ?? '');
}

interface Playback { ticks?: number; endHash?: string; castleFallTick?: number | null; warnings?: string[] | null }

/** Vergleich mit der Aufnahme wie `replay_run` (`mcpsrv/tools_replay.rs`). */
function replayText(rel: string, head: Record<string, unknown>, played: Playback): string {
  const tick = (t: unknown): string => (t === undefined || t === null ? 'keiner' : String(t));
  const same = (played.endHash ?? '') === (head.endHash ?? '') && tick(played.castleFallTick) === tick(head.castleFallTick);
  return [
    `Replay ${rel} · Seed ${JSON.stringify(head.seed ?? '')} · ${head.players ?? 0} Spieler · Bot ${head.bot ?? ''} · Tiefe ${head.depth ?? 0} · ${head.days ?? 0} Tage`,
    `Ticks ${played.ticks ?? 0} · Endzustand-Hash ${played.endHash ?? ''} · Burgfall-Tick ${tick(played.castleFallTick)}`,
    same ? 'Aufnahme: gleicher Endzustand und Burgfall-Tick'
      : `Aufnahme weicht ab: Endzustand-Hash ${head.endHash ?? ''} · Burgfall-Tick ${tick(head.castleFallTick)}`,
    ...(played.warnings ?? []).map((w) => `Warnung: ${w}`),
  ].join('\n');
}

async function replay(env: Env, argv: string[]): Promise<void> {
  const { values, rest: [rel] } = parse('replay', argv, 1);
  const file = fileInside(env.root, 'Replay', rel);
  if (statSync(file).size > MAX_REPLAY_BYTES) throw new RunFail(`🚫 ${rel} ist größer als 64 MB, keine Replay-Datei`);
  let head: Record<string, unknown>;
  try {
    head = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  } catch (e) {
    throw new RunFail(`🚫 ${rel}: kein Replay: ${(e as Error).message}`);
  }
  const view = viewOf(values);
  const call = { sub: 'balance', input: {}, args: ['--play', file], ...view, limitMs: view.head ? LIMITS.head : LIMITS.replay };
  await single(env, 'replay', resultName(env, 'replay', values), call, { path: rel }, (e) => replayText(rel, head, (e.report ?? {}) as Playback));
}

/** Schreibt `.md` und `.html` eines vorhandenen Berichts neu; es läuft keine Simulation, darum ohne Sperre. */
async function insights(env: Env, argv: string[]): Promise<void> {
  const { rest: [name] } = parse('insights', argv, 1);
  const rel = reportFile(env.root, name);
  if (!path.basename(rel).startsWith('balance-')) throw new RunFail(`🚫 Bericht ${name}: nur balance-*.json`);
  const args = ['--insights', path.join(env.root, 'reports', rel)];
  await start(env, () => ({ sub: 'balance', input: {}, args, limitMs: LIMITS.engine }), async () => undefined);
  show(env, readReport(env.root, rel, false));
}

const show = (env: Env, lines: string[]): void => lines.forEach(env.write);

const TASKS: Record<string, (env: Env, argv: string[]) => Promise<void> | void> = {
  targets, baseline, run: matrix, sensitivity, sim, replay, level, insights,
  // Tor für Aufgaben, die nicht über die EXE laufen (fullgame, milestone): prüft nur den Schalter
  lock: (_env, [task = 'balance', ...argv]) => checkLock(argv.includes(UNLOCK), task),
  reports: (env, argv) => {
    parse('none', argv);
    show(env, listReports(env.root));
  },
  report: (env, argv) => {
    const { values, rest: [name] } = parse('report', argv, 1);
    show(env, readReport(env.root, name, values.voll === true));
  },
  saves: (env, argv) => {
    parse('none', argv);
    show(env, listSaves(env.root));
  },
  baselines: (env, argv) => {
    parse('none', argv);
    show(env, listBaselines(env.root));
  },
  'baseline-save': (env, argv) => {
    const { values, rest: [name, report] } = parse('baseline-save', argv, 2);
    env.write(saveBaseline(env.root, name, report, values['ohne-pass'] === true));
  },
};

/** Diese Aufgaben rechnen eine Simulation; die Sperre kommt vor jeder anderen Prüfung. */
export const LOCKED = ['targets', 'baseline', 'run', 'sensitivity', 'sim', 'replay'];

/** Führt eine Aufgabe aus und liefert den Exit-Code. */
export async function main(argv: string[], env: Env): Promise<number> {
  const [name = '', ...rest] = argv;
  const task = Object.hasOwn(TASKS, name) ? TASKS[name] : undefined;
  try {
    if (!task) throw new RunFail(`🚫 Aufgabe ${JSON.stringify(name)} unbekannt: ${Object.keys(TASKS).join(', ')}`);
    if (LOCKED.includes(name)) checkLock(rest.includes(UNLOCK), `balance:${name}`);
    await task(env, rest);
    return EXIT.ok;
  } catch (e) {
    env.write(e instanceof RunFail ? e.message : `💥 ${(e as Error).stack ?? e}`);
    return e instanceof RunFail ? e.code : EXIT.failed;
  }
}
