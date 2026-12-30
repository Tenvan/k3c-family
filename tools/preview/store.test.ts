// Codes, Fassungen und Skizzen (B-1331/AC-01, AC-02).

import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listing } from './listing';
import { shelve, show } from './show';
import { collect } from './sketches';
import { codesJson, read, replace } from './store';
import { box, type Box } from './testbox';

vi.setConfig({ testTimeout: 60_000 }); // die Gleichzeitigkeit prüfen echte bun-Prozesse
const run = promisify(execFile);
const MAIN = fileURLToPath(new URL('./main.ts', import.meta.url));
const REPO = fileURLToPath(new URL('../../', import.meta.url));

let b: Box;
beforeEach(() => {
  b = box();
});
afterEach(() => b.remove());

const wolf = (file: string, extra = {}) => show(b.paths, { part: 'gegner', name: 'wolf-lauf', title: 'Lauf', group: 'Wolf', file, ...extra });

describe('Codes (AC-01)', () => {
  it('Buchstabe je Teil, eine Nummer über alle Teile, Code bleibt beim Namen', async () => {
    const first = await wolf(b.image('a.png'));
    const sound = await show(b.paths, { part: 'zauber', name: 'zauber-feuerball', file: b.image('b.png', 'b') });
    const again = await wolf(b.image('c.png', 'c'));
    expect([first.code, sound.code, again.code]).toEqual(['F1', 'Z2', 'F1']);
  });

  it('gleicher Name in einem anderen Teil ergibt einen neuen Code, der alte bleibt unberührt', async () => {
    const picture = await wolf(b.image('a.png'));
    const other = await show(b.paths, { part: 'zauber', name: 'wolf-lauf', title: 'Heulen', file: b.image('b.png', 'b') });
    expect([picture.code, other.code, other.version]).toEqual(['F1', 'Z2', 1]);
    expect((await wolf(b.image('c.png', 'c'))).code).toBe('F1');
    expect(read(b.paths).codes.pieces.map((p) => [p.code, p.part, p.title])).toEqual([['F1', 'gegner', 'Lauf'], ['Z2', 'zauber', 'Heulen']]);
  });

  it('zehn gleichzeitige Aufrufe ergeben zehn verschiedene Nummern', async () => {
    const names = Array.from({ length: 10 }, (_, i) => `stueck-${i}`);
    const env = { ...process.env, K3C_PREVIEW_ROOT: b.root };
    const calls = names.map((name) =>
      run('bun', [MAIN, 'zeig', '--teil', 'gegner', '--name', name, b.image(`${name}.png`, name)], { cwd: REPO, env, windowsHide: true }));
    await Promise.all(calls);
    const { codes, state } = read(b.paths);
    expect(new Set(codes.pieces.map((p) => p.code)).size).toBe(10);
    expect(codes.pieces.map((p) => p.name).sort()).toEqual(names);
    expect(codes.next).toBe(11);
    expect(Object.keys(state.versions)).toHaveLength(10);
  });

  it('zurückgesetztes codes.json (Branchwechsel): Stücke kommen zurück, keine Nummer doppelt', async () => {
    await wolf(b.image('a.png'));
    rmSync(b.paths.codes);
    const next = await show(b.paths, { part: 'zauber', name: 'zauber-neu', file: b.image('b.png', 'b') });
    expect(next).toMatchObject({ code: 'Z2', version: 1 });
    expect(await wolf(b.image('a.png', 'neu'))).toMatchObject({ code: 'F1', version: 2 });
    expect(read(b.paths).codes.pieces.map((p) => p.code)).toEqual(['F1', 'Z2']);
  });

  it('verlorener Zustand: alte Dateien werden nie überschrieben', async () => {
    const file = b.image('a.png');
    const old = readFileSync(file);
    await wolf(file);
    rmSync(b.paths.state);
    expect(await wolf(b.image('a.png', 'neu'))).toMatchObject({ code: 'F1', version: 2 });
    expect(readFileSync(path.join(b.paths.media, 'F1', '1.png')).equals(old)).toBe(true);
  });

  it('falscher Aufruf vergibt keine Nummer', async () => {
    await expect(wolf(path.join(b.root, 'fehlt.png'))).rejects.toThrow('Datei fehlt');
    await expect(wolf(b.image('x.txt'))).rejects.toThrow('Falsches Format');
    writeFileSync(path.join(b.root, 'leer.png'), '');
    await expect(wolf(path.join(b.root, 'leer.png'))).rejects.toThrow('leer');
    await expect(wolf(b.image('x.png'), { part: 'unsinn' })).rejects.toThrow('Unbekannter Teil');
    await expect(wolf(b.image('x.png'), { name: '../boese' })).rejects.toThrow('ungültig');
    expect(read(b.paths).codes).toEqual({ next: 1, pieces: [] });
  });

  it('codes.json: ein Stück je Zeile, gleich nach dem Einlesen', () => {
    const codes = { next: 3, pieces: [{ code: 'F1', name: 'a', title: 'A', part: 'gegner' as const }, { code: 'Z2', name: 'b', title: 'B', part: 'zauber' as const }] };
    const text = codesJson(codes);
    expect(JSON.parse(text)).toEqual(codes);
    expect(text.split('\n').filter((line) => line.includes('"code"'))).toHaveLength(2);
    expect(JSON.parse(codesJson({ next: 1, pieces: [] }))).toEqual({ next: 1, pieces: [] });
  });
});

