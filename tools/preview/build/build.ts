// Baut die Vorschau aus den Rezepten neu (B-1569): wählt die Stücke, überspringt Unverändertes, startet die Spielläufe
// begrenzt nebeneinander und stellt jedes Ergebnis über den üblichen Weg (`show`) ein. Ein Fehler trifft nur sein Stück.

import { execFile } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS, type Piece } from '../parts';
import { show } from '../show';
import { read, type Paths } from '../store';
import { capture, sweep, type Shop, type Shots } from './capture';
import { film, hasFfmpeg, lettering, sound, still } from './ffmpeg';
import { Keys } from './key';
import { faults, filmRef, gaps, loadBook, needs, shotRef, SKETCHES, type Book, type FilmRecipe, type Recipe, type SheetRecipe } from './recipes';
import { leftovers, tracked, within, workDir } from './work';

const FILM_FPS = 30;

export interface Options {
  repo: string;
  /** leer: alle Stücke */
  wanted: string[];
  /** auch Unverändertes neu bauen */
  all: boolean;
  /** Spielläufe nebeneinander */
  games: number;
  game: string;
  /** Ordner der Spieldaten */
  data: string;
  book?: Book;
  /** ersetzt in Tests den Spiellauf */
  capture?: typeof capture;
  say?: (text: string) => void;
}
export interface Report { built: string[]; skipped: string[]; failed: Array<{ code: string; reason: string }> }

/** Codes, Teile und Gruppen (ohne Groß- und Kleinschreibung); Unbekanntes ist ein Fehler. */
export function choose(pieces: Piece[], wanted: string[]): Piece[] {
  const live = pieces.filter((p) => !p.shelved);
  if (wanted.length === 0) return live;
  const hits = wanted.map((word) => {
    const w = word.toLowerCase();
    const found = live.filter((p) => [p.code, p.part, p.group ?? ''].some((v) => v.toLowerCase() === w));
    const shelved = pieces.find((p) => p.shelved && p.code.toLowerCase() === w);
    if (found.length === 0) throw new Error(shelved ? `${shelved.code} ist abgelegt: ${shelved.reason ?? 'ohne Grund'}` : `„${word}“ ist weder Code noch Teil noch Gruppe`);
    return found;
  });
  return [...new Set(hits.flat())];
}

/** Lässt höchstens `most` Arbeiten zugleich laufen. */
export function gate(most: number): <T>(act: () => Promise<T>) => Promise<T> {
  let free = most;
  const waiting: Array<() => void> = [];
  return async (act) => {
    if (free > 0) free--;
    else await new Promise<void>((next) => waiting.push(next));
    try {
      return await act();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else free++;
    }
  };
}

async function requirements(options: Options, recipes: Recipe[]): Promise<void> {
  const missing: string[] = [];
  const plays = recipes.some((r) => needs(r).length > 0);
  if (plays && !existsSync(options.game)) missing.push(`Spiel fehlt: ${options.game} (task rust:game:exe)`);
  if ((plays || recipes.some((r) => r.art === 'blatt')) && !existsSync(painted(options.repo))) missing.push('Gemalte Grafik fehlt (task gen:gemalt)');
  if (recipes.some((r) => r.art !== 'skizze') && !(await hasFfmpeg())) missing.push('ffmpeg fehlt im Pfad (requirements.md)');
  if (missing.length > 0) throw new Error(missing.join('\n🚫 '));
}

const painted = (repo: string): string => path.join(repo, 'public', 'grafik', 'gemalt');

/** Die Läufe aller gewählten Rezepte: je Lauf ein Start mit allen gebrauchten Takten; weg damit nach dem letzten Nutzer. */
class Runs {
  private readonly ticks = new Map<string, number[]>();
  private readonly users = new Map<string, number>();
  private readonly started = new Map<string, Promise<Shots>>();
  private readonly pass: ReturnType<typeof gate>;

  constructor(private readonly shop: Shop, readonly book: Book, recipes: Recipe[], private readonly options: Options) {
    this.pass = gate(options.games);
    for (const recipe of recipes) {
      for (const { run, ticks } of needs(recipe)) this.ticks.set(run, [...(this.ticks.get(run) ?? []), ...ticks]);
      for (const run of this.of(recipe)) this.users.set(run, (this.users.get(run) ?? 0) + 1);
    }
  }

