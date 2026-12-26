// Paketprüfung (aus pruefen_test.go): Pakete als Dateiliste im Speicher; nur der Lauf auf der Platte schreibt
// unter .work/tmp.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sandbox } from '../checkdiff/testrepo';
import { gruppen, lade, UNWIRED } from '../paint/registry';
import { main } from './app';
import { PAINTED_DIRS, pruefe, readSubsystem, type Entry } from './pruefen';

const MIB = 1 << 20;
const LIZENZEN = 'Kopf\n\n==== a 1.0.0 (MIT) ====\n\n-- LICENSE --\ntext';

/** Kleinste EXE für die Prüfung: nur der Kopf mit dem Feld Subsystem (2 Fenster, 3 Konsole). */
function exe(subsystem: number): Buffer {
  const bytes = Buffer.alloc(0x40 + 94);
  bytes.writeUInt32LE(0x40, 0x3c);
  bytes.write('PE', 0x40);
  bytes.writeUInt16LE(subsystem, 0x40 + 92);
  return bytes;
}

const PAINTED = [
  'landschaft', 'hoehle', 'mine', 'eisen', 'kristall', 'gegner', 'bosse', 'bossplatz', 'objekte', 'weltbilder',
  'fluss-hoehle', 'fluss-mine', 'fluss-eisen', 'fluss-kristall',
  'anzeige', 'effekte', 'figuren', 'gebaeude-paper', 'icons', 'reittiere', 'seekarte', 'truppen', 'zauber',
];
const LEVELS = ['forest', 'cave', 'mine', 'ironhold', 'crystal'];
const SCENES = ['data/painted-scenes/boss-grounds.json', 'data/painted-scenes/sea-chart.json'];

// Ein vollständiges Paket: Datei → Größe.
function fullPackage(): Map<string, number> {
  const files = [
    'k3c-game.exe', 'k3c-devwin.exe', 'README.txt', 'LICENSE', 'LICENSE-ASSETS', 'LIZENZEN.txt', 'data/biomes.json',
    'data/worlds/standard.json', 'public/audio/README.md',
    'public/schrift/LICENSE', 'data/painted-packs.json', ...SCENES,
    ...LEVELS.map((l) => `data/painted/${l}.json`), ...PAINTED.map((g) => `public/grafik/gemalt/${g}/stueck/manifest.json`),
  ];
  return new Map(files.map((f) => [f, 3]));
}

/** Dateiliste samt der Ordner, wie sie `listEntries` liefert. */
function entries(files: Map<string, number>): Entry[] {
  const dirs = new Set<string>();
  for (const file of files.keys()) {
    const parts = file.split('/');
    for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
  }
  return [
    ...[...dirs].map((p) => ({ path: p, dir: true, size: 0 })),
    ...[...files].map(([p, size]) => ({ path: p, dir: false, size })),
  ];
}

const check = (files: Map<string, number>, maxExeBytes = 40 * MIB, lokal = false, lizenzen = LIZENZEN) =>
  pruefe(entries(files), { maxExeBytes, lokal, lizenzen: () => lizenzen, subsystem: () => 2 });

