// Stücke einstellen und ablegen (B-1331): Gleicher Name mit neuem Inhalt ergibt eine neue Fassung, gleicher Inhalt keine.

import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { PARTS, type PartId } from './parts';
import { change, type Data, type Paths } from './store';
import { shrink } from './thumb';

const SMALL_WIDTH = 960;
const SHOWABLE = /\.(png|gif|mp4|mp3)$/i;
const NAME = /^[a-z0-9-]+$/;

export interface ShowRequest {
  part: string;
  name: string;
  file: string;
  title?: string;
  group?: string;
  /** Kennung der Welt, „alle“ hebt die Zuordnung auf */
  world?: string;
  note?: string;
}

export interface Shown {
  code: string;
  version: number;
  /** false: Inhalt gleich der letzten Fassung */
  fresh: boolean;
}

export const sumOf = (file: string): string => createHash('sha1').update(readFileSync(file)).digest('hex');

/** Prüft vor jeder Nummernvergabe; die Meldung geht an den Aufrufer. */
function check(req: ShowRequest): (typeof PARTS)[number] {
  const part = PARTS.find((p) => p.id === req.part);
  if (!part) throw new Error(`Unbekannter Teil „${req.part}“. Erlaubt: ${PARTS.map((p) => p.id).join(', ')}`);
  if (!NAME.test(req.name)) throw new Error(`Name „${req.name}“ ungültig: nur Kleinbuchstaben, Ziffern und Striche`);
  if (req.world !== undefined && !NAME.test(req.world)) throw new Error(`Welt „${req.world}“ ungültig`);
  if (!SHOWABLE.test(req.file)) throw new Error(`Falsches Format (erlaubt: png, gif, mp4, mp3): ${req.file}`);
  const size = statSync(req.file, { throwIfNoEntry: false })?.size;
  if (size === undefined) throw new Error(`Datei fehlt: ${req.file}`);
  if (size === 0) throw new Error(`Datei ist leer: ${req.file}`);
  return part;
}

/** Findet oder vergibt den Code (Name je Teil: nie über Teile hinweg) und frischt Titel und Gruppe auf. */
function reserve(data: Data, req: ShowRequest, letter: string): string {
  let piece = data.codes.pieces.find((p) => p.name === req.name && p.part === req.part);
  if (!piece) {
    piece = { code: `${letter}${data.codes.next++}`, name: req.name, title: req.title ?? req.name, part: req.part as PartId };
    data.codes.pieces.push(piece);
  }
  if (req.title) piece.title = req.title;
  if (req.group) piece.group = req.group;
  if (req.world === 'alle') delete piece.world;
  else if (req.world) piece.world = req.world;
  return piece.code;
}

/** Nächste Fassung: auch größer als jede Datei im Ordner, damit ein verlorener Zustand nie alte Fassungen überschreibt. */
function nextVersion(dir: string, last: number): number {
  const files = readdirSync(dir).map((name) => Number.parseInt(name, 10)).filter(Number.isFinite);
  return Math.max(last, ...files) + 1;
}

/**
 * Nimmt ein Stück auf oder legt eine neue Fassung an. Der Code wird zuerst reserviert, dann wird ohne Sperre kopiert und
 * verkleinert; sichtbar ist die Fassung erst, wenn alles fertig liegt.
 */
export async function show(paths: Paths, req: ShowRequest, now = Date.now()): Promise<Shown> {
  const part = check(req);
  const sum = sumOf(req.file);
  const slot = change(paths, (data) => {
    const code = reserve(data, req, part.letter);
    return { code, last: data.state.versions[code]?.at(-1) };
  });
  if (slot.last?.sum === sum) return { code: slot.code, version: slot.last.nr, fresh: false };

  const dir = path.join(paths.media, slot.code);
  const ext = path.extname(req.file).toLowerCase();
  const incoming = path.join(dir, `eingang-${randomUUID()}${ext}`);
  mkdirSync(dir, { recursive: true });
  copyFileSync(req.file, incoming);
  const small = await shrink(incoming, `${incoming}-klein`, SMALL_WIDTH);
  return change(paths, (data) => {
    const versions = (data.state.versions[slot.code] ??= []);
    const last = versions.at(-1);
    if (last?.sum === sum) {
      for (const file of [incoming, small]) if (file) rmSync(file);
      return { code: slot.code, version: last.nr, fresh: false };
    }
    const nr = nextVersion(dir, last?.nr ?? 0);
    const file = `${nr}${ext}`;
    const smallFile = small && `${nr}-klein${path.extname(small)}`;
    renameSync(incoming, path.join(dir, file));
    if (small && smallFile) renameSync(small, path.join(dir, smallFile));
    versions.push({ nr, file, ...(smallFile ? { small: smallFile } : {}), time: now, ...(req.note ? { note: req.note } : {}), sum });
    return { code: slot.code, version: nr, fresh: true };
  });
}

/** Verschiebt Stücke nach „Abgelegt“ oder holt sie zurück; liefert die unbekannten Codes. */
export function shelve(paths: Paths, codes: string[], shelved: boolean): string[] {
  return change(paths, (data) =>
    codes.filter((code) => {
      const piece = data.codes.pieces.find((p) => p.code === code.toUpperCase());
      if (!piece) return true;
      if (shelved) piece.shelved = true;
      else delete piece.shelved;
      return false;
    }));
}
