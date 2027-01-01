// Gemeinsames der besonderen Bauten (B-1418): ein Bild in eigener Dichte, das Gerüst ihrer Baustellen und ihr Schaden in drei Stufen.
import { Blatt, fbm, hash2, hex, kurve, MASSSTAB, mix3, type Bewegung, type Ebenen, type Pt, type Stueck } from '../../core';
import type { Haus } from '../houses/sheet';
import { balken, leiter, seilbund, stange } from '../houses/timber';
import { HOLZ, HOLZ_FRISCH, type Ton } from '../shared/build/materials';
import { fertig, holz, still, type P2 } from '../things/common';
import { riss } from '../things/damage';

type Maler = () => Haus;

/** Bilder nacheinander; `dichte` > 1 malt feiner und stellt den Bau um so viel kleiner ins Spiel, die Merkpunkte rücken mit. */
function bewegung(frames: number, fps: number, male: (i: number) => Haus, dichte: number): Bewegung {
  const fertige = new Map<number, Haus>(), bau = (i: number) => fertige.get(i) ?? (fertige.set(i, male(i)), fertige.get(i) as Haus);
  return { frames, fps, male: (i) => bau(i).fertig(), punkte: (i) => Object.fromEntries(Object.entries(bau(i).punkte).map(([n, [x, y]]) => [n, [x / dichte, y / dichte] as P2])) };
}

export const bild = (id: string, dichte: number, bilder: Record<string, Maler>): Stueck => ({ id, masstab: MASSSTAB * dichte, bewegungen: Object.fromEntries(Object.entries(bilder).map(([n, m]) => [n, bewegung(1, 1, m, dichte)])) });

export const film = (id: string, dichte: number, filme: Record<string, [number, number, (i: number) => Haus]>): Stueck => ({ id, masstab: MASSSTAB * dichte, bewegungen: Object.fromEntries(Object.entries(filme).map(([n, [frames, fps, m]]) => [n, bewegung(frames, fps, m, dichte)])) });

/** Gerüst von x0 bis x1: Stangen, Bohlen auf den Höhen `lagen`, Streben, Seile und eine Leiter. */
export interface Geruest { x0: number; x1: number; hoch: number; lagen: number[]; seed: number; t?: Ton; d?: number; leiterX?: number }

export function geruest(h: Haus, o: Geruest): void {
  const { x0, x1, hoch, seed } = o, t = o.t ?? HOLZ, d = o.d ?? 2.6, n = Math.max(2, Math.round((x1 - x0) / 46)), xs = Array.from({ length: n + 1 }, (_v, i) => x0 + ((x1 - x0) * i) / n);
  for (const [i, x] of xs.entries()) stange(h, [[x, 5, d], [x + (i % 2 ? 2 : -1.5), -hoch + (i % 3) * 7, d * 0.8]], seed + i, t);
  for (const [k, y] of o.lagen.entries()) {
    stange(h, [[x0 - 6, -y + 4, d * 0.75], [x1 + 6, -y + 3, d * 0.75]], seed + 20 + k, t);
    for (let i = 0; i < n; i++) balken(h, [xs[i] - 5, -y - (i % 2) * 1.6, xs[i + 1] + 4, -y - (i % 2) * 1.6], 2.3, seed + 30 + k * 7 + i, HOLZ_FRISCH, { ao: 0.6, aoR: 5 });
    for (const [i, x] of xs.entries()) seilbund(h, x, -y + 4, d * 1.7, seed + 50 + k * 9 + i, i % 2 ? 0.5 : -0.5);
    const von = k ? -o.lagen[k - 1] : 4, a = k % n, q = k % 2 ? 1 : 0;
    stange(h, [[xs[a + q], von, d * 0.65], [xs[a + 1 - q], -y + 2, d * 0.65]], seed + 80 + k, t);
    leiter(h, [(o.leiterX ?? (x0 + x1) / 2) + k * 14, von, (o.leiterX ?? (x0 + x1) / 2) + k * 14 - 9, -y - 6], 6.5, seed + 90 + k * 8, HOLZ_FRISCH);
  }
}

const LOCH = hex('#120d0b'), INNEN = hex('#3a2c22'), RUSS = hex('#15110f');
const SPAN: [ReturnType<typeof hex>, ReturnType<typeof hex>, ReturnType<typeof hex>] = [hex('#c79560'), hex('#74502f'), hex('#ecc48a')];

/** Heller Splitter von (x, y) in Richtung w, spitz zulaufend. */
function splitter(b: Blatt, x: number, y: number, w: number, l: number, d: number, seed: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [x + u * c - v * s, y + u * s + v * c];
  b.form([p(0, -d), p(l * 0.55, -d * 0.5), p(l, d * 0.1), p(l * 0.7, d * 0.45), p(0, d)], { f: holz(seed, w, ...SPAN), rund: d * 0.8, ao: 0.5, aoR: 1.4, win: w });
}

