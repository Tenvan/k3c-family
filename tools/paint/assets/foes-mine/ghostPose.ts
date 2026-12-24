// Grubengeist: Haltung und Gerippe. Gleiche Einheiten wie beim Zombie, Boden y = 0; der Helmkamm schwebt bei rund 1130. Winkel in Grad wie bei `richtung`.
import { mix, type Gl } from '../../core';
import { knick, kreuz, plus, richtung, strecke, TAU, zwischen, type Abb, type P2 } from '../foes/rig';

export interface Pose extends Record<string, number> {
  /** Versatz des Leibs, Neigung von Brust und Kopf, Schrei 0..1. */
  x: number; y: number; bw: number; kw: number; maul: number;
  /** Ferner Arm mit der Laterne: Richtung und Reichweite; `pendel` = Richtung, in der die Laterne an der Hand hängt, `licht` ihre Helligkeit. */
  aw: number; al: number; pendel: number; licht: number;
  /** Ferne Schulter nach hinten gezogen; Seite des fernen Ellbogens: -1 vorn, 1 hinter dem Hinterkopf. */
  sf: number; ef: number;
  /** Naher Arm: Richtung und Reichweite, Drehung der Klaue gegen den Unterarm. */
  nw: number; nl: number; nd: number;
  /** Zug der Schleppe nach hinten, Ausschlag und Phase ihrer Wellen, Länge der Schleppe. */
  zug: number; wind: number; ph: number; lang: number;
}
export const STAND: Pose = { x: 0, y: 0, bw: 7, kw: -4, maul: 0.45, aw: 101, al: 318, pendel: 0, licht: 1, sf: 0, ef: -1, nw: 57, nl: 268, nd: 16, zug: 0.55, wind: 1, ph: 0, lang: 1 };

const ARM: P2 = [178, 172];
export interface Arm { schulter: P2; ellbogen: P2; hand: P2 }
export interface Gerippe { o: Pose; brust: Abb; huefte: Abb; kopf: Abb; armF: Arm; armN: Arm; laterne: Abb }

function arm(schulter: P2, w: number, l: number, seite = -1): Arm {
  const hand = plus(schulter, richtung(w, Math.min(l, (ARM[0] + ARM[1]) * 0.985)));
  return { schulter, hand, ellbogen: knick(schulter, hand, ARM, seite) };
}
export function gerippe(o: Pose): Gerippe {
  const brust = kreuz([o.x, -712 + o.y], o.bw), huefte = kreuz(brust(0, 176), o.bw * 0.5), kopf = kreuz(brust(62, -238), o.bw * 0.35 + o.kw), armF = arm(brust(84 - o.sf, -92), o.aw, o.al, o.ef), armN = arm(brust(-74, -88), o.nw, o.nl);
  return { o, brust, huefte, kopf, armF, armN, laterne: kreuz(plus(armF.hand, richtung(o.pendel, 26)), -o.pendel) };
}

/** Ein Streifen der Schleppe: hängt an `ort`, weht nach hinten, die Welle läuft zur Spitze. */
export function streifen(o: Pose, ort: P2, l: number, breit: number, n: number): Gl[] {
  const p: Gl[] = [], N = 10;
  let [x, y] = ort;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = o.bw * 0.012 + o.zug * (0.12 + 1.15 * t ** 0.9) + 0.62 * o.wind * t ** 0.8 * Math.sin(TAU * (o.ph - t * 0.85 + n * 0.19));
    p.push([x, y, breit * (1 - t) ** 0.75 * mix(1, 1.12, Math.sin(Math.PI * t)) + 2]);
    x -= (Math.sin(w) * l * o.lang) / N;
    y = Math.min(y + (Math.cos(w) * l * o.lang) / N, -12);
  }
  return p;
}
export const mitteArm = (a: Arm, t: number): P2 => zwischen(a.ellbogen, a.hand, t);
export const winkel = (a: Arm) => strecke(a.ellbogen, a.hand);
