// Gemeinsames der Kristallhöhle: Maße, ruhende Stücke, der Malgrund mit Ton und Glut und Linien, die ohne Naht umlaufen.
import { Bild, ringfbm, type Ebenen, type Stueck } from '../../core';

/** Gehlinie im Bild 1920 × 1080, zugleich der Fußpunkt aller stehenden Stücke. */
export const GEH = 626;
/** Breite der Panoramen in Punkten; nach ihr wiederholt sich die Halle ohne Naht. */
export const BREITE = 3840;
/** Oberste Bildzeile von allem, was bis zur Decke reicht: Es ragt über den Bildrand hinaus. */
export const OBEN = -60;
/** Halber Maßstab für alles Ferne, Weiche und Unscharfe. */
export const HALB = 22.65;

type Rest = Pick<Stueck, 'masstab' | 'ring'>;

/** Ein Stück aus einem einzigen ruhenden Bild. */
export function ruhend(id: string, male: () => Ebenen, rest: Rest = {}): Stueck {
  return { id: `kristall/${id}`, ...rest, bewegungen: { ruhe: { frames: 1, fps: 1, male } } };
}

/** Familie gleichartiger Stücke `<name>-1`, `<name>-2` …: Das Spiel wählt daraus nach dem Ort. */
export const familie = <T>(name: string, liste: readonly T[], male: (q: T) => Ebenen, rest: Rest = {}): Stueck[] =>
  liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q), rest));

/**
 * Malgrund eines Stücks: `ton` trägt die Kanäle der Art (Ton, Normale x, dritter Wert), `glut` leuchtendes Licht auf Schwarz.
 * (ox, oy) ist die linke obere Ecke in Punkten des Vorbilds, `ring` lässt ein Panorama in x umlaufen.
 */
export class Grund {
  readonly ton: Bild;
  readonly glut: Bild;

  constructor(readonly w: number, readonly h: number, readonly ox: number, readonly oy: number, readonly ring = false) {
    this.ton = new Bild(w, h);
    this.glut = new Bild(w, h);
  }

  /** Verschiebungen, unter denen etwas zwischen `x0` und `x1` zu malen ist; auf dem Ring auch auf der anderen Seite. */
  lagen(x0: number, x1: number): number[] {
    const o = [0];
    if (this.ring && x0 < this.ox) o.push(this.w);
    if (this.ring && x1 > this.ox + this.w) o.push(-this.w);
    return o;
  }

  /** Legt undurchsichtigen Fels darüber: Er verdeckt auch das Licht dahinter. */
  lege(f: Bild): void {
    for (let i = 0; i < f.d.length; i += 4) {
      const r = 1 - f.d[i + 3];
      if (r >= 1) continue;
      for (let c = 0; c < 4; c++) this.ton.d[i + c] = f.d[i + c] + this.ton.d[i + c] * r;
      for (let c = 0; c < 3; c++) this.glut.d[i + c] *= r;
    }
  }

  /** Fertiges Stück mit Fußpunkt (fx, fy) in Punkten des Vorbilds. */
  ebenen(fx: number, fy: number, glut = true): Ebenen {
    return { farbe: this.ton, ...(glut ? { glut: this.glut } : {}), fx: fx - this.ox, fy: fy - this.oy };
  }
}

/** Buckel einer Linie: Mitte, halbe Breite, Höhe (nach unten positiv). */
export type Buckel = readonly [mitte: number, breite: number, tief: number];

/** Kürzester Abstand auf dem Ring. */
export const ringweit = (a: number, b: number): number => ((((a - b) % BREITE) + BREITE * 1.5) % BREITE) - BREITE / 2;

/** Linie über das Panorama: Grundhöhe, Buckel und Unruhe, je Spalte. */
export function linie(grund: number, buckel: readonly Buckel[], amp: number, seed: number): Float32Array {
  return new Float32Array(BREITE).map((_v, x) => {
    const schwung = buckel.reduce((s, [m, b, t]) => s + t * Math.exp(-((ringweit(x, m) / b) ** 2)), 0);
    return grund + schwung + (ringfbm(x, 3, BREITE, 110, 1, 3, seed) - 0.5) * amp + (ringfbm(x, 7, BREITE, 18, 1, 2, seed + 2) - 0.5) * amp * 0.3;
  });
}

/** Spalte auf dem Ring. */
export const spalte = (x: number): number => ((Math.floor(x) % BREITE) + BREITE) % BREITE;
