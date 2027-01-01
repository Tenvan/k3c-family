// Rezepte der Vorschau (B-1569): Je Stück aus codes.json sagt genau ein Eintrag, wie es neu entsteht. Die Rezepte liegen je
// Teil in recipes/<teil>.json, dazu die gemeinsamen Spielläufe (laeufe.json), Spielstände (staende.json) und Datenvarianten
// (daten.json). Nur feste Felder, nie freier Befehlstext.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Piece } from '../parts';

export const RECIPES = fileURLToPath(new URL('../recipes/', import.meta.url));
const REPO = fileURLToPath(new URL('../../../', import.meta.url));
export const SKETCHES = fileURLToPath(new URL('../sketches/', import.meta.url));

/** Ein Lauf des Spiels im Aufnahme-Modus. Mehrere Stücke dürfen denselben Lauf nutzen, er startet nur einmal. */
export interface Run {
  id: string;
  /** Spielstand aus staende.json; ohne: neues Spiel mit `seed` */
  stand?: string;
  seed?: string;
  ebene?: number;
  spieler?: 1 | 2;
  /** Begleiter (B-1333); in `eingabe` haben sie die Nummern 2 und 3 */
  begleiter?: 1 | 2;
  groesse?: string;
  eingabe?: string;
  kamera?: number[];
  /** Tageszeit der Beleuchtung: 0 bis 1 Morgen, bis 2 Tag, bis 3 Dämmerung, bis 4 Nacht; ein Bereich „2+0.5“ wandert */
  stunde?: string;
  vorlauf?: number;
  menue?: string;
  /** Startfilm, Kulisse des Menüs oder das Intro dieser Welt */
  film?: 'an' | 'kulisse' | 'standard' | 'nil' | 'sengoku' | 'britannien';
  /** Start im Hauptmenü ohne Spielstand */
  ablauf?: boolean;
  /** Datenvariante aus daten.json */
  daten?: string;
}

interface Base { code: string; ausschnitt?: [number, number, number, number]; breite?: number }
/** `bilder`: „lauf@takt“; mehrere stehen in `spalten` nebeneinander. */
export interface ShotRecipe extends Base { art: 'aufnahme'; bilder: string[]; spalten?: number }
/** `teile`: „lauf@von-bis/schritt“ in Spieltakten, hintereinander geschnitten. `ton`: Code eines Klangs, `tonAb` Sekunden darin. */
export interface FilmRecipe extends Base { art: 'film'; teile: string[]; fps?: number; ton?: string; tonAb?: number }
/** `was`: „gruppe/id“ oder „gruppe/id:bewegung“ aus den gemalten Blättern; bei `schrift` „schrift/datei“, `zeilen` der Text. */
export interface SheetRecipe extends Base {
  art: 'blatt';
  form: 'bogen' | 'reihe' | 'film' | 'schrift';
  was: string[];
  licht?: Light;
  /** Farbtafel für Landschaft, die nur als Tonwert gemalt ist: „tabelle/tafel“ aus data/painted, etwa „forest/day“ */
  farben?: string;
  zoom?: number;
  zeilen?: string[];
  spalten?: number;
}
/** Zeiten in Sekunden; `ein` und `aus` blenden, `aus` braucht `dauer`. */
export interface Track { datei: string; ab?: number; von?: number; dauer?: number; pegel?: number; ein?: number; aus?: number; schleife?: boolean }
export interface SoundRecipe extends Base { art: 'klang'; spuren: Track[]; dauer?: number }
/** `datei` liegt in sketches/. */
export interface SketchRecipe extends Base { art: 'skizze'; datei: string }
export type Light = 'tag' | 'abend' | 'nacht' | 'tiefe';
export type Recipe = ShotRecipe | FilmRecipe | SheetRecipe | SoundRecipe | SketchRecipe;

