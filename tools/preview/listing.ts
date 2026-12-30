// Inhalt der Seite als JSON: Menü, Seiten, Abschnitte und je Platz eine Kachel (B-1573), dazu Wünsche und alte Adressen.

import { settlement } from './buildings';
import { lookup } from './lookup';
import { movedTabs } from './moved';
import { MENU, allPages } from './pages';
import { worldOfPicture, worldOfPiece } from './origins';
import type { Piece, State, Wish } from './parts';
import type { Picture } from './pictures';
import { PLACE_CODE, assign, readPlaces } from './places';
import { byRank, placer, type Page, type Section, type Slot, type Spot } from './slots';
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
  versions: VersionView[];
}

/** `own` hat ein eigenes Bild, `shared` zeigt das einer anderen Seite, `missing` fehlt, `absent` gibt es dort nicht. */
export type TileState = 'own' | 'shared' | 'missing' | 'absent';

export interface TileView extends Pick<Slot, 'id' | 'title' | 'hint' | 'detail'> {
  state: TileState;
  /** steht auf jeder Kachel mit Bild; ohne Stück der Code des Gebäudes, des Reittiers oder des Platzes selbst */
  code?: string;
  /** eigener Code des Platzes, falls einmal vergeben; er führt auch dann hierher, wenn inzwischen ein Stück hier liegt */
  place?: string;
  /** warum der Platz kein eigenes Bild hat */
  reason?: string;
  art?: Picture[][];
  /** das Hauptbild zuerst */
  pieces: PieceView[];
  /** Adresse des gemeinsamen Bildes */
  from?: string;
}

export interface SectionView extends Pick<Section, 'id' | 'title' | 'shape' | 'view'> {
  tiles: TileView[];
}

export interface PageView extends Pick<Page, 'id' | 'key' | 'title' | 'lead' | 'kind' | 'depth' | 'backdrop'> {
  sections: SectionView[];
}

/** Wunsch mit dem Namen seines Ortes; Stücke kennt die Seite selbst. */
export type WishView = Wish & { title?: string };

export interface Listing {
  menu: typeof MENU;
  pages: PageView[];
  wishes: WishView[];
  /** alter Reiter → Seite/Abschnitt */
  moved: Record<string, string>;
}

function view(piece: Piece, state: State): PieceView {
  const versions = (state.versions[piece.code] ?? []).map((v) => ({
    nr: v.nr, time: v.time, note: v.note, url: `/media/${piece.code}/${v.file}`, small: v.small && `/media/${piece.code}/${v.small}`,
  }));
  return { code: piece.code, title: piece.title, versions };
}

/** So viele Skizzen zeigt die Seite, neueste zuerst; ältere bleiben in .preview/ gespeichert. */
export const SHOWN_SKETCHES = 100;

const sketchViews = (state: State): PieceView[] =>
  Object.values(state.sketches).sort((a, b) => b.time - a.time).slice(0, SHOWN_SKETCHES)
    .map((s) => ({ code: `E${s.nr}`, title: s.title, versions: [{ nr: 1, time: s.time, url: `/sketch/${s.file}?z=${Math.round(s.time)}` }] }));

const address = ({ page, section, slot }: Spot): string => `${page}/${section}/${slot}`;

/** Schlüssel eines Platzes in places.json. */
const slotKey = (page: Page, section: Section, slot: Slot): string => `kachel/${page.key}/${section.id}/${slot.id}`;

