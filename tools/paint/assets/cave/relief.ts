// Höhenfeld aus Kalkstein: Tropfsteine, freie Massen und Steine wachsen weich ineinander. Licht und Farbe kommen später (`limestone.ts`).
import { glatt, hash2, klemme, mix, rausch, fbm } from '../../core';
import { rauschen } from './common';

/** Höhe, wo kein Fels ist. */
const LEER = -1e4;
/** Strichrichtung „frei“: Hier bestimmt der Verlauf der Fläche den Pinsel. */
export const FREI = 9;

/** Tropfstein: Achse vom Ansatz (x0, y0) zur Spitze (x1, y1), halbe Breite `r` je Lage t (0 Ansatz, 1 Spitze). */
export interface Zapfen {
  x0: number; y0: number; x1: number; y1: number; r: (t: number) => number; seed: number;
  /** Tiefe im Bild, Stärke der senkrechten Rinnen und der Sinterstufen, Krümmung, Weichheit der Verbindung. */
  z?: number; rillen?: number; stufen?: number; krumm?: number; k?: number;
  /** Strecke in Punkten, auf der der Ansatz in die Masse sinkt. */
  sink?: number;
}

/** Freie Masse: Rundung `rund` am Rand, Zerklüftung `amp` mit Zellgröße sx × sy, Anteil gebrochener Flächen `fac`. */
export interface Masse {
  rund: number; amp: number; sx: number; sy: number; seed: number; z?: number; fac?: number; k?: number;
  /** Neigung nach oben, damit Licht von oben die Fläche trifft; Höhe großer Partien. */
  kipp?: number; gross?: number; y0?: number; y1?: number;
}

/** Nächste und zweitnächste Zelle eines Punkts, `n` Zellen je Umlauf (0 = ohne). */
function zelle(x: number, y: number, seed: number, n: number): { d: number; d2: number; i: number; j: number; dx: number; dy: number } {
  const xi = Math.floor(x), yi = Math.floor(y), o = { d: 9, d2: 9, i: 0, j: 0, dx: 0, dy: 0 };
  for (let e = 0; e < 9; e++) {
    const ci = xi + (e % 3) - 1, j = yi + Math.floor(e / 3) - 1, i = n ? ((ci % n) + n) % n : ci;
    const dx = x - ci - 0.15 - 0.7 * hash2(i, j, seed), dy = y - j - 0.15 - 0.7 * hash2(i, j, seed + 1), d = dx * dx + dy * dy;
    if (d < o.d) Object.assign(o, { d, d2: o.d, i, j, dx, dy });
    else if (d < o.d2) o.d2 = d;
  }
  return o;
}

/** Gebrochener Kalkstein: je Zelle eine schräge Ebene, an den Kanten eine flache Fuge. */
export function facette(x: number, y: number, seed: number, n = 0): number {
  const q = zelle(x, y, seed, n), h = (k: number) => hash2(q.i, q.j, seed + k), rand = glatt(0, 0.35, Math.sqrt(q.d2) - Math.sqrt(q.d));
  return (h(2) * 0.7 + q.dx * (h(3) - 0.5) * 1.5 + q.dy * (h(4) - 0.35) * 1.5) * rand + 0.2 * (1 - rand);
}

/** Große Partie einer Fläche: Helligkeit und Strichrichtung, je 0..1. */
export function partie(x: number, y: number, breite: number, seed: number): [number, number] {
  const n = breite ? Math.max(1, Math.round(breite / 210)) : 0, wirr = (s: number) => (rauschen(x, y, breite, 90, 70, 2, seed + s) - 0.5) * 0.9;
  const q = zelle((breite ? (x / breite) * n : x / 210) + wirr(3), y / 104 + wirr(4), seed, n);
  // Zum Rand der Partie hin läuft die Helligkeit auf den Mittelwert, sonst stünde dort eine Kante
  return [mix(0.5, hash2(q.i, q.j, seed + 5), glatt(0, 0.3, Math.sqrt(q.d2) - Math.sqrt(q.d))), hash2(q.i, q.j, seed + 6)];
}

