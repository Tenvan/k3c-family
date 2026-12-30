// Stücke aus den gemalten Blättern (B-1569): Bogen (alle Bewegungen in Zeilen), Reihe (Dinge nebeneinander im gleichen
// Maßstab) und Film (Bewegungen nebeneinander, jede läuft für sich). Grundlage sind public/grafik/gemalt/<gruppe>/<id>.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { rawFilm } from './ffmpeg';
import { dyed, readDye, type Dye } from './dye';
import { readPng, shrunk, stamp, write, writePng, type Label, type Pixels, type Tone } from './pixels';
import type { Light, SheetRecipe } from './recipes';

const UNIT_PX = 45.3;
const FRAME_UNITS = 32;
const WIDTH = 1800;
const MARGIN = 24;
const TITLE = 34;
const LABEL = 24;
const FOOT = 26;
const SECONDS = 6;
const FPS = 25;
const PAUSE = 0.8;
const MOST_ZOOM = 3;
const HALF_HD = 700;
/** Ein Bogen darf höher sein: Seine Figuren sollen in natürlicher Größe stehen. */
const POSTER = 2400;
/** Kein Blatt wird an einer Kante größer; darüber zeigen Browser und Bildbetrachter nichts mehr. */
export const MOST_EDGE = 6000;
/** Bis zu diesem Maßstab ist ein Blatt fürs Bild gemalt (Anzeige, Seekarte): Seine Einheit ist ein Bildpunkt, keine Unit der Welt. */
const SCREEN_SCALE = 4;
/** Mittlere Breite eines Buchstabens der Beschriftung. */
const LETTER = LABEL * 0.52;
/** Einmalige Bewegungen halten am Ende kurz an, bevor sie von vorn beginnen. */
const ONCE = /^(death|angriff|schlag|hieb|zauber|schild|ruf|heulen|ab|auf|einschlag)/;

const LIGHTS: Record<Light, { sky: [number, number, number]; low: [number, number, number]; ground: [number, number, number]; mul: [number, number, number] }> = {
  tag: { sky: [96, 132, 148], low: [168, 184, 172], ground: [62, 74, 40], mul: [1, 1, 1] },
  abend: { sky: [58, 50, 74], low: [188, 118, 72], ground: [48, 42, 30], mul: [1, 0.86, 0.72] },
  nacht: { sky: [12, 18, 38], low: [34, 48, 78], ground: [16, 22, 26], mul: [0.5, 0.58, 0.82] },
  tiefe: { sky: [18, 20, 28], low: [46, 50, 60], ground: [26, 26, 30], mul: [0.86, 0.88, 0.95] },
};

interface Clip {
  frames: number; fps?: number; datei: string; rahmen: [number, number, number, number];
  frameW: number; frameH: number; spalten: number; glut?: string;
}
interface Sheet {
  dir: string; scale: number; clips: Record<string, Clip>;
  /** Anteil an der Welt: 1, bei Blättern fürs Bild so klein, dass eine Einheit ein Bildpunkt ist */
  share: number;
}
/** Was gezeigt wird: ein Blatt, eine Bewegung und die Lagen darüber (Krone, Brustwehr). */
export interface Figure { id: string; name: string; sheet: Sheet; clip: Clip; over: Clip[] }

let dye: Dye | undefined;
const images = new Map<string, Pixels>();
/** Mit `id` in den Farben der Ebene; die Glut ist schon farbig gemalt. */
function image(file: string, id?: string): Pixels {
  let found = images.get(file);
  if (!found) images.set(file, (found = dye && id ? dyed(readPng(file), id, dye) : readPng(file)));
  return found;
}

/** Verkleinerte Einzelbilder; ein Film zeigt jedes Bild vieler Runden, gerechnet wird es einmal. */
const tiles = new Map<string, Pixels>();
function tile(key: string, at: { image: () => Pixels; x: number; y: number; w: number; h: number }, scale: number): Pixels {
  let found = tiles.get(key);
  if (!found) tiles.set(key, (found = shrunk({ ...at, image: at.image() }, scale)));
  return found;
}

export function readSheet(root: string, id: string): Sheet {
  const dir = path.join(root, id);
  const file = path.join(dir, 'manifest.json');
  if (!existsSync(file)) throw new Error(`Blatt ${id} ist nicht gemalt (task gen:gemalt)`);
  const { masstab, animationen } = JSON.parse(readFileSync(file, 'utf8')) as { masstab: number; animationen: Record<string, Clip> };
  return { dir, scale: UNIT_PX / masstab, clips: animationen, share: masstab <= SCREEN_SCALE ? 1 / UNIT_PX : 1 };
}

/** Lagen, die immer dazugehören; Lasten und Marken zeigt nur, wer sie nennt. */
const WORN = ['krone', 'brust'];

