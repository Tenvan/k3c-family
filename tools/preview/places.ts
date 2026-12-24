// Feste Codes für Orte und Bauten (B-1402, B-1403): W für Welten, G für Gebäude, je mit eigener Zählung. places.json ist
// eingecheckt und hält Code und Schlüssel; ein Code ändert sich nie und wird nie neu vergeben, auch wenn der Ort entfällt.
// Abschnitte einer Ebene brauchen keinen eigenen Eintrag: „W12-6“ ist der Platz −6 der Ebene W12.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { locked, writeWhole, type Paths } from './store';

export type Letter = 'W' | 'G';
export type Places = Record<string, string>;

/** Code eines Ortes, bei Ebenen mit Platz des Abschnitts. */
export const PLACE_CODE = /^([WG]\d{1,4})([+-]\d{1,3})?$/;

const fileOf = (paths: Paths): string => path.join(path.dirname(paths.codes), 'places.json');

/** Abschrift neben dem Zustand: Fehlen in places.json nach einem Zweigwechsel Einträge, kommen sie von hier zurück. */
const mirrorOf = (paths: Paths): string => path.join(path.dirname(paths.state), 'places.json');

const readFile = (file: string): Places => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Places) : {});

/** Alle vergebenen Codes; bei Widerspruch gilt die eingecheckte Datei. */
export const readPlaces = (paths: Paths): Places => ({ ...readFile(mirrorOf(paths)), ...readFile(fileOf(paths)) });

/** Schlüssel des Ortes zu einem Code ohne Platz. */
export function keyOf(paths: Paths, code: string): string | undefined {
  const places = readPlaces(paths);
  return Object.hasOwn(places, code) ? places[code] : undefined;
}

const highest = (places: Places, letter: Letter): number =>
  Object.keys(places).reduce((max, code) => (code.startsWith(letter) ? Math.max(max, Number(code.slice(1))) : max), 0);

/** Vergibt fehlende Codes in der Reihenfolge der Schlüssel und liefert die Zuordnung Schlüssel → Code. */
export function assign(paths: Paths, letter: Letter, keys: string[]): Map<string, string> {
  const known = (places: Places) => Object.entries(places).filter(([c]) => c.startsWith(letter)).map(([c, key]) => [key, c] as const);
  const file = readFile(fileOf(paths));
  const mirror = readFile(mirrorOf(paths));
  const now = new Map(known(file));
  if (keys.every((key) => now.has(key)) && Object.keys(file).every((code) => mirror[code] === file[code])) return now;
  return locked(paths, () => {
    const places = readPlaces(paths);
    const codes = new Map([...known(places), ...known(readFile(fileOf(paths)))]);
    let next = highest(places, letter) + 1;
    for (const key of keys) {
      if (codes.has(key)) continue;
      const code = `${letter}${next++}`;
      codes.set(key, code);
      places[code] = key;
    }
    const text = `${JSON.stringify(places, null, 2)}\n`;
    writeWhole(fileOf(paths), text);
    writeWhole(mirrorOf(paths), text);
    return codes;
  });
}
