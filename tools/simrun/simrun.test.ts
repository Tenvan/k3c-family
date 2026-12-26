// Aufgaben von tools/simrun mit einer Attrappe statt der Spiel-EXE: Es läuft nie eine Simulation.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from '../checkdiff/testrepo';
import { LOCKED, main, type Env } from './app';
import { Stage } from './stage';

const FAKE = path.resolve(import.meta.dirname, 'testdata', 'attrappe.mjs');
let box: Sandbox;
let root: string;
let lines: string[];
let abort: AbortController;

beforeEach(() => {
  box = sandbox('simrun');
  root = box.root;
  lines = [];
  abort = new AbortController();
  put('data/worlds/standard.json', '{}');
  process.env.ATTRAPPE_LOG = path.join(root, 'aufruf.json');
});
afterEach(() => {
  delete process.env.ATTRAPPE_LOG;
  delete process.env.ATTRAPPE_MODUS;
  box.remove();
});

function put(rel: string, text: string): void {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}
const run = (argv: string[], more: Partial<Env> = {}): Promise<number> => main(argv, {
  root, write: (l) => lines.push(l), signal: abort.signal, graceMs: 200,
  exe: () => ({ file: process.execPath, pre: [FAKE], cwd: root }), ...more,
});
const called = (): { args: string[]; input: unknown; pid: number; child?: number } => JSON.parse(readFileSync(path.join(root, 'aufruf.json'), 'utf8'));
const started = (): boolean => existsSync(path.join(root, 'aufruf.json'));
const read = (rel: string): Record<string, unknown> => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
const reports = (): string[] => (existsSync(path.join(root, 'reports')) ? readdirSync(path.join(root, 'reports')).sort() : []);
const stages = (): string[] => (existsSync(path.join(root, '.work/simrun')) ? readdirSync(path.join(root, '.work/simrun')) : []);
const alive = (pid: number): boolean => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};
/** Wartet, bis die Attrappe gestartet ist und ihren halben Bericht geschrieben hat. */
const running = (): Promise<void> => expect.poll(() => lines.some((l) => l.startsWith('⏳ 1 von 1')), { timeout: 10_000 }).toBe(true) as unknown as Promise<void>;

describe('Sperre (Beschluss 2026-11-11)', () => {
  it.each(LOCKED)('%s startet ohne Schalter nichts, auch die EXE-Suche nicht', async (task) => {
    const code = await run([task], { exe: () => { throw new Error('gesucht'); } });
    expect(code).toBe(2);
    expect(lines.join()).toContain('Beschluss 🧑 2026-11-11');
    expect([started(), reports(), stages()]).toEqual([false, [], []]);
  });

  it('gilt nur für den Aufruf mit Schalter und merkt sich nichts', async () => {
    expect(await run(['sim', '--entsperrt', '--seed', 'a', '--ticks', '5'])).toBe(0);
    expect(await run(['sim', '--seed', 'a', '--ticks', '5'])).toBe(2);
    expect(await run(['sim', '--entsperrt=false', '--seed', 'a', '--ticks', '5'])).toBe(2);
  });

  it('das Tor der cargo-Aufgaben prüft denselben Schalter', async () => {
    expect(await run(['lock', 'balance:fullgame'])).toBe(2);
    expect(await run(['lock', 'balance:fullgame', '--entsperrt'])).toBe(0);
  });
});