/** Löst „gruppe/id[:bewegung]“ auf; ohne Bewegung sind es alle eigenständigen. „hinten&mitte&vorn“ legt mehrere übereinander. */
export function figures(root: string, what: string): Figure[] {
  const [id, wanted] = what.split(':');
  const sheet = readSheet(root, id);
  const names = wanted ? [wanted] : Object.keys(sheet.clips).filter((name) => !/[+@]/.test(name));
  return names.map((full) => {
    const [first, ...above] = full.split('&');
    const [name, ...extra] = first.split('+');
    const missing = [name, ...above].find((one) => !sheet.clips[one]);
    if (missing !== undefined) throw new Error(`Blatt ${id} hat keine Bewegung „${missing}“`);
    const clip = sheet.clips[name];
    const unknown = extra.find((layer) => !sheet.clips[`${name}+${layer}`]);
    if (unknown) throw new Error(`Blatt ${id} hat zu „${name}“ keine Lage „${unknown}“`);
    const over = [...WORN, ...extra].map((layer) => sheet.clips[`${name}+${layer}`]).filter(Boolean).concat(above.map((one) => sheet.clips[one]));
    return { id, name: full, sheet, clip, over };
  });
}

/** Ausdehnung um den Fußpunkt in Bildpunkten des Ziels. */
function extent({ sheet, clip, over }: Figure, zoom: number): { left: number; right: number; up: number; down: number } {
  const k = zoom * sheet.share * sheet.scale;
  const boxes = [clip, ...over].map(({ rahmen: [x, y], frameW, frameH }) => {
    const u = (UNIT_PX / sheet.scale / FRAME_UNITS) * k;
    return { left: -x * u, right: x * u + frameW * k, up: -y * u, down: y * u + frameH * k };
  });
  const most = (key: 'left' | 'right' | 'up' | 'down'): number => Math.ceil(Math.max(...boxes.map((b) => b[key])));
  return { left: most('left'), right: most('right'), up: most('up'), down: Math.max(0, most('down')) };
}

function draw(goal: Pixels, f: Figure, frame: number, x: number, y: number, zoom: number, light: Light): void {
  const k = zoom * f.sheet.share * f.sheet.scale;
  const u = (UNIT_PX / FRAME_UNITS) * zoom * f.sheet.share;
  const mul = LIGHTS[light].mul;
  for (const clip of [f.clip, ...f.over]) {
    const n = Math.min(frame, clip.frames - 1);
    const at = { x: (n % clip.spalten) * clip.frameW, y: Math.floor(n / clip.spalten) * clip.frameH, w: clip.frameW, h: clip.frameH };
    const [left, top] = [x + clip.rahmen[0] * u, y + clip.rahmen[1] * u];
    const layer = (file: string, tone: Tone): void => {
      const small = tile(`${path.join(f.sheet.dir, file)}#${n}@${k}`, { image: () => image(path.join(f.sheet.dir, file), tone.add ? undefined : f.id), ...at }, k);
      stamp(goal, small, Math.round(left), Math.round(top), tone);
    };
    layer(clip.datei, { mul, add: false });
    if (clip.glut && light !== 'tag') layer(clip.glut, { mul: [0.8, 0.8, 0.8], add: true });
  }
}

/** Himmel als Verlauf, unter jeder Zeile ein Streifen Boden. */
function backdrop(w: number, h: number, floors: number[], light: Light): Pixels {
  const { sky, low, ground } = LIGHTS[light];
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const isGround = y >= (floors.at(-1) ?? h) || floors.some((floor) => y >= floor && y < floor + FOOT);
    const t = y / h;
    const rgb = isGround ? ground : sky.map((c, i) => c + (low[i] - c) * t);
    for (let x = 0; x < w; x++) d.set([rgb[0], rgb[1], rgb[2], 255], (y * w + x) * 4);
  }
  return { w, h, d };
}

export interface Cell { figure: Figure; frame: number; x: number; y: number; label?: string }
export interface Layout { w: number; h: number; cells: Cell[]; floors: number[]; labels: Label[] }

interface Item { figure: Figure; frame: number; label?: string }
/** Platz eines Dings samt seiner Beschriftung; `inset` rückt es in die Mitte, wenn die Schrift breiter ist. */
type Slot = Item & { e: ReturnType<typeof extent>; wide: number; inset: number };

function slotOf(item: Item, zoom: number): Slot {
  const e = extent(item.figure, zoom);
  const wide = Math.max(e.left + e.right, Math.ceil((item.label?.length ?? 0) * LETTER));
  return { ...item, e, wide, inset: Math.floor((wide - e.left - e.right) / 2) };
}

