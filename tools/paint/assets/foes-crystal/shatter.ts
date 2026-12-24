// Zerspringen: Jedes Stück fliegt in seiner eigenen Wurfbahn, schlägt auf und bleibt flach liegen. Zeiten in Sekunden, Maße in Einheiten.
import { hash2, klemme, mix } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import { KLAR, RAUCH, setze, type Lage, type Stoff } from './gem';
import type { Kristall } from './gemHull';

/** Wucht waagrecht und hoch, Fallbeschleunigung, Zug nach einer Seite, `prall` = Höhe des einen Abprallers als Anteil der Fallhöhe. */
export interface Wurf { weit: number; hoch: number; fall: number; zug: number; seed: number; prall?: number }
export interface Stuecklage { ort: P2; w: number }

/** Lage eines Stücks `t` Sekunden nach dem Bruch; `dick` = halbe Dicke, mit der es am Boden liegt, `lang` = Länge ab `ort`
 * (Glieder drehen sich um ihre Mitte, und je länger, desto träger). Vor dem Bruch bleibt alles, wo es ist. */
export function fliege(o: Wurf, nr: number, { ort, w }: Stuecklage, [dick, lang]: P2, t: number): Stuecklage {
  if (t <= 0) return { ort, w };
  const halb = ([x, y]: P2, g: number, k: number): P2 => [x + Math.cos((g * Math.PI) / 180) * lang * k, y + Math.sin((g * Math.PI) / 180) * lang * k], [x0, y0] = halb(ort, w, 0.5);
  const z = (k: number) => hash2(nr, o.seed, k), vx = o.zug + (z(1) - 0.5) * 2 * o.weit, vy = -o.hoch * z(2), boden = -dick * (0.8 + 0.5 * z(3)), hoch = Math.max(0, boden - y0);
  const tl = (-vy + Math.sqrt(vy * vy + 2 * o.fall * hoch)) / o.fall, flug = Math.min(t, tl), rutsch = klemme((t - tl) / 0.25), dreh = (z(4) - 0.5) * 900 * Math.min(1, 160 / (lang + 1));
  // Am Boden legt sich das Stück auf die nächste flache Seite
  const roh = w + dreh * flug, flach = Math.round((w + dreh * tl) / 180) * 180 + (z(5) - 0.5) * 22, sprung = t > tl ? Math.sin(Math.PI * klemme((t - tl) / 0.16)) * hoch * (o.prall ?? 0.05) : 0;
  const wt = t < tl ? roh : mix(w + dreh * tl, flach, klemme((t - tl) / 0.1)), mitte: P2 = [x0 + vx * (flug + 0.09 * (1 - (1 - rutsch) ** 2)), t < tl ? y0 + vy * t + (o.fall * t * t) / 2 : boden - sprung];
  return { ort: halb(mitte, wt, -0.5), w: wt };
}

/** Zeichnet ein Stück mit fester Nummer; `dick` = halbe Dicke am Boden, `breit` = stärkste Lichtkante, `klar` = helles Klingenglas oder ein eigener Stoff. */
export type Zeichner = (k: Kristall, nr: number, l: Lage, dick: number, breit?: number, klar?: boolean | Stoff) => void;
/** Zeichner eines Wesens: Solange `bruch` 0 ist, sitzt jedes Stück an seinem Platz, danach fliegt es; `spaet` = Verzögerung je Stück in Sekunden. */
export function zeichner(b: Fellblatt, o: Wurf, bruch: number, grob: number, spaet: (nr: number) => number = () => 0): Zeichner {
  // Glieder sind längs von 0 bis 1000 gebaut, alles andere um seine Mitte
  const laenge = (k: Kristall, l: Lage) => (k.ecken.some((e) => e[0] > 990) ? (l.lang ?? 1) * 1000 : 0);
  return (k, nr, l, dick, breit = grob, klar = false) => setze(b, k, { ...l, ...fliege(o, nr, l, [dick, laenge(k, l)], bruch > 0 ? bruch - spaet(nr) : 0) }, typeof klar === 'object' ? klar : klar ? KLAR : RAUCH, breit);
}