describe('Aufrufe', () => {
  it('insights schreibt einen Bericht ohne Lauf und ohne Schalter neu', async () => {
    put('reports/simtest-run-7/balance-1.json', '{"seeds":1,"pass":true,"targets":[]}');
    expect(await run(['insights', 'simtest-run-7'])).toBe(0);
    expect(called().args.slice(-2)).toEqual(['--insights', path.join(root, 'reports/simtest-run-7/balance-1.json')]);
  });

  it('targets wird sim balance --targets mit eigenem Berichtsordner', async () => {
    expect(await run(['targets', '--entsperrt', '--players', '2', '--bot', 'coop2', '--world', 'standard', '--days', '40', '--seed-list', 'k3c-dev,7', '--vary', 'economy.json:purse.startGold=-5'])).toBe(0);
    const { args, input } = called();
    expect(args.slice(0, 3)).toEqual(['sim', 'balance', '--input']);
    expect(args.slice(4, 9)).toEqual(['--data', path.join(root, 'data'), '--stop-stdin', '--targets', '--progress']);
    expect(args.slice(-6)).toEqual(['--players=2', '--days=40', '--bot=coop2', '--world=standard', '--seed-list=k3c-dev,7', '--vary=economy.json:purse.startGold=-5']);
    expect(args).toContain(path.join(root, 'testdata/balance/baseline.json'));
    expect(input).toEqual({});
    expect(read('reports/simtest-run-1/balance-20260101-000000.json')).toMatchObject({
      label: 'offline·balance', runId: 'run-1', spec: { players: 2, bot: 'coop2', days: 40, seedList: ['k3c-dev', '7'] }, version: 1, seeds: 1,
    });
    expect(lines).toContain('Pass Burg hält: 80 % (75–90 %)');
    expect(stages()).toEqual([]);
  });

  it('sim, level und replay legen Eingabe und Text unter reports ab', async () => {
    put('tasten.json', '[{"fromTick":0,"toTick":5,"moveX":1}]');
    expect(await run(['sim', '--entsperrt', '--seed', 'a', '--ticks', '5', '--inputs', 'tasten.json', '--head', '--speed', '4', '--name', 'probe'])).toBe(0);
    expect(called().args[1]).toBe('run');
    expect(called().args.slice(-2)).toEqual(['--window', '--speed=4']);
    expect(called().input).toEqual({ seed: 'a', ticks: 5, inputs: [{ fromTick: 0, toTick: 5, moveX: 1 }] });
    expect(read('reports/probe.json')).toMatchObject({ kind: 'sim', seed: 'a', text: 'Tag 1 · Gold 3' });

    expect(await run(['level', '--seed', 'b', '--biome', 'cave', '--name', 'hoehle'])).toBe(0); // im Studio nicht gesperrt
    expect(called().args[1]).toBe('level');
    expect(called().input).toEqual({ seed: 'b', biome: 'cave' });

    put('reports/simtest-run-1/replays/7-p2-saver+passive-d0.replay.json', '{"seed":"7","players":2,"bot":"saver","endHash":"abc"}');
    expect(await run(['replay', '--entsperrt', 'reports/simtest-run-1/replays/7-p2-saver+passive-d0.replay.json', '--name', 'wieder'])).toBe(0);
    expect(called().args.slice(-2, -1)).toEqual(['--play']);
    expect(lines.join('\n')).toContain('Aufnahme: gleicher Endzustand und Burgfall-Tick');
    expect(reports()).toEqual(['hoehle.json', 'probe.json', 'simtest-run-1', 'wieder.json']);
  });

  it('run, sensitivity und baseline schreiben nur in den Lauf-Ordner', async () => {
    for (const argv of [['run', '--seeds', '3', '--bots', 'saver'], ['sensitivity', '--curves'], ['baseline']]) {
      await run([...argv, '--entsperrt']);
      const paths = called().args.filter((a) => path.isAbsolute(a)).slice(2);
      expect(paths.length).toBeGreaterThan(0);
      for (const p of paths) expect(path.relative(path.join(root, '.work/simrun'), p)).not.toMatch(/^\.\./);
    }
  });

  it.each([
    ['targets', '--seeds', '201'], ['targets', '--players', '5'], ['targets', '--bot', 'coop2+saver'], ['targets', '--world', '../x'],
    ['targets', '--speed', '4'], ['targets', '--report-dir', 'C:/x'], ['targets', '--vary', 'a.json:b=1;../c.json:d=1'], ['targets', '--baseline', '../M1'],
    ['run', '--out', 'x.json'], ['sim', '--seed', 'a'], ['sim', '--seed', 'a', '--ticks', '100001'], ['sim', '--seed', 'a', '--ticks', '5', '--biome', 'x'],
    ['sim', '--seed', 'a', '--ticks', '5', '--name', '../x'], ['sim', '--seed', 'a', '--ticks', '5', '--name', 'a b'],
    ['sim', '--seed', 'a', '--ticks', '5', '--inputs', 'C:/x.json'], ['replay', '../x.json'], ['replay', '/x.json'], ['replay', 'a$(b).json'],
  ])('lehnt ab, bevor etwas startet: %s %s %s', async (...argv) => {
    expect(await run([...argv, '--entsperrt'])).toBe(2);
    expect(started()).toBe(false);
  });
});