/** Eine Schadstelle ab Stufe `ab`: Loch mit hellem Bruchrand, Riss nach Richtung `w` oder Rußfahne; `b` und `h` = halbe Breite und Höhe. */
export interface Stelle { ab: 1 | 2 | 3; art: 'loch' | 'riss' | 'russ'; x: number; y: number; b: number; h?: number; w?: number }
/** `bruch` = Farbe der frischen Bruchkante, `holz` legt Späne in die Löcher. */
export interface Schaden { breit: number; hoch: number; dichte: number; bruch: string; holz?: boolean; stellen: Stelle[] }

function loch(b: Blatt, s: Stelle, o: Schaden, seed: number): void {
  const n = 15, hh = s.h ?? s.b, rand = (k: number): Pt[] => Array.from({ length: n }, (_v, i) => { const w = (i / n) * Math.PI * 2, q = k * (0.72 + 0.5 * hash2(i, seed)); return [s.x + Math.cos(w) * s.b * q, s.y + Math.sin(w) * hh * q, 1]; }), hell = hex(o.bruch);
  b.form(kurve(rand(1.16), true, 2), { f: (x, y) => mix3(hell, INNEN, 0.5 * fbm(x / 3, y / 3, 2, seed)), rund: 3, flach: -0.6, ao: 0.3, aoR: 3 });
  b.form(kurve(rand(0.88), true, 2), { f: (x, y) => mix3(LOCH, INNEN, 0.8 * fbm(x / 6, y / 6, 2, seed)), rund: 3, flach: -1, ao: 0.5, aoR: 3, lk: 0.3 });
  if (o.holz) for (const q of [-0.55, 0.05, 0.6]) splitter(b, s.x + q * s.b, s.y + hh * 0.7, -1.57 + q * 0.6, hh * (0.8 + 0.5 * hash2(q * 10, seed)), 1.4, seed + q * 20);
}

function risslinie(b: Blatt, s: Stelle, o: Schaden, seed: number): void {
  const w = s.w ?? 1.5, l = s.h ?? s.b * 3, n = 6, p = Array.from({ length: n + 1 }, (_v, i): P2 => { const u = i / n, q = (i % 2 ? 1 : -1) * (2 + hash2(i, seed) * 4); return [s.x + Math.cos(w) * l * u - Math.sin(w) * q, s.y + Math.sin(w) * l * u + Math.cos(w) * q]; });
  riss(b, [p[2], [p[2][0] + l * 0.16, p[2][1] + l * 0.1], [p[2][0] + l * 0.2, p[2][1] + l * 0.26]], s.b * 0.6, seed + 3, 0, hex(o.bruch));
  riss(b, p, s.b, seed, 0.4, hex(o.bruch));
}

/** Ruß: weiche Zungen, die von der Stelle nach oben ziehen. */
function russfahne(b: Blatt, s: Stelle, seed: number): void {
  for (let i = 0; i < 12; i++) { const u = (hash2(i, seed) - 0.5) * 2, l = (s.h ?? 26) * (0.45 + 0.55 * hash2(i, seed + 1)) * (1 - 0.4 * Math.abs(u)), q = s.x + u * s.b; b.strich([[q, s.y, 2.2], [q + u * 1.5, s.y - l * 0.5, 3.6], [q + u * 2 + 1, s.y - l, 0.6]], RUSS, { a: 0.3, lk: 0.7 }); }
}

function male(stufe: number, o: Schaden): Ebenen {
  const b = new Blatt(o.breit, o.hoch + 14, 3, -o.breit / 2, -o.hoch), hell = hex(o.bruch), W = o.breit * 0.86;
  for (const [i, s] of o.stellen.entries()) if (s.ab <= stufe) {
    if (s.art === 'loch') loch(b, s, o, 11 + i * 7);
    else if (s.art === 'riss') risslinie(b, s, o, 11 + i * 7);
    else russfahne(b, s, 11 + i * 7);
  }
  for (let i = 0; i < stufe * 6; i++) {
    const x = (hash2(i, 71) - 0.5) * W, g = 2 + hash2(i, 72) * (1.5 + stufe);
    if (o.holz && i % 2) splitter(b, x, 4, (hash2(i, 73) - 0.5) * 0.8, 7 + 9 * hash2(i, 74), 1.3, 80 + i);
    else b.form(kurve([[x - g, 6, 1], [x - g * 0.8, 6 - g, 1], [x + g * 0.2, 6 - g * 1.5, 1], [x + g, 6 - g * 0.6, 1], [x + g * 1.1, 6, 1]], true, 2), { f: (X, Y) => mix3(hell, INNEN, 0.7 * fbm(X / 3, Y / 3, 2, i)), rund: 2, ao: 0.6, aoR: 2 });
  }
  return fertig(b);
}

/** Drei Blätter `objekte/riss-<name>-1..3`, Fuß und Mitte wie beim Bau. */
export const schaden = (name: string, o: Schaden): Stueck[] => ([1, 2, 3] as const).map((s) => ({ id: `objekte/riss-${name}-${s}`, masstab: MASSSTAB * o.dichte, bewegungen: { idle: still(() => male(s, o)) } }));
