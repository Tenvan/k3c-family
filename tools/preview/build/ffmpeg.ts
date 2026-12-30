// Aufrufe von ffmpeg für die Vorschau (B-1569): immer mit Argumentliste, immer ohne Zeitstempel und Rechnerspuren in der
// Datei, damit gleiche Eingaben die gleiche Prüfsumme ergeben.

import { execFile, spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Track } from './recipes';
import { tracked } from './work';

const QUIET = ['-y', '-hide_banner', '-loglevel', 'error'];
const SAME = ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact'];
const FILM = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const STILL = ['-frames:v', '1', '-update', '1', '-q:v', '2'];
const BUFFER = 1 << 24;

export function ffmpeg(args: string[]): Promise<void> {
  return new Promise((done, fail) => {
    tracked(execFile('ffmpeg', [...QUIET, ...args], { windowsHide: true, maxBuffer: BUFFER }, (e, _out, err) =>
      e ? fail(new Error(`ffmpeg: ${err.trim().split('\n').at(-1) || e.message}`)) : done()));
  });
}

export const hasFfmpeg = (): Promise<boolean> =>
  new Promise((done) => void execFile('ffmpeg', ['-version'], { windowsHide: true }, (e) => done(!e)));

/** Eine Datei in der Liste für concat; ein Apostroph beendet dort die Anführung und steht darum maskiert. */
export const listed = (file: string): string => `file '${file.replaceAll('\\', '/').replaceAll("'", String.raw`'\''`)}'`;

const TILE_WIDTH = 960;

/** Ausschnitt und Breite als Filterkette; gerade Maße, sonst lehnt der Film sie ab. */
export function shape(cut?: [number, number, number, number], width?: number): string {
  const steps: string[] = [];
  if (cut) steps.push(`crop=${cut[2]}:${cut[3]}:${cut[0]}:${cut[1]}`);
  if (width) steps.push(`scale=${width}:-2:flags=lanczos`);
  steps.push('crop=trunc(iw/2)*2:trunc(ih/2)*2');
  return steps.join(',');
}

/** Ein Bild oder mehrere gleich große in Spalten. */
export async function still(files: string[], out: string, look: { cut?: [number, number, number, number]; width?: number; columns?: number }): Promise<void> {
  const columns = Math.min(look.columns ?? 1, files.length);
  const width = look.width ?? (files.length > 1 && columns > 1 ? TILE_WIDTH : undefined);
  const inputs = files.flatMap((file) => ['-i', file]);
  const each = files.map((_, i) => `[${i}:v]${shape(look.cut, width)}[b${i}]`);
  if (files.length === 1) return ffmpeg([...inputs, '-filter_complex', each[0].replace('[b0]', '[aus]'), '-map', '[aus]', ...SAME, ...STILL, out]);
  const place = files.map((_, i) => {
    const x = Array.from({ length: i % columns }, () => 'w0').join('+') || '0';
    const y = Array.from({ length: Math.floor(i / columns) }, () => 'h0').join('+') || '0';
    return `${x}_${y}`;
  });
  const all = files.map((_, i) => `[b${i}]`).join('');
  const graph = `${each.join(';')};${all}xstack=inputs=${files.length}:layout=${place.join('|')}:fill=black[aus]`;
  await ffmpeg([...inputs, '-filter_complex', graph, '-map', '[aus]', ...SAME, ...STILL, out]);
}

/** Schreibt die Bilderliste für den Film; ffmpeg liest sie ohne Shell. */
export async function film(files: string[], out: string, list: string, look: { fps: number; cut?: [number, number, number, number]; width?: number; sound?: string; from?: number }): Promise<void> {
  const seconds = (1 / look.fps).toFixed(6);
  writeFileSync(list, `ffconcat version 1.0\n${files.map((f) => `${listed(f)}\nduration ${seconds}`).join('\n')}\n`);
  const sound = look.sound ? ['-ss', String(look.from ?? 0), '-i', look.sound] : [];
  const mix = look.sound ? ['-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k', '-shortest'] : ['-an'];
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, ...sound, '-vf', `${shape(look.cut, look.width)},fps=${look.fps}`, ...mix, ...SAME, ...FILM, out]);
}