  private of(recipe: Recipe): Set<string> {
    return new Set(needs(recipe).map(({ run }) => run));
  }

  private start(id: string): Promise<Shots> {
    let going = this.started.get(id);
    if (!going) {
      const run = this.book.runs.get(id);
      if (!run) throw new Error(`Lauf „${id}“ fehlt`);
      going = this.pass(async () => {
        const began = Date.now();
        const shots = await (this.options.capture ?? capture)(this.shop, this.book, run, this.ticks.get(id) ?? []);
        this.options.say?.(`✅ Lauf ${id}: ${shots.size} Bilder in ${Math.round((Date.now() - began) / 1000)} s`);
        return shots;
      });
      this.started.set(id, going);
    }
    return going;
  }

  async shots(recipe: Recipe): Promise<Map<string, Shots>> {
    const ids = [...this.of(recipe)];
    const all = await Promise.all(ids.map(async (id) => [id, await this.start(id)] as const));
    return new Map(all);
  }

  release(recipe: Recipe): void {
    for (const id of this.of(recipe)) {
      const left = (this.users.get(id) ?? 1) - 1;
      this.users.set(id, left);
      const run = this.book.runs.get(id);
      if (left === 0 && run) sweep(this.shop, run, this.ticks.get(id) ?? []);
    }
  }
}

/** Zeichnet aus den Blättern, ausgelagert nach sheetjob.ts. */
const drawn = (root: string, recipe: SheetRecipe, file: string): Promise<void> =>
  new Promise((done, fail) => {
    const args = [fileURLToPath(new URL('sheetjob.ts', import.meta.url)), root, file, JSON.stringify(recipe)];
    tracked(execFile(process.execPath, args, { windowsHide: true }, (e, _out, err) => (e ? fail(new Error(err.trim().split('\n').at(-1) || e.message)) : done())));
  });

/** Mischt den Ton eines Films aus dem genannten Klang-Rezept. */
async function toneOf(recipe: FilmRecipe, shop: Shop, book: Book, file: string): Promise<string | undefined> {
  const tone = recipe.ton ? book.recipes.get(recipe.ton) : undefined;
  if (tone?.art !== 'klang') return undefined;
  await sound(shop.repo, tone.spuren, file, tone.dauer);
  return file;
}

/** Stellt die Datei eines Rezepts her und liefert ihren Pfad. */
async function make(recipe: Recipe, shop: Shop, runs: Runs): Promise<string> {
  const out = path.join(shop.work, 'stuecke', recipe.code);
  mkdirSync(path.dirname(out), { recursive: true });
  if (recipe.art === 'skizze') return path.join(SKETCHES, recipe.datei);
  if (recipe.art === 'klang') return sound(shop.repo, recipe.spuren, `${out}.mp3`, recipe.dauer).then(() => `${out}.mp3`);
  if (recipe.art === 'blatt' && recipe.form === 'schrift') {
    const fonts = recipe.was.map((name) => path.join(shop.repo, 'public', 'schrift', `${name.split('/')[1]}.ttf`));
    return lettering(fonts, recipe.zeilen ?? [], `${out}.png`).then(() => `${out}.png`);
  }
  if (recipe.art === 'blatt') {
    const file = `${out}.${recipe.form === 'film' ? 'mp4' : 'png'}`;
    await drawn(painted(shop.repo), recipe, file);
    return file;
  }
  const shots = await runs.shots(recipe);
  const file = (run: string, tick: number): string => shots.get(run)?.get(tick) ?? '';
  const look = { cut: recipe.ausschnitt, width: recipe.breite };
  if (recipe.art === 'aufnahme') {
    await still(recipe.bilder.map(shotRef).map((r) => file(r.run, r.tick)), `${out}.jpg`, { ...look, columns: recipe.spalten });
    return `${out}.jpg`;
  }
  const files = recipe.teile.map(filmRef).flatMap(({ run, ticks }) => ticks.map((tick) => file(run, tick)));
  const track = await toneOf(recipe, shop, runs.book, `${out}-ton.mp3`);
  await film(files, `${out}.mp4`, `${out}.txt`, { ...look, fps: recipe.fps ?? FILM_FPS, sound: track, from: recipe.tonAb });
  return `${out}.mp4`;
}

