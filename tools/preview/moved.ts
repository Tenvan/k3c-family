// Alte Adressen (B-1573): Vor dem Umbau hatte jeder Menüpunkt Reiter mit den Namen der Gruppen (`#/gegner/Wolf`,
// `#/landschaft/Höhle`). Wohin ein alter Reiter heute führt, sagen die Stücke, die in ihm standen.

import type { PartId, Piece } from './parts';
import type { Spot } from './slots';

/** Menüpunkt, auf dem ein Teil früher stand. */
const OLD_PAGE: Record<PartId, string> = {
  spiel: 'landschaft', landschaft: 'landschaft', bauten: 'gebaeude', koenig: 'volk', volk: 'volk', gegner: 'gegner', zauber: 'zauber', menue: 'anzeige', klang: 'klang', szenen: 'werkbank',
};
const LOOSE = 'Einzelstücke';

/** Zählt, wie oft die Stücke eines Reiters auf einem Abschnitt stehen, und nimmt den häufigsten; die Werkbank nur, wenn alle dort liegen. */
function most(sections: string[]): string {
  const counts = new Map<string, number>();
  const seen = sections.filter((section) => !section.startsWith('werkbank/'));
  for (const section of seen.length > 0 ? seen : sections) counts.set(section, (counts.get(section) ?? 0) + 1);
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}

/** Alter Reiter auf Seite und Abschnitt; `gegner/Höhle` geht vor `Höhle`, weil es den Namen auf zwei Seiten gab. */
export function movedTabs(pieces: Piece[], spotOf: (piece: Piece) => Spot, pageId: (key: string) => string): Record<string, string> {
  const found = new Map<string, string[]>();
  for (const piece of pieces) {
    const spot = spotOf(piece);
    const group = piece.group ?? LOOSE;
    // „Höhle im Spiel“ stand im Reiter „Höhle“
    for (const tab of new Set([group, group.replace(/ im Spiel$/, '')])) {
      for (const key of [tab, `${OLD_PAGE[piece.part]}/${tab}`]) found.set(key, [...(found.get(key) ?? []), `${pageId(spot.page)}/${spot.section}`]);
    }
  }
  return Object.fromEntries([...found].map(([key, sections]) => [key, most(sections)]));
}
