// TTF-Schreiber: genau die Tabellen, die ein TrueType-Leser braucht (head, hhea, maxp, OS/2, hmtx, cmap Format 4, loca,
// glyf, kern Format 0, name, post). Gleiche Eingabe, gleiche Datei: das Datum im Kopf steht fest.

import type { OutlinePoint } from './fit';

export interface FontGlyph {
  /** Zeichencode; 0 = Ersatzzeichen (.notdef) */
  code: number;
  advance: number;
  outline: OutlinePoint[][];
}

export interface FontSpec {
  family: string;
  version: string;
  copyright: string;
  license: string;
  unitsPerEm: number;
  ascent: number;
  descent: number;
  capHeight: number;
  xHeight: number;
  weight: number;
  /** Erstes Zeichen ist das Ersatzzeichen, danach aufsteigend nach Zeichencode */
  glyphs: FontGlyph[];
  /** Unterschneidung: [linker Index, rechter Index, Wert] */
  kerning: [number, number, number][];
}

/** 2026-12-23 00:00 UTC in Sekunden seit 1904; fest, damit die Datei gleich bleibt. */
const STAMP = 3_880_828_800;

/** Schreibpuffer mit großen Enden (Big Endian). */
class Bytes {
  readonly data: number[] = [];

  u8(...v: number[]): this {
    for (const x of v) this.data.push(x & 255);
    return this;
  }

  u16(...v: number[]): this {
    for (const x of v) this.data.push((x >> 8) & 255, x & 255);
    return this;
  }

  u32(...v: number[]): this {
    for (const x of v) this.data.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
    return this;
  }

  tag(s: string): this {
    for (const c of s) this.data.push(c.charCodeAt(0));
    return this;
  }