/** Reiht die Dinge auf und bricht um, sobald die Breite voll ist. */
export function flow(items: Item[], zoom: number, title: string | undefined, startY: number, columns = Infinity): Layout {
  const labels: Label[] = title ? [{ text: title, x: MARGIN, y: startY + TITLE - 6, size: LABEL + 4 }] : [];
  const cells: Cell[] = [];
  const floors: number[] = [];
  let y = startY + (title ? TITLE + 8 : 0);
  let widest = 0;
  for (let i = 0; i < items.length;) {
    const row: Slot[] = [];
    let w = MARGIN;
    while (i < items.length && row.length < columns) {
      const slot = slotOf(items[i], zoom);
      if (row.length > 0 && w + slot.wide + MARGIN > WIDTH) break;
      row.push(slot);
      i++;
      w += slot.wide + MARGIN;
    }
    const floor = y + Math.max(...row.map((r) => r.e.up)) + 8;
    const drop = Math.max(FOOT, ...row.map((r) => r.e.down));
    let x = MARGIN;
    for (const { e, wide, inset, ...item } of row) {
      cells.push({ ...item, x: x + inset + e.left, y: floor });
      if (item.label) labels.push({ text: item.label, x: x + wide / 2, y: floor + drop + LABEL, size: LABEL, anchor: 'middle' });
      x += wide + MARGIN;
    }
    floors.push(floor - 2);
    widest = Math.max(widest, w);
    y = floor + drop + (row.some((r) => r.label) ? LABEL + 12 : 12);
  }
  return { w: widest, h: y, cells, floors, labels };
}

/** Bewegungen als Bogen: je Bewegung eine Zeile mit gleichmäßig verteilten Bildern. */
function poster(found: Figure[], zoom: number, titles?: string[]): Layout {
  const all: Layout = { w: 0, h: MARGIN, cells: [], floors: [], labels: [] };
  found.forEach((figure, n) => {
    const e = extent(figure, zoom);
    const room = Math.max(1, Math.floor((WIDTH - MARGIN) / (e.left + e.right + MARGIN)));
    const count = Math.min(figure.clip.frames, room);
    const items = Array.from({ length: count }, (_, i) => ({ figure, frame: Math.floor((i * figure.clip.frames) / count) }));
    const part = flow(items, zoom, titles?.[n] ?? figure.name, all.h);
    all.w = Math.max(all.w, part.w);
    all.h = part.h + 8;
    all.cells.push(...part.cells);
    all.floors.push(...part.floors);
    all.labels.push(...part.labels);
  });
  return all;
}

const even = (n: number): number => Math.ceil(n / 2) * 2;

/** Größter Maßstab in Viertelschritten, bei dem das Bild in Breite und Höhe passt. */
function autoZoom(plan: (zoom: number) => Layout, height: number): number {
  for (let zoom = MOST_ZOOM; zoom > 0.25; zoom -= 0.25) {
    const { w, h } = plan(zoom);
    if (h <= height && w <= WIDTH + MARGIN) return zoom;
  }
  return 0.25;
}

/** Verkleinert so lange, bis keine Kante über `MOST_EDGE` liegt; auch ein fester Maßstab im Rezept gibt nach. */
export function capped(plan: (zoom: number) => Layout, wish: number): number {
  let zoom = wish;
  for (let at = plan(zoom); Math.max(at.w, at.h) > MOST_EDGE && zoom > 0.001; at = plan(zoom)) zoom *= 0.9;
  return zoom;
}

export function layoutOf(recipe: SheetRecipe, found: Figure[]): { plan: Layout; zoom: number } {
  const items = found.map((figure, i) => ({ figure, frame: 0, label: recipe.zeilen?.[i] ?? (recipe.form === 'film' && found.length > 1 ? figure.name : undefined) }));
  const plan = (zoom: number): Layout => (recipe.form === 'bogen' ? poster(found, zoom, recipe.zeilen) : flow(items, zoom, undefined, MARGIN, recipe.spalten));
  const height = recipe.form === 'bogen' ? POSTER : recipe.form === 'film' ? HALF_HD : 1000;
  const zoom = capped(plan, recipe.zoom ?? autoZoom(plan, height));
  return { plan: plan(zoom), zoom };
}

function paint(base: Pixels, plan: Layout, zoom: number, light: Light, seconds?: number): Pixels {
  const goal = { w: base.w, h: base.h, d: Uint8Array.from(base.d) };
  for (const cell of plan.cells) {
    const { frames, fps = FPS } = cell.figure.clip;
    const length = frames / fps + (ONCE.test(cell.figure.name) ? PAUSE : 0);
    const frame = seconds === undefined ? cell.frame : Math.min(frames - 1, Math.floor((seconds % length) * fps));
    draw(goal, cell.figure, frame, cell.x, cell.y, zoom, light);
  }
  return goal;
}

/** Baut Bogen, Reihe (PNG) oder Film (MP4) und liefert die Datei. */
export async function sheet(root: string, recipe: SheetRecipe, out: string): Promise<void> {
  const light = recipe.licht ?? 'abend';
  dye = recipe.farben ? readDye(recipe.farben) : undefined;
  const found = recipe.was.flatMap((what) => figures(root, what));
  const { plan, zoom } = layoutOf(recipe, found);
  const base = backdrop(even(plan.w), even(plan.h), plan.floors, light);
  write(base, plan.labels);
  if (recipe.form !== 'film') writePng(out, paint(base, plan, zoom, light));
  else await rawFilm(out, { w: base.w, h: base.h, fps: FPS }, frames(base, plan, zoom, light));
  images.clear();
  tiles.clear();
}

function* frames(base: Pixels, plan: Layout, zoom: number, light: Light): Iterable<Buffer> {
  for (let i = 0; i < SECONDS * FPS; i++) yield Buffer.from(paint(base, plan, zoom, light, i / FPS).d);
}
