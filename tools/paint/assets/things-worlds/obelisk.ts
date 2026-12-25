// Obelisken am Nil: ersetzen die Findlinge neben dem Bau des Bosses. Einer steht mit vergoldeter Spitze, der andere ist geborsten und liegt halb im Sand.
import { fbm, glatt, hex, klemme, kurve, mix3, zufall, type Gl, type RGB, type Stueck } from '../../core';
import { GOLD, stimme, type Ton } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { lage, stueck, type P2 } from '../things/common';
import { brocken, riss } from '../things/rock';
import { zeichen } from './carving';

const GRANIT: Ton = { g: hex('#a9674c'), d: hex('#5e3329'), h: hex('#d99a74') }, SANDSTEIN: Ton = { g: hex('#b8986a'), d: hex('#6f5638'), h: hex('#e0c795') };
const TUERKIS = hex('#2f8a86'), SAND = hex('#d2ad70'), SAND_D = hex('#8f6c40');

/** Gesprenkelter Granit, senkrecht vom Sandwind gestreift. */
const granit = (s: number, k = 1) => (x: number, y: number): RGB => {
  const n = (fbm(x / 12 + s, y / 20, 3, s) - 0.5) * 1.5 + (fbm(x / 1.6, y / 1.8, 2, s + 4) - 0.5) * 0.9, c = mix3(stimme(GRANIT, n), SAND, 0.34 * glatt(-34, 4, y));
  return [c[0] * k, c[1] * k, c[2] * k];
};
const sandstein = (s: number, k = 1) => (x: number, y: number): RGB => {
  const c = stimme(SANDSTEIN, (fbm(x / 14 + s, y / 3.4, 3, s) - 0.5) * 1.6 + (fbm(x / 3, y / 3, 2, s + 6) - 0.5) * 0.7);
  return [c[0] * k, c[1] * k, c[2] * k];
};

/** Eigene Bildzeichen, ein Kasten von -1 bis 1: Sonne, Auge, Wellen, Vogel, Schilf, Schleife, Berg, Boot. */
const BILDER: P2[][][] = [
  [[[-0.55, 0], [-0.38, -0.4], [0, -0.56], [0.38, -0.4], [0.55, 0], [0.38, 0.4], [0, 0.56], [-0.38, 0.4], [-0.55, 0]], [[-0.05, 0], [0.05, 0]]],
  [[[-0.9, 0.05], [-0.4, -0.4], [0.2, -0.42], [0.85, 0]], [[-0.9, 0.05], [-0.3, 0.32], [0.3, 0.3], [0.85, 0]], [[-0.1, -0.06], [0.08, -0.04]], [[0.1, 0.35], [0.25, 0.8]]],
  [[[-0.9, -0.3], [-0.6, -0.55], [-0.3, -0.3], [0, -0.55], [0.3, -0.3], [0.6, -0.55], [0.9, -0.3]], [[-0.9, 0.35], [-0.6, 0.1], [-0.3, 0.35], [0, 0.1], [0.3, 0.35], [0.6, 0.1], [0.9, 0.35]]],
  [[[-0.75, -0.55], [-0.35, -0.7], [-0.15, -0.35], [0.3, 0.1], [0.85, 0.35]], [[-0.3, -0.3], [-0.35, 0.2], [0.05, 0.42], [0.55, 0.3]], [[-0.05, 0.42], [-0.08, 0.9]], [[0.2, 0.4], [0.2, 0.9]]],
  [[[0, 0.85], [0, -0.8]], [[0, -0.8], [0.5, -0.55], [0.35, -0.1], [0, 0]], [[-0.4, 0.85], [0.4, 0.85]]],
  [[[0, 0.9], [0, 0]], [[-0.5, 0.12], [0.5, 0.12]], [[0, 0], [-0.34, -0.4], [0, -0.85], [0.34, -0.4], [0, 0]]],
  [[[-0.9, 0.5], [-0.4, -0.4], [0, 0.2], [0.4, -0.4], [0.9, 0.5], [-0.9, 0.5]]],
  [[[-0.9, 0], [-0.55, 0.5], [0.55, 0.5], [0.9, -0.05]], [[0, 0.5], [0, -0.8]], [[0, -0.75], [0.5, -0.1], [0, 0]]],
];

