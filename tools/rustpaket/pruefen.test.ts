// Paketprüfung (aus pruefen_test.go): Pakete als Dateiliste im Speicher; nur der Lauf auf der Platte schreibt
// unter .work/tmp.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sandbox } from '../checkdiff/testrepo';
import { gruppen, lade, UNWIRED } from '../paint/registry';
import { main } from './app';
import { PAINTED_DIRS, pruefe, readSubsystem, type Entry } from './pruefen';
import { readRessourcen, ressourcenMangel } from './ressourcen';

const MIB = 1 << 20;
const LIZENZEN = 'Kopf\n\n==== a 1.0.0 (MIT) ====\n\n-- LICENSE --\ntext';

const MANIFEST = '<assemblyIdentity name="K3C.Game"/><dpiAwareness>permonitorv2</dpiAwareness><longPathAware>true</longPathAware>';
const RESSOURCEN = { symbol: true, manifest: MANIFEST };

/** Kleinste EXE für die Prüfung: Kopf mit Subsystem (2 Fenster, 3 Konsole) und, wenn `manifest`, ein Abschnitt `.rsrc`
 * mit Symbolgruppe und Manifest. */
function exe(subsystem: number, manifest = MANIFEST): Buffer {
  const pe = 0x40;
  const raw = 0x200;
  const bytes = Buffer.alloc(raw + 0x100 + manifest.length);
  bytes.writeUInt32LE(pe, 0x3c);
  bytes.write('PE', pe);
  bytes.writeUInt16LE(1, pe + 6); // ein Abschnitt
  bytes.writeUInt16LE(96, pe + 20); // Größe des optionalen Kopfs
  bytes.writeUInt16LE(subsystem, pe + 92);
  const section = pe + 24 + 96;
  bytes.write('.rsrc', section);
  bytes.writeUInt32LE(0x1000, section + 12);
  bytes.writeUInt32LE(raw, section + 20);
  const dir = (at: number, entries: [number, number][]) => {
    bytes.writeUInt16LE(entries.length, raw + at + 14);
    entries.forEach(([id, to], i) => {
      bytes.writeUInt32LE(id, raw + at + 16 + i * 8);
      bytes.writeUInt32LE(to >>> 0, raw + at + 20 + i * 8);
    });
  };
  const sub = (at: number) => 0x80000000 + at;
  dir(0, [[14, sub(0x40)], [24, sub(0x40)]]);
  dir(0x40, [[1, sub(0x60)]]);
  dir(0x60, [[0x409, 0x80]]);
  bytes.writeUInt32LE(0x1000 + 0x100, raw + 0x80);
  bytes.writeUInt32LE(manifest.length, raw + 0x84);
  bytes.write(manifest, raw + 0x100);
  return bytes;
}

const PAINTED = [
  ...['wald', 'hoehle', 'mine', 'eisen', 'kristall', 'britannien', 'nil', 'sengoku'].map((ort) => `gegend-${ort}`),
  'landschaft', 'hoehle', 'mine', 'eisen', 'kristall', 'gegner', 'bosse', 'bossplatz', 'objekte', 'weltbilder',
  'fluss-hoehle', 'fluss-mine', 'fluss-eisen', 'fluss-kristall',
  'anzeige', 'effekte', 'figuren', 'gebaeude-paper', 'icons', 'reittiere', 'seekarte', 'truppen', 'zauber',
  ...['britannien', 'nil', 'sengoku'].flatMap((w) => [`landschaft-${w}`, `gebaeude-${w}`]),
];
const LEVELS = ['forest', 'cave', 'mine', 'ironhold', 'crystal', 'britannien', 'nil', 'sengoku'];
const SCENES = ['data/painted-scenes/boss-grounds.json', 'data/painted-scenes/sea-chart.json'];

// Ein vollständiges Paket: Datei → Größe.
function fullPackage(): Map<string, number> {
  const files = [
    'k3c-game.exe', 'README.txt', 'LICENSE', 'LICENSE-ASSETS', 'LIZENZEN.txt', 'data/biomes.json',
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
  pruefe(entries(files), { maxExeBytes, lokal, lizenzen: () => lizenzen, subsystem: () => 2, ressourcen: () => RESSOURCEN });

describe('pruefe', () => {
  it('nimmt ein vollständiges Paket an', () => {
    expect(check(fullPackage())).toEqual({ mangel: [], n: 57 });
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
      pruefe(entries(fullPackage()), {
        maxExeBytes: 0, lokal: false, lizenzen: () => LIZENZEN, subsystem: () => subsystem, ressourcen: () => RESSOURCEN,
      }).mangel;
    expect(mangel(2)).toEqual([]);
    expect(mangel(3)).toEqual(['k3c-game.exe öffnet ein Konsolenfenster']);
    expect(mangel(undefined)).toEqual(['k3c-game.exe ist kein lesbares Windows-Programm']);
  });

  it('verlangt Symbol und Manifest in der Spiel-EXE', () => {
    const box = sandbox('rustpaket-exe');
    try {
      const file = path.join(box.root, 'k3c-game.exe');
      writeFileSync(file, exe(2));
      expect(readRessourcen(file)).toEqual(RESSOURCEN);
      expect(ressourcenMangel(readRessourcen(file))).toEqual([]);
      writeFileSync(file, exe(2, '<assemblyIdentity name="K3C.Game"/>'));
      expect(ressourcenMangel(readRessourcen(file))).toEqual([
        'k3c-game.exe: Manifest ohne permonitorv2', 'k3c-game.exe: Manifest ohne longPathAware',
      ]);
      writeFileSync(file, 'x');
      expect(ressourcenMangel(readRessourcen(file))).toContain('k3c-game.exe ohne Spiel-Symbol');
    } finally {
      box.remove();
    }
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
      n: 62,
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
      expect(run(['pruefen', '-data', data, dir])).toEqual({ code: 0, out: `✅ Paket ${dir} vollständig (57 Dateien)\n`, err: '' });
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
