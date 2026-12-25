// Auslässe der Kanalmauer: gemauerte Bögen mit Gitter und gusseiserne Rohre, daraus fällt Kühlwasser; Schaum und Ringe laufen ruhig aus.
// Jede Spielart ist eine Bildfolge aus einem Stück, damit Mauer, Wasser und Schaum immer zusammenstehen.
import { glatt, klemme, mix, mix3, strich, zufall, zug, type Ebenen, type RGB } from '../../core';
import { STOFF } from '../ironhold/common';
import { niete } from '../ironhold/iron';
import { fleckig, kiste, quader, ring } from '../ironhold/masonry';
import { Blech, type P2 } from '../ironhold/sheet';
import { alsKoerper } from '../ironhold/strokes';
import { GEH } from '../river/common';
import { DUNKEL, HELL, nassGeschnitten, SIMS } from './wall';

export const BILDER = 6;
const { eisen: EI, rost: RO } = STOFF;

/** Fallendes Wasser: Mitte, von y0 bis y1, halbe Breite oben und unten, `fern` = Wurf aus einem Rohr. */
interface Strahl { x: number; y0: number; y1: number; oben: number; unten: number; wurf: boolean }
type Art = { art: 'bogen'; voll: number } | { art: 'rohr'; rohre: readonly number[] };
export const AUSLAESSE: readonly (Art & { seed: number })[] = [
  { art: 'bogen', voll: 1, seed: 6500 }, { art: 'rohr', rohre: [0], seed: 6530 }, { art: 'bogen', voll: 0.45, seed: 6560 }, { art: 'rohr', rohre: [-27, 27], seed: 6590 },
];

/** Gemauerter Bogen, Dunkel darin, Gitter davor. */
function bogen(b: Blech, seed: number): void {
  const loch: P2[] = [[-25, SIMS + 1], ...Array.from({ length: 13 }, (_v, i): P2 => [-Math.cos((Math.PI * i) / 12) * 25, 682 - Math.sin((Math.PI * i) / 12) * 22]), [25, SIMS + 1]];
  b.form(kiste(-38, 652, 38, SIMS), { f: [0.1, 0.105, 0.115], rund: 2, ao: 0.4, aoR: 5, lk: 0.5 });
  b.form(loch, { f: (_X, Y) => mix3([0.035, 0.04, 0.05], [0.16, 0.11, 0.08], glatt(666, 696, Y)), rund: 3, ao: 0.8, aoR: 6, lk: 0.5, win: 0 });
  for (let i = 0; i < 9; i++) {
    const w = (Math.PI * i) / 8, c = Math.cos(w), s = Math.sin(w), x = -c * 32, y = 682 - s * 28.5, d = i === 4 ? 6.5 : 5.5, P = (u: number, v: number): P2 => [x - c * v + s * u, y - s * v - c * u];
    b.form([P(-d, -6.2), P(d, -6.2), P(d * 1.12, 6.4), P(-d * 1.12, 6.4)], { f: fleckig(HELL, i % 3 ? DUNKEL : RO, 0.6, seed + i, 9, 8), rund: 2.6, ao: 0.6, aoR: 4, win: w }).neige(-c * 0.25, -0.25, 0.3);
  }
  for (const s of [-1, 1]) b.form(quader(s * 31.5 - 6.6, 683, s * 31.5 + 6.6, SIMS + 1, seed + s, 2), { f: fleckig(HELL, DUNKEL, 0.7, seed + s, 9, 9), rund: 2.6, ao: 0.6, aoR: 4 });
  const gitter = (seedling: number) => ({ f: fleckig(EI, RO, 0.8, seed + seedling, 5, 9), rund: 1.4, ao: 0.4, aoR: 3, glanz: 0.6 });
  for (let i = -2; i < 3; i++) b.form(kiste(i * 9 - 1.7, 682 - Math.sqrt(1 - (i / 2.9) ** 2) * 22, i * 9 + 1.7, 694), { ...gitter(i), win: 1.57 });
  b.form(kiste(-25, 676, 25, 679.4), { ...gitter(9), win: 0 });
}

/** Gusseisernes Rohr mit Flansch. */
function rohr(b: Blech, m: number, seed: number): void {
  b.form(ring(m, 677, 21, 20, 0, 21, 28), { f: fleckig(EI, RO, 0.7, seed, 9, 9), rund: 3, ao: 0.8, aoR: 7, glanz: 0.5 });
  for (let i = 0; i < 8; i++) niete(b, m + Math.cos(i * 0.785 + 0.39) * 17, 677 + Math.sin(i * 0.785 + 0.39) * 16.2, 1.7);
  b.form(ring(m, 677, 13, 12.4, 0, 13, 24), { f: EI, rund: 3, ao: 0.6, aoR: 3, glanz: 0.7 });
  b.form(ring(m, 677.6, 9.8, 9.4, 0, 9.8, 24), { f: [0.03, 0.035, 0.045], rund: 2, ao: 0.4, aoR: 2, lk: 0.4 });
}