  pad(n: number): this {
    while (this.data.length % n) this.data.push(0);
    return this;
  }
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Hüllrechteck der Umrisspunkte; leer bei Zeichen ohne Umriss. */
export function boxOf(outline: readonly (readonly OutlinePoint[])[]): Box {
  const all = outline.flat();
  if (all.length === 0) return { x0: 0, y0: 0, x1: 0, y1: 0 };
  const [xs, ys] = [all.map((p) => p.x), all.map((p) => p.y)];
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Ein Umriss im Format der Tabelle glyf (kurze Schritte und Wiederholungen gepackt). */
function glyphBytes(outline: readonly (readonly OutlinePoint[])[]): number[] {
  if (outline.length === 0) return [];
  const b = new Bytes();
  const box = boxOf(outline);
  b.u16(outline.length, box.x0, box.y0, box.x1, box.y1);
  let end = -1;
  for (const c of outline) b.u16((end += c.length));
  b.u16(0);
  const flags: number[] = [];
  const [xs, ys] = [new Bytes(), new Bytes()];
  let [px, py] = [0, 0];
  const step = (d: number, out: Bytes, short: number, same: number): number => {
    if (d === 0) return same;
    if (Math.abs(d) < 256) {
      out.u8(Math.abs(d));
      return short | (d > 0 ? same : 0);
    }
    out.u16(d);
    return 0;
  };
  for (const p of outline.flat()) {
    flags.push((p.on ? 1 : 0) | step(p.x - px, xs, 2, 16) | step(p.y - py, ys, 4, 32));
    [px, py] = [p.x, p.y];
  }
  for (let i = 0; i < flags.length; ) {
    let n = 1;
    while (flags[i + n] === flags[i] && n < 256) n++;
    if (n > 1) b.u8(flags[i] | 8, n - 1);
    else b.u8(flags[i]);
    i += n;
  }
  b.u8(...xs.data).u8(...ys.data);
  return b.pad(4).data;
}

function glyfAndLoca(glyphs: readonly FontGlyph[]): { glyf: number[]; loca: number[] } {
  const glyf: number[] = [];
  const loca = new Bytes();
  for (const g of glyphs) {
    loca.u32(glyf.length);
    for (const v of glyphBytes(g.outline)) glyf.push(v);
  }
  return { glyf, loca: loca.u32(glyf.length).data };
}

/** Suchhilfen der Tabellen: größte Zweierpotenz ≤ n, ihr Exponent und der Rest. */
function search(n: number, size: number): [number, number, number] {
  const exp = Math.floor(Math.log2(Math.max(n, 1)));
  const range = 2 ** exp * size;
  return [range, exp, n * size - range];
}

/** Zeichencode → Zeichen, Format 4 mit zusammenhängenden Läufen. */
function cmap(glyphs: readonly FontGlyph[]): number[] {
  const runs: { from: number; to: number; gid: number }[] = [];
  glyphs.forEach((g, gid) => {
    if (gid === 0) return;
    const last = runs[runs.length - 1];
    if (last && g.code === last.to + 1) last.to++;
    else runs.push({ from: g.code, to: g.code, gid });
  });
  const seg = [...runs, { from: 0xffff, to: 0xffff, gid: 0 }];
  const [range, exp, rest] = search(seg.length, 2);
  const t = new Bytes().u16(4, 16 + seg.length * 8, 0, seg.length * 2, range, exp, rest);
  for (const s of seg) t.u16(s.to);
  t.u16(0);
  for (const s of seg) t.u16(s.from);
  for (const s of seg) t.u16(s.gid === 0 ? 1 : s.gid - s.from);
  for (const _ of seg) t.u16(0);
  // zweimal dieselbe Tabelle: Unicode (0/3) und Windows (3/1)
  return new Bytes().u16(0, 2, 0, 3).u32(20).u16(3, 1).u32(20).u8(...t.data).data;
}

function kern(pairs: readonly [number, number, number][]): number[] {
  const sorted = [...pairs].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const b = new Bytes().u16(0, 1, 0, 14 + sorted.length * 6, 1, sorted.length, ...search(sorted.length, 6));
  for (const [l, r, v] of sorted) b.u16(l, r, v);
  return b.data;
}

function nameTable(f: FontSpec): number[] {
  const ps = f.family.replace(/[^A-Za-z0-9]/g, '');
  const entries: [number, string][] = [
    [0, f.copyright], [1, f.family], [2, 'Regular'], [3, `${ps}-${f.version}`], [4, f.family],
    [5, `Version ${f.version}`], [6, `${ps}-Regular`], [13, f.license],
  ];
  const text = new Bytes();
  const head = new Bytes().u16(0, entries.length, 6 + entries.length * 12);
  for (const [id, s] of entries) {
    const at = text.data.length;
    for (let i = 0; i < s.length; i++) text.u16(s.charCodeAt(i));
    head.u16(3, 1, 0x409, id, text.data.length - at, at);
  }
  return head.u8(...text.data).data;
}

function headTable(f: FontSpec, all: Box): number[] {
  const [major, minor] = f.version.split('.').map(Number);
  return new Bytes()
    .u32(0x10000, major * 65536 + Math.round((minor / 1000) * 65536), 0, 0x5f0f3cf5)
    .u16(0b1011, f.unitsPerEm)
    .u32(0, STAMP, 0, STAMP)
    .u16(all.x0, all.y0, all.x1, all.y1, 0, 8, 2, 1, 0).data;
}

function os2Table(f: FontSpec): number[] {
  const codes = f.glyphs.slice(1).map((g) => g.code);
  const em = f.unitsPerEm;
  const mean = f.glyphs.reduce((s, g) => s + g.advance, 0) / f.glyphs.length;
  const part = (k: number): number => Math.round(em * k);
  const b = new Bytes().u16(4, Math.round(mean), f.weight, 5, 0);
  b.u16(part(0.6), part(0.6), 0, part(0.08), part(0.6), part(0.6), 0, part(0.35), part(0.05), part(0.28), 0);
  // Panose offen; Zeichenbereiche: Latin, Latin-1, Satzzeichen, Pfeile, geometrische Formen, CJK
  b.u8(...Array<number>(10).fill(0)).u32(0x80000003, 1 << 5 | 1 << 13 | 1 << 27, 0, 0).tag('K3C ');
  b.u16(0x40, Math.min(...codes), Math.min(Math.max(...codes), 0xffff));
  b.u16(f.ascent, f.descent, 0, f.ascent, -f.descent).u32(1, 0);
  return b.u16(f.xHeight, f.capHeight, 0, 32, 2).data;
}

function tables(f: FontSpec): [string, number[]][] {
  const { glyf, loca } = glyfAndLoca(f.glyphs);
  const boxes = f.glyphs.map((g) => boxOf(g.outline));
  const drawn = f.glyphs.map((g, i) => ({ ...boxes[i], adv: g.advance })).filter((_, i) => f.glyphs[i].outline.length > 0);
  const low = (pick: (b: Box & { adv: number }) => number): number => Math.min(...drawn.map(pick));
  const high = (pick: (b: Box & { adv: number }) => number): number => Math.max(...drawn.map(pick));
  const all: Box = { x0: low((b) => b.x0), y0: low((b) => b.y0), x1: high((b) => b.x1), y1: high((b) => b.y1) };
  const count = f.glyphs.length;
  const maxPoints = Math.max(...f.glyphs.map((g) => g.outline.flat().length));
  const maxLoops = Math.max(...f.glyphs.map((g) => g.outline.length));
  const hmtx = new Bytes();
  f.glyphs.forEach((g, i) => hmtx.u16(g.advance, boxes[i].x0));
  const wide = Math.max(...f.glyphs.map((g) => g.advance));
  const hhea = new Bytes().u32(0x10000).u16(f.ascent, f.descent, 0, wide, all.x0, low((b) => b.adv - b.x1), all.x1);
  hhea.u16(1, 0, 0, 0, 0, 0, 0, 0, count);
  const maxp = new Bytes().u32(0x10000).u16(count, maxPoints, maxLoops, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0);
  const post = new Bytes().u32(0x30000, 0).u16(-Math.round(f.unitsPerEm * 0.1), Math.round(f.unitsPerEm * 0.05)).u32(0, 0, 0, 0, 0);
  return [
    ['OS/2', os2Table(f)], ['cmap', cmap(f.glyphs)], ['glyf', glyf], ['head', headTable(f, all)], ['hhea', hhea.data],
    ['hmtx', hmtx.data], ['kern', kern(f.kerning)], ['loca', loca], ['maxp', maxp.data], ['name', nameTable(f)], ['post', post.data],
  ];
}

/** Summe der 32-Bit-Wörter (Prüfsumme nach TrueType). */
export function checksum(data: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const word = (data[i] << 24) | ((data[i + 1] ?? 0) << 16) | ((data[i + 2] ?? 0) << 8) | (data[i + 3] ?? 0);
    sum = (sum + (word >>> 0)) >>> 0;
  }
  return sum;
}

/** Baut die ganze Datei. */
export function writeTtf(f: FontSpec): Uint8Array {
  const list = tables(f);
  const dir = new Bytes().u32(0x10000).u16(list.length, ...search(list.length, 16));
  const body = new Bytes();
  const start = 12 + list.length * 16;
  let headAt = 0;
  for (const [tag, data] of list) {
    const at = start + body.data.length;
    if (tag === 'head') headAt = at;
    dir.tag(tag).u32(checksum(data), at, data.length);
    for (const v of data) body.data.push(v & 255);
    body.pad(4);
  }
  const file = Uint8Array.from([...dir.data, ...body.data]);
  const adjust = (0xb1b0afba - checksum(file)) >>> 0;
  new DataView(file.buffer).setUint32(headAt + 8, adjust);
  return file;
}
