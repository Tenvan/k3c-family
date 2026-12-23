// Malblatt, das je Punkt merkt, zu welchem Körperteil er gehört und welcher Stoff in Spielerfarbe dort liegt.
import { Blatt, glied, kurve, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Abb } from './chain';
import { FAKTOR, FEIN, FUSS, STOFFE, type Stoff } from './measures';

/** Körperteile: Jeder trägt seine eigenen Pinselstriche mit sich (strokes.ts). */
export const TEILE = [
  'schweif', 'rumpf', 'pferdekopf', 'hinterbeinFern', 'vorderbeinFern', 'hinterbein', 'vorderbein', 'maehne', 'schabracke', 'sattel',
  'umhang', 'bein', 'rock', 'brust', 'arm', 'kopf', 'krone', 'geraet',
] as const;
export type Teil = (typeof TEILE)[number];
const STOFFARTEN = Object.keys(STOFFE) as Stoff[];

/** Ausschnitt in Bildpunkten um den Fußpunkt: links, oben, rechts, unten. Ganze Zahlen, damit beim Packen nichts verwischt. */
export type Ausschnitt = [number, number, number, number];
/** Form mit Stoff in Spielerfarbe. */
export interface Figurform extends Form { stoff?: Stoff }

export class Figurenblatt extends Blatt {
  /** Körperteil je Punkt, 1 + Lage in TEILE; 0 = leer. */
  readonly teile: Uint8Array;
  /** Anteil des Stoffs in Spielerfarbe an der Farbe des Punkts und seine Art. */
  readonly stoff: Float32Array;
  readonly stoffart: Uint8Array;
  private nr = 0;

  constructor(readonly aus: Ausschnitt) {
    const [l, o, r, u] = aus;
    super((l + r) / FAKTOR - 1e-6, (o + u) / FAKTOR - 1e-6, FAKTOR * FEIN, FUSS[0] - l / FAKTOR, FUSS[1] - o / FAKTOR);
    const n = this.w * this.h;
    [this.teile, this.stoffart, this.stoff] = [new Uint8Array(n), new Uint8Array(n), new Float32Array(n)];
  }

  /** Alles Folgende gehört zu diesem Körperteil. */
  teil(t: Teil): this {
    this.nr = TEILE.indexOf(t) + 1;
    return this;
  }

  override form(p: [number, number][], o: Figurform): this {
    super.form(p, o);
    const m = this.letzte, art = o.stoff ? STOFFARTEN.indexOf(o.stoff) : 0, deck = o.a ?? 1;
    if (!m) return this;
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
      const a = m.d[y * m.w + x] * deck;
      if (a <= 0) continue;
      const i = (y + m.y0) * this.w + x + m.x0;
      if (this.a[i] <= 0) continue;
      this.stoff[i] = this.stoff[i] * (1 - a) + (o.stoff ? a : 0);
      if (o.stoff) this.stoffart[i] = art;
      if (a > 0.5) this.teile[i] = this.nr;
    }
    return this;
  }

  /** Geschlossene Form durch Punkte der Ruhelage. */
  flaeche(p: Pt[], m: Abb, o: Figurform, feinheit = 10): this {
    return this.form(kurve(umriss(p, m), true, feinheit), o);
  }
  /** Glied um eine Mittellinie der Ruhelage. */
  glied(p: Gl[], m: Abb, o: Figurform): this {
    return this.form(glied(linie(p, m)), o);
  }
  /** Wölbung oder Mulde entlang einer Mittellinie der Ruhelage. */
  falte(p: Gl[], m: Abb, k: number, r: number, ton = 0): this {
    return this.wulst(glied(linie(p, m)), k, r, ton);
  }
  /** Feiner Strich entlang einer Linie der Ruhelage. */
  zug(p: Gl[], m: Abb, f: RGB, o: Partial<Form> = {}): this {
    return this.strich(linie(p, m), f, o);
  }
  /** Kleiner runder Knopf. */
  knopf(x: number, y: number, r: number, m: Abb, f: RGB): this {
    return this.zug([[x, y, r], [x + 0.6, y, r]], m, f, { glanz: 1 });
  }

  /** Lage auf dem Blatt als Punkt im fertigen Bild. */
  imBild(x: number, y: number): [number, number] {
    return [(x - this.ox) * FAKTOR, (y - this.oy) * FAKTOR];
  }
}

export const linie = (p: Gl[], m: Abb): Gl[] => p.map(([x, y, w]) => [...m(x, y), w]);
export const umriss = (p: Pt[], m: Abb): Pt[] => p.map(([x, y, e]) => [...m(x, y), e]);

/** Farbe des Stoffs in der Farbe von Spieler 2: lineare Abbildung, die das Farbpaar des Königs auf das andere legt; Falten und Schatten bleiben. */
export function umfaerben(): (art: number, f: RGB) => RGB {
  const tafeln = STOFFARTEN.map((s) => farbtafel(STOFFE[s][0], STOFFE[s][1]));
  return (art, [r, g, b]) => {
    const t = tafeln[art];
    return [t[0] * r + t[1] * g + t[2] * b, t[3] * r + t[4] * g + t[5] * b, t[6] * r + t[7] * g + t[8] * b];
  };
}
const kreuz = (a: RGB, b: RGB): RGB => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** 3 × 3 (zeilenweise): u → u2, v → v2, senkrecht dazu null. */
function farbtafel([u, v]: [RGB, RGB], [u2, v2]: [RGB, RGB]): number[] {
  const n = kreuz(u, v), nn = n[0] ** 2 + n[1] ** 2 + n[2] ** 2, a = kreuz(v, n), b = kreuz(n, u);
  return [0, 1, 2].flatMap((z) => [0, 1, 2].map((s) => (u2[z] * a[s] + v2[z] * b[s]) / nn));
}
