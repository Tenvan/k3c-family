// Setzt die Schrift zusammen: Federzüge → Umrisse → Seitenränder, Akzente, Unterschneidung → Beschreibung für den TTF-Schreiber.

import { area, outline } from './field';
import { toOutline } from './fit';
import { DIGITS } from './glyphs/digits';
import { KANJI } from './glyphs/kanji';
import { LOWER } from './glyphs/lower';
import { ACCENTED, MARKS } from './glyphs/marks';
import { FIGURE, MISSING, SIGNS, type Sign } from './glyphs/signs';
import { UPPER } from './glyphs/upper';
import { HEIGHT, LINE, makeKit, type Drawing, type Kit } from './kit';
import { sweep, type Ink, type Nib, type Point } from './nib';
import { balance, bearings, ideal, profile, TOP, type Fitted, type Profile } from './spacing';
import { writeTtf, type FontGlyph } from './ttf';

/** Geviert der Datei. */
export const EM = 2000;
/** Einheiten der Datei je Entwurfseinheit; etwas mehr als 2, damit die Unterlänge genau die Zeile füllt. */
const SCALE = 2.06;
/** Breite des Leerzeichens. */
const SPACE = 236;
/** Kleinere Unterschneidungen fallen weg. */
const KERN_MIN = 11;
/** Grenzen der Unterschneidung. */
const KERN_LOW = -104;
const KERN_HIGH = 80;

export interface FaceSpec {
  family: string;
  nib: Nib;
  weight: number;
  /** Zielweite zwischen zwei Buchstaben (klein, groß) */
  space: { low: number; tall: number };
  /** Abweichende oder zusätzliche Zeichnungen */
  extra?: Record<string, Drawing>;
}

/** Ein fertig gelegtes Zeichen in Entwurfseinheiten. */
interface Placed {
  char: string;
  loops: Point[][];
  advance: number;
  /** nur Buchstaben: Form für die Unterschneidung und Ränder */
  shape?: { p: Profile; left: number; right: number };
}

const move = (loops: readonly (readonly Point[])[], dx: number, dy = 0): Point[][] =>
  loops.map((l) => l.map(([x, y]) => [x + dx, y + dy] as Point));

const draw = (ink: readonly Ink[], nib: Nib): Point[][] => outline(ink.flatMap((s) => sweep(s, nib)));

/** Kleinbuchstaben ohne Oberlänge haben Nachbarn bis zur x-Höhe, alle anderen bis zur Versalhöhe. */
const ASCENDERS = 'bdfhklß';
const isLower = (c: string): boolean => c.toLowerCase() === c && c.toUpperCase() !== c;

function fitted(char: string, loops: Point[][], face: FaceSpec): Fitted {
  const low = isLower(char);
  const top = low && !ASCENDERS.includes(char) ? TOP.low : TOP.tall;
  const p = profile(loops, top, low ? face.space.low : face.space.tall);
  // Seitenränder messen nur bis zur x-Höhe: dort liegt der Rhythmus der Zeile
  const [left, right] = bearings(low ? { ...p, top: TOP.low } : p);
  return { char, p, left, right };
}

/** Alle Buchstaben mit ausgeglichenen Rändern. */
function letters(drawings: Record<string, Drawing>, kit: Kit, face: FaceSpec): Placed[] {
  const raw = Object.entries(drawings).map(([c, f]) => ({ c, loops: draw(f(kit), face.nib) }));
  const fit = raw.map(({ c, loops }) => fitted(c, loops, face));
  balance(fit);
  return fit.map(({ char, p, left, right }, i) => ({
    char, loops: move(raw[i].loops, left - p.x0), advance: left + p.x1 - p.x0 + right, shape: { p, left, right },
  }));
}

function digit(char: string, loops: Point[][]): Placed {
  const p = profile(loops, HEIGHT.digit, 160);
  const [left, right] = bearings(p);
  const free = FIGURE - (p.x1 - p.x0);
  return { char, loops: move(loops, free / 2 + (left - right) / 4 - p.x0), advance: FIGURE };
}

function sign(char: string, s: Sign, kit: Kit): Placed {
  const loops = draw(s.ink(kit), kit.nib);
  const p = profile(loops, TOP.tall, 160);
  const width = p.x1 - p.x0;
  const [left, right] = s.side ?? [((s.advance ?? 0) - width) / 2, ((s.advance ?? 0) - width) / 2];
  return { char, loops: move(loops, left - p.x0), advance: left + width + right, shape: { p, left, right } };
}

