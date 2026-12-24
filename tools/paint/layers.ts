// Prüfhilfe der Wächter gemalter Tiefen (B-1348, B-1362, B-1364, B-1367): wie viele Schichten einer Gruppe hinter dem Weg liegen.

/** Zeile aus `data/painted/<ebene>.json`, soweit die Schichten sie brauchen. */
export interface Schichtzeile { piece?: string; family?: string; scroll?: number }
export interface Schichten { far: Schichtzeile[]; rows: Record<'mid' | 'near', Schichtzeile[]> }

/**
 * Verschiedene Tiefen (`scroll` unter 1) in `far`, `rows.mid` und `rows.near`. Es zählen nur Zeilen, deren Stück oder Familie
 * in `ids` steht, die die Gruppe also selbst malt: Geliehene Blätter wie Himmel und Nebel zählen nicht.
 */
export function tiefenHinterDemWeg(daten: Schichten, ids: string[]): number[] {
  const gemalt = new Set([...ids, ...ids.map((id) => id.replace(/-\d+$/, ''))]);
  const zeilen = [...daten.far, ...daten.rows.mid, ...daten.rows.near].filter((z) => gemalt.has(z.piece ?? z.family ?? ''));
  return [...new Set(zeilen.map((z) => z.scroll ?? 1))].filter((s) => s < 1);
}
