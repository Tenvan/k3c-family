// Schreibt fertige Klänge als OGG (Vorbis) und misst sie über ffmpeg nach EBU R128.
import { spawnSync } from 'node:child_process';
import { renameSync } from 'node:fs';
import { SR, biquad, stereo, type Stereo } from './dsp/core';
import { momentan } from './dsp/loudness';

const ffmpeg = (args: string[], input?: Buffer) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', ...args], { input, maxBuffer: 1 << 30, windowsHide: true });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString('utf8').trim().split('\n').slice(-3).join(' ')}`);
  return r;
};

const roh = (s: Stereo): Buffer => {
  const a = new Float32Array(2 * s.l.length);
  for (let i = 0; i < s.l.length; i++) { a[2 * i] = s.l[i]; a[2 * i + 1] = s.r[i]; }
  return Buffer.from(a.buffer);
};

const EIN = ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1'];

/** OGG mit fester Seriennummer: gleicher Klang, gleiche Datei. Erst daneben, dann umbenannt. */
export function schreibeOgg(ziel: string, s: Stereo, guete: number): void {
  const neben = `${ziel}.neu.ogg`;
  ffmpeg([...EIN, '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libvorbis', '-q:a', String(guete), '-serial_offset', '1', neben], roh(s));
  renameSync(neben, ziel);
}

/** MP3 nur für die Vorschau; für Schleifen ungeeignet, der Kodierer legt Stille an den Rand. */
export function schreibeMp3(ziel: string, s: Stereo): void {
  ffmpeg([...EIN, '-c:a', 'libmp3lame', '-b:a', '192k', ziel], roh(s));
}

export function lies(datei: string): Stereo {
  const b = ffmpeg(['-v', 'error', '-i', datei, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-']).stdout, n = Math.floor(b.length / 8), s = stereo(n);
  for (let i = 0; i < n; i++) { s.l[i] = b.readFloatLE(8 * i); s.r[i] = b.readFloatLE(8 * i + 4); }
  return s;
}

export interface Messung { /** Sekunden */ dauer: number; lufs: number; /** echte Spitze (dBTP) */ spitze: number; /** Sprung an der Naht, geteilt durch den 99-%-Sprung im Stück */ naht: number; /** lautester Moment (400 ms) in LUFS */ moment: number }

/** Sprung vom Ende zum Anfang im Vergleich zu üblichen Sprüngen: unter 1 fällt die Naht nicht auf. */
export function naht(s: Stereo): number {
  let groesst = 0;
  for (const x of [s.l, s.r]) {
    const n = x.length, d = new Float32Array(n - 1);
    for (let i = 1; i < n; i++) d[i - 1] = Math.abs(x[i] - x[i - 1]);
    d.sort();
    groesst = Math.max(groesst, Math.abs(x[0] - x[n - 1]) / (d[Math.floor(n * 0.99)] + 1e-9));
  }
  return groesst;
}

/** Misst die Datei so, wie das Spiel sie hört (nach dem Kodieren). */
export function miss(datei: string): Messung {
  const text = ffmpeg(['-nostats', '-i', datei, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString('utf8'), q = text.slice(text.lastIndexOf('Summary:'));
  const wert = (r: RegExp) => Number(q.match(r)?.[1] ?? NaN), s = lies(datei);
  return { dauer: s.l.length / SR, lufs: wert(/I:\s+(-?[\d.]+)/), spitze: wert(/Peak:\s+(-?[\d.]+)/), naht: naht(s), moment: momentan(s) };
}

/**
 * Zeitpunkt (s) des stärksten Pegelsprungs höchstens `um` Sekunden vor oder nach `soll`, gegen die Zeittafel der Zauber. Gemessen
 * wird ab 250 Hz, weil tiefe Töne träge anschwellen; `um` ist kleiner als der Abstand der Harfentöne eines Laufs.
 */
export function einschlag(q: Stereo, soll: number, um = 0.05): number {
  const s = { l: biquad(q.l.slice(), 'hoch', 250), r: biquad(q.r.slice(), 'hoch', 250) }, breit = Math.round(0.008 * SR);
  const summe = (ab: number): number => { let p = 0; for (let i = Math.max(0, ab); i < ab + breit && i < s.l.length; i++) p += s.l[i] ** 2 + s.r[i] ** 2; return p; };
  let best = 0, wo = 0;
  for (let i = Math.round((soll - um) * SR); i <= (soll + um) * SR; i += SR / 1000) { const d = summe(i) - summe(i - breit); if (d > best) { best = d; wo = i; } }
  return wo / SR;
}