describe('Fehler und Abbruch', () => {
  it('fehlende und veraltete EXE nennen den Baubefehl', async () => {
    const argv = ['sim', '--entsperrt', '--seed', 'a', '--ticks', '5'];
    expect(await run(argv, { exe: undefined })).toBe(1);
    expect(lines.at(-1)).toMatch(/natives Spiel fehlt .*task build/);
    put('rust/target/release/k3c-game.exe', '');
    await new Promise((r) => { setTimeout(r, 30); });
    put('rust/crates/a/src/lib.rs', '');
    expect(await run(argv, { exe: undefined })).toBe(1);
    expect(lines.at(-1)).toMatch(/veraltet \(rust\/crates\/a\/src\/lib\.rs .*task build/);
  });

  it('ein gescheiterter Lauf nennt die Meldung und legt nichts ab', async () => {
    process.env.ATTRAPPE_MODUS = 'fehler';
    expect(await run(['targets', '--entsperrt'])).toBe(1);
    expect(lines.at(-1)).toContain('Biom fehlt');
    expect([reports(), stages()]).toEqual([[], []]);
  });

  it.each(['haengt', 'stur'])('Strg+C beendet den eigenen Prozess samt Kindern, kein halber Bericht: %s', async (mode) => {
    process.env.ATTRAPPE_MODUS = mode;
    const done = run(['targets', '--entsperrt']);
    await running();
    abort.abort();
    expect(await done).toBe(130);
    const { pid, child } = called();
    await expect.poll(() => [pid, child ?? pid].some(alive), { timeout: 5000 }).toBe(false);
    expect([reports(), stages()]).toEqual([[], []]);
  }, 20_000);

  it('die Zeitgrenze bricht ebenso ab', async () => {
    process.env.ATTRAPPE_MODUS = 'haengt';
    expect(await run(['targets', '--entsperrt'], { limitMs: 1500 })).toBe(130);
    expect(lines.at(-1)).toContain('Zeitgrenze');
    expect([reports(), stages()]).toEqual([[], []]);
  }, 20_000);

  it('höchstens zwei Läufe gleichzeitig; Reste toter Läufe verschwinden', async () => {
    for (const name of [`${process.pid}-a`, `${process.pid}-b`]) mkdirSync(path.join(root, '.work/simrun', name), { recursive: true });
    expect(await run(['level', '--seed', 'a'])).toBe(1);
    expect(lines.at(-1)).toContain('laufen schon 2');
    box.remove();
    mkdirSync(path.join(root, '.work/simrun/99999999-a'), { recursive: true });
    expect(await run(['level', '--seed', 'a'])).toBe(0);
    expect(stages()).toEqual([]);
  });
});

describe('Zwei Läufe zugleich', () => {
  it('bekommen verschiedene Nummern', () => {
    const [a, b] = [Stage.open(root), Stage.open(root)];
    expect([a, b].map((s) => path.basename(s.out))).toEqual(['simtest-run-1', 'simtest-run-2']);
    a.close();
    b.close();
  });

  it('mit gleichem Namen überschreiben keinen Bericht', () => {
    const stage = Stage.open(root);
    expect([1, 2].map((n) => stage.publishFile('gleich', { n }))).toEqual(['reports/gleich.json', 'reports/gleich-2.json']);
    expect([read('reports/gleich.json').n, read('reports/gleich-2.json').n]).toEqual([1, 2]);
    stage.close();
  });
});

describe('Lesen ohne Schalter und ohne EXE', () => {
  const REPORT = JSON.stringify({ seeds: 2, pass: false, targets: [{ name: 'Tage', kind: 'mean', bot: 'saver', value: 3, lower: null, upper: 2, pass: false, status: 'verletzt' }] });

  it('listet und liest alte und neue Berichte', async () => {
    put('reports/native-session-1.json', '{"kind":"native-session","seed":"spiel-1","tage":1}');
    put('reports/kaputt.json', '{');
    put('reports/simtest-run-7/balance-20261007-145615.json', REPORT);
    put('reports/simtest-run-7/balance-20261007-145615.md', '# x');
    expect(await run(['reports'])).toBe(0);
    expect(lines).toHaveLength(3);
    expect(lines.join('\n')).toMatch(/simtest-run-7\/balance-20261007-145615\.json · .* · 2 Seeds · Fail · 0\/1 Ziele/);
    expect(lines.join('\n')).toMatch(/kaputt\.json · .* · nicht lesbar/);
    lines.length = 0;
    expect(await run(['report', 'simtest-run-7'])).toBe(0);
    expect(lines.slice(1)).toEqual(['Fail Tage: 3 (≤ 2)', '📄 reports/simtest-run-7/balance-20261007-145615.md']);
    expect(await run(['report', 'native-session-1.json'])).toBe(0);
    expect(lines).toContain('tage: 1');
    expect(started()).toBe(false);
  });

  it.each(['../data/worlds/standard.json', 'C:/x.json', '/x.json', 'a b.json', '.x.json', 'fehlt.json', 'x.md'])('report lehnt %s ab', async (name) => {
    expect(await run(['report', name])).toBe(2);
  });

  it('listet Spielstände mit Tag und Spielern', async () => {
    expect(await run(['saves'])).toBe(0);
    expect(lines).toEqual(['keine Spielstände']);
    put('data/biomes/forest.json', '{"cycle":{"dayMinutes":4,"twilightMinutes":1,"nightMinutes":4,"dawnMinutes":1}}');
    put('saves/familie.json', '{"savedAt":"2026-01-02T12:00:00Z","depth":1,"unlockedDepth":2,"time":545,"players":[{},{}]}');
    await run(['saves']);
    expect(lines.at(-1)).toMatch(/^familie · Stufe 1\/2 · Tag 2 · 2 Spieler · 2026-01-02 \d\d:\d\d$/);
  });

  it('sichert Baselines nur unter reports/baseline und nie doppelt', async () => {
    put('reports/simtest-run-7/balance-1.json', REPORT);
    expect(await run(['baseline-save', 'M1', 'simtest-run-7'])).toBe(2);
    expect(await run(['baseline-save', '../M1', 'simtest-run-7', '--ohne-pass'])).toBe(2);
    expect(await run(['baseline-save', 'M1', 'simtest-run-7', '--ohne-pass'])).toBe(0);
    expect(await run(['baseline-save', 'M1', 'simtest-run-7', '--ohne-pass'])).toBe(2);
    expect(read('reports/baseline/M1/run.json')).toMatchObject({ name: 'M1', run: 'simtest-run-7', seeds: 2, bots: ['saver'], pass: false });
    await run(['baselines']);
    expect(lines.at(-1)).toMatch(/^M1 · .* · simtest-run-7 · 2 Seeds · Bots saver$/);
    expect(await run(['targets', '--entsperrt', '--baseline', 'M1'])).toBe(0);
    expect(called().args).toContain(path.join(root, 'reports/baseline/M1/balance.json'));
  });
});
