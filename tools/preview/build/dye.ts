// Farben für Landschaftsblätter: Stämme, Felsen und Laub sind als Tonwert, Neigung und Moos gemalt, erst der Shader legt die
// Farbreihen der Ebene darüber. Diese Datei rechnet dasselbe für die Übersicht nach (paint.wgsl: male_stamm, male_blatt).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Pixels } from './pixels';

type Rgb = [number, number, number];
type Art = 'trunk' | 'leaf';
type Tree = Record<string, unknown>;
export interface Dye { arts: Map<string, Art>; ramps: Record<string, Rgb[]> }

const DATA = path.resolve(import.meta.dirname, '../../../data/painted');
/** Richtung zur Lichtquelle: rechts oben, wie am Vormittag. */
const LIGHT = [0.63, -0.6];
/** Ein Blatt steht frei vor dem Grund, ohne Dunst und Feuer der Ebene: so viel heller ist der Tonwert der Stämme. */
const LIFT = 0.12;

/** Datei der Farben zu „tabelle/tafel“, etwa „forest/day“. */
export const dyeFile = (name: string): string => path.join(DATA, `${name.split('/')[0]}.json`);

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Sammelt, wie jedes Stück der Tabelle gemalt ist. */
function collect(at: unknown, into: Map<string, Art>): void {
  if (typeof at !== 'object' || at === null) return;
  const { piece, family, art } = at as Tree;
  const id = piece ?? family;
  if (typeof id === 'string' && (art === 'trunk' || art === 'leaf') && !into.has(id)) into.set(id, art);
  for (const value of Object.values(at)) collect(value, into);
}

export function readDye(name: string): Dye {
  const table = JSON.parse(readFileSync(dyeFile(name), 'utf8')) as { tones: Record<string, { ramps: Record<string, string> }> };
  const tone = table.tones[name.split('/')[1]];
  if (!tone) throw new Error(`Farbtafel „${name}“ gibt es nicht`);
  const arts = new Map<string, Art>();
  collect(table, arts);
  // Den Beerenbusch legt das Spiel selbst über die Büsche, in keiner Tabelle steht er
  arts.set('landschaft/beerenbusch', 'leaf');
  return { arts, ramps: Object.fromEntries(Object.entries(tone.ramps).map(([key, row]) => [key, row.split(' ').map(rgb)])) };
}

function along(ramp: Rgb[], tone: number): Rgb {
  const at = Math.min(1, Math.max(0, tone)) * (ramp.length - 1);
  const i = Math.min(Math.floor(at), ramp.length - 2);
  return ramp[i].map((c, k) => c + (ramp[i + 1][k] - c) * (at - i)) as Rgb;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function trunk({ ramps }: Dye, [value, slope, moss]: Rgb): Rgb {
  const n = slope * 2 - 1;
  const tone = value + LIFT + 0.13 * n + 0.2 * smooth(0.5, 0.96, n);
  const [bark, green] = [along(ramps.bark, tone), along(ramps.moss, tone * 0.95)];
  return bark.map((c, k) => c + (green[k] - c) * moss) as Rgb;
}

const leaf = ({ ramps }: Dye, [value, x, y]: Rgb): Rgb => along(ramps.leaf, value + 0.55 * ((x * 2 - 1) * LIGHT[0] + (y * 2 - 1) * LIGHT[1]));

/** Färbt ein vormultipliziertes Bild von `id`; Stücke, die schon farbig gemalt sind, bleiben, wie sie sind. */
export function dyed(image: Pixels, id: string, dye: Dye): Pixels {
  const art = dye.arts.get(id) ?? dye.arts.get(id.replace(/-\d+$/, ''));
  if (!art) return image;
  const paint = art === 'trunk' ? trunk : leaf;
  const d = Uint8Array.from(image.d);
  for (let at = 0; at < d.length; at += 4) {
    const alpha = d[at + 3];
    if (alpha === 0) continue;
    const color = paint(dye, [0, 1, 2].map((c) => image.d[at + c] / alpha) as Rgb);
    for (let c = 0; c < 3; c++) d[at + c] = (color[c] * alpha) / 255;
  }
  return { ...image, d };
}
