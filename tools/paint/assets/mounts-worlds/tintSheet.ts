// Malblatt, das Farben beim Auftragen umfärbt: So tragen die Formen des Standardpferds ein anderes Fell, ohne dass sie zweimal gezeichnet sind.
import type { RGB } from '../../core';
import { Figurenblatt, type Figurform } from '../king/sheet';

export type Tinte = (f: RGB) => RGB;

export class Farbblatt extends Figurenblatt {
  private tinte: Tinte | null = null;

  /** Färbt alles um, was `male` aufträgt. */
  gefaerbt(tinte: Tinte, male: (b: this) => void): this {
    this.tinte = tinte;
    male(this);
    this.tinte = null;
    return this;
  }

  override form(p: [number, number][], o: Figurform): this {
    const t = this.tinte, f = o.f;
    return super.form(p, t ? { ...o, f: typeof f === 'function' ? (x, y) => t(f(x, y)) : t(f) } : o);
  }
}
