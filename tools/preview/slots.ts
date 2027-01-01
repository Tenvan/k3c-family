// Plätze (B-1573): das einzige Datenmodell der Seite. Jede Seite hat Abschnitte, jeder Abschnitt eine feste Liste von
// Plätzen; ein Stück fällt über seinen Namen und seine Welt von selbst auf seinen Platz. Was nirgends passt, steht in der
// Werkbank. Die Listen entstehen in slotworlds.ts und slotshared.ts, Ausnahmen stehen in slots.json.

import table from './slots.json';
import type { Piece } from './parts';
import type { Picture } from './pictures';

/** `scene` zeigt ganze Bilder, `thing` ein einzelnes Ding, `sound` etwas zum Anhören. */
export type Shape = 'scene' | 'thing' | 'sound';

export interface Slot {
  id: string;
  title: string;
  /** kleine Zeile unter dem Namen, z. B. „statt Wolf“ */
  hint?: string;
  /** Wortstämme im Namen eines Stücks, das Hauptbild zuerst */
  names: string[];
  /** gemaltes Bild des Spiels: nebeneinander stehende Teile, jedes aus Schichten übereinander */
  art?: Picture[][];
  /** Platz, dessen Bild hier gilt, solange es kein eigenes gibt (`standard/gebaeude/castle`) */
  from?: string;
  /** gibt es an diesem Ort nicht, zum Beispiel die Treppe nach unten auf der tiefsten Ebene */
  absent?: boolean;
  /** Werte und Ausbaustufen für die Großansicht */
  detail?: { building?: string; mount?: string };
}

export interface Section {
  id: string;
  title: string;
  shape: Shape;
  slots: Slot[];
  /** eigene Ansicht aus den Spieldaten, erreichbar über einen Knopf neben den Abschnitten */
  view?: { id: 'inseln' | 'bauplan'; title: string };
}

export type PageKind = 'start' | 'world' | 'depth' | 'shared' | 'bench';

export interface Page {
  /** in der Adresse */
  id: string;
  /** Kennung des Ortes: Welt wie in data/worlds, Ebene oder gemeinsame Seite */
  key: string;
  title: string;
  lead: string;
  kind: PageKind;
  /** 0 an der Oberfläche, sonst die Ebene */
  depth?: number;
  sections: Section[];
  /** Bild hinter gemalten Dingen */
  backdrop?: Picture;
}

export interface Spot {
  page: string;
  section: string;
  slot: string;
}

const EXCEPTIONS: Record<string, string> = table.stuecke;
/** Vorsilben, die nur sagen, woher ein Bild stammt. */
const ORIGIN = /^(spiel|film|welt|bau|dinge|tiefe|natur)-/;
/** Schreibweisen der Orte in Namen; Welten kommen mit ihrer Kennung dazu. */
const DEPTH_WORDS: Record<string, string> = {
  hoehle: 'hoehle', mine: 'mine', eisen: 'eisenstollen', eisenstollen: 'eisenstollen', kristall: 'kristallhoehle', kristallhoehle: 'kristallhoehle', wald: 'standard',
};

export const slug = (text: string): string =>
  text.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const bareName = (name: string): string => name.replace(ORIGIN, '');

/** Ort und Wortstamm eines Stücks: `spiel-nil-tag` ist der Tag in Ägypten, `film-wolf` der Wolf ohne Ort. */
export function readName(piece: Pick<Piece, 'name' | 'world' | 'part'>, worlds: string[]): { place?: string; core: string } {
  const words = bareName(piece.name).split('-');
  const at = words.findIndex((word) => worlds.includes(word) || Object.hasOwn(DEPTH_WORDS, word));
  const place = piece.world ?? (at < 0 ? undefined : (DEPTH_WORDS[words[at]] ?? words[at]));
  const rest = words.filter((_, i) => i !== at).join('-');
  // eine Landschaft ohne Zusatz, etwa `sengoku-tag`, meint das Bild ohne König
  return { place, core: piece.part === 'landschaft' && /^(morgen|tag|abend|nacht)/.test(rest) ? `landschaft-${rest}` : rest };
}