/** Malt in Farbe und Normale zugleich; Wasser glänzt und schaut leicht nach oben. */
class Nass {
  private readonly dx: number;
  private readonly dy: number;
  constructor(private readonly e: Ebenen) {
    [this.dx, this.dy] = [e.fx, e.fy - GEH];
  }

  faden(p: [number, number, number][], f: RGB, a: number): void {
    const q = p.map(([x, y, b]): [number, number, number] => [x + this.dx, y + this.dy, b]);
    zug(this.e.farbe, q, () => f, a);
    if (this.e.normal) zug(this.e.normal, q, () => [0.5, 0.3, 0.75], a);
  }

  strich(x: number, y: number, l: number, b: number, f: RGB, a: number, seed: number): void {
    strich(this.e.farbe, x + this.dx, y + this.dy, 0, l, b, f, a, seed, { form: 1 });
    if (this.e.normal) strich(this.e.normal, x + this.dx, y + this.dy, 0, l, b, [0.5, 0.25, 0.75], a, seed, { form: 1, var: 0 });
  }
}

const TIEF: RGB = [0.14, 0.24, 0.3], SCHAUM: RGB = [0.74, 0.88, 0.95];

/** Fallendes Wasser: dunkler Körper, helle Fäden, auf denen Glanz nach unten läuft. `t` = Zeit im Umlauf 0..1. */
function faellt(n: Nass, q: Strahl, t: number, seed: number): void {
  const r = zufall(seed), bahn = (u: number, v: number, zitter: number): [number, number] => [q.x + u * mix(q.oben, q.unten, v) + zitter, mix(q.y0, q.y1, q.wurf ? v ** 1.7 : v)];
  for (let i = 0; i < q.oben * 1.5 + 8; i++) {
    const u = r() * 2 - 1, zitter = (r() - 0.5) * 1.2;
    n.faden([0, 0.25, 0.5, 0.75, 1].map((v) => [...bahn(u, v, zitter), q.oben > 15 ? 1.9 : 1.5]), mix3(TIEF, SCHAUM, 0.35 * r()), 0.55);
  }
  for (let i = 0; i < q.oben * 1.6 + 10; i++) {
    const u = r() * 2 - 1, zitter = (r() - 0.5) * 1.4, ab = (r() + t) % 1, lang = 0.25 + r() * 0.3, hell = 0.45 + 0.55 * r();
    n.faden([0, 0.5, 1].map((s) => [...bahn(u, klemme(ab * 1.3 - 0.3 + s * lang), zitter), 0.7 + 0.3 * r()]), mix3(TIEF, SCHAUM, hell), 0.75 * Math.sin(Math.PI * ab) ** 0.6);
  }
}

/** Schaum am Fuß und Ringe, die langsam auslaufen. */
function schaeumt(n: Nass, q: Strahl, t: number, seed: number): void {
  const r = zufall(seed), weit = q.unten + 16;
  for (let k = 0; k < 3; k++) {
    const p = (t + k) / 3, R = q.unten + 6 + p * 62, a = 0.34 * Math.sin(Math.PI * p) ** 0.8 * (1 - p * 0.5), m = 34;
    for (let i = 0; i < m; i++) {
      const w = (i / m) * Math.PI * 2, x = q.x + Math.cos(w) * R, y = q.y1 + 3 + Math.sin(w) * R * 0.2;
      if (y > q.y1 - 3) n.strich(x, y, 3 + Math.abs(Math.sin(w)) * (R * 0.13), 0.9, SCHAUM, a * (0.45 + 0.55 * Math.abs(Math.sin(w))), i);
    }
  }
  for (let i = 0; i < 60; i++) {
    const u = (r() + r() - 1) * weit, d = Math.abs(u) / weit, takt = 0.5 + 0.5 * Math.sin((t + r()) * Math.PI * 2);
    n.strich(q.x + u * (0.94 + 0.12 * takt), q.y1 + 1 + r() * 8 * (1 - d * 0.6), 3 + r() * 9, 0.8 + r() * 1.2 * (1 - d), mix3(TIEF, SCHAUM, 0.35 + 0.65 * r()), 0.6 * (1 - d * 0.7) * (0.55 + 0.45 * takt), i);
  }
}

export function auslass(q: (typeof AUSLAESSE)[number], t: number): Ebenen {
  const b = new Blech({ w: 220, h: 112, x: -110, y: 634 }), strahlen: Strahl[] = [];
  if (q.art === 'bogen') {
    bogen(b, q.seed);
    strahlen.push({ x: q.voll < 1 ? -6 : 0, y0: 691, y1: 710, oben: 24 * q.voll, unten: 26 * q.voll, wurf: false });
  } else for (const m of q.rohre) {
    rohr(b, m, q.seed + m);
    strahlen.push({ x: m + 1, y0: 682, y1: 714, oben: 7.5, unten: 9, wurf: true });
  }
  const e = nassGeschnitten(alsKoerper(b, [0, GEH], { l: 7, b: 1.5, abstand: 3.2, rau: 0.6, seed: q.seed }), () => 704), n = new Nass(e);
  for (const [i, s] of strahlen.entries()) {
    schaeumt(n, s, t, q.seed + 7 + i * 40);
    faellt(n, s, t, q.seed + 9 + i * 40);
  }
  return e;
}