/** Ein Spielstand in Kurzform; stand.ts macht daraus die Datei, den Rest ergänzt das Spiel beim Laden. */
export interface Stand {
  id: string;
  /** Fertiger Spielstand im Repo statt der Kurzform; dazu gelten nur `zeit`, `phase`, `spieler` (`x`, `ebene`) und `welle` */
  vorlage?: string;
  welt?: string;
  insel?: string;
  zeit?: number;
  phase?: string;
  tag?: number;
  vorrat?: [number, number, number];
  grad?: string;
  hub?: number;
  punkte?: number;
  besiegt?: string[];
  /** Der Einsiedler ist bezahlt und baut (Dojo, Schrein) */
  einsiedler?: boolean;
  spieler?: Array<{ gold?: number; ebene?: number; x?: number; zauber?: string[]; plaetze?: string[]; tier?: string }>;
  stufen?: Record<string, StandLevel>;
}
export interface StandLevel {
  hub?: number;
  ungegruendet?: boolean;
  welle?: number;
  /** Zorn der Tiefe in Prozent; bei 100 kommt die nächste Welle */
  zorn?: number;
  /** Art, Ort, Stufe, Anteil der Lebenspunkte (1 = heil) */
  bauten?: Array<[string, number, number, number?]>;
  /** Art, Ort, Anzahl, Beruf */
  leute?: Array<[string, number, number, string?]>;
}
/**
 * Geänderte Spieldaten: Datei, Zeiger auf das Feld, Wert. `nur` lässt aus einer Liste bzw. Tabelle nur die Genannten übrig,
 * `anzahl` wiederholt die Einträge einer Liste, bis es so viele sind (jede Wiederholung mit eigener `id`).
 */
export interface DataVariant { id: string; aendern: Array<{ datei: string; feld: string; wert?: unknown; nur?: string[]; anzahl?: number }> }

export interface Book {
  recipes: Map<string, Recipe>;
  runs: Map<string, Run>;
  stands: Map<string, Stand>;
  data: Map<string, DataVariant>;
}

const readList = <T>(file: string): T[] => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T[]) : []);

function byKey<T>(list: T[], key: (item: T) => string, what: string): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of list) {
    if (map.has(key(item))) throw new Error(`${what} „${key(item)}“ steht zweimal in den Rezepten`);
    map.set(key(item), item);
  }
  return map;
}

export function loadBook(dir = RECIPES, parts: string[] = []): Book {
  const recipes = parts.flatMap((part) => readList<Recipe>(path.join(dir, `${part}.json`)));
  return {
    recipes: byKey(recipes, (r) => r.code, 'Code'),
    runs: byKey(readList<Run>(path.join(dir, 'laeufe.json')), (r) => r.id, 'Lauf'),
    stands: byKey(readList<Stand>(path.join(dir, 'staende.json')), (s) => s.id, 'Spielstand'),
    data: byKey(readList<DataVariant>(path.join(dir, 'daten.json')), (d) => d.id, 'Datenvariante'),
  };
}

export interface ShotRef { run: string; tick: number }
export interface FilmRef { run: string; ticks: number[] }

export function shotRef(text: string): ShotRef {
  const m = /^([a-z0-9-]+)@(\d+)$/.exec(text);
  if (!m) throw new Error(`„${text}“ ist kein Bild (lauf@takt)`);
  return { run: m[1], tick: Number(m[2]) };
}

export function filmRef(text: string): FilmRef {
  const m = /^([a-z0-9-]+)@(\d+)-(\d+)(?:\/(\d+))?$/.exec(text);
  if (!m) throw new Error(`„${text}“ ist kein Filmteil (lauf@von-bis/schritt)`);
  const [from, to, step] = [Number(m[2]), Number(m[3]), Number(m[4] ?? 1)];
  if (to <= from || step < 1) throw new Error(`„${text}“: leerer Filmteil`);
  return { run: m[1], ticks: Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step) };
}

/** Alle Bilder, die ein Rezept von den Läufen braucht. */
export function needs(recipe: Recipe): FilmRef[] {
  if (recipe.art === 'aufnahme') return recipe.bilder.map(shotRef).map(({ run, tick }) => ({ run, ticks: [tick] }));
  return recipe.art === 'film' ? recipe.teile.map(filmRef) : [];
}