/** Codes der Orte nach Schlüssel. Fehlt der eines Gebäudes oder eines gemalten Platzes, wird er vergeben; das geschieht nur einmal. */
function placeCodes(paths: Paths, pages: Page[], own: Map<string, Piece[]>): Map<string, string> {
  const codes = () => new Map(Object.entries(readPlaces(paths)).map(([code, key]) => [key, code]));
  const all = pages.flatMap((page) => page.sections.flatMap((section) => section.slots.map((slot) => ({ page, section, slot }))));
  let known = codes();
  if (!all.every(({ slot }) => !slot.detail?.building || known.has(`gebaeude/${slot.detail.building}`))) {
    settlement(paths);
    known = codes();
  }
  const bare = all.filter(({ page, section, slot }) => slot.art && !slot.absent && !own.has(`${page.key}/${section.id}/${slot.id}`) && !thingCode(known, page, slot));
  const missing = bare.map(({ page, section, slot }) => slotKey(page, section, slot)).filter((key) => !known.has(key));
  if (missing.length === 0) return known;
  assign(paths, 'W', missing);
  return codes();
}

interface Build {
  state: State;
  pages: Map<string, Page>;
  /** Stücke je Platz, das Hauptbild zuerst */
  own: Map<string, Piece[]>;
  codes: Map<string, string>;
  /** Kennungen aller Welten */
  worlds: string[];
}

const isFilled = (b: Build, where: string, slot: Slot): boolean => Boolean(slot.art) || b.own.has(where);

/** Code des Gebäudes oder Reittiers auf einem Platz; das erste Tier einer Welt trägt noch den alten Schlüssel. */
function thingCode(codes: Map<string, string>, page: Page, { id, detail }: Slot): string | undefined {
  if (detail?.building) return codes.get(`gebaeude/${detail.building}`);
  if (!detail?.mount || page.kind !== 'world') return undefined;
  return codes.get(`${page.key}/reittier/${detail.mount}`) ?? (id === 'eigen-1' ? codes.get(`${page.key}/reittier`) : undefined);
}

function codeOf(b: Build, page: Page, section: Section, slot: Slot): string | undefined {
  const [first] = b.own.get(`${page.key}/${section.id}/${slot.id}`) ?? [];
  return first?.code ?? thingCode(b.codes, page, slot) ?? b.codes.get(slotKey(page, section, slot));
}

/** Zeigt der Platz einer Welt nur Bilder fremder Welten, nennt dies die erste davon; dann fehlt sein eigenes Bild noch. */
function strangerOn(b: Build, page: Page, slot: Slot, pieces: Piece[]): string | undefined {
  if (page.kind !== 'world') return undefined;
  const art = (slot.art ?? []).flat().map((image) => worldOfPicture(image, b.worlds));
  const shown = pieces.map((piece) => worldOfPiece(piece, b.state.versions[piece.code]?.at(-1)?.nr ?? 1, b.worlds));
  const all = [...art, ...shown];
  return all.every((world) => world !== undefined && world !== page.key) ? all[0] : undefined;
}

/** Platz, dessen Bild hier gilt, wenn er selbst eines hat. */
function sourceOf(b: Build, from: string | undefined): { page: Page; address: string; code?: string } | undefined {
  const [key, section, id] = (from ?? '').split('/');
  const page = b.pages.get(key);
  const part = page?.sections.find((s) => s.id === section);
  const slot = part?.slots.find((s) => s.id === id);
  if (!page || !part || !slot || !isFilled(b, `${key}/${section}/${id}`, slot)) return undefined;
  return { page, address: `${page.id}/${section}/${id}`, code: codeOf(b, page, part, slot) };
}

function tileOf(b: Build, page: Page, section: Section, slot: Slot): TileView {
  const { id, title, hint, detail, art } = slot;
  const pieces = b.own.get(address({ page: page.key, section: section.id, slot: id })) ?? [];
  const place = b.codes.get(slotKey(page, section, slot));
  const base = { id, title, hint, detail, ...(place ? { place } : {}), pieces: pieces.map((piece) => view(piece, b.state)) };
  if (slot.absent) return { ...base, state: 'absent', reason: 'gibt es hier nicht' };
  if (art || pieces.length > 0) {
    const filled = { ...base, art, code: codeOf(b, page, section, slot) };
    const stranger = strangerOn(b, page, slot, pieces);
    return stranger ? { ...filled, state: 'missing', reason: `fehlt noch, zeigt ${b.pages.get(stranger)?.title}` } : { ...filled, state: 'own' };
  }
  const source = sourceOf(b, slot.from);
  if (source) return { ...base, state: 'shared', from: source.address, code: source.code, reason: `wie ${source.page.title}` };
  return { ...base, state: 'missing', reason: 'fehlt noch' };
}