describe('pruefe', () => {
  it('nimmt ein vollständiges Paket an', () => {
    expect(check(fullPackage())).toEqual({ mangel: [], n: 41 });
  });

  it('meldet fehlende Pflichtdateien und -ordner', () => {
    const p = fullPackage();
    for (const name of ['LIZENZEN.txt', 'public/audio/README.md', 'data/worlds/standard.json']) p.delete(name);
    const { mangel } = check(p);
    expect(mangel).toContain('Pflichtdatei fehlt: LIZENZEN.txt');
    expect(mangel).toContain('Pflichtordner leer oder fehlt: public/audio (erwartet *)');
    expect(mangel).toContain('Pflichtordner leer oder fehlt: data/worlds (erwartet *.json)');
  });

  it('verlangt ein Spiel ohne Konsolenfenster', () => {
    const mangel = (subsystem: number | undefined) =>
      pruefe(entries(fullPackage()), { maxExeBytes: 0, lokal: false, lizenzen: () => LIZENZEN, subsystem: () => subsystem }).mangel;
    expect(mangel(2)).toEqual([]);
    expect(mangel(3)).toEqual(['k3c-game.exe öffnet ein Konsolenfenster']);
    expect(mangel(undefined)).toEqual(['k3c-game.exe ist kein lesbares Windows-Programm']);
  });

  it.each(SCENES)('verlangt die gemalte Szene %s', (name) => {
    const p = fullPackage();
    p.delete(name);
    expect(check(p).mangel).toContain(`Pflichtdatei fehlt: ${name}`);
  });

  // Ohne eine gemalte Gruppe startet das Spiel nicht.
  it.each(PAINTED)('verlangt die gemalte Gruppe %s mit Manifest', (group) => {
    const p = fullPackage();
    p.delete(`public/grafik/gemalt/${group}/stueck/manifest.json`);
    p.set(`public/grafik/gemalt/${group}/stueck/ruhe.png`, 1);
    expect(check(p).mangel).toEqual([`Pflichtordner leer oder fehlt: public/grafik/gemalt/${group} (erwartet *manifest.json)`]);
  });

  it('kennt jede gemalte Gruppe, die das Spiel braucht', async () => {
    const pieces = (await Promise.all(gruppen().map(lade))).flat();
    const groups = new Set(pieces.map((p) => p.id.split('/')[0]).filter((g) => !UNWIRED.test(g)));
    expect([...PAINTED_DIRS].sort()).toEqual([...groups].sort());
  }, 60_000);

  it('verlangt die Dateien des gemalten Looks', () => {
    const p = fullPackage();
    p.delete('data/painted/cave.json');
    p.delete('data/painted-packs.json');
    expect(check(p).mangel).toEqual(['Pflichtdatei fehlt: data/painted/cave.json', 'Pflichtdatei fehlt: data/painted-packs.json']);
  });

  it('meldet verbotene Dateien und Ordner', () => {
    const p = fullPackage();
    for (const name of ['data/x.go', 'assets.txt', 'saves/s1.json', 'data/README.md', 'LIZENZEN.txt.tmp', 'public/schrift/go.mod']) {
      p.set(name, 1);
    }
    // Reihenfolge wie WalkDir; der Inhalt von saves/ wird nicht gezählt
    expect(check(p)).toEqual({
      mangel: [
        'verbotene Datei: LIZENZEN.txt.tmp (Endung .tmp)',
        'verbotene Datei: assets.txt (Entwickler-Datei)',
        'verbotene Datei: data/README.md (Doku unter data/)',
        'verbotene Datei: data/x.go (Endung .go)',
        'verbotene Datei: public/schrift/go.mod (Entwickler-Datei)',
        'verbotener Ordner: saves',
      ],
      n: 46,
    });
  });

  // tools/sync löscht im Ziel nichts: Ein altes Paket behielte Papierbilder und Rig-Teile.
  it.each([false, true])('meldet alte Grafik (-lokal %s)', (lokal) => {
    const p = fullPackage();
    for (const name of ['figuren/index.paper.json', 'figuren/koenig/idle.png', 'golden.json']) p.set(`public/grafik/${name}`, 1);
    p.set('public/rig/rig.json', 1);
    expect(check(p, 40 * MIB, lokal).mangel).toEqual([
      'alte Grafik: public/grafik/figuren', 'verbotene Datei: public/grafik/golden.json (alte Grafik)', 'alte Grafik: public/rig',
    ]);
  });

  it('meldet zu große EXE und Lizenzdatei ohne Crate', () => {
    const p = fullPackage().set('k3c-game.exe', 3 * MIB);
    const { mangel } = check(p, 2 * MIB, false, 'Kopf ohne Crate-Abschnitt');
    expect(mangel).toContain('k3c-game.exe zu groß: 3.0 MiB, erlaubt 2.0 MiB');
    expect(mangel).toContain('LIZENZEN.txt enthält keinen Crate-Abschnitt');
  });

  it('verlangt je Bibliothek einen Lizenztext', () => {
    const ohne = [
      'Kopf\n====\n', '==== a 1.0.0 (MIT) ====\n\n-- LICENSE --\ntext',
      '==== b 2.0.0 ((MIT OR Apache-2.0) AND Unicode-3.0) ====\n\nDas Crate. Lizenz: MIT\nQuelle: x',
      '==== c 0.4.0+sdk-1 (Apache-2.0) ====\n\n-- LICENSE --\n\n',
    ].join('\n\n');
    expect(check(fullPackage(), 40 * MIB, false, ohne).mangel).toEqual([
      'LIZENZEN.txt: kein Lizenztext für b 2.0.0', 'LIZENZEN.txt: kein Lizenztext für c 0.4.0+sdk-1',
    ]);
    const mit = '==== a 1.0.0 (MIT) ====\n\n-- MIT (Standardtext) --\nCopyright\n================\nmehr';
    expect(check(fullPackage(), 40 * MIB, false, mit).mangel).toEqual([]);
  });

  it('prüft die Fenster-EXE', () => {
    const p = fullPackage().set('k3c-devwin.exe', 6 * MIB);
    expect(check(p).mangel).toContain('k3c-devwin.exe zu groß: 6.0 MiB, erlaubt 5.0 MiB');
    p.delete('k3c-devwin.exe');
    expect(check(p).mangel).toContain('Pflichtdatei fehlt: k3c-devwin.exe');
  });

  // Im Entwicklungsordner (-lokal) sind Spielstände, Berichte und die Aufzeichnung nach dem Spielen kein Mangel.
  it('duldet mit -lokal die Laufzeit-Ordner', () => {
    const p = fullPackage();
    for (const name of ['saves/s1.json', 'reports/r.json', 'trace/messung-nacht.jsonl.gz']) p.set(name, 1);
    expect(check(p, 40 * MIB, true).mangel).toEqual([]);
    expect(check(p).mangel).toContain('verbotener Ordner: saves');
  });
});

