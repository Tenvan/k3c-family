// Fellblatt: das Formenblatt der Malbibliothek, dazu schnelle Haare mit eigener Wölbung und eine Karte für feine Stellen (Gesicht, Krallen).
import { Blatt, klemme, kurve, mix, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { P2 } from './rig';

/** Haar: `nk` Anteil der eigenen Wölbung (der Rest behält die Form darunter), `n` Grundrichtung der Wölbung, `fein` hält die Stelle scharf. */
export interface Haar { deck?: number; lk?: number; nk?: number; n?: P2; glanz?: number; fein?: number }
/** Ein Stück des Haars in Blattpunkten: Anfang, Ende, halbe Breiten, Lage t auf dem ganzen Haar. */
interface Stueckchen { a: Gl; b: Gl; t0: number; dt: number }
interface Pinsel { deck: number; lk: number; nk: number; n: P2 | null; glanz: number; fein: number; c0: RGB; c1: RGB }

export class Fellblatt extends Blatt {
  /** 1 = Pinselstriche verwischen hier nicht. */
  readonly fein = new Float32Array(this.w * this.h);

  /** Spitzer Pinselzug durch Punkte [x, y, halbe Breite], Farbe von der Wurzel c0 zur Spitze c1. */
  haar(p: Gl[], c0: RGB, c1: RGB = c0, o: Haar = {}): this {
    const q = p.map(([x, y, w]) => [(x - this.ox) * this.S, (y - this.oy) * this.S, w * this.S] as Gl), n = q.length - 1;
    const pinsel: Pinsel = { deck: o.deck ?? 1, lk: o.lk ?? 1, nk: o.nk ?? 1, n: o.n ?? null, glanz: o.glanz ?? 0, fein: o.fein ?? 0, c0, c1 };
    for (let i = 0; i < n; i++) this.strichstueck({ a: q[i], b: q[i + 1], t0: i / n, dt: 1 / n }, pinsel);
    return this;
  }

  /** Haar entlang einer weichen Kurve. */
  bogenhaar(p: Gl[], c0: RGB, c1: RGB = c0, o: Haar = {}): this {
    const m = kurve(p.map(([x, y]) => [x, y] as Pt), false, 3), je = (m.length - 1) / (p.length - 1);
    return this.haar(m.map(([x, y], i) => {
      const k = Math.min(p.length - 2, Math.floor(i / je));
      return [x, y, mix(p[k][2], p[k + 1][2], i / je - k)] as Gl;
    }), c0, c1, o);
  }

  private strichstueck(s: Stueckchen, o: Pinsel): void {
    const { a, b } = s, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1e-6, le = Math.sqrt(L), m = Math.max(a[2], b[2]) + 1, win = Math.atan2(dy, dx);
    const x0 = Math.max(1, Math.floor(Math.min(a[0], b[0]) - m)), x1 = Math.min(this.w - 2, Math.max(a[0], b[0]) + m);
    const y0 = Math.max(1, Math.floor(Math.min(a[1], b[1]) - m)), y1 = Math.min(this.h - 2, Math.max(a[1], b[1]) + m);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5 - a[0], qy = y + 0.5 - a[1], roh = (qx * dx + qy * dy) / L;
      if (roh < 0 && s.t0 > 0) continue;
      const t = klemme(roh), w = mix(a[2], b[2], t), deck = klemme(w - Math.hypot(qx - t * dx, qy - t * dy) + 0.5) * Math.min(1, w * 2) * o.deck;
      if (deck <= 0) continue;
      const seite = klemme((-qx * dy + qy * dx) / le / (w + 0.01), -1, 1), i = y * this.w + x;
      this.punkt(i, deck, s.t0 + t * s.dt, this.woelbung(i, [(-dy / le) * seite, (dx / le) * seite], o), o);
      if (deck > 0.5) this.dir[i] = win;
    }
  }

  private woelbung(i: number, q: P2, o: Pinsel): P2 {
    if (o.n) return [klemme(o.n[0] + q[0] * 0.35, -1, 1), klemme(o.n[1] + q[1] * 0.35, -1, 1)];
    const alt = this.a[i] > 0.4 ? 1 - o.nk : 0;
    return [q[0] * 0.9 * (1 - alt) + this.nx[i] * alt, q[1] * 0.9 * (1 - alt) + this.ny[i] * alt];
  }

  private punkt(i: number, a: number, t: number, [nx, ny]: P2, o: Pinsel): void {
    const r = 1 - a, k = i * 3;
    for (let c = 0; c < 3; c++) this.alb[k + c] = mix(o.c0[c], o.c1[c], t) * a + this.alb[k + c] * r;
    this.nx[i] = nx * a + this.nx[i] * r;
    this.ny[i] = ny * a + this.ny[i] * r;
    // Haar ohne eigene Grundrichtung liegt an: Der Schatten der Form darunter bleibt zu sehen
    const lk = o.n || this.a[i] <= 0.4 ? o.lk : o.lk * mix(1, Math.min(1, this.lk[i] * 1.12), 1 - o.nk);
    this.lk[i] = lk * a + this.lk[i] * r;
    this.gl[i] = o.glanz * a + this.gl[i] * r;
    this.fein[i] = o.fein * a + this.fein[i] * r;
    this.a[i] = a + this.a[i] * r;
  }

  /** Form, deren Pinselstriche scharf bleiben (Anteil k). */
  feinform(p: P2[], o: Form, k = 0.65): this {
    this.form(p, o);
    const m = this.letzte;
    if (m) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const i = (y + m.y0) * this.w + x + m.x0;
      this.fein[i] = mix(this.fein[i], k, m.d[y * m.w + x]);
    }
    return this;
  }

  /** Form, die sich nach `weg` (0 unsichtbar, 1 voll) aus dem Untergrund heraus einblendet: Schenkel ohne harte Oberkante. */
  einblenden(p: P2[], o: Form, weg: (x: number, y: number) => number): this {
    const m = this.maske(p, ((o.aoR ?? 14) + (o.rund ?? 30)) * this.S * 1.3 + 5), felder = [this.a, this.nx, this.ny, this.lk, this.gl, this.dir];
    const zeilen = Array.from({ length: m.h }, (_v, y) => (y + m.y0) * this.w + m.x0), alt = felder.map((f) => zeilen.map((z) => f.slice(z, z + m.w))), alb = zeilen.map((z) => this.alb.slice(z * 3, (z + m.w) * 3));
    this.form(p, o);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const k = 1 - weg((x + m.x0) / this.S + this.ox, (y + m.y0) / this.S + this.oy), i = zeilen[y] + x;
      if (k <= 0) continue;
      for (let f = 0; f < felder.length; f++) felder[f][i] = mix(felder[f][i], alt[f][y][x], k);
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] = mix(this.alb[i * 3 + c], alb[y][x * 3 + c], k);
    }
    return this;
  }
}

