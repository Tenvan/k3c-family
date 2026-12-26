// Schalter der Lauf-Aufgaben und ihre Grenzen. Namen und Grenzen stammen aus dem Studio (`simrun/spec.rs`,
// `mcpsrv/simtest_spec.rs`, `mcpsrv/tools_sim.rs`); jeder Wert geht als eigenes Argument an die EXE, nie über eine Shell.

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';
import { RunFail } from './common';

export type Values = Record<string, string | boolean | (string | boolean)[] | undefined>;

const text = { type: 'string' } as const;
const flag = { type: 'boolean' } as const;
const list = { type: 'string', multiple: true } as const;

/** Jede Lauf-Aufgabe kennt den Schalter der Sperre; Fenster und Zeitraffer, wo die EXE sie zeigt. */
const unlock = { entsperrt: flag };
const view = { head: flag, speed: text };
const minutes = { minuten: text };

export const OPTIONS = {
  targets: {
    ...unlock, ...view, ...minutes, seeds: text, 'seed-list': text, players: text, bot: text, depth: text, grade: text, days: text,
    world: text, helps: text, vary: list, baseline: text, tune: text, param: list, steps: text, budget: text,
  },
  run: {
    ...unlock, ...view, ...minutes, seeds: text, 'seed-list': text, players: text, bots: text, depths: text, days: text,
    'gold-threshold': text,
  },
  sensitivity: { ...unlock, ...minutes, seeds: text, vary: list, curves: flag },
  sim: { ...unlock, ...view, seed: text, ticks: text, biome: text, inputs: text, name: text },
  replay: { ...unlock, ...view, name: text },
  level: { seed: text, biome: text, name: text },
  insights: {},
  report: { voll: flag },
  'baseline-save': { 'ohne-pass': flag },
  none: {},
} satisfies Record<string, ParseArgsOptionsConfig>;

/** Liest die Schalter; unbekannte und doppelt gemeinte Angaben sind ein Fehler. `args` höchstens so viele Werte ohne Schalter. */
export function parse(command: keyof typeof OPTIONS, argv: string[], args = 0): { values: Values; rest: string[] } {
  try {
    const got = parseArgs({ args: argv, options: OPTIONS[command] as ParseArgsOptionsConfig, allowPositionals: args > 0, strict: true });
    if (got.positionals.length !== args) throw new RunFail(`🚫 ${args} Angabe(n) ohne Schalter erwartet, ${got.positionals.length} bekommen`);
    return { values: got.values, rest: got.positionals };
  } catch (e) {
    if (e instanceof RunFail) throw e;
    throw new RunFail(`🚫 ${(e as Error).message}`);
  }
}

const reject = (message: string): never => {
  throw new RunFail(`🚫 Lauf abgelehnt: ${message}`);
};

/** Ein Textwert; leer und nicht gesetzt sind gleich. */
export const str = (v: Values, name: string): string => (typeof v[name] === 'string' ? v[name] : '');
const strings = (v: Values, name: string): string[] => ((v[name] as string[] | undefined) ?? []);

/** Eine ganze Zahl von `min` bis `max`; ohne Angabe `undefined`. */
export function int(v: Values, name: string, min: number, max: number): number | undefined {
  const raw = v[name];
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (!/^\d+$/.test(String(raw)) || n < min || n > max) reject(`${name} ${min} bis ${max}`);
  return n;
}

const split = (raw: string, sep = ','): string[] => raw.split(sep).map((p) => p.trim()).filter(Boolean);

const BOTS = ['coop2', 'coop4', 'economy', 'passive', 'saver', 'walls', 'wirtschaft'];
const HELPS = ['hilfen', 'voll', 'boss'];
const BIOMES = ['forest', 'cave', 'mine'];
const SEED = /^[A-Za-z0-9_-]{1,40}$/;
const GRADE = /^[a-z0-9-]{1,20}$/;
const VALUE = String.raw`^[A-Za-z0-9_-]+\.json:[A-Za-z0-9_.\[\]-]+`;
const VARY_PATH = new RegExp(`${VALUE}$`);
// ohne Komma: die EXE teilt --vary daran
const VARY = new RegExp(String.raw`${VALUE}=[^\s=,]{1,64}$`);
const TUNE = new RegExp(String.raw`${VALUE}=-?\d+(\.\d+)?\.\.-?\d+(\.\d+)?$`);

