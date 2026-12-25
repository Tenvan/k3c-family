// Inhalt der Seite als JSON: Menüpunkte mit Reitern und Stücken, Abgelegtes, Skizzen und Wünsche.

import { lookup } from './lookup';
import { PAGES, placeOf, type Page } from './pages';
import type { Piece, State, Wish } from './parts';
import { PLACE_CODE } from './places';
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
  world?: string;
  versions: VersionView[];
}

export interface GroupView {
  title: string;
  /** große Karten, sobald ein Bild quer übers Spielfeld geht */
  wide: boolean;
  pieces: PieceView[];
}

export interface PageView extends Pick<Page, 'id' | 'title' | 'lead' | 'focus' | 'plan' | 'worlds' | 'rows'> {
  /** Bild des Streifens im Menü */
  cover?: string;
  groups: GroupView[];
}

function view(piece: Piece, state: State): PieceView {
  const versions = (state.versions[piece.code] ?? []).map((v) => ({
    nr: v.nr,
    time: v.time,
    note: v.note,
    url: `/media/${piece.code}/${v.file}`,
    small: v.small && `/media/${piece.code}/${v.small}`,
  }));
  return { code: piece.code, title: piece.title, world: piece.world, versions };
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

/** Teile, deren Bilder ganze Szenen zeigen. */
const SCENES = new Set(['spiel', 'szenen']);

function groupsOf(page: Page, pieces: Piece[], state: State): GroupView[] {
  const groups = new Map<string, Piece[]>(page.groups.map((title) => [title, []]));
  for (const piece of pieces) {
    const place = placeOf(piece.part, piece.group);
    if (place.page !== page.id) continue;
    groups.set(place.group, [...(groups.get(place.group) ?? []), piece]);
  }
  return [...groups].filter(([, own]) => own.length > 0)
    .map(([title, own]) => ({ title, wide: own.some((p) => SCENES.has(p.part)), pieces: own.map((p) => view(p, state)) }));
}

function coverOf(code: string, state: State): string | undefined {
  const version = state.versions[code]?.at(-1);
  const file = version && [version.small, version.file].find((name) => name && /\.(png|jpg)$/i.test(name));
  return file && `/media/${code}/${file}`;
}

/** Wunsch mit dem Namen seines Ortes; Stücke kennt die Seite selbst. */
export type WishView = Wish & { title?: string };

const wishViews = (paths: Paths): WishView[] =>
  wishes(paths, true).map((wish) => (PLACE_CODE.test(wish.code) ? { ...wish, title: lookup(paths, wish.code)?.title } : wish));

/** Alles, was die Seite zeigt. Jedes Stück steht auf genau einer Seite; die Werkbank hält den Rest. */
export function listing(paths: Paths): { pages: PageView[]; wishes: WishView[] } {
  const { codes, state } = read(paths);
  const shown = codes.pieces.filter((p) => state.versions[p.code]?.length);
  const active = shown.filter((p) => !p.shelved);
  const pages = PAGES.map((page) => ({
    id: page.id, title: page.title, lead: page.lead, focus: page.focus, plan: page.plan, worlds: page.worlds, rows: page.rows, cover: coverOf(page.cover, state), groups: groupsOf(page, active, state),
  }));
  const shelved = shown.filter((p) => p.shelved).map((p) => ({ ...view(p, state), title: p.group ? `${p.group}: ${p.title}` : p.title }));
  const bench = pages[pages.length - 1];
  bench.groups.push({ title: 'Skizzen', wide: false, pieces: sketchViews(state) }, { title: 'Abgelegt', wide: false, pieces: shelved });
  bench.groups = bench.groups.filter((group) => group.pieces.length > 0);
  return { pages: pages.filter((page) => page.plan || page.groups.length > 0), wishes: wishViews(paths) };
}