const SIZE = /^\d{3,4}x\d{3,4}$/;
const SAFE = /^[a-z0-9][\w./-]*$/i;
const plain = (file: string): boolean => SAFE.test(file) && !file.includes('..');

function checkRun(run: Run, book: Book): string[] {
  const bad: string[] = [];
  if (run.stand && !book.stands.has(run.stand)) bad.push(`Spielstand „${run.stand}“ fehlt`);
  const scene = run.stand ? book.stands.get(run.stand)?.vorlage : undefined;
  if (scene && !(plain(scene) && existsSync(path.join(REPO, scene)))) bad.push(`Vorlage „${scene}“ fehlt`);
  if (run.daten && !book.data.has(run.daten)) bad.push(`Datenvariante „${run.daten}“ fehlt`);
  if (run.groesse && !SIZE.test(run.groesse)) bad.push(`Größe „${run.groesse}“`);
  if (run.stand && (run.seed || run.ablauf)) bad.push('Spielstand und neues Spiel schließen sich aus');
  return bad.map((text) => `Lauf „${run.id}“: ${text}`);
}

function checkParts(recipe: Recipe, book: Book): string[] {
  try {
    return needs(recipe).flatMap(({ run }) => {
      const found = book.runs.get(run);
      return found ? checkRun(found, book) : [`Lauf „${run}“ fehlt`];
    });
  } catch (e) {
    return [(e as Error).message];
  }
}

const checkTone = (recipe: Recipe, book: Book): string[] =>
  recipe.art === 'film' && recipe.ton && book.recipes.get(recipe.ton)?.art !== 'klang' ? [`Ton „${recipe.ton}“ ist kein Klang-Rezept`] : [];

function checkFiles(recipe: Recipe): string[] {
  if (recipe.art === 'skizze') return plain(recipe.datei) && existsSync(path.join(SKETCHES, recipe.datei)) ? [] : [`Skizze ${recipe.datei} fehlt`];
  if (recipe.art === 'klang') return recipe.spuren.length === 0 ? ['keine Spur'] : recipe.spuren.filter((t) => !plain(t.datei)).map((t) => `Pfad ${t.datei}`);
  if (recipe.art === 'blatt') return recipe.was.length === 0 ? ['kein Blatt genannt'] : recipe.was.filter((w) => !/^[a-z0-9-]+\/[a-z0-9-]+(:[\w.+@&-]+)?$/.test(w)).map((w) => `Blatt „${w}“`);
  return needsSome(recipe);
}

const needsSome = (recipe: ShotRecipe | FilmRecipe): string[] =>
  (recipe.art === 'aufnahme' ? recipe.bilder : recipe.teile).length === 0 ? ['kein Bild genannt'] : [];

/** Prüft ein Rezept; liefert die Mängel in einem Satz je Mangel. */
export function faults(recipe: Recipe, book: Book): string[] {
  const kinds = ['aufnahme', 'film', 'blatt', 'klang', 'skizze'];
  if (!kinds.includes(recipe.art)) return [`${(recipe as Base).code}: unbekannte Art`];
  return [...checkParts(recipe, book), ...checkTone(recipe, book), ...checkFiles(recipe)].map((text) => `${recipe.code}: ${text}`);
}

/** Vollständigkeit: jedes nicht abgelegte Stück hat ein Rezept, jedes Rezept gehört zu einem solchen Stück. */
export function gaps(pieces: Piece[], book: Book): string[] {
  const live = new Set(pieces.filter((p) => !p.shelved).map((p) => p.code));
  return [
    ...[...live].filter((code) => !book.recipes.has(code)).map((code) => `${code}: Rezept fehlt`),
    ...[...book.recipes.keys()].filter((code) => !live.has(code)).map((code) => `${code}: Rezept ohne Stück in der Übersicht`),
  ];
}