/** Büschel: dunkler Grund und darüber feine Strähnen in Richtung w (Bogenmaß), Länge l; biegt sich um `bg`. */
export interface Bueschel { ort: P2; w: number; l: number; b: number; grund: RGB; licht: RGB; n?: number; bg?: number; nk?: number; lk?: number; deck?: number }
export function bueschel(b: Fellblatt, r: () => number, q: Bueschel): void {
  const bg = q.bg ?? -0.2, nk = q.nk ?? 0.45, lk = q.lk ?? 1, deck = q.deck ?? 1, [x, y] = q.ort, quer: P2 = [-Math.sin(q.w), Math.cos(q.w)];
  const zug = (v: number, L: number, dw: number, br: number): Gl[] => {
    const w = q.w + dw, u = w + bg, ax = x + quer[0] * v, ay = y + quer[1] * v, mx = ax + Math.cos(w) * L * 0.5, my = ay + Math.sin(w) * L * 0.5;
    return [[ax, ay, br * 0.75], [mx, my, br], [mx + Math.cos(u) * L * 0.5, my + Math.sin(u) * L * 0.5, 0.5]];
  };
  b.haar(zug(0, q.l, 0, q.b), q.grund, q.grund, { deck: deck * 0.95, nk, lk });
  for (let i = 0; i < (q.n ?? 2); i++) {
    const s = (r() - 0.5) * 1.5, k = r(), f = [0, 1, 2].map((c) => mix(q.grund[c], q.licht[c], k)) as RGB;
    b.haar(zug(q.b * s, q.l * (0.75 + 0.4 * r()), s * 0.18, q.b * (0.3 + 0.2 * r())), f, f, { deck: deck * 0.9, nk: nk * 0.8, lk });
  }
}
