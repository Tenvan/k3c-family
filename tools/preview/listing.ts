// Inhalt der Seite als JSON: Teile mit ihren Stücken, Abgelegtes, Skizzen und Wünsche.

import { PARTS, type Piece, type State } from './parts';
import { read, type Paths } from './store';
import { wishes } from './wishes';

interface VersionView {
  nr: number;
  time: number;
  note?: string;
  url: string;
  small?: string;
}

export interface PieceView {
  code: string;
  title: string;
  group?: string;
  versions: VersionView[];
}

export interface PartView {
  id: string;
  title: string;
  wide: boolean;
  pieces: PieceView[];
}

function view(piece: Piece, state: State): PieceView {
  const versions = (state.versions[piece.code] ?? []).map((v) => ({
    nr: v.nr,
    time: v.time,
    note: v.note,
    url: `/media/${piece.code}/${v.file}`,
    small: v.small && `/media/${piece.code}/${v.small}`,
  }));
  return { code: piece.code, title: piece.title, group: piece.group, versions };
}

/** So viele Skizzen zeigt die Seite, neueste zuerst; ältere bleiben in .preview/ gespeichert. */
export const SHOWN_SKETCHES = 100;

function sketchViews(state: State): PieceView[] {
  return Object.values(state.sketches)
    .sort((a, b) => b.time - a.time)
    .slice(0, SHOWN_SKETCHES)
    .map((s) => ({
      code: `E${s.nr}`,
      title: s.title,
      versions: [{ nr: 1, time: s.time, url: `/sketch/${s.file}?z=${Math.round(s.time)}` }],
    }));
}

/** Alles, was die Seite zeigt; Teile ohne Inhalt fallen weg. */
export function listing(paths: Paths): { parts: PartView[]; wishes: ReturnType<typeof wishes> } {
  const { codes, state } = read(paths);
  const shown = codes.pieces.filter((p) => state.versions[p.code]?.length);
  const parts: PartView[] = PARTS.map((part) => ({
    id: part.id,
    title: part.title,
    wide: part.wide,
    pieces: shown.filter((p) => p.part === part.id && !p.shelved).map((p) => view(p, state)),
  }));
  const shelved = shown
    .filter((p) => p.shelved)
    .map((p) => ({ ...view(p, state), group: undefined, title: p.group ? `${p.group}: ${p.title}` : p.title }));
  parts.push({ id: 'abgelegt', title: 'Abgelegt', wide: false, pieces: shelved });
  parts.push({ id: 'skizzen', title: 'Skizzen', wide: false, pieces: sketchViews(state) });
  return { parts: parts.filter((p) => p.pieces.length > 0), wishes: wishes(paths, true) };
}
