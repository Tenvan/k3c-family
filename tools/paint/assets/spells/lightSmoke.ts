// Gemalter Rauch des Diebs: Jeder Ballen hat eine helle Mondkuppe und einen dunklen Bauch. Von hinten oben nach vorn unten
// übereinander gemalt liest sich das als wallende Wolke statt als Fleck. Alter heißt: Der Ballen reißt im Rauschen auf (`zer`), er
// wird nicht bloß durchsichtig. Am Ende kommt alles als kurze, runde Tupfer aufs Blatt.
import { Bild, fbm, glatt, hash2, hex, klemme, rausch, reihe, strich, type RGB } from '../../core';
import { aus, Tafel, type P2 } from './lightBrush';

/** Rauchtöne: Bauch, Schatten, Leib, Mondseite, Mondkante. Etwas heller als im Entwurf, das Spiel dunkelt nachts selbst ab. */
export const WALLEN: RGB[] = [hex('#070a13'), hex('#111a2c'), hex('#22314b'), hex('#43597c'), hex('#8ea9cd')];
/** Mondlicht von rechts oben. */
const LX = 0.42, LY = -0.79, LZ = 0.44;

/** r = Halbmesser, flach = Höhe zu Breite, zer 0..1 = Aufreißen, rand = Weichheit des Rands, hell = Tonversatz, s = Zeit im Rauschen. */
export interface Ballen { x: number; y: number; r: number; deck: number; seed: number; s?: number; flach?: number; zer?: number; rand?: number; hell?: number }

/** Deckung und Ton eines Punkts im Ballen (u, v = Lage −1,3 … 1,3); Deckung 0 außerhalb. */
function punkt(o: Ballen, u: number, v: number): P2 {
  const { seed, s = 0, flach = 0.88, zer = 0, rand = 0.2, hell = 0 } = o, a0 = seed * 7.31 + 50, a1 = seed * 3.17 + 50, d = Math.hypot(u, v), cu = d > 1e-4 ? u / d : 0, cv = d > 1e-4 ? v / d : 0;
  // Umriss: Kreis mit Beulen, große langsam, kleine an der Kante; innen ruhig, sonst strahlen alte Ballen sternförmig aus
  const aussen = glatt(0.25, 0.85, d), rr = 0.86 + aussen * 0.5 * (rausch(cu * 1.5 + a0, cv * 1.5 + a1 + s * 0.35, seed) - 0.5) + aussen * 0.3 * (rausch(cu * 4.1 + a1, cv * 4.1 + a0 - s * 0.5, seed + 3) - 0.5);
  let a = glatt(0, 1, (rr - d) / rand);
  if (a <= 0.004) return [0, 0];
  const n = fbm(u * 1.7 + a1, v * 1.7 * flach + a0 + s * 0.4, 3, seed);
  if (zer > 0) a *= klemme((n + 0.2 * (1 - d) - 0.18 - zer * 0.78) * 5 + 1);
  if (a <= 0.004) return [0, 0];
  const q = Math.min(1, d / rr), n2 = fbm((u + LX * 0.24) * 1.7 + a1, (v + LY * 0.24) * 1.7 * flach + a0 + s * 0.4, 3, seed), lam = q * (cu * LX + cv * LY) + Math.sqrt(1 - q * q) * LZ;
  return [a, klemme(0.21 + 0.5 * lam + 1.05 * (n - n2) + 0.46 * klemme((q - 0.7) * 3) * klemme(lam * 1.6 - 0.25) + hell)];
}

/** Rauchschicht in Punkten des Entwurfs; `auf` trägt sie als Tupfer auf die Tafel. */
export class Rauch {
  private readonly b: Bild;

  constructor(private readonly t: Tafel) {
    this.b = new Bild(t.deck.w, t.deck.h);
  }

