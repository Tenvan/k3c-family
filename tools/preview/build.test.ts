// Bau der Vorschau (B-1569): Überspringen, Ersetzen und Fehlerweg, mit nachgestelltem Spiellauf.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { build, choose, gate, type Options, type Report } from './build/build';
import { chunks, gameArgs, seedSettings, type Shots } from './build/capture';
import { listed } from './build/ffmpeg';
import { Keys } from './build/key';
import type { Book, Recipe, Run } from './build/recipes';
import { writePng } from './build/pixels';
import { figures } from './build/sheets';
import { applyVariant, standFile, standJson } from './build/stand';
import { clear, leftovers, tracked, within, workDir } from './build/work';
import { read } from './store';
import { show } from './show';
import { box, type Box } from './testbox';

let b: Box;
let started: string[];
let broken: string;

const runs: Run[] = [{ id: 'tag', seed: 'k3c' }, { id: 'nacht', seed: 'k3c', stunde: '3.5' }];
const recipes: Recipe[] = [
  { code: 'S1', art: 'aufnahme', bilder: ['tag@10'] },
  { code: 'S2', art: 'aufnahme', bilder: ['tag@20'] },
  { code: 'S3', art: 'aufnahme', bilder: ['nacht@10'] },
];
const book = (): Book => ({ recipes: new Map(recipes.map((r) => [r.code, r])), runs: new Map(runs.map((r) => [r.id, r])), stands: new Map(), data: new Map() });

function picture(file: string, shade: number): string {
  mkdirSync(path.dirname(file), { recursive: true });
  writePng(file, { w: 4, h: 4, d: new Uint8Array(4 * 4 * 4).fill(shade) });
  return file;
}

/** Statt des Spiels: ein PNG je Takt, für `broken` ein Absturz. */
const fake: NonNullable<Options['capture']> = (shop, _book, run, ticks) => {
  started.push(run.id);
  if (run.id === broken) return Promise.reject(new Error('💥 Absturz'));
  const shots: Shots = new Map(ticks.map((tick) => [tick, picture(path.join(shop.work, run.id, `${tick}.png`), tick)]));
  return Promise.resolve(shots);
};

const run = (more: Partial<Options> = {}): Promise<Report> =>
  build(b.paths, { repo: b.root, data: path.join(b.root, 'data'), wanted: [], all: false, games: 2, game: path.join(b.root, 'spiel.exe'), book: book(), capture: fake, ...more });

beforeEach(async () => {
  b = box();
  started = [];
  broken = '';
  writeFileSync(path.join(b.root, 'spiel.exe'), 'spiel');
  mkdirSync(path.join(b.root, 'data'), { recursive: true });
  writeFileSync(path.join(b.root, 'data', 'werte.json'), '{"a":{"b":1}}');
  mkdirSync(path.join(b.root, 'public', 'grafik', 'gemalt'), { recursive: true });
  for (const [i, name] of ['eins', 'zwei', 'drei'].entries()) await show(b.paths, { part: 'szenen', name, file: b.image(`${name}.png`, name), group: i < 2 ? 'Tag' : 'Nacht' });
});
afterEach(() => b.remove());

describe('Bauen', () => {
  it('nutzt einen Lauf für mehrere Stücke und überspringt beim zweiten Mal alles', async () => {
    const first = await run();
    expect(first.failed).toEqual([]);
    expect(first.built.sort()).toEqual(['S1', 'S2', 'S3']);
    expect(started.sort()).toEqual(['nacht', 'tag']);
    const second = await run();
    expect(second.built).toEqual([]);
    expect(second.skipped).toEqual(['S1', 'S2', 'S3']);
    expect(started).toHaveLength(2);
  }, 30_000);

  it('baut bei neuem Spiel, neuen Daten und mit --alles neu, ohne Fassungen zu stapeln', async () => {
    await run();
    const count = read(b.paths).state.versions.S1.length;
    writeFileSync(path.join(b.root, 'data', 'werte.json'), '{"a":{"b":2}}');
    expect((await run()).built).toHaveLength(3);
    writeFileSync(path.join(b.root, 'spiel.exe'), 'neues spiel');
    expect((await run({ wanted: ['S1'] })).built).toEqual(['S1']);
    expect((await run({ all: true, wanted: ['nacht'] })).built).toEqual(['S3']);
    expect(read(b.paths).state.versions.S1).toHaveLength(count);
  }, 30_000);

  it('ein gescheiterter Lauf trifft nur seine Stücke', async () => {
    broken = 'tag';
    const report = await run();
    expect(report.built).toEqual(['S3']);
    expect(report.failed.map((f) => f.code).sort()).toEqual(['S1', 'S2']);
    expect(report.failed[0].reason).toContain('Absturz');
    broken = '';
    expect((await run()).built.sort()).toEqual(['S1', 'S2']);
  }, 30_000);

  it('meldet fehlende Rezepte und fehlende Vorbedingungen', async () => {
    const half = book();
    half.recipes.delete('S2');
    expect((await run({ book: half })).failed).toEqual([{ code: 'S2', reason: 'S2: Rezept fehlt' }]);
    await expect(run({ all: true, capture: undefined, game: path.join(b.root, 'fehlt.exe') })).rejects.toThrow(/fehlt/);
  }, 30_000);

  it('räumt seinen Arbeitsordner weg', async () => {
    await run();
    const work = path.join(b.root, '.work', 'vorschau');
    expect(existsSync(work) ? readdirSync(work) : []).toEqual([]);
  }, 30_000);
});