/** Wulstige Sinterstufen am Tropfstein: Bögen, die an der Seite tiefer hängen. */
function stufen(o: Zapfen, takt: number, rm: number): (w: number, y: number) => number {
  const s = o.seed, rund = hash2(s, 9, 4) < 0.6;
  return (w, y) => {
    const bogen = Math.abs(2 * rausch(w * (1.6 + rm / 40) + s * 1.3, s, s + 6) - 1);
    const q = (y + (rausch(w * 1.4 + s, y / (takt * 1.6), s) - 0.5) * takt * 1.7 - bogen * bogen * takt * 0.55) / takt + s * 0.37;
    const f = q - Math.floor(q), g = hash2(Math.floor(q), s, 3), form = rund ? Math.sin(Math.PI * f) ** 1.3 * 0.62 : f ** 1.7 * (1 - glatt(0.8, 1, f));
    return form * (0.1 + 1.1 * g * g);
  };
}

export class Relief {
  readonly h: Float32Array;
  readonly a: Float32Array;
  /** Eigenton 0..1 und Strichrichtung (`FREI` = ohne). */
  readonly ton: Float32Array;
  readonly win: Float32Array;

  /** Bild w × hoch, dessen oberste Zeile die Bildzeile `oben` ist; auf dem `ring` läuft alles in x um. */
  constructor(readonly w: number, readonly hoch: number, readonly oben = 0, readonly ring = false) {
    const n = w * hoch, feld = () => new Float32Array(n);
    [this.h, this.a, this.ton, this.win] = [feld().fill(LEER), feld(), feld(), feld().fill(FREI)];
  }

  /** Umlaufbreite für das Rauschen. */
  get um(): number {
    return this.ring ? this.w : 0;
  }

  /** Feldindex zur Bildstelle, -1 außerhalb. */
  stelle(x: number, y: number): number {
    const j = y - this.oben, i = this.ring ? ((x % this.w) + this.w) % this.w : x;
    return j < 0 || j >= this.hoch || i < 0 || i >= this.w ? -1 : j * this.w + i;
  }

  /** Weiches Maximum: Wo sich zwei Formen auf `k` Punkte nahe kommen, wachsen sie zusammen. */
  private setze(i: number, hoehe: number, deck: number, k: number, ton: number, win = FREI): void {
    const alt = this.h[i], d = hoehe - alt;
    if (d > 0) this.win[i] = win;
    if (alt <= LEER || d >= k) [this.h[i], this.ton[i]] = [hoehe, ton];
    else if (d > -k) {
      const q = k - Math.abs(d);
      this.h[i] = Math.max(hoehe, alt) + (q * q) / (4 * k);
      this.ton[i] = mix(this.ton[i], ton, (d + k) / (2 * k));
    }
    if (deck > this.a[i]) this.a[i] = deck;
  }

  /** Runder Körper um eine leicht krumme Achse, mit senkrechten Rinnen und Sinterstufen. */
  zapfen(o: Zapfen): this {
    const L = Math.abs(o.y1 - o.y0) || 1, s = o.seed, rm = o.r(0.5) + 1, wulst = stufen(o, 26 + rm * 0.7, rm), kr = (o.krumm ?? 1) * Math.min(24, rm * 0.9);
    for (let y = Math.floor(Math.min(o.y0, o.y1)); y <= Math.max(o.y0, o.y1); y++) {
      const t = klemme(Math.abs(y + 0.5 - o.y0) / L), r = Math.max(0.6, o.r(t) * (1 + (fbm(y / (rm * 1.1 + 14), s, 3, s) - 0.5) * 0.42));
      const mitte = mix(o.x0, o.x1, t) + (fbm(y / 130, s + 3, 2, s + 5) - 0.5) * kr, tief = o.sink ? 1 - klemme(Math.abs(y + 0.5 - o.y0) / o.sink) : 0;
      const seite = (w: number) => r * (1 + 0.24 * (o.stufen ?? 1) * wulst(w, y));
      this.zeile(o, y, { mitte, r, links: seite(-1.3), rechts: seite(1.3), tief, wulst, neig: 1.57 + (o.x0 - o.x1) / L });
    }
    return this;
  }