  ballen(o: Ballen): void {
    if (o.deck <= 0.004 || o.r < 2) return;
    const { b } = this, [fx, fy] = this.t.fuss, x = o.x + fx, y = o.y + fy, ry = o.r * (o.flach ?? 0.88), R = 1.28;
    for (let j = Math.max(0, Math.floor(y - ry * R)); j < Math.min(b.h, y + ry * R); j++) for (let i = Math.max(0, Math.floor(x - o.r * R)); i < Math.min(b.w, x + o.r * R); i++) {
      const u = (i + 0.5 - x) / o.r, v = (j + 0.5 - y) / ry;
      if (u * u + v * v > R * R) continue;
      const [a, ton] = punkt(o, u, v);
      if (a > 0) b.punkt(i, j, reihe(WALLEN, ton), a * o.deck);
    }
  }

  /** Kurze Tupfer in ruhig wechselnder Richtung, Farbe und Deckung aus der Schicht; `glatter` Anteil liegt darunter. */
  auf(): void {
    const { b } = this, m = new Bild(b.w, b.h), [fx, fy] = this.t.fuss, A = 3.4, L = 5.2, B = 2.7, glatter = 0.62, dichte = (4 * L * B * 0.62) / (A * A);
    for (let j = 0, n = 0; j * A < b.h; j++) for (let i = 0; i * A < b.w; i++, n++) {
      const x = (i + hash2(i, j, 5)) * A, y = (j + hash2(i, j, 6)) * A, p = ((y | 0) * b.w + (x | 0)) * 4, al = x < b.w && y < b.h ? b.d[p + 3] : 0;
      if (al < 0.012) continue;
      const r = hash2(i, j, 7), g = (0.86 + 0.28 * hash2(i, j, 8)) / al, w = rausch((x - fx) / 70 + 40, (y - fy) / 52 + 40, 31) * 4.4 - 2.6 + (r - 0.5) * 0.5;
      strich(m, x, y, w, L * (0.6 + 0.8 * r), B * (0.65 + 0.7 * hash2(i, j, 9)), [b.d[p] * g, b.d[p + 1] * g, b.d[p + 2] * g], 1 - (1 - Math.min(0.97, al)) ** (1.5 / dichte), n, { trocken: 0.5, var: 0.1 });
    }
    // Wo kein Tupfer liegt, scheint der glatte Grund durch, nicht der Himmel
    for (let i = 0; i < b.d.length; i += 4) {
      const r = 1 - m.d[i + 3];
      for (let c = 0; c < 4; c++) m.d[i + c] = b.d[i + c] * glatter + (m.d[i + c] + b.d[i + c] * r) * (1 - glatter);
    }
    this.t.lege(m);
  }
}

/** Rauch quillt aus Orten hervor: n Ballen, Start ab `von` über `dauer`, sie steigen, treiben, werden groß und reißen auf. */
export interface Quelle { von: number; dauer: number; n: number; r: number; deck: number; seed: number; steig?: number; wind?: number; streu?: number; leben?: number; flach?: number }

export function quell(e: Rauch, s: number, ort: (i: number) => P2, o: Quelle): void {
  const { seed, steig = 26, wind = 0, streu = 40, leben = 0.9 } = o;
  for (let i = 0; i < o.n; i++) {
    const t = (s - o.von - o.dauer * hash2(i, 61, seed)) / (leben * (0.65 + 0.6 * hash2(i, 62, seed)));
    if (t <= 0 || t >= 1) continue;
    const [x, y] = ort(i), v = aus(t, 1.9), r = o.r * (0.45 + 0.9 * v) * (0.65 + 0.7 * hash2(i, 65, seed));
    e.ballen({
      x: x + (wind + (hash2(i, 63, seed) - 0.5) * streu) * v, y: y - steig * v * (0.4 + hash2(i, 64, seed)), r, deck: o.deck * glatt(0, 0.1, t) * (1 - glatt(0.4, 1, t)),
      seed: seed + i * 3, s: s * 0.7, flach: o.flach ?? 0.84, zer: 0.85 * glatt(0.25, 1, t), rand: 0.22 + 0.7 * t,
    });
  }
}
