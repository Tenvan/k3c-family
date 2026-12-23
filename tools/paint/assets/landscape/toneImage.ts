// Malgrund für Tonwerte. Helligkeiten (Rot, bei Gras und Ufer auch Grün) tragen Borsten und Verstimmung; Normalen, Dunst und Reihe
// bleiben in einem Strich gleich. Darum liegen beide auf eigenen Bildern, die dieselben Striche bekommen.
import { Bild, halm, klemme, strich, zufall, zug, type RGB, type RGBA, type Strichart, type Uebermal } from '../../core';

/** Werte eines Strichs in der Reihenfolge der Kanäle: R, G, B. */
export type Werte = RGB;
type Knoten = [number, number, number];

/** Zahl -1..1 als Kanalwert 0..1. */
export const pm = (v: number) => klemme(0.5 + v * 0.5);

export class Tonbild {
  readonly ton: Bild;
  readonly rest: Bild;

  /** `ring`: Was über den linken oder rechten Rand ragt, erscheint auf der anderen Seite. `zuwachs`: Auch Grün ist eine Helligkeit. */
  constructor(readonly w: number, readonly h: number, readonly ring = false, readonly zuwachs = false) {
    this.ton = new Bild(w, h);
    this.rest = new Bild(w, h);
  }

  /** Trennt die Werte eines Strichs in Helligkeiten und Übriges. */
  private teile([r, g, b]: Werte): [RGB, RGB] {
    return this.zuwachs ? [[r, g, 0], [0, 0, b]] : [[r, 0, 0], [0, g, b]];
  }

  /** Ruft `f` mit der Verschiebung 0 auf und nahe am Rand eines Rings noch einmal für die andere Seite. */
  private um(links: number, rechts: number, f: (dx: number) => void): void {
    f(0);
    if (this.ring && links < 0) f(this.w);
    if (this.ring && rechts > this.w) f(-this.w);
  }

  /** Setzt jeden Punkt neu: `f` liefert R, G, B und Deckkraft oder null. */
  fuelle(f: (x: number, y: number) => RGBA | null): this {
    this.ton.fuelle(f);
    this.rest.d.set(this.ton.d);
    return this;
  }

  punkt(x: number, y: number, c: Werte, a = 1): void {
    const X = this.ring ? ((Math.floor(x) % this.w) + this.w) % this.w : x;
    this.ton.punkt(X, y, c, a);
    this.rest.punkt(X, y, c, a);
  }

  /** Macht einen Punkt wieder durchsichtig. */
  leere(x: number, y: number): void {
    const i = (y * this.w + x) * 4;
    this.ton.d.fill(0, i, i + 4);
    this.rest.d.fill(0, i, i + 4);
  }

  /** Borstenstrich wie in der Bibliothek; `o.var` wirkt nur auf den Grundton. */
  strich(x: number, y: number, win: number, l: number, b: number, c: Werte, a: number, seed: number, o: Strichart = {}): void {
    const weite = Math.abs(Math.cos(win)) * l + Math.abs(Math.sin(win)) * b * 2 + 2, [hell, rest] = this.teile(c);
    this.um(x - weite, x + weite, (dx) => {
      strich(this.ton, x + dx, y, win, l, b, hell, a, seed, o);
      strich(this.rest, x + dx, y, win, l, b, rest, a, seed, { ...o, var: 0 });
    });
  }

  /** Spitz zulaufender Zug durch Punkte [x, y, halbe Breite]. */
  zug(p: Knoten[], f: (t: number) => Werte, a = 1, sperre = false): void {
    const links = Math.min(...p.map((q) => q[0] - q[2] - 2)), rechts = Math.max(...p.map((q) => q[0] + q[2] + 2));
    this.um(links, rechts, (dx) => {
      const q = dx ? p.map(([x, y, b]): Knoten => [x + dx, y, b]) : p;
      zug(this.ton, q, (t) => this.teile(f(t))[0], a, sperre);
      zug(this.rest, q, (t) => this.teile(f(t))[1], a, sperre);
    });
  }

