// PNG schreiben (RGBA, 8 Bit) ohne fremde Bibliothek.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { klemme } from './color';
import type { Bild } from './image';

function teil(art: string, d: Buffer): Buffer {
  const kopf = Buffer.alloc(8), ende = Buffer.alloc(4);
  kopf.writeUInt32BE(d.length);
  kopf.write(art, 4, 'latin1');
  ende.writeUInt32BE(crc32(Buffer.concat([kopf.subarray(4), d])));
  return Buffer.concat([kopf, d, ende]);
}

/** Bildpunkte als RGBA8 mit gerader Farbe; `deckend` legt das Bild auf Schwarz. */
export function rgba8(b: Bild, deckend = false): Buffer {
  const o = Buffer.alloc(b.w * b.h * 4);
  for (let i = 0; i < o.length; i += 4) {
    const a = deckend ? 1 : klemme(b.d[i + 3]), k = a > 0 ? 255 / a : 0;
    for (let c = 0; c < 3; c++) o[i + c] = Math.round(klemme(b.d[i + c] * k, 0, 255));
    o[i + 3] = Math.round(a * 255);
  }
  return o;
}

/** PNG aus RGBA8. */
export function png(rgba: Buffer, w: number, h: number): Buffer {
  const roh = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(roh, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(w, 0);
  kopf.writeUInt32BE(h, 4);
  kopf[8] = 8;
  kopf[9] = 6;
  const marke = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([marke, teil('IHDR', kopf), teil('IDAT', deflateSync(roh, { level: 6 })), teil('IEND', Buffer.alloc(0))]);
}

export function speichere(pfad: string, b: Bild, deckend = false): void {
  writeFileSync(pfad, png(rgba8(b, deckend), b.w, b.h));
}
