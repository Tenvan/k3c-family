// Malblatt, das je Punkt merkt, zu welchem Körperteil er gehört und welcher Stoff in Spielerfarbe dort liegt.
import { Blatt, glied, kurve, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Tracht } from './attire';
import type { Abb } from './chain';
import { FAKTOR, FEIN, FUSS, STOFFE, type Stoff } from './measures';

/** Körperteile: Jeder trägt seine eigenen Pinselstriche mit sich (strokes.ts). */
export const TEILE = [
  'schweif', 'rumpf', 'pferdekopf', 'hinterbeinFern', 'vorderbeinFern', 'hinterbein', 'vorderbein', 'maehne', 'schabracke', 'sattel',
  'umhang', 'bein', 'rock', 'brust', 'arm', 'kopf', 'krone', 'geraet',
] as const;
export type Teil = (typeof TEILE)[number];
export const STOFFARTEN = Object.keys(STOFFE) as Stoff[];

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
  /** Der Reiter thront im Tragsitz: Nichts hängt am Tier herab. */
  thront = false;
  private nr = 0;

  /** `tracht`: was der Reiter trägt; ohne Angabe ist es der König des Königswalds. */
  constructor(readonly aus: Ausschnitt, readonly tracht: Tracht = {}) {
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