const holds = (text: string, stem: string): boolean => text === stem || text.startsWith(`${stem}-`);

interface Candidate extends Spot {
  names: string[];
  sound: boolean;
}

function candidates(pages: Page[]): Candidate[] {
  return pages.flatMap((page) => page.sections.flatMap((section) => section.slots.filter((slot) => !slot.absent)
    .map((slot) => ({ page: page.key, section: section.id, slot: slot.id, names: slot.names, sound: section.shape === 'sound' }))));
}

/** Der Platz mit dem längsten passenden Wortstamm; bei Gleichstand der erste. */
function longest(list: Candidate[], texts: string[]): Spot | undefined {
  let best: { spot: Spot; length: number } | undefined;
  for (const { names, page, section, slot } of list) {
    const length = Math.max(0, ...names.filter((stem) => texts.some((text) => holds(text, stem))).map((stem) => stem.length));
    if (length > (best?.length ?? 0)) best = { spot: { page, section, slot }, length };
  }
  return best?.spot;
}

function benchOf(name: string): Spot | undefined {
  const section = /(^|-)skizze(-|$)|^entwurf-/.test(name) ? 'entwuerfe' : /-schicht-/.test(name) ? 'bausteine' : /^(befund|nw9)-/.test(name) ? 'befunde' : undefined;
  return section && { page: 'werkbank', section, slot: name };
}

function exceptionOf(piece: Piece): Spot | undefined {
  const [page, section, slot] = (EXCEPTIONS[piece.name] ?? '').split('/');
  return section ? { page, section, slot: slot ?? piece.name } : undefined;
}

/** Findet zu jedem Stück genau einen Platz. */
export function placer(pages: Page[]): (piece: Piece) => Spot {
  const worlds = pages.filter((page) => page.kind === 'world').map((page) => page.key);
  const foreign = new Set(worlds.filter((id) => id !== 'standard'));
  // bei gleich gutem Namen gewinnt das Gemeinsame vor einer eigenen Welt
  const places = candidates(pages);
  const all = [...places.filter((c) => !foreign.has(c.page)), ...places.filter((c) => foreign.has(c.page))];
  const known = new Set(all.map(({ page, section, slot }) => `${page}/${section}/${slot}`));
  const find = (piece: Piece): Spot => {
    const fixed = exceptionOf(piece);
    if (fixed && (fixed.page === 'werkbank' || known.has(`${fixed.page}/${fixed.section}/${fixed.slot}`))) return fixed;
    const bench = benchOf(piece.name);
    if (bench) return bench;
    const list = all.filter((c) => c.sound === (piece.part === 'klang'));
    const { place, core } = readName(piece, worlds);
    const bare = bareName(piece.name);
    return (place ? longest(list.filter((c) => c.page === place), [core]) : undefined)
      ?? longest(list, [piece.name, bare])
      ?? longest(list, [core])
      ?? { page: 'werkbank', section: 'ohne-platz', slot: piece.name };
  };
  const found = new Map<Piece, Spot>();
  return (piece) => {
    const spot = found.get(piece) ?? find(piece);
    found.set(piece, spot);
    return spot;
  };
}

/** Reihenfolge der Stücke eines Platzes: das Hauptbild vorn, Bögen mit allen Bewegungen hinten, Neues vor Altem. */
export function byRank(names: string[], worlds: string[], still: (piece: Piece) => boolean): (a: Piece, b: Piece) => number {
  const rank = (piece: Piece): number[] => {
    const texts = [piece.name, bareName(piece.name), readName(piece, worlds).core];
    const at = names.findIndex((stem) => texts.some((text) => holds(text, stem)));
    const exact = texts.some((text) => names.includes(text));
    return [piece.name.endsWith('-bogen') ? 1 : 0, exact ? 0 : 1, at < 0 ? names.length : at, still(piece) ? 0 : 1, -Number(piece.code.slice(1))];
  };
  return (a, b) => {
    const [x, y] = [rank(a), rank(b)];
    const i = x.findIndex((value, at) => value !== y[at]);
    return i < 0 ? 0 : x[i] - y[i];
  };
}
