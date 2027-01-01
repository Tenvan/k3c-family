// Gegenden der gemalten Ebenen (B-1393): gemeinsamer Aufbau ihrer Panoramen. Alle sind im halben Maßstab gemalt, der Dunst verzeiht
// es, und laufen nach `WEIT` Punkten ohne Naht um. Gerechnet wird in Punkten des Vorbilds; Fels und Pinsel sind die der Höhle.
import { Bild, klemme, type Ebenen, type RGB, type Stueck } from '../../../core';
import { GEH, linie, OBEN, type Buckel } from '../../cave/common';
import { alsFerne, maleFels } from '../../cave/limestone';
import { Relief, type Masse } from '../../cave/relief';

/** Breite eines Panoramas in Punkten und Anteil des vollen Maßstabs. */
export const WEIT = 2880, S = 0.5;
export const HALB = { masstab: 45.3 * S } as const, VIERTEL = { masstab: 45.3 / 4 } as const, ACHTEL = { masstab: 45.3 / 8 } as const;
export const RING = { ...HALB, ring: true } as const;

type Rest = Pick<Stueck, 'masstab' | 'ring'>;
/** Baut ruhende Stücke einer Zielgruppe (Ordner unter gemalt/). */
export const stuecke = (gruppe: string) => (id: string, male: () => Ebenen, rest: Rest = RING): Stueck => ({ id: `${gruppe}/${id}`, ...rest, bewegungen: { ruhe: { frames: 1, fps: 1, male } } });

/** Bildzeile zu einer Höhe im Vorbild. */
export const zeile = (y: number) => (y - OBEN) * S;

/** Kante aus Höhe und Buckeln, alles in Punkten des Vorbilds; das Ergebnis zählt in Bildpunkten. */
export const kante = (grund: number, buckel: readonly Buckel[], amp: number, seed: number) =>
  linie(WEIT * S, zeile(grund), buckel.map(([m, b, t]): Buckel => [m * S, b * S, t * S]), amp * S, seed, true);

/** Höhe der Kante im Vorbild an der Stelle x. */
export const hoeheAuf = (k: Float32Array, x: number) => k[((Math.floor(x * S) % k.length) + k.length) % k.length] / S + OBEN;

/** Form auf dem Panorama: Mitte und halbe Ausdehnung, `d(u, v)` > 0 innen, u und v ab der Mitte; alles in Punkten. */
export interface Form extends Partial<Masse> { x: number; y: number; b: number; h: number; d: (u: number, v: number) => number }

/** Setzt Formen in Punkten des Vorbilds in das Höhenfeld; auf dem Ring laufen sie um. */
export function form(R: Relief, q: Form): void {
  const w = R.w / S, { x, y, b, h, d } = q;
  R.masse((px, py) => {
    const u = R.ring ? ((((px / S - x) % w) + w * 1.5) % w) - w / 2 : px / S - x, v = py / S + OBEN - y;
    return Math.abs(u) > b || Math.abs(v) > h ? -9 : d(u, v) * S;
  }, { rund: 6, amp: 4, sx: 20, sy: 16, seed: 1, fac: 0.7, k: 2, ...q, y0: Math.floor(zeile(y - h)), y1: Math.ceil(zeile(y + h)) });
}

/** Fels eines Panoramas: Decke über `decke`, Boden unter `boden`, dazwischen, was `mehr` baut. */
export interface Panorama {
  seed: number; decke?: Float32Array; boden?: Float32Array;
  /** Wölbung und Unruhe des Felsens, Anteil der Kontraste, Größe der Striche, Moos, Anteil gebrochener Flächen. */
  tiefe: number; ruhe: number; strich?: number; moos?: number; bruch?: number;
  mehr?: (R: Relief) => void; dunst: (x: number, y: number) => number; dunkel?: (x: number, y: number) => number;
}

/** Malt das Panorama; das Bild endet knapp unter der Gehlinie. */
export function panorama(q: Panorama): ReturnType<typeof maleFels> {
  const w = WEIT * S, t = q.tiefe, R = new Relief(w, zeile(GEH + 14), 0, true), { decke, boden } = q, fac = q.bruch ?? 0.3;
  if (decke) R.masse((x, y) => decke[Math.floor(x)] - y, { rund: 24 * t, amp: 24 * t, sx: 60, sy: 40, seed: q.seed + 2, fac, gross: 16 * t, kipp: -0.1, k: 9 });
  if (boden) R.masse((x, y) => y - boden[Math.floor(x)], { rund: 15 * t, amp: 13 * t, sx: 52, sy: 18, seed: q.seed + 3, fac: fac + 0.2, kipp: 0.8, k: 5 });
  q.mehr?.(R);
  return maleFels(R, {
    seed: q.seed + 6, moos: q.moos ?? 0, strich: q.strich ?? 0.5, form: 0.55, dunkel: (x, y) => q.dunkel?.(x / S, y / S + OBEN) ?? 1,
    werte: alsFerne((x, y) => klemme(q.dunst(x / S, y / S + OBEN)), q.ruhe),
  });
}

/** Fertiges Panorama; sein Fuß liegt auf der Gehlinie. */
export const fertig = (b: { ebene(): Bild }): Ebenen => ({ farbe: b.ebene(), fx: 0, fy: zeile(GEH) });

/** Lichter eines Panoramas auf eigenem, addiertem Blatt im Viertel des Maßstabs (`grob` 2: im Achtel); sie laufen mit ihm um. */
export class Schein {
  readonly b: Bild;
  private readonly t: number;

  constructor(grob = 1) {
    this.t = 4 * grob;
    this.b = new Bild(WEIT / this.t, Math.ceil((GEH + 14 - OBEN) / this.t));
  }

  /** Weicher Fleck in Punkten des Vorbilds. */
  fleck(x: number, y: number, rx: number, ry: number, c: RGB, a: number): this {
    const { b, t } = this, X = x / t, Y = (y - OBEN) / t, RX = rx / t, RY = ry / t;
    for (let j = Math.max(0, Math.floor(Y - RY)); j < Math.min(b.h, Y + RY); j++) for (let i = Math.floor(X - RX); i < X + RX; i++) {
      const d = Math.hypot((i + 0.5 - X) / RX, (j + 0.5 - Y) / RY);
      if (d < 1) b.punkt(((i % b.w) + b.w) % b.w, j, c, a * (1 - d) ** 2);
    }
    return this;
  }

  fertig = (): Ebenen => ({ farbe: this.b, fx: 0, fy: (GEH - OBEN) / this.t });
}
export { GEH, OBEN };