describe('Fassungen (AC-02)', () => {
  it('nur neuer Inhalt ergibt eine Fassung, ältere Dateien bleiben unverändert', async () => {
    const file = b.image('a.png');
    const old = readFileSync(file);
    expect(await wolf(file)).toMatchObject({ version: 1, fresh: true });
    expect(await wolf(file)).toMatchObject({ version: 1, fresh: false });
    b.image('a.png', 'neu');
    expect(await wolf(file, { note: 'Beine länger' })).toMatchObject({ version: 2, fresh: true });
    const versions = read(b.paths).state.versions.F1;
    expect(versions.map((v) => [v.nr, v.file, v.note])).toEqual([[1, '1.png', undefined], [2, '2.png', 'Beine länger']]);
    expect(readFileSync(path.join(b.paths.media, 'F1', '1.png')).equals(old)).toBe(true);
    expect(readdirSync(path.join(b.paths.media, 'F1')).filter((name) => name.startsWith('eingang'))).toEqual([]);
  });

  it('gleichzeitiges Einstellen desselben Inhalts ergibt eine Fassung', async () => {
    const file = b.image('a.png');
    const shown = await Promise.all(Array.from({ length: 5 }, () => wolf(file)));
    expect(shown.filter((s) => s.fresh)).toHaveLength(1);
    expect(read(b.paths).state.versions.F1).toHaveLength(1);
    expect(readdirSync(path.join(b.paths.media, 'F1')).filter((name) => name.startsWith('eingang'))).toEqual([]);
  });

  it('Titel und Gruppe lassen sich auffrischen, ohne eine Fassung anzulegen', async () => {
    const file = b.image('a.png');
    await wolf(file);
    await wolf(file, { title: 'Lauf bei Nacht', group: undefined });
    expect(read(b.paths).codes.pieces[0]).toMatchObject({ code: 'F1', title: 'Lauf bei Nacht', group: 'Wolf' });
  });

  it('Abgelegtes behält Code und Fassungen und lässt sich zurückholen', async () => {
    const filled = () => listing(b.paths).pages.flatMap((page) => page.sections.flatMap((section) => section.tiles.flatMap((tile) => tile.pieces.map((piece) => [page.id, section.id, piece.title]))));
    await wolf(b.image('a.png'));
    expect(shelve(b.paths, ['f1', 'F9'], true)).toEqual(['F9']);
    expect(filled()).toEqual([['werkbank', 'abgelegt', 'Lauf']]);
    shelve(b.paths, ['F1'], false);
    expect(filled()).toEqual([['werkbank', 'ohne-platz', 'Lauf']]);
  });
});

describe('Skizzen', () => {
  const quiet = (file: string) => utimesSync(file, new Date(Date.now() - 60_000), new Date(Date.now() - 60_000));

  it('fertige Arbeitsbilder bekommen ein E mit fester Nummer, Gezeigtes bleibt außen vor', async () => {
    const sketch = b.image('arbeit/neu/wolf-beine.png', '');
    const piece = b.image('arbeit/wolf.png', 'stück');
    const busy = b.image('arbeit/halb.png', 'halb');
    await wolf(piece);
    for (const file of [sketch, piece]) quiet(file);
    const seen = new Map<string, number>();
    expect(await collect(b.paths, seen, ['arbeit'])).toBe(1);
    expect(await collect(b.paths, seen, ['arbeit'])).toBe(0);
    const { sketches } = read(b.paths).state;
    expect(Object.values(sketches).map((s) => [s.nr, s.title])).toEqual([[501, 'neu wolf beine']]);
    expect(existsSync(path.join(b.paths.sketches, sketches['arbeit/neu/wolf-beine.png'].file))).toBe(true);
    expect(existsSync(busy)).toBe(true);
  });

  it('fehlt der Arbeitsordner, passiert nichts', async () => {
    expect(await collect(b.paths, new Map(), ['gibt-es-nicht'])).toBe(0);
  });
});

describe('Austausch einer Datei', () => {
  const held = (code: string) => Object.assign(new Error(code), { code });

  it('wartet, wenn Windows sie kurz festhält; andere Fehler kommen sofort', () => {
    const rename = vi.fn().mockImplementationOnce(() => { throw held('EPERM'); });
    replace('a', 'b', rename);
    expect(rename).toHaveBeenCalledTimes(2);
    const broken = vi.fn(() => { throw held('ENOSPC'); });
    expect(() => replace('a', 'b', broken)).toThrow('ENOSPC');
    expect(broken).toHaveBeenCalledTimes(1);
  });
});