describe('Bausteine', () => {
  it('wählt nach Code, Teil und Gruppe und lehnt Unbekanntes ab', () => {
    const { pieces } = read(b.paths).codes;
    expect(choose(pieces, ['tag', 's1']).map((p) => p.code)).toEqual(['S1', 'S2']);
    expect(choose(pieces, ['szenen'])).toHaveLength(3);
    expect(() => choose(pieces, ['X9'])).toThrow('X9');
    expect(() => choose([{ ...pieces[0], shelved: true, reason: 'alt' }], ['S1'])).toThrow('abgelegt: alt');
  });

  it('lässt nie mehr als die erlaubte Zahl zugleich laufen', async () => {
    const pass = gate(2);
    let now = 0;
    let most = 0;
    await Promise.all(Array.from({ length: 6 }, () => pass(async () => {
      most = Math.max(most, ++now);
      await new Promise((done) => setTimeout(done, 5));
      now--;
    })));
    expect(most).toBe(2);
  });

  it('der Schlüssel hängt an Rezept und Lauf', () => {
    const key = (list: Book): string => new Keys({ repo: b.root, game: path.join(b.root, 'spiel.exe'), data: path.join(b.root, 'data'), painted: b.root }, list).of(recipes[0]);
    const other = book();
    other.runs.set('tag', { id: 'tag', seed: 'anders' });
    expect(key(book())).toBe(key(book()));
    expect(key(other)).not.toBe(key(book()));
  });

  it('startet das Spiel mit festen Angaben und höchstens 900 Bildern je Start', () => {
    expect(gameArgs({ id: 'x', stand: 'dorf', spieler: 2, kamera: [1, 2] }, [5, 9], 'st', 'aus')).toEqual([
      '--saves', 'st', '--shots', 'aus', '--size', '1920x1080', '--players', '2', '--load', 'dorf', '--cam', '1,2', '--input', '0@0=-,1@0=-', '--at', '5,9',
    ]);
    expect(gameArgs({ id: 'x', begleiter: 2 }, [1], 'st', 'aus').join(' ')).toContain('--companions 2 --input');
    expect(chunks([3, 1, 2, 2], 2)).toEqual([[1, 2], [3]]);
  });

  it('schreibt Spielstände und Datenvarianten', () => {
    const stand = JSON.parse(standJson({ id: 'x', spieler: [{ x: 5 }] }, 16)) as { version: number; seed: string; players: Array<{ x: number }> };
    expect([stand.version, stand.seed, stand.players[0].x]).toEqual([16, 'k3c', 5]);
    const file = path.join(b.root, 'data', 'liste.json');
    writeFileSync(file, '{"l":[{"id":"a"},{"id":"b"}]}');
    applyVariant(path.join(b.root, 'data'), { id: 'v', aendern: [{ datei: 'liste.json', feld: 'l', anzahl: 4 }] });
    expect((JSON.parse(readFileSync(file, 'utf8')) as { l: Array<{ id: string }> }).l.map((x) => x.id)).toEqual(['a', 'a-1', 'a-2', 'b']);
    expect(() => applyVariant(path.join(b.root, 'data'), { id: 'v', aendern: [{ datei: 'liste.json', feld: 'x/y', wert: 1 }] })).toThrow('gibt es nicht');
  });
});

describe('Aufräumen', () => {
  it('nimmt den Arbeitsordner auch bei einem Fehler weg', async () => {
    const dir = workDir(b.root);
    await expect(within(dir, () => { mkdirSync(dir, { recursive: true }); return Promise.reject(new Error('kaputt')); })).rejects.toThrow('kaputt');
    expect(existsSync(dir)).toBe(false);
  });

  it('nimmt ihn bei Strg+C samt Kindprozess weg und endet mit 130', async () => {
    const dir = workDir(b.root);
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)']);
    tracked(child);
    const gone = new Promise<void>((done) => child.once('close', () => done()));
    try {
      await within(dir, async () => {
        mkdirSync(dir, { recursive: true });
        process.emit('SIGINT', 'SIGINT');
        expect(existsSync(dir)).toBe(false);
        await gone;
      });
      expect(exit).toHaveBeenCalledWith(130);
    } finally {
      exit.mockRestore();
    }
  });

  it('ein gesperrter Ordner bricht nichts ab, sondern wird gemeldet', () => {
    const said: string[] = [];
    clear(path.join(b.root, 'spiel.exe\0'), (line) => void said.push(line), 2);
    expect(said[0]).toContain('bleibt liegen');
  });

  it('meldet Reste beendeter Baue und löscht sie nicht', async () => {
    const [dead, own] = [workDir(b.root, 2 ** 30), workDir(b.root)];
    for (const dir of [dead, own]) mkdirSync(dir, { recursive: true });
    expect(leftovers(b.root)).toEqual([dead]);
    const said: string[] = [];
    await run({ wanted: ['S1'], say: (line) => void said.push(line) });
    expect(said.some((line) => line.includes(dead))).toBe(true);
    expect(existsSync(dead)).toBe(true);
  }, 30_000);
});