  /** Eine Bildzeile eines Tropfsteins. */
  private zeile(o: Zapfen, y: number, q: { mitte: number; r: number; links: number; rechts: number; tief: number; wulst: (w: number, y: number) => number; neig: number }): void {
    const s = o.seed, n = 0.9 + q.r / 34, drall = (fbm(y / 90, s, 2, s + 8) - 0.5) * 0.7, stark = o.stufen ?? 1, k = Math.min(o.k ?? 6, q.r * 0.5 + 0.5);
    for (let x = Math.floor(q.mitte - q.links - 1); x <= q.mitte + q.rechts + 1; x++) {
      const i = this.stelle(x, y), dx = x + 0.5 - q.mitte, S = dx < 0 ? q.links : q.rechts, v = klemme(dx / S, -1, 1), deck = klemme((1 - Math.abs(dx / S)) * S + 0.5);
      if (i < 0 || deck <= 0) continue;
      const c = Math.sqrt(1 - v * v), w = Math.asin(v), grat = (m: number, sy: number, e: number) => 1 - Math.abs(2 * rausch(w * n * m + s * 1.7 * e + drall * e, y / sy, s + e) - 1);
      const f0 = grat(1, 210, 1), f1 = grat(2.7, 120, 2), wu = q.r > 5 ? q.wulst(w, y) : 0;
      const rauh = ((f0 * f0 * 0.2 + f1 * f1 * 0.045) * (o.rillen ?? 1) + wu * 0.42 * stark) * Math.min(q.r, 60) * Math.min(1, c * 2.2);
      this.setze(i, (o.z ?? 0) + c * S * 0.92 + rauh - q.tief * q.tief * q.r * 1.6, deck * (1 - q.tief * 0.999), k, 0.5 + (f0 - 0.5) * 0.5 + wu * 0.4, q.neig + v * 0.16);
    }
  }

  /** Freie Masse (Decke, Wand, Boden): `d(x, y)` > 0 innen, in Punkten bis zum Rand. */
  masse(d: (x: number, y: number) => number, o: Masse): this {
    const { um } = this, s = o.seed, fa = o.fac ?? 0.5, n = (e: number) => (um ? Math.round((um / o.sx) * e) : 0), lage = (x: number, e: number) => (um ? (x / um) * n(e) : (x / o.sx) * e);
    for (let y = Math.max(this.oben, o.y0 ?? -1e6); y < Math.min(this.oben + this.hoch, o.y1 ?? 1e6); y++) for (let x = 0; x < this.w; x++) {
      const q = d(x + 0.5, y + 0.5);
      if (q <= -0.5) continue;
      const e = klemme(q / o.rund), bauch = Math.sqrt(1 - (1 - e) ** 2) * o.rund * 0.8, wirr = (rauschen(x, y, um, o.sx, o.sy, 2, s + 9) - 0.5) * 0.9;
      const grob = rauschen(x + wirr * o.sx, y + wirr * o.sy, um, o.sx, o.sy, 4, s), fein = rauschen(x + wirr * o.sx, y, um, o.sx / 2.6, o.sy / 1.1, 3, s + 5);
      const wolke = grob * 1.05 + (1 - Math.abs(2 * fein - 1)) ** 2 * 0.26, v = y / o.sy;
      const bruch = fa ? facette(lage(x, 1.3) + wirr, v * 1.3 - wirr, s + 20, n(1.3)) + 0.4 * facette(lage(x, 3.4) + wirr, v * 3.4, s + 30, n(3.4)) : 0;
      const partien = o.gross ? o.gross * facette((um ? (x / um) * Math.round(um / 190) : x / 190) + wirr * 0.8, y / 92 - wirr * 0.8, s + 60, um ? Math.round(um / 190) : 0) : 0;
      const hoehe = (o.z ?? 0) + (o.kipp ?? 0) * Math.min(90, q) + bauch + ((wolke * (1 - fa) + bruch * fa) * o.amp + partien) * Math.min(1, 0.25 + e);
      this.setze((y - this.oben) * this.w + x, hoehe, klemme(q + 0.5), o.k ?? 10, 0.35 + 0.5 * grob);
    }
    return this;
  }

  /** Runder Stein mit unregelmäßigem Umriss und Bruchflächen. */
  stein(x: number, y: number, rx: number, ry: number, seed: number, z = 10): this {
    for (let j = Math.floor(y - ry * 1.3); j < y + ry * 1.3; j++) for (let k = Math.floor(x - rx * 1.3); k < x + rx * 1.3; k++) {
      const i = this.stelle(k, j), u = (k + 0.5 - x) / rx, v = (j + 0.5 - y) / ry, w = Math.atan2(v, u);
      const q = Math.hypot(u, v) / (0.84 + 0.34 * rausch(Math.cos(w) * 1.7 + seed, Math.sin(w) * 1.7, seed)), deck = klemme((1 - q) * Math.min(rx, ry) + 0.5);
      if (i < 0 || deck <= 0) continue;
      const bauch = Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** 2)) * 0.9 + facette(u * 1.3 + seed, v * 1.3, seed) * 0.35;
      this.setze(i, z + bauch * Math.min(rx, ry * 1.5), deck, 1.5, 0.35 + 0.4 * hash2(seed, 5));
    }
    return this;
  }
}