/** Schaft aus zwei Flächen in eigener Lage: Vorderseite und schmale Schattenseite; `hoch` bis unter die Spitze. */
interface Schaft { l: ReturnType<typeof lage>; hoch: number; unten: number; oben: number; seite: number; seed: number }

function schaft(b: Bau, s: Schaft, bruch: P2[] | null): void {
  const { l, hoch, unten: u, oben: o, seite, seed } = s, rand: P2[] = bruch ?? [[-o, -hoch], [o, -hoch]], [rx, ry] = rand[rand.length - 1];
  b.form(l.li([[u - 1, 0], [rx - 1, ry], [rx + seite * 0.8, ry - (bruch ? 3 : 1)], [u + seite, -3]]), { f: granit(seed + 7, 0.62), rund: 2, ao: 0.6, aoR: 6, lk: 0.8, win: 1.5 }).neige(0.75, 0);
  b.form(l.li([[-u, 0], ...rand, [u, 0]]), { f: granit(seed), rund: 2.6, ao: 0.4, aoR: 3, win: 1.5 }).neige(-0.12, -0.05);
  b.strich(l.gl([[-u + 0.8, -2, 0.8], [rand[0][0] + 0.8, rand[0][1] + 1, 0.6]]), GRANIT.h, { a: 0.8 }).strich(l.gl([[u - 0.6, -2, 0.7], [rx - 0.5, ry + 2, 0.5]]), stimme(GRANIT, 0.8), { a: 0.6 });
}

/** Spalte von Bildzeichen zwischen zwei Randlinien. */
function schriftband(b: Bau, s: Schaft, von: number, bis: number, n: number): void {
  const w = (v: number) => (s.unten + ((s.oben - s.unten) * v) / s.hoch) * 0.68, dunkel = hex('#4a251e');
  for (const q of [-1, 1]) b.strich(s.l.gl([[q * w(von), -von, 0.6], [q * w(bis), -bis, 0.5]]), dunkel, { a: 0.8 });
  for (let i = 0; i < n; i++) {
    const v = von + ((bis - von) * (i + 0.5)) / n, k = Math.min(w(v) * 0.86, ((bis - von) / n) * 0.42), z = BILDER[(i * 3 + s.seed) % BILDER.length];
    zeichen(b, z.map((zug) => s.l.gl(zug.map(([x, y]): Gl => [x * k, y * k - v, 0.72]))), mix3(TUERKIS, i % 3 === 1 ? stimme(GOLD, 0.2) : hex('#244f7a'), i % 3 === 0 ? 0 : 0.75));
  }
}

/** Vergoldete Spitze mit abgestoßener Kante. */
function pyramidion(b: Bau, l: Schaft['l'], y: number, o: number, seite: number, h: number): void {
  const gold = (k: number) => (x: number, Y: number): RGB => { const c = stimme(GOLD, (fbm(x / 4, Y / 7, 3, 14) - 0.4) * 1.9); return [c[0] * k, c[1] * k, c[2] * k]; };
  b.form(l.li([[o, y], [o * 0.1, y - h], [o + seite * 0.8, y - 1]]), { f: gold(0.55), rund: 1.4, glanz: 0.5 }).neige(0.7, -0.2);
  b.form(l.li([[-o, y], [o * 0.1, y - h], [o, y]]), { f: gold(1), rund: 1.6, glanz: 0.8, ao: 0.3, aoR: 2 }).neige(-0.15, -0.4);
  b.strich(l.gl([[-o - 0.6, y + 0.6, 1.3], [o + 0.4, y + 0.6, 1.3]]), stimme(GOLD, 0.45), { glanz: 0.8, ao: 0.4, aoR: 1.6 });
}

/** Sockel aus zwei Sandsteinplatten, `rutsch` verschiebt die obere. */
function sockel(b: Bau, w: number, rutsch: number, x = 0): void {
  for (const [q, y, h, dx, s] of [[w, 4, 15, x, 3], [w - 7, -10, 11, x + rutsch, 5]] as const) {
    b.form([[dx + q - 2, y], [dx + q - 2, y - h], [dx + q + 7, y - h - 2.5], [dx + q + 7, y - 3]], { f: sandstein(s + 1, 0.6), rund: 1.6, ao: 0.5, aoR: 4 }).neige(0.7, 0);
    b.form(kurve([[dx - q, y, 1], [dx - q + 1, y - h, 1], [dx + q, y - h, 1], [dx + q, y, 1]], true, 3), { f: sandstein(s), rund: 2, ao: 0.5, aoR: 5, win: 0 });
    b.strich([[dx - q + 1, y - h + 0.7, 1], [dx + q, y - h + 0.7, 1]], SANDSTEIN.h, { a: 0.85 });
  }
}