describe('main pruefen', () => {
  const run = (args: string[]) => {
    let out = '';
    let err = '';
    const code = main(args, { out: (t) => void (out += t.toString()), err: (t) => void (err += t) });
    return { code, out, err };
  };

  it('meldet einen fehlenden Ordner', () => {
    expect(run(['pruefen', 'gibt-es-nicht'])).toEqual({
      code: 1,
      out: '',
      err: '❌ rustpaket: paketordner gibt-es-nicht fehlt (erst task rust:game:build)\n',
    });
  });

  it('liest einen Paketordner von der Platte', () => {
    const box = sandbox('rustpaket');
    try {
      const dir = path.join(box.root, 'paket');
      const data = path.join(box.root, 'data');
      for (const [file] of fullPackage()) {
        if (file.startsWith('data/')) {
          mkdirSync(path.dirname(path.join(box.root, file)), { recursive: true });
          writeFileSync(path.join(box.root, file), 'x');
        }
        mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
        writeFileSync(path.join(dir, file), file === 'LIZENZEN.txt' ? LIZENZEN : 'x');
      }
      const game = path.join(dir, 'k3c-game.exe');
      for (const broken of ['', 'x', Buffer.alloc(200), exe(2).subarray(0, 100)]) {
        writeFileSync(game, broken);
        expect(readSubsystem(game)).toBeUndefined();
      }
      expect(readSubsystem(path.join(dir, 'fehlt.exe'))).toBeUndefined();
      for (const subsystem of [3, 2]) {
        writeFileSync(game, exe(subsystem));
        expect(readSubsystem(game)).toBe(subsystem);
      }
      expect(run(['pruefen', '-data', data, dir])).toEqual({ code: 0, out: `✅ Paket ${dir} vollständig (41 Dateien)\n`, err: '' });
      mkdirSync(path.join(dir, 'reports')); // auch ein leerer verbotener Ordner zählt
      expect(run(['pruefen', '-data', data, dir]).out).toBe('❌ verbotener Ordner: reports\n');
      expect(run(['pruefen', '-lokal', '-data', data, dir]).code).toBe(0);
      writeFileSync(path.join(dir, 'data', 'worlds', 'rom.json'), 'x');
      expect(run(['pruefen', '-lokal', '-data', data, dir]).out).toBe('❌ fremde Datei: data/worlds/rom.json (nicht im Repo)\n');
    } finally {
      box.remove();
    }
  });

  it('lehnt falsche Aufrufe ab', () => {
    expect(run([]).code).toBe(2);
    expect(run(['anders']).code).toBe(2);
    expect(run(['pruefen']).err).toContain('genau ein Paketordner erwartet');
    expect(run(['pruefen', '-x', '.']).err).toContain('flag provided but not defined: -x');
    expect(run(['pruefen', '-max-exe-mib', 'viel', '.']).code).toBe(1);
    expect(run(['lizenzen'])).toEqual({ code: 1, out: '', err: '❌ rustpaket: -exe fehlt\n' });
  });
});