/** Ein Profil oder eine Mischung je Spieler (`saver+passive`); coop2 und coop4 gehören in keine Mischung. */
function knownBot(name: string): boolean {
  const parts = name.split('+');
  return parts.every((p) => BOTS.includes(p) && (parts.length === 1 || !p.startsWith('coop')));
}

function seedList(v: Values): string[] {
  const raw = v['seed-list'];
  const seeds = split(str(v, 'seed-list'));
  if (raw !== undefined && !seeds.length) reject('seed-list: Seeds mit Komma, z. B. k3c-dev,7');
  if (seeds.length > 200) reject('seed-list höchstens 200 Seeds');
  if (seeds.some((s) => !SEED.test(s))) reject('seed-list: Buchstaben, Ziffern, _ und -, höchstens 40 Zeichen');
  if (new Set(seeds).size !== seeds.length) reject('seed-list ohne doppelte Seeds');
  if (seeds.length && v.seeds !== undefined) reject('seeds oder seed-list, nicht beides');
  return seeds;
}

/** Fenster und Zeitraffer: speed nur mit head, 1 bis 64. */
export function viewOf(v: Values): { head: boolean; speed: number } {
  const speed = int(v, 'speed', 1, 64);
  if (speed && !v.head) reject('speed gilt nur mit head');
  return { head: v.head === true, speed: speed ?? 0 };
}

/** Der Auftrag eines Ziele-Laufs; Feldnamen wie der Stempel `spec` des Studios, damit alte und neue Berichte gleich sind. */
export interface Spec {
  seeds?: number; seedList?: string[]; depth?: number; players?: number; bot?: string; grade?: string; days?: number;
  world?: string; helps?: string; vary?: string[]; baseline?: string; head?: boolean; speed?: number;
  tune?: { mode: string; params: string[]; steps?: number; budget?: number };
}

function variants(v: Values): string[] {
  const vary = strings(v, 'vary').flatMap((s) => split(s, ';'));
  if (vary.length > 20) reject('höchstens 20 Varianten');
  const bad = vary.find((p) => !VARY.test(p) || p.includes('..'));
  if (bad) reject(`vary ${JSON.stringify(bad)}, Form datei.json:pfad.zum.wert=wert`);
  return vary;
}

function tuneOf(v: Values): Spec['tune'] {
  const mode = str(v, 'tune');
  const params = strings(v, 'param');
  const steps = int(v, 'steps', 2, 21);
  const budget = int(v, 'budget', 1, 1000);
  if (!mode) return params.length || steps || budget ? reject('param, steps und budget brauchen tune') : undefined;
  if (!['sweep', 'search'].includes(mode)) reject('tune: sweep oder search');
  if (params.length < 1 || params.length > 2) reject('tune braucht 1 oder 2 mal param');
  const bad = params.find((p) => !TUNE.test(p) || p.split('=')[0].includes('..'));
  if (bad) reject(`param ${JSON.stringify(bad)}, Form datei.json:pfad.zum.wert=min..max`);
  if (v.head) reject('head geht nicht mit tune');
  return { mode, params, steps, budget };
}

function worldOf(root: string, v: Values): string {
  const world = str(v, 'world');
  const dir = path.join(root, 'data', 'worlds');
  const known = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  if (world && !known.includes(world)) reject(`world: ${known.join(', ')}`);
  const helps = str(v, 'helps');
  if (helps && !HELPS.includes(helps)) reject(`helps: ${HELPS.join(', ')}`);
  if (helps && !world) reject('helps braucht eine world');
  return world;
}

