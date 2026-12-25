// Bühne einer Figur: Blatt in Spielgröße, dessen Strichraster am Rumpf hängt, dazu Zusätze (Last), die nur ihren sichtbaren Teil behalten.
import { backe, Blatt, M, MASSSTAB, type Bewegung, type Ebenen, type Form } from '../../core';
import { sohle, type Schrittmass } from './gait';
import { gerippe, type Gerippe, type Haltung, type P2 } from './pose';

/** Punkte im Spiel je Einheit: Menschen 0,60 M, Elite 0,65 M hoch (Größentafel), bei 960 Einheiten. */
export const MENSCH = (0.6 * M) / 960;
export const ELITE = (0.65 * M) / 960;
/** Einheiten je Unit des Spiels. */
export const jeUnit = (faktor: number) => MASSSTAB / faktor;
/** Übergröße beim Malen. */
const FEIN = 5;

type Linie = Parameters<Blatt['form']>[0];

/** Blatt, das mitführt, wie viel vom Zusatz an jeder Stelle zu sehen bleibt. */
export class Lagenblatt extends Blatt {
  readonly sicht = new Float32Array(this.w * this.h);
  /** true, solange der Zusatz gemalt wird. */
  zusatz = false;

  override form(p: Linie, o: Form): this {
    super.form(p, o);
    const m = this.letzte;
    if (!m) return this;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const d = m.d[y * m.w + x] * (o.a ?? 1), i = (y + m.y0) * this.w + x + m.x0;
      if (d > 0) this.sicht[i] = (this.zusatz ? d : 0) + this.sicht[i] * (1 - d);
    }
    return this;
  }

  /** Lässt nur den Zusatz stehen. */
  freistellen(): this {
    for (let i = 0; i < this.a.length; i++) {
      const k = this.a[i] > 0 ? Math.min(1, this.sicht[i] / this.a[i]) : 0;
      this.a[i] *= k;
      for (let c = 0; c < 3; c++) this.alb[i * 3 + c] *= k;
      this.nx[i] *= k > 0 ? 1 : 0;
      this.ny[i] *= k > 0 ? 1 : 0;
    }
    return this;
  }
}

/** Ausschnitt um den Fußpunkt in Punkten des Spiels: links, oben, rechts, unten. */
export type Feld = [number, number, number, number];
export interface Malart { faktor: number; feld: Feld; nurZusatz?: boolean }
export type Zeichner = (b: Lagenblatt, g: Gerippe) => void;

/** Malt eine Haltung. Das Blatt rückt in ganzen Punkten mit der Brust mit, so wandern die Pinselstriche mit dem Körper. */
export function bild(h: Haltung, zeichne: Zeichner, { faktor, feld, nurZusatz }: Malart): Ebenen {
  const g = gerippe(h), [bx, by] = g.rumpf(430, 420), dx = Math.round(bx * faktor), dy = Math.round((by + 580) * faktor);
  const e = 1 / faktor, b = new Lagenblatt((feld[2] - feld[0]) * e, (feld[3] - feld[1]) * e, faktor * FEIN, (feld[0] + dx) * e, (feld[1] + dy) * e);
  zeichne(b, g);
  return backe(nurZusatz ? b.freistellen() : b, faktor, [0, 0]);
}

/** Bewegung aus Haltungen je Phase; `merk` liefert Merkpunkte in Einheiten ab Fußpunkt. */
export function bewegung(o: { frames: number; fps: number; weg?: number; haltung: (t: number) => Haltung; zeichne: Zeichner; art: Malart; merk?: (g: Gerippe, t: number) => Record<string, P2> }): Bewegung {
  const { merk } = o, punkt = ([x, y]: P2): P2 => [(x * o.art.faktor) / MASSSTAB, (y * o.art.faktor) / MASSSTAB];
  return {
    frames: o.frames, fps: o.fps, ...(o.weg ? { weg: o.weg } : {}),
    male: (i, n) => bild(o.haltung(i / n), o.zeichne, o.art),
    ...(merk ? { punkte: (i, n) => Object.fromEntries(Object.entries(merk(gerippe(o.haltung(i / n)), i / n)).map(([k, p]) => [k, punkt(p)])) } : {}),
  };
}

/** Bilder je Umlauf einer Gangart: Zwischen den Bildern hält das Spiel den stehenden Fuß fest (`actors/walk.rs`), darum reichen zwölf. */
const SCHRITTBILDER = 12;

/** Gangart mit dem Schrittmaß `mass` beim Tempo `tempo` (Units je Sekunde). Die Merkpunkte `nah` und `fern` sind die Sohlen: Steht ein Fuß, ist y = 0. */
export function gangart(o: { mass: Schrittmass; tempo: number; haltung: (t: number) => Haltung; zeichne: Zeichner; art: Malart }): Bewegung {
  const weg = Math.round((o.mass.weg / jeUnit(o.art.faktor)) * 1000) / 1000, fps = Math.round((SCHRITTBILDER * o.tempo * 10) / weg) / 10;
  const fuesse = ({ h }: Gerippe) => ({ nah: sohle([h.nx, h.ny], h.nd), fern: sohle([h.fx, h.fy], h.fd) });
  return bewegung({ frames: SCHRITTBILDER, fps, weg, haltung: o.haltung, zeichne: o.zeichne, art: o.art, ...(o.art.nurZusatz ? {} : { merk: fuesse }) });
}

/** Bild ohne Gerippe (Sitzende): gemalt direkt in Einheiten ab Fußpunkt, das Strichraster steht fest. */
export function freiesBild(zeichne: (b: Lagenblatt) => void, { faktor, feld }: Malart): Ebenen {
  const e = 1 / faktor, b = new Lagenblatt((feld[2] - feld[0]) * e, (feld[3] - feld[1]) * e, faktor * FEIN, feld[0] * e, feld[1] * e);
  zeichne(b);
  return backe(b, faktor, [0, 0]);
}
