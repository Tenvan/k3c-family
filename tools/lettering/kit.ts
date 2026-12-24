// Baukasten der Buchstaben: Höhenlinien der Schrift und die immer gleichen Teile (Anstrich, Fuß, Serife, Punkt, Bogen).
// Alle Lagen sind Mittellinien der Feder; `b`, `t`, `c` liegen so, dass die Tinte genau auf der Höhenlinie endet.

import type { Nib, Stroke } from './nib';

/** Höhen in Einheiten (1000 je Geviert). */
export const HEIGHT = { x: 512, cap: 690, asc: 748, desc: -205, digit: 668 } as const;
/** Oberkante und Unterkante der Zeile wie bei Go Regular, damit vorhandene Layouts stehen bleiben. */
export const LINE = { ascent: 945, descent: -211 } as const;

/** Rundungen ragen etwas über die Linie, sonst wirken sie kleiner. */
const OVER = 9;

export interface Kit {
  nib: Nib;
  /** halbe Federhöhe bei Breite `w` und Winkel `a` */
  half(w?: number, a?: number): number;
  /** Mitte der Feder auf der Grundlinie, x-Höhe, Versalhöhe, Oberlänge, Unterlänge, Ziffernhöhe */
  b: number;
  t: number;
  c: number;
  a: number;
  d: number;
  z: number;
  /** wie `b`, `t`, `c`, `z`, aber mit Überhang für Rundungen */
  bo: number;
  to: number;
  co: number;
  zo: number;
}

export function makeKit(nib: Nib): Kit {
  const half = (w = 1, a = nib.angle): number => {
    const r = (a * Math.PI) / 180;
    return (nib.width * w * Math.sin(r) + nib.thick * Math.cos(r)) / 2;
  };
  const h = half();
  return {
    nib, half,
    b: h, t: HEIGHT.x - h, c: HEIGHT.cap - h, a: HEIGHT.asc - h, d: HEIGHT.desc + h, z: HEIGHT.digit - h,
    bo: h - OVER, to: HEIGHT.x - h + OVER, co: HEIGHT.cap - h + OVER, zo: HEIGHT.digit - h + OVER,
  };
}

/** Senkrechter Stamm. */
export const stem = (x: number, top: number, bottom: number): Stroke => ({ d: `M ${x} ${top} L ${x} ${bottom}` });

/** Anstrich links oben am Stamm (kurzer, steigender Ansatz). */
export const head = (x: number, top: number): Stroke => ({ d: `M ${x - 50} ${top - 40} Q ${x - 26} ${top - 14} ${x} ${top}` });

/** Stamm, der unten nach rechts ausläuft. */
export const footed = (k: Kit, x: number, top: number, reach = 78): Stroke => ({
  d: `M ${x} ${top} L ${x} ${k.b + 62} C ${x} ${k.b + 18} ${x + 20} ${k.b - 3} ${x + 46} ${k.b - 3} Q ${x + 62} ${k.b - 3} ${x + reach} ${k.b + 16}`,
});

/** Serife als flacher Strich mit halber Feder; `y` ist die Linie, auf der die Tinte endet. */
export function serif(k: Kit, from: number, to: number, y: number, side: 'unten' | 'oben', w = 0.5): Stroke {
  const angle = 18;
  const h = k.half(w, angle);
  const at = side === 'unten' ? y + h : y - h;
  return { d: `M ${from} ${at} L ${to} ${at}`, w, a: angle };
}

/** Punkt als Raute aus quadratischer Feder. */
export const dot = (k: Kit, x: number, y: number, size = 1.12): Stroke => ({
  d: `M ${x} ${y} L ${x} ${y + 1}`, w: size, t: (k.nib.width * size) / k.nib.thick, a: 38,
});

/** Geschlossenes Oval; `full` macht die Schultern voller. */
export function oval(x: number, y: number, rx: number, ry: number, full = 0.57): Stroke {
  const [kx, ky] = [rx * full, ry * full];
  return {
    d: `M ${x - rx} ${y} C ${x - rx} ${y - ky} ${x - kx} ${y - ry} ${x} ${y - ry} C ${x + kx} ${y - ry} ${x + rx} ${y - ky} ${x + rx} ${y}`
      + ` C ${x + rx} ${y + ky} ${x + kx} ${y + ry} ${x} ${y + ry} C ${x - kx} ${y + ry} ${x - rx} ${y + ky} ${x - rx} ${y}`,
  };
}

/** Verschiebt einen Zug. */
export function shift(s: Stroke, dx: number, dy: number): Stroke {
  let i = 0;
  return { ...s, d: s.d.replace(/-?\d+(\.\d+)?(e-?\d+)?/g, (n) => String(Number(n) + (i++ % 2 ? dy : dx))) };
}

export type Drawing = (k: Kit) => Stroke[];
