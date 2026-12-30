// Spielläufe der Vorschau (B-1569): startet das Spiel im Aufnahme-Modus und legt je Takt ein Bild ab. Ein Lauf liefert die
// Bilder aller Stücke, die ihn nutzen; mehr als 900 Bilder teilen sich auf mehrere Starts auf (das Spiel erlaubt nicht mehr).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Book, Run } from './recipes';
import { dataDir, standFile } from './stand';
import { clear, tracked } from './work';

const MOST_SHOTS = 900;
const LIMIT_MS = 30 * 60_000;
const WATCH_MS = 4;
/** So bald müssen die Einstellungen im Ordner liegen; das Laden der Grafik davor dauert immer länger. */
const IN_TIME_MS = 1000;
/** Gibt der Aufnahme den Entwicklermodus (Welten außer der ersten) und lässt die Anleitung weg. */
const SETTINGS = JSON.stringify({ devMode: true, guide: false });

export interface Shop {
  repo: string;
  /** Arbeitsordner dieses Baus */
  work: string;
  game: string;
  /** Spieldaten, für den ganzen Bau festgehalten */
  data: string;
}

/** Ergebnis eines Laufs: Bilddatei je Takt. */
export type Shots = Map<number, string>;

export function chunks(ticks: number[], most = MOST_SHOTS): number[][] {
  const sorted = [...new Set(ticks)].sort((a, b) => a - b);
  return Array.from({ length: Math.ceil(sorted.length / most) }, (_, i) => sorted.slice(i * most, (i + 1) * most));
}

/** Eingabe ohne eigene Angabe: Alle stehen still. */
const still = (players: number): string => Array.from({ length: players }, (_, i) => `${i}@0=-`).join(',');

function start(run: Run): string[] {
  if (run.stand) return ['--load', run.stand];
  if (run.ablauf) return ['--flow'];
  return run.seed || !(run.menue || run.film) ? ['--seed', run.seed ?? 'k3c'] : [];
}

export function gameArgs(run: Run, ticks: number[], saves: string, out: string): string[] {
  const players = run.spieler ?? 1;
  const args = ['--saves', saves, '--shots', out, '--size', run.groesse ?? '1920x1080', '--players', String(players)];
  args.push(...start(run));
  if (run.ebene) args.push('--depth', String(run.ebene));
  if (run.begleiter) args.push('--companions', String(run.begleiter));
  if (run.menue) args.push('--menu', run.menue);
  if (run.film) args.push('--film', run.film);
  if (run.kamera) args.push('--cam', run.kamera.join(','));
  if (run.vorlauf) args.push('--tick', String(run.vorlauf));
  return [...args, '--input', run.eingabe ?? still(players), '--at', ticks.join(',')];
}

function environment(shop: Shop, run: Run, data: string): NodeJS.ProcessEnv {
  const temp = path.join(shop.work, 'tmp');
  mkdirSync(temp, { recursive: true });
  const env: NodeJS.ProcessEnv = { ...process.env, TMP: temp, TEMP: temp, K3C_DATA_DIR: data, K3C_WORLDS_DIR: path.join(data, 'worlds') };
  for (const name of ['K3C_HOUR', 'K3C_FX_OFF', 'K3C_GRAFIK_DIR', 'K3C_LOOK']) delete env[name];
  if (run.stunde) env.K3C_HOUR = run.stunde;
  return env;
}

/** Die Zeile mit der Ursache aus der Ausgabe des Spiels. */
function reason(log: string): string {
  const line = log.split('\n').find((l) => l.includes('💥') || l.includes('🚫'));
  return (line ?? log.trim().split('\n').at(-1) ?? 'keine Ausgabe').trim();
}

/**
 * Das Spiel legt für jede Aufnahme einen Wegwerf-Ordner an und liest die Einstellungen daraus erst, wenn die Grafik geladen
 * ist. In dieser Zeit legt die Vorschau sie hinein; `stop` nennt den Fehler, falls sie zu spät kam.
 */
export function seedSettings(saves: string, pid: number | undefined): { stop: () => string | undefined } {
  const dir = path.join(saves, `.k3c-shots-${pid}-0`);
  let fault: string | undefined = 'Einstellungen der Aufnahme lagen nie bereit';
  const timer = setInterval(() => {
    if (!existsSync(dir)) return;
    clearInterval(timer);
    writeFileSync(path.join(dir, '_settings.json'), SETTINGS);
    const late = Date.now() - statSync(dir).birthtimeMs;
    fault = late > IN_TIME_MS ? `Einstellungen der Aufnahme kamen ${Math.round(late)} ms nach dem Start, das Bild kann falsch sein` : undefined;
  }, WATCH_MS);
  return { stop: () => { clearInterval(timer); return fault; } };
}

function play(shop: Shop, args: string[], env: NodeJS.ProcessEnv, saves: string): Promise<void> {
  return new Promise((done, fail) => {
    const child = spawn(shop.game, args, { cwd: shop.repo, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    tracked(child);
    const settings = seedSettings(saves, child.pid);
    const limit = setTimeout(() => child.kill(), LIMIT_MS);
    let log = '';
    const listen = (data: Buffer): void => void (log += data.toString());
    child.stdout.on('data', listen);
    child.stderr.on('data', listen);
    child.on('error', (e) => { settings.stop(); clearTimeout(limit); fail(e); });
    child.on('close', (code) => {
      const late = settings.stop();
      clearTimeout(limit);
      if (code !== 0) fail(new Error(reason(log)));
      else if (late) fail(new Error(late));
      else done();
    });
  });
}

/** Führt einen Lauf aus und liefert je gewünschtem Takt die Bilddatei. */
export async function capture(shop: Shop, book: Book, run: Run, ticks: number[]): Promise<Shots> {
  const saves = path.join(shop.work, 'staende', run.id);
  mkdirSync(saves, { recursive: true });
  const stand = run.stand ? book.stands.get(run.stand) : undefined;
  if (stand) writeFileSync(path.join(saves, `${stand.id}.json`), standFile(stand, shop.repo));
  const data = dataDir(shop.data, shop.work, run.daten ? book.data.get(run.daten) : undefined);
  const shots: Shots = new Map();
  for (const [part, wanted] of chunks(ticks).entries()) {
    const out = path.join(shop.work, 'laeufe', `${run.id}-${part}`);
    await play(shop, gameArgs(run, wanted, saves, out), environment(shop, run, data), saves);
    wanted.forEach((tick, i) => shots.set(tick, path.join(out, `shot-${String(i + 1).padStart(2, '0')}.png`)));
  }
  const missing = [...shots].find(([, file]) => !existsSync(file));
  if (missing) throw new Error(`Bild zu Takt ${missing[0]} fehlt`);
  return shots;
}

/** Räumt die Bilder eines Laufs weg, sobald alle Stücke daraus fertig sind (ein Film braucht schnell ein Gigabyte).
 * Ohne Wartezeit: Gesperrtes nimmt das Ende des Baus mit, und die Spielläufe daneben stocken nicht. */
export function sweep(shop: Shop, run: Run, ticks: number[]): void {
  chunks(ticks).forEach((_, part) => clear(path.join(shop.work, 'laeufe', `${run.id}-${part}`), undefined, 1));
}