/** Film aus rohen Bildern (RGBA), die der Aufrufer nacheinander liefert. */
export function rawFilm(out: string, size: { w: number; h: number; fps: number }, frames: Iterable<Buffer>): Promise<void> {
  const input = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${size.w}x${size.h}`, '-r', String(size.fps), '-i', 'pipe:0'];
  const child = spawn('ffmpeg', [...QUIET, ...input, '-an', ...SAME, ...FILM, out], { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
  tracked(child);
  return new Promise((done, fail) => {
    let err = '';
    child.stderr.on('data', (data: Buffer) => void (err += data.toString()));
    child.on('error', fail);
    child.stdin.on('error', () => undefined); // die Ursache meldet „close“
    child.on('close', (code) => (code === 0 ? done() : fail(new Error(`ffmpeg: ${err.trim()}`))));
    void (async () => {
      for (const frame of frames) if (!child.stdin.write(frame)) await new Promise((next) => child.stdin.once('drain', next));
      child.stdin.end();
    })();
  });
}

/** Mischt Klangspuren zu einem MP3; Pegel in dB, Zeiten in Sekunden. */
export async function sound(root: string, tracks: Track[], out: string, length?: number): Promise<void> {
  const inputs = tracks.flatMap((t) => [...(t.schleife ? ['-stream_loop', '-1'] : []), '-i', `${root}/${t.datei}`]);
  const each = tracks.map((t, i) => {
    const steps = [`atrim=start=${t.von ?? 0}${t.dauer ? `:duration=${t.dauer}` : ''}`, 'asetpts=PTS-STARTPTS', `volume=${t.pegel ?? 0}dB`];
    if (t.ein) steps.push(`afade=t=in:d=${t.ein}`);
    if (t.aus && t.dauer) steps.push(`afade=t=out:st=${t.dauer - t.aus}:d=${t.aus}`);
    if (t.ab) steps.push(`adelay=${Math.round(t.ab * 1000)}:all=1`);
    return `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,${steps.join(',')}[s${i}]`;
  });
  const all = tracks.map((_, i) => `[s${i}]`).join('');
  const graph = `${each.join(';')};${all}amix=inputs=${tracks.length}:duration=longest:normalize=0,alimiter=limit=0.95[aus]`;
  await ffmpeg([...inputs, '-filter_complex', graph, '-map', '[aus]', ...(length ? ['-t', String(length)] : []), ...SAME, '-c:a', 'libmp3lame', '-q:a', '3', out]);
}


const LETTER = { size: 46, line: 72, margin: 48, width: 1900, gap: 40 };

/** Zeilen in jeder Schrift untereinander. Der Text kommt aus Dateien, damit kein Zeichen als Filterbefehl gilt. */
export async function lettering(fonts: string[], lines: string[], out: string): Promise<void> {
  const near = (file: string): string => path.relative(process.cwd(), file).replaceAll('\\', '/'); // ein Laufwerk mit Doppelpunkt trennt im Filter
  const rows = fonts.flatMap((font, f) => lines.map((text, i) => ({ font, text, y: LETTER.margin + (f * lines.length + i) * LETTER.line + f * LETTER.gap })));
  const texts = rows.map((row, i) => {
    writeFileSync(`${out}-${i}.txt`, row.text);
    return `${out}-${i}.txt`;
  });
  const draw = rows.map((r, i) => `drawtext=fontfile=${near(r.font)}:textfile=${near(texts[i])}:expansion=none:fontsize=${LETTER.size}:fontcolor=0xf0e2c0:x=${LETTER.margin}:y=${r.y}`);
  const height = (rows.at(-1)?.y ?? 0) + LETTER.line + LETTER.margin;
  await ffmpeg(['-f', 'lavfi', '-i', `color=0x14181e:s=${LETTER.width}x${height}`, '-vf', draw.join(','), ...SAME, '-frames:v', '1', '-update', '1', out]);
  for (const file of texts) rmSync(file);
}