/** Sandwehe am Fuß mit feinen Rippeln. */
function wehe(b: Bau, x: number, breit: number, h: number, seed: number): void {
  const r = zufall(seed);
  b.form(kurve([[x - breit, 5.5, 1], [x - breit * 0.5, 4 - h * 0.45], [x - breit * 0.05, 4 - h], [x + breit * 0.45, 4 - h * 0.35], [x + breit, 5.5, 1]]), { f: (u, v) => mix3(SAND, SAND_D, klemme(0.35 + (fbm(u / 11, v / 2.4, 3, seed) - 0.5) * 2 + (v + h * 0.4) / 40)), rund: 5, ao: 0.35, aoR: 5, win: 0.1 });
  for (let i = 0; i < 7; i++) { const v = 3.5 - r() * h * 0.7, u = x + (r() - 0.5) * breit * 0.9, l = 6 + r() * 10; b.strich([[u - l, v + 1, 0.4], [u, v - 0.6, 0.8], [u + l, v + 0.6, 0.3]], mix3(SAND, hex('#f2d8a0'), r()), { nur: true, a: 0.8 }); }
}

function stehend(): Bau {
  const b = new Bau(150, 170, 8), l = lage(-2, -20, 0.018), s: Schaft = { l, hoch: 112, unten: 15.5, oben: 10.5, seite: 8, seed: 3 };
  brocken(b, { x: -40, y: 4, b: 26, h: 19, n: 12, seed: 6, f: granit(9), tief: 0.4 });
  sockel(b, 31, 1.5);
  schaft(b, s, null);
  schriftband(b, s, 14, 102, 6);
  pyramidion(b, l, -112, 11.5, 8, 23);
  riss(b, l.li([[14, -40], [8, -46], [10, -54], [3, -60]]), 1);
  riss(b, l.li([[-14, -8], [-9, -14], [-11, -22]]), 0.9);
  b.dunkle([[-22, -22], [22, -22], [26, -30], [-24, -30]], 0.3, 4);
  wehe(b, 20, 36, 13, 4);
  wehe(b, -34, 27, 8, 5);
  brocken(b, { x: 45, y: 5, b: 15, h: 9, n: 11, seed: 12, f: sandstein(4), tief: 0.4 });
  return b;
}

function geborsten(): Bau {
  const b = new Bau(170, 100, 8), l = lage(-22, -20, -0.05), s: Schaft = { l, hoch: 50, unten: 15.5, oben: 13, seite: 8, seed: 5 };
  sockel(b, 29, -1, -20);
  schaft(b, s, [[-14, -40], [-9, -51], [-4, -46], [1, -58], [6, -49], [13, -54]]);
  schriftband(b, s, 8, 40, 2);
  riss(b, l.li([[1, -56], [-2, -46], [3, -38], [-1, -30]]), 1.1);
  // Das abgebrochene Oberteil lehnt rechts im Sand
  const f = lage(16, 2, 1.12), o: Schaft = { l: f, hoch: 50, unten: 13, oben: 10.2, seite: 7, seed: 8 };
  b.dunkle([[10, 2], [74, 2], [70, -12], [14, -14]], 0.4, 6);
  schaft(b, o, null);
  schriftband(b, o, 6, 46, 3);
  pyramidion(b, f, -50, 11, 7, 20);
  wehe(b, 40, 42, 15, 7);
  wehe(b, -48, 26, 9, 8);
  for (const [x, w, h, n] of [[2, 20, 13, 3], [66, 13, 8, 5], [-58, 15, 9, 6]]) brocken(b, { x, y: 5, b: w, h, n: 12, seed: n, f: granit(n), tief: 0.4 });
  return b;
}

const blatt = (male: () => Bau) => ({ idle: { frames: 1, fps: 1, male: () => male().fertig() } });
export const obelisken: Stueck[] = [stueck('objekte/obelisk', blatt(stehend)), stueck('objekte/obelisk-b', blatt(geborsten))];