const pieceTile = (piece: PieceView): TileView => ({ id: piece.code, code: piece.code, title: piece.title, state: 'own', pieces: [piece] });

/** Je Stück eine Kachel; dazu die Skizzen der Maler und alles nicht Gewählte. */
function benchTiles(b: Build, section: Section, shown: Piece[]): TileView[] {
  if (section.id === 'skizzen') return sketchViews(b.state).map(pieceTile);
  const pieces = section.id === 'abgelegt' ? shown.filter((piece) => piece.shelved) : [...b.own].filter(([where]) => where.startsWith(`werkbank/${section.id}/`)).flatMap(([, own]) => own);
  return pieces.map((piece) => ({ ...pieceTile(view(piece, b.state)), ...(piece.group ? { hint: piece.group } : {}) }));
}

function sectionOf(b: Build, page: Page, section: Section, shown: Piece[]): SectionView {
  const tiles = page.kind === 'bench' ? benchTiles(b, section, shown) : section.slots.map((slot) => tileOf(b, page, section, slot));
  return { id: section.id, title: section.title, shape: section.shape, view: section.view, tiles };
}

const wishViews = (paths: Paths): WishView[] =>
  wishes(paths, true).map((wish) => (PLACE_CODE.test(wish.code) ? { ...wish, title: lookup(paths, wish.code)?.title } : wish));

const isStill = (state: State) => (piece: Piece): boolean => /\.(png|jpg)$/i.test(state.versions[piece.code]?.at(-1)?.file ?? '');

/** Ordnet Stücke ihren Plätzen zu, je Platz das Hauptbild zuerst. */
function sorted(pages: Page[], pieces: Piece[], spotOf: (piece: Piece) => Spot, still: (piece: Piece) => boolean): Map<string, Piece[]> {
  const own = new Map<string, Piece[]>();
  for (const piece of pieces) own.set(address(spotOf(piece)), [...(own.get(address(spotOf(piece))) ?? []), piece]);
  const worlds = pages.filter((page) => page.kind === 'world').map((page) => page.key);
  for (const page of pages) {
    for (const section of page.sections) for (const slot of section.slots) own.get(`${page.key}/${section.id}/${slot.id}`)?.sort(byRank(slot.names, worlds, still));
  }
  return own;
}

/** Alles, was die Seite zeigt. Jedes Stück steht auf genau einem Platz oder in der Werkbank. */
export function listing(paths: Paths): Listing {
  const { codes, state } = read(paths);
  const pages = allPages(paths);
  const spotOf = placer(pages);
  const shown = codes.pieces.filter((piece) => state.versions[piece.code]?.length);
  const active = shown.filter((piece) => !piece.shelved);
  const byKey = new Map(pages.map((page) => [page.key, page]));
  const own = sorted(pages, active, spotOf, isStill(state));
  const worlds = pages.filter((page) => page.kind === 'world').map((page) => page.key);
  const b: Build = { state, pages: byKey, own, codes: placeCodes(paths, pages, own), worlds };
  return {
    menu: MENU,
    pages: pages.map((page) => {
      const sections = page.sections.map((section) => sectionOf(b, page, section, shown));
      const { id, key, title, lead, kind, depth, backdrop } = page;
      return { id, key, title, lead, kind, depth, backdrop, sections: kind === 'bench' ? sections.filter((section) => section.tiles.length > 0) : sections };
    }),
    wishes: wishViews(paths),
    moved: movedTabs(active, spotOf, (key) => byKey.get(key)?.id ?? key),
  };
}
