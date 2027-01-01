// Welche Welt ein Bild zeigt (B-1573): Kein Platz zählt das Bild einer fremden Welt als eigenes. Meist sagt es der Name;
// Ausnahmen stehen in slots.json unter `zeigt`.

import table from './slots.json';
import type { Piece } from './parts';
import type { Picture } from './pictures';
import { readName } from './slots';

const PICTURES: Record<string, string> = table.zeigt.bilder;
/** Name eines Stücks → gezeigte Welt und die letzte Fassung, für die das gilt; eine neuere zählt wieder nach ihrem Namen. */
const PIECES: Record<string, { welt: string; bis: number }> = table.zeigt.stuecke;

/** Welt eines gemalten Bildes nach Ordner (`gebaeude-nil/burg`) oder Endung (`objekte/licht-fackel-nil`). */
export function worldOfPicture({ url }: Picture, worlds: string[]): string | undefined {
  const [folder, leaf] = url.replace(/^\/bild\//, '').split('/');
  return PICTURES[`${folder}/${leaf}`] ?? worlds.find((id) => folder.endsWith(`-${id}`) || leaf.endsWith(`-${id}`));
}

/** Welt, die ein Stück in dieser Fassung zeigt; undefined, wenn sein Name keine nennt. */
export function worldOfPiece(piece: Piece, version: number, worlds: string[]): string | undefined {
  const fixed = Object.hasOwn(PIECES, piece.name) ? PIECES[piece.name] : undefined;
  if (fixed && version <= fixed.bis) return fixed.welt;
  const { place } = readName(piece, worlds);
  return place && worlds.includes(place) ? place : undefined;
}
