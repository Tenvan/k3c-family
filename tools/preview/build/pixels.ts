// Bildpunkte der Vorschau (B-1569): PNG lesen und schreiben, verkleinert übereinanderlegen, Beschriftung. Reine Rechnung,
// damit gleiche Blätter immer das gleiche Bild ergeben.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { png } from '../../paint/core/png';

export interface Pixels { w: number; h: number; d: Uint8Array }

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

function idat(file: Buffer): Buffer {
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + size));
    at += 12 + size;
  }
  return inflateSync(Buffer.concat(parts));
}

function paeth(left: number, up: number, corner: number): number {
  const guess = left + up - corner;
  const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
  if (a <= b && a <= c) return left;
  return b <= c ? up : corner;
}

/** Hebt die Zeilenfilter von PNG auf; liefert die Rohwerte ohne Filterbyte. */
function unfilter(raw: Buffer, line: number, h: number, n: number): Uint8Array {
  const out = new Uint8Array(line * h);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (line + 1)];
    const row = y * line;
    for (let x = 0; x < line; x++) {
      const left = x >= n ? out[row + x - n] : 0;
      const up = y > 0 ? out[row + x - line] : 0;
      const corner = x >= n && y > 0 ? out[row + x - line - n] : 0;
      const guess = [0, left, up, (left + up) >> 1, kind === 4 ? paeth(left, up, corner) : 0][kind];
      out[row + x] = raw[y * (line + 1) + 1 + x] + guess;
    }
  }
  return out;
}

/** Liest ein PNG mit 8 Bit je Kanal ohne Interlace (so schreiben es die Maler). */
export function readPng(file: string): Pixels {
  const raw = readFileSync(file);
  const [w, h, n] = [raw.readUInt32BE(16), raw.readUInt32BE(20), CHANNELS[raw[25]]];
  if (!n || raw[24] !== 8 || raw[28] !== 0) throw new Error(`${file}: nur 8 Bit ohne Interlace und Palette`);
  const v = unfilter(idat(raw), w * n, h, n);
  if (n === 4) return { w, h, d: v };
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const [grey, at] = [n < 3, i * n];
    d.set([v[at], v[grey ? at : at + 1], v[grey ? at : at + 2], n === 2 ? v[at + 1] : 255], i * 4);
  }
  return { w, h, d };
}

export const writePng = (file: string, p: Pixels): void => writeFileSync(file, png(Buffer.from(p.d.buffer, p.d.byteOffset, p.d.length), p.w, p.h));

export interface Patch {
  image: Pixels;
  /** Ausschnitt in `image` */
  x: number; y: number; w: number; h: number;
}
export interface Tone { mul: [number, number, number]; add: boolean }

/** Mittelt die Punkte des Ausschnitts unter einem Zielpunkt (Kasten); vormultipliziert, damit Ränder sauber bleiben. */
function sample({ image, x, y, w, h }: Patch, u0: number, v0: number, step: number, out: Float64Array): void {
  out.fill(0);
  const [u1, v1] = [Math.max(u0 + 1, u0 + step), Math.max(v0 + 1, v0 + step)];
  let count = 0;
  for (let v = Math.floor(v0); v < v1; v++) {
    for (let u = Math.floor(u0); u < u1; u++) {
      count++;
      if (u < 0 || v < 0 || u >= w || v >= h) continue;
      const at = ((y + v) * image.w + x + u) * 4;
      const alpha = image.d[at + 3];
      for (let c = 0; c < 3; c++) out[c] += (image.d[at + c] * alpha) / 255;
      out[3] += alpha;
    }
  }
  for (let c = 0; c < 4; c++) out[c] /= count;
}

/** Skaliert einen Ausschnitt; das Ergebnis ist vormultipliziert. */
export function shrunk(patch: Patch, scale: number): Pixels {
  const [w, h] = [Math.ceil(patch.w * scale), Math.ceil(patch.h * scale)];
  const d = new Uint8Array(w * h * 4);
  const s = new Float64Array(4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      sample(patch, x / scale, y / scale, 1 / scale, s);
      d.set(s, (y * w + x) * 4);
    }
  }
  return { w, h, d };
}

/** Legt ein vormultipliziertes Bild auf das Ziel; `add` addiert Licht statt zu decken. */
export function stamp(goal: Pixels, top: Pixels, x0: number, y0: number, { mul, add }: Tone): void {
  const right = Math.min(top.w, goal.w - x0);
  for (let y = Math.max(0, -y0); y < top.h && y + y0 < goal.h; y++) {
    for (let x = Math.max(0, -x0); x < right; x++) {
      const from = (y * top.w + x) * 4;
      const alpha = top.d[from + 3];
      if (alpha === 0) continue;
      const at = ((y + y0) * goal.w + x + x0) * 4;
      const keep = add ? 1 : 1 - alpha / 255;
      for (let c = 0; c < 3; c++) goal.d[at + c] = Math.min(255, goal.d[at + c] * keep + top.d[from + c] * mul[c]);
    }
  }
}

export interface Label { text: string; x: number; y: number; size: number; anchor?: 'middle' }
const FONT = path.resolve(import.meta.dirname, '../../../public/schrift/k3c.ttf');
const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** Schreibt die Beschriftung in der Schrift des Spiels auf das Bild. */
export function write(goal: Pixels, labels: Label[]): void {
  if (labels.length === 0) return;
  const lines = labels.map((l) => `<text x="${l.x}" y="${l.y}" font-size="${l.size}" fill="#f3e6c4"${l.anchor ? ` text-anchor="${l.anchor}"` : ''}>${escape(l.text)}</text>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${goal.w}" height="${goal.h}">${lines.join('')}</svg>`;
  const { pixels } = new Resvg(svg, { font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'K3C' } }).render();
  for (let at = 0; at < goal.d.length; at += 4) {
    const keep = 1 - pixels[at + 3] / 255;
    if (keep < 1) for (let c = 0; c < 3; c++) goal.d[at + c] = goal.d[at + c] * keep + pixels[at + c]; // resvg liefert vormultipliziert
  }
}