describe('Eingaben', () => {
  it('die Schriften gehören zum Schlüssel von Aufnahme und Film', () => {
    const key = (recipe: Recipe): string => new Keys({ repo: b.root, game: path.join(b.root, 'spiel.exe'), data: path.join(b.root, 'data'), painted: b.root }, book()).of(recipe);
    const film: Recipe = { code: 'S9', art: 'film', teile: ['tag@1-5'] };
    const before = [key(recipes[0]), key(film)];
    mkdirSync(path.join(b.root, 'public', 'schrift'), { recursive: true });
    writeFileSync(path.join(b.root, 'public', 'schrift', 'neu.ttf'), 'schrift');
    expect(key(recipes[0])).not.toBe(before[0]);
    expect(key(film)).not.toBe(before[1]);
  });

  it('eine unbekannte Lage ist ein Fehler', () => {
    const clip = { datei: 'a.png' };
    mkdirSync(path.join(b.root, 'truppen', 'wer'), { recursive: true });
    writeFileSync(path.join(b.root, 'truppen', 'wer', 'manifest.json'), JSON.stringify({ masstab: 32, animationen: { idle: clip, 'idle+last': clip } }));
    expect(figures(b.root, 'truppen/wer:idle+last')[0].over).toHaveLength(1);
    expect(() => figures(b.root, 'truppen/wer:idle+hut')).toThrow('keine Lage „hut“');
  });

  it('Einstellungen, die fehlen oder zu spät kommen, sind ein Fehler', async () => {
    const wait = (): Promise<void> => new Promise((done) => setTimeout(done, 60));
    const never = seedSettings(b.root, 1);
    await wait();
    expect(never.stop()).toContain('nie bereit');
    mkdirSync(path.join(b.root, '.k3c-shots-2-0'));
    const good = seedSettings(b.root, 2);
    await wait();
    expect(good.stop()).toBeUndefined();
    expect(existsSync(path.join(b.root, '.k3c-shots-2-0', '_settings.json'))).toBe(true);
    mkdirSync(path.join(b.root, '.k3c-shots-3-0'));
    await new Promise((done) => setTimeout(done, 1100));
    const late = seedSettings(b.root, 3);
    await wait();
    expect(late.stop()).toContain('nach dem Start');
  });

  it('maskiert Apostroph und Rückstrich in der Bilderliste', () => {
    expect(listed("C:\\Ralf's\\a.png")).toBe(String.raw`file 'C:/Ralf'\''s/a.png'`);
  });

  it('eine Vorlage bekommt nur Version und Namen', () => {
    mkdirSync(path.join(b.root, 'rust/crates/k3c-sim/src/island'), { recursive: true });
    writeFileSync(path.join(b.root, 'rust/crates/k3c-sim/src/island/save_version.rs'), 'pub const NATIVE_SAVE_VERSION: i64 = 21;');
    writeFileSync(path.join(b.root, 'szene.json'), '{"version":16,"campaignId":"alt","day":4}');
    expect(JSON.parse(standFile({ id: 'neu', vorlage: 'szene.json' }, b.root))).toEqual({ version: 21, campaignId: 'neu', day: 4 });
  });

  it('eine Vorlage lässt sich in Zeit, Ort und Welle ändern', () => {
    mkdirSync(path.join(b.root, 'rust/crates/k3c-sim/src/island'), { recursive: true });
    writeFileSync(path.join(b.root, 'rust/crates/k3c-sim/src/island/save_version.rs'), 'pub const NATIVE_SAVE_VERSION: i64 = 21;');
    writeFileSync(path.join(b.root, 'szene.json'), JSON.stringify({ time: 1, phase: 'day', players: [{ x: 5, depth: 1, gold: 60 }, { x: 7 }], stages: [{ depth: 0, wave: 2, hubLevel: 5 }] }));
    const stand = { id: 'neu', vorlage: 'szene.json', zeit: 9, phase: 'night', spieler: [{ x: 8 }], stufen: { 0: { welle: 1 } } };
    expect(JSON.parse(standFile(stand, b.root))).toEqual({
      version: 21, campaignId: 'neu', time: 9, phase: 'night', players: [{ x: 8, depth: 0, gold: 60 }, { x: 7 }], stages: [{ depth: 0, wave: 1, hubLevel: 5 }],
    });
  });
});