/** Grundbuchstabe mit Akzent; Breite und Ränder kommen vom Grundbuchstaben. */
function accented(char: string, kit: Kit, made: ReadonlyMap<string, Placed>): Placed {
  const [baseChar, mark] = ACCENTED[char];
  const base = made.get(baseChar) as Placed;
  const top = isLower(char) ? HEIGHT.x : HEIGHT.cap;
  const xs = base.loops.flat().filter((p) => (mark === 'hook' ? p[1] < 80 : p[1] > top - 120)).map((p) => p[0]);
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  const added = move(draw(MARKS[mark](kit), kit.nib), middle, mark === 'hook' ? 0 : top);
  const loops = [...base.loops, ...added];
  const shape = base.shape && { ...base.shape, p: profile(loops, base.shape.p.top, base.shape.p.target) };
  return { char, loops, advance: base.advance, shape };
}

/** Alle Zeichen, nach Zeichencode geordnet. */
export function placeAll(face: FaceSpec): Placed[] {
  const kit = makeKit(face.nib);
  const made = new Map<string, Placed>();
  for (const l of letters({ ...LOWER, ...UPPER, ...face.extra }, kit, face)) made.set(l.char, l);
  for (const [c, f] of Object.entries(DIGITS)) made.set(c, digit(c, draw(f(kit), face.nib)));
  for (const [c, s] of Object.entries({ ...SIGNS, ...KANJI })) made.set(c, sign(c, s, kit));
  for (const c of Object.keys(ACCENTED)) made.set(c, accented(c, kit, made));
  for (const c of [' ', '\u00a0']) made.set(c, { char: c, loops: [], advance: SPACE });
  return [...made.values()].sort((a, b) => a.char.charCodeAt(0) - b.char.charCodeAt(0));
}

/** Zeichen, die sich gegen Buchstaben unterschneiden lassen. */
const KERN_SIGNS = '.,:;-–„“”/';
const KERN_LETTERS = /[A-Za-zÄÖÜäöüß]/;
const isSign = (g: Placed): boolean => KERN_SIGNS.includes(g.char);
/** Mitten im Wort folgt auf einen Kleinbuchstaben kein großer. */
const meets = (a: Placed, b: Placed): boolean => !(isSign(a) && isSign(b)) && !(isLower(a.char) && KERN_LETTERS.test(b.char) && !isLower(b.char));

/** Unterschneidung aller Buchstabenpaare: [links, rechts, Wert] in Entwurfseinheiten. */
export function kerning(placed: readonly Placed[]): [string, string, number][] {
  const able = placed.filter((g) => g.shape && (KERN_LETTERS.test(g.char) || isSign(g)));
  const out: [string, string, number][] = [];
  for (const a of able) {
    for (const b of able) {
      if (!a.shape || !b.shape || !meets(a, b)) continue;
      const v = ideal(a.shape.p, b.shape.p) - a.shape.right - b.shape.left;
      const k = Math.min(Math.max(v, KERN_LOW), isSign(a) || isSign(b) ? 0 : KERN_HIGH);
      if (Math.abs(k) >= KERN_MIN) out.push([a.char, b.char, k]);
    }
  }
  return out;
}

export interface Font {
  file: Uint8Array;
  glyphs: FontGlyph[];
  /** Fläche der Umrisse je Zeichen (Entwurfseinheiten²) */
  ink: Map<string, number>;
}

/** Baut eine Schrift bis zur fertigen Datei. */
export function buildFont(face: FaceSpec): Font {
  const placed = placeAll(face);
  const missing = sign('\0', MISSING, makeKit(face.nib));
  const glyph = (g: Placed, code: number): FontGlyph => ({
    code, advance: Math.round(g.advance * SCALE), outline: toOutline(g.loops, SCALE),
  });
  const glyphs = [glyph(missing, 0), ...placed.map((g) => glyph(g, g.char.charCodeAt(0)))];
  const index = new Map(placed.map((g, i) => [g.char, i + 1]));
  const pairs = kerning(placed).map(([a, b, v]): [number, number, number] => [
    index.get(a) as number, index.get(b) as number, Math.round(v * SCALE),
  ]);
  const file = writeTtf({
    family: face.family,
    version: '1.000',
    copyright: 'Family Three Crowns, eigenes Werk, erzeugt aus tools/lettering',
    license: 'Teil des Spiels Family Three Crowns; Lizenz wie das Spiel',
    unitsPerEm: EM,
    ascent: LINE.ascent * 2,
    descent: LINE.descent * 2,
    capHeight: Math.round(HEIGHT.cap * SCALE),
    xHeight: Math.round(HEIGHT.x * SCALE),
    weight: face.weight,
    glyphs,
    kerning: pairs,
  });
  const ink = new Map(placed.map((g) => [g.char, g.loops.reduce((s, l) => s + area(l), 0)]));
  return { file, glyphs, ink };
}
