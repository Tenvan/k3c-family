// Kleine Ausgaben für die Übersicht, damit die Seite auch mit vielen Filmen flüssig bleibt. ffmpeg ist optional: Fehlt
// es, zeigt die Übersicht das große Bild.

import { execFile } from 'node:child_process';
import { statSync } from 'node:fs';
import path from 'node:path';

const FILM = ['-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const IMAGE = ['-frames:v', '1', '-q:v', '3'];

/** Bis hierher lohnt keine kleine Ausgabe. */
const SMALL_ENOUGH = 150_000;

/** Verkleinert ein Bild zu JPG oder einen Film; liefert den Pfad oder undefined (schon klein, anderes Format, kein ffmpeg). */
export function shrink(file: string, target: string, width: number): Promise<string | undefined> {
  const ext = path.extname(file).toLowerCase();
  if (!['.png', '.jpg', '.mp4'].includes(ext) || statSync(file).size <= SMALL_ENOUGH) return Promise.resolve(undefined);
  const film = ext === '.mp4';
  const out = target + (film ? '.mp4' : '.jpg');
  const scale = `scale='trunc(min(iw,${width})/2)*2':-2:flags=lanczos`;
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-i', file, '-vf', scale, ...(film ? FILM : IMAGE), out];
  return new Promise((done) => {
    execFile('ffmpeg', args, { windowsHide: true }, (error) => done(error ? undefined : out));
  });
}
