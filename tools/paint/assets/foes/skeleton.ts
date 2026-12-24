// Gerippe aller Aufrechten: Goblins, Schütze und die beiden Häuptlinge. Hände und Knöchel sind Ziele in Weltlage, dazwischen rechnen die Gelenke.
import { klemme } from '../../core';
import type { Schritt } from './keys';
import { knick, kreuz, plus, richtung, zwischen, type Abb, type P2 } from './rig';

/** Haltung in Zahlen, damit Stützbilder sich mischen lassen. Winkel in Grad. */
export interface Haltung extends Record<string, number> {
  /** Becken, Neigung von Becken und Brust, Streckung, Schulterdrehung (nahe Schulter vor). */
  hx: number; hy: number; pw: number; bw: number; dehn: number; tw: number;
  /** Kopf im Brustkreuz, Drehung, Maul, Ohren. */
  kx: number; ky: number; kw: number; maul: number; ohr: number;
  /** Nahe Hand, ferne Hand. */
  nx: number; ny: number; vx: number; vy: number;
  /** Knöchel nah und fern mit Drehung der Sohle (+ = Ferse hoch). */
  anx: number; any: number; and: number; afx: number; afy: number; afd: number;
  /** Schwung von Schurz und Umhang, Wehen der Zotteln. */
  schw: number; weh: number;
}
/** Dazu die Waffe in der nahen Hand: Winkel, Lage vor (1) oder hinter (0) dem Leib, Arm ab Schulter, zweite Hand am Griff, losgelassen bei lx/ly. */
export interface Waffenhaltung extends Haltung { kwi: number; kvorn: number; aw: number; al: number; zwei: number; keule: number; lx: number; ly: number }

/** Knochenlängen und Ansätze eines Körpers in Einheiten; Schultern im Brustkreuz, Hüften im Beckenkreuz. */
export interface Mass {
  bein: P2; arm: P2; rumpf: number; schulterN: P2; schulterF: P2; huefteN: P2; huefteF: P2;
  knoechel: number; ballen: number; ferse: number;
}
export interface Bein { huefte: P2; knie: P2; knoechel: P2; dreh: number }
export interface Arm { schulter: P2; ellbogen: P2; hand: P2 }
export interface Gerippe<H extends Haltung = Haltung> { h: H; becken: Abb; brust: Abb; hals: P2; kopf: Abb; beinN: Bein; beinF: Bein; armN: Arm; armF: Arm }

const brustkreuz = (h: Haltung, m: Mass) => kreuz(kreuz([h.hx, h.hy], h.bw)(0, -m.rumpf * h.dehn), h.bw);
const nahschulter = (h: Haltung, m: Mass): P2 => brustkreuz(h, m)(m.schulterN[0] + h.tw, m.schulterN[1]);

export function gerippe<H extends Haltung>(h: H, m: Mass): Gerippe<H> {
  const becken = kreuz([h.hx, h.hy], h.pw), brust = brustkreuz(h, m), hals = brust(h.kx, h.ky);
  const bein = (huefte: P2, knoechel: P2, dreh: number): Bein => ({ huefte, knie: knick(huefte, knoechel, m.bein, 1), knoechel, dreh });
  const arm = (schulter: P2, hand: P2): Arm => ({ schulter, ellbogen: knick(schulter, hand, m.arm, -1), hand });
  return {
    h, becken, brust, hals, kopf: kreuz(hals, h.kw),
    beinN: bein(becken(...m.huefteN), [h.anx, h.any], h.and), beinF: bein(becken(...m.huefteF), [h.afx, h.afy], h.afd),
    armN: arm(nahschulter(h, m), [h.nx, h.ny]), armF: arm(brust(m.schulterF[0] - h.tw * 0.8, m.schulterF[1]), [h.vx, h.vy]),
  };
}

/** Lage der Waffe: Griff in der nahen Hand oder am Boden. */
export const waffe = (h: Waffenhaltung): P2 => (h.keule < 0.5 ? [h.lx, h.ly] : [h.nx, h.ny]);

/** Setzt die nahe Hand aus Armwinkel und Reichweite und führt die ferne an den Griff, `zurueck` = Abstand am Schaft. */
export function bewaffnet(h: Waffenhaltung, m: Mass, zurueck: number): Waffenhaltung {
  const n = plus(nahschulter(h, m), richtung(h.aw, h.al)), g = plus(n, richtung(h.kwi, zurueck)), v = zwischen([h.vx, h.vy], g, klemme(h.zwei));
  return { ...h, nx: n[0], ny: n[1], vx: v[0], vy: v[1] };
}

/** Schrittmaße aus dem Körper. */
export const schritt = (m: Mass, s: Pick<Schritt, 'weg' | 'stand' | 'hub' | 'vorn'>): Schritt => ({ ...s, knoechel: m.knoechel, ballen: m.ballen, ferse: m.ferse });
