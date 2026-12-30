// Paketprüfung (B-1137): Pflichtdateien, Pflichtordner, verbotene Reste, fremde Daten, alte Grafik, EXE-Größen und Start ohne Konsolenfenster. `pruefe` arbeitet auf einer
// Liste von Einträgen (Tests ohne Platte), `listEntries` liest sie aus dem Paketordner.

import { closeSync, lstatSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import path from 'node:path';
import { repoDaten } from './daten';
import { readRessourcen, ressourcenMangel, type Ressourcen } from './ressourcen';

/** Entry ist eine Datei oder ein Ordner, `path` relativ zum Paketordner mit `/`. */
export interface Entry {
  path: string;
  dir: boolean;
  size: number;
}

// Pflichtdateien des Rust-Pakets (relativ zum Paketordner).
const REQUIRED_FILES = [
  'k3c-game.exe', 'README.txt', 'LICENSE', 'LICENSE-ASSETS', 'LIZENZEN.txt', 'public/schrift/LICENSE',
  // gemalter Look (Entscheidung 015): je Ebene und eigener Oberwelt ihre Datei, dazu die Zuordnung der Stücke zu den Ebenenpaketen
  ...['forest', 'cave', 'mine', 'ironhold', 'crystal', 'britannien', 'nil', 'sengoku'].map((ebene) => `data/painted/${ebene}.json`), 'data/painted-packs.json',
  // gemalte Szenen: Gebiete der Endbosse und Seekarte
  'data/painted-scenes/boss-grounds.json', 'data/painted-scenes/sea-chart.json',
];

// Größte erlaubte Fenster-EXE (RU56, B-1135: Schwelle 5 MB, kein GUI-Framework).

// Pflichtordner müssen mindestens eine Datei enthalten, deren Name auf das Suffix endet (leer = beliebig).
// data/worlds hält die Welten des Pakets (B-1210). Die gemalten Gruppen stehen einzeln da: Fehlt eine, startet
// das Spiel nicht. Der Test gleicht die Liste mit `tools/paint` ab.
export const PAINTED_DIRS = [
  'landschaft', 'hoehle', 'mine', 'eisen', 'kristall', // die fünf Ebenen
  ...['wald', 'hoehle', 'mine', 'eisen', 'kristall', 'britannien', 'nil', 'sengoku'].map((ort) => `gegend-${ort}`), // Gegenden je Landschaft (B-1393)
  'fluss-hoehle', 'fluss-mine', 'fluss-eisen', 'fluss-kristall', // eigener Fluss je Tiefe
  ...['britannien', 'nil', 'sengoku'].flatMap((welt) => [`landschaft-${welt}`, `gebaeude-${welt}`]), // eigene Welten (B-1417)
  'figuren', 'reittiere', 'truppen', 'gegner', 'bosse', 'bossplatz',
  'gebaeude-paper', 'objekte', 'icons', 'effekte', 'zauber', // `gebaeude-paper` heißt auch die gemalte Gruppe
  'anzeige', 'seekarte', 'weltbilder',
];
const REQUIRED_DIRS: [dir: string, suffix: string][] = [
  ['data', '.json'], ['data/worlds', '.json'],
  ...PAINTED_DIRS.map((group): [string, string] => [`public/grafik/gemalt/${group}`, 'manifest.json']),
  ['public/audio', ''],
];

const FORBIDDEN_EXT = ['.go', '.rs', '.pdb', '.tmp'];
const FORBIDDEN_NAMES = ['go.mod', 'go.sum', 'assets.txt', 'Cargo.toml', 'Cargo.lock'];
const FORBIDDEN_DIRS = ['saves', 'reports', '.git', '.work', 'target', 'trace'];
// Entstehen beim Spielen aus dem Paket (Spielstände, Berichte, Aufzeichnung): im Entwicklungsordner erlaubt (-lokal),
// im Paket zum Weitergeben nicht.
const RUNTIME_DIRS = ['saves', 'reports', 'trace'];

/** Alte Grafik früherer Pakete (NW14): Rig-Teile und alles in public/grafik außer gemalt/. `game:dist` räumt sie weg. */
const isOldArt = (p: string): boolean => p === 'public/rig' || /^public\/grafik\/(?!gemalt$)[^/]+$/.test(p);

const baseName = (p: string): string => p.slice(p.lastIndexOf('/') + 1);

/** Ordner, in die nicht abgestiegen wird (geduldete Laufzeit-Ordner und verbotene Ordner). */
function skipsDir(p: string, lokal: boolean): boolean {
  return (lokal && RUNTIME_DIRS.includes(p)) || FORBIDDEN_DIRS.includes(baseName(p)) || isOldArt(p);
}

/** forbiddenFile nennt den Grund, warum eine Datei nicht ins Paket gehört (Go-Reste, Quellen, Entwickler-Dateien). */
function forbiddenFile(p: string): string {
  const base = baseName(p);
  const ext = FORBIDDEN_EXT.find((e) => base.endsWith(e));
  if (ext) return `Endung ${ext}`;
  if (FORBIDDEN_NAMES.includes(base)) return 'Entwickler-Datei';
  if (isOldArt(p)) return 'alte Grafik';
  if (p.startsWith('data/') && base.endsWith('.md')) return 'Doku unter data/';
  return '';
}

// Wie %.1f in Go: Hälften zur geraden Ziffer (Bytes·10 / 2^20 ist exakt).
function mib(bytes: number): string {
  const scaled = (bytes * 10) / (1 << 20);
  let tenths = Math.floor(scaled);
  const rest = scaled - tenths;
  if (rest > 0.5 || (rest === 0.5 && tenths % 2 === 1)) tenths++;
  return (tenths / 10).toFixed(1);
}

const tooBig = (file: string, size: number, max: number): string =>
  `${file} zu groß: ${mib(size)} MiB, erlaubt ${mib(max)} MiB`;

/** missing prüft Pflichtdateien, Pflichtordner und EXE-Größen gegen die Dateiliste. */
function missing(files: Map<string, number>, maxExeBytes: number): string[] {
  const mangel = REQUIRED_FILES.filter((f) => !files.has(f)).map((f) => `Pflichtdatei fehlt: ${f}`);
  const game = files.get('k3c-game.exe') ?? 0;
  if (maxExeBytes > 0 && game > maxExeBytes) mangel.push(tooBig('k3c-game.exe', game, maxExeBytes));
  const names = [...files.keys()];
  for (const [dir, suffix] of REQUIRED_DIRS) {
    if (!names.some((f) => f.startsWith(`${dir}/`) && f.endsWith(suffix))) {
      mangel.push(`Pflichtordner leer oder fehlt: ${dir} (erwartet *${suffix})`);
    }
  }
  return mangel;
}

// Reihenfolge wie filepath.WalkDir: je Ebene nach Name, ein Ordner vor seinem Inhalt.
function walkOrder(a: Entry, b: Entry): number {
  const left = a.path.split('/');
  const right = b.path.split('/');
  for (let i = 0; i < left.length && i < right.length; i++) {
    if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  }
  return left.length - right.length;
}

/** Windows-Programm mit Fenster (IMAGE_SUBSYSTEM_WINDOWS_GUI); 3 hieße Konsole. */
const SUBSYSTEM_WINDOW = 2;

export interface Check {
  maxExeBytes: number;
  lokal: boolean;
  /** Inhalt von LIZENZEN.txt, undefined wenn nicht lesbar. */
  lizenzen: () => string | undefined;
  /** Feld Subsystem aus dem Kopf von k3c-game.exe, undefined wenn nicht lesbar. */
  subsystem: () => number | undefined;
  /** Symbol und Manifest von k3c-game.exe (B-1118), undefined wenn nicht lesbar. */
  ressourcen: () => Ressourcen | undefined;
  /** Dateien unter `data/` im Repo; andere im Paket sind fremd (B-1443). */
  daten?: ReadonlySet<string>;
}

/** Das Spiel startet ohne Konsolenfenster (B-1141). */
function consoleWindow(subsystem: number | undefined): string[] {
  if (subsystem === undefined) return ['k3c-game.exe ist kein lesbares Windows-Programm'];
  return subsystem === SUBSYSTEM_WINDOW ? [] : ['k3c-game.exe öffnet ein Konsolenfenster'];
}

/** Je Crate-Abschnitt muss unter einer Zeile `-- … --` Text stehen (Lizenztexte enthalten selbst Linien aus `=`). */
function licenseGaps(text: string): string[] {
  const parts = text.split(/^==== (\S+ \S+) \(.+\) ====$/m);
  if (parts.length < 3) return ['LIZENZEN.txt enthält keinen Crate-Abschnitt'];
  const mangel: string[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const texts = parts[i + 1].split(/^-- .+ --$/m).slice(1);
    if (!texts.some((t) => t.trim() !== '')) mangel.push(`LIZENZEN.txt: kein Lizenztext für ${parts[i]}`);
  }
  return mangel;
}

/** pruefe liefert je Mangel eine Zeile (leer = vollständig); n ist die Zahl der geprüften Dateien. */
export function pruefe(entries: Entry[], check: Check): { mangel: string[]; n: number } {
  const mangel: string[] = [];
  const files = new Map<string, number>();
  const skipped: string[] = [];
  for (const entry of [...entries].sort(walkOrder)) {
    if (skipped.some((dir) => entry.path.startsWith(`${dir}/`))) continue;
    if (entry.dir) {
      if (!skipsDir(entry.path, check.lokal)) continue;
      skipped.push(entry.path);
      if (!(check.lokal && RUNTIME_DIRS.includes(entry.path))) mangel.push(`${isOldArt(entry.path) ? 'alte Grafik' : 'verbotener Ordner'}: ${entry.path}`);
      continue;
    }
    files.set(entry.path, entry.size);
    const reason = forbiddenFile(entry.path);
    if (reason) mangel.push(`verbotene Datei: ${entry.path} (${reason})`);
    else if (check.daten && entry.path.startsWith('data/') && !check.daten.has(entry.path)) {
      mangel.push(`fremde Datei: ${entry.path} (nicht im Repo)`);
    }
  }
  mangel.push(...missing(files, check.maxExeBytes));
  if (files.has('LIZENZEN.txt')) mangel.push(...licenseGaps(check.lizenzen() ?? ''));
  if (files.has('k3c-game.exe')) mangel.push(...consoleWindow(check.subsystem()), ...ressourcenMangel(check.ressourcen()));
  return { mangel, n: files.size };
}

/** listEntries liest den Paketordner; Links werden nicht verfolgt, übersprungene Ordner nicht geöffnet. */
export function listEntries(root: string, lokal: boolean, rel = ''): Entry[] {
  const res: Entry[] = [];
  for (const item of readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const p = rel ? `${rel}/${item.name}` : item.name;
    if (item.isDirectory()) {
      res.push({ path: p, dir: true, size: 0 });
      if (!skipsDir(p, lokal)) res.push(...listEntries(root, lokal, p));
    } else {
      res.push({ path: p, dir: false, size: lstatSync(path.join(root, p)).size });
    }
  }
  return res;
}

function readText(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
}

function readBytes(fd: number, at: number, length: number): Buffer | undefined {
  const bytes = Buffer.alloc(length);
  return readSync(fd, bytes, 0, length, at) === length ? bytes : undefined;
}

/** readSubsystem liest das Feld Subsystem einer EXE: Beginn des PE-Kopfs an 0x3C, das Feld 92 Bytes dahinter. */
export function readSubsystem(file: string): number | undefined {
  let fd: number | undefined;
  try {
    fd = openSync(file, 'r');
    const start = readBytes(fd, 0x3c, 4)?.readUInt32LE(0);
    const head = start === undefined ? undefined : readBytes(fd, start, 94);
    return head?.toString('latin1', 0, 4) === 'PE\0\0' ? head.readUInt16LE(92) : undefined;
  } catch {
    return undefined;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function isDirectory(dir: string): boolean {
  try {
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function checkDir(dir: string, maxExeBytes: number, lokal: boolean, daten: ReadonlySet<string>): { mangel: string[]; n: number } {
  try {
    const lizenzen = () => readText(path.join(dir, 'LIZENZEN.txt'));
    const subsystem = () => readSubsystem(path.join(dir, 'k3c-game.exe'));
    const ressourcen = () => readRessourcen(path.join(dir, 'k3c-game.exe'));
    return pruefe(listEntries(dir, lokal), { maxExeBytes, lokal, lizenzen, subsystem, ressourcen, daten });
  } catch (e) {
    return { mangel: [`Paketordner nicht lesbar: ${e instanceof Error ? e.message : String(e)}`], n: 0 };
  }
}

/** pruefen meldet die Mängel eines Paketordners nach `out` und wirft, wenn es welche gibt. */
export function pruefen(dir: string, maxExeMib: number, lokal: boolean, out: (text: string) => void, repoData: string): void {
  if (!isDirectory(dir)) throw new Error(`paketordner ${dir} fehlt (erst task rust:game:build)`);
  const { mangel, n } = checkDir(dir, maxExeMib * (1 << 20), lokal, repoDaten(repoData).files);
  if (mangel.length > 0) {
    for (const m of mangel) out(`❌ ${m}\n`);
    throw new Error(`paket ${dir} unvollständig (${mangel.length} Mängel)`);
  }
  out(`✅ Paket ${dir} vollständig (${n} Dateien)\n`);
}
