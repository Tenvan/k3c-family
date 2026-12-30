// Windows-Ressourcen einer EXE (B-1118): Symbol und Manifest aus dem Abschnitt `.rsrc` des PE-Kopfs.

import { readFileSync } from 'node:fs';

/** Arten der Ressourcen (RT_GROUP_ICON, RT_MANIFEST). */
const GROUP_ICON = 14;
const MANIFEST = 24;
const SUBDIR = 0x80000000;

export interface Ressourcen {
  symbol: boolean;
  /** Text des Manifests, leer ohne Manifest. */
  manifest: string;
}

interface Section {
  va: number;
  raw: number;
}

function rsrcSection(b: Buffer): Section | undefined {
  const pe = b.readUInt32LE(0x3c);
  if (b.toString('latin1', pe, pe + 4) !== 'PE\0\0') return undefined;
  const first = pe + 24 + b.readUInt16LE(pe + 20);
  for (let i = 0; i < b.readUInt16LE(pe + 6); i++) {
    const at = first + i * 40;
    if (b.toString('latin1', at, at + 8) === '.rsrc\0\0\0') return { va: b.readUInt32LE(at + 12), raw: b.readUInt32LE(at + 20) };
  }
  return undefined;
}

/** Einträge eines Verzeichnisses der Ressourcen: Kennung → Zeiger. */
function directory(b: Buffer, at: number): [id: number, to: number][] {
  const count = b.readUInt16LE(at + 12) + b.readUInt16LE(at + 14);
  return Array.from({ length: count }, (_, i) => [b.readUInt32LE(at + 16 + i * 8), b.readUInt32LE(at + 20 + i * 8)]);
}

/** Text der ersten Ressource unter dem Zeiger `to` (Name, dann Sprache, dann Daten). */
function firstText(b: Buffer, s: Section, to: number): string {
  let next = to;
  for (let depth = 0; depth < 3 && next >= SUBDIR; depth++) next = directory(b, s.raw + next - SUBDIR)[0]?.[1] ?? 0;
  const rva = b.readUInt32LE(s.raw + next);
  const size = b.readUInt32LE(s.raw + next + 4);
  const start = s.raw + rva - s.va;
  return b.toString('utf8', start, start + size);
}

/** readRessourcen liest Symbol und Manifest; undefined, wenn die Datei kein lesbares PE-Programm ist. */
export function readRessourcen(file: string): Ressourcen | undefined {
  try {
    const b = readFileSync(file);
    const s = rsrcSection(b);
    if (!s) return { symbol: false, manifest: '' };
    const types = new Map(directory(b, s.raw));
    const manifest = types.get(MANIFEST);
    return { symbol: types.has(GROUP_ICON), manifest: manifest === undefined ? '' : firstText(b, s, manifest) };
  } catch {
    return undefined;
  }
}

/** Was die Spiel-EXE tragen muss (B-1118), je Mangel eine Zeile. */
export function ressourcenMangel(r: Ressourcen | undefined): string[] {
  const mangel: string[] = [];
  if (!r?.symbol) mangel.push('k3c-game.exe ohne Spiel-Symbol');
  for (const teil of ['K3C.Game', 'permonitorv2', 'longPathAware']) {
    if (!r?.manifest.includes(teil)) mangel.push(`k3c-game.exe: Manifest ohne ${teil}`);
  }
  return mangel;
}