/** Prüft die Schalter von `targets`; was fehlt, nimmt die EXE aus `data/balance-targets.json`. */
export function targetSpec(root: string, v: Values): Spec {
  const seeds = seedList(v);
  const bot = str(v, 'bot');
  const grade = str(v, 'grade');
  if (bot && !knownBot(bot)) reject(`bot: ${BOTS.join(', ')} oder je Spieler a+b`);
  if (grade && !GRADE.test(grade)) reject('grade: Kleinbuchstaben, Ziffern, Bindestrich');
  const vary = variants(v);
  const { head, speed } = viewOf(v);
  return {
    seeds: int(v, 'seeds', 1, 200), seedList: seeds.length ? seeds : undefined, depth: int(v, 'depth', 0, 20),
    players: int(v, 'players', 1, 4), bot: bot || undefined, grade: grade || undefined, days: int(v, 'days', 1, 100),
    world: worldOf(root, v) || undefined, helps: str(v, 'helps') || undefined, vary: vary.length ? vary : undefined,
    baseline: str(v, 'baseline') || undefined, head: head || undefined, speed: speed || undefined, tune: tuneOf(v),
  };
}

/** Hängt `--name=wert` an, wenn ein Wert da ist; mit `=` gilt ein führendes `-` nie als Schalter. */
function push(out: string[], name: string, value: string | number | undefined): void {
  if (value !== undefined && value !== '') out.push(`--${name}=${value}`);
}

export function targetArgs(s: Spec): string[] {
  const out: string[] = [];
  for (const name of ['seeds', 'players', 'days', 'depth', 'bot', 'grade', 'world', 'helps'] as const) push(out, name, s[name]);
  push(out, 'seed-list', s.seedList?.join(','));
  for (const vary of s.vary ?? []) push(out, 'vary', vary);
  if (s.tune) {
    push(out, 'tune', s.tune.mode);
    for (const param of s.tune.params) push(out, 'param', param);
    push(out, 'steps', s.tune.steps);
    push(out, 'budget', s.tune.budget);
  }
  return out;
}

function numbers(v: Values, name: string, min: number, max: number): string {
  const all = split(str(v, name));
  for (const n of all) int({ [name]: n }, name, min, max);
  return all.join(',');
}

/** Schalter der Szenario-Matrix (`balance:run`). */
export function matrixArgs(v: Values): string[] {
  const out: string[] = [];
  const bots = split(str(v, 'bots'));
  if (!bots.every(knownBot)) reject(`bots: ${BOTS.join(', ')} oder je Spieler a+b`);
  push(out, 'seeds', int(v, 'seeds', 1, 200));
  push(out, 'seed-list', seedList(v).join(','));
  push(out, 'players', numbers(v, 'players', 1, 4));
  push(out, 'bots', bots.join(','));
  push(out, 'depths', numbers(v, 'depths', 0, 20));
  push(out, 'days', int(v, 'days', 1, 100));
  push(out, 'gold-threshold', int(v, 'gold-threshold', 0, 1_000_000));
  return out;
}

/** Schalter der Sensitivität; `--vary` nennt hier Pfade ohne Wert. */
export function sensitivityArgs(v: Values): string[] {
  const out = ['--sensitivity'];
  const paths = strings(v, 'vary').flatMap((s) => split(s));
  const bad = paths.find((p) => !VARY_PATH.test(p) || p.includes('..'));
  if (bad) reject(`vary ${JSON.stringify(bad)}, Form datei.json:pfad.zum.wert`);
  push(out, 'seeds', int(v, 'seeds', 1, 200));
  for (const p of paths) push(out, 'vary', p);
  if (v.curves) out.push('--curves');
  return out;
}

/** Seed und Biom von `sim` und `level`; beides geht als JSON-Datei an die EXE. */
export function levelInput(v: Values): Record<string, unknown> {
  const seed = str(v, 'seed');
  const biome = str(v, 'biome');
  if (!seed || seed.length > 100) reject('seed fehlt oder ist länger als 100 Zeichen');
  if (biome && !BIOMES.includes(biome)) reject(`biome: ${BIOMES.join(', ')}`);
  return biome ? { seed, biome } : { seed };
}