  /** Halm vom Fuß (x, y) zur Spitze, Höhe h, Neigung in Punkten. */
  halm(x: number, y: number, h: number, neig: number, b: number, f: (t: number) => Werte, a = 1): void {
    this.um(x - Math.abs(neig) - b - 2, x + Math.abs(neig) + b + 2, (dx) => {
      halm(this.ton, x + dx, y, h, neig, b, (t) => this.teile(f(t))[0], a);
      halm(this.rest, x + dx, y, h, neig, b, (t) => this.teile(f(t))[1], a);
    });
  }

  /** Legt Striche über das ganze Bild, Werte aus dem Bild davor an der Strichmitte. Wie in der Bibliothek, aber ohne Naht auf dem Ring. */
  uebermale(eingabe: Uebermal): this {
    const o = { seed: 1, ton: 0.05, dreh: 0.35, deck: 0.8, kr: 0.5, var: 0.12, trocken: 0.6, x0: 0, y0: 0, x1: this.w, y1: this.h, ...eingabe };
    const vor = this.ebene(), r = zufall(o.seed), nx = Math.max(1, Math.round((o.x1 - o.x0) / o.abstand)), ny = Math.ceil((o.y1 - o.y0) / o.abstand);
    const breite = (o.x1 - o.x0) / nx, art = { var: o.var, sperre: o.sperre, trocken: o.trocken };
    for (const i of gemischt(nx * ny, r)) {
      const x = o.x0 + ((i % nx) + r()) * breite, y = o.y0 + (Math.floor(i / nx) + r()) * o.abstand, [r1, r2, r3, r4] = [r(), r(), r(), r()];
      const k = (Math.floor(y) * this.w + Math.floor(x)) * 4, al = x < this.w && y < this.h ? vor.d[k + 3] : 0;
      if (al < 0.45) continue;
      const f = 1 + (r1 - 0.5) * 2 * o.ton, c: Werte = [(vor.d[k] / al) * f, (vor.d[k + 1] / al) * (this.zuwachs ? f : 1), vor.d[k + 2] / al];
      this.strich(x, y, o.winkel(x, y) + (r3 - 0.5) * o.dreh, o.l * (0.6 + r4 * 0.8), o.b * (0.65 + r1 * 0.7), c, o.deck, i, { ...art, kr: (r2 - 0.5) * o.kr });
    }
    return this;
  }

  /** Bild, auf dem der grüne Kanal liegt. */
  private get gruen(): Bild {
    return this.zuwachs ? this.ton : this.rest;
  }

  /** Ändert die geraden Werte jedes bemalten Punkts. */
  stimme(f: (c: Werte, x: number, y: number) => Werte): this {
    const gruen = this.gruen;
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i += 4) {
      const a = this.ton.d[i + 3];
      if (a <= 0) continue;
      const c = f([this.ton.d[i] / a, gruen.d[i + 1] / a, this.rest.d[i + 2] / a], x, y);
      this.ton.d[i] = c[0] * a;
      gruen.d[i + 1] = c[1] * a;
      this.rest.d[i + 2] = c[2] * a;
    }
    return this;
  }

  /** Fertiges Bild mit allen vier Kanälen. */
  ebene(): Bild {
    const z = this.rest.kopie(), gruen = this.gruen;
    for (let i = 0; i < z.d.length; i += 4) {
      z.d[i] = this.ton.d[i];
      z.d[i + 1] = gruen.d[i + 1];
    }
    return z;
  }
}

/** Zahlen 0 bis n - 1 in zufälliger Reihenfolge. */
function gemischt(n: number, r: () => number): Uint32Array {
  const folge = new Uint32Array(n).map((_v, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [folge[i], folge[j]] = [folge[j], folge[i]];
  }
  return folge;
}