/**
 * Kopiert Spiel und Spieldaten zur Seite: Ein Bau der EXE scheitert so nicht an der offenen Datei, und Änderungen an data/
 * während der Aufnahmen treffen nicht nur einen Teil der Stücke.
 */
function setUp(options: Options, work: string, recipes: Recipe[]): Shop {
  mkdirSync(work, { recursive: true });
  const game = path.join(work, 'k3c-game.exe');
  const data = path.join(work, 'daten', 'data');
  if (!options.capture && recipes.some((r) => needs(r).length > 0)) {
    copyFileSync(options.game, game);
    cpSync(options.data, data, { recursive: true });
  }
  return { repo: options.repo, work, game, data };
}

interface Todo { piece: Piece; recipe: Recipe; key: string }

function pending(paths: Paths, options: Options, pieces: Piece[], book: Book): { todo: Todo[]; skipped: string[]; failed: Report['failed'] } {
  const keys = new Keys({ repo: options.repo, game: options.game, data: options.data, painted: painted(options.repo) }, book);
  const { versions } = read(paths).state;
  const result: ReturnType<typeof pending> = { todo: [], skipped: [], failed: [] };
  for (const piece of pieces) {
    const recipe = book.recipes.get(piece.code);
    const bad = recipe ? faults(recipe, book) : [`${piece.code}: Rezept fehlt`];
    if (!recipe || bad.length > 0) {
      result.failed.push({ code: piece.code, reason: bad.join('; ') });
      continue;
    }
    try {
      const key = keys.of(recipe);
      const last = versions[piece.code]?.at(-1);
      const same = !options.all && last?.built === key && existsSync(path.join(paths.media, piece.code, last.file));
      if (same) result.skipped.push(piece.code);
      else result.todo.push({ piece, recipe, key });
    } catch (e) {
      result.failed.push({ code: piece.code, reason: (e as Error).message });
    }
  }
  return result;
}

/** Stellt alle offenen Stücke her; jeder Ausgang landet im Bericht. */
async function produce(paths: Paths, options: Options, book: Book, todo: Todo[], shop: Shop, report: Report): Promise<void> {
  const runs = new Runs(shop, book, todo.map((t) => t.recipe), options);
  const desk = gate(options.games);
  const one = async ({ piece, recipe, key }: Todo): Promise<void> => {
    try {
      if (needs(recipe).length > 0) await runs.shots(recipe);
      const file = await desk(() => make(recipe, shop, runs));
      await show(paths, { part: piece.part, name: piece.name, file, built: key });
      report.built.push(piece.code);
    } catch (e) {
      report.failed.push({ code: piece.code, reason: e instanceof Error ? e.message : String(e) });
      options.say?.(`❌ ${piece.code}: ${report.failed.at(-1)?.reason}`);
    } finally {
      runs.release(recipe);
    }
  };
  await Promise.all(todo.map(one));
}

export async function build(paths: Paths, options: Options): Promise<Report> {
  const say = options.say ?? (() => undefined);
  const { pieces } = read(paths).codes;
  const chosen = choose(pieces, options.wanted);
  const book = options.book ?? loadBook(undefined, PARTS.map((p) => p.id));
  if (options.wanted.length === 0) for (const gap of gaps(pieces, book)) say(`🤒 ${gap}`);
  const recipes = chosen.map((p) => book.recipes.get(p.code)).filter((r) => r !== undefined);
  await requirements(options, recipes);
  const { todo, skipped, failed } = pending(paths, options, chosen, book);
  const report: Report = { built: [], skipped, failed };
  say(`🚀 ${todo.length} Stücke bauen, ${skipped.length} unverändert`);
  if (todo.length === 0) return report;
  for (const dir of leftovers(options.repo)) say(`🤒 Rest eines abgebrochenen Baus: ${dir}`);
  const work = workDir(options.repo);
  await within(work, async () => produce(paths, options, book, todo, setUp(options, work, todo.map((t) => t.recipe)), report), say);
  return report;
}
